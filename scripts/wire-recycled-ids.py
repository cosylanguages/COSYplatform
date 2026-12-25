#!/usr/bin/env python3
"""Write the curriculum's `recycledIds` from the retrieval set in `teacher_notes`.

A lesson's retrieval set - `returns: [{"block": id, "q": question}, ...]` - names the blocks it reactivates, and the
deck builder already renders it and puts the blocks in `usesChunk`. The curriculum's own `recycledIds` field was left
empty, so nothing but the deck knew what returned. This copies the blocks into the field: the curriculum becomes the
record and the deck stays a projection of it.

`recycled` (the prose) is left alone. It is the human line and it is templated on most lessons; `recycledIds` is what
a check can read.

    python3 scripts/wire-recycled-ids.py --course general-it-b1            # dry run
    python3 scripts/wire-recycled-ids.py --course general-it-b1 --write
    python3 scripts/wire-recycled-ids.py --course general-it-b1 --verify --cosydictionary ../COSYdictionary
"""
from __future__ import annotations

import argparse
import glob
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COURSES = {
    "general-it-b1": "curriculums/it/general/B1.json",
}


def parse_returns(notes: str) -> list[dict]:
    """Same rule as build_decks.parse_returns: the last `returns:` array in the notes."""
    match = re.search(r"returns:\s*(\[.*?\])\s*$", notes or "", re.S | re.M)
    if not match:
        return []
    try:
        data = json.loads(match.group(1))
    except ValueError:
        return []
    return [row for row in data if isinstance(row, dict) and row.get("q") and row.get("block")]


def lesson_key(unit: dict, lesson: dict) -> str:
    return f"u{int(unit.get('unit', 0)):02d}-l{int(lesson.get('lesson', 0)):02d}"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--course", default="general-it-b1")
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--verify", action="store_true", help="resolve every block against the manual registry and COSYdictionary")
    parser.add_argument("--cosydictionary", default="/workspace/COSYdictionary")
    parser.add_argument("--manuals", default="/workspace/COSYmanuals")
    args = parser.parse_args()

    path = os.path.join(ROOT, COURSES.get(args.course, ""))
    if not os.path.isfile(path):
        print(f"unknown course {args.course}", file=sys.stderr)
        return 2
    data = json.load(open(path, encoding="utf-8"))

    lang = data.get("language") or "it"
    dictionary = set()
    if args.verify and os.path.isdir(args.cosydictionary):
        for entry_file in glob.glob(os.path.join(args.cosydictionary, "vocabulary", lang, "**", "*.json"),
                                    recursive=True):
            if entry_file.endswith("index.json"):
                continue
            try:
                rows = json.load(open(entry_file, encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                continue
            if isinstance(rows, list):
                dictionary.update(row.get("id") for row in rows if isinstance(row, dict) and row.get("id"))

    def grammar_page(grammar_id: str) -> str:
        parts = grammar_id.split("-")
        if len(parts) < 3:
            return ""
        return os.path.join(args.manuals, "manuals", parts[0], "grammar", parts[1], "topics",
                            "-".join(parts[2:]) + ".html")

    pending, unknown, pending_blocks = [], [], set()
    for unit in data.get("units", []):
        for lesson in unit.get("lessons") or []:
            blocks = [row["block"] for row in parse_returns(lesson.get("teacher_notes") or "")]
            if not blocks:
                continue
            if lesson.get("recycledIds") == blocks:
                continue
            pending.append((lesson_key(unit, lesson), lesson.get("title"), blocks))
            if args.verify:
                for block in blocks:
                    kind, _, rest = block.partition(":")
                    if kind == "grammar":
                        page = grammar_page(rest)
                        if page and not os.path.isfile(page):
                            unknown.append((lesson_key(unit, lesson), block + " (no page)"))
                    elif kind == "pending":
                        pending_blocks.add(block)
                    elif kind == "cosydictionary":
                        if dictionary and rest not in dictionary:
                            unknown.append((lesson_key(unit, lesson), block + " (no entry)"))
                    else:
                        unknown.append((lesson_key(unit, lesson), block + " (unknown prefix)"))

    print(f"{args.course}: {len(pending)} lessons with a retrieval set that is not yet in recycledIds")
    for key, title, blocks in pending:
        print(f"  {key}  {title}  ->  {len(blocks)} blocks")
    for key, block in unknown:
        print(f"  unresolved in {key}: {block}")
    if pending_blocks:
        print(f"  {len(pending_blocks)} blocks carry a pending: id - the dictionary does not hold them yet, "
              "and the chunk registry records the same gap")
    if unknown:
        return 1
    if not args.write:
        return 1 if pending else 0

    for unit in data.get("units", []):
        for lesson in unit.get("lessons") or []:
            blocks = [row["block"] for row in parse_returns(lesson.get("teacher_notes") or "")]
            if not blocks or lesson.get("recycledIds") == blocks:
                continue
            rebuilt = {}
            for key, value in lesson.items():
                rebuilt[key] = value
                if key == "recycled":
                    rebuilt["recycledIds"] = blocks
            if "recycledIds" not in rebuilt:
                rebuilt["recycledIds"] = blocks
            lesson.clear()
            lesson.update(rebuilt)

    with open(path, "w", encoding="utf-8") as handle:
        json.dump(data, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    print(f"wrote {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
