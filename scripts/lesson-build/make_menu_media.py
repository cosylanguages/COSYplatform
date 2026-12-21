#!/usr/bin/env python3
"""Draw the café menu cards of Week 1 · Lesson 2.

Lesson 1 taught «un café», «un thé», «une carte», «des espèces»; lesson 2 opens with the same café
and asks the learner to find those words on a real menu. A menu is a text object, so it is drawn
rather than commissioned: one card per language, in the same paper-and-teal palette as the decks.

    python3 scripts/lesson-build/make_menu_media.py --write
    python3 scripts/lesson-build/make_menu_media.py --check

The font is fetched to /tmp and never committed (it covers Latin, Cyrillic and Greek in one file):

    curl -sL -o /tmp/NotoSans.ttf \
      "https://github.com/google/fonts/raw/main/ofl/notosans/NotoSans%5Bwdth,wght%5D.ttf"
"""
import argparse
import os
import sys

from PIL import Image, ImageDraw, ImageFont

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = 'lessons/_media/menus'
FONT = os.environ.get('MENU_FONT') or '/tmp/NotoSans.ttf'

S = 2                       # drawn at twice the size it is shown, so the text stays crisp
W, H = 720 * S, 940 * S
PAPER = (251, 247, 238)
INK = (43, 48, 47)
MUTED = (120, 118, 112)
TEAL = (18, 137, 127)
TEAL_DARK = (12, 108, 100)
LINE = (206, 198, 184)

MENUS = {
    'en': {
        'name': 'THE CORNER CAFÉ',
        'tagline': 'Coffee · Tea · Cakes',
        'note': 'Open 7 – 19',
        'items': [('Coffee', '3.00'), ('Tea', '2.50'), ('Water', '1.50'),
                  ('Croissant', '2.80'), ('Toast', '2.20')],
        'pay': 'Cash or card',
        'currency': '£',
    },
    'fr': {
        'name': 'CAFÉ DE LA PLACE',
        'tagline': 'Boissons · Pâtisseries',
        'note': 'Ouvert 7 h – 19 h',
        'items': [('Café', '2,50'), ('Thé', '3,00'), ('Eau', '1,50'),
                  ('Croissant', '2,00'), ('Tartine', '3,50')],
        'pay': 'Espèces ou carte',
        'currency': '€',
    },
    'it': {
        'name': 'BAR CENTRALE',
        'tagline': 'Caffè · Dolci',
        'note': 'Aperto 7 – 19',
        'items': [('Caffè', '1,20'), ('Tè', '2,50'), ('Acqua', '1,00'),
                  ('Cornetto', '1,50'), ('Panino', '3,50')],
        'pay': 'Contanti o carta',
        'currency': '€',
    },
    'ru': {
        'name': 'КАФЕ «УТРО»',
        'tagline': 'Напитки · Выпечка',
        'note': 'Открыто 7 – 19',
        'items': [('Кофе', '250'), ('Чай', '200'), ('Вода', '150'),
                  ('Круассан', '180'), ('Бутерброд', '220')],
        'pay': 'Наличные или карта',
        'currency': '₽',
    },
    'el': {
        'name': 'ΚΑΦΕΝΕΙΟ «Η ΓΩΝΙΑ»',
        'tagline': 'Ροφήματα · Γλυκά',
        'note': 'Ανοιχτά 7 – 19',
        'items': [('Καφές', '3,50'), ('Τσάι', '3,00'), ('Νερό', '1,00'),
                  ('Κουλούρι', '1,50'), ('Τοστ', '2,50')],
        'pay': 'Μετρητά ή κάρτα',
        'currency': '€',
    },
}


def font(size, weight=500):
    face = ImageFont.truetype(FONT, size * S)
    for axes in ([weight], [100, weight]):
        try:
            face.set_variation_by_axes(axes)
            break
        except Exception:
            continue
    return face


def draw_menu(lang):
    spec = MENUS[lang]
    image = Image.new('RGB', (W, H), PAPER)
    paint = ImageDraw.Draw(image)

    paint.rounded_rectangle([18 * S, 18 * S, W - 18 * S, H - 18 * S], radius=18 * S, outline=LINE, width=2 * S)
    paint.rectangle([18 * S, 18 * S, W - 18 * S, 190 * S], fill=TEAL)
    paint.rectangle([18 * S, 186 * S, W - 18 * S, 190 * S], fill=TEAL_DARK)

    name = font(44, 800)
    width = paint.textlength(spec['name'], font=name)
    paint.text(((W - width) / 2, 62 * S), spec['name'], font=name, fill=(255, 255, 255))
    tagline = font(24, 500)
    width = paint.textlength(spec['tagline'], font=tagline)
    paint.text(((W - width) / 2, 124 * S), spec['tagline'], font=tagline, fill=(214, 243, 240))

    y = 268 * S
    label = font(34, 600)
    price = font(34, 700)
    for name_text, amount in spec['items']:
        paint.text((70 * S, y), name_text, font=label, fill=INK)
        amount = f"{spec['currency']}{amount}" if spec['currency'] != '₽' else f"{amount} ₽"
        width = paint.textlength(amount, font=price)
        paint.text((W - 70 * S - width, y), amount, font=price, fill=TEAL_DARK)
        start = 70 * S + paint.textlength(name_text, font=label) + 18 * S
        end = W - 70 * S - width - 22 * S
        x = start
        while x < end:                                   # the dotted leader a menu uses
            paint.ellipse([x, y + 30 * S, x + 3 * S, y + 33 * S], fill=LINE)
            x += 11 * S
        y += 84 * S

    y = 268 * S + 84 * S * len(spec['items']) + 24 * S
    paint.line([70 * S, y, W - 70 * S, y], fill=LINE, width=2 * S)

    pay = font(26, 700)
    paint.text((70 * S, y + 30 * S), spec['pay'], font=pay, fill=TEAL_DARK)
    small = font(22, 500)
    width = paint.textlength(spec['note'], font=small)
    paint.text((W - 70 * S - width, y + 34 * S), spec['note'], font=small, fill=MUTED)

    # Payment is shown, not spelled: a card and two coins, because an English CARD / CASH badge on a
    # French or Russian menu is the monolingual rule broken in a picture.
    top = y + 92 * S
    paint.rounded_rectangle([70 * S, top, 152 * S, top + 48 * S], radius=7 * S, fill=(232, 244, 242))
    paint.rounded_rectangle([70 * S, top + 10 * S, 152 * S, top + 20 * S], radius=3 * S, fill=TEAL_DARK)
    paint.rounded_rectangle([80 * S, top + 30 * S, 116 * S, top + 36 * S], radius=2 * S, fill=TEAL)
    paint.ellipse([170 * S, top + 6 * S, 220 * S, top + 56 * S], outline=MUTED, width=3 * S)
    paint.ellipse([198 * S, top + 12 * S, 248 * S, top + 62 * S], outline=MUTED, width=3 * S)

    return image


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--lang', action='append', choices=sorted(MENUS))
    args = parser.parse_args(argv)
    langs = args.lang or sorted(MENUS)
    target_dir = os.path.join(REPO, OUT)
    missing = []
    for lang in langs:
        path = os.path.join(target_dir, f'{lang}-menu.png')
        if args.write:
            if not os.path.exists(FONT):
                sys.exit(f'font not found: {FONT} (see the docstring for the download)')
            os.makedirs(target_dir, exist_ok=True)
            draw_menu(lang).save(path, optimize=True)
            print(f'{lang}: {MENUS[lang]["name"]} -> {OUT}/{lang}-menu.png ({os.path.getsize(path)//1024} KB)')
        elif not os.path.exists(path):
            missing.append(f'{lang}-menu.png')
    if not args.write:
        print(f'menus missing: {len(missing)} of {len(langs)}')
        for name in missing:
            print('  ' + name)


if __name__ == '__main__':
    main()
