#!/usr/bin/env python3
"""Check a unit's declared theme against the themes of the words the unit actually teaches.

The platform themes a unit with one of the 22 CEFR ids, the dictionary files each entry under one of 46 theme slugs,
and COSYdata's `taxonomy/crosswalk-themes.json` plus `scripts/data/theme-crosswalk.json` join the two. This walks the
whole chain: unit vocabulary -> entry -> slug -> V code -> platform theme, and asks whether the theme the unit declares
is the theme its words mostly belong to.

Two things keep the number honest. A slug whose crosswalk names more than one platform theme (`media` holds both press
and literary criticism) or none (`grammar`, `numbers`, `general`) is a bucket and is left out of the count, so a unit
is judged only on the words that can be attributed to one theme. And a unit with fewer than MIN_WORDS attributable
words is not judged at all: French B2 resolves 3 of 40 words, and a share computed on three words is not evidence.

A mismatch is not automatically a defect. A B1 unit on argumentation (t22) legitimately teaches society vocabulary
(t17), and a revision unit recycles whatever came before. What the number says is how often the tag a learner filters
on describes the words behind it.

    python3 scripts/audit-unit-theme-lexicon.py [--write]
"""
import argparse
import collections
import importlib.util
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, 'docs', 'UNIT_THEME_LEXICON.md')
ANCHOR = os.path.join(ROOT, 'scripts', 'audit-lesson-lexicon-anchor.py')
COSYDATA = os.path.join(os.path.dirname(ROOT), 'COSYdata')
MIN_WORDS = 8

COURSES = [
    'general-en-a1', 'general-en-a2', 'general-en-b1', 'general-en-b2', 'general-en-c1', 'general-en-c2',
    'general-fr-a1', 'general-fr-a2', 'general-fr-b1', 'general-fr-b2', 'general-fr-c1', 'general-fr-c2',
    'general-it-a1', 'general-it-a2', 'general-it-b1',
    'general-el-a1', 'general-el-a2',
    'general-ru-a1', 'general-ru-a2', 'general-ru-b1', 'general-ru-b2', 'general-ru-c1', 'general-ru-c2',
]


def load_anchor():
    spec = importlib.util.spec_from_file_location('anchor', ANCHOR)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def slug_to_platform(cosydata):
    """slug -> set of platform theme ids, through the V codes of both crosswalks.

    A platform theme that names a sub-theme (`V01.07`) claims only that sub-theme; one that names a theme (`V19`)
    claims every sub-theme under it. Without that distinction a unit of feelings (V01.06) would inherit the ethics
    theme, because t21 names V01.07.
    """
    legacy = json.load(open(os.path.join(cosydata, 'taxonomy', 'crosswalk-themes.json'), encoding='utf-8'))
    platform = json.load(open(os.path.join(ROOT, 'scripts', 'data', 'theme-crosswalk.json'), encoding='utf-8'))
    exact = collections.defaultdict(set)
    whole = collections.defaultdict(set)
    for theme, spec in platform['platform_to_dictionary'].items():
        for target in spec['targets']:
            exact[target].add(theme)
            if '.' not in target:
                whole[target].add(theme)
    mapping = {}
    for slug, spec in legacy['legacy_schema_mappings'].items():
        themes = set()
        for target in spec['targets']:
            if not target.startswith('V'):
                continue
            themes |= exact.get(target) or whole.get(target.split('.')[0], set())
        mapping[slug] = themes
    return mapping


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cosydata', default=os.environ.get('COSYDATA', COSYDATA))
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    anchor = load_anchor()
    matcher = anchor.load_matcher()
    slugs = slug_to_platform(args.cosydata)
    attributable = {slug: next(iter(themes)) for slug, themes in slugs.items() if len(themes) == 1}

    rows, disagreements = [], []
    for course in COURSES:
        _, lang, _ = course.split('-')
        index = anchor.folded_index(matcher.load_dictionary(args.cosydata, lang))
        forms_path = os.path.join(ROOT, 'data', 'form-lemmas', f'{lang}.json')
        forms = {}
        if os.path.exists(forms_path):
            table = json.load(open(forms_path, encoding='utf-8'))
            forms = table.get('forms', table)

        curriculum = json.load(open(matcher.course_path(os.path.join(ROOT, 'curriculums'), course),
                                    encoding='utf-8'))
        themed = judged = agree = 0
        words = known = 0
        shares = []
        for position, unit in enumerate(curriculum.get('units', []), 1):
            declared = unit.get('theme')
            if not declared:
                continue
            themed += 1
            counts = collections.Counter()
            for lesson in unit.get('lessons', []):
                for item in lesson.get('vocabulary') or []:
                    words += 1
                    entry = anchor.resolve(str(item), index, forms)
                    if not entry:
                        continue
                    known += 1
                    theme = attributable.get(entry['theme'])
                    if theme:
                        counts[theme] += 1
            total = sum(counts.values())
            if total < MIN_WORDS:
                continue
            judged += 1
            shares.append(counts[declared] / total)
            top, hits = counts.most_common(1)[0]
            if top == declared:
                agree += 1
            elif len(disagreements) < 400:
                disagreements.append({'course': course, 'unit': unit.get('title') or f'unit {position}',
                                      'declared': declared, 'observed': top,
                                      'share': round(hits / total, 2), 'words': total})
        rows.append({'course': course, 'themed': themed, 'judged': judged, 'agree': agree,
                     'words': words, 'known': known,
                     'mean_share': round(sum(shares) / len(shares), 2) if shares else 0.0})

    total_themed = sum(row['themed'] for row in rows)
    total_judged = sum(row['judged'] for row in rows)
    total_agree = sum(row['agree'] for row in rows)
    total_words = sum(row['words'] for row in rows)
    total_known = sum(row['known'] for row in rows)
    worst = sorted(disagreements, key=lambda d: (-d['share'], d['course']))[:15]
    agree_pct = round(100 * total_agree / total_judged) if total_judged else 0

    lines = ['# Unit theme against unit lexicon', '',
             'Generated by `scripts/audit-unit-theme-lexicon.py`; every number comes from that run.', '',
             'A unit declares one of the 22 CEFR themes. This asks whether that theme is the one most of the unit\'s '
             'attributable vocabulary belongs to, walking unit words -> dictionary entry -> theme slug -> V code -> '
             'platform theme through both crosswalks.', '',
             f'{total_themed} units carry a theme. **{total_judged}** of them have at least {MIN_WORDS} words that '
             f'resolve to a dictionary entry filed under a slug naming exactly one platform theme, and in '
             f'**{total_agree}** of those ({agree_pct} %) the declared theme is the theme most of their words fall in.',
             '',
             f'The other {total_themed - total_judged} units are not judged: too few of their words are in the '
             f'dictionary, or the words land in buckets (`general`, `grammar`, `numbers`, `descriptors`) that name no '
             f'theme. Across all {total_themed} units, {total_known} of {total_words} words resolve to an entry.',
             '', '| course | themed units | judged | declared theme is the top theme | mean share of declared theme |',
             '|---|---|---|---|---|']
    for row in sorted(rows, key=lambda r: (-r['themed'], r['course'])):
        if row['themed']:
            lines.append(f'| {row["course"]} | {row["themed"]} | {row["judged"]} | {row["agree"]} | '
                         f'{row["mean_share"]:.0%} |')
    if worst:
        lines += ['', '## Where the declared theme is not the dominant one', '',
                  'Read these as questions, not verdicts: a revision unit recycles, and a B1 argumentation unit '
                  'teaches the society vocabulary it argues about.', '',
                  '| course | unit | declared | dominant | dominant share | words |', '|---|---|---|---|---|---|']
        for item in worst:
            lines.append(f'| {item["course"]} | {item["unit"]} | {item["declared"]} | {item["observed"]} | '
                         f'{item["share"]:.0%} | {item["words"]} |')
    lines.append('')
    text = '\n'.join(lines)
    print(text)
    if args.write:
        with open(DOC, 'w', encoding='utf-8') as handle:
            handle.write(text)
        print(f'wrote {DOC}')


if __name__ == '__main__':
    main()
