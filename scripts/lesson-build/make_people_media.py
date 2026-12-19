#!/usr/bin/env python3
"""Draw the people pictures for week 1 lesson 2.

Eight full figures on one 240 x 300 canvas and eight busts on 96 x 96, so a tile in the matching
exercise and an icon in the word list both show the same person at a size that reads. Adults stand
250 units tall, the two children 210: that difference reads as age, not as a different drawing.

    python3 scripts/lesson-build/make_people_media.py [--check]
"""
import argparse
import os

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(REPO, 'lessons', '_media', 'people')

INK = '#0f172a'
TEAL = '#0CA2B0'
PAPER = '#ffffff'
BOARD = '#123B44'
GROUND = '#dbe9ec'

W, H = 240, 300
CX = 112

HAIR = {'girl': 'pigtails', 'boy': 'spiky', 'woman': 'long', 'man': 'short',
        'student-m': 'short', 'student-f': 'pigtails', 'teacher-f': 'long', 'teacher-m': 'short'}

POSES = {
    'down': ([(86, 98), (78, 130), (80, 160)], [(138, 98), (146, 130), (144, 160)]),
    'hip': ([(86, 98), (78, 132), (80, 162)], [(138, 98), (152, 126), (128, 140)]),
    'crossed': ([(82, 112), (112, 120), (140, 128)], [(142, 112), (112, 128), (84, 120)]),
    'book': ([(86, 98), (80, 128), (92, 148)], [(138, 98), (144, 128), (132, 148)]),
    'point': ([(86, 98), (78, 132), (80, 162)], [(138, 96), (158, 102), (174, 112)]),
    'up': ([(84, 120), (66, 100), (58, 82)], [(140, 120), (158, 100), (166, 82)]),
}

POSE = {'girl': 'up', 'boy': 'up', 'woman': 'hip', 'man': 'crossed', 'student-m': 'book',
        'student-f': 'book', 'teacher-f': 'point', 'teacher-m': 'point'}


def svg(body, w=W, h=H):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img">'
            f'<rect width="{w}" height="{h}" fill="{PAPER}"/>{body}</svg>\n')


def path(d, fill='none', w=3.0):
    return (f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" '
            f'stroke-linejoin="round" stroke-linecap="round"/>')


def shadow(rx=50):
    return f'<ellipse cx="{CX}" cy="280" rx="{rx}" ry="6.5" fill="{GROUND}"/>'


def torso(top, bottom, half=30):
    return path(f'M{CX - half},{top} Q{CX},{top - 12} {CX + half},{top} '
                f'L{CX + half - 5},{bottom} Q{CX},{bottom + 7} {CX - half + 5},{bottom} Z', TEAL, 3.2)


def legs(top, bottom, half=13, gap=3):
    out = []
    for sign in (-1, 1):
        x = CX + sign * gap
        out.append(f'<path d="M{x},{top} L{x + sign * half},{top} L{x + sign * half},{bottom} '
                   f'L{x},{bottom} Z" fill="{INK}"/>')
    return ''.join(out)


def shoes(y, half=13, gap=3):
    out = []
    for sign in (-1, 1):
        x0 = CX + sign * gap
        x1 = CX + sign * (gap + half)
        out.append(f'<path d="M{min(x0, x1) - 2},{y - 10} l{half + 8},0 q4,0 4,5 l0,7 l-{half + 12},0 z" '
                   f'fill="{INK}"/>')
        out.append(f'<path d="M{min(x0, x1)},{y + 2} l{half + 4},0" stroke="{PAPER}" stroke-width="2" '
                   f'stroke-linecap="round"/>')
    return ''.join(out)


def arm(points, w=12):
    d = 'M' + ' L'.join(f'{x},{y}' for x, y in points)
    out = (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w + 5}" stroke-linecap="round" '
           f'stroke-linejoin="round"/>'
           f'<path d="{d}" fill="none" stroke="{PAPER}" stroke-width="{w}" stroke-linecap="round" '
           f'stroke-linejoin="round"/>')
    hx, hy = points[-1]
    out += f'<circle cx="{hx}" cy="{hy}" r="{w / 2 + 1.5}" fill="{PAPER}" stroke="{INK}" stroke-width="2.8"/>'
    return out


def head(cy, r=21, cx=CX):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{PAPER}" stroke="{INK}" stroke-width="3"/>'
            f'<circle cx="{cx - 9}" cy="{cy - 1}" r="2.6" fill="{INK}"/>'
            f'<circle cx="{cx + 9}" cy="{cy - 1}" r="2.6" fill="{INK}"/>'
            f'<path d="M{cx - 9},{cy + 10} q9,7 18,0" fill="none" stroke="{INK}" stroke-width="2.8" '
            f'stroke-linecap="round"/>')


def hair(cy, r, style, cx=CX):
    """(behind the head, over the head)."""
    back = ''
    if style == 'long':
        back = (f'<path d="M{cx - r - 2},{cy - 4} q-8,30 -3,52 l14,0 q-8,-24 -3,-48 z" fill="{INK}"/>'
                f'<path d="M{cx + r + 2},{cy - 4} q8,30 3,52 l-14,0 q8,-24 3,-48 z" fill="{INK}"/>')
    front = [f'<path d="M{cx - r - 1},{cy - 1} A{r + 1},{r + 1} 0 0 1 {cx + r + 1},{cy - 1} '
             f'Q{cx},{cy - 13} {cx - r - 1},{cy - 1} Z" fill="{INK}"/>']
    if style == 'pigtails':
        front.append(f'<circle cx="{cx - r - 9}" cy="{cy + 3}" r="8.5" fill="{INK}"/>')
        front.append(f'<circle cx="{cx + r + 9}" cy="{cy + 3}" r="8.5" fill="{INK}"/>')
    if style == 'spiky':
        front.append(f'<path d="M{cx - 13},{cy - r} l4,-9 l5,8 l5,-10 l5,10 l5,-8 l5,9 z" fill="{INK}"/>')
    return back, ''.join(front)


def beard(cy, cx=CX):
    return (f'<path d="M{cx - 14},{cy + 5} q14,15 28,0 q-3,15 -14,15 q-11,0 -14,-15 z" fill="{INK}"/>')


def backpack(top):
    body = (f'<rect x="{CX - 27}" y="{top}" width="54" height="58" rx="12" fill="{TEAL}" '
            f'stroke="{INK}" stroke-width="3" opacity="0.55"/>')
    straps = (f'<path d="M{CX - 20},{top - 6} q-2,30 2,52" fill="none" stroke="{INK}" stroke-width="3.2" '
              f'stroke-linecap="round"/>'
              f'<path d="M{CX + 20},{top - 6} q2,30 -2,52" fill="none" stroke="{INK}" stroke-width="3.2" '
              f'stroke-linecap="round"/>')
    return body, straps


def open_book(cy):
    out = [path(f'M{CX - 30},{cy - 13} L{CX - 1},{cy - 18} L{CX - 1},{cy + 12} L{CX - 30},{cy + 17} Z',
                PAPER, 2.8),
           path(f'M{CX + 30},{cy - 13} L{CX + 1},{cy - 18} L{CX + 1},{cy + 12} L{CX + 30},{cy + 17} Z',
                PAPER, 2.8)]
    for i in range(3):
        y = cy - 8 + i * 6
        out.append(f'<path d="M{CX - 24},{y} L{CX - 7},{y - 3}" stroke="{TEAL}" stroke-width="2.2" '
                   f'stroke-linecap="round"/>')
        out.append(f'<path d="M{CX + 7},{y - 3} L{CX + 24},{y}" stroke="{TEAL}" stroke-width="2.2" '
                   f'stroke-linecap="round"/>')
    return ''.join(out)


def easel():
    return (f'<rect x="158" y="104" width="64" height="88" rx="4" fill="{BOARD}" stroke="{INK}" stroke-width="3"/>'
            f'<circle cx="177" cy="130" r="7" fill="none" stroke="{PAPER}" stroke-width="2.6"/>'
            f'<path d="M191,122 l11,15 l-22,0 z" fill="none" stroke="{PAPER}" stroke-width="2.6" '
            f'stroke-linejoin="round"/>'
            f'<rect x="171" y="154" width="15" height="15" fill="none" stroke="{PAPER}" stroke-width="2.6"/>'
            f'<path d="M162,192 l-8,58 M218,192 l8,58 M190,192 l0,58" stroke="{TEAL}" stroke-width="4" '
            f'stroke-linecap="round"/>'
            f'<path d="M156,218 l68,0" stroke="{TEAL}" stroke-width="4" stroke-linecap="round"/>')


def person(kind, small=False):
    if small:
        head_cy, r, top, bottom, shoe_y, half = 100, 20, 116, 176, 264, 26
    else:
        head_cy, r, top, bottom, shoe_y, half = 66, 21, 84, 148, 264, 30

    hair_back, hair_front = hair(head_cy, r, HAIR[kind])
    parts = [shadow(46 if small else 50), hair_back]
    if kind.startswith('student'):
        pack, straps = backpack(top + 8)
        parts.append(pack)
    parts.append(legs(bottom, shoe_y - 10))
    parts.append(shoes(shoe_y))
    parts.append(torso(top, bottom, half=half))
    for points in POSES[POSE[kind]]:
        parts.append(arm(points))
    if kind.startswith('student'):
        parts.append(straps)
        parts.append(open_book(bottom - 26))
        for dx in (-20, 20):
            parts.append(f'<circle cx="{CX + dx}" cy="{bottom - 26}" r="7" fill="{PAPER}" '
                         f'stroke="{INK}" stroke-width="2.6"/>')
    parts.append(head(head_cy, r))
    parts.append(hair_front)
    if kind in ('man', 'teacher-m'):
        parts.append(beard(head_cy))
    if kind.startswith('teacher'):
        parts.append(easel())
    return ''.join(parts)


def bust(kind):
    cy, r = 40, 21
    hair_back, hair_front = hair(cy, r, HAIR[kind], cx=48)
    parts = [f'<path d="M8,96 Q8,64 48,62 Q88,64 88,96 Z" fill="{TEAL}" stroke="{INK}" '
             f'stroke-width="3.4" stroke-linejoin="round"/>',
             f'<rect x="41" y="{cy + r - 8}" width="14" height="16" fill="{PAPER}" stroke="{INK}" '
             f'stroke-width="2.6"/>',
             hair_back,
             head(cy, r, cx=48),
             hair_front]
    if kind in ('man', 'teacher-m'):
        parts.append(beard(cy, cx=48))
    return svg(''.join(parts), 96, 96)


NAMES = ('girl', 'boy', 'woman', 'man', 'student-m', 'student-f', 'teacher-f', 'teacher-m')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    targets = {f'{name}.svg': (lambda k=name: svg(person(k, small=k in ('girl', 'boy'))))
               for name in NAMES}
    targets.update({f'bust-{name}.svg': (lambda k=name: bust(k)) for name in NAMES})
    missing = 0
    for name, build in targets.items():
        target = os.path.join(OUT, name)
        if args.check:
            if not os.path.exists(target):
                print('missing', name)
                missing += 1
            continue
        with open(target, 'w', encoding='utf-8') as handle:
            handle.write(build())
        print('wrote', os.path.relpath(target, REPO))
    if args.check:
        print(f'{missing} missing')
        raise SystemExit(1 if missing else 0)


if __name__ == '__main__':
    main()
