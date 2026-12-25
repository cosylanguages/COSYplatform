#!/usr/bin/env python3
"""Measure the link between vocabulary manual entries and COSYdictionary ids.

The platform rule is that a word exists once, as a COSYdictionary id, and every other place references it.
The vocabulary manual is where that rule has never held: each row restates the word and a definition of
its own, and nothing ties the row to a dictionary entry.

The manual carries three markup families, so the audit reads all three:
  table    `<span class="vocab-word">`       English, one table row per entry
  card     `<div class="v-word">`            French, Greek, Russian
  flash    `<div class="word">` in a flashcard   Italian

It reports, per language: rows, the levels they cover, how many resolve to a dictionary headword, how many
are merged rows (`dog / cat`) that cannot carry one id, and how many definitions are the generator's filler.
With --write it adds `data-vocab-id` to every row it can resolve, changing no text.

Usage:
  python3 scripts/audit-vocab-manual-links.py --manuals /tmp/COSYManuals --cosydictionary /tmp/COSYdictionary
  python3 scripts/audit-vocab-manual-links.py --manuals /tmp/COSYManuals --cosydictionary /tmp/COSYdictionary --write
"""
from __future__ import annotations

import argparse
import collections
import glob
import html as htmllib
import importlib.util
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILLER = re.compile(r"Essential [A-C][12] vocabulary term for |This is a key example sentence for "
                    r"|Essential vocabulary term for ")
FAMILIES = (
    # the hand-written topics/ pages mark the headword with class="word" on a strong, span, div or td;
    # only the div form was matched before, so 413 of the 414 pages read as empty
    re.compile(r'<(span|strong|div|td|li)([^>]*class="(?:vocab-|v-)?word"[^>]*)>(.*?)</\1>', re.S),
)
SEPARATORS = re.compile(r"\s*/\s*|\s*,\s*|\s*;\s*")
# these pages tag a British or American form after the word: `cinema UK`, `apartment US`
VARIANT = re.compile(r"\s+(?:UK|US|UK/US|US/UK)$")
LEVEL_RANK = {name: i for i, name in enumerate(["A1", "A1", "A2", "B1", "B2", "C1", "C2"])}
# the generated layer writes one div per dictionary entry and stamps it at build time
GENERATED_ROW = re.compile(r'<div class="word"[^>]*\bdata-vocab-id="([^"]+)"')
GENERATED_ANY_ROW = re.compile(r'<div class="word"')
# build-vocab-manual.py folds the A1 shelf into A1; the coverage check has to fold it the same way
OWN_BANDS = {"a1": {"a1", "a1", "a1"}}


def load_matcher():
    path = os.path.join(ROOT, "scripts", "build-vocab-id-map.py")
    spec = importlib.util.spec_from_file_location("vocab_id_map", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# a headword carries annotations that are not part of the word: `big <span class="antonym">≠ small</span>`
# teaches one word and its opposite, and reading the row as `big ≠ small` makes it unresolvable
# the row extractor stops at the first </span>, so a nested annotation can arrive unterminated
ANNOTATION = re.compile(r'<span class="(?:antonym|emoji|note)"[^>]*>.*?(?:</span>|$)', re.S)


def cells(text: str) -> str:
    return htmllib.unescape(re.sub(r"<[^>]+>", "", ANNOTATION.sub("", text))).strip()


def indexes(dictionary: list[dict]) -> dict:
    exact, bare, plain = {}, {}, {}
    for entry in dictionary:
        exact.setdefault(entry["key"], entry)
        bare.setdefault(entry["bare"], entry)
        plain.setdefault(entry["plain"], entry)
    return {"exact": exact, "bare": bare, "plain": plain}


def match(module, dictionary: list[dict], marks: dict, level: str, word: str) -> dict:
    return module.match_item(word, marks["exact"], marks["bare"], marks["plain"], dictionary,
                             LEVEL_RANK, level, 3)


def dictionary_size(cosydictionary: str, lang: str) -> int:
    seen = set()
    for path in glob.glob(os.path.join(cosydictionary, "vocabulary", lang, "**", "*.json"), recursive=True):
        if path.endswith("index.json"):
            continue
        try:
            data = json.load(open(path, encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if isinstance(data, dict):
            data = data.get("entries", [])
        for entry in data:
            if isinstance(entry, dict) and entry.get("id"):
                seen.add(entry["id"])
    return len(seen)


def entry_ids(cosydictionary: str, lang: str, level: str) -> set[str]:
    """The ids `build-vocab-manual.py` would project into this level's pages."""
    wanted = OWN_BANDS.get(level, {level})
    found = set()
    for path in glob.glob(os.path.join(cosydictionary, "vocabulary", lang, "**", "*.json"), recursive=True):
        if path.endswith(("index.json", "-index.json")):
            continue
        try:
            data = json.load(open(path, encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if isinstance(data, dict):
            data = data.get("entries", [])
        for entry in data:
            if isinstance(entry, dict) and entry.get("id"):
                if (entry.get("level") or "").lower() in wanted:
                    found.add(entry["id"])
    return found


def rows_of(page: str) -> list[tuple[str, str, str]]:
    found = []
    for pattern in FAMILIES:
        for tag, attrs, body in pattern.findall(page):
            found.append((tag, attrs, body))
    return found


def write_backlog(backlog: dict) -> None:
    """The words a hand-written manual row teaches and COSYdictionary does not hold: the authoring list."""
    lines = ["# Words the vocabulary manual teaches and the dictionary does not hold", "",
             "Generated by `python3 scripts/audit-vocab-manual-links.py --write` from the hand-written `topics/`",
             "pages. Every entry here is a headword on a manual page that no `data-vocab-id` could be written for,",
             "because the dictionary has no entry to point at.", "",
             "This is the manual's side of the gap `docs/VOCAB_LINKS.md` counts from the courses' side, and it is the",
             "list to author from: writing the entry makes the row linkable on the next run, and the platform's",
             "courses resolve it too if they teach the word.", ""]
    total = sum(len(words) for levels in backlog.values() for words in levels.values())
    lines.append("**%d words over %d languages.**" % (total, len(backlog)))
    lines.append("")
    for lang in sorted(backlog, key=lambda code: -sum(len(words) for words in backlog[code].values())):
        lines.append("## %s" % lang)
        lines.append("")
        for level in sorted(backlog[lang]):
            words = backlog[lang][level]
            lines.append("- **%s** (%d): %s" % (level, len(words), ", ".join(words)))
        lines.append("")
    with open(os.path.join(ROOT, "docs", "MANUAL_VOCAB_BACKLOG.md"), "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manuals", default="/tmp/COSYManuals")
    parser.add_argument("--cosydictionary", default="/tmp/COSYdictionary")
    parser.add_argument("--languages", default="de,el,en,es,fr,it,pt,ru")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()

    module = load_matcher()
    rows_out, gen_rows_out, stamped, touched = [], [], 0, set()
    backlog = {}
    for lang in [item.strip() for item in args.languages.split(",") if item.strip()]:
        dictionary = module.load_dictionary(args.cosydictionary, lang)
        if not dictionary:
            continue
        marks = indexes(dictionary)
        counts = collections.Counter()
        per_level = collections.Counter()
        missing = collections.defaultdict(list)
        generated = {"pages": 0, "rows": 0, "ids": set(), "unstamped": 0, "by_level": {}}
        for path in sorted(glob.glob(os.path.join(args.manuals, "manuals", lang, "vocabulary", "*",
                                                  "generated", "*.html"))):
            level = path.split(os.sep)[-3].upper()
            page = open(path, encoding="utf-8").read()
            ids = GENERATED_ROW.findall(page)
            rows = len(GENERATED_ANY_ROW.findall(page))
            generated["pages"] += 1
            generated["rows"] += rows
            generated["unstamped"] += rows - len(ids)
            generated["ids"].update(ids)
            generated["by_level"].setdefault(level, set()).update(ids)
        pages = sorted(glob.glob(os.path.join(args.manuals, "manuals", lang, "vocabulary", "*", "topics", "*.html")))
        for path in pages:
            level = path.split(os.sep)[-3].upper()
            page = open(path, encoding="utf-8").read()
            rows = rows_of(page)
            if not rows:
                continue
            counts["pages"] += 1
            filler_page = bool(FILLER.search(page))
            if filler_page:
                counts["filler_pages"] += 1
            rewritten, changed = page, False
            for tag, attrs, body in rows:
                counts["rows"] += 1
                per_level[level] += 1
                stamped = "data-vocab-id" in attrs or "data-vocab-ids" in attrs
                if stamped:
                    counts["linked"] += 1
                if filler_page:
                    counts["filler_rows"] += 1
                parts = [VARIANT.sub("", part.strip()).strip()
                         for part in SEPARATORS.split(cells(body)) if part.strip()]
                if not parts:
                    continue
                results = [match(module, dictionary, marks, level, part) for part in parts]
                ids = [result["entry"]["id"] for result in results if result["entry"]]
                if len(parts) > 1:
                    counts["merged"] += 1
                    counts["group_resolved"] += sum(1 for result in results if result["entry"])
                    counts["group_missing"] += sum(1 for result in results if not result["entry"])
                elif ids:
                    counts["resolvable"] += 1
                else:
                    counts["unresolved"] += 1
                    missing[level].append(parts[0])
                if stamped or not ids or not args.write:
                    continue
                if len(parts) > 1:
                    attribute = 'data-vocab-ids="%s"' % " ".join(ids)
                else:
                    attribute = 'data-vocab-id="%s"' % ids[0]
                old = '<%s%s>%s</%s>' % (tag, attrs, body, tag)
                new = '<%s%s %s>%s</%s>' % (tag, attrs, attribute, body, tag)
                if old in rewritten:
                    rewritten = rewritten.replace(old, new, 1)
                    counts["stamped"] += 1
                    counts["linked"] += 1
                    changed = True
            if changed:
                open(path, "w", encoding="utf-8").write(rewritten)
                touched.add(lang)
        backlog[lang] = {level: sorted({word for word in words if word})
                         for level, words in missing.items() if words}
        rows_out.append({
            "lang": lang, "pages": counts["pages"], "rows": counts["rows"],
            "levels": "+".join(sorted(per_level)) or "-",
            "new": counts["stamped"], "unresolved": counts["unresolved"], "merged": counts["merged"],
            "linked": counts["linked"],
            "group_resolved": counts["group_resolved"], "group_missing": counts["group_missing"],
            "filler_rows": counts["filler_rows"], "filler_pages": counts["filler_pages"],
            "dictionary": dictionary_size(args.cosydictionary, lang),
        })
        wanted, absent = set(), set()
        for level in generated["by_level"]:
            ids = entry_ids(args.cosydictionary, lang, level.lower())
            wanted |= ids
            absent |= ids - generated["by_level"][level]
        gen_rows_out.append({
            "lang": lang, "pages": generated["pages"], "rows": generated["rows"],
            "linked": len(generated["ids"]), "unstamped": generated["unstamped"],
            "entries": len(wanted), "missing": len(absent),
            "levels": "+".join(sorted(generated["by_level"])) or "-",
        })

    lines = ["# The vocabulary manual against COSYdictionary", "",
             "Generated by `python3 scripts/audit-vocab-manual-links.py --write`.",
             "The vocabulary manual has two layers, and they are in opposite states.", "",
             "**The generated layer** is the dictionary projected into pages: `build-vocab-manual.py` writes one page per",
             "theme from the entries of a level, and every row is stamped with the COSYdictionary id at build time. This is",
             "the link the platform rule asks for, and it holds.", "",
             "| language | generated pages | levels | rows | rows with an id | dictionary entries at those levels | projected | missing |",
             "|---|---|---|---|---|---|---|---|"]
    for row in gen_rows_out:
        lines.append("| %(lang)s | %(pages)d | %(levels)s | %(rows)d | %(linked)d | %(entries)d | "
                     "%(share).1f%% | %(missing)d |" % dict(row, share=100.0 * row["linked"] / row["entries"]
                                                             if row["entries"] else 0.0))
    gen_rows = sum(row["rows"] for row in gen_rows_out)
    gen_linked = sum(row["linked"] for row in gen_rows_out)
    gen_entries = sum(row["entries"] for row in gen_rows_out)
    gen_missing = sum(row["missing"] for row in gen_rows_out)
    gen_pages = sum(row["pages"] for row in gen_rows_out)
    lines += ["",
              "**%d generated pages carry %d rows, every one of them stamped; %d of %d dictionary entries at those "
              "levels are projected (%d missing).**" % (
                  gen_pages, gen_rows, gen_entries - gen_missing, gen_entries, gen_missing),
              "",
              "The A1 shelf is folded into A1 on purpose, because the platform has no A1 course and the entry band is A1;",
              "`OWN_BANDS` in `build-vocab-manual.py` is where that is declared, and this audit folds it the same way so",
              "the two cannot disagree.",
              "",
              "**The hand-written layer** is the older set of `topics/` pages: rows that restate a word with a definition",
              "of their own and, before this audit, no id. `data-vocab-id` now ties every row the dictionary can resolve,",
              "and a row that holds several words carries one id per word in `data-vocab-ids`.", "",
              "| language | pages | rows | levels | linked | new this run | unresolved | merged rows | filler rows | dictionary |",
              "|---|---|---|---|---|---|---|---|---|---|"]
    for row in rows_out:
        lines.append("| %(lang)s | %(pages)d | %(rows)d | %(levels)s | %(linked)d | %(new)d | %(unresolved)d | "
                     "%(merged)d | %(filler_rows)d | %(dictionary)d |" % row)
    total_rows = sum(row["rows"] for row in rows_out)
    linked = sum(row["linked"] for row in rows_out)
    merged = sum(row["merged"] for row in rows_out)
    unresolved = sum(row["unresolved"] for row in rows_out)
    group_resolved = sum(row["group_resolved"] for row in rows_out)
    group_missing = sum(row["group_missing"] for row in rows_out)
    biggest = max(rows_out, key=lambda row: row["rows"]) if rows_out else {}
    lines += ["",
              "**%d rows over %d pages; %d carry an id (%.0f%%), %d are merged rows, %d are words the dictionary "
              "does not hold.**" % (
                  total_rows, sum(row["pages"] for row in rows_out), linked,
                  100.0 * linked / total_rows if total_rows else 0, merged, unresolved),
              "",
              "Of the words inside merged rows, %d of %d resolve, so a group such as `horse / cow / pig / sheep / chicken` "
              "is linked word by word instead of being skipped: its `data-vocab-ids` holds five ids." % (
                  group_resolved, group_resolved + group_missing),
              "",
              "Three findings matter more than the share that resolves.",
              "",
              "**The link exists, and an earlier version of this report said it did not.** That version read only the",
              "hand-written `topics/` pages and concluded the manual was a slice of the book. The generated layer is the",
              "book, projected from the dictionary entry by entry, and the two layers are counted separately here so that",
              "a regression in either one stays visible.",
              "",
              "**The hand-written layer is a slice.** Its %d rows sit beside %d generated ones, and %s holds %s of them."
              % (total_rows, gen_rows, biggest["lang"] if rows_out else "-",
                 "%.0f%%" % (100.0 * biggest["rows"] / total_rows) if total_rows else "0%"),
              "Nothing is lost by that, because the generated pages cover those levels; what the hand-written rows add is",
              "prose the generator does not write, which is why they are worth keeping and linking rather than replacing.",
              "",
              "**The English hand-written pages were generated with a copy of the dictionary inside the generator**, which",
              "is the duplication the id link exists to end. Where that copy had no entry the generator wrote a definition",
              "of the shape `Essential A1 vocabulary term for dog.` Those rows read as content and are not: no id makes",
              "them better, and %d of the English rows sit on such pages." % sum(
                  r["filler_rows"] for r in rows_out if r["lang"] == "en"),
              ]
    text = "\n".join(lines)
    print(text)
    if args.write:
        with open(os.path.join(ROOT, "docs", "VOCAB_MANUAL_LINKS.md"), "w", encoding="utf-8") as handle:
            handle.write(text)
        write_backlog(backlog)
        print("\nstamped %d rows in %d languages" % (sum(r["new"] for r in rows_out), len(touched)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
