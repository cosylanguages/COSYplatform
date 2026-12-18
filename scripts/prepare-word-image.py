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
    args = ap.parse_args(argv)

    im = flood_transparent(Image.open(args.src))
    bbox = im.getbbox()
    if not bbox:
        sys.exit('nothing left after removing the background')
    im = im.crop(bbox)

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
