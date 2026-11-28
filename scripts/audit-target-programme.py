#!/usr/bin/env python3
"""Score the platform against the programme it is meant to deliver.

The programme is a matrix, not a wish: English, French and Russian from the entry band to C2, Italian to B1,
Greek to A2, all of it monolingual and published. This reads the manifest, the roadmaps and the lesson files and
prints one row per language with a cell per band, so the answer to "where are we?" is a table and not a memory.

A0 is not a level here: the plan folds it into the A1 entry band (`general-*-a1`), because no language has an A0
curriculum. The cell therefore reports what the A1 course actually delivers.

    python3 scripts/audit-target-programme.py [--write]
"""
from __future__ import annotations

import argparse
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"]

# language -> the bands the programme promises for its general course
PROGRAMME = {
    "en": LEVELS,
    "fr": LEVELS,
    "ru": LEVELS,
    "it": ["a1", "a2", "b1"],
    "el": ["a1", "a2"],
}


def load_manifest() -> list[dict]:
    source = open(os.path.join(ROOT, "shared", "js", "auth-guard.js"), encoding="utf-8").read()
    match = re.search(r"FULL_MANIFEST\s*=\s*(\[.*?\]);", source, re.S)
    if not match:
        raise SystemExit("no FULL_MANIFEST in shared/js/auth-guard.js")
    return json.loads(match.group(1))


def roadmap_stats(course_id: str) -> dict:
    path = os.path.join(ROOT, "roadmaps", f"{course_id}.json")
    if not os.path.exists(path):
        return {"roadmap": False, "slots": 0, "files": 0}
    sequence = json.load(open(path, encoding="utf-8")).get("sequence") or []
    files = 0
    for entry in sequence:
        lesson_file = entry.get("lessonFile") or ""
        if lesson_file and os.path.exists(os.path.join(ROOT, lesson_file)):
            files += 1
    return {"roadmap": True, "slots": len(sequence), "files": files}


def norm_title(text: str) -> str:
    text = unicodedata.normalize("NFKD", text or "").lower()
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[^\w]+", " ", text).strip()


def curriculum_vs_roadmap(lang: str, band: str, course_id: str | None) -> dict:
    """How much of the written syllabus the published roadmap actually carries.

    Titles are the only key shared by the two, because the roadmap ids are title slugs and the
    curriculum has no id column. That is enough to spot two different syllabi, which is what it is for.
    """
    path = os.path.join(ROOT, "curriculums", lang, "general", f"{band.upper()}.json")
    if not course_id or not os.path.exists(path):
        return {}
    lessons = [l for u in json.load(open(path, encoding="utf-8")).get("units", [])
               for l in u.get("lessons") or []]
    roadmap_path = os.path.join(ROOT, "roadmaps", f"{course_id}.json")
    if not os.path.exists(roadmap_path):
        return {"curriculum": len(lessons), "published": 0, "shared": 0}
    published = {norm_title(e.get("title")) for e in json.load(open(roadmap_path, encoding="utf-8")).get("sequence") or []}
    written = {norm_title(l.get("title")) for l in lessons}
    return {"curriculum": len(lessons), "published": len(published),
            "shared": len(written & published)}


def readiness(manuals: str | None, lang: str, band: str, course_id: str | None) -> dict:
    """How far the written-but-unpublished lessons are from being buildable.

    A lesson needs its grammar ids to resolve to a manual page, because the deck builder copies the page text
    into the deck at build time. Ids that do not resolve are a content problem, not a builder problem.
    """
    path = os.path.join(ROOT, "curriculums", lang, "general", f"{band.upper()}.json")
    if not manuals or not course_id or not os.path.exists(path):
        return {}
    registry = os.path.join(manuals, "data", "grammar-points.json")
    if not os.path.exists(registry):
        return {}
    known = {p["id"] for p in json.load(open(registry, encoding="utf-8")).get("points", [])}
    roadmap_path = os.path.join(ROOT, "roadmaps", f"{course_id}.json")
    published = {norm_title(e.get("title")) for e in json.load(open(roadmap_path, encoding="utf-8")).get("sequence") or []}
    lessons = [l for u in json.load(open(path, encoding="utf-8")).get("units", [])
               for l in u.get("lessons") or [] if norm_title(l.get("title")) not in published]
    return {
        "lessons": len(lessons),
        "with_ids": sum(1 for l in lessons if l.get("grammarIds")),
        "with_two": sum(1 for l in lessons if len(l.get("grammarIds") or []) >= 2),
        "unresolved": sum(1 for l in lessons for g in l.get("grammarIds") or [] if g not in known),
        "vocabulary": sum(len(l.get("vocabulary") or []) for l in lessons),
    }


def cell(entry: dict | None) -> dict:
    if entry is None:
        return {"state": "missing", "id": None}
    if entry.get("status") == "not_yet_available":
        return {"state": "hidden", "id": entry["id"], **roadmap_stats(entry["id"])}
    stats = roadmap_stats(entry["id"])
    if not stats["roadmap"]:
        return {"state": "visible, no roadmap", "id": entry["id"], **stats}
    if stats["files"] == 0:
        return {"state": "visible, no decks", "id": entry["id"], **stats}
    if stats["files"] < stats["slots"]:
        return {"state": f"partial {stats['files']}/{stats['slots']}", "id": entry["id"], **stats}
    return {"state": f"complete {stats['files']}/{stats['slots']}", "id": entry["id"], **stats}


def collect(manuals: str | None = None) -> dict:
    manifest = load_manifest()
    general = [e for e in manifest if (e.get("track") or "").lower() == "general"]
    rows = {}
    for lang, bands in PROGRAMME.items():
        cells = {}
        for band in bands:
            candidates = [e for e in general if e.get("lang") == lang
                          and (e.get("level") or "").lower() in (band, f"{band}-{band}")]
            candidates.sort(key=lambda e: (e.get("status") == "not_yet_available", e["id"] != f"general-{lang}-{band}"))
            chosen = candidates[0] if candidates else None
            cells[band] = cell(chosen)
            cells[band].update(curriculum_vs_roadmap(lang, band, (chosen or {}).get("id")))
            cells[band].update(readiness(manuals, lang, band, (chosen or {}).get("id")))
        rows[lang] = cells
    return rows


def render(rows: dict) -> str:
    lines = [
        "# Target programme scoreboard",
        "",
        "The programme: English, French and Russian from the entry band to C2; Italian to B1; Greek to A2.",
        "A0 is folded into the A1 entry band, because no language has an A0 curriculum.",
        "",
        "A cell says `complete 65/65` when every slot the roadmap announces has a lesson file behind it,",
        "`partial` when some do, `hidden` when the course exists in the manifest but is switched off, and",
        "`missing` when there is no course at all.",
        "",
        "| language | " + " | ".join(b.upper() for b in LEVELS) + " | delivered |",
        "|---|" + "---|" * len(LEVELS) + "---|",
    ]
    for lang, cells in rows.items():
        rendered = []
        delivered = 0
        promised = 0
        for band in LEVELS:
            if band not in cells:
                rendered.append("–")
                continue
            promised += 1
            state = cells[band]["state"]
            rendered.append(state)
            if state.startswith("complete"):
                delivered += 1
        lines.append(f"| {lang} | " + " | ".join(rendered) + f" | {delivered}/{promised} |")

    total_promised = sum(len(c) for c in rows.values())
    total_done = sum(1 for cells in rows.values() for c in cells.values() if c["state"].startswith("complete"))
    lines += ["", f"**{total_done} of {total_promised} promised level courses are complete.**", ""]

    diverged = [(lang, band, c) for lang, cells in rows.items() for band, c in cells.items()
                if c.get("curriculum") and c["curriculum"] != c.get("published")]
    if diverged:
        lines += ["## Where the written syllabus and the published roadmap disagree", "",
                  "The roadmap is what a learner walks through; the curriculum is what was written. Where the two",
                  "carry different titles they are different syllabi, not different counts.", "",
                  "| language | band | written lessons | published slots | same title | written but unpublished | published but unwritten |",
                  "|---|---|---|---|---|---|---|"]
        for lang, band, c in diverged:
            written_only = c["curriculum"] - c.get("shared", 0)
            published_only = c.get("published", 0) - c.get("shared", 0)
            lines.append(f"| {lang} | {band.upper()} | {c['curriculum']} | {c.get('published')} | {c.get('shared')} | "
                         f"{written_only} | {published_only} |")
        lines += ["",
                  "A level can therefore be complete by its own roadmap and still deliver a fraction of the",
                  "syllabus that was written for it. The main table counts what a learner can walk through;",
                  "this table counts what the curriculum says should be there.", ""]

    ready = [(lang, band, c) for lang, cells in rows.items() for band, c in cells.items() if c.get("lessons")]
    if ready:
        lines += ["## Is the gap buildable?", "",
                  "A written-but-unpublished lesson is buildable when its grammar ids resolve to a manual page,",
                  "because the deck builder copies the page text in at build time.", "",
                  "| language | band | unpublished | with ids | with 2+ ids | unresolved ids | vocabulary items |",
                  "|---|---|---|---|---|---|---|"]
        for lang, band, c in ready:
            lines.append(f"| {lang} | {band.upper()} | {c['lessons']} | {c['with_ids']} | {c['with_two']} | "
                         f"{c['unresolved']} | {c['vocabulary']} |")
        lines.append("")

    gaps = [(lang, band, c) for lang, cells in rows.items() for band, c in cells.items()
            if not c["state"].startswith("complete")]
    if gaps:
        lines += ["## What is left", ""]
        for lang, band, c in gaps:
            extra = f" — `{c['id']}`" if c.get("id") else ""
            lines.append(f"- **{lang} {band.upper()}**: {c['state']}{extra}")
        lines.append("")
    lines += [
        "## What sits outside the programme", "",
        "The programme is the general course. The platform also publishes exam, professional, spoken,",
        "pronunciation, travelling, discussion and cinema tracks; `docs/COURSE_COVERAGE.md` counts those, and",
        "this scoreboard deliberately does not, so a complete general matrix is not read as a complete platform.",
        "",
    ]
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manuals", default="/workspace/COSYmanuals",
                        help="COSYmanuals checkout, for the buildable-gap check")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    rows = collect(args.manuals if os.path.isdir(args.manuals) else None)
    done = sum(1 for cells in rows.values() for c in cells.values() if c["state"].startswith("complete"))
    promised = sum(len(c) for c in rows.values())
    print(f"{done}/{promised} promised level courses complete")
    for lang, cells in rows.items():
        short = [f"{b}:{c['state']}" for b, c in cells.items() if not c["state"].startswith("complete")]
        if short:
            print(f"  {lang} not complete: " + ", ".join(short))
    if args.write:
        path = os.path.join(ROOT, "docs", "TARGET_PROGRAMME.md")
        open(path, "w", encoding="utf-8").write(render(rows) + "\n")
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
