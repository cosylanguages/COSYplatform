#!/usr/bin/env python3
"""Measure which communicative functions each course actually teaches.

`npm run audit:cando` asks whether a can-do names a grammar form. This asks the other half of the
question: when a course says what the learner can do, which communicative function is it, and does
the course cover the functions its band is expected to teach?

The registry is `scripts/data/communication-functions.json`: 54 functions, eight per band at A1-B2 and
six at C1-C2, each with the stems the classifier looks for in the can-do. Classification is triage,
not judgement - every unmatched can-do is listed so it can be read, and a course that reads as
"mostly discourse management" is a finding to check, not a verdict.

Usage:
  python3 scripts/audit-functions.py
  python3 scripts/audit-functions.py --write       # docs/COMMUNICATION_FUNCTIONS.md
  python3 scripts/audit-functions.py --check       # exit 1 when the committed report is stale
  python3 scripts/audit-functions.py --course general-italian-b1 --show 15
"""
from __future__ import annotations

import argparse
import collections
import glob
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGISTRY = os.path.join(ROOT, "scripts", "data", "communication-functions.json")
REPORT = os.path.join(ROOT, "docs", "COMMUNICATION_FUNCTIONS.md")
BANDS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"]
SHIPPED = ("en", "fr", "ru", "it", "el")
LATIN = re.compile(r"[a-z]")
FULL_COURSE = 20


def fold(text: str) -> str:
    stripped = unicodedata.normalize("NFD", text.lower())
    return "".join(char for char in stripped if unicodedata.category(char) != "Mn")


def load_registry() -> dict:
    with open(REGISTRY, encoding="utf-8") as handle:
        return json.load(handle)


def band_of(value: str) -> str:
    text = (value or "").upper()
    for band in reversed(BANDS):
        if band in text:
            return band
    return "?"


def hits(keyword: str, text: str) -> bool:
    # Latin stems are matched at a word start, so `can` cannot match inside `American`; Cyrillic and
    # Greek stems are already fragments of inflected words and are matched as they are
    if LATIN.match(keyword):
        return re.search(r"(?<![a-z])" + re.escape(keyword), text) is not None
    return keyword in text


def classify(can_do: str, language: str, functions: list[dict]) -> tuple[dict | None, str, list[dict]]:
    """One can-do may perform several functions - "greet and introduce yourself" performs two - so the
    primary match (the longest keyword) drives the family share while every match counts for coverage."""
    text = fold(can_do)
    best, best_score, best_keyword, matched = None, 0, "", []
    for function in functions:
        hit = False
        for keyword in function["keywords"].get(language, []):
            # a keyword is a string, or {"all": [...]} for a function whose object can be separated from
            # its verb: "написать короткое рабочее письмо" names no phrase, and "письмо" alone also names
            # "получить письмо". Conjunction is the only way to have both without a growing phrase list.
            parts = keyword["all"] if isinstance(keyword, dict) else [keyword]
            folded = [fold(part) for part in parts]
            if not all(hits(part, text) for part in folded):
                continue
            hit = True
            score = sum(len(part) for part in folded)
            if score > best_score:
                best, best_score = function, score
                best_keyword = " + ".join(parts)
        if hit:
            matched.append(function)
    return best, best_keyword, matched


def decks() -> list[dict]:
    found = []
    for path in sorted(glob.glob(os.path.join(ROOT, "roadmaps", "*.json"))):
        try:
            with open(path, encoding="utf-8") as handle:
                roadmap = json.load(handle)
        except (json.JSONDecodeError, OSError):
            continue
        course = roadmap.get("curriculumId") or os.path.basename(path)[:-5]
        for entry in roadmap.get("sequence") or roadmap.get("lessons") or []:
            relative = entry.get("lessonFile")
            if not relative:
                continue
            full = os.path.join(ROOT, relative)
            if not full.endswith(".json") or not os.path.exists(full):
                continue
            try:
                with open(full, encoding="utf-8") as handle:
                    deck = json.load(handle)
            except (json.JSONDecodeError, OSError):
                continue
            if not isinstance(deck, dict) or "slides" not in deck:
                continue
            found.append({"course": course, "file": relative, "title": deck.get("title"),
                          "language": deck.get("language"), "level": band_of(deck.get("level")),
                          "canDo": (deck.get("canDo") or "").strip()})
    return found


def summarise(rows: list[dict], registry: dict) -> dict:
    functions = registry["functions"]
    by_course = collections.OrderedDict()
    unmatched, covered_anywhere = [], collections.Counter()
    for row in rows:
        course = by_course.setdefault(row["course"], {
            "course": row["course"], "language": row["language"], "levels": set(),
            "decks": 0, "measured": 0, "matched": 0, "unmatched": 0,
            "functions": collections.Counter(), "families": collections.Counter(),
            "bands": collections.Counter()})
        course["levels"].add(row["level"])
        course["decks"] += 1
        if not row["canDo"] or row["language"] not in SHIPPED:
            continue
        course["measured"] += 1
        function, keyword, matched = classify(row["canDo"], row["language"], functions)
        if not matched:
            course["unmatched"] += 1
            unmatched.append(row)
            continue
        course["matched"] += 1
        for hit in matched:
            course["functions"][hit["id"]] += 1
        course["families"][function["family"]] += 1
        course["bands"][row["level"]] += 1
        for hit in matched:
            covered_anywhere[hit["id"]] += 1
    for course in by_course.values():
        course["band"] = course["bands"].most_common(1)[0][0] if course["bands"] else "?"
    return {"by_course": by_course, "unmatched": unmatched, "covered": covered_anywhere}


def render(summary: dict, registry: dict) -> str:
    functions = registry["functions"]
    labels = {function["id"]: function for function in functions}
    courses = list(summary["by_course"].values())
    measured = sum(course["measured"] for course in courses)
    matched = sum(course["matched"] for course in courses)
    unmatched = sum(course["unmatched"] for course in courses)
    lines = ["# Which communicative functions the courses teach", "",
             "Generated by `python3 scripts/audit-functions.py --write`.", "",
             "The registry is `scripts/data/communication-functions.json` - %d functions over %d bands, each with"
             % (len(functions), len({f["band"] for f in functions})),
             "the stems its can-do would use. This is the other half of `docs/CAN_DO_AUDIT.md`: that one asks whether a",
             "can-do names a grammar form, this one asks which function the can-do performs and whether the band's",
             "functions are covered at all.", "",
             "**%d decks carry a can-do in one of the five shipped languages; %d (%.0f%%) resolve to a function, %d do not.**"
             % (measured, matched, 100.0 * matched / measured if measured else 0, unmatched),
             "An unmatched can-do is not a defect in the course: it is either a function the registry does not name yet",
             "or a can-do that states a skill rather than a function. Every one is listed below so it can be read.", ""]

    bands = collections.OrderedDict()
    for function in functions:
        bands.setdefault(function["band"], []).append(function)

    # a course's band is the band most of its decks carry; coverage is counted against the functions
    # that band introduces, because "somebody somewhere teaches it" is true of everything with 54 functions
    course_band = {course["course"]: course["band"] for course in courses}

    lines += ["## Coverage of each band's own functions", "",
              "A function counts as covered by a course when at least one deck of that course performs it. The question",
              "is not whether the platform teaches a function somewhere - with %d functions that is true of almost all of" % len(functions),
              "them - but whether each course at a band teaches the functions that band introduces. Courses with fewer",
              "than %d measured decks are left out of this table: a six-lesson diagnostic set cannot carry ten functions," % FULL_COURSE,
              "and counting it would read as a gap in the band.", "",
              "| band | functions | courses | covered by every course | covered by some | covered by none |",
              "|---|---|---|---|---|---|"]
    for band in bands:
        at_band = [course for course in courses if course_band.get(course["course"]) == band
                   and course["measured"] >= FULL_COURSE]
        if not at_band:
            at_band = [course for course in courses if course_band.get(course["course"]) == band]
        if not at_band:
            continue
        every, some, none = [], [], []
        for function in bands[band]:
            holders = [course for course in at_band if course["functions"].get(function["id"])]
            if len(holders) == len(at_band):
                every.append(function)
            elif holders:
                some.append(function)
            else:
                none.append(function)
        lines.append("| %s | %d | %d | %d | %d | %s |" % (
            band, len(bands[band]), len(at_band), len(every), len(some),
            ", ".join("%s (%s)" % (function["label"], function["id"]) for function in none) or "-"))
    lines.append("")
    lines += ["A band whose functions are covered by every course is a band whose communication syllabus is in place.",
              "A function covered by none is a gap in the course, not in the registry: the registry named it and no deck",
              "performs it.", ""]

    lines += ["## Families by band", "",
              "The share of each band's measured can-dos that land in each family. A band that is almost all",
              "`informational` is a syllabus about describing; a band with a `discourse` share is managing interaction.", "",
              "| band | measured | " + " | ".join(registry["families"]) + " |",
              "|---" * (len(registry["families"]) + 2) + "|"]
    # the column list is read from the registry, so a new family appears without an edit here
    families = list(registry["families"])
    totals = collections.defaultdict(collections.Counter)
    counts = collections.Counter()
    for course in courses:
        band = sorted(course["levels"])[0] if course["levels"] else "?"
        counts[band] += course["measured"]
        for family, value in course["families"].items():
            totals[band][family] += value
    for band in BANDS:
        if not counts[band]:
            continue
        cells = ["%.0f%%" % (100.0 * totals[band][family] / counts[band]) for family in families]
        lines.append("| %s | %d | %s |" % (band, counts[band], " | ".join(cells)))
    lines.append("")

    lines += ["## Per course", "",
              "| course | language | band | decks | measured | matched | its band's functions | top families |",
              "|---|---|---|---|---|---|---|---|"]
    for course in courses:
        band = course_band.get(course["course"], "?")
        own = [function for function in bands.get(band, [])]
        held = sum(1 for function in own if course["functions"].get(function["id"]))
        families_seen = ", ".join("%s %d" % (name, value)
                                  for name, value in course["families"].most_common(3))
        lines.append("| %s | %s | %s | %d | %d | %d | %d of %d | %s |" % (
            course["course"], course["language"], band, course["decks"],
            course["measured"], course["matched"], held, len(own), families_seen or "-"))
    lines.append("")

    openings = collections.Counter()
    for row in summary["unmatched"]:
        words = re.findall(r"[^\W\d_]+", row["canDo"].lower())[:3]
        if words:
            openings[" ".join(words)] += 1
    saturated = []
    for course in courses:
        if not course["matched"] or not course["functions"]:
            continue
        top_id, top = course["functions"].most_common(1)[0]
        if top >= 0.8 * course["matched"]:
            saturated.append((course["course"], labels[top_id]["label"], top, course["matched"]))
    lines += ["## Courses where one function takes almost every can-do", "",
              "A share of 80 % or more is a signal about the can-do text, not about the course: the exam courses state a",
              "skill per deck (`Can complete a full 40-minute listening paper`), so a single keyword such as `academic`",
              "captures the whole course. Read these rows as unclassified, not as an opinion-heavy syllabus.", ""]
    if saturated:
        lines += ["| course | function | decks | of matched |", "|---|---|---|---|"]
        for course_name, label, top, matched_count in sorted(saturated, key=lambda row: -row[2]):
            lines.append("| %s | %s | %d | %d |" % (course_name, label, top, matched_count))
    else:
        lines.append("None.")
    lines.append("")
    lines += ["## What the unmatched can-dos say", "",
              "The most common openings of the %d can-dos that name no function. A cluster here is a function the" % len(summary["unmatched"]),
              "registry does not name yet; a spread of one-offs is a can-do that states a skill or a grammar point.", "",
              "| opening | decks |", "|---|---|"]
    for phrase, count in openings.most_common(15):
        lines.append("| %s | %d |" % (phrase, count))
    lines.append("")
    topic_stems = ("talk about", "talk about", "parler de", "parler du", "parler des", "говорить о",
                   "говорить об", "μιλ", "hablar de", "falar de")
    topic = sum(1 for row in summary["unmatched"]
                if any(stem in fold(row["canDo"]) for stem in topic_stems))
    lines += ["",
              "**%d of the %d unmatched can-dos announce a topic rather than perform a function** - `I can talk about my" % (topic, len(summary["unmatched"])),
              "family`, `Je peux parler de mes vacances`. That is a real shape in this catalogue and not a registry gap: a",
              "topic statement says what the lesson is about, not what the learner does with the language, and no function",
              "list can classify it. `npm run audit:cando` finds the same lessons from the other side when the topic is a",
              "grammar form.", ""]
    lines += ["## Can-dos that resolve to no function", "",
              "Read these before trusting the percentages above: a function the registry does not name makes its band",
              "look thinner than it is.", ""]
    for row in summary["unmatched"][:60]:
        lines.append("- `%s` (%s): %s" % (row["course"], row["level"], row["canDo"]))
    if len(summary["unmatched"]) > 60:
        lines.append("- ... and %d more; `--course <id> --show 0` lists them for one course."
                     % (len(summary["unmatched"]) - 60))
    lines.append("")
    return "\n".join(lines)


TOPIC_STEMS = ("talk about", "parler de", "parler du", "parler des", "говорить о", "говорить об", "μιλ")


def manifest_ids() -> set:
    """Course ids the site can show, so the worklist does not queue decks no learner can reach."""
    with open(os.path.join(ROOT, "shared", "js", "auth-guard.js"), encoding="utf-8") as handle:
        source = handle.read()
    match = re.search(r"FULL_MANIFEST\s*=\s*(\[.*?\]);", source, re.S)
    if not match:
        raise SystemExit("FULL_MANIFEST not found in shared/js/auth-guard.js")
    return {entry.get("id") for entry in json.loads(match.group(1))
            if entry.get("status") not in ("not_yet_available", "hidden")}


def write_proposal(summary: dict) -> str:
    """The can-dos that announce a topic, grouped by course: the worklist for rewrite_cando.py."""
    topics = [row for row in summary["unmatched"]
              if any(stem in fold(row["canDo"]) for stem in TOPIC_STEMS)]
    published = manifest_ids()
    published_topics = [row for row in topics if row["course"] in published]
    lines = ["# Can-dos that announce a topic and should state a function", "",
             "Generated by `python3 scripts/audit-functions.py --proposal`. A can-do says what the learner can do;",
             "`I can talk about my family` says what the lesson is about, and no communicative function can be",
             "measured from it. Each entry is one edit in three places, and `scripts/content/rewrite_cando.py`",
             "applies a reviewed mapping to all of them at once:", "",
             "```json",
             '{"course": "general-en-a1", "curriculum": "curriculums/en/general/A1.json",',
             ' "lessons": [{"title": "<curriculum title>", "from": "<current can-do>",',
             '              "to": "<what the learner does with the language>"}]}',
             "```", "",
             "Write the replacement from the lesson's own vocabulary and grammar, not from the topic name: the",
             "point is that the lesson's material enables the function the can-do names.", "",
             "**%d can-dos over %d published courses, and %d over courses the manifest does not carry.**"
             % (len(published_topics), len({row["course"] for row in published_topics}),
                len(topics) - len(published_topics)), ""]
    by_course = collections.OrderedDict()
    for row in topics:
        by_course.setdefault(row["course"], []).append(row)
    orphans = [name for name in by_course if name not in published]
    for label, names in (("Published", [n for n in by_course if n in published]),
                         ("Not in the manifest", orphans)):
        if not names:
            continue
        lines.append("## %s courses (%d can-dos)" % (label, sum(len(by_course[n]) for n in names)))
        lines.append("")
        for course in sorted(names, key=lambda name: -len(by_course[name])):
            lines.append("### %s (%d)" % (course, len(by_course[course])))
            lines.append("")
            for row in by_course[course]:
                lines.append("- **%s** (%s): %s" % (row["title"], row["level"], row["canDo"]))
            lines.append("")
    if orphans:
        lines.append("The courses under *not in the manifest* carry decks no learner can reach. They are listed so")
        lines.append("the queue is complete, but rewriting them is not urgent, and some are leftovers of the retired")
        lines.append("A0 placeholder entries.")
        lines.append("")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--course")
    parser.add_argument("--show", type=int, default=0)
    parser.add_argument("--proposal", action="store_true")
    args = parser.parse_args()

    registry = load_registry()
    rows = decks()
    summary = summarise(rows, registry)

    if args.course:
        course = summary["by_course"].get(args.course)
        if not course:
            print("no course %s; %d courses carry decks" % (args.course, len(summary["by_course"])))
            return 2
        print("%s: %d decks, %d measured, %d matched" % (course["course"], course["decks"],
                                                         course["measured"], course["matched"]))
        for function_id, count in course["functions"].most_common():
            function = next(f for f in registry["functions"] if f["id"] == function_id)
            print("  %-4s %-16s %2d  %s" % (function_id, function["family"], count, function["label"]))
        shown = 0
        for row in summary["unmatched"]:
            if row["course"] != args.course or shown >= args.show:
                continue
            print("  unmatched: %s" % row["canDo"])
            shown += 1
        return 0

    if args.proposal:
        path = os.path.join(ROOT, "docs", "CAN_DO_REWRITE_PROPOSAL.md")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(write_proposal(summary))
        print("wrote docs/CAN_DO_REWRITE_PROPOSAL.md")
        return 0

    text = render(summary, registry)
    if args.check:
        current = open(REPORT, encoding="utf-8").read() if os.path.exists(REPORT) else ""
        if current != text:
            print("docs/COMMUNICATION_FUNCTIONS.md is stale; run npm run audit:functions", file=sys.stderr)
            return 1
        print("docs/COMMUNICATION_FUNCTIONS.md is current")
        return 0
    print(text)
    if args.write:
        with open(REPORT, "w", encoding="utf-8") as handle:
            handle.write(text)
        print("\nwrote docs/COMMUNICATION_FUNCTIONS.md")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
