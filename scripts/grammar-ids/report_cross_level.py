#!/usr/bin/env python3
"""List the lessons that link to a manual page above their own level.

A lesson may revisit grammar from a lower level on purpose -- B2 reviews the B1 passive with new detail, and the
notes in `AGENTS.md` say repeated themes with added rules are intended. Linking *upwards* is different: a learner
at A1 who is sent to an A2 page is asked to read material written for a band they have not reached.

The report separates the two directions. Downward links are counted and left alone. Upward links are listed with
one question attached: does a page with the same slug exist at the lesson's own level?

  - if yes, the wiring picked the wrong page and should be remapped;
  - if no, the manual has no own-level page for that topic, so either the page is missing from the manual or the
    cross-level reference is the decision -- and that decision belongs to the reviewer, not the script.

    python3 scripts/grammar-ids/report_cross_level.py --manuals /workspace/COSYmanuals --write
"""
import argparse
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ORDER = {"a1": 0, "a1": 1, "a2": 2, "b1": 3, "b2": 4, "c1": 5, "c2": 6}
ID = re.compile(r"^([a-z]{2})-([a-z0-9]+)-(.+)$")


def page_exists(manuals, lang, level, slug):
    return os.path.exists(os.path.join(manuals, "manuals", lang, "grammar", level, "topics", f"{slug}.html"))


def collect(manuals):
    upward, downward, resolved = [], 0, 0
    for path in sorted(glob.glob(os.path.join(ROOT, "curriculums", "*", "*", "*.json"))):
        lang, track = path.split(os.sep)[-3], path.split(os.sep)[-2]
        level = os.path.basename(path)[:-5].lower()
        if level not in ORDER:
            continue
        data = json.load(open(path, encoding="utf-8"))
        for unit in data.get("units", []):
            for lesson in unit.get("lessons", []):
                for grammar_id in lesson.get("grammarIds") or []:
                    match = ID.match(grammar_id)
                    if not match or match.group(2) not in ORDER:
                        continue
                    resolved += 1
                    page_level = match.group(2)
                    if page_level == level:
                        continue
                    if ORDER[page_level] < ORDER[level]:
                        downward += 1
                        continue
                    upward.append({
                        "lang": lang, "track": track, "level": level, "title": lesson.get("title", ""),
                        "id": grammar_id, "page_level": page_level,
                        "own_level_page": page_exists(manuals, match.group(1), level, match.group(3)),
                    })
    return upward, downward, resolved


def render(upward, downward, resolved):
    wrong_page = [r for r in upward if r["own_level_page"]]
    missing_page = [r for r in upward if not r["own_level_page"]]
    lines = [
        "# Grammar links that cross a level",
        "",
        f"{resolved} grammar links resolve to a manual page. {downward} point down a level and are revisits:",
        "B2 reviewing the B1 passive with new detail is intended, so the script does not flag them.",
        "",
        f"{len(upward)} point **up** a level. That is the list below.",
        "",
        f"- **{len(wrong_page)}** could be fixed by wiring: a page with the same slug exists at the lesson's own",
        "  level, so the mapping chose the wrong page.",
        f"- **{len(missing_page)}** have no own-level page: the manual has no page for that topic at that level.",
        "  Either the page is missing from the manual, or teaching the topic a level early is the decision.",
        "  That is a content call, not a mapping bug, so nothing here was changed by the audit.",
        "",
    ]
    if wrong_page:
        lines += ["## Rewire: an own-level page exists", "",
                  "| lang | track | level | lesson | link |", "|---|---|---|---|---|"]
        for row in sorted(wrong_page, key=lambda r: (r["lang"], r["level"], r["id"])):
            lines.append(f"| {row['lang']} | {row['track']} | {row['level'].upper()} | {row['title']} | "
                         f"`{row['id']}` |")
        lines.append("")
    lines += ["## Content call: no page at that level", "",
              "| lang | track | level | lesson | link | page level |", "|---|---|---|---|---|---|"]
    for row in sorted(missing_page, key=lambda r: (r["lang"], ORDER[r["level"]], r["id"])):
        lines.append(f"| {row['lang']} | {row['track']} | {row['level'].upper()} | {row['title']} | "
                     f"`{row['id']}` | {row['page_level'].upper()} |")
    if not missing_page:
        lines.append("| — | — | — | — | — | — |")

    by_lang = {}
    for row in missing_page:
        by_lang.setdefault((row["lang"], row["level"]), 0)
        by_lang[(row["lang"], row["level"])] += 1
    if by_lang:
        lines += ["", "### Where the gaps sit", ""]
        for (lang, level), count in sorted(by_lang.items(), key=lambda kv: (kv[0][0], ORDER[kv[0][1]])):
            lines.append(f"- {lang} {level.upper()}: **{count}** links with no own-level page")
    lines += ["", "## How to re-run", "",
              "```bash",
              "python3 scripts/grammar-ids/report_cross_level.py --manuals /workspace/COSYmanuals --write",
              "```", ""]
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manuals", default="/workspace/COSYmanuals")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if not os.path.isdir(os.path.join(args.manuals, "manuals")):
        raise SystemExit(f"no manuals checkout at {args.manuals}; pass --manuals")
    upward, downward, resolved = collect(args.manuals)
    wrong = sum(1 for r in upward if r["own_level_page"])
    print(f"links {resolved} | down {downward} | up {len(upward)} (rewirable {wrong}, no page {len(upward) - wrong})")
    if args.write:
        out = os.path.join(ROOT, "docs", "grammar-id-review", "cross-level-links.md")
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, "w", encoding="utf-8").write(render(upward, downward, resolved))
        print(f"wrote {out}")


if __name__ == "__main__":
    main()
