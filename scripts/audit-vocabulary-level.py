#!/usr/bin/env python3
"""Measure whether the vocabulary a lesson teaches sits at the level of the lesson.

An item resolves to the dictionary entry or entries that carry the same headword. Each entry names the band it is
filed under in COSYdictionary, so the question "is this A2 word being taught at B1, or a C1 word at B1?" can be
answered with counts rather than opinion.

Three outcomes per item, relative to the lesson's level:

  below  -- every dictionary band is lower than the lesson: a review item, which is what a spiral wants
  at     -- the lesson's own band is among the bands: the item belongs here
  above  -- every band is higher than the lesson: the lesson is reaching up into material for a later level

An item the dictionary does not contain is not counted either way; coverage is reported next to the shares so a
high "at" percentage on a small base is not read as health.

    python3 scripts/audit-vocabulary-level.py --cosydictionary /workspace/COSYdictionary --write
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import re
import unicodedata
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"]
BAND_RANK = {"a1": 0, "a1": 0.5, "a1": 1, "a2": 2, "b1": 3, "b2": 4, "c1": 5, "c2": 6}
DEFAULT_LANGS = ["en", "fr", "ru", "it", "el"]


def norm(text: str) -> str:
    text = unicodedata.normalize("NFC", text or "").lower().strip()
    return re.sub(r"\s+", " ", text)


def headword(text: str) -> str:
    return norm(re.split(r"[(/]", text)[0])


def load_entries(path: str) -> list[dict]:
    try:
        data = json.load(open(path, encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []
    if isinstance(data, dict):
        data = data.get("entries", [])
    return [e for e in data if isinstance(e, dict)]


def dictionary_bands(cosydictionary: str, lang: str) -> dict[str, set[str]]:
    bands: dict[str, set[str]] = defaultdict(set)
    pattern = os.path.join(cosydictionary, "vocabulary", lang, "*", "**", "*.json")
    for path in glob.glob(pattern, recursive=True):
        if path.endswith("index.json"):
            continue
        band = os.path.basename(os.path.dirname(path))
        if band not in BAND_RANK:
            band = os.path.basename(os.path.dirname(os.path.dirname(path)))
        if band not in BAND_RANK:
            continue
        for entry in load_entries(path):
            word = headword(entry.get("word") or "")
            if word:
                bands[word].add(band)
    return bands


def curriculum_files(lang: str) -> list[tuple[str, str, str]]:
    out = []
    for path in glob.glob(os.path.join(ROOT, "curriculums", lang, "*", "*.json")):
        level = os.path.basename(path)[:-5].lower()
        if level in LEVELS:
            out.append((level, os.path.basename(os.path.dirname(path)), path))
    return sorted(out)


# COSYdictionary files the entry band as a1/a1/a1; an A1 lesson is at its level in any of the three
OWN_BANDS = {"a1": {"a1", "a1", "a1"}}


def classify(item_bands: set[str], level: str) -> str:
    ranks = [BAND_RANK[b] for b in item_bands]
    own = BAND_RANK[level]
    if item_bands & OWN_BANDS.get(level, {level}):
        return "at"
    if own in ranks:
        return "at"
    if max(ranks) < own:
        return "below"
    if min(ranks) > own:
        return "above"
    return "spans"


def collect(cosydictionary: str, langs: list[str]) -> dict:
    result = {}
    for lang in langs:
        bands = dictionary_bands(cosydictionary, lang)
        per_group = defaultdict(lambda: Counter())
        above_examples = defaultdict(list)
        for level, track, path in curriculum_files(lang):
            try:
                data = json.load(open(path, encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                continue
            for unit in data.get("units", []):
                for lesson in unit.get("lessons") or []:
                    for item in lesson.get("vocabulary") or []:
                        word = headword(item)
                        if not word:
                            continue
                        key = (track, level)
                        per_group[key]["items"] += 1
                        if word not in bands:
                            per_group[key]["unresolved"] += 1
                            continue
                        outcome = classify(bands[word], level)
                        per_group[key][outcome] += 1
                        if outcome == "above":
                            above_examples[key].append((item, "/".join(sorted(bands[word]))))
        result[lang] = {"groups": dict(per_group), "above": dict(above_examples), "words": len(bands)}
    return result


def render(result: dict) -> str:
    lines = [
        "# Vocabulary level audit",
        "",
        "Whether the words a lesson teaches sit at the level of the lesson, measured against the band each",
        "word is filed under in COSYdictionary. An item the dictionary does not contain is left out of the shares,",
        "so coverage sits beside them: 60 % correct out of 10 resolved items is not the same as 60 % of 500.",
        "",
        "`below` is a review item and is healthy in a spiral course; `above` is the lesson reaching past its",
        "band; `spans` means the word is filed at more than one level and none of them is the lesson's.",
        "",
    ]
    totals = Counter()
    for lang, data in result.items():
        rows = [(track, level, counts) for (track, level), counts in data["groups"].items()
                if track == "general" and counts["items"]]
        if not rows:
            continue
        lines += [f"## {lang}", "",
                  "| level | items | resolved | at | below | above | spans |",
                  "|---|---|---|---|---|---|---|"]
        for track, level, counts in sorted(rows, key=lambda r: LEVELS.index(r[1])):
            resolved = counts["items"] - counts["unresolved"]
            pct = (lambda n: f"{round(100 * n / resolved)} %" if resolved else "–")
            totals["items"] += counts["items"]
            totals["resolved"] += resolved
            totals["at"] += counts["at"]
            totals["below"] += counts["below"]
            totals["above"] += counts["above"]
            totals["spans"] += counts["spans"]
            lines.append(f"| {level.upper()} | {counts['items']} | {resolved} | {pct(counts['at'])} | "
                         f"{pct(counts['below'])} | {pct(counts['above'])} | {pct(counts['spans'])} |")
        examples = []
        for (track, level), items in data["above"].items():
            if track != "general":
                continue
            for item, band in items:
                examples.append((level, item, band))
        if examples:
            lines += ["", f"Items the {lang} general course teaches above their dictionary band, first 12:", "",
                      "| level | item | dictionary band |", "|---|---|---|"]
            for level, item, band in examples[:12]:
                lines.append(f"| {level.upper()} | {item} | {band.upper()} |")
        lines.append("")

    lines += ["## What stands out", ""]
    for lang, data in result.items():
        rows = [(level, counts) for (track, level), counts in data["groups"].items()
                if track == "general" and counts["items"]]
        thumbs = []
        for level, counts in rows:
            resolved = counts["items"] - counts["unresolved"]
            if resolved < 100:
                continue
            thumbs.append((level, counts, resolved))
        if not thumbs:
            lines.append(f"- **{lang}**: too few items resolve against the dictionary to judge.")
            continue
        parts = []
        above_level, above_counts, above_resolved = max(thumbs, key=lambda r: r[1]["above"] / r[2])
        above_share = round(100 * above_counts["above"] / above_resolved)
        if above_share >= 10:
            parts.append(f"{above_share} % of the {above_level.upper()} items are filed at a higher band "
                         "(the entry level reaches past its dictionary)")
        advanced = [t for t in thumbs if LEVELS.index(t[0]) >= LEVELS.index("b2")]
        if advanced:
            low = min(advanced, key=lambda r: r[1]["below"] / r[2])
            high = max(advanced, key=lambda r: r[1]["below"] / r[2])
            low_share = round(100 * low[1]["below"] / low[2])
            high_share = round(100 * high[1]["below"] / high[2])
            if low_share >= 50:
                span = (f"runs from {low_share} % at {low[0].upper()} to {high_share} % at {high[0].upper()}"
                        if low[0] != high[0] else f"is {high_share} % at {high[0].upper()}")
                parts.append(f"from B2 up the share filed below the lesson {span}, "
                             "so those lessons review rather than extend")
        if parts:
            lines.append(f"- **{lang}**: " + "; ".join(parts) + ".")
        else:
            lines.append(f"- **{lang}**: no level drifts by more than the thresholds this report checks.")

    lines += [
        "",
        "## All five languages together", "",
        f"- curriculum items read: **{totals['items']}**",
        f"- resolved against the dictionary: **{totals['resolved']}** "
        f"({round(100 * totals['resolved'] / max(totals['items'], 1))} %)",
        f"- at the lesson's level: **{round(100 * totals['at'] / resolved)} %** of resolved items",
        f"- below, i.e. review: **{round(100 * totals['below'] / resolved)} %**",
        f"- above, i.e. reaching past the band: **{round(100 * totals['above'] / resolved)} %**",
        f"- filed at several levels, none of them the lesson's: **{round(100 * totals['spans'] / resolved)} %**",
        "",
        "## What this cannot tell you", "",
        "- A word filed at A2 that a B2 lesson reviews counts as `below`, which is what a spiral wants; it",
        "  cannot tell a useful review from a filler item.",
        "- The dictionary band is where COSYdictionary files the word, not a CEFR judgement of its difficulty: a",
        "  badly filed word makes the curriculum look wrong here.",
        "- Multi-word items only resolve when the dictionary holds the same phrase, so idiom-heavy lessons have",
        "  a low resolved count and their shares rest on few items.",
        "",
    ]
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cosydictionary", default="/workspace/COSYdictionary")
    parser.add_argument("--langs", default=",".join(DEFAULT_LANGS))
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if not os.path.isdir(os.path.join(args.cosydictionary, "vocabulary")):
        raise SystemExit(f"no COSYdictionary checkout at {args.cosydictionary}")
    result = collect(args.cosydictionary, [l for l in args.langs.split(",") if l])
    for lang, data in result.items():
        groups = [c for (t, l), c in data["groups"].items() if t == "general" and c["items"]]
        items = sum(c["items"] for c in groups)
        above = sum(c["above"] for c in groups)
        resolved = sum(c["items"] - c["unresolved"] for c in groups)
        share = f"{round(100 * above / resolved)} %" if resolved else "–"
        print(f"{lang}: {items} items, {resolved} resolved, {above} above the lesson level ({share})")
    if args.write:
        path = os.path.join(ROOT, "docs", "VOCABULARY_LEVEL_AUDIT.md")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, "w", encoding="utf-8").write(render(result) + "\n")
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
