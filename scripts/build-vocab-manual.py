#!/usr/bin/env python3
"""Project a level's dictionary entries into vocabulary manual pages.

The vocabulary manual is the place the architecture wants to be the reference: one page per theme, every row an
entry that exists once in COSYdictionary and carries its id. Today's pages were written by hand (2 740 rows over the
whole shelf, two thirds of them English A1) and each row restates the word with a definition of its own. This
script builds the other kind of page: the dictionary is the content, the page is the projection.

One page per theme, every entry of the level that names that theme, each row carrying `data-vocab-id`. Nothing is
invented: the word, its form and gender, its transcription, its definition and its example all come from COSYdictionary,
and a language with no entry in `scripts/data/theme-labels.json` for a theme gets the slug and a line in the report
rather than an English heading on a monolingual page.

    python3 scripts/build-vocab-manual.py --cosydictionary /tmp/COSYdictionary --manuals /tmp/COSYManuals --lang it --level a2
    python3 scripts/build-vocab-manual.py --cosydictionary /tmp/COSYdictionary --manuals /tmp/COSYManuals --lang it --level a2 --write
    python3 scripts/build-vocab-manual.py --cosydictionary /tmp/COSYdictionary --check-labels
"""
from __future__ import annotations

import argparse
import collections
import glob
import html
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVEL_NAMES = {"a1": "A1", "a2": "A2", "b1": "B1", "b2": "B2", "c1": "C1", "c2": "C2"}
OWN_BANDS = {"a1": {"a1", "a1", "a1"}}


def labels() -> dict:
    return json.load(open(os.path.join(ROOT, "scripts", "data", "theme-labels.json"), encoding="utf-8"))


def schema_themes(cosydictionary: str) -> list[str] | None:
    path = os.path.join(cosydictionary, "schemas", "themes.json")
    if not os.path.exists(path):
        return None
    return sorted(json.load(open(path, encoding="utf-8"))["themes"])


def check_labels(cosydictionary: str) -> int:
    """Every schema theme needs a label in every language the table serves.

    A theme without one is printed as its slug, which on a monolingual page is a foreign heading. That is how
    `administration` and `customs` arrived: they were added to the dictionary and nothing asked whether the manual
    could name them.
    """
    themes = schema_themes(cosydictionary)
    if themes is None:
        print(f"no {os.path.join(cosydictionary, 'schemas', 'themes.json')}: point --cosydictionary at a COSYdictionary checkout")
        return 2
    table = labels()
    languages = [lang for lang in table if lang not in ("_note", "forms", "ui")]
    problems = 0
    for lang in sorted(languages):
        missing = [theme for theme in themes if theme not in table[lang]]
        dead = sorted(set(table[lang]) - set(themes))
        if missing or dead:
            problems += 1
            print(f"{lang}: {len(table[lang])} labels for {len(themes)} themes")
            if missing:
                print(f"  no label for: {', '.join(missing)}")
            if dead:
                print(f"  label for a theme the schema does not have: {', '.join(dead)}")
    if not problems:
        print(f"{len(languages)} language(s) label all {len(themes)} schema themes, no label without a theme")
    return 1 if problems else 0


def entries(cosydictionary: str, lang: str, level: str) -> list[dict]:
    wanted = OWN_BANDS.get(level, {level})
    out, seen = [], set()
    for path in sorted(glob.glob(os.path.join(cosydictionary, "vocabulary", lang, "**", "*.json"), recursive=True)):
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


def fmt_num(n: int, ui: dict) -> str:
    sep = ui.get("thousands")
    if not sep or n < 1000:
        return str(n)
    digits, groups = str(n), []
    while digits:
        groups.insert(0, digits[-3:])
        digits = digits[:-3]
    return sep.join(groups)


def count_label(n: int, key: str, ui: dict) -> str:
    one, few = ui.get(f"{key}_one"), ui.get(f"{key}_few")
    if ui.get("plural_rule") == "ru":
        # 1, 21, 31 take the singular; 2-4 and 22-24 the paucal; 11-14 the plural
        if n % 10 == 1 and n % 100 != 11:
            return one or ui[key]
        if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
            return few or ui[key]
        return ui[key]
    if n == 1 and one:
        return one
    return ui[key]


def pos_label(entry: dict, table: dict) -> str:
    form = (entry.get("form") or "").lower()
    forms = table.get("forms", {}).get(entry.get("language", ""), {})
    label = forms.get(form, "")
    gender = (entry.get("gender") or "").lower()
    if form == "noun" and gender:
        mark = forms.get("gender", {}).get(gender, "")
        if mark:
            label = f"{label}{forms.get('gender_join', '')}{mark}"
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


def page(lang: str, level: str, theme: str, title: str, rows: list[dict], table: dict, ui: dict) -> str:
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
      <a class="sd-jump-link" href="index.html">&larr; {ui['all_themes']}</a>
      <a class="sd-jump-link" href="../index.html">{ui['level']} {LEVEL_NAMES.get(level, level.upper())}</a>
    </nav>
  </div>
</header>
<main data-level="{LEVEL_NAMES.get(level, level.upper())}" class="container">
  <div class="page-head">
    <span class="eyebrow">{ui['manual']} &middot; {fmt_num(len(rows), ui)} {count_label(len(rows), 'entries', ui)} &middot; {ui['generated']}</span>
    <h1>{html.escape(title)}</h1>
    <p class="subtitle">{ui['page_subtitle']}</p>
    <hr class="rule">
  </div>
  <div class="flashcard-grid">
{body}
  </div>
</main>
<footer class="site">
  <div class="container">
    <div>COSYlanguages &middot; {ui['footer']} &middot; {LEVEL_NAMES.get(level, level.upper())}</div>
  </div>
</footer>
<script src="../assets/app.js"></script>
</body>
</html>
"""


def index_page(lang: str, level: str, groups: dict[str, list[dict]], names: dict[str, str], ui: dict) -> str:
    total = sum(len(rows) for rows in groups.values())
    cards = "\n".join(
        f'    <a class="topic-card" href="{theme}.html"><span class="tag">{len(groups[theme])} '
        f'{count_label(len(groups[theme]), "entries", ui)}</span>'
        f'<h2>{html.escape(names[theme])}</h2></a>'
        for theme in sorted(groups, key=lambda t: names[t])
    )
    return f"""<!doctype html>
<html lang="{lang}" data-lang-theme="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{ui['manual']} {LEVEL_NAMES.get(level, level.upper())} &middot; COSYlanguages</title>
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
    <span class="eyebrow">{ui['manual']} &middot; {fmt_num(total, ui)} {count_label(total, 'entries', ui)} &middot; {len(groups)} {count_label(len(groups), 'themes', ui)}</span>
    <h1>{ui['manual']} {LEVEL_NAMES.get(level, level.upper())}</h1>
    <p class="subtitle">{ui['index_subtitle']}</p>
    <hr class="rule">
  </div>
  <div class="parts-grid">
{cards}
  </div>
</main>
<footer class="site">
  <div class="container">
    <div>COSYlanguages &middot; {ui['footer']} &middot; {LEVEL_NAMES.get(level, level.upper())}</div>
  </div>
</footer>
<script src="../assets/app.js"></script>
</body>
</html>
"""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cosydictionary", default="/tmp/COSYdictionary")
    parser.add_argument("--manuals", default="/tmp/COSYManuals")
    parser.add_argument("--lang")
    parser.add_argument("--level")
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--check-labels", action="store_true",
                        help="verify that every theme in the dictionary schema has a label in every language")
    args = parser.parse_args()
    if args.check_labels:
        return check_labels(args.cosydictionary)
    if not args.lang or not args.level:
        parser.error("--lang and --level are required unless --check-labels is given")
    level = args.level.lower()

    table = labels()
    ui = table.get("ui", {}).get(args.lang)
    if not ui:
        print(f"no ui strings in scripts/data/theme-labels.json for '{args.lang}': add them rather than "
              "printing one language's headings on another language's page")
        return 2
    entries_here = entries(args.cosydictionary, args.lang, level)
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
        engine = os.path.join(args.manuals, "manuals", args.lang, "vocabulary", level, "assets", "app.js")
        if not os.path.exists(engine):
            print(f"no {engine}: the pages need the level's engine")
            return 3
        if "flipped" not in open(engine, encoding="utf-8").read():
            print(f"{engine} has no flashcard handler: the shared stylesheet hides .flashcard .definition until the "
                  "card carries .flipped, so every generated definition would be unreachable. Add the handler first.")
            return 3
        os.makedirs(out_dir, exist_ok=True)
        for theme, rows in groups.items():
            with open(os.path.join(out_dir, f"{theme}.html"), "w", encoding="utf-8") as handle:
                handle.write(page(args.lang, level, theme, names[theme], rows, table, ui))
        with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as handle:
            handle.write(index_page(args.lang, level, groups, names, ui))
        print(f"wrote {len(groups) + 1} pages")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
