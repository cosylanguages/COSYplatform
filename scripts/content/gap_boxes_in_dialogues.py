#!/usr/bin/env python3
"""Turn the underscores in a dialogue into a box the learner types into.

A dialogue line like ``J'ai ______ frères et ______ sœurs.`` asked the learner to fill a blank that
was only text. The decks now write ``<cosy-gap/>`` there, which every renderer draws as an input, and
the writing box that repeated the same sentence under the dialogue is gone: the box is the sentence.

The builder already emits this shape (``week_decks/common.py``'s ``quote()``), so this script exists
for the decks that were generated before it. It is idempotent and only touches a slide that carries a
dialogue with a blank.

    python3 scripts/content/gap_boxes_in_dialogues.py          # report
    python3 scripts/content/gap_boxes_in_dialogues.py --write   # apply
"""
import argparse
import glob
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BLANK = re.compile(r'_{4,}')
SLIDE = re.compile(r'<cosy-slide\b[^>]*>.*?</cosy-slide>', re.S)
QUOTE = re.compile(r'<cosy-blockquote>(.*?)</cosy-blockquote>', re.S)
# The duplicate writing box: unkeyed, and its placeholder repeats the sentence's blanks.
DUPLICATE_BOX = re.compile(r'\n[ \t]*<cosy-input\b(?![^>]*\banswer=)[^>]*>[ \t]*</cosy-input>')


def fix_slide(slide):
    quote = QUOTE.search(slide)
    if not quote or not BLANK.search(quote.group(1)):
        return slide
    fixed = slide.replace(quote.group(0), BLANK.sub('<cosy-gap/>', quote.group(0)))
    return DUPLICATE_BOX.sub('', fixed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='apply the change')
    parser.add_argument('--root', default=REPO, help='repository root')
    args = parser.parse_args()

    changed = []
    for path in sorted(glob.glob(os.path.join(args.root, 'lessons', '*', '*.xml'))):
        with open(path, encoding='utf-8') as handle:
            xml = handle.read()
        fixed = SLIDE.sub(lambda m: fix_slide(m.group(0)), xml)
        if fixed == xml:
            continue
        changed.append(os.path.relpath(path, args.root))
        if args.write:
            with open(path, 'w', encoding='utf-8') as handle:
                handle.write(fixed)

    print(f'{len(changed)} deck(s) with a blank in a dialogue' + ('' if args.write else ' (dry run)'))
    for name in changed:
        print(' ', name)
    return 0


if __name__ == '__main__':
    sys.exit(main())
