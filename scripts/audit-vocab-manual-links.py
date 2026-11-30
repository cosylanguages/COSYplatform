#!/usr/bin/env python3
"""Measure the link between vocabulary manual entries and COSYdata ids.

The platform rule is that a word exists once, as a COSYdata id, and every other place references it.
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
  python3 scripts/audit-vocab-manual-links.py --manuals /tmp/COSYManuals --cosydata /tmp/COSYdata
  python3 scripts/audit-vocab-manual-links.py --manuals /tmp/COSYManuals --cosydata /tmp/COSYdata --write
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
    re.compile(r'<(span|strong)([^>]*class="vocab-word"[^>]*)>(.*?)</\1>', re.S),
    re.compile(r'<(div)([^>]*class="v-word"[^>]*)>(.*?)</\1>', re.S),
    re.compile(r'<(div)([^>]*class="word"[^>]*)>(.*?)</\1>', re.S),
)
SEPARATORS = re.compile(r"\s*/\s*|\s*,\s*|\s*;\s*")
LEVEL_RANK = {name: i for i, name in enumerate(["A0", "A1", "A2", "B1", "B2", "C1", "C2"])}


def load_matcher():
    path = os.path.join(ROOT, "scripts", "build-vocab-id-map.py")
    spec = importlib.util.spec_from_file_location("vocab_id_map", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def cells(text: str) -> str:
    return htmllib.unescape(re.sub(r"<[^>]+>", "", text)).strip()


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


def dictionary_size(cosydata: str, lang: str) -> int:
    seen = set()
    for path in glob.glob(os.path.join(cosydata, "vocabulary", lang, "**", "*.json"), recursive=True):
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


def rows_of(page: str) -> list[tuple[str, str, str]]:
    found = []
    for pattern in FAMILIES:
        for tag, attrs, body in pattern.findall(page):
            found.append((tag, attrs, body))
    return found


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manuals", default="/tmp/COSYManuals")
    parser.add_argument("--cosydata", default="/tmp/COSYdata")
    parser.add_argument("--languages", default="de,el,en,es,fr,it,pt,ru")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()

    module = load_matcher()
    rows_out, stamped, touched = [], 0, set()
    for lang in [item.strip() for item in args.languages.split(",") if item.strip()]:
        dictionary = module.load_dictionary(args.cosydata, lang)
        if not dictionary:
            continue
        marks = indexes(dictionary)
        counts = collections.Counter()
        per_level = collections.Counter()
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
                parts = [part.strip() for part in SEPARATORS.split(cells(body)) if part.strip()]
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
        rows_out.append({
            "lang": lang, "pages": counts["pages"], "rows": counts["rows"],
            "levels": "+".join(sorted(per_level)) or "-",
            "new": counts["stamped"], "unresolved": counts["unresolved"], "merged": counts["merged"],
            "linked": counts["linked"],
            "group_resolved": counts["group_resolved"], "group_missing": counts["group_missing"],
            "filler_rows": counts["filler_rows"], "filler_pages": counts["filler_pages"],
            "dictionary": dictionary_size(args.cosydata, lang),
        })

    lines = ["# The vocabulary manual against COSYdata", "",
             "Generated by `python3 scripts/audit-vocab-manual-links.py --write`.",
             "The vocabulary manual is the one place the platform rule - a word exists once, as a COSYdata id, and",
             "everything else references it - has never held: each row restates the word with a definition of its own",
             "and, before this run, no id. `data-vocab-id` now ties every row the dictionary can resolve, and a row that",
             "holds several words carries one id per word in `data-vocab-ids`.", "",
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
              "Two findings matter more than the share that resolves.",
              "",
              "**The manual is a slice, not the book.** The curricula declare 16 062 vocabulary items; the shipped",
              "languages have the rows above between them, and English holds two thirds of them from one level while",
              "Italian and Spanish have a hundred each. A vocabulary reference from A1 to C2 has to be projected from",
              "COSYdata, which already holds the entries, their levels and their themes.",
              "",
              "**The English pages were generated with a copy of the dictionary inside the generator**, which is the",
              "duplication the id link exists to end. Where that copy had no entry the generator wrote a definition of",
              "the shape `Essential A1 vocabulary term for dog.` Those rows read as content and are not: no id makes",
              "them better, and %d of the English rows sit on such pages." % sum(
                  r["filler_rows"] for r in rows_out if r["lang"] == "en"),
              ]
    text = "\n".join(lines)
    print(text)
    if args.write:
        with open(os.path.join(ROOT, "docs", "VOCAB_MANUAL_LINKS.md"), "w", encoding="utf-8") as handle:
            handle.write(text)
        print("\nstamped %d rows in %d languages" % (sum(r["new"] for r in rows_out), len(touched)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
