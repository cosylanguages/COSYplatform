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

LANGS = ('fr', 'it', 'ru', 'el')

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


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--write', action='store_true', help='write the JPEGs')
    parser.add_argument('--check', action='store_true', help='report the files that are missing')
    parser.add_argument('--lang', choices=LANGS, action='append', help='one language only')
    parser.add_argument('--kind', choices=sorted(WORDS), action='append', help='one kind only')
    args = parser.parse_args(argv)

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


if __name__ == '__main__':
    main()
