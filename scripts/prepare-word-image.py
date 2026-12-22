#!/usr/bin/env python3
"""Prepare a commissioned word drawing for the lesson decks and the dictionary.

The drawings arrive as flat RGB on white. White becomes transparent, the ink is
cropped to its bounding box, the longest side is capped, and the result is
quantised to a small palette so one picture stays under ~60 KB.

    python3 scripts/prepare-word-image.py in.png out.png
"""
import argparse
import sys

from PIL import Image, ImageChops, ImageDraw


def flood_transparent(im, tolerance=18):
    """Replace the white region that touches the border, leaving white inside the ink alone."""
    rgb = im.convert('RGB')
    w, h = rgb.size
    mask = Image.new('L', (w, h), 0)
    draw = ImageDraw.Draw(mask)
    stack = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    px = rgb.load()
    seen = bytearray(w * h)
    limit = 255 - tolerance
    while stack:
        x, y = stack.pop()
        if x < 0 or y < 0 or x >= w or y >= h:
            continue
        i = y * w + x
        if seen[i]:
            continue
        r, g, b = px[x, y]
        if r < limit or g < limit or b < limit:
            continue
        seen[i] = 1
        draw.point((x, y), fill=255)
        stack.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    out = rgb.convert('RGBA')
    out.putalpha(ImageChops.invert(mask))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('dst')
    ap.add_argument('--max-side', type=int, default=880)
    ap.add_argument('--colors', type=int, default=128)
    # A full figure works on a 260 px match card and is a sliver in a 56 x 42 word-list row, so a
    # drawing that also needs a row icon is cropped a second time around its gesture: --square keeps
    # a square of --side pixels centred on --focus (fractions of the image, default the middle).
    ap.add_argument('--square', action='store_true',
                    help='crop a square around the gesture, for the small word-list icon')
    ap.add_argument('--side', type=int, default=420)
    ap.add_argument('--focus', default='0.5,0.5', help='x,y centre of the square, 0..1')
    args = ap.parse_args(argv)

    im = flood_transparent(Image.open(args.src))
    bbox = im.getbbox()
    if not bbox:
        sys.exit('nothing left after removing the background')
    im = im.crop(bbox)

    if args.square:
        fx, fy = (float(part) for part in args.focus.split(','))
        side = min(args.side, max(im.size))
        cx, cy = im.width * fx, im.height * fy
        left = round(min(max(cx - side / 2, 0), max(im.width - side, 0)))
        top = round(min(max(cy - side / 2, 0), max(im.height - side, 0)))
        im = im.crop((left, top, left + side, top + side))

    longest = max(im.size)
    if longest > args.max_side:
        scale = args.max_side / longest
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)

    # FASTOCTREE keeps the alpha channel, so the PNG stays a small palette file with soft edges.
    palette = im.quantize(colors=args.colors, method=Image.FASTOCTREE)
    palette.save(args.dst, optimize=True)
    print(f'{args.dst}: {palette.width}x{palette.height}, {args.colors} colours')


if __name__ == '__main__':
    main()
