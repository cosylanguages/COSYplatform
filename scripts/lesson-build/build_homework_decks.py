#!/usr/bin/env python3
"""Build the homework decks.

A homework deck is a lesson the learner does alone: every slide carries `homework="true"`, which is
what the classroom's "End lesson & assign homework" collects and what the student homework page
shows. The deck is a normal file in lessons/, so it can be opened, previewed and assigned like any
other lesson.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-phonetics-ou-u --write
    python3 scripts/lesson-build/build_homework_decks.py --all --write
"""
import argparse
import importlib
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from week_decks.common import Deck  # noqa: E402

DECKS = {
    'hw-fr-mots-de-la-classe': 'week_decks.hw_fr_mots_de_la_classe',
    'hw-fr-phonetics-ou-u': 'week_decks.hw_fr_phonetics',
    'hw-fr-elision': 'week_decks.hw_fr_elision',
    'hw-fr-possessifs': 'week_decks.hw_fr_possessifs',
    'hw-fr-nombres': 'week_decks.hw_fr_nombres',
    'hw-fr-metiers': 'week_decks.hw_fr_metiers',
    'hw-fr-travail': 'week_decks.hw_fr_travail',
    'hw-fr-ville': 'week_decks.hw_fr_ville',
    'hw-fr-routine': 'week_decks.hw_fr_routine',
    'hw-fr-loisirs': 'week_decks.hw_fr_loisirs',
    'hw-fr-logement': 'week_decks.hw_fr_logement',
    'hw-fr-meubles': 'week_decks.hw_fr_meubles',
    'hw-fr-heure': 'week_decks.hw_fr_heure',
    'hw-fr-jours': 'week_decks.hw_fr_jours',
    'hw-fr-saisons': 'week_decks.hw_fr_saisons',
    'hw-fr-meteo': 'week_decks.hw_fr_meteo',
    'hw-fr-vetements': 'week_decks.hw_fr_vetements',
    'hw-fr-nourriture': 'week_decks.hw_fr_nourriture',
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--deck', choices=sorted(DECKS), help='one homework deck')
    parser.add_argument('--all', action='store_true', help='every homework deck')
    parser.add_argument('--write', action='store_true', help='write into lessons/')
    args = parser.parse_args()

    if not (args.all or args.deck):
        parser.error('give --deck or --all')

    names = sorted(DECKS) if args.all else [args.deck]
    for name in names:
        module = importlib.import_module(DECKS[name])
        deck = module.build()
        assert isinstance(deck, Deck), name
        assert deck.homework, f'{name}: every slide must be a homework slide'
        xml = deck.xml()
        if args.write:
            path = deck.path()
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, 'w', encoding='utf-8') as handle:
                handle.write(xml)
            print(f'wrote {os.path.relpath(path)}')
        else:
            sys.stdout.write(xml)


if __name__ == '__main__':
    main()
