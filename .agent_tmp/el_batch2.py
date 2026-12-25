import json, os, glob, unicodedata

ROOT = '/workspace/COSYdictionary'
TODAY = '2026-11-28'

def fold(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    for art in ('ο ', 'η ', 'το ', 'οι ', 'τα ', 'του ', 'της '):
        if s.startswith(art): s = s[len(art):]
    return s.replace('ς', 'σ').strip()

existing = set()
for f in glob.glob(f'{ROOT}/vocabulary/el/**/*.json', recursive=True):
    if os.path.basename(f).endswith('index.json'): continue
    data = json.load(open(f))
    if not isinstance(data, list): continue
    for e in data:
        if isinstance(e, dict):
            w = e.get('word') or (e.get('key') or '').split('(')[0]
            if w: existing.add(fold(w))

import glob as _g
D = []
for _f in sorted(_g.glob('/workspace/project/COSYplatform/.agent_tmp/el_batch2_data*.json')):
    D.extend(json.load(open(_f)))
files = {}
kept = 0
skipped = []
for row in D:
    word, slug, form, theme, sub, definition, example, ipa, emoji, plural, extra = row
    if fold(word) in existing and form != 'phrase':
        skipped.append(word); continue
    e = {'id': f'el:{slug}:{form}', 'word': word, 'level': 'A1', 'form': form, 'language': 'el',
         'status': 'needs_review', 'emoji': emoji}
    e.update(extra)
    if plural: e['plural_form'] = plural
    e.update({'definitions': [definition], 'examples': [example], 'theme': theme, 'sub_theme': sub,
              'updated': TODAY, 'transcription': ipa})
    files.setdefault(f'{theme}/{sub}.json', []).append(e)
    kept += 1

for path, entries in files.items():
    full = os.path.join(f'{ROOT}/vocabulary/el/a1', path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    prior = json.load(open(full)) if os.path.exists(full) else []
    seen = {x['id'] for x in prior}
    entries = [x for x in entries if x['id'] not in seen] + prior
    entries.sort(key=lambda x: x['word'])
    json.dump(entries, open(full,'w',encoding='utf-8'), ensure_ascii=False, indent=2); open(full,'a').write('\n')
    print(path, len(entries))
print('kept', kept, 'skipped', skipped)
