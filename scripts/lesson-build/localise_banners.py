#!/usr/bin/env python3
"""Letter the task banners in the lesson's own language.

The nine `lessons/_media/banners/task-*.jpg` pictures carry the English word painted into the teal
panel, with a soft shadow of the same word under it. There is no text layer, so the word is removed
with an inpainting pass (OpenCV TELEA) and redrawn in Noto Sans Bold, which covers Latin, Cyrillic
and Greek in one file.

    python3 scripts/lesson-build/localise_banners.py --check
    python3 scripts/lesson-build/localise_banners.py --write

`--check` reports the files the five languages still need; `--write` makes them. Neither runs in the
build: the JPEGs are committed, so a lesson page never waits for this.

The font is fetched to /tmp and never committed:

    curl -sL -o /tmp/NotoSans.ttf \
      "https://github.com/google/fonts/raw/main/ofl/notosans/NotoSans%5Bwdth,wght%5D.ttf"
"""
import argparse
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

try:
    import cv2
except ImportError:                                        # --check must work without it
    cv2 = None

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MEDIA = 'lessons/_media/banners/'
FONT = os.environ.get('BANNER_FONT') or '/tmp/NotoSans.ttf'
# The covers are lettered in Noto Sans, the same file the task banners use: the artwork's own font
# is Nunito, and Nunito has no Greek - it rendered «Γεια σου» as a row of boxes.
COVER_FONT = os.environ.get('COVER_FONT') or '/tmp/NotoSans.ttf'

LANGS = ('fr', 'it', 'ru', 'el')

# Lesson covers carry a headline the artwork fixes in place: two lines, the first much larger than
# the second, both left-aligned on the panel. `en` is the artwork as supplied; the other four are
# re-lettered over it.
COVERS = {
    'a1-w1-l2-how-are-you': {
        'en': ['Hello,', 'How are you?'],
        'fr': ['Bonjour,', 'Comment vas-tu ?'],
        'it': ['Ciao,', 'Come stai?'],
        'ru': ['Здравствуйте,', 'Как дела?'],
        'el': ['Γεια σου,', 'Τι κάνεις;'],
    },
    # Three lines: the number line is the largest, the other two share the smaller size.
    'a1-w1-l4-big-family': {
        'en': ['Hello,', "It's my", 'big family'],
        'fr': ['Bonjour,', 'ma grande', 'famille'],
        'it': ['Ciao,', 'la mia', 'grande famiglia'],
        'ru': ['Здравствуйте,', 'это моя', 'большая семья'],
        'el': ['Γεια σου,', 'η μεγάλη μου', 'οικογένεια'],
    },
    'a1-w1-l6-i-love-these-things': {
        'en': ['Hello,', 'I love', 'these things'],
        'fr': ['Bonjour,', "J'aime", 'ces choses'],
        'it': ['Ciao,', 'Amo', 'queste cose'],
        'ru': ['Здравствуйте,', 'Я люблю', 'эти вещи'],
        'el': ['Γεια σου,', 'Μου αρέσουν', 'αυτά'],
    },
    'a1-w1-l7-where-are-you-from': {
        'en': ['Hello,', 'I’m from France', 'and I speak French'],
        'fr': ['Bonjour,', 'je viens de France', 'et je parle français'],
        'it': ['Ciao,', 'sono della Francia', 'e parlo francese'],
        'ru': ['Здравствуйте,', 'я из Франции', 'говорю по-французски'],
        'el': ['Γεια σου,', 'είμαι από τη Γαλλία', 'και μιλάω γαλλικά'],
    },
    # Four lines, like the jobs cover: the sentence runs over three of them.
    'a1-w2-l2-i-work-at-a-university': {
        'en': ['Hello,', 'I teach at a', 'university and', 'online too'],
        'fr': ['Bonjour,', 'j’enseigne à', 'l’université et', 'en ligne aussi'],
        'it': ['Ciao,', 'insegno', 'all’università', 'e anche online'],
        'ru': ['Здравствуйте,', 'я преподаю', 'в университете', 'и онлайн'],
        'el': ['Γεια σου,', 'διδάσκω στο', 'πανεπιστήμιο', 'και online'],
    },
    'a1-w2-l1-i-love-my-job': {
        'en': ['Hello,', 'I’m a teacher', 'and I love my job!', 'And you?'],
        'fr': ['Bonjour,', 'je suis professeur', 'et j’adore mon métier !', 'Et toi ?'],
        'it': ['Ciao,', 'sono insegnante', 'e adoro il mio lavoro!', 'E tu?'],
        'ru': ['Здравствуйте,', 'я учитель', 'и люблю свою работу!', 'А вы?'],
        'el': ['Γεια σου,', 'είμαι δάσκαλος', 'και αγαπώ τη δουλειά μου!', 'Κι εσύ;'],
    },
}

# One entry per painted line: `task-pronunciation.jpg` carries two, so its translation does too.
# A word that will not fit 600 px at the panel's cap height is shrunk to fit, not wrapped.
WORDS = {
    'warm-up': {'en': ['Warm-up'], 'fr': ['Mise en route'], 'it': ['Avvio'], 'ru': ['Разминка'], 'el': ['Ζέσταμα']},
    'practice': {'en': ['Practice'], 'fr': ['Pratique'], 'it': ['Pratica'], 'ru': ['Практика'], 'el': ['Εξάσκηση']},
    'pronunciation': {'en': ['Pronunciation', '& Phonetics'],
                      'fr': ['Prononciation', 'et phonétique'],
                      'it': ['Pronuncia', 'e fonetica'],
                      'ru': ['Произношение', 'и фонетика'],
                      'el': ['Προφορά', 'και φωνητική']},
    'speaking': {'en': ['Speaking'], 'fr': ['Expression orale'], 'it': ['Produzione orale'],
                 'ru': ['Говорение'], 'el': ['Προφορικός λόγος']},
    'writing': {'en': ['Writing'], 'fr': ['Expression écrite'], 'it': ['Produzione scritta'],
                'ru': ['Письмо'], 'el': ['Γραπτός λόγος']},
    'reading': {'en': ['Reading'], 'fr': ['Lecture'], 'it': ['Lettura'], 'ru': ['Чтение'], 'el': ['Ανάγνωση']},
    'listening': {'en': ['Listening'], 'fr': ['Écoute'], 'it': ['Ascolto'], 'ru': ['Аудирование'], 'el': ['Ακρόαση']},
    'outro': {'en': ['Outro'], 'fr': ['Bilan'], 'it': ['Fine'], 'ru': ['Итоги'], 'el': ['Τέλος']},
    'homework': {'en': ['Homework'], 'fr': ['Devoirs'], 'it': ['Compiti'], 'ru': ['Домашняя работа'], 'el': ['Εργασία']},
}


def letters(a):
    """The white word: components that are letter-sized, plus the dot of an i above them."""
    mx, mn = a.max(2), a.min(2)
    white = (mx > 170) & ((mx - mn) < 70)
    white[:240] = False
    white[600:] = False
    white[:, :50] = False
    white[:, 700:] = False
    white = ndimage.binary_opening(white, np.ones((2, 2)))
    labels, count = ndimage.label(white)
    keep, boxes = [], {}
    for i in range(1, count + 1):
        ys, xs = np.nonzero(labels == i)
        boxes[i] = (xs.min(), xs.max(), ys.min(), ys.max())
        height = ys.max() - ys.min() + 1
        width = xs.max() - xs.min() + 1
        if 40 <= len(ys) <= 8000 and height >= 30 and width <= 130 and 260 <= ys.mean() <= 545:
            keep.append(i)
    if not keep:
        return np.zeros(white.shape, bool)
    ys, xs = np.nonzero(np.isin(labels, keep))
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    for i in range(1, count + 1):
        if i in keep or len(np.nonzero(labels == i)[0]) < 8:
            continue
        bx0, bx1, by0, by1 = boxes[i]
        if x0 - 12 <= bx0 and bx1 <= x1 + 12 and y0 - 40 <= by0 and by1 <= y1 + 12:
            keep.append(i)                                  # the dot of an i
    return np.isin(labels, keep)


def erase(a):
    """Remove the word and its shadow, and return the clean panel with the box the word had."""
    core = letters(a)
    if not core.any():
        raise ValueError('no painted word found')
    mask = ndimage.binary_dilation(core, np.ones((25, 15)))
    mask = np.roll(np.roll(mask, 8, axis=0), 4, axis=1)      # the shadow sits below and right
    mask = ndimage.binary_dilation(mask, np.ones((9, 9)))
    bgr = cv2.cvtColor(a.astype('uint8'), cv2.COLOR_RGB2BGR)
    clean = cv2.inpaint(bgr, (mask.astype('uint8') * 255), 7, cv2.INPAINT_TELEA)
    ys, xs = np.nonzero(core)
    return cv2.cvtColor(clean, cv2.COLOR_BGR2RGB).astype(float), (xs.min(), xs.max(), ys.min(), ys.max())


def draw(a, box, lines, cap):
    image = Image.fromarray(a.astype('uint8'))
    paint = ImageDraw.Draw(image)
    x0, x1, y0, y1 = box
    size = cap
    while size > 12:
        font = ImageFont.truetype(FONT, size)
        try:
            font.set_variation_by_axes([700, 100])           # weight, width
        except Exception:
            pass
        if max(paint.textbbox((0, 0), t, font=font)[2] for t in lines) <= 600:
            break
        size = int(size * 0.94)
    line_height = int(cap * 1.3)
    block = line_height * (len(lines) - 1) + cap
    top = (y0 + y1) / 2 - block / 2
    for i, text in enumerate(lines):
        left, _, right, bottom = paint.textbbox((0, 0), text, font=font)
        paint.text(((x0 + x1) / 2 - (right - left) / 2 - left, top + i * line_height + cap - bottom),
                   text, font=font, fill=(255, 255, 255))
    return np.asarray(image)


def build(kind, lang):
    source = os.path.join(REPO, MEDIA, f'task-{kind}.jpg')
    a = np.asarray(Image.open(source).convert('RGB')).astype(float)
    clean, box = erase(a)
    lines = WORDS[kind][lang]
    original = len(WORDS[kind]['en'])
    height = box[3] - box[2]
    cap = int(height / (original * 1.3)) if original > 1 else int(height * 0.98)
    return draw(clean, box, lines, cap)


# ── lesson covers ────────────────────────────────────────────────────────────────────────────────
# A cover is not a task banner: its two lines have different sizes, both left-aligned, so each line
# keeps its own cap height and baseline instead of sharing one.

PANEL_EDGE = 640        # the teal panel ends here; the illustration sits to its right


def _teal(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (g > r + 25) & (b > r + 20) & (g > 110)


def _ring(x0, x1, y0, y1, shape, pad=8):
    """The pixels just outside a box: what a letter sits on, which a shirt does not."""
    mask = np.zeros(shape[:2], bool)
    mask[max(0, y0 - pad):y1 + pad + 1, max(0, x0 - pad):x1 + pad + 1] = True
    mask[y0:y1 + 1, x0:x1 + 1] = False
    return mask


def cover_lines(a):
    """The painted lines on the panel: white letters on teal, grouped by row, with their metrics.

    Returns the rows and the label image, so the caller can erase exactly what was measured. A
    white shirt in the illustration is excluded by what surrounds it: a letter sits on teal.
    """
    mx, mn = a.max(2), a.min(2)
    white = (mx > 195) & ((mx - mn) < 50)
    white[:, PANEL_EDGE:] = False
    white = ndimage.binary_opening(white, np.ones((2, 2)))
    labels, count = ndimage.label(white)
    teal = _teal(a)
    parts = []
    for i in range(1, count + 1):
        ys, xs = np.nonzero(labels == i)
        if len(ys) < 40:
            continue
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        height = y1 - y0 + 1
        if not 18 <= height <= 170:
            continue
        if x0 < 20 or x1 > PANEL_EDGE - 20:
            continue                                  # the white margin, not a letter
        if teal[_ring(x0, x1, y0, y1, a.shape)].mean() < 0.55:
            continue
        parts.append((i, x0, x1, y0, y1, height))
    if not parts:
        raise ValueError('no painted line found')
    parts.sort(key=lambda p: p[3])
    rows = []
    for part in parts:
        for row in rows:
            if part[3] <= max(p[4] for p in row) and part[4] >= min(p[3] for p in row):
                row.append(part)                      # the same line of text
                break
        else:
            rows.append([part])
    lines = []
    for row in sorted(rows, key=lambda r: min(p[3] for p in r)):
        cap = max(p[5] for p in row)
        lines.append({
            'labels': [p[0] for p in row],
            'left': min(p[1] for p in row),
            'right': max(p[2] for p in row),
            'cap': cap,
            'baseline': max(p[4] for p in row if p[5] == cap),
        })
    return lines, labels


def _cover_font(size):
    font = ImageFont.truetype(COVER_FONT, size)
    for axes in ([850], [100, 700]):                      # one weight axis, or width + weight
        try:
            font.set_variation_by_axes(axes)
            break
        except Exception:
            continue
    return font


def _cap_height(size):
    box = _cover_font(size).getbbox('H')
    return box[3] - box[1]


def _fit(text, cap, room):
    """The font whose cap height is `cap`, shrunk only when the line would leave the panel."""
    size = 12
    while size < 400 and _cap_height(size) < cap:
        size += 1
    while size > 12 and _cover_font(size).getlength(text) > room:
        size -= 1
    return _cover_font(size)


# How much wider than the English line a translation may run, and how far past its right edge it may
# reach. The artwork's own line is the design: «Hello,» stops at x=455 while the first waving hand
# starts around x=590, so the room a line gets is its English line plus a little — not the panel edge.
# At 1.25 «большая семья» reached x=653, twenty pixels into the girl's arm; at 1.6 with only the
# panel as a stop, «Γεια σου,» ran into the raised hand on the countries cover. A colour scan cannot
# find that edge: the hand is thin enough that its columns still read as teal, and the panel's own
# brush texture reads as artwork lower down.
COVER_SLACK = 1.6
COVER_GROWTH = 48


def cover(name, lang):
    """Re-letter one cover for one language, keeping each line's own size, baseline and left edge."""
    source = os.path.join(REPO, MEDIA, f'en-{name}.jpg')
    a = np.asarray(Image.open(source).convert('RGB')).astype(float)
    lines, labels = cover_lines(a)
    texts = COVERS[name][lang]
    if len(texts) != len(lines):
        raise SystemExit(f'{name}/{lang}: {len(texts)} lines for {len(lines)} painted')

    mask = np.isin(labels, [i for line in lines for i in line['labels']])
    mask = ndimage.binary_dilation(mask, np.ones((19, 13)))
    mask = np.roll(np.roll(mask, 6, axis=0), 3, axis=1)    # the shadow sits below and right
    mask = ndimage.binary_dilation(mask, np.ones((7, 7)))
    bgr = cv2.cvtColor(a.astype('uint8'), cv2.COLOR_RGB2BGR)
    clean = cv2.inpaint(bgr, (mask.astype('uint8') * 255), 9, cv2.INPAINT_TELEA)
    image = Image.fromarray(cv2.cvtColor(clean, cv2.COLOR_BGR2RGB))
    paint = ImageDraw.Draw(image)
    for line, text in zip(lines, texts):
        room = min((line['right'] - line['left']) * COVER_SLACK,
                   line['right'] + COVER_GROWTH - line['left'])
        font = _fit(text, line['cap'], room)
        paint.text((line['left'], line['baseline']), text, font=font, fill=(255, 255, 255), anchor='ls')
    return np.asarray(image)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--write', action='store_true', help='write the JPEGs')
    parser.add_argument('--check', action='store_true', help='report the files that are missing')
    parser.add_argument('--lang', choices=LANGS, action='append', help='one language only')
    parser.add_argument('--kind', choices=sorted(WORDS), action='append', help='one kind only')
    parser.add_argument('--cover', choices=sorted(COVERS), action='append',
                        help='re-letter a lesson cover instead of a task banner')
    args = parser.parse_args(argv)

    if args.cover:
        return covers(args)

    langs = args.lang or list(LANGS)
    kinds = args.kind or sorted(WORDS)
    missing = []
    for lang in langs:
        for kind in kinds:
            target = os.path.join(REPO, MEDIA, f'{lang}-{kind}.jpg')
            if args.write:
                if cv2 is None:
                    sys.exit('opencv is needed to inpaint: pip install opencv-python-headless')
                if not os.path.exists(FONT):
                    sys.exit(f'font not found: {FONT} (see the docstring for the download)')
                out = build(kind, lang)
                Image.fromarray(out.astype('uint8')).save(target, quality=90, optimize=True)
                print(f'{kind}: {" / ".join(WORDS[kind][lang])} -> {os.path.basename(target)}')
            elif not os.path.exists(target):
                missing.append(f'{lang}-{kind}.jpg')

    if not args.write:
        print(f'localised banners missing: {len(missing)} of {len(langs) * len(kinds)}')
        for name in missing:
            print('  ' + name)


def covers(args):
    """The same recipe for a lesson cover: `en` is the artwork, the other four are re-lettered."""
    langs = args.lang or list(LANGS)
    missing = []
    for name in args.cover:
        for lang in langs:
            target = os.path.join(REPO, MEDIA, f'{lang}-{name}.jpg')
            if args.write:
                if cv2 is None:
                    sys.exit('opencv is needed to inpaint: pip install opencv-python-headless')
                for font in (COVER_FONT,):
                    if not os.path.exists(font):
                        sys.exit(f'font not found: {font} (see the docstring for the download)')
                out = cover(name, lang)
                Image.fromarray(out.astype('uint8')).save(target, quality=88, optimize=True)
                print(f'{name}/{lang}: {" / ".join(COVERS[name][lang])} -> {os.path.basename(target)}')
            elif not os.path.exists(target):
                missing.append(f'{lang}-{name}.jpg')
    if not args.write:
        print(f'localised covers missing: {len(missing)} of {len(langs) * len(args.cover)}')
        for name in missing:
            print('  ' + name)


if __name__ == '__main__':
    main()
