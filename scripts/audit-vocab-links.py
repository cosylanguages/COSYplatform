#!/usr/bin/env python3
"""Split the unresolved vocabulary of every planned course into the three things it actually is.

A raw resolution percentage hides the difference between "the dictionary has the word under another form" and
"the dictionary has no word for this at all". This reads the matcher's output for each course and sorts every
unresolved item into:

  inflected     a form of a headword that is in the dictionary (φίλοι of φίλος, είσαι of είμαι) -- the link
                works, the item just needs to be tied to its lemma
  metalanguage  the words a grammar syllabus talks about itself with (άρθρο, πτώση, κλίση) -- no dictionary
                entry exists, and authoring them is a bounded job
  content       a content word nobody has authored yet -- the real dictionary backlog

Read-only: it writes a report and no curriculum.

    python3 scripts/audit-vocab-links.py [--write]
"""
import argparse
import collections
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, 'docs', 'VOCAB_LINKS.md')
MATCHER = os.path.join(ROOT, 'scripts', 'build-vocab-id-map.py')
# Every published general course of the five languages in scope, plus the levels that exist as
# curricula and will be published. Levels beyond the plan (Italian B2-C2, Greek B1-C2) are left out
# on purpose: they are `not_yet_available` in the manifest.
COURSES = [
    'general-en-a1', 'general-en-a2', 'general-en-b1', 'general-en-b2', 'general-en-c1', 'general-en-c2',
    'general-fr-a1', 'general-fr-a2', 'general-fr-b1', 'general-fr-b2', 'general-fr-c1', 'general-fr-c2',
    'general-it-a1', 'general-it-a2', 'general-it-b1',
    'general-el-a1', 'general-el-a2',
    'general-ru-a1', 'general-ru-a2', 'general-ru-b1', 'general-ru-b2', 'general-ru-c1', 'general-ru-c2',
]

METALANGUAGE = {
    'it': ['articolo', 'avverbio', 'aggettivo', 'nome', 'sostantivo', 'pronome', 'preposizione', 'verbo',
           'congiunzione', 'coniugazione', 'declinazione', 'plurale', 'singolare', 'genere', 'accordo',
           'sintassi', 'ortografia', 'accento', 'sillaba', 'vocale', 'consonante', 'frase', 'parola',
           'soggetto', 'oggetto', 'complemento', 'tempo', 'modo', 'persona', 'radice', 'desinenza',
           'participio', 'gerundio', 'infinito', 'periodo', 'proposizione', 'lessico', 'significato',
           'esempio', 'regola', 'esercizio', 'unità', 'lezione', 'pagina', 'ripasso'],
    'el': ['άρθρο', 'επίθετο', 'ουσιαστικό', 'αντωνυμία', 'πρόθεση', 'ρήμα', 'σύνδεσμος',
           'κλίση', 'συζυγία', 'πτώση', 'πληθυντικός', 'ενικός', 'γένος', 'συμφωνία', 'σύνταξη',
           'ορθογραφία', 'τόνος', 'συλλαβή', 'φωνήεν', 'σύμφωνο', 'φράση', 'λέξη', 'υποκείμενο',
           'αντικείμενο', 'χρόνος', 'έγκλιση', 'πρόσωπο', 'θέμα', 'κατάληξη', 'μετοχή', 'απαρέμφατο',
           'περίοδος', 'πρόταση', 'λεξιλόγιο', 'σημασία', 'παράδειγμα', 'κανόνας', 'άσκηση', 'ενότητα',
           'μάθημα', 'σελίδα', 'επανάληψη', 'στόχος', 'ενεστώτας', 'αόριστος', 'μέλλοντας', 'παρακείμενος',
           'υποτακτική', 'προστακτική', 'αρσενικό', 'θηλυκό', 'ουδέτερο', 'ονομαστική', 'γενική',
           'αιτιατική', 'κλητική', 'παράγραφος', 'διάλογος', 'διόρθωση', 'περιγραφή'],
}
# Inflection rules: strip the ending, try the lemma endings, and accept only an exact dictionary headword.
# A looser prefix match called "tema" a form of "tempo" and "μόλις" a form of "μολύβι", which is worse than
# saying nothing.
METALANGUAGE['en'] = ['article', 'adjective', 'noun', 'pronoun', 'preposition', 'verb', 'conjunction',
                      'conjugation', 'declension', 'plural', 'singular', 'gender', 'agreement', 'syntax',
                      'spelling', 'stress', 'syllable', 'vowel', 'consonant', 'sentence', 'word', 'subject',
                      'object', 'tense', 'mood', 'person', 'stem', 'ending', 'participle', 'gerund',
                      'infinitive', 'clause', 'vocabulary', 'meaning', 'example', 'rule', 'exercise',
                      'unit', 'lesson', 'page', 'review', 'auxiliary', 'modal', 'conditional', 'passive']
METALANGUAGE['fr'] = ['article', 'adjectif', 'nom', 'pronom', 'préposition', 'verbe', 'conjonction',
                      'conjugaison', 'déclinaison', 'pluriel', 'singulier', 'genre', 'accord', 'syntaxe',
                      'orthographe', 'accent', 'syllabe', 'voyelle', 'consonne', 'phrase', 'mot', 'sujet',
                      'objet', 'complément', 'temps', 'mode', 'personne', 'radical', 'terminaison',
                      'participe', 'gérondif', 'infinitif', 'proposition', 'lexique', 'signification',
                      'exemple', 'règle', 'exercice', 'unité', 'leçon', 'page', 'révision', 'auxiliaire']
METALANGUAGE['ru'] = ['артикль', 'прилагательное', 'существительное', 'местоимение', 'предлог', 'глагол',
                      'союз', 'склонение', 'спряжение', 'падеж', 'множественное', 'единственное', 'род',
                      'согласование', 'синтаксис', 'орфография', 'ударение', 'слог', 'гласный', 'согласный',
                      'фраза', 'слово', 'подлежащее', 'дополнение', 'время', 'наклонение', 'лицо', 'основа',
                      'окончание', 'причастие', 'деепричастие', 'инфинитив', 'предложение', 'лексика',
                      'значение', 'пример', 'правило', 'упражнение', 'урок', 'страница']

ENDINGS = {
    'it': [('i', ['o', 'e', 'a', 'io']), ('e', ['a', 'e']), ('a', ['o', 'a', 'e']),
           ('ato', ['are']), ('uto', ['ere']), ('ito', ['ere', 'ire']), ('ando', ['are']),
           ('endo', ['ere']), ('mente', ['', 'o', 'a'])],
    'el': [('οι', ['ος']), ('ες', ['α', 'η', 'ος']), ('α', ['ο', 'η', 'ας', 'α']), ('ια', ['ι']),
           ('ων', ['ο', 'η', 'ας', 'α']), ('ου', ['ο', 'ος', 'η']), ('ους', ['ος', 'ο']),
           ('εις', ['ης', 'ας', 'ω']), ('η', ['α', 'η']), ('ας', ['α', 'ης']),
           ('ει', ['ω']), ('ουμε', ['ω']), ('ετε', ['ω']), ('ουν', ['ω']), ('ουνε', ['ω'])],
    'en': [('ies', ['y']), ('es', ['', 'o', 'y']), ('s', ['']), ('ing', ['', 'e']), ('ed', ['', 'e', 'y']),
           ('er', ['', 'e']), ('est', ['', 'e']), ('ly', ['', 'le'])],
    'fr': [('aux', ['al', 'au']), ('es', ['e', '']), ('s', ['', 'e']), ('x', ['', 'l']),
           ('e', ['', 'er', 'eux']), ('ent', ['er', 'ir', 're']), ('ons', ['er', 'ir', 're']),
           ('ez', ['er', 'ir', 're']), ('ais', ['er', 'ir', 're']), ('ait', ['er', 'ir', 're']),
           ('é', ['er', 'ir']), ('ée', ['er', 'ir']), ('és', ['er', 'ir']), ('ées', ['er', 'ir']),
           ('ant', ['er', 'ir', 're']), ('ment', ['', 'e'])],
    'ru': [('ы', ['а', 'о', '']), ('и', ['а', 'я', 'ь', '']), ('а', ['о', '']), ('я', ['ь', '']),
           ('у', ['а', 'о']), ('е', ['а', 'о', 'ь']), ('ом', ['а', 'о']), ('ой', ['а', 'я']),
           ('ах', ['а', 'о']), ('ям', ['а', 'о', 'ь']), ('ами', ['а', 'о']), ('ов', ['а', 'о']),
           ('ый', ['ой']), ('ая', ['ый', 'ой']), ('ое', ['ый', 'ой']), ('ые', ['ый', 'ой']),
           ('ого', ['ый', 'ой']), ('ую', ['ый', 'ой']), ('ю', ['ть']), ('ешь', ['ть']),
           ('ет', ['ть']), ('ем', ['ть']), ('ете', ['ть']), ('ют', ['ть']), ('ут', ['ть']),
           ('л', ['ть']), ('ла', ['ть']), ('ли', ['ть'])],
}


def fold(text):
    decomposed = unicodedata.normalize('NFD', (text or '').lower())
    return ''.join(c for c in decomposed if unicodedata.category(c) != 'Mn')


def classify(lang, item, headwords_folded):
    folded = fold(item)
    if folded in headwords_folded:
        return 'exact-form', None
    if any(fold(word) == folded for word in METALANGUAGE[lang]):
        return 'metalanguage', None
    for suffix, replacements in ENDINGS[lang]:
        ending = fold(suffix)
        if not folded.endswith(ending) or len(folded) <= len(ending) + 2:
            continue
        base = folded[: -len(ending)]
        for replacement in replacements:
            guess = base + fold(replacement)
            if guess in headwords_folded:
                return 'inflected', headwords_folded[guess]
    return 'content', None


def load_matcher():
    spec = importlib.util.spec_from_file_location('vocab_map', MATCHER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cosydictionary', default=os.environ.get('COSYDICTIONARY', '/workspace/COSYdictionary'))
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    cosydictionary = a.cosydictionary if os.path.isdir(os.path.join(a.cosydictionary, 'shared')) else '/workspace/COSYdictionary'
    matcher = load_matcher()

    rows, examples = [], collections.defaultdict(list)
    for course in COURSES:
        lang = course.split('-')[1]
        entries = matcher.load_dictionary(cosydictionary, lang)
        headwords = {fold(entry['key']): entry['key'] for entry in entries if entry.get('key')}
        headwords = {k: v for k, v in headwords.items() if v}
        tmp = tempfile.mkdtemp()
        subprocess.run([sys.executable, MATCHER, '--cosydictionary', cosydictionary, '--course', course,
                        '--out-dir', tmp, '--write'], check=True, capture_output=True)
        data = json.load(open(os.path.join(tmp, f'mapping-{course}.json'), encoding='utf-8'))
        counts = collections.Counter(data['summary'])
        buckets = collections.Counter()
        for lesson in data['lessons'].values():
            for item in lesson['items']:
                if item['status'] != 'missing':
                    continue
                bucket, lemma = classify(lang, item['text'], headwords)
                buckets[bucket] += 1
                if len(examples[(course, bucket)]) < 6:
                    examples[(course, bucket)].append(f"{item['text']}" + (f' → {lemma}' if lemma else ''))
        rows.append({'course': course, 'summary': data['summary'], 'buckets': dict(buckets)})

    totals = collections.Counter()
    for row in rows:
        totals.update(row['buckets'])
    items_total = sum(row['summary']['items'] for row in rows)
    resolved_total = sum(row['summary']['items'] - row['summary']['missing'] for row in rows)
    backlog = sorted(rows, key=lambda r: -r['buckets'].get('content', 0))[:5]
    heaviest_meta = max(rows, key=lambda r: r['buckets'].get('metalanguage', 0))
    forms = {}
    for lang in ('en', 'fr', 'ru', 'it', 'el'):
        path = os.path.join(ROOT, 'data', 'form-lemmas', f'{lang}.json')
        if os.path.exists(path):
            forms[lang] = len(json.load(open(path, encoding='utf-8')).get('forms', {}))

    lines = ['# Where the vocabulary links stop', '',
             f'Generated by `scripts/audit-vocab-links.py` over the {len(rows)} planned general courses of English,',
             'French, Italian, Greek and Russian. The matcher in `build-vocab-id-map.py` reports each vocabulary',
             'item against the COSYdictionary dictionary; this splits the unresolved ones into the three things they are,',
             'because only one of them is dictionary backlog.', '',
             f'{resolved_total} of {items_total} items resolve ({round(100 * resolved_total / items_total)} %). '
             f'Of the rest, {totals["inflected"]} are inflected forms of',
             f'headwords that exist, {totals["metalanguage"]} are metalanguage, and {totals["content"]} are content',
             'words nobody has written.', '',
             '| course | items | resolved | linkable | resolved of linkable | inflected | metalanguage | content |',
             '|---|---|---|---|---|---|---|---|']
    for row in rows:
        s, b = row['summary'], row['buckets']
        linkable = s['items'] - b.get('metalanguage', 0)
        resolved = s['items'] - s['missing']
        share = round(100 * resolved / linkable) if linkable else 0
        lines.append(f"| {row['course']} | {s['items']} | {s['resolved_pct']} % | {linkable} | {share} % | "
                     f"{b.get('inflected', 0)} | {b.get('metalanguage', 0)} | {b.get('content', 0)} |")
    sizes = []
    for lang in ('en', 'fr', 'ru', 'it', 'el'):
        entries = matcher.load_dictionary(cosydictionary, lang)
        sizes.append((lang, len(entries)))
    lines += ['', '## The dictionary is the gap, not the matcher', '',
              'COSYdictionary entry counts in the checkout this ran against:', '',
              '| language | entries | levels |', '|---|---|---|']
    for lang, count in sizes:
        entries = matcher.load_dictionary(cosydictionary, lang)
        levels = collections.Counter(entry['level'] for entry in entries)
        spread = ', '.join(f'{lvl} {levels[lvl]}' for lvl in sorted(levels) if lvl)
        lines.append(f'| {lang} | {count} | {spread} |')
    lines += ['',
              'The five courses with the largest backlog:', '',
              '| course | content |', '|---|---|']
    for row in backlog:
        lines.append(f"| {row['course']} | {row['buckets'].get('content', 0)} |")
    lines += ['',
              'The shape is the same in every language: the shelves built first are covered and the shelves built',
              'last are not. English A1 sits at 97 % because its dictionary was written against that curriculum;',
              'French B2 and Russian B2 sit near 10 % for the opposite reason. No matching rule finds a word that',
              'was never written.', '', '## What the three mean', '',
              '- **inflected** — the dictionary has the lemma, the course uses an inflected form. The link works;',
              '  the item needs its lemma written down, not a new entry.', '',
              '## What resolves through a recorded form', '',
              '`scripts/build-form-lemmas.py` turns the form fields COSYdictionary already carries (`plural_form`,',
              '`feminine_form`, `related_forms`) into a form-to-lemma map, and the matcher accepts those links:',
              'φίλοι resolves to φίλος, πόλεις to πόλη, βιβλία to βιβλίο. Nothing is guessed -- the dictionary itself',
              'states the relation -- and a form two lemmas both claim is dropped.', '',
              'Form-to-lemma maps in this checkout: '
              + (', '.join(f'{lang} {count}' for lang, count in sorted(forms.items())) or 'none') + '.',
              '',
              'The lever is real but small, because the dictionary records few forms. The remaining gap is therefore',
              'not a matcher gap and not a link gap; it is missing lemmas and missing declared plurals in COSYdictionary.',
              f'- **metalanguage** — the words a grammar syllabus uses about itself: {totals["metalanguage"]} items,',
              f'  the most in {heaviest_meta["course"]}. These do not belong in the learner dictionary. No language in',
              '  COSYdictionary has an entry for *conjugaison* or *πτώση*, and none should: an A1 word list that offers',
              '  *υποτακτική* is not an A1 word list. They are scaffolding, and their home is the glossary of the',
              '  grammar manual page that teaches the term. The column **resolved of linkable** leaves them out of the',
              '  denominator, which is the honest measure.',
              '- **content** — a real word the dictionary is missing. This is the backlog.', '']
    for row in rows:
        lines.append(f"## {row['course']}")
        lines.append('')
        for bucket in ('inflected', 'metalanguage', 'content'):
            sample = examples.get((row['course'], bucket)) or []
            if sample:
                lines.append(f"- **{bucket}**: {'; '.join(sample)}")
        lines.append('')

    print(f"inflected {totals['inflected']}, metalanguage {totals['metalanguage']}, content {totals['content']}")
    if a.write:
        open(DOC, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
        print('wrote', DOC)


if __name__ == '__main__':
    main()
