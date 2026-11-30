#!/usr/bin/env python3
"""Project a level's dictionary entries into vocabulary manual pages.

The vocabulary manual is the place the architecture wants to be the reference: one page per theme, every row an
entry that exists once in COSYdata and carries its id. Today's pages were written by hand (2 740 rows over the
whole shelf, two thirds of them English A1) and each row restates the word with a definition of its own. This
script builds the other kind of page: the dictionary is the content, the page is the projection.

One page per theme, every entry of the level that names that theme, each row carrying `data-vocab-id`. Nothing is
invented: the word, its form and gender, its transcription, its definition and its example all come from COSYdata,
and a language with no entry in `scripts/data/theme-labels.json` for a theme gets the slug and a line in the report
rather than an English heading on a monolingual page.

    python3 scripts/build-vocab-manual.py --cosydata /tmp/COSYdata --manuals /tmp/COSYManuals --lang it --level a2
    python3 scripts/build-vocab-manual.py --cosydata /tmp/COSYdata --manuals /tmp/COSYManuals --lang it --level a2 --write
"""
from __future__ import annotations

import argparse
import collections
import glob
import html
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVEL_NAMES = {"a1": "A0-A1", "a2": "A2", "b1": "B1", "b2": "B2", "c1": "C1", "c2": "C2"}
OWN_BANDS = {"a1": {"a0", "a0_a1", "a1"}}


def labels() -> dict:
    return json.load(open(os.path.join(ROOT, "scripts", "data", "theme-labels.json"), encoding="utf-8"))


def entries(cosydata: str, lang: str, level: str) -> list[dict]:
    wanted = OWN_BANDS.get(level, {level})
    out, seen = [], set()
    for path in sorted(glob.glob(os.path.join(cosydata, "vocabulary", lang, "**", "*.json"), recursive=True)):
        if path.endswith(("index.json", "-index.json")):
            continue
        try:
            data = json.load(open(path, encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if isinstance(data, dict):
            data = data.get("entries", [])
        for entry in data:
            if not isinstance(entry, dict) or not entry.get("id"):
                continue
            if (entry.get("level") or "").lower() not in wanted:
                continue
            if entry["id"] in seen:
                continue
            seen.add(entry["id"])
            out.append(entry)
    return out


def pos_label(entry: dict, table: dict) -> str:
    form = (entry.get("form") or "").lower()
    label = table.get("forms", {}).get(entry.get("language", ""), {}).get(form, "")
    gender = table.get("forms", {}).get("gender", {}).get((entry.get("gender") or "").lower(), "")
    if gender and form == "noun":
        label = f"{label}{gender}".strip()
    return label


def card(entry: dict, table: dict) -> str:
    word = html.escape(entry.get("word") or "")
    definition = html.escape((entry.get("definitions") or [""])[0])
    example = html.escape((entry.get("examples") or [""])[0])
    label = html.escape(pos_label(entry, table))
    transcription = html.escape(entry.get("transcription") or "")
    parts = []
    if transcription:
        parts.append(f'<div class="tag">{transcription}</div>')
    parts += [f'<div class="word" data-vocab-id="{html.escape(entry["id"])}">{word}</div>',
              f'<div class="definition">{label + " · " if label else ""}{definition}</div>']
    if example:
        parts.append(f'<div class="example">{example}</div>')
    return '    <div class="flashcard">\n      ' + "\n      ".join(parts) + "\n    </div>"


def page(lang: str, level: str, theme: str, title: str, rows: list[dict], table: dict) -> str:
    body = "\n".join(card(entry, table) for entry in rows)
    return f"""<!doctype html>
<html lang="{lang}" data-lang-theme="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} &middot; COSYlanguages</title>
<link rel="stylesheet" href="../../../../../shared/styles/lang-accents.css">
<link rel="stylesheet" href="../../../../../shared/styles/tokens.css">
<link rel="stylesheet" href="../../../../../shared/styles/base.css">
<link rel="stylesheet" href="../../../../../shared/styles/components.css">
<link rel="stylesheet" href="../../../../../shared/styles/layout.css">
<link rel="stylesheet" href="../assets/style.css">
<link rel="stylesheet" href="../../../../../shared/styles/manual-look.css">
</head>
<body>
<div data-ecosystem-strip data-self="manuals"></div>
<nav id="cosy-nav"></nav>
<header class="sd-sticky-header">
  <div class="sd-header-inner">
    <nav class="sd-jump-links" aria-label="Navigazione della pagina">
      <a class="sd-jump-link" href="index.html">&larr; Tutti i temi</a>
      <a class="sd-jump-link" href="../index.html">Livello {LEVEL_NAMES.get(level, level.upper())}</a>
    </nav>
  </div>
</header>
<main data-level="{LEVEL_NAMES.get(level, level.upper())}" class="container">
  <div class="page-head">
    <span class="eyebrow">Lessico &middot; {len(rows)} voci &middot; generato da COSYdata</span>
    <h1>{html.escape(title)}</h1>
    <p class="subtitle">Ogni voce è un'unità del dizionario, con il suo identificatore.</p>
    <hr class="rule">
  </div>
  <div class="flashcard-grid">
{body}
  </div>
</main>
<footer class="site">
  <div class="container">
    <div>COSYlanguages &middot; Lessico generato da COSYdata &middot; livello {LEVEL_NAMES.get(level, level.upper())}</div>
  </div>
</footer>
<script src="../assets/app.js"></script>
</body>
</html>
"""


def index_page(lang: str, level: str, groups: dict[str, list[dict]], names: dict[str, str]) -> str:
    total = sum(len(rows) for rows in groups.values())
    cards = "\n".join(
        f'    <a class="topic-card" href="{theme}.html"><span class="tag">{len(groups[theme])} voci</span>'
        f'<h2>{html.escape(names[theme])}</h2></a>'
        for theme in sorted(groups, key=lambda t: names[t])
    )
    return f"""<!doctype html>
<html lang="{lang}" data-lang-theme="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lessico {LEVEL_NAMES.get(level, level.upper())} &middot; COSYlanguages</title>
<link rel="stylesheet" href="../../../../../shared/styles/tokens.css">
<link rel="stylesheet" href="../../../../../shared/styles/base.css">
<link rel="stylesheet" href="../../../../../shared/styles/components.css">
<link rel="stylesheet" href="../../../../../shared/styles/layout.css">
<link rel="stylesheet" href="../assets/style.css">
<link rel="stylesheet" href="../../../../../shared/styles/manual-look.css">
</head>
<body>
<div data-ecosystem-strip data-self="manuals"></div>
<nav id="cosy-nav"></nav>
<main data-level="{LEVEL_NAMES.get(level, level.upper())}" class="container">
  <div class="page-head">
    <span class="eyebrow">Lessico &middot; {total} voci &middot; {len(groups)} temi</span>
    <h1>Lessico {LEVEL_NAMES.get(level, level.upper())}</h1>
    <p class="subtitle">Pagine generate dalle voci del dizionario, un tema per pagina.</p>
    <hr class="rule">
  </div>
  <div class="parts-grid">
{cards}
  </div>
</main>
<footer class="site">
  <div class="container">
    <div>COSYlanguages &middot; Lessico generato da COSYdata &middot; livello {LEVEL_NAMES.get(level, level.upper())}</div>
  </div>
</footer>
<script src="../assets/app.js"></script>
</body>
</html>
"""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cosydata", default="/tmp/COSYdata")
    parser.add_argument("--manuals", default="/tmp/COSYManuals")
    parser.add_argument("--lang", required=True)
    parser.add_argument("--level", required=True)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    level = args.level.lower()

    table = labels()
    entries_here = entries(args.cosydata, args.lang, level)
    groups = collections.defaultdict(list)
    for entry in entries_here:
        theme = entry.get("theme") or "general"
        groups[theme].append(entry)
    for theme in groups:
        groups[theme].sort(key=lambda e: (e.get("word") or "").lower())

    names, missing = {}, []
    for theme in groups:
        names[theme] = table.get(args.lang, {}).get(theme) or ""
        if not names[theme]:
            names[theme] = theme.replace("_", " ").capitalize()
            missing.append(theme)

    out_dir = os.path.join(args.manuals, "manuals", args.lang, "vocabulary", level, "generated")
    print(f"{args.lang} {level}: {len(entries_here)} entries, {len(groups)} themes -> {out_dir}")
    for theme in sorted(groups):
        print(f"  {theme:16} {len(groups[theme]):4}  {names[theme]}")
    if missing:
        print(f"no label in scripts/data/theme-labels.json for: {', '.join(sorted(missing))}")
    if args.write:
        os.makedirs(out_dir, exist_ok=True)
        for theme, rows in groups.items():
            with open(os.path.join(out_dir, f"{theme}.html"), "w", encoding="utf-8") as handle:
                handle.write(page(args.lang, level, theme, names[theme], rows, table))
        with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as handle:
            handle.write(index_page(args.lang, level, groups, names))
        print(f"wrote {len(groups) + 1} pages")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
