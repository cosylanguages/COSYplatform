#!/usr/bin/env python3
"""Build the week 1-2 A1 decks (lessons 1-7 and week 2 lessons 1-2) in five languages.

    python3 scripts/lesson-build/build_week_decks.py --lesson l3 [--lang el] [--write]
    python3 scripts/lesson-build/build_week_decks.py --all --write

Without --write the deck is printed to stdout, which is how a new lesson is proof-read before it
lands in lessons/.
"""
import argparse
import importlib
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from week_decks.common import Deck, LANGUAGES, apply_section_banners  # noqa: E402

LESSONS = {
    'l1': 'week_decks.l1_hello',
    'l2': 'week_decks.l2_people',
    'l3': 'week_decks.l4_family',
    'l4': 'week_decks.l3_numbers',
    'l5': 'week_decks.l5_adjectives',
    'l6': 'week_decks.l6_love',
    'l7': 'week_decks.l7_countries',
    'w2l1': 'week_decks.w2l1_jobs',
    'w2l2': 'week_decks.w2l2_work',
    'w2l3': 'week_decks.w2l3_city',
    'w3l1': 'week_decks.w3l1_routine',
    'w3l2': 'week_decks.w3l2_home',
    'w3l3': 'week_decks.w3l3_furniture',
    'w3l4': 'week_decks.w3l4_hobbies',
    'w4l1': 'week_decks.w4l1_time',
    'w4l2': 'week_decks.w4l2_days',
    'w4l3': 'week_decks.w4l3_seasons',
    'w4l4': 'week_decks.w4l4_weather',
    'w5l1': 'week_decks.w5l1_clothes',
    'w5l2': 'week_decks.w5l2_food',
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--lesson', choices=sorted(LESSONS), help='one lesson')
    parser.add_argument('--lang', choices=LANGUAGES, help='one language')
    parser.add_argument('--all', action='store_true', help='every lesson, every language')
    parser.add_argument('--write', action='store_true', help='write into lessons/')
    args = parser.parse_args()

    if not (args.all or args.lesson):
        parser.error('give --lesson or --all')

    lessons = sorted(LESSONS) if args.all else [args.lesson]
    langs = LANGUAGES if (args.all or not args.lang) else (args.lang,)

    for lesson in lessons:
        module = importlib.import_module(LESSONS[lesson])
        for lang in langs:
            deck = apply_section_banners(module.build(lang))
            assert isinstance(deck, Deck), lesson
            xml = deck.xml()
            if args.write:
                path = deck.path()
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, 'w', encoding='utf-8') as handle:
                    handle.write(xml)
                print('wrote', os.path.relpath(path, os.path.dirname(path) + '/../../..'))
            else:
                print(xml)


if __name__ == '__main__':
    main()
