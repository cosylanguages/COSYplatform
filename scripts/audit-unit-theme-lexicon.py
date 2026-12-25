#!/usr/bin/env python3
"""Check a unit's declared theme against the themes of the words the unit actually teaches.

The platform themes a unit with one of the 22 CEFR ids, the dictionary files each entry under one of 46 theme slugs,
and COSYdictionary's `taxonomy/crosswalk-themes.json` plus `scripts/data/theme-crosswalk.json` join the two. This walks the
whole chain: unit vocabulary -> entry -> slug -> V code -> platform theme, and asks whether the theme the unit declares
is the theme its words mostly belong to.

Two things keep the number honest. A slug whose crosswalk names more than one platform theme (`media` holds both press
and literary criticism) or none (`grammar`, `numbers`, `general`) is a bucket and is left out of the count, so a unit
is judged only on the words that can be attributed to one theme. And a unit with fewer than MIN_WORDS attributable
words is not judged at all: French B2 resolves 3 of 40 words, and a share computed on three words is not evidence.

An unjudged unit is waiting for one of two different things, and the report separates them: a word the dictionary does
not hold needs authoring, while a word filed in a bucket needs filing. The second is the cheaper of the two and is the
reason a unit can teach obvious vocabulary and still not be judged.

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
COSYDICTIONARY = os.path.join(os.path.dirname(ROOT), 'COSYdictionary')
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


def slug_to_platform(cosydictionary):
    """slug -> set of platform theme ids, through the V codes of both crosswalks.

    A platform theme that names a sub-theme (`V01.07`) claims only that sub-theme; one that names a theme (`V19`)
    claims every sub-theme under it. Without that distinction a unit of feelings (V01.06) would inherit the ethics
    theme, because t21 names V01.07.
    """
    legacy = json.load(open(os.path.join(cosydictionary, 'taxonomy', 'crosswalk-themes.json'), encoding='utf-8'))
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
    ap.add_argument('--cosydictionary', default=os.environ.get('COSYDICTIONARY', COSYDICTIONARY))
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()

    anchor = load_anchor()
    matcher = anchor.load_matcher()
    slugs = slug_to_platform(args.cosydictionary)
    attributable = {slug: next(iter(themes)) for slug, themes in slugs.items() if len(themes) == 1}
    crosswalk = json.load(open(os.path.join(ROOT, 'scripts', 'data', 'theme-crosswalk.json'), encoding='utf-8'))
    unscheduled_codes = set(crosswalk.get('dictionary_only') or {})
    legacy = json.load(open(os.path.join(args.cosydictionary, 'taxonomy', 'crosswalk-themes.json'), encoding='utf-8'))
    unscheduled = {slug for slug, spec in legacy['legacy_schema_mappings'].items()
                   if any(target.split('.')[0] in unscheduled_codes for target in spec['targets'])}
    # `general` is the only catch-all that means "not filed yet"; the others name no topic by nature, so a unit built
    # from them cannot be judged however its entries are filed.
    UNTHEMED = {'grammar', 'actions', 'descriptors', 'shapes', 'measurement'}

    rows, disagreements, refile = [], [], []
    for course in COURSES:
        _, lang, _ = course.split('-')
        index = anchor.folded_index(matcher.load_dictionary(args.cosydictionary, lang))
        forms_path = os.path.join(ROOT, 'data', 'form-lemmas', f'{lang}.json')
        forms = {}
        if os.path.exists(forms_path):
            table = json.load(open(forms_path, encoding='utf-8'))
            forms = table.get('forms', table)

        curriculum = json.load(open(matcher.course_path(os.path.join(ROOT, 'curriculums'), course),
                                    encoding='utf-8'))
        themed = judged = agree = 0
        words = known = attributed = split_words = unscheduled_words = unthemed_words = unfiled_words = 0
        shares = []
        for position, unit in enumerate(curriculum.get('units', []), 1):
            declared = unit.get('theme')
            if not declared:
                continue
            themed += 1
            counts = collections.Counter()
            unfiled = collections.Counter()
            split = collections.Counter()
            unscheduled_here = unthemed_here = 0
            missing = 0
            for lesson in unit.get('lessons', []):
                for item in lesson.get('vocabulary') or []:
                    words += 1
                    entry = anchor.resolve(str(item), index, forms)
                    if not entry:
                        missing += 1
                        continue
                    known += 1
                    slug = entry['theme']
                    theme = attributable.get(slug)
                    if theme:
                        counts[theme] += 1
                        attributed += 1
                    elif slug in unscheduled:
                        unscheduled_here += 1
                        unscheduled_words += 1
                    elif slug in UNTHEMED:
                        unthemed_here += 1
                        unthemed_words += 1
                    elif len(slugs.get(slug) or ()) > 1:
                        split[f"{slug}/{entry.get('sub_theme') or 'general'}"] += 1
                        split_words += 1
                    else:
                        unfiled[f"{slug}/{entry.get('sub_theme') or 'general'}"] += 1
                        unfiled_words += 1
            total = sum(counts.values())
            if total < MIN_WORDS:
                if sum(unfiled.values()) >= MIN_WORDS and len(refile) < 200:
                    refile.append({'course': course, 'unit': unit.get('title') or f'unit {position}',
                                   'declared': declared, 'unfiled': sum(unfiled.values()),
                                   'split': sum(split.values()), 'unthemed': unthemed_here,
                                   'top': ', '.join(f'{slug} {hits}' for slug, hits in unfiled.most_common(3))})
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
                     'words': words, 'known': known, 'attributed': attributed, 'split': split_words,
                     'unscheduled': unscheduled_words, 'unthemed': unthemed_words, 'unfiled': unfiled_words,
                     'mean_share': round(sum(shares) / len(shares), 2) if shares else 0.0})

    total_themed = sum(row['themed'] for row in rows)
    total_judged = sum(row['judged'] for row in rows)
    total_agree = sum(row['agree'] for row in rows)
    total_words = sum(row['words'] for row in rows)
    total_known = sum(row['known'] for row in rows)
    total_attributed = sum(row['attributed'] for row in rows)
    total_split = sum(row['split'] for row in rows)
    total_unscheduled = sum(row['unscheduled'] for row in rows)
    total_unthemed = sum(row['unthemed'] for row in rows)
    total_unfiled = sum(row['unfiled'] for row in rows)
    total_missing = total_words - total_known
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
             f'The other {total_themed - total_judged} units are not judged, and their words say why. Of the '
             f'{total_words} words the {total_themed} themed units teach, {total_attributed} resolve to a slug naming '
             f'one platform theme, {total_split} sit in a split slug that names several (`environment` is both nature '
             f'and environment), {total_unscheduled} sit in a dictionary theme the platform has no slot for (`numbers`, '
             f'`administration`), {total_unthemed} sit in a slug that names no topic by nature (`grammar`, `actions`, '
             f'`descriptors`, `shapes`, `measurement`), {total_unfiled} sit in `general` - the one slug that means '
             f'"not filed yet" - and {total_missing} have no entry at all.',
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
    if refile:
        lines += ['', '## Units waiting for a filing rather than for a word', '',
                  f'These units are not judged because fewer than {MIN_WORDS} of their words name a single theme, yet '
                  f'at least {MIN_WORDS} of their words resolve to a dictionary entry filed under `general`. That slug '
                  f'is the only one that means "not filed yet": the word exists, nothing says what it is about, and a '
                  f'refiling in `scripts/theme-mismatch-corrections.json` makes the unit judgeable without authoring '
                  f'anything.', '',
                  '| course | unit | declared | words in `general` | in split slugs | in unthemed slugs | '
                  '`general` sub-themes |', '|---|---|---|---|---|---|---|']
        for item in sorted(refile, key=lambda r: (-r['unfiled'], r['course']))[:15]:
            lines.append(f'| {item["course"]} | {item["unit"]} | {item["declared"]} | {item["unfiled"]} | '
                         f'{item["split"]} | {item["unthemed"]} | {item["top"]} |')
        lines += ['', (f'{len(refile)} units are in this group.' if len(refile) != 1
                  else 'One unit is in this group.'),
                  '',
                  'Two neighbouring cases are not filing problems and are counted separately above. A unit whose words '
                  'sit mostly in a split slug (`environment` names both nature t09 and environment t19) is settled by '
                  'the unit tag or by the split itself - the Italian B1 environment unit is one. A unit built from '
                  'grammar words, verbs or adjectives is not about a topic at all, and judging it by theme would be '
                  'the wrong question - the Italian A1 consolidation unit is one.']
    lines.append('')
    text = '\n'.join(lines)
    print(text)
    if args.write:
        with open(DOC, 'w', encoding='utf-8') as handle:
            handle.write(text)
        print(f'wrote {DOC}')


if __name__ == '__main__':
    main()
