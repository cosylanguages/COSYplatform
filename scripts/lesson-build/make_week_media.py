#!/usr/bin/env python3
"""Build the picture set for the week 1-2 A1 lessons.

Two kinds of file come out of here:

* drawn pictograms (family relations, the digits 0-9) generated from the primitives below, so the
  whole set shares one stroke, one palette and one 72 px grid;
* OpenMoji drawings for the concrete nouns (drinks, food, flags, jobs, city places), downloaded
  once and committed, because there is no commissioned art for them yet. They carry CC BY-SA 4.0
  and are listed in lessons/_media/CREDITS.md.

    python3 scripts/lesson-build/make_week_media.py [--check]

--check reports what is missing and downloads nothing.
"""
import argparse
import os
import sys
import urllib.request

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MEDIA = os.path.join(REPO, 'lessons', '_media')

INK = '#0f172a'
GREY = '#94a3b8'
TEAL = '#0CA2B0'
PAPER = '#ffffff'


# --- drawn pictograms ------------------------------------------------------------------------

def person(x, y, kind, active=False, scale=1.0):
    """Head + shoulders. kind is man, woman, boy or girl; only hair and size differ."""
    head_r = 5.2 * scale
    shoulder_w = 9.0 * scale
    shoulder_h = 9.0 * scale
    fill = TEAL if active else PAPER
    stroke = INK
    width = 2.2 if active else 1.8
    hair = ''
    if kind in ('woman', 'girl'):
        # long hair: a cap that falls past the ears
        hair = (f'<path d="M{x - head_r - 1.4},{y - 0.6} a{head_r + 1.4},{head_r + 1.4} 0 0 1 {2 * (head_r + 1.4)},0'
                f' l0,{head_r + 3.2} l-2.2,0 l0,-{head_r + 2.4} l-{2 * head_r + 0.6},0 l0,{head_r + 2.4} l-2.2,0 z"'
                f' fill="{INK}"/>')
    else:
        hair = (f'<path d="M{x - head_r},{y - 1.6} a{head_r},{head_r} 0 0 1 {2 * head_r},0"'
                f' fill="none" stroke="{INK}" stroke-width="{width + 0.6}" stroke-linecap="round"/>')
    return (
        f'<g>'
        f'<path d="M{x - shoulder_w},{y + shoulder_h + 6} v-3 a{shoulder_w},{shoulder_w * 0.9} 0 0 1 {2 * shoulder_w},0 v3 z"'
        f' fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-linejoin="round"/>'
        f'<circle cx="{x}" cy="{y}" r="{head_r}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>'
        f'{hair}'
        f'</g>'
    )


def svg(body):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" role="img">'
            f'<rect width="72" height="72" fill="{PAPER}"/>{body}</svg>')


def link(d):
    return f'<path d="{d}" fill="none" stroke="{GREY}" stroke-width="1.6" stroke-linecap="round"/>'


def family_tree(active, two_children=False):
    """Parents over children. active is father, mother, son, daughter, brother or sister."""
    parts = [link('M26,22 H46'), link('M36,22 V32')]
    if two_children:
        parts += [link('M24,32 H48'), link('M24,32 V42'), link('M48,32 V42')]
    else:
        parts += [link('M36,32 V42')]
    parts.append(person(26, 18, 'man', active == 'father'))
    parts.append(person(46, 18, 'woman', active == 'mother'))
    if two_children:
        parts.append(person(24, 46, 'boy', active == 'brother', scale=0.82))
        parts.append(person(48, 46, 'girl', active == 'sister', scale=0.82))
    else:
        kind = 'girl' if active == 'daughter' else 'boy'
        parts.append(person(36, 46, kind, active in ('son', 'daughter'), scale=0.82))
    return svg(''.join(parts))


def couple(active, ring):
    """husband / wife (ring) and friend (hands)."""
    parts = [person(25, 30, 'man', active == 'husband'), person(47, 30, 'woman', active == 'wife')]
    if ring:
        parts.append(f'<circle cx="36" cy="20" r="3.2" fill="none" stroke="{INK}" stroke-width="1.8"/>')
    else:
        parts.append(link('M32,34 L40,34'))
        parts.append(f'<path d="M36,12 l2.2,4.2 4.6,0.6 -3.4,3.2 0.9,4.5 -4.3,-2.2 -4.3,2.2 0.9,-4.5 -3.4,-3.2 4.6,-0.6 z"'
                     f' fill="{TEAL if active == "friend" else PAPER}" stroke="{INK}" stroke-width="1.4"/>')
    return svg(''.join(parts))


def family_group():
    """The cover picture: two parents, two children, nobody highlighted."""
    parts = [link('M26,22 H46'), link('M36,22 V32'), link('M24,32 H48'), link('M24,32 V42'), link('M48,32 V42')]
    parts += [person(26, 18, 'man'), person(46, 18, 'woman'),
              person(24, 46, 'boy', scale=0.82), person(48, 46, 'girl', scale=0.82)]
    return svg(''.join(parts))


def digit(n):
    dots = ''.join(
        f'<circle cx="{12 + (i % 5) * 12}" cy="{58 if i < 5 else 66}" r="2.6" fill="{TEAL}"/>'
        for i in range(n)
    )
    return svg(
        f'<text x="36" y="44" text-anchor="middle" font-family="Helvetica, Arial, sans-serif"'
        f' font-size="38" font-weight="700" fill="{INK}">{n}</text>{dots}'
    )


DRAWN = {
    'family/family-0-family.svg': family_group,
    'family/family-1-father.svg': lambda: family_tree('father'),
    'family/family-2-mother.svg': lambda: family_tree('mother'),
    'family/family-3-son.svg': lambda: family_tree('son'),
    'family/family-4-daughter.svg': lambda: family_tree('daughter'),
    'family/family-5-brother.svg': lambda: family_tree('brother', two_children=True),
    'family/family-6-sister.svg': lambda: family_tree('sister', two_children=True),
    'family/family-7-husband.svg': lambda: couple('husband', ring=True),
    'family/family-8-wife.svg': lambda: couple('wife', ring=True),
    'family/family-9-friend.svg': lambda: couple('friend', ring=False),
}

NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
for value, name in enumerate(NUMBERS):
    DRAWN[f'numbers/number-{value}-{name}.svg'] = (lambda v: (lambda: digit(v)))(value)

# --- OpenMoji ---------------------------------------------------------------------------------

OPENMOJI = {
    'likes/like-coffee.svg': '2615',
    'likes/like-tea.svg': '1F375',
    'likes/like-food.svg': '1F37D',
    'likes/like-film.svg': '1F3AC',
    'likes/like-music.svg': '1F3B5',
    'likes/like-family.svg': '1F468-200D-1F469-200D-1F467',
    # Week 2 · lesson 1 — jobs
    'jobs/job-teacher.svg': '1F3EB',
    'jobs/job-firefighter.svg': '1F692',
    'jobs/job-cook.svg': '1F373',
    'jobs/job-actor.svg': '1F3AD',
    'jobs/job-profession.svg': '1F4BC',
    'jobs/job-singer.svg': '1F3A4',
    'jobs/job-entrepreneur.svg': '1F4C8',
    'jobs/job-doctor.svg': '1FA7A',
    'jobs/job-waiter.svg': '1F374',
    'jobs/job-programmer.svg': '1F4BB',
    'jobs/job-shop-assistant.svg': '1F6D2',
    'jobs/job-police-officer.svg': '1F46E',
    # Week 2 · lesson 2 — the city
    'city/city-school.svg': '1F3EB',
    'city/city-hospital.svg': '1F3E5',
    'city/city-bank.svg': '1F3E6',
    'city/city-pharmacy.svg': '1F48A',
    'city/city-supermarket.svg': '1F3EC',
    'city/city-park.svg': '1F333',
    'city/city-station.svg': '1F689',
    'city/city-cinema.svg': '1F3AC',
    'city/city-restaurant.svg': '1F37D',
    'city/city-library.svg': '1F4DA',
    'city/city-gym.svg': '1F3CB',
    'city/city-cafe.svg': '2615',
    # Week 3 · lesson 1 — routines
    'routine/routine-wake-up.svg': '23F0',
    'routine/routine-get-up.svg': '1F6CC',
    'routine/routine-breakfast.svg': '1F963',
    'routine/routine-go-to-work.svg': '1F3E2',
    'routine/routine-work.svg': '1F5A5',
    'routine/routine-lunch.svg': '1F371',
    'routine/routine-come-home.svg': '1F3E0',
    'routine/routine-cook.svg': '1F373',
    'routine/routine-watch-tv.svg': '1F4FA',
    'routine/routine-go-to-bed.svg': '1F6CF',
    'routine/routine-sleep.svg': '1F634',
    'routine/routine-study.svg': '1F4D6',
    'countries/flag-greece.svg': '1F1EC-1F1F7',
    'countries/flag-france.svg': '1F1EB-1F1F7',
    'countries/flag-italy.svg': '1F1EE-1F1F9',
    'countries/flag-russia.svg': '1F1F7-1F1FA',
    'countries/flag-uk.svg': '1F1EC-1F1E7',
    'countries/flag-spain.svg': '1F1EA-1F1F8',
    'countries/flag-germany.svg': '1F1E9-1F1EA',
    'countries/flag-portugal.svg': '1F1F5-1F1F9',
    'jobs/job-teacher.svg': '1F469-200D-1F3EB',
    'jobs/job-firefighter.svg': '1F9D1-200D-1F692',
    'jobs/job-cook.svg': '1F468-200D-1F373',
    'jobs/job-actor.svg': '1F3AD',
    'jobs/job-profession.svg': '1F4BC',
    'jobs/job-singer.svg': '1F9D1-200D-1F3A4',
    'jobs/job-entrepreneur.svg': '1F468-200D-1F4BC',
    'jobs/job-doctor.svg': '1F9D1-200D-2695-FE0F',
    'jobs/job-waiter.svg': '1F481-200D-2640-FE0F',
    'jobs/job-programmer.svg': '1F9D1-200D-1F4BB',
    'jobs/job-shop-assistant.svg': '1F6CD',
    'jobs/job-police.svg': '1F46E',
    'city/place-school.svg': '1F3EB',
    'city/place-hospital.svg': '1F3E5',
    'city/place-cafe.svg': '2615',
    'city/place-bank.svg': '1F3E6',
    'city/place-pharmacy.svg': '1F48A',
    'city/place-supermarket.svg': '1F6D2',
    'city/place-park.svg': '1F333',
    'city/place-station.svg': '1F689',
    'city/place-cinema.svg': '1F3AC',
    'city/place-restaurant.svg': '1F37D',
    'city/place-library.svg': '1F4DA',
    'city/place-gym.svg': '1F3CB',
}

URL = 'https://raw.githubusercontent.com/hfg-gmuend/openmoji/master/color/svg/{}.svg'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true', help='report missing files, write nothing')
    args = parser.parse_args()

    missing = []
    for rel, build in DRAWN.items():
        path = os.path.join(MEDIA, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        if args.check:
            if not os.path.exists(path):
                missing.append(rel)
            continue
        with open(path, 'w', encoding='utf-8') as handle:
            handle.write(build())

    for rel, code in OPENMOJI.items():
        path = os.path.join(MEDIA, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        if os.path.exists(path):
            continue
        if args.check:
            missing.append(rel)
            continue
        with urllib.request.urlopen(URL.format(code), timeout=30) as response:
            data = response.read()
        with open(path, 'wb') as handle:
            handle.write(data)

    if args.check and missing:
        print('missing media: ' + ', '.join(missing))
        return 1
    print(f'{len(DRAWN)} drawn and {len(OPENMOJI)} OpenMoji pictures in {MEDIA}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
