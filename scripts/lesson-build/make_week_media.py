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


# --- rooms and furniture -----------------------------------------------------------------------
# Drawn rather than downloaded: emoji have no fridge, wardrobe, washing machine or balcony, and a
# mixed set would look like two lessons. Same 72 px grid, one stroke and the teal accent as the
# family and digit pictograms.

def _p(d, fill='none', w=1.8):
    return (f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" '
            f'stroke-linejoin="round" stroke-linecap="round"/>')


def _r(x, y, w_, h_, fill='none', rx=0, sw=1.8):
    return (f'<rect x="{x}" y="{y}" width="{w_}" height="{h_}" rx="{rx}" fill="{fill}" '
            f'stroke="{INK}" stroke-width="{sw}"/>')


def _c(cx, cy, rad, fill='none', sw=1.8):
    return f'<circle cx="{cx}" cy="{cy}" r="{rad}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"/>'


def _l(x1, y1, x2, y2, sw=1.8):
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{INK}" '
            f'stroke-width="{sw}" stroke-linecap="round"/>')


def _icon(*parts):
    return svg(''.join(parts))


def house():
    return _icon(_p('M8,36 L36,12 L64,36', w=2.2), _r(14, 36, 44, 26), _r(30, 46, 12, 16, fill=TEAL),
                 _r(18, 41, 8, 8))


def flat():
    return _icon(_r(20, 8, 32, 54), _r(26, 15, 7, 7, fill=TEAL), _r(39, 15, 7, 7), _r(26, 28, 7, 7),
                 _r(39, 28, 7, 7, fill=TEAL), _r(26, 41, 7, 7), _r(39, 41, 7, 7), _r(32, 52, 8, 10))


def kitchen():
    return _icon(_r(10, 40, 52, 22), _r(20, 22, 24, 14, rx=2, fill=TEAL), _l(14, 22, 20, 22),
                 _l(50, 22, 44, 22), _c(24, 50, 3), _c(42, 50, 3), _l(18, 58, 18, 64), _l(54, 58, 54, 64))


def bedroom():
    return _icon(_r(46, 10, 16, 14), _l(54, 10, 54, 24), _l(46, 17, 62, 17),
                 _r(10, 30, 6, 26), _r(16, 36, 38, 14, fill=PAPER), _r(18, 38, 14, 8, rx=3, fill=TEAL),
                 _r(16, 50, 38, 6), _l(16, 56, 16, 62), _l(54, 56, 54, 62))


def bathroom():
    return _icon(_p('M20,30 v-8 a7,7 0 0 1 14,0'), _l(34, 22, 34, 30), _r(10, 30, 52, 18, rx=7),
                 _c(26, 24, 3), _c(35, 20, 2.4), _c(44, 25, 2), _l(16, 48, 16, 56), _l(56, 48, 56, 56))


def living_room():
    return _icon(_r(12, 26, 30, 10, rx=4), _r(12, 36, 30, 14, rx=4, fill=TEAL),
                 _r(6, 30, 7, 20, rx=3), _r(41, 30, 7, 20, rx=3),
                 _r(50, 20, 16, 13, rx=2), _l(58, 33, 58, 40), _l(52, 40, 64, 40),
                 _l(16, 50, 16, 58), _l(38, 50, 38, 58))


def garden():
    return _icon(_c(36, 22, 12, fill=TEAL), _l(36, 34, 36, 50, sw=2.4), _l(8, 52, 64, 52, sw=2.2),
                 _l(14, 52, 14, 62), _l(24, 52, 24, 62), _l(34, 52, 34, 62), _l(44, 52, 44, 62),
                 _l(54, 52, 54, 62), _l(10, 46, 62, 46))


def balcony():
    return _icon(_r(24, 10, 24, 26), _l(36, 10, 36, 36), _r(30, 30, 4, 6, fill=TEAL),
                 _l(10, 40, 62, 40, sw=2.2), _l(10, 58, 62, 58), _l(10, 40, 10, 58),
                 _l(23, 40, 23, 58), _l(36, 40, 36, 58), _l(49, 40, 49, 58), _l(62, 40, 62, 58))


def door():
    return _icon(_r(20, 10, 32, 52, rx=2), _r(24, 14, 24, 20, fill=TEAL), _c(45, 40, 2.6),
                 _l(14, 62, 58, 62))


def window():
    return _icon(_r(14, 14, 44, 44), _l(36, 14, 36, 58), _l(14, 36, 58, 36), _r(16, 16, 18, 18, fill=TEAL),
                 _l(10, 62, 62, 62))


def stairs():
    return _icon(_p('M12,56 h12 v-10 h12 v-10 h12 v-10 h12', w=2.2), _l(12, 62, 62, 62),
                 _l(24, 46, 24, 56), _l(36, 36, 36, 56), _l(48, 26, 48, 56))


def key():
    return _icon(_c(24, 26, 10, fill=TEAL), _c(24, 26, 3.4), _l(31, 33, 54, 56, sw=2.4),
                 _l(46, 48, 40, 54, sw=2.4), _l(52, 54, 46, 60, sw=2.4))


def table():
    return _icon(_r(8, 26, 56, 8, rx=2, fill=TEAL), _l(16, 34, 16, 58, sw=2.2), _l(56, 34, 56, 58, sw=2.2),
                 _l(20, 46, 52, 46))


def chair():
    return _icon(_r(20, 10, 32, 8, rx=3, fill=TEAL), _l(24, 18, 24, 44, sw=2.2), _l(48, 18, 48, 44, sw=2.2),
                 _r(18, 38, 36, 8, rx=3), _l(22, 46, 22, 60), _l(50, 46, 50, 60))


def bed():
    return _icon(_r(10, 16, 6, 40), _r(16, 28, 46, 16, fill=PAPER), _r(18, 30, 18, 10, rx=3, fill=TEAL),
                 _r(16, 44, 46, 8), _l(16, 52, 16, 60), _l(62, 52, 62, 60))


def sofa():
    return _icon(_r(8, 34, 56, 16, rx=5, fill=TEAL), _r(8, 24, 10, 16, rx=4), _r(54, 24, 10, 16, rx=4),
                 _l(26, 34, 26, 50), _l(46, 34, 46, 50), _l(14, 50, 14, 60), _l(58, 50, 58, 60))


def armchair():
    return _icon(_r(18, 30, 36, 18, rx=5, fill=TEAL), _r(12, 22, 10, 26, rx=4), _r(50, 22, 10, 26, rx=4),
                 _r(18, 20, 36, 8, rx=4), _l(24, 48, 24, 60), _l(48, 48, 48, 60))


def wardrobe():
    return _icon(_r(16, 8, 40, 54, rx=2), _l(36, 8, 36, 62), _l(31, 34, 31, 44), _l(41, 34, 41, 44),
                 _r(20, 12, 13, 14, fill=TEAL), _l(22, 62, 22, 66), _l(50, 62, 50, 66))


def desk():
    return _icon(_r(8, 26, 56, 7, rx=2, fill=TEAL), _r(46, 33, 18, 12), _l(52, 39, 58, 39),
                 _l(14, 33, 14, 60, sw=2.2), _l(58, 45, 58, 60, sw=2.2), _l(14, 50, 40, 50))


def lamp():
    return _icon(_p('M24,34 L36,10 L48,34 Z', fill=TEAL), _l(36, 34, 36, 54, sw=2.2),
                 _p('M22,58 h28', w=2.6), _l(30, 54, 42, 54), _l(36, 10, 36, 16))


def shelf():
    return _icon(_r(12, 14, 48, 46, rx=2), _l(12, 30, 60, 30), _l(12, 44, 60, 44),
                 _r(18, 18, 6, 12, fill=TEAL), _r(26, 20, 6, 10), _r(34, 18, 6, 12, fill=TEAL),
                 _r(18, 34, 6, 10), _r(26, 32, 6, 12), _r(44, 46, 10, 12, fill=TEAL))


def fridge():
    return _icon(_r(20, 8, 32, 54, rx=4), _l(20, 28, 52, 28), _l(44, 14, 44, 22, sw=2.4),
                 _l(44, 34, 44, 46, sw=2.4), _r(26, 12, 8, 8, fill=TEAL))


def washer():
    return _icon(_r(12, 10, 48, 52, rx=4), _l(12, 24, 60, 24), _c(20, 17, 2.6, fill=TEAL),
                 _c(52, 17, 2.6), _c(36, 42, 15), _c(36, 42, 10, fill=TEAL), _l(30, 46, 42, 38))


def mirror():
    return _icon(_c(36, 30, 18, fill=TEAL), _c(36, 30, 12), _p('M36,48 v8'), _l(24, 60, 48, 60, sw=2.4),
                 _p('M28,26 l6,-6'))

HOME_ART = {
    'homes/home-0-house.svg': house,
    'homes/home-1-flat.svg': flat,
    'homes/home-2-kitchen.svg': kitchen,
    'homes/home-3-bedroom.svg': bedroom,
    'homes/home-4-bathroom.svg': bathroom,
    'homes/home-5-living-room.svg': living_room,
    'homes/home-6-garden.svg': garden,
    'homes/home-7-balcony.svg': balcony,
    'homes/home-8-door.svg': door,
    'homes/home-9-window.svg': window,
    'homes/home-10-stairs.svg': stairs,
    'homes/home-11-key.svg': key,
}
DRAWN.update(HOME_ART)

FURNITURE_ART = {
    'furniture/furniture-0-table.svg': table,
    'furniture/furniture-1-chair.svg': chair,
    'furniture/furniture-2-bed.svg': bed,
    'furniture/furniture-3-sofa.svg': sofa,
    'furniture/furniture-4-armchair.svg': armchair,
    'furniture/furniture-5-wardrobe.svg': wardrobe,
    'furniture/furniture-6-desk.svg': desk,
    'furniture/furniture-7-lamp.svg': lamp,
    'furniture/furniture-8-shelf.svg': shelf,
    'furniture/furniture-9-fridge.svg': fridge,
    'furniture/furniture-10-washer.svg': washer,
    'furniture/furniture-11-mirror.svg': mirror,
}
DRAWN.update(FURNITURE_ART)

# --- OpenMoji ---------------------------------------------------------------------------------

OPENMOJI = {
    'likes/like-coffee.svg': '2615',
    'likes/like-tea.svg': '1F375',
    'likes/like-food.svg': '1F37D',
    'likes/like-film.svg': '1F3AC',
    'likes/like-music.svg': '1F3B5',
    'likes/like-family.svg': '1F468-200D-1F469-200D-1F467',
    # Only the book is OpenMoji now: the five verbs of lesson 6 arrived as commissioned drawings
    # (like-read/listen/watch/drink/eat.png), so they must not be downloaded over.
    'likes/like-book.svg': '1F4D6',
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
    # Week 3 · lesson 4 — hobbies
    'hobbies/hobby-read.svg': '1F4DA',
    'hobbies/hobby-music.svg': '1F3A7',
    'hobbies/hobby-football.svg': '26BD',
    'hobbies/hobby-swim.svg': '1F3CA',
    'hobbies/hobby-dance.svg': '1F483',
    'hobbies/hobby-sing.svg': '1F3A4',
    'hobbies/hobby-draw.svg': '1F3A8',
    'hobbies/hobby-photos.svg': '1F4F7',
    'hobbies/hobby-games.svg': '1F3AE',
    'hobbies/hobby-run.svg': '1F3C3',
    'hobbies/hobby-travel.svg': '2708',
    'hobbies/hobby-films.svg': '1F3AC',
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
