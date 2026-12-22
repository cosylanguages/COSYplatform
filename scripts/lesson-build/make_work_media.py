#!/usr/bin/env python3
"""Draw the seven workplace pictograms the week 2 lesson 2 word slide needs.

The places the course already had a picture for (school, hospital, café, restaurant, shop) are
reused from `lessons/_media/city/`. These seven have no OpenMoji equivalent that reads at 96 px —
a film camera, a stage, a police car, a fire truck and a laptop-with-wifi are line drawings in every
commissioned set — so they are built here from the same primitives as the family, home and furniture
sets: one stroke, one palette, one 72 px grid, black ink with the brand teal as the accent.

    python3 scripts/lesson-build/make_work_media.py [--check]
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from make_week_media import INK, TEAL, PAPER, svg, person  # noqa: E402

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'lessons', '_media', 'work')


def stroke(d, width=2.0, fill='none', cap='round'):
    return (f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{width}" '
            f'stroke-linejoin="round" stroke-linecap="{cap}"/>')


def teal(d, width=2.0, fill='none'):
    return (f'<path d="{d}" fill="{fill}" stroke="{TEAL}" stroke-width="{width}" '
            f'stroke-linejoin="round" stroke-linecap="round"/>')


def school():
    """A school building: clock, door, two windows."""
    parts = [
        stroke('M12,30 H60 V58 H12 Z'),
        teal('M12,30 L36,16 L60,30 Z', 2.0, TEAL),
        stroke('M31,58 V44 a5,5 0 0 1 10,0 v14'),
        stroke('M18,38 H26 V46 H18 Z'),
        stroke('M46,38 H54 V46 H46 Z'),
        stroke('M36,22 a3,3 0 1 0 0.1,0', 1.6, PAPER),
    ]
    return svg(''.join(parts))


def hospital():
    """A hospital: a block with a teal cross over the door."""
    parts = [
        stroke('M16,24 H56 V58 H16 Z'),
        teal('M33,30 H39 V36 H45 V42 H39 V48 H33 V42 H27 V36 H33 Z', 1.8, TEAL),
        stroke('M30,58 V50 H42 V58'),
        stroke('M20,34 H24'),
        stroke('M48,34 H52'),
    ]
    return svg(''.join(parts))


def cafe():
    """A cup on a saucer with two lines of steam."""
    parts = [
        stroke('M18,32 H48 V46 a8,8 0 0 1 -8,8 H26 a8,8 0 0 1 -8,-8 Z'),
        stroke('M48,36 H54 a5,5 0 0 1 0,10 H48'),
        stroke('M12,58 H54'),
        teal('M26,26 C30,22 22,20 26,15', 2.0),
        teal('M38,26 C42,22 34,20 38,15', 2.0),
    ]
    return svg(''.join(parts))


def restaurant():
    """A plate with a fork and a knife."""
    parts = [
        stroke('M30,32 a12,12 0 1 0 0.1,0'),
        stroke('M30,38 a6,6 0 1 0 0.1,0', 1.6),
        stroke('M12,20 V34'),
        stroke('M9,20 V28'),
        stroke('M15,20 V28'),
        stroke('M12,34 V56'),
        teal('M54,20 C50,24 50,32 54,36 V56', 2.0),
    ]
    return svg(''.join(parts))


def shop():
    """A shopfront with an awning."""
    parts = [
        stroke('M14,30 H58 V58 H14 Z'),
        teal('M12,30 H60 L56,20 H16 Z', 2.0, TEAL),
        stroke('M22,30 V42 H34 V30'),
        stroke('M40,38 H52 V50 H40 Z'),
        stroke('M22,50 H34'),
    ]
    return svg(''.join(parts))


def university():
    """A building with a pediment, three columns and a flag."""
    parts = [
        teal('M20,30 L36,18 L52,30 Z', 2.0, TEAL),
        stroke('M16,30 H56'),
        stroke('M16,52 H56'),
        stroke('M19,52 V32'),
        stroke('M36,52 V32'),
        stroke('M53,52 V32'),
        stroke('M30,52 V44 a6,6 0 0 1 12,0 v8'),
        stroke('M36,18 V11'),
        teal('M36,11 L45,14 L36,17 Z', 1.8, TEAL),
    ]
    return svg(''.join(parts))


def theatre():
    """A stage: two curtains, a spotlight cone and the boards."""
    parts = [
        teal('M36,14 L24,34 L48,34 Z', 1.8, TEAL),
        stroke('M12,20 V52 H60 V20'),
        stroke('M12,20 C18,30 18,40 15,52'),
        stroke('M60,20 C54,30 54,40 57,52'),
        stroke('M20,34 H52'),
        stroke('M18,52 H54'),
        teal('M24,46 H48', 2.4),
    ]
    return svg(''.join(parts))


def studio():
    """A film camera on a tripod."""
    parts = [
        stroke('M20,32 H44 V44 H20 Z'),
        teal('M26,26 a6,6 0 1 0 0.1,0', 1.8, PAPER),
        teal('M40,24 a5,5 0 1 0 0.1,0', 1.8, PAPER),
        stroke('M44,34 L54,29 V47 L44,42 Z'),
        stroke('M32,44 V52'),
        stroke('M32,52 L24,62'),
        stroke('M32,52 L40,62'),
        stroke('M32,52 V62'),
    ]
    return svg(''.join(parts))


def office():
    """A desk with a monitor and a chair."""
    parts = [
        stroke('M14,44 H52'),
        stroke('M18,44 V58'),
        stroke('M48,44 V58'),
        stroke('M24,32 H42 V44 H24 Z'),
        teal('M27,36 H39', 2.2),
        stroke('M33,44 V48'),
        stroke('M28,48 H38'),
        stroke('M56,30 a7,7 0 0 1 0,14'),
        stroke('M56,30 V44'),
        stroke('M52,58 H60'),
    ]
    return svg(''.join(parts))


def police():
    """A patrol car with a light bar and a badge."""
    parts = [
        stroke('M10,42 H62'),
        stroke('M14,42 V50 H58 V42'),
        stroke('M20,42 V34 H46 V42'),
        teal('M26,30 H40 V34 H26 Z', 2.0, TEAL),
        stroke('M20,50 a4,4 0 1 0 0.1,0'),
        stroke('M52,50 a4,4 0 1 0 0.1,0'),
        teal('M33,36 l2,4 l4,0 l-3,3 l1,4 l-4,-2 l-4,2 l1,-4 l-3,-3 l4,0 Z', 1.2, TEAL),
    ]
    return svg(''.join(parts))


def fire():
    """A fire truck with a ladder."""
    parts = [
        stroke('M8,40 H30 V52 H8 Z'),
        stroke('M30,34 H48 V52 H30 Z'),
        stroke('M8,40 H30'),
        teal('M34,24 L54,20', 2.4),
        teal('M34,28 L54,24', 2.4),
        stroke('M38,24 V20'),
        stroke('M44,23 V19'),
        stroke('M50,22 V18'),
        stroke('M16,40 V36 H24 V40'),
        stroke('M16,52 a4,4 0 1 0 0.1,0'),
        stroke('M42,52 a4,4 0 1 0 0.1,0'),
        teal('M20,44 H26', 2.2),
    ]
    return svg(''.join(parts))


def online():
    """A laptop with a wifi signal above it."""
    parts = [
        stroke('M18,26 H54 V46 H18 Z'),
        teal('M24,32 H48', 2.2),
        stroke('M12,46 H60 L56,54 H16 Z'),
        teal('M26,18 a14,14 0 0 1 20,0', 2.0),
        teal('M30,12 a8,8 0 0 1 12,0', 2.0),
        stroke('M34,7 a3,3 0 1 0 0.1,0', 1.6, INK),
    ]
    return svg(''.join(parts))


FILES = {
    'work-school.svg': school,
    'work-hospital.svg': hospital,
    'work-cafe.svg': cafe,
    'work-restaurant.svg': restaurant,
    'work-shop.svg': shop,
    'work-university.svg': university,
    'work-theatre.svg': theatre,
    'work-studio.svg': studio,
    'work-office.svg': office,
    'work-police.svg': police,
    'work-fire.svg': fire,
    'work-online.svg': online,
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='report what is missing, write nothing')
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    missing = 0
    for name, draw in FILES.items():
        path = os.path.join(OUT, name)
        if args.check:
            if not os.path.exists(path):
                missing += 1
                print('missing', name)
            continue
        with open(path, 'w', encoding='utf-8') as handle:
            handle.write(draw())
        print('wrote', os.path.relpath(path, REPO))
    if args.check:
        print('missing:', missing)
        return 1 if missing else 0
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
