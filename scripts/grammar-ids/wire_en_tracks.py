"""Give the English tracks that never had one their grammar ids.

Exam, professional, relocation, travelling, spoken and discussion lessons all carry a `grammar` list — the
structures the task, the meeting or the trip needs — but no `grammarIds`, so nothing could be built from them.
Their phrases are not the shelf's own words, which is why `en_track_concepts.py` holds a concept table instead of
a title matcher.

    python3 scripts/grammar-ids/wire_en_tracks.py                       # report
    python3 scripts/grammar-ids/wire_en_tracks.py --write
    python3 scripts/grammar-ids/wire_en_tracks.py --track exam --write
"""
import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from en_track_concepts import CONCEPTS, FALLBACK

ROOT = Path(__file__).resolve().parents[2]
CURRICULA = ROOT / "curriculums/en"
SHELF = Path("/workspace/COSYmanuals/manuals/en/grammar")
LEVELS = ("a1", "a2", "b1", "b2", "c1", "c2")
TRACKS = ("exam", "professional", "relocation", "travelling", "spoken", "discussion")

COMPILED = [(re.compile(pattern, re.I), pages) for pattern, pages in CONCEPTS]


def shelf_has(level, slug):
    return (SHELF / level / "topics" / f"{slug}.html").exists()


def pick(level, pages):
    """The page at the course's own level, or the nearest level below that has one."""
    order = [l for l in LEVELS if LEVELS.index(l) <= LEVELS.index(level)][::-1]
    for l in order:
        for slug in pages.get(l, []):
            if shelf_has(l, slug):
                return f"en-{l}-{slug}"
    for l in order:
        for slug in pages.get(l, []):
            return f"en-{l}-{slug}"
    return None


def for_level(level, phrase):
    for pattern, pages in COMPILED:
        if pattern.search(phrase):
            return pick(level, pages), pattern.pattern
    return None, None


def main(write=False, tracks=TRACKS, levels=LEVELS):
    unmatched = []
    counts = {}
    for track in tracks:
        for level in levels:
            path = CURRICULA / track / f"{level.upper()}.json"
            if not path.exists():
                continue
            data = json.loads(path.read_text(encoding="utf-8"))
            written = 0
            for unit in data["units"]:
                for lesson in unit["lessons"]:
                    phrases = lesson.get("grammar") or []
                    ids = []
                    for phrase in phrases:
                        grammar_id, _ = for_level(level, phrase)
                        if grammar_id is None:
                            unmatched.append((track, level, phrase))
                            continue
                        if grammar_id not in ids:
                            ids.append(grammar_id)
                    if not ids:
                        ids = [f"en-{level}-{slug}" for slug in FALLBACK[level]]
                    counts[len(ids)] = counts.get(len(ids), 0) + 1
                    if lesson.get("grammarIds") != ids:
                        written += 1
                    lesson["grammarIds"] = ids
            if write:
                path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"{track}-{level}: {written} lessons written")
    print("id counts per lesson:", dict(sorted(counts.items())))
    print("unmatched phrases:", len(unmatched))
    for track, level, phrase in unmatched[:40]:
        print(f"   {track}-{level}: {phrase[:80]}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--track", nargs="+", default=list(TRACKS))
    ap.add_argument("--levels", nargs="+", default=list(LEVELS))
    a = ap.parse_args()
    main(write=a.write, tracks=a.track, levels=[l.lower() for l in a.levels])
