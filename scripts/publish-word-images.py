#!/usr/bin/env python3
"""Publish a commissioned word drawing to COSYdictionary, so the dictionary and the deck show one picture.

The deck reads `lessons/_media/likes/like-<verb>.png`; the dictionary entry carries the same file as
`"image": "images/words/like-<verb>.png"`, which `shared/dictionary-ui.js` renders in the entry card
and `build-search-index.js` copies into the lightweight index. Copying the file and stamping the
field by hand is how the two copies drift, so this script does both from one list.

    python3 scripts/publish-word-images.py --cosydictionary /workspace/COSYdictionary            # dry run
    python3 scripts/publish-word-images.py --cosydictionary /workspace/COSYdictionary --write

Dry run is the default and prints every entry it would touch. An entry is matched by its headword,
inside the files under `vocabulary/<lang>/`, and only the `image` field is written: nothing else in
the entry is read or rewritten, and a file is rewritten only when a match is found.
"""
import argparse
import json
import os
import shutil
import sys

# The drawings a lesson shows, and the headword each belongs to in the five languages the platform
# ships: (file stem, form, folder under lessons/_media, {language: word or (word, level)}). The form
# is required because the same headword is often filed twice («book» the thing and «book» the verb);
# the level defaults to A1 and is named where the right entry sits elsewhere.
WORDS = [
    ('like-read', 'verb', 'likes', {'en': 'read', 'fr': 'lire', 'it': 'leggere', 'ru': 'читать', 'el': 'διαβάζω'}),
    ('like-listen', 'verb', 'likes', {'en': 'listen to', 'fr': 'écouter', 'it': 'ascoltare', 'ru': 'слушать', 'el': 'ακούω'}),
    ('like-watch', 'verb', 'likes', {'en': 'watch', 'fr': 'regarder', 'it': 'guardare', 'ru': 'смотреть', 'el': 'βλέπω'}),
    ('like-drink', 'verb', 'likes', {'en': 'drink', 'fr': 'boire', 'it': 'bere', 'ru': 'пить', 'el': 'πίνω'}),
    ('like-eat', 'verb', 'likes', {'en': 'eat', 'fr': 'manger', 'it': 'mangiare', 'ru': 'есть', 'el': 'τρώω'}),
    ('like-book', 'noun', 'likes', {'en': 'book', 'fr': 'livre', 'it': 'libro', 'ru': 'книга', 'el': 'βιβλίο'}),
    ('like-music', 'noun', 'likes', {'en': 'music', 'fr': 'musique', 'it': 'musica', 'ru': 'музыка', 'el': 'μουσική'}),
    ('like-film', 'noun', 'likes', {'en': 'film', 'fr': 'film', 'it': 'film', 'ru': 'фильм', 'el': 'ταινία'}),
    ('like-food', 'noun', 'likes', {'en': 'food', 'fr': 'nourriture', 'it': 'cibo', 'ru': 'еда', 'el': 'φαγητό'}),
    # The café cards of lesson 1. The drawing is a payment card, so a bank or credit card entry takes
    # it where that is the only entry the language files; the words the deck teaches are «carte»,
    # «carta» and «карта», and those are a map, paper and a map.
    ('cafe-1-cash', 'noun', 'week1', {'en': 'cash', 'fr': 'espèces', 'it': 'contanti',
                                      'ru': 'наличные', 'el': 'μετρητά'}),
    ('cafe-2-card', 'noun', 'week1', {'en': 'card', 'fr': 'carte bancaire',
                                      'it': ('carta di credito', 'a2'),
                                      'ru': ('банковская карта', 'a1'), 'el': 'κάρτα'}),
    ('cafe-3-coffee', 'noun', 'week1', {'en': 'coffee', 'fr': 'café', 'it': 'caffè',
                                        'ru': 'кофе', 'el': 'καφές'}),
    ('cafe-4-tea', 'noun', 'week1', {'en': 'tea', 'fr': 'thé', 'it': 'tè', 'ru': 'чай', 'el': 'τσάι'}),
]

SOURCE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                      'lessons', '_media')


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


# COSYdictionary generates these from the level files (`npm run build:*`), so a stamp written into one is
# thrown away by the next build — and would conflict with it until then.
GENERATED = {'index.json', 'flat-index.json', 'search-index.json', 'themes-index.json',
             'definition-index.json'}


def scan(cosydictionary):
    """Yield (path, language, index, entry) for every entry under vocabulary/<lang>/."""
    root = os.path.join(cosydictionary, 'vocabulary')
    if not os.path.isdir(root):
        sys.exit(f'{root} is not a COSYdictionary vocabulary folder')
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


def drawing_path(source, folder, image):
    """The file in the platform tree: lessons/_media/<folder>/<name>, or flat when a caller passes one."""
    name = os.path.basename(image)
    nested = os.path.join(source, folder, name)
    if os.path.exists(nested):
        return nested
    flat = os.path.join(source, name)
    return flat if os.path.exists(flat) else ''


def plan(cosydictionary, source):
    """Every (path, index, entry, image) the run would stamp."""
    wanted = {}
    for stem, kind, folder, by_language in WORDS:
        for language, spec in by_language.items():
            word, level = spec if isinstance(spec, tuple) else (spec, 'a1')
            wanted.setdefault((language, word), []).append(
                (f'images/words/{stem}.png', kind, level, folder))
    found, missing, skipped = [], {}, []
    for path, language, index, entry in scan(cosydictionary):
        word = headword(entry)
        images = wanted.get((language, word))
        if not images:
            continue
        # The drawings belong to the lesson that teaches them. A noun's sense changes with the level
        # - «book» at B1 is the accounts, not the story - so a noun is stamped at its own band only.
        images = [row for row in images if form(entry) in FORMS[row[1]] and level_of(path, entry) == row[2]]
        if not images:
            skipped.append((path, entry))
            continue
        for image, _, _, folder in images:
            if not drawing_path(source, folder, image):
                missing.setdefault(image, 0)
                missing[image] += 1
                continue
            found.append((path, index, entry, image, folder))
    return found, missing, skipped


def detect_indent(text):
    """Reuse the file's own indentation, so stamping one field does not reformat the whole entry list."""
    for line in text.splitlines():
        stripped = line.lstrip(' ')
        if stripped and stripped != line:
            return len(line) - len(stripped)
    return 2


def apply(cosydictionary, source, rows):
    targets = os.path.join(cosydictionary, 'images', 'words')
    os.makedirs(targets, exist_ok=True)
    copied = set()
    for _, _, _, image, folder in rows:
        name = os.path.basename(image)
        if name not in copied:
            shutil.copyfile(drawing_path(source, folder, image), os.path.join(targets, name))
            copied.add(name)
    by_file = {}
    for path, index, entry, image, _folder in rows:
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
    ap.add_argument('--cosydictionary', default=os.environ.get('COSYDICTIONARY', '/workspace/COSYdictionary'))
    ap.add_argument('--source', default=SOURCE)
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args(argv)

    rows, missing, skipped = plan(args.cosydictionary, args.source)
    for path, _, entry, image, _folder in rows:
        print(f'{os.path.relpath(path, args.cosydictionary)}: {entry.get("id")} -> {image}')
    for path, entry in skipped:
        print(f'skipped (wrong form): {entry.get("id")} in {os.path.relpath(path, args.cosydictionary)}')
    for image, count in sorted(missing.items()):
        print(f'missing drawing: {image} ({count} entries left alone)')

    if not args.write:
        print(f'\n{len(rows)} entries would carry a drawing; run with --write to apply')
        return 0 if rows else 1
    if not rows:
        print('nothing to write')
        return 1
    copied, written = apply(args.cosydictionary, args.source, rows)
    print(f'\nwrote {written} image fields and {len(copied)} drawings')
    return 0


if __name__ == '__main__':
    sys.exit(main())
