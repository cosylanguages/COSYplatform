#!/usr/bin/env python3
"""Draw the eleven pictures for week 1 lesson 3.

The eight person words are the same drawn people as lesson 2, placed two at a time in a scene and
marked with a teal arrow, so «husband» and «wife» are one photo with the arrow on a different head —
which is exactly how the two words differ. Eleven files on one 300 x 300 canvas, plus three 96 x 96
icons for the word list (the eight person words reuse the lesson 2 busts).

    python3 scripts/lesson-build/make_family_media.py [--check]
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_people_media import (  # noqa: E402
    INK, PAPER, TEAL, person, path, svg,
)

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'lessons', '_media', 'family-scenes')

W = H = 300
GROUND = 274


def icon_svg(body):
    return svg(body, 96, 96)


def place(kind, cx, scale):
    """One of the lesson 2 people, standing on the shared ground line at cx."""
    dy = GROUND - 274 * scale
    dx = cx - 112 * scale
    return f'<g transform="translate({dx:.1f},{dy:.1f}) scale({scale})">{person(kind)}</g>'


def arrow(x, y, angle=-32, scale=1.0):
    """Teal arrow with an ink contour, pointing away from its tail."""
    shaft = (path('M-7,0 L-7,-34 L7,-34 L7,0 Z', TEAL, 3) +
             path('M-17,-34 L17,-34 L0,-58 Z', TEAL, 3))
    return f'<g transform="translate({x},{y}) rotate({angle}) scale({scale})">{shaft}</g>'


def ground(rx=110):
    return f'<ellipse cx="{W / 2}" cy="{GROUND + 4}" rx="{rx}" ry="9" fill="#dbe9ec"/>'


# --- the two animals -------------------------------------------------------------------------

def dog():
    parts = [ground(104),
             # tail, haunch, back
             path('M212,206 q38,-2 46,-32', 'none', 13),
             f'<circle cx="212" cy="206" r="36" fill="{PAPER}" stroke="{INK}" stroke-width="3.4"/>',
             path('M124,182 q-14,50 4,80 l70,0 q28,-26 26,-56 q-2,-24 -20,-32 z', PAPER, 3.4),
             # chest and front legs
             path('M126,170 q-30,34 -18,86 q2,10 12,10 l16,0 q8,0 8,-10 l0,-58', PAPER, 3.2),
             path('M134,198 l0,62 q0,8 9,8 q9,0 9,-8 l0,-62 z', PAPER, 3.0),
             path('M166,198 l0,62 q0,8 9,8 q9,0 9,-8 l0,-62 z', PAPER, 3.0),
             path('M134,258 q9,14 18,0', 'none', 2.6),
             path('M166,258 q9,14 18,0', 'none', 2.6),
             # head
             path('M108,120 q-4,-58 42,-58 q46,0 42,58 q-4,40 -42,40 q-38,0 -42,-40 z', PAPER, 3.4),
             # ears
             path('M110,88 q-22,32 -12,64 q4,10 12,8 q6,-30 4,-58 z', PAPER, 3.2),
             path('M190,88 q22,32 12,64 q-4,10 -12,8 q-6,-30 -4,-58 z', PAPER, 3.2),
             # muzzle, nose, tongue
             path('M150,152 q-27,0 -27,-19 q0,-17 27,-17 q27,0 27,17 q0,19 -27,19 z', PAPER, 3.0),
             f'<ellipse cx="150" cy="126" rx="9" ry="7" fill="{INK}"/>',
             path('M150,133 q0,8 0,12 q0,9 -8,9 q-7,0 -7,-9 q0,-6 7,-9', PAPER, 2.6),
             # eyes and brows
             f'<circle cx="130" cy="102" r="4.6" fill="{INK}"/>',
             f'<circle cx="170" cy="102" r="4.6" fill="{INK}"/>',
             path('M122,90 q8,-5 16,-2', 'none', 2.4),
             path('M178,90 q-8,-5 -16,-2', 'none', 2.4),
             # collar and tag
             path('M114,168 q36,16 72,0', 'none', 9),
             path('M114,168 q36,16 72,0', TEAL, 3),
             f'<circle cx="150" cy="191" r="11" fill="{PAPER}" stroke="{INK}" stroke-width="3"/>',
             path('M143,187 l14,8', TEAL, 4)]
    return ''.join(parts)


def cat():
    parts = [ground(96),
             path('M212,214 q42,6 34,-40 q-2,-20 -16,-24', 'none', 12),
             f'<circle cx="206" cy="208" r="30" fill="{PAPER}" stroke="{INK}" stroke-width="3.2"/>',
             path('M128,190 q-16,44 2,72 l48,0 q22,-24 22,-50 q0,-16 -10,-22 z', PAPER, 3.2),
             path('M130,172 q-26,30 -16,74 q2,8 10,8 l12,0 q8,0 8,-8 l0,-50', PAPER, 3.0),
             path('M136,204 l0,54 q0,7 8,7 q8,0 8,-7 l0,-54 z', PAPER, 2.8),
             path('M164,204 l0,54 q0,7 8,7 q8,0 8,-7 l0,-54 z', PAPER, 2.8),
             path('M136,258 q8,12 16,0', 'none', 2.4),
             path('M164,258 q8,12 16,0', 'none', 2.4),
             # head with pointed ears
             path('M112,116 q0,-46 46,-46 q46,0 46,46 q0,40 -46,40 q-46,0 -46,-40 z', PAPER, 3.2),
             path('M110,92 l-8,-50 l46,26 z', PAPER, 3.0),
             path('M198,92 l8,-50 l-46,26 z', PAPER, 3.0),
             path('M114,84 l-4,-30 l24,14 z', '#9fe1e6', 1.6),
             path('M194,84 l4,-30 l-24,14 z', '#9fe1e6', 1.6),
             # eyes, nose, mouth, whiskers
             f'<ellipse cx="132" cy="106" rx="7.5" ry="8.5" fill="{INK}"/>',
             f'<ellipse cx="176" cy="106" rx="7.5" ry="8.5" fill="{INK}"/>',
             path('M158,126 l-7,7 l7,5 l7,-5 z', PAPER, 2.4),
             path('M158,138 q-7,9 -14,4 M158,138 q7,9 14,4', 'none', 2.4),
             path('M118,122 l-32,-8 M118,132 l-32,4 M200,122 l32,-8 M200,132 l32,4', 'none', 2.6),
             # collar and tag
             path('M120,150 q38,16 76,0', 'none', 8),
             path('M120,150 q38,16 76,0', TEAL, 3),
             f'<circle cx="158" cy="172" r="9" fill="{PAPER}" stroke="{INK}" stroke-width="2.8"/>',
             path('M152,169 l12,7', TEAL, 3.4)]
    return ''.join(parts)


# --- the family scenes -----------------------------------------------------------------------

def couple(arrow_on):
    parts = [ground(96),
             place('woman', 116, 0.72),
             place('man', 190, 0.72)]
    if arrow_on == 'woman':
        parts.append(arrow(96, 118, -30))
    else:
        parts.append(arrow(210, 112, 30))
    return ''.join(parts)


def siblings(arrow_on):
    parts = [ground(88),
             place('girl', 122, 0.60),
             place('boy', 184, 0.60)]
    if arrow_on == 'girl':
        parts.append(arrow(100, 146, -30))
    else:
        parts.append(arrow(206, 140, 30))
    return ''.join(parts)


def adult_child(adult, kid, arrow_on):
    parts = [ground(94),
             place(adult, 118, 0.76),
             place(kid, 204, 0.54)]
    if arrow_on == 'adult':
        parts.append(arrow(94, 112, -30))
    else:
        parts.append(arrow(226, 176, 30))
    return ''.join(parts)


def family():
    return ''.join([ground(140),
                    place('woman', 96, 0.66),
                    place('girl', 148, 0.50),
                    place('boy', 182, 0.50),
                    place('man', 232, 0.66)])


# --- word-list icons -------------------------------------------------------------------------

def icon_dog():
    return icon_svg(''.join([
        path('M28,54 q-2,-34 20,-34 q22,0 20,34 q-2,22 -20,22 q-18,0 -20,-22 z', PAPER, 3),
        path('M28,36 q-14,20 -8,40 q2,6 8,4 q4,-18 2,-34 z', PAPER, 3),
        path('M68,36 q14,20 8,40 q-2,6 -8,4 q-4,-18 -2,-34 z', PAPER, 3),
        f'<circle cx="39" cy="44" r="3" fill="{INK}"/><circle cx="57" cy="44" r="3" fill="{INK}"/>',
        f'<ellipse cx="48" cy="58" rx="5" ry="4" fill="{INK}"/>',
        path('M48,62 q0,8 -5,8 q-5,0 -5,-6', PAPER, 2),
        path('M30,74 q18,10 36,0', 'none', 6),
        path('M30,74 q18,10 36,0', TEAL, 2.4),
    ]))


def icon_cat():
    return icon_svg(''.join([
        path('M28,52 q0,-30 20,-30 q20,0 20,30 q0,26 -20,26 q-20,0 -20,-26 z', PAPER, 3),
        path('M27,36 l-4,-26 l24,12 z', PAPER, 2.8),
        path('M69,36 l4,-26 l-24,12 z', PAPER, 2.8),
        f'<ellipse cx="39" cy="48" rx="4.6" ry="5.4" fill="{INK}"/>',
        f'<ellipse cx="57" cy="48" rx="4.6" ry="5.4" fill="{INK}"/>',
        path('M48,58 l-4,4 l4,3 l4,-3 z', PAPER, 2),
        path('M22,54 l-16,-4 M22,60 l-16,3 M74,54 l16,-4 M74,60 l16,3', 'none', 2),
        path('M30,70 q18,10 36,0', 'none', 6),
        path('M30,70 q18,10 36,0', TEAL, 2.4),
    ]))


def icon_family():
    def bust(cx, top, r, hair_fill):
        return (f'<circle cx="{cx}" cy="{top}" r="{r}" fill="{PAPER}" stroke="{INK}" stroke-width="2.6"/>'
                f'<path d="M{cx - r},{top - 2} A{r},{r} 0 0 1 {cx + r},{top - 2} Q{cx},{top - r - 4} '
                f'{cx - r},{top - 2} Z" fill="{hair_fill}"/>'
                f'<path d="M{cx - r - 5},{top + r + 22} q0,-18 {r + 5},-18 q{r + 5},0 {r + 5},18 z" '
                f'fill="{TEAL}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>')
    return icon_svg(''.join([bust(28, 42, 13, INK), bust(68, 42, 13, INK), bust(48, 58, 10, INK)]))


FILES = {
    'dog.svg': dog,
    'cat.svg': cat,
    'family.svg': family,
    'husband.svg': lambda: couple('man'),
    'wife.svg': lambda: couple('woman'),
    'brother.svg': lambda: siblings('boy'),
    'sister.svg': lambda: siblings('girl'),
    'daughter.svg': lambda: adult_child('man', 'girl', 'kid'),
    'son.svg': lambda: adult_child('man', 'boy', 'kid'),
    'father.svg': lambda: adult_child('man', 'boy', 'adult'),
    'mother.svg': lambda: adult_child('woman', 'boy', 'adult'),
    'icon-dog.svg': icon_dog,
    'icon-cat.svg': icon_cat,
    'icon-family.svg': icon_family,
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    missing = 0
    for name, build in FILES.items():
        target = os.path.join(OUT, name)
        if args.check:
            if not os.path.exists(target):
                print('missing', name)
                missing += 1
            continue
        body = build()
        content = body if name.startswith('icon-') else svg(body, W, H)
        with open(target, 'w', encoding='utf-8') as handle:
            handle.write(content)
        print('wrote', os.path.relpath(target, REPO))
    if args.check:
        print(f'{missing} missing')
        raise SystemExit(1 if missing else 0)


if __name__ == '__main__':
    main()
