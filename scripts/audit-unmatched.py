#!/usr/bin/env python3
"""Sort the can-dos that match no function into the two reasons they do not.

`audit:functions` reports 1 019 decks whose can-do resolves to none of the 54 functions. That number
only means something once it is split, because there are two unrelated causes:

  registry gap   the can-do names a real communicative function, but the registry has no keyword for it
  not a function the can-do names a grammar form, a fragment, or nothing at all

The first is a keyword list to extend; the second is content work. Mixing them is how a number looks
like progress when it is not, so this writes the split and groups the registry gaps by leading verb -
the verb is what a keyword list is organised by.

Reads the same registry and the same classifier as `audit-functions.py` and `audit-can-do.py`, so the
three reports cannot disagree about a single can-do.

Usage:
  python3 scripts/audit-unmatched.py            # report to stdout
  python3 scripts/audit-unmatched.py --write    # docs/UNMATCHED_CAN_DOS.md
"""
from __future__ import annotations

import collections
import importlib.util
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(name: str, relative: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, relative))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


functions = load("cosy_functions", "scripts/audit-functions.py")
can_do = load("cosy_can_do", "scripts/audit-can-do.py")

PREFIXES = ("i can ", "can ", "je peux ", "peut ", "я могу ", "может ", "μπορώ να ", "μπορεί να ")
# the first word of a can-do is the verb that says what the learner does; a keyword list is built around
# those verbs, so the gaps are grouped by them rather than by course
STOP_HEADS = {"", "the", "a", "an", "my", "our", "this", "that", "it", "de", "le", "la", "les", "un",
              "une", "des", "mon", "ma", "mes", "в", "на", "о", "об", "с", "и", "το", "τη", "την", "τον"}

# an exam course states what the learner can do under exam conditions ("complete a 40-minute paper"). That
# is a real can-do and a different kind of claim from a communicative function, and the registry does not
# model it on purpose, so it must not be counted as a keyword that is missing.
EXAM_COURSE = re.compile(r"^(exam|mock|test)-")
EXAM_WORDS = ("exam", "paper", "mock", "test", "module", "section", "timed", "minute")
# exercise instructions describe the classroom activity, not what the learner can do outside it
ACTIVITY_HEADS = ("complete", "fill", "match", "answer", "read", "listen", "practise", "practice",
                  "repeat", "choose", "select", "tick", "circle", "order", "translate", "copy", "put",
                  "identify", "extract", "scan", "skim", "structure", "sustain", "participate")


# Five things the courses teach that no function in the registry covers. Reading the unmatched list by
# leading verb hid them: each is spread over several verbs and several languages, so it looked like
# keyword noise. These are content holes in the 54-family model, not missing keywords.
HOLES = [
    ("writing a text",
     (r"(?<![a-z])(write|writing|wrote|written)\b", "написа", "писать ", "ecrire", "rediger",
      "γραψω", "γραφω", "scrivere"),
     "the registry has no productive-writing function: 57 families, not one of them a written message, "
     "essay or report, while exam and professional courses state exactly that"),
    ("pronunciation and sounds",
     ("prononc", "произнос", "προφερ", "pronunci", "aussprach", "pronunciar"),
     "pronunciation is taught in every A level and stated as a can-do, and no family names it"),
    ("numbers and counting",
     (r"\bcount(ing|s)?\b", r"\bnumbers?\b", "compter", "счита", "числ", "μετρ", "numeri", "contar"),
     "numbers appear in the first weeks of every course; the closest family is time and dates"),
    ("spelling and the alphabet",
     ("spell", "alphabet", "αλφαβητ", "алфавит", "epeler", "ortograf", "buchstabier"),
     "spelling your name is an A1 function in four languages and belongs to no family"),
    ("building words",
     ("word famil", r"\broots?\b", "prefix", "suffix", "prefik", "суффикс", "приставк",
      "οικογενει", "familia de palabras"),
     "word formation is a lesson type at B1 and above, and the registry has no family for it"),
]


def hole_of(cando: str) -> str | None:
    """Stems are matched with care: `count` inside `countries` and `discount`, and `писа` inside
    `записаться`, invented three holes out of nothing on the first run of this report."""
    text = functions.fold(cando)
    for name, stems, _ in HOLES:
        for stem in stems:
            if stem.startswith("(?") or stem.startswith("\\b"):
                if re.search(stem, text):
                    return name
            elif stem in text:
                return name
    return None


def head_of(cando: str) -> str:
    text = functions.fold(cando)
    for prefix in PREFIXES:
        if text.startswith(prefix):
            text = text[len(prefix):]
            break
    for word in text.split():
        if word not in STOP_HEADS:
            return word
    return "(none)"


def build() -> dict:
    registry = functions.load_registry()
    rows = functions.decks()
    summary = functions.summarise(rows, registry)
    published = functions.manifest_ids()

    buckets = collections.OrderedDict(
        (name, []) for name in ("registry gap", "exam task", "activity", "form-first", "empty"))
    for row in summary["unmatched"]:
        verdict = can_do.classify(row["canDo"])
        row = dict(row, verdict=verdict)
        text = functions.fold(row["canDo"])
        if verdict == "empty":
            buckets["empty"].append(row)
        elif verdict == "form-first":
            buckets["form-first"].append(row)
        elif EXAM_COURSE.match(row["course"]) or any(word in text for word in EXAM_WORDS):
            buckets["exam task"].append(row)
        elif head_of(row["canDo"]).startswith(ACTIVITY_HEADS):
            buckets["activity"].append(row)
        else:
            buckets["registry gap"].append(row)

    holes = collections.OrderedDict((name, []) for name, _, _ in HOLES)
    for row in buckets["registry gap"]:
        name = hole_of(row["canDo"])
        if name:
            holes[name].append(row)
    for name in holes:
        buckets["registry gap"] = [row for row in buckets["registry gap"] if hole_of(row["canDo"]) != name]

    heads = collections.Counter()
    for row in buckets["registry gap"]:
        heads[head_of(row["canDo"])] += 1

    courses = collections.Counter()
    for name, rows_in_bucket in buckets.items():
        for row in rows_in_bucket:
            if row["course"] in published:
                courses[(name, row["course"])] += 1

    return {"buckets": buckets, "heads": heads, "courses": courses, "holes": holes,
            "measured": sum(1 for row in rows if row["canDo"] and row["language"] in functions.SHIPPED),
            "unmatched": len(summary["unmatched"])}


def render(report: dict) -> str:
    total = report["unmatched"]
    lines = [
        "# What the unmatched can-dos are actually saying",
        "",
        "Generated by `python3 scripts/audit-unmatched.py --write`. `audit:functions` counts the decks whose",
        "can-do resolves to none of the 54 functions; this splits that count by *why*, because the two",
        "reasons call for different work:",
        "",
        "- **registry gap** - the can-do names a real function, and the keyword list has no entry for it.",
        "  The fix is a keyword; the lesson is already right.",
        "- **form-first** - the can-do names a grammar form (`I can use the present perfect`). `audit:cando`",
        "  already measures this class; here it is only the share of the unmatched total.",
        "- **exam task** - the can-do states what the learner does under exam conditions (`complete a",
        "  40-minute paper`). A real claim, and a different kind from a communicative function: the",
        "  registry does not model it on purpose, so this is not a keyword that is missing.",
        "- **activity** - the can-do states a classroom activity (`complete`, `match`, `read`). The learner",
        "  does something with the language, but not something they would do outside the lesson.",
        "- **empty** - the deck carries no can-do at all. Content, not wording.",
        "",
        "**%d of %d measured decks match no function: %d registry gap, %d exam task, %d activity, "
        "%d form-first, %d empty.**"
        % (total, report["measured"],
           len(report["buckets"]["registry gap"]) + sum(len(rows) for rows in report["holes"].values()),
           len(report["buckets"]["exam task"]),
           len(report["buckets"]["activity"]),
           len(report["buckets"]["form-first"]),
           len(report["buckets"]["empty"])),
        "",
    ]

    lines += ["## Five functions no family covers", "",
              "These are the can-dos that a keyword cannot fix, because the 54-family model has no home for",
              "them. Each is taught by the courses and stated as a can-do, so the family list is short, not",
              "the keywords. The registry-gap count above includes these %d." %
              sum(len(rows) for rows in report["holes"].values()), "",
              "| missing function | can-dos | why |", "|---|---|---|"]
    for name, _, why in HOLES:
        rows = report["holes"][name]
        lines.append("| %s | %d | %s |" % (name, len(rows), why))
    lines.append("")
    for name, _, _ in HOLES:
        rows = report["holes"][name]
        if not rows:
            continue
        lines += ["### %s" % name, ""]
        for row in rows[:4]:
            lines.append("- **%s** (%s): %s" % (row["title"], row["course"], row["canDo"]))
        lines.append("")

    lines += ["## The remaining registry gaps, by leading verb", "",
              "The first word of a can-do is what the learner does; a keyword list is organised by those",
              "verbs. A verb with many entries and no keyword is the cheap fix.", "",
              "| leading verb | can-dos |", "|---|---|"]
    for verb, count in report["heads"].most_common(30):
        lines.append("| %s | %d |" % (verb, count))
    lines.append("")

    lines += ["## Registry gaps on published courses", ""]
    published_rows = [(course, count) for (bucket, course), count in report["courses"].items()
                      if bucket == "registry gap"]
    if not published_rows:
        lines.append("None: every registry gap sits on a course the manifest does not carry.")
    else:
        lines += ["| course | can-dos |", "|---|---|"]
        for course, count in sorted(published_rows, key=lambda pair: -pair[1]):
            lines.append("| %s | %d |" % (course, count))
    lines.append("")

    lines += ["## Samples", "",
              "Twenty registry gaps, so the next keyword can be chosen from text rather than from a count.", ""]
    for row in report["buckets"]["registry gap"][:20]:
        lines.append("- **%s** (%s): %s" % (row["title"], row["course"], row["canDo"]))
    lines.append("")
    lines += ["Twenty form-first can-dos, for the same reason.", ""]
    for row in report["buckets"]["form-first"][:20]:
        lines.append("- **%s** (%s): %s" % (row["title"], row["course"], row["canDo"]))
    lines.append("")

    lines += ["## What this changes", "",
              "A registry gap is one line in `scripts/data/communication-functions.json`. Until the split",
              "existed, the 1 019 were read as one backlog and the cheap half was invisible.", ""]
    return "\n".join(lines)


def main() -> int:
    report = build()
    text = render(report)
    if "--write" in os.sys.argv:
        with open(os.path.join(ROOT, "docs", "UNMATCHED_CAN_DOS.md"), "w", encoding="utf-8") as handle:
            handle.write(text)
        print("wrote docs/UNMATCHED_CAN_DOS.md")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
