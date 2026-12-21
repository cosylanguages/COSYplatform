#!/usr/bin/env python3
"""Publish a commissioned word drawing to COSYdata, so the dictionary and the deck show one picture.

The deck reads `lessons/_media/likes/like-<verb>.png`; the dictionary entry carries the same file as
`"image": "images/words/like-<verb>.png"`, which `shared/dictionary-ui.js` renders in the entry card
and `build-search-index.js` copies into the lightweight index. Copying the file and stamping the
field by hand is how the two copies drift, so this script does both from one list.

    python3 scripts/publish-word-images.py --cosydata /workspace/COSYdata            # dry run
    python3 scripts/publish-word-images.py --cosydata /workspace/COSYdata --write

Dry run is the default and prints every entry it would touch. An entry is matched by its headword,
inside the files under `vocabulary/<lang>/`, and only the `image` field is written: nothing else in
the entry is read or rewritten, and a file is rewritten only when a match is found.
"""
import argparse
import json
import os
import shutil
import sys

# The words of lesson 6 (week 1, « I love these things »): the picture and the headword it belongs
# to in each language the platform ships. The second field is the form the entry must have, because
# the same headword is often filed twice («book» the thing and «book» the verb).
WORDS = [
    ('like-read', 'verb', {'en': 'read', 'fr': 'lire', 'it': 'leggere', 'ru': 'читать', 'el': 'διαβάζω'}),
    ('like-listen', 'verb', {'en': 'listen to', 'fr': 'écouter', 'it': 'ascoltare', 'ru': 'слушать', 'el': 'ακούω'}),
    ('like-watch', 'verb', {'en': 'watch', 'fr': 'regarder', 'it': 'guardare', 'ru': 'смотреть', 'el': 'βλέπω'}),
    ('like-drink', 'verb', {'en': 'drink', 'fr': 'boire', 'it': 'bere', 'ru': 'пить', 'el': 'πίνω'}),
    ('like-eat', 'verb', {'en': 'eat', 'fr': 'manger', 'it': 'mangiare', 'ru': 'есть', 'el': 'τρώω'}),
    ('like-book', 'noun', {'en': 'book', 'fr': 'livre', 'it': 'libro', 'ru': 'книга', 'el': 'βιβλίο'}),
    ('like-music', 'noun', {'en': 'music', 'fr': 'musique', 'it': 'musica', 'ru': 'музыка', 'el': 'μουσική'}),
    ('like-film', 'noun', {'en': 'film', 'fr': 'film', 'it': 'film', 'ru': 'фильм', 'el': 'ταινία'}),
    ('like-food', 'noun', {'en': 'food', 'fr': 'nourriture', 'it': 'cibo', 'ru': 'еда', 'el': 'φαγητό'}),
]

SOURCE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                      'lessons', '_media', 'likes')


# «watch» is also a wristwatch and «book» is also a verb, so a headword alone would stamp the wrong
# entry: the picture belongs to the sense the deck teaches.
FORMS = {
    'verb': {'verb', 'phrasal_verb', 'verb_phrase'},
    'noun': {'noun'},
}


def headword(entry):
    for key in ('word', 'headword', 'lemma', 'term'):
        value = entry.get(key)
        if isinstance(value, str):
            return value.strip().lower()
    return ''


def level_of(path, entry):
    """The band an entry is filed at: its own field, else the folder it sits in."""
    value = entry.get('level')
    if isinstance(value, str) and value.strip():
        return value.strip().lower()
    parts = path.replace('\\', '/').split('/')
    if 'vocabulary' in parts:
        index = parts.index('vocabulary')
        if index + 2 < len(parts):
            return parts[index + 2].lower()
    return ''


def form(entry):
    for key in ('form', 'pos'):
        value = entry.get(key)
        if isinstance(value, str):
            return value.strip().lower()
    return ''


# COSYdata generates these from the level files (`npm run build:*`), so a stamp written into one is
# thrown away by the next build — and would conflict with it until then.
GENERATED = {'index.json', 'flat-index.json', 'search-index.json', 'themes-index.json',
             'definition-index.json'}


def scan(cosydata):
    """Yield (path, language, index, entry) for every entry under vocabulary/<lang>/."""
    root = os.path.join(cosydata, 'vocabulary')
    if not os.path.isdir(root):
        sys.exit(f'{root} is not a COSYdata vocabulary folder')
    for language in sorted(os.listdir(root)):
        folder = os.path.join(root, language)
        if not os.path.isdir(folder):
            continue
        for base, _, files in os.walk(folder):
            for name in sorted(files):
                if not name.endswith('.json') or name in GENERATED:
                    continue
                path = os.path.join(base, name)
                try:
                    data = json.load(open(path, encoding='utf-8'))
                except (OSError, ValueError) as error:
                    print(f'skip {path}: {error}')
                    continue
                entries = data.get('entries') if isinstance(data, dict) else data
                if not isinstance(entries, list):
                    continue
                for index, entry in enumerate(entries):
                    if isinstance(entry, dict):
                        yield path, language, index, entry


def plan(cosydata, source):
    """Every (path, index, entry, image) the run would stamp."""
    wanted = {}
    for stem, kind, by_language in WORDS:
        for language, word in by_language.items():
            wanted.setdefault((language, word), []).append((f'images/words/{stem}.png', kind))
    found, missing, skipped = [], {}, []
    for path, language, index, entry in scan(cosydata):
        word = headword(entry)
        images = wanted.get((language, word))
        if not images:
            continue
        # The drawings belong to the A1 lesson that teaches them. A noun's sense changes with the
        # level - «book» at B1 is the accounts, not the story - so a noun is stamped at A1 only.
        if level_of(path, entry) != 'a1':
            continue
        if not any(form(entry) in FORMS[kind] for _, kind in images):
            skipped.append((path, entry))
            continue
        images = [(image, kind) for image, kind in images if form(entry) in FORMS[kind]]
        for image, _ in images:
            if not os.path.exists(os.path.join(source, os.path.basename(image))):
                missing.setdefault(image, 0)
                missing[image] += 1
                continue
            found.append((path, index, entry, image))
    return found, missing, skipped


def detect_indent(text):
    """Reuse the file's own indentation, so stamping one field does not reformat the whole entry list."""
    for line in text.splitlines():
        stripped = line.lstrip(' ')
        if stripped and stripped != line:
            return len(line) - len(stripped)
    return 2


def apply(cosydata, source, rows):
    targets = os.path.join(cosydata, 'images', 'words')
    os.makedirs(targets, exist_ok=True)
    copied = set()
    for _, _, _, image in rows:
        name = os.path.basename(image)
        if name not in copied:
            shutil.copyfile(os.path.join(source, name), os.path.join(targets, name))
            copied.add(name)
    by_file = {}
    for path, index, entry, image in rows:
        by_file.setdefault(path, []).append((index, entry, image))
    written = 0
    for path, updates in by_file.items():
        text = open(path, encoding='utf-8').read()
        data = json.loads(text)
        entries = data.get('entries') if isinstance(data, dict) else data
        for index, _, image in updates:
            if entries[index].get('image') != image:
                entries[index]['image'] = image
                written += 1
        with open(path, 'w', encoding='utf-8') as handle:
            json.dump(data, handle, ensure_ascii=False, indent=detect_indent(text))
            handle.write('\n')
    return copied, written


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--cosydata', default=os.environ.get('COSYDATA', '/workspace/COSYdata'))
    ap.add_argument('--source', default=SOURCE)
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args(argv)

    rows, missing, skipped = plan(args.cosydata, args.source)
    for path, _, entry, image in rows:
        print(f'{os.path.relpath(path, args.cosydata)}: {entry.get("id")} -> {image}')
    for path, entry in skipped:
        print(f'skipped (wrong form): {entry.get("id")} in {os.path.relpath(path, args.cosydata)}')
    for image, count in sorted(missing.items()):
        print(f'missing drawing: {image} ({count} entries left alone)')

    if not args.write:
        print(f'\n{len(rows)} entries would carry a drawing; run with --write to apply')
        return 0 if rows else 1
    if not rows:
        print('nothing to write')
        return 1
    copied, written = apply(args.cosydata, args.source, rows)
    print(f'\nwrote {written} image fields and {len(copied)} drawings')
    return 0


if __name__ == '__main__':
    sys.exit(main())
