#!/usr/bin/env python3
"""Give the four classroom verbs the same artwork in COSYdictionary that the lesson decks show.

The dictionary already holds écouter, lire, écrire and parler (and their English, Italian, Russian
and Greek counterparts) at A1, and none of them carries a picture. The lesson's homework page does,
so a learner meets one object twice and it looks like two. This copies the four drawings into
`images/words/` and stamps `"image"` on each entry, which is the field `shared/dictionary-ui.js`
renders in the entry card's plate.

    python3 scripts/content/attach-cosydictionary-word-images.py --cosydictionary ../COSYdictionary
    python3 scripts/content/attach-cosydictionary-word-images.py --cosydictionary ../COSYdictionary --write

Dry run by default. The copies are byte-identical to `lessons/_media/skills/` on purpose: the two
repositories must not drift, and the file name is the word's, not the lesson's.
"""
import argparse
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MEDIA = os.path.join(ROOT, 'lessons', '_media', 'skills')

# concept -> drawing in this repository
PICTURES = {
    'listen': 'listen.png',
    'read': 'read.png',
    'write': 'write.png',
    'speak': 'speak.png',
}

# language -> concept -> the dictionary headword the course teaches
WORDS = {
    'en': {'listen': 'listen', 'read': 'read', 'write': 'write', 'speak': 'speak'},
    'fr': {'listen': 'écouter', 'read': 'lire', 'write': 'écrire', 'speak': 'parler'},
    'it': {'listen': 'ascoltare', 'read': 'leggere', 'write': 'scrivere', 'speak': 'parlare'},
    'ru': {'listen': 'слушать', 'read': 'читать', 'write': 'писать', 'speak': 'говорить'},
    'el': {'listen': 'ακούω', 'read': 'διαβάζω', 'write': 'γράφω', 'speak': 'μιλάω'},
}


def entries_in(path):
    data = json.load(open(path, encoding='utf-8'))
    return data if isinstance(data, list) else data.get('entries', [])


def dump(data):
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument('--cosydictionary', required=True, help='path to the COSYdictionary checkout')
    parser.add_argument('--write', action='store_true', help='copy the pictures and stamp the entries')
    args = parser.parse_args(argv)

    vocabulary = os.path.join(args.cosydictionary, 'vocabulary')
    image_dir = os.path.join(args.cosydictionary, 'images', 'words')
    if not os.path.isdir(vocabulary):
        sys.exit(f'{args.cosydictionary}: no vocabulary/ directory')

    wanted = {(lang, word): concept
              for lang, concepts in WORDS.items() for concept, word in concepts.items()}
    stamped = {}
    changed_files = 0

    for lang in sorted(WORDS):
        for name in sorted(os.listdir(os.path.join(vocabulary, lang))):
            level_dir = os.path.join(vocabulary, lang, name)
            if not os.path.isdir(level_dir):
                continue
            for filename in sorted(os.listdir(level_dir)):
                if not filename.endswith('.json'):
                    continue
                path = os.path.join(level_dir, filename)
                raw = open(path, encoding='utf-8').read()
                data = json.loads(raw)
                if dump(data) != raw:
                    sys.exit(f'{path}: not the canonical 2-space JSON, refusing to rewrite it')
                items = data if isinstance(data, list) else data.get('entries', [])
                touched = False
                for entry in items:
                    if not isinstance(entry, dict) or entry.get('form') != 'verb':
                        continue
                    concept = wanted.get((entry.get('language'), entry.get('word')))
                    if not concept:
                        continue
                    image = f'images/words/{PICTURES[concept]}'
                    stamped[(entry['language'], entry['word'])] = image
                    if entry.get('image') == image:
                        continue
                    entry['image'] = image
                    touched = True
                if touched:
                    changed_files += 1
                    print(f'{os.path.relpath(path, args.cosydictionary)}: stamped')
                    if args.write:
                        open(path, 'w', encoding='utf-8').write(dump(data))

    missing = sorted(set(wanted) - set(stamped))
    for lang, word in missing:
        print(f'not in the dictionary: {lang}:{word}', file=sys.stderr)

    for concept, filename in sorted(PICTURES.items()):
        source = os.path.join(MEDIA, filename)
        target = os.path.join(image_dir, filename)
        same = os.path.exists(target) and open(target, 'rb').read() == open(source, 'rb').read()
        state = 'identical' if same else ('missing' if not os.path.exists(target) else 'differs')
        print(f'images/words/{filename}: {state}')
        if args.write and not same:
            os.makedirs(image_dir, exist_ok=True)
            shutil.copyfile(source, target)

    print(f'{len(stamped)} entries, {changed_files} file(s) {"written" if args.write else "to change"}')
    return 1 if missing else 0


if __name__ == '__main__':
    sys.exit(main())
