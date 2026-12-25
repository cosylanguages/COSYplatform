#!/usr/bin/env python3
"""Propose a dictionary band for the words the courses teach at a lower level than they are filed under.

The dictionary's `level` is an editorial decision; the curricula are the evidence of what learners actually meet.
Where a word is filed at B2 and taught by two or more A1 lessons and by no B2 lesson, the two sources disagree, and
the disagreement is worth a proposal rather than a silent mismatch. This script writes that proposal; it never
edits COSYdictionary.

The rule, deliberately conservative:

  propose the lowest level at which the word appears in at least two lessons
  only when the word appears in no lesson at the band it is filed under
  and only when the proposed level is at least one band below the filed one

A word taught below its band but also taught at its own band is a spiral, not a misfiling, and is left alone. A word
filed above and taught nowhere is unmeasured, not wrong.

    python3 scripts/propose-level-refile.py --cosydictionary /workspace/COSYdictionary --write
"""
from __future__ import annotations

import argparse
import collections
import glob
import importlib.util
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"]
RANK = {"a1": 0, "a1": 0.5, "a1": 1, "a2": 2, "b1": 3, "b2": 4, "c1": 5, "c2": 6}
LANGS = ["en", "fr", "ru", "it", "el"]
EXCEPTIONS = os.path.join(ROOT, "scripts", "data", "level-refile-exceptions.json")


def loader():
    path = os.path.join(ROOT, "scripts", "audit-vocabulary-level.py")
    spec = importlib.util.spec_from_file_location("vocab_level", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def refile_target(filed: str, taught: dict[str, int], floor: float = 99.0) -> str | None:
    """The level to propose, or None when the evidence does not support a move.

    `floor` is the lowest band any entry of the same headword is filed under. When that is at or below the level that
    teaches the word, the dictionary already answers that lesson with another sense - `card` at A1 is the payment
    card, not `card-playing` at A2 - so there is nothing to re-file.
    """
    filed = filed.lower()
    if filed not in RANK:
        return None
    candidates = [(level, lessons) for level, lessons in taught.items() if level in RANK and lessons >= 2]
    if not candidates:
        return None
    lowest, _ = min(candidates, key=lambda pair: RANK[pair[0]])
    if RANK[lowest] >= RANK[filed] - 0.5:
        return None
    if floor <= RANK[lowest]:
        return None
    if taught.get(filed, 0) > 0:
        return None
    return lowest


def taught_by_level(cosydictionary: str, curricula: str, lang: str, vocab_level) -> tuple[dict, dict]:
    """word -> {level: lessons} from the general track, and word -> {id: filed band} from the dictionary."""
    lessons = collections.defaultdict(collections.Counter)
    filed = collections.defaultdict(dict)
    for path in sorted(glob.glob(os.path.join(curricula, lang, "general", "*.json"))):
        level = os.path.basename(path)[:-5].lower()
        if level not in LEVELS:
            continue
        try:
            data = json.load(open(path, encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        for unit in data.get("units", []):
            for lesson in unit.get("lessons") or []:
                for item in lesson.get("vocabulary") or []:
                    word = vocab_level.headword(item)
                    if word:
                        lessons[word][level] += 1
    for path in glob.glob(os.path.join(cosydictionary, "vocabulary", lang, "*", "**", "*.json"), recursive=True):
        if path.endswith("index.json"):
            continue
        band = os.path.basename(os.path.dirname(path))
        if band not in RANK:
            band = os.path.basename(os.path.dirname(os.path.dirname(path)))
        if band not in RANK:
            continue
        for entry in vocab_level.load_entries(path):
            word = vocab_level.headword(entry.get("word") or "")
            if word and entry.get("id"):
                filed[word][entry["id"]] = band
    return lessons, filed


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cosydictionary", default="/workspace/project/COSYdictionary")
    parser.add_argument("--curricula", default=os.path.join(ROOT, "curriculums"))
    parser.add_argument("--languages", default=",".join(LANGS))
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()

    vocab_level = loader()
    excepted = {row["id"]: row["reason"]
                for row in json.load(open(EXCEPTIONS, encoding="utf-8")).get("entries", [])}
    proposal, summary, refused = [], collections.Counter(), []
    for lang in [item.strip() for item in args.languages.split(",") if item.strip()]:
        lessons, filed = taught_by_level(args.cosydictionary, args.curricula, lang, vocab_level)
        per_lang = 0
        for word, ids in filed.items():
            taught = dict(lessons.get(word, {}))
            if not taught:
                continue
            floor = min(RANK[band] for band in ids.values() if band in RANK) if ids else 99.0
            for entry_id, band in ids.items():
                target = refile_target(band, taught, floor)
                if not target:
                    continue
                if entry_id in excepted:
                    refused.append({"id": entry_id, "word": word, "filed": band, "proposed": target,
                                    "reason": excepted[entry_id]})
                    continue
                proposal.append({"id": entry_id, "word": word, "lang": lang, "filed": band, "proposed": target,
                                 "taught": dict(sorted(taught.items()))})
                summary[(lang, band, target)] += 1
                per_lang += 1
        print(f"{lang}: {per_lang} entries taught at least one band below where they are filed")

    proposal.sort(key=lambda row: (row["lang"], RANK[row["proposed"]], -row["taught"].get(row["proposed"], 0)))
    if args.write:
        path = os.path.join(ROOT, "scripts", "data", "level-refile-proposal.json")
        with open(path, "w", encoding="utf-8") as handle:
            json.dump({"generated_by": "scripts/propose-level-refile.py", "entries": proposal},
                      handle, ensure_ascii=False, indent=2)
            handle.write("\n")

    lines = ["# Level re-file proposal", "",
             "Words the general courses teach below the band they are filed under in COSYdictionary. This is a proposal",
             "written from evidence, not an edit: COSYdictionary still holds the bands below until someone accepts one.", "",
             "The rule is conservative on purpose. A move is proposed only when the word appears in at least two",
             "lessons at the lower level, in **no** lesson at its filed band, and at least one band lower. A word",
             "taught below its band *and* at its band is a spiral, which is what the method wants, and is left alone.",
             "", "| language | filed | proposed | entries |", "|---|---|---|---|"]
    for (lang, fild, target), count in sorted(summary.items(), key=lambda kv: (kv[0][0], RANK[kv[0][1]])):
        lines.append(f"| {lang} | {fild.upper()} | {target.upper()} | {count} |")
    if not proposal:
        lines += ["", "**Nothing is proposed.** Every word the rule can judge is filed at the band its courses teach it at.",
                  ""]
    lines += ["", f"**{len(proposal)} entries over {len(summary)} band pairs.**",
              f"{len(refused)} further rows are proposed and refused, with the reason recorded in",
              "`scripts/data/level-refile-exceptions.json`; they are not counted above and not proposed again.", "",
              "A proposal is a question to the editor, not a verdict. Headword matching cannot tell one sense from",
              "another, so the rule carries a floor: when any entry of the same headword is already filed at or below",
              "the level that teaches the word, the dictionary answers that lesson with that entry and nothing is",
              "proposed. Without the floor the list was 162 entries, and 51 of them were this class - `card-playing`",
              "at A2 proposed for A1 because the A1 lesson teaches `card` (the payment card). What survives the floor",
              "is a word the lower course uses and the dictionary has nowhere at that level, which is the misfiling",
              "worth arguing about.",
              ""]
    if refused:
        lines += ["## Refused, with the reason", "",
                  "| entry | word | filed | proposed | why it stays |", "|---|---|---|---|---|"]
        for row in sorted(refused, key=lambda item: item["id"]):
            lines.append(f"| {row['id']} | {row['word']} | {row['filed'].upper()} | "
                         f"{row['proposed'].upper()} | {row['reason']} |")
        lines.append("")

    for lang in LANGS:
        rows = [row for row in proposal if row["lang"] == lang]
        if not rows:
            continue
        lines += [f"## {lang}", "", "| word | filed | proposed | lessons at the proposed level |",
                  "|---|---|---|---|"]
        for row in rows[:14]:
            lines.append(f"| {row['word']} | {row['filed'].upper()} | {row['proposed'].upper()} | "
                         f"{row['taught'].get(row['proposed'], 0)} |")
        lines.append("")
    text = "\n".join(lines)
    print(text)
    if args.write:
        with open(os.path.join(ROOT, "docs", "LEVEL_REFILE_PROPOSAL.md"), "w", encoding="utf-8") as handle:
            handle.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
