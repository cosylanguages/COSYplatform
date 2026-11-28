"""Bring the headwords of the XML speaking decks to sentence case.

The spoken and discussion decks were authored as XML and carry their vocabulary as headword-definition pairs:

    <cosy-text type="strong">Diagnosis</cosy-text> – The identification of the nature of an illness...

Only the headword inside the tag is touched, and only when the tag is followed by a dash, so a `<cosy-text>`
used for emphasis inside a sentence is left alone. The rule is the same one `normalize_en_vocabulary.py` uses,
imported from it, so the decks and the curricula agree.

    python3 scripts/content/normalize_en_deck_vocabulary.py [--write]
"""
import argparse
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "content"))
from normalize_en_vocabulary import normalise  # noqa: E402

DECKS = ROOT / "lessons"
HEADWORD = re.compile(r'(<cosy-text type="strong">)([^<]{1,80})(</cosy-text>\s*[–—])')


def patch(path: Path, write: bool):
    text = path.read_text(encoding="utf-8")
    changes = []

    def fix(match):
        head = match.group(2)
        new = normalise(head.strip())
        if new != head.strip():
            changes.append((head, new))
        return match.group(1) + new + match.group(3)

    patched = HEADWORD.sub(fix, text)
    if patched != text:
        ET.fromstring(patched)  # refuses to write a file that no longer parses
        if write:
            path.write_text(patched, encoding="utf-8")
    return changes


def main(write=False):
    total = 0
    sample = []
    for folder in ("spoken-en", "discussion-en"):
        for path in sorted((DECKS / folder).glob("*.xml")):
            changes = patch(path, write)
            total += len(changes)
            sample.extend(changes[:2])
    print(f"{'lowercased' if write else 'would lowercase'} {total} headwords in the XML decks")
    seen = set()
    for old, new in sample:
        if old in seen:
            continue
        seen.add(old)
        print(f"  {old!r:44} -> {new!r}")
        if len(seen) >= 25:
            break


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    main(write=ap.parse_args().write)
