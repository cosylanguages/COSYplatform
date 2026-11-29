#!/usr/bin/env python3
"""Draft a situation-led recut for the grammar-organised courses, without touching them.

Italian A1/A2/B1 and Greek A1/A2 teach in grammar units: "Il congiuntivo presente", "Άρθρα, γένος και
πληθυντικός". A theme tag describes a situation, so those units cannot carry one, and inventing a theme would
send a learner who filters on it to a grammar lesson.

This script reads every lesson title, decides whether it is grammar or situation, and proposes unit groupings
that keep every lesson and every order. It writes a proposal only: the curricula stay as they are until a person
approves the grouping, at which point the recut runs as a separate course edition, the way the English A2
curriculum edition did.

    python3 scripts/propose-recut.py [--write]
    python3 scripts/propose-recut.py --courses en/general/B2 --title English --write
"""
import argparse
import collections
import json
import os
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_MD = os.path.join(ROOT, 'docs', 'RECUT_PROPOSAL_IT_EL.md')
OUT_JSON = os.path.join(ROOT, 'scripts', 'data', 'proposal-recut-it-el.json')

COURSES = ['it/general/A1', 'it/general/A2', 'it/general/B1', 'el/general/A1', 'el/general/A2']

GRAMMAR = {
    'it': ['passato prossimo', 'imperfetto', 'futuro', 'condizionale', 'congiuntivo', 'imperativo',
           'pronomi', 'pronome', 'articol', 'preposizion', 'aggettiv', 'avverbi', 'avverbio', 'comparativ',
           'superlativ', 'accordo', 'participio', 'gerundio', 'infinito', 'riflessiv', 'particell',
           'periodo ipotetico', 'discorso indiretto', 'passiva', 'forma passiva', 'verbi', 'genere',
           'plurale', 'singolare', 'numeri', 'tempi', 'modi', 'sintassi', 'ortografia', 'acento'],
    'el': ['άρθρ', 'γένος', 'πληθυντικ', 'κλίσ', 'πτώσ', 'ρήμα', 'αντωνυμ', 'επίθετ', 'επίρρημ', 'χρόν',
           'υποτακτικ', 'προστακτικ', 'μέλλον', 'παρακείμεν', 'αναφορικ', 'υποθετικ', 'παθητικ',
           'μετοχ', 'αόριστ', 'εξακολουθητικ', 'συντακτικ', 'ορθογραφ', 'τόνο', 'φωνήεν', 'σύμφων',
           'αλφάβητ', 'προφορ', 'λέξεων', 'μορφολογ'],
    'en': ['subjunctive', 'passive', 'conditional', 'conditionals', 'clause', 'clauses', 'inversion',
           'fronting', 'cleft', 'ellipsis', 'substitution', 'nominalization', 'gerund', 'infinitive',
           'participle', 'reported speech', 'modal', 'modals', 'relative', 'quantifier', 'quantifiers',
           'determiner', 'determiners', 'adjective', 'adjectives', 'adverb', 'adverbs', 'preposition',
           'prepositions', 'phrasal verb', 'phrasal verbs', 'suffix', 'suffixes', 'prefix', 'prefixes',
           'tense', 'tenses', 'agreement', 'discourse marker', 'discourse markers', 'hedging', 'register',
           'likelihood', 'supposed to', 'would rather', 'had better', 'wish', 'if only', 'either', 'neither',
           'fronting', 'verb patterns', 'revision', 'review'],
}
SITUATION = {
    'it': {'t01': ['presentarmi', 'identità', 'dati personali', 'aspetto', 'carattere'],
           't02': ['famiglia', 'amici', 'relazioni'],
           't03': ['casa', 'quartiere', 'abitazion'],
           't05': ['cibo', 'ristorante', 'bar', 'spesa alimentar'],
           't06': ['acquisti', 'negozi', 'shopping'],
           't08': ['salute', 'medico', 'corpo'],
           't10': ['viaggio', 'viaggi', 'vacanz', 'albergo', 'trasport', 'muovermi'],
           't11': ['città', 'strada', 'indicazioni'],
           't12': ['studio', 'studi', 'scuola', 'università'],
           't13': ['lavoro', 'profession', 'ufficio'],
           't14': ['tempo libero', 'sport', 'hobby', 'cinema', 'musica'],
           't17': ['società', 'servizi', 'problemi social'],
           't19': ['ambiente', 'sostenibil'],
           't22': ['comunicazione', 'media', 'telefono', 'lettera', 'email']},
    'el': {'t01': ['λένε', 'παρουσιάζ', 'καταγωγ', 'εμπειρίες', 'αναμνήσεις'],
           't02': ['οικογένει', 'φίλ'],
           't03': ['σπίτι', 'γειτονι', 'κατοικί'],
           't08': ['υγεί', 'γιατρ', 'σώμα'],
           't10': ['ταξίδ', 'διακοπ', 'μεταφορ', 'ξενοδοχ'],
           't12': ['σπουδ', 'σχολεί', 'πανεπιστήμ'],
           't13': ['εργασί', 'δουλει', 'επαγγελμ'],
           't14': ['ελεύθερ', 'αθλητ', 'χόμπι'],
           't16': ['Ελλάδα', 'πολιτισμ', 'γλώσσα'],
           't22': ['ευγένει', 'επικοινωνί', 'τηλέφων']},
    'en': {'t01': ['we are different', 'changed my life', 'who i am'],
           't05': ['diet', 'diets', 'food'],
           't08': ['phobia', 'phobias', 'health', 'illness'],
           't09': ['pets', 'animals'],
           't13': ['coaching', 'calling', 'career', 'job', 'work'],
           't14': ['laziness', 'slow life', 'leisure', 'hobby'],
           't15': ['connected but alone', 'social media', 'manipulate', 'technology', 'internet'],
           't17': ['freedom of speech', 'society', 'politics', 'rights'],
           't19': ['environment', 'sustainab', 'climate'],
           't22': ['language', 'communication']},
}


def fold(text):
    """Lowercase and drop the accents, so 'ρημάτων' matches 'ρήμα' and 'città' matches 'citta'."""
    decomposed = unicodedata.normalize('NFD', text.lower())
    return ''.join(c for c in decomposed if unicodedata.category(c) != 'Mn')


def classify(lang, title):
    low = fold(title)
    for word in GRAMMAR[lang]:
        if fold(word) in low:
            return None
    for theme, words in SITUATION.get(lang, {}).items():
        for word in words:
            if fold(word) in low:
                return theme
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--courses', default=','.join(COURSES),
                    help='comma-separated <lang>/general/<LEVEL> list')
    ap.add_argument('--title', default='Italian and Greek', help='report title')
    ap.add_argument('--out-md', help='default: docs/RECUT_PROPOSAL_IT_EL.md')
    ap.add_argument('--out-json', help='default: scripts/data/proposal-recut-it-el.json')
    a = ap.parse_args()

    courses = [c.strip() for c in a.courses.split(',') if c.strip()]
    slug = courses[0].split('/')[0] + '-' + courses[0].split('/')[-1].lower() if len(courses) == 1 else 'it-el'
    out_md = a.out_md or (OUT_MD if len(courses) > 1 else os.path.join(ROOT, 'docs', f'RECUT_PROPOSAL_{slug.upper()}.md'))
    out_json = a.out_json or (OUT_JSON if len(courses) > 1 else os.path.join(ROOT, 'scripts', 'data', f'proposal-recut-{slug}.json'))

    proposal, totals = [], collections.Counter()
    for course in courses:
        lang, _, level = course.split('/')
        data = json.load(open(os.path.join(ROOT, 'curriculums', lang, 'general', level + '.json'), encoding='utf-8'))
        units = []
        for unit in data['units']:
            lessons = []
            for lesson in unit.get('lessons', []):
                theme = classify(lang, lesson['title'])
                totals['situation' if theme else 'grammar'] += 1
                lessons.append({'lesson': lesson['lesson'], 'title': lesson['title'], 'situation': theme})
            units.append({'unit': unit['unit'], 'title': unit['title'],
                          'theme': unit.get('theme'), 'lessons': lessons})
        grouped = collections.defaultdict(list)
        for unit in units:
            for lesson in unit['lessons']:
                if lesson['situation']:
                    grouped[lesson['situation']].append(lesson['title'])
        proposal.append({'course': course, 'units': units,
                         'situation_groups': {k: v for k, v in sorted(grouped.items())}})

    lines = [
        f'# Recut proposal: {a.title}',
        '',
        'Generated by `scripts/propose-recut.py`. Nothing here changes a curriculum: it reads every lesson title,',
        'decides whether the lesson teaches grammar or a situation, and shows which lessons could form',
        'situation-led units. An approved recut runs as a separate course edition, the way the English A2',
        'curriculum edition did, so nobody loses their place in the current course.',
        '',
        f"Lessons read: **{totals['situation'] + totals['grammar']}**. Situation-led: **{totals['situation']}**. "
        f"Grammar-led: **{totals['grammar']}**.",
        '',
        'A grammar lesson is not a failure. It stays where it is, inside a unit whose title names the grammar;',
        'what a recut adds around it is the situation the grammar serves, and the reason to use it.',
        '',
    ]
    for entry in proposal:
        total = sum(len(u['lessons']) for u in entry['units'])
        situation = sum(1 for u in entry['units'] for l in u['lessons'] if l['situation'])
        share = round(100 * situation / total) if total else 0
        if share >= 25:
            verdict = (f'{share} % of the lessons name a situation: the course is interleaved, and a recut means '
                       'renaming units around the ones that already are, not rewriting them')
        elif share >= 10:
            verdict = (f'{share} % of the lessons name a situation: enough to anchor a few units, not enough to '
                       'carry the course')
        else:
            verdict = (f'{share} % of the lessons name a situation: this is a grammar syllabus, and a recut means '
                       'writing new situational lessons')
        lines += [f"## {entry['course']}", '', f'**{situation} of {total} lessons name a situation.** {verdict}.',
                  '',
                  '| unit | title | theme | situation lessons | grammar lessons |', '|---|---|---|---|---|']
        for unit in entry['units']:
            situation = sum(1 for l in unit['lessons'] if l['situation'])
            lines.append(f"| {unit['unit']} | {unit['title']} | {unit['theme'] or '—'} | {situation} | "
                         f"{len(unit['lessons']) - situation} |")
        lines.append('')
        if entry['situation_groups']:
            lines += ['The lessons that name a situation, grouped by the theme they could anchor:', '']
            for theme, titles in entry['situation_groups'].items():
                lines.append(f"- **{theme}** — {'; '.join(titles)}")
            lines.append('')
        else:
            lines += ['No lesson title names a situation. This course is a grammar syllabus end to end, and a',
                      'recut means writing new situational lessons rather than regrouping existing ones.', '']

    text = '\n'.join(lines)
    print(f"situation-led lessons: {totals['situation']}, grammar-led: {totals['grammar']}")
    if a.write:
        open(out_md, 'w', encoding='utf-8').write(text)
        open(out_json, 'w', encoding='utf-8').write(json.dumps(proposal, ensure_ascii=False, indent=2) + '\n')
        print('wrote', out_md)


if __name__ == '__main__':
    main()
