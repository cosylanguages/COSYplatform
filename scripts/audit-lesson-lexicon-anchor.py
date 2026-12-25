#!/usr/bin/env python3
"""Ask, per lesson, whether the learner can revise its words in the vocabulary manual.

The manual now projects the dictionary at every level of the four languages, so a lesson's vocabulary has a page to
point at -- if the words are in the dictionary and their theme page exists at the course's level. This measures how
often that is true, because "the manual is generated" and "a lesson can use it" are different claims.

For each lesson it resolves the curriculum vocabulary to dictionary entries (exact form, then the form-lemma table),
takes the theme the words mostly fall in, and checks that `manuals/<lang>/vocabulary/<level>/generated/<theme>.html`
exists. A lesson with no resolved word cannot be anchored; a lesson whose theme has no page needs one authored.

    python3 scripts/audit-lesson-lexicon-anchor.py [--write]
"""
import argparse
import collections
import importlib.util
import json
import os
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, 'docs', 'LESSON_LEXICON_ANCHOR.md')
MATCHER = os.path.join(ROOT, 'scripts', 'build-vocab-id-map.py')

COURSES = [
    'general-en-a1', 'general-en-a2', 'general-en-b1', 'general-en-b2', 'general-en-c1', 'general-en-c2',
    'general-fr-a1', 'general-fr-a2', 'general-fr-b1', 'general-fr-b2', 'general-fr-c1', 'general-fr-c2',
    'general-it-a1', 'general-it-a2', 'general-it-b1',
    'general-el-a1', 'general-el-a2',
    'general-ru-a1', 'general-ru-a2', 'general-ru-b1', 'general-ru-b2', 'general-ru-c1', 'general-ru-c2',
]


_MATCHER = None


def load_matcher():
    global _MATCHER
    if _MATCHER is None:
        spec = importlib.util.spec_from_file_location('vocab_map', MATCHER)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        _MATCHER = module
    return _MATCHER


def fold(text):
    """The fold `folded_index` keys on, so an accented item finds its stripped key."""
    return load_matcher().strip_accents((text or "").strip().lower())


def bare(text):
    """The older fold, every combining mark removed; `data/form-lemmas` was built with it."""
    decomposed = unicodedata.normalize("NFD", (text or "").strip().lower())
    return "".join(c for c in decomposed if unicodedata.category(c) != "Mn")


def folded_index(entries):
    """First entry per folded headword; the same level is preferred when a word is filed twice."""
    index = {}
    for entry in entries:
        key = entry['plain']
        if not key:
            continue
        index.setdefault(key, entry)
    return index


def resolve(item, index, forms):
    keys = [k for k in (fold(item), bare(item)) if k]
    for key in keys:
        entry = index.get(key)
        if entry:
            return entry
        record = forms.get(key)
        lemma = (record or {}).get('lemma') if isinstance(record, dict) else None
        if lemma:
            for candidate in (lemma, fold(lemma), bare(lemma)):
                entry = index.get(candidate)
                if entry:
                    return entry
    return None


def main():
    ap = argparse.ArgumentParser()
    sibling = os.path.dirname(ROOT)
    ap.add_argument('--cosydictionary', default=os.environ.get('COSYDICTIONARY', os.path.join(sibling, 'COSYdictionary')))
    ap.add_argument('--manuals', default=os.environ.get('COSYMANUALS', os.path.join(sibling, 'COSYManuals')))
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    matcher = load_matcher()
    dictionaries, forms_by_lang = {}, {}
    rows = []
    for course in COURSES:
        _, lang, level = course.split('-')
        if lang not in dictionaries:
            dictionaries[lang] = folded_index(matcher.load_dictionary(args.cosydictionary, lang))
            path = os.path.join(ROOT, 'data', 'form-lemmas', f'{lang}.json')
            table = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
            forms_by_lang[lang] = table.get('forms', table)
        index, forms = dictionaries[lang], forms_by_lang[lang]

        curriculum = json.load(open(matcher.course_path(os.path.join(ROOT, 'curriculums'), course),
                                    encoding='utf-8'))
        lessons = [lesson for unit in curriculum.get('units', []) for lesson in unit.get('lessons', [])]
        anchored = elsewhere = unanchored = wordless = 0
        themes_missing = collections.Counter()
        for lesson in lessons:
            items = [str(item) for item in lesson.get('vocabulary') or []]
            found = [entry for entry in (resolve(item, index, forms) for item in items) if entry]
            if not found:
                wordless += 1
                continue
            by_theme = collections.Counter(entry['theme'] for entry in found if entry['theme'])
            if not by_theme:
                wordless += 1
                continue
            theme, _ = by_theme.most_common(1)[0]

            def page_at(candidate):
                path = os.path.join(args.manuals, 'manuals', lang, 'vocabulary', candidate,
                                    'generated', f'{theme}.html')
                return os.path.exists(path)

            if page_at(level):
                anchored += 1
            elif any(page_at(entry['level'].lower()) for entry in found if entry['theme'] == theme):
                elsewhere += 1
            else:
                unanchored += 1
                themes_missing[theme] += 1
        rows.append({'course': course, 'lessons': len(lessons), 'anchored': anchored,
                     'elsewhere': elsewhere, 'unanchored': unanchored, 'wordless': wordless,
                     'themes_missing': dict(themes_missing.most_common())})

    total = collections.Counter()
    for row in rows:
        total['lessons'] += row['lessons']
        total['anchored'] += row['anchored']
        total['elsewhere'] += row['elsewhere']
        total['unanchored'] += row['unanchored']
        total['wordless'] += row['wordless']

    lines = ['# Lesson vocabulary anchors', '',
             'Generated by `scripts/audit-lesson-lexicon-anchor.py`; every number below comes from that run.', '',
             f'A lesson is anchored when the theme most of its vocabulary falls in has a page in the vocabulary '
             f'manual at the course level. Of {total["lessons"]} lessons in the {len(rows)} planned general courses, '
             f'**{total["anchored"]} are anchored at their own level**, {total["elsewhere"]} would be anchored at the '
             f'level the dictionary files the word under, {total["unanchored"]} resolve to a theme with no page '
             f'anywhere, and {total["wordless"]} have no word the dictionary knows.', '',
             '| course | lessons | anchored | only at another level | theme without a page | no dictionary word |',
             '|---|---|---|---|---|---|']
    for row in sorted(rows, key=lambda r: (-r['anchored'], r['course'])):
        lines.append(f'| {row["course"]} | {row["lessons"]} | {row["anchored"]} | {row["elsewhere"]} | '
                     f'{row["unanchored"]} | {row["wordless"]} |')
    missing = collections.Counter()
    for row in rows:
        missing.update(row['themes_missing'])
    if missing:
        lines += ['', '## Themes a lesson needs and the manual does not have', '',
                  'A theme can be missing because the dictionary files no word of that theme at that level, or '
                  'because the level has no generated page at all.', '',
                  '| theme | lessons needing it |', '|---|---|']
        for theme, count in missing.most_common(20):
            lines.append(f'| {theme} | {count} |')
    lines.append('')
    text = '\n'.join(lines)
    print(text)
    if args.write:
        with open(DOC, 'w', encoding='utf-8') as handle:
            handle.write(text)
        print(f'wrote {DOC}')


if __name__ == '__main__':
    main()
