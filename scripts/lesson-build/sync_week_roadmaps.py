#!/usr/bin/env python3
"""List every A1 week deck in its course roadmap.

`build_week_decks.py` writes thirteen decks per language (Week 1 lessons 1-7, Week 2
lessons 1-2, Week 3 lessons 1-4), but a deck is invisible until the roadmap names it: the
catalog, the classroom picker, the homework pages and the teacher roadmap all read
`roadmaps/<course>.json`. Only Week 1 Lesson 1 had ever been added, so the other twelve
existed as files and nowhere else.

    python3 scripts/lesson-build/sync_week_roadmaps.py --write
    python3 scripts/lesson-build/sync_week_roadmaps.py --check
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

COURSES = [
    ('general-en-a1', 'general-english-a1'),
    ('general-fr-a1', 'general-french-a1'),
    ('general-it-a1', 'general-italian-a1'),
    ('general-ru-a1', 'general-russian-a1'),
    ('general-el-a1', 'general-greek-a1'),
]

WEEK_LABELS = {
    'en': ['Week 1 — First contact', 'Week 2 — Work and the city', 'Week 3 — Everyday life',
           'Week 4 — Time and seasons', 'Week 5 — Clothes and food'],
    'fr': ['Semaine 1 — Premier contact', 'Semaine 2 — Le travail et la ville',
           'Semaine 3 — La vie quotidienne', 'Semaine 4 — Le temps et les saisons',
           'Semaine 5 — Les vêtements et la nourriture'],
    'it': ['Settimana 1 — Primo contatto', 'Settimana 2 — Il lavoro e la città',
           'Settimana 3 — La vita quotidiana', 'Settimana 4 — Il tempo e le stagioni',
           'Settimana 5 — I vestiti e il cibo'],
    'ru': ['Неделя 1 — Первый контакт', 'Неделя 2 — Работа и город',
           'Неделя 3 — Повседневная жизнь', 'Неделя 4 — Время и времена года',
           'Неделя 5 — Одежда и еда'],
    'el': ['Εβδομάδα 1 — Πρώτη επαφή', 'Εβδομάδα 2 — Η δουλειά και η πόλη',
           'Εβδομάδα 3 — Η καθημερινή ζωή', 'Εβδομάδα 4 — Ο χρόνος και οι εποχές',
           'Εβδομάδα 5 — Τα ρούχα και το φαγητό'],
}

WEEK_FILE = re.compile(r'^[a-z]{2}-a1-w(\d)-l(\d)-([a-z0-9-]+)\.xml$')
# A roadmap entry that points into the generated week block is rebuilt from the folder on every run.
# Without this, a renamed deck leaves its old id behind as a "rest" entry pointing at a deleted file.
WEEK_PATH = re.compile(r'^lessons/[^/]+/[a-z]{2}-a1-w\d-l\d+-[a-z0-9-]+\.xml$')
HW_PATH = re.compile(r'^lessons/[^/]+/[a-z]{2}-a1-w\d-hw-[a-z0-9-]+\.xml$')
# Homework decks are built by build_homework_decks.py and sit after the lessons of their week.
HW_FILE = re.compile(r'^[a-z]{2}-a1-w(\d)-hw-([a-z0-9-]+)\.xml$')

HW_LABELS = {
    'en': 'Homework — Week {n}',
    'fr': 'Devoirs — Semaine {n}',
    'it': 'Compiti — Settimana {n}',
    'ru': 'Домашнее задание — Неделя {n}',
    'el': 'Εργασία για το σπίτι — Εβδομάδα {n}',
}


def lesson_title(path):
    head = open(path, encoding='utf-8').read(2000)
    root = re.search(r'<cosy-lesson\b[^>]*>', head)
    if not root:
        raise SystemExit(f'{path}: no <cosy-lesson> root element')
    title = re.search(r'\btitle="([^"]*)"', root.group(0))
    if not title:
        raise SystemExit(f'{path}: no title attribute')
    # "Week 1 · Lesson 2 — How are you?" keeps the words after the em dash.
    return re.sub(r'^[^—]*—\s*', '', title.group(1)).strip()


def week_entries(lang, directory, keep_titles):
    entries = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'lessons', directory, '*.xml'))):
        match = WEEK_FILE.match(os.path.basename(path))
        if not match:
            continue
        week, lesson, stem = int(match.group(1)), int(match.group(2)), os.path.basename(path)[:-4]
        entries.append({
            'week': week,
            'lesson': lesson,
            'entry': {
                'lessonNumber': 0,
                'id': stem,
                'title': keep_titles.get(stem) or f'{week}.{lesson} {lesson_title(path)}',
                'section': 0,
                'unit': WEEK_LABELS[lang][week - 1],
                'isOptional': False,
                'status': 'drafted',
                'lessonFile': f'lessons/{directory}/{stem}.xml',
            },
        })
    entries.sort(key=lambda item: (item['week'], item['lesson']))
    return [item['entry'] for item in entries]


def homework_order(path):
    with open(path, encoding='utf-8') as handle:
        head = handle.read(2000)
    match = re.search(r'homework-order="(\d+)"', head)
    return int(match.group(1)) if match else 99


def homework_entries(lang, directory, keep_titles):
    entries = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'lessons', directory, '*.xml'))):
        match = HW_FILE.match(os.path.basename(path))
        if not match:
            continue
        week, stem = int(match.group(1)), os.path.basename(path)[:-4]
        entries.append({
            'week': week,
            'lesson': 99,
            'order': homework_order(path),
            'entry': {
                'lessonNumber': 0,
                'id': stem,
                'title': keep_titles.get(stem) or f'{week}. Devoir — {lesson_title(path)}',
                'section': 0,
                'unit': HW_LABELS[lang].format(n=week),
                'isOptional': False,
                'status': 'drafted',
                'lessonFile': f'lessons/{directory}/{stem}.xml',
            },
        })
    entries.sort(key=lambda item: (item['week'], item['lesson'], item['order'], item['entry']['id']))
    return [item['entry'] for item in entries]


def build(course, directory, lang):
    path = os.path.join(ROOT, 'roadmaps', f'{course}.json')
    roadmap = json.load(open(path, encoding='utf-8'))
    sequence = roadmap.get('sequence') or []
    keep_titles = {entry.get('id'): entry.get('title') for entry in sequence}
    weeks = week_entries(lang, directory, keep_titles) + homework_entries(lang, directory, keep_titles)
    week_ids = {entry['id'] for entry in weeks}
    def generated(entry):
        path = entry.get('lessonFile') or ''
        return bool(WEEK_PATH.match(path) or HW_PATH.match(path))
    rest = [entry for entry in sequence
            if entry.get('id') not in week_ids and not generated(entry)]

    ordered = weeks + rest
    sections = {}
    for index, entry in enumerate(ordered, start=1):
        unit = entry.get('unit') or 'Lessons'
        sections.setdefault(unit, len(sections))
        entry['lessonNumber'] = index
        entry['section'] = sections[unit]

    roadmap['sequence'] = ordered
    roadmap['totalLessons'] = len(ordered)
    return path, roadmap, weeks


def dump(roadmap):
    return json.dumps(roadmap, ensure_ascii=False, indent=2) + '\n'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if not (args.write or args.check):
        parser.error('give --write or --check')

    failures = 0
    for course, directory in COURSES:
        lang = course.split('-')[1]
        path, roadmap, weeks = build(course, directory, lang)
        text = dump(roadmap)
        current = open(path, encoding='utf-8').read()
        if text == current:
            print(f'{course}: current ({len(weeks)} week lessons)')
            continue
        if args.write:
            open(path, 'w', encoding='utf-8').write(text)
            print(f'{course}: wrote {len(roadmap["sequence"])} lessons ({len(weeks)} in weeks 1-3)')
        else:
            listed = {entry.get('id') for entry in json.loads(current).get('sequence') or []}
            missing = [entry['id'] for entry in weeks if entry['id'] not in listed]
            print(f'{course}: stale, {len(missing)} week lessons missing: {missing[:4]}')
            failures += 1

    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
