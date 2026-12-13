#!/usr/bin/env python3
"""Rewrite a lesson's can-do everywhere it is copied.

A can-do lives in three places: the `cando:` line of the curriculum lesson's `teacher_notes`, the deck's
`canDo` field, and whichever slide repeats it as the lesson objective. Editing one of them is how a course
ends up telling the learner two different things, so this applies a reviewed mapping to all of them and
refuses when the counts do not add up.

The mapping is written by hand, because turning `I can talk about my family` into a function is an authoring
decision: the replacement has to name what the learner does, not what the lesson is about. See
`docs/CAN_DO_REWRITE_PROPOSAL.md` for the list to work from.

Curriculum and deck disagree about the same can-do often enough that exact matching fails: the note may say
`Can talk about ...` while the deck says `I can talk about ...`, and the curriculum title may carry a unit
number the deck's does not. Both sides are compared folded, and the deck is rewritten from its own string.

Usage:
  python3 scripts/content/rewrite_cando.py --spec scripts/data/cando-rewrite-general-en-a1.json
  python3 scripts/content/rewrite_cando.py --spec ... --write
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CANDO = re.compile(r'cando:\s*"(.*?)"')


def fold(text: str) -> str:
    text = unicodedata.normalize("NFD", (text or "").replace("’", "'"))
    text = "".join(char for char in text if unicodedata.category(char) != "Mn")
    text = re.sub(r"^\s*\d+(?:\.\d+)*\.?\s+", "", text.lower())
    text = re.sub(r"^i can\b|^can\b", "", text)
    # \w keeps Cyrillic and Greek, which have no decomposable accents to strip: a Latin-only class here
    # folds every Russian can-do to "" and makes each one look already applied
    return re.sub(r"[^\w ]+", " ", text).strip()


def apply(spec: dict, write: bool, root: str = ROOT) -> int:
    curriculum_path = os.path.join(root, spec["curriculum"])
    with open(curriculum_path, encoding="utf-8") as handle:
        curriculum = json.loads(handle.read())
    lessons = {lesson["title"]: lesson
               for unit in curriculum.get("units", [])
               for lesson in unit.get("lessons", [])}

    with open(os.path.join(root, "roadmaps", spec["course"] + ".json"), encoding="utf-8") as handle:
        roadmap = json.load(handle)
    entries = roadmap.get("sequence") or roadmap.get("lessons") or []

    problems, done = [], 0
    for change in spec["lessons"]:
        title, new = change["title"], change["to"]
        lesson = lessons.get(title)
        if lesson is None:
            problems.append("%s: no lesson with that title" % title)
            continue
        notes = lesson.get("teacher_notes") or ""
        found = CANDO.search(notes)
        if not found:
            problems.append("%s: teacher_notes has no cando line" % title)
            continue
        current = found.group(1)
        if fold(current) == fold(new):
            print("%-52s already applied" % title[:52])
            continue
        if fold(change["from"]) != fold(current):
            problems.append("%s: the note says %r, the spec says %r"
                            % (title, current, change["from"]))
            continue

        # the deck is found by folded title, then by the can-do it carries, because the two files name the
        # same lesson differently ("1.5 Languages I Speak" against "Languages I Speak")
        candidates = [entry for entry in entries
                      if entry.get("title") and fold(entry["title"]) == fold(title)]
        found_deck, agreeing, deck_text = None, None, ""
        for entry in candidates:
            relative = entry.get("lessonFile")
            if not relative or not relative.endswith(".json"):
                continue
            candidate = os.path.join(root, relative)
            if not os.path.exists(candidate):
                continue
            with open(candidate, encoding="utf-8") as handle:
                text = handle.read()
            try:
                deck = json.loads(text)
            except json.JSONDecodeError:
                continue
            if fold(deck.get("canDo") or "") == fold(current):
                agreeing, deck_text = candidate, text
                break
            if found_deck is None:
                found_deck, deck_text = candidate, text
        path = agreeing or found_deck
        if not path:
            problems.append("%s: no deck for that title" % title)
            continue
        if not agreeing:
            # the note and the deck already told the learner two different things; the rewrite is where
            # they agree, so this is reported rather than refused
            print("%-52s note and deck disagreed: %r" % (title[:52], json.loads(deck_text).get("canDo")))

        deck_cando = json.loads(deck_text)["canDo"]
        occurrences = deck_text.count(deck_cando)
        updated_deck = deck_text.replace(deck_cando, new)
        try:
            parsed = json.loads(updated_deck)
        except json.JSONDecodeError as error:
            problems.append("%s: rewriting broke the deck JSON (%s)" % (title, error))
            continue
        if parsed.get("canDo") != new:
            problems.append("%s: the deck's canDo is %r after the rewrite" % (title, parsed.get("canDo")))
            continue

        print("%-52s notes 1, deck %d" % (title[:52], occurrences))
        done += 1
        if not write:
            continue
        lesson["teacher_notes"] = notes.replace(found.group(0), 'cando: "%s"' % new, 1)
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(updated_deck)

    if write and done:
        with open(curriculum_path, "w", encoding="utf-8") as handle:
            handle.write(json.dumps(curriculum, ensure_ascii=False, indent=2) + "\n")

    for problem in problems:
        print("  ! " + problem, file=sys.stderr)
    print("\n%d lessons rewritten, %d problems%s"
          % (done, len(problems), "" if write else " (dry run)"))
    return 1 if problems else 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--spec", required=True)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--root", default=ROOT, help="repository root, for a fixture tree")
    args = parser.parse_args()
    spec_path = args.spec if os.path.isabs(args.spec) else os.path.join(ROOT, args.spec)
    with open(spec_path, encoding="utf-8") as handle:
        return apply(json.load(handle), args.write, args.root)


if __name__ == "__main__":
    raise SystemExit(main())
