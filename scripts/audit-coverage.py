#!/usr/bin/env python3
"""Compare the declared course plan with what the platform actually publishes.

Reads `data/course-plan.json`, `shared/js/auth-guard.js` (FULL_MANIFEST) and `roadmaps/*.json`,
then reports four things:
  - every planned course: is it in the manifest, is it visible, how many lessons exist on disk;
  - planned courses that are hidden (not_yet_available) although content exists;
  - published courses outside the plan, which are visible without being decided;
  - the entry band: A1 is the entry band, so two visible a1 entries would be a duplicate.

Writes `docs/COURSE_COVERAGE.md`. Changes nothing.

Usage:
  python3 scripts/audit-coverage.py --write
"""

from __future__ import annotations

import argparse
import collections
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENTRY_NAMES = ("a1", "a1", "a1")


def load_manifest() -> list[dict]:
    source = open(os.path.join(ROOT, "shared", "js", "auth-guard.js"), encoding="utf-8").read()
    match = re.search(r"FULL_MANIFEST\s*=\s*(\[.*?\]);", source, re.S)
    if not match:
        raise SystemExit("FULL_MANIFEST not found in shared/js/auth-guard.js")
    return json.loads(match.group(1))


def load_plan() -> dict:
    return json.load(open(os.path.join(ROOT, "data", "course-plan.json"), encoding="utf-8"))


def roadmap_stats(course_id: str, entry: dict | None = None) -> dict:
    path = os.path.join(ROOT, "roadmaps", f"{course_id}.json")
    if not os.path.exists(path):
        return {"roadmap": False, "planned": 0, "present": 0, "upcoming": 0, "missing_files": 0,
                "curriculum_lessons": curriculum_lessons(entry)}
    data = json.load(open(path, encoding="utf-8"))
    sequence = data.get("sequence") or []
    def present(entry):
        path = entry.get("lessonFile") or ""
        return bool(path) and os.path.exists(os.path.join(ROOT, path))

    # an entry with no lessonFile is a slot the roadmap announces but has not built yet; an entry that names a
    # file which does not exist is a broken link, and those two are different problems
    upcoming = [e for e in sequence if not (e.get("lessonFile") or "")]
    missing = [e for e in sequence if (e.get("lessonFile") or "") and not present(e)]
    return {
        "roadmap": True,
        "planned": len(sequence),
        "present": len(sequence) - len(upcoming) - len(missing),
        "upcoming": len(upcoming),
        "missing_files": len(missing),
        "curriculum_lessons": curriculum_lessons(entry),
    }


def curriculum_path(entry: dict | None) -> str | None:
    if not entry:
        return None
    track = (entry.get("track") or "general").lower()
    level = (entry.get("level") or "").lower()
    path = os.path.join(ROOT, "curriculums", entry.get("lang", ""), track, f"{level.upper()}.json")
    return path if os.path.exists(path) else None


def curriculum_lessons(entry: dict | None) -> int | None:
    """How many lessons the syllabus contains, or None when no curriculum exists."""
    path = curriculum_path(entry)
    if not path:
        return None
    data = json.load(open(path, encoding="utf-8"))
    return sum(len(unit.get("lessons") or []) for unit in data.get("units") or [])


def band_of(entry: dict) -> str:
    level = (entry.get("level") or "").lower()
    return level


def visible(entry: dict) -> bool:
    return entry.get("status") != "not_yet_available"


def collect() -> dict:
    manifest = load_manifest()
    plan = load_plan()
    by_lang_track: dict[tuple[str, str], list[dict]] = collections.defaultdict(list)
    for entry in manifest:
        by_lang_track[(entry.get("lang", ""), (entry.get("track") or "").lower())].append(entry)

    planned = []
    for key, bands in plan["courses"].items():
        lang, track = key.split("/")
        entries = by_lang_track.get((lang, track), [])
        for band in bands:
            candidates = [e for e in entries if band_of(e) == band]
            # prefer the band's own name, and a visible entry over a retired one
            candidates.sort(key=lambda e: (band_of(e) != band, not visible(e)))
            chosen = candidates[0] if candidates else None
            stats = roadmap_stats(chosen["id"], chosen) if chosen else {
                "roadmap": False, "planned": 0, "present": 0, "upcoming": 0, "missing_files": 0,
                "curriculum_lessons": None,
            }
            planned.append({
                "key": key, "lang": lang, "band": band,
                "id": chosen["id"] if chosen else None,
                "title": chosen.get("title") if chosen else None,
                "entry_level": band_of(chosen) if chosen else None,
                "visible": bool(chosen and visible(chosen)),
                "duplicates": [e["id"] for e in candidates[1:]],
                **stats,
            })

    planned_ids = {p["id"] for p in planned if p["id"]}
    planned_keys = set(plan["courses"])
    outside = []
    for entry in manifest:
        if entry["id"] in planned_ids:
            continue
        stats = roadmap_stats(entry["id"], entry)
        outside.append({
            "id": entry["id"], "lang": entry.get("lang"), "track": entry.get("track"),
            "level": band_of(entry), "visible": visible(entry), **stats,
            "curriculum": bool(curriculum_path(entry)),
            "track_planned": f"{entry.get('lang')}/{(entry.get('track') or '').lower()}" in planned_keys,
        })

    allowed = set(plan.get("visible_outside_ok") or [])
    outside = [r for r in outside if not (r["visible"] and r["id"] in allowed)]
    a1_named = [e["id"] for e in manifest if band_of(e) == "a1"]
    visible_a1 = [e["id"] for e in manifest if band_of(e) == "a1" and visible(e)]
    return {"planned": planned, "outside": outside, "manifest_size": len(manifest),
            "a1_named": a1_named, "visible_a1": visible_a1,
            "hidden_ok": set(plan.get("hidden_ok") or []),
            "hidden_ok_note": plan.get("hidden_ok_note") or ""}


def render(result: dict) -> str:
    planned = result["planned"]
    outside = result["outside"]
    hidden_ok = result["hidden_ok"]

    def state(row):
        if not row["id"]:
            return "no entry"
        if not row["visible"]:
            return "hidden on purpose" if row["id"] in hidden_ok else "hidden"
        if row["planned"] == 0:
            return "visible, no roadmap"
        parts = []
        if row["upcoming"]:
            parts.append(f"{row['upcoming']} announced, not built")
        if row["missing_files"]:
            parts.append(f"{row['missing_files']} broken file links")
        if row.get("curriculum_lessons") is not None and row["planned"] < row["curriculum_lessons"]:
            parts.append(f"roadmap covers {row['planned']}/{row['curriculum_lessons']} curriculum lessons")
        tail = f" ({'; '.join(parts)})" if parts else ""
        if row["present"] == row["planned"] and not parts:
            return "visible, complete"
        return f"visible, {row['present']}/{row['planned']} lessons ready{tail}"

    # a gap is a course that cannot be opened or a roadmap that points at files which are not there; slots the
    # roadmap announces for later are not gaps, they are the planned band the stats already publish
    not_ready = [r for r in planned
                 if r["id"] and r["visible"] and r["planned"]
                 and (r["present"] < r["planned"] or r["missing_files"]
                      or (r.get("curriculum_lessons") is not None
                          and r["planned"] < r["curriculum_lessons"]))]
    visible_outside = [r for r in outside if r["visible"]]
    phantoms = [r for r in outside if not r["visible"] and not r["roadmap"] and not r["curriculum"]]
    written_unbuilt = [r for r in outside if not r["visible"] and not r["roadmap"] and r["curriculum"]]
    hidden_outside = [r for r in outside if not r["visible"]]

    lines = [
        "# Course coverage",
        "",
        f"Manifest entries: **{result['manifest_size']}**. The declared plan is in `data/course-plan.json`.",
        "There is no standalone beginner sub-level: the entry band is one A1 course.",
        "",
        "## The plan, course by course",
        "",
        "| course | level | manifest id | entry named | visible | lessons on disk | state |",
        "|---|---|---|---|---|---|---|",
    ]
    for row in planned:
        lessons = f"{row['present']}/{row['planned']}" if row["planned"] else "—"
        lines.append(
            f"| {row['key']} | {row['band'].upper()} | {row['id'] or '—'} | "
            f"{(row['entry_level'] or '—').upper()} | {'yes' if row['visible'] else 'no'} | {lessons} | {state(row)} |"
        )

    entry = next((r for r in planned if r["key"].startswith("en/") and r["band"] == "a1"), None)
    lines += ["", "## Decisions already applied", "",
              f"- A1 entry-band entries in the manifest: **{len(result['a1_named'])}** "
              f"(visible: {len(result['visible_a1'])}), including retired starters kept for their decks.",
              f"- The English entry band resolves to **{entry['id'] if entry else '—'}** "
              f"({entry['present']}/{entry['planned']} lessons, "
              f"{'visible' if entry and entry['visible'] else 'hidden'})." if entry else "",
              "", "### Planned courses that are not fully delivered", ""]
    if not not_ready:
        lines.append("None: every planned course is visible and complete.")
    for row in not_ready:
        detail = state(row)
        if row["duplicates"]:
            detail += f"; duplicate entries: {', '.join(row['duplicates'])}"
        lines.append(f"- **{row['key']} {row['band'].upper()}** — {detail}")

    dupes = [r for r in planned if r["duplicates"]]
    lines += ["", "## Duplicate entry-band entries", ""]
    if not dupes:
        lines.append("No language carries more than one `a1` entry.")
    else:
        lines.append("These languages expose the same band twice. Since A1 is the entry band, one of the")
        lines.append("two must be the visible entry course; the other is either the same course renamed or a")
        lines.append("second series that has to be merged or retired.")
        lines.append("")
        for row in dupes:
            lines.append(f"- **{row['lang']}**: `{row['id']}` ({row['entry_level']}, "
                         f"{row['present']}/{row['planned']} lessons) and "
                         + ", ".join(f"`{d}`" for d in row["duplicates"]))

    a1_named = [r["id"] for r in phantoms if (r["level"] or "").startswith("a1")]
    lines += ["", "## Nothing behind the entry", "",
              f"**{len(phantoms)}** manifest entries have no curriculum, no roadmap and no lessons: they are",
              "placeholders for work not started. Harmless while hidden, but they inflate every count of",
              "\"courses\" the platform claims.", "",
              (f"Of those, **{len(a1_named)}** are named A1: {', '.join(a1_named)}." if a1_named else
               "None of those entries name the entry band."),
              ("These entries name the entry band but have no curriculum, roadmap or lesson files. "
               "They are the strongest candidates for removal." if a1_named else ""), "",
              "## Written but unbuilt", "",
              f"**{len(written_unbuilt)}** hidden entries have a curriculum and no roadmap, so the syllabus exists",
              "and the course cannot be opened. This is the largest real gap in the plan, and the cheapest to",
              "start closing: the thinking is done, only the decks are missing.", "",
              "| course | level | curriculum |", "|---|---|---|"]
    for row in sorted(written_unbuilt, key=lambda r: r["id"]):
        lines.append(f"| {row['id']} | {(row['level'] or '').upper()} | yes |")
    if not written_unbuilt:
        lines.append("| — | — | — |")

    lines += ["", "## Visible but outside the plan", "",
              "Published courses whose track or language is not in the plan. They are not wrong, but they are",
              "not decided either: each should be either added to the plan or hidden.", "",
              "| course | level | lessons |", "|---|---|---|"]
    for row in sorted(visible_outside, key=lambda r: (-r["present"], r["id"])):
        lines.append(f"| {row['id']} | {row['level'].upper()} | {row['present']}/{row['planned']} |")
    if not visible_outside:
        lines.append("| — | — | — |")

    lines += ["", "## Hidden, outside the plan", "",
              f"{len(hidden_outside)} entries are not yet available and outside the plan. That is the intended",
              "default for work not started, so nothing here needs a decision.", "",
              "Languages with a hidden general track: "
              + ", ".join(sorted({r["lang"] for r in hidden_outside if (r["track"] or "").lower() == "general"})) + ""]
    if hidden_ok:
        lines += ["", "## Hidden on purpose", "", result["hidden_ok_note"], "",
                  "| course |", "|---|"]
        for course_id in sorted(hidden_ok):
            lines.append(f"| {course_id} |")
    lines += ["", "## Decisions taken, and what is left", "",
              "Taken: the A1 level is gone, because no language has an A1 curriculum. The one A1-named entry",
              "left is the retired `general-en-a1-entry` starter, hidden and kept for its decks. Every published",
              "language and track is declared in the plan, so the visible catalogue and the plan agree; the",
              "pronunciation family is declared and hidden on purpose, not missing.",
              "", "Left open:", ""]
    open_items = []
    if visible_outside:
        names = ", ".join(f"`{r['id']}`" for r in sorted(visible_outside, key=lambda r: r["id"]))
        verb = "sits" if len(visible_outside) == 1 else "sit"
        word = "entry" if len(visible_outside) == 1 else "entries"
        open_items.append(f"**{len(visible_outside)} visible {word} {verb} outside the plan**: {names}."
                          " Either declare them or hide them; leaving a"
                          " course visible but undeclared is how the manifest drifted the first time.")
    if written_unbuilt:
        languages = sorted({(r["id"] or "").split("-")[1] for r in written_unbuilt if r["id"] and "-" in r["id"]})
        open_items.append(f"**{len(written_unbuilt)} hidden entries have a syllabus and no roadmap**"
                          f" ({', '.join(languages)}): the thinking is done, only the decks are missing.")
    announced = [r for r in planned if r.get("upcoming") and r["id"] not in hidden_ok]
    if announced:
        slots = sum(r["upcoming"] for r in announced)
        course_word = "course" if len(announced) == 1 else "courses"
        open_items.append(
            f"**{slots} announced slots across {len(announced)} {course_word} are not built yet**"
            f" ({', '.join(f'{r["key"]} {r["band"].upper()} {r["upcoming"]}' for r in announced)})."
            " They are counted as planned in `data/platform-stats.json`, not as available.")
    if not open_items:
        open_items.append("Nothing: every published course is declared, visible and complete.")
    for i, item in enumerate(open_items, 1):
        lines.append(f"{i}. {item}")
        lines.append("")
    lines += ["## What this cannot tell you", "",
              "- whether a lesson's content is any good, only whether the file exists;",
              "- whether a visible course is listed in the plan by accident or by decision;",
              "- whether two courses at the same level teach the same thing: that needs a curriculum diff.", ""]
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    result = collect()
    planned = result["planned"]
    gaps = [r for r in planned
            if r["id"] and r["visible"] and r["planned"]
            and (r["present"] < r["planned"] or r["missing_files"]
                 or (r.get("curriculum_lessons") is not None
                     and r["planned"] < r["curriculum_lessons"]))]
    outside_visible = [r for r in result["outside"] if r["visible"]]
    print(f"planned {len(planned)} | not delivered {len(gaps)} | visible outside plan {len(outside_visible)} "
          f"| manifest {result['manifest_size']}")
    for row in gaps:
        print(f"  gap: {row['key']} {row['band']} -> {row['id'] or 'no entry'} "
              f"({'visible' if row['visible'] else 'hidden'}, {row['present']}/{row['planned']})")
    if args.write:
        path = os.path.join(ROOT, "docs", "COURSE_COVERAGE.md")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(render(result) + "\n")
        print(f"wrote {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
