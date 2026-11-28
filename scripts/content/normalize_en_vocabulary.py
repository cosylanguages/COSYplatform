"""Bring English vocabulary to sentence case, the way the other shelves write it.

Exam, professional and travelling list every word in Title Case (`Airport`, `Boarding pass`, `Irony`,
`To contend`), while the spoken and general courses mix the two. English writes a common noun lowercase, so the
first character of the item is lowered and the rest is left alone, which keeps `a walk in Central Park` intact.

A capital survives when the first word is a proper noun — a place, a language or nationality, a day, a month, a
festival, a brand, a person — or an acronym. English capitalises more than French does, so that list is longer
here and is built from the words these curricula actually use.

    python3 scripts/content/normalize_en_vocabulary.py [--write]
"""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CURRICULA = ROOT / "curriculums/en"
# the spoken course below C2 and the discussion course are already published from their own decks; their
# vocabulary is left alone so that the curriculum keeps describing what those decks contain
TRACK_LEVELS = {"exam": ("b1", "b2", "c1", "c2"), "professional": ("b1", "b2", "c1", "c2"),
                "travelling": ("a1", "a2", "b1"), "relocation": ("a2", "b1", "b2", "c1"),
                "spoken": ("c2",)}
KEEP_AS_IS = {"Use of English"}

PROPER_FIRST = {
    # places
    "Africa", "America", "Asia", "Australia", "Britain", "California", "Canada", "China", "Edinburgh",
    "England", "Europe", "France", "Germany", "Greece", "India", "Ireland", "Italy", "Japan", "London",
    "Manchester", "New", "Newcastle", "Oxford", "Paris", "Scotland", "Spain", "Sydney", "Texas", "Tokyo",
    "UK", "USA", "United", "Wales", "York",
    # languages and nationalities
    "American", "Arabic", "Australian", "British", "Chinese", "Dutch", "English", "French", "German",
    "Greek", "Indian", "Irish", "Italian", "Japanese", "Portuguese", "Russian", "Scottish", "Spanish",
    "Welsh",
    # calendar
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
    "January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
    "November", "December",
    "Christmas", "Easter", "Halloween", "Hanukkah", "Ramadan", "Diwali", "Thanksgiving", "New",
    # brands, platforms and institutions
    "Google", "LinkedIn", "Zoom", "PowerPoint", "Excel", "Microsoft", "iPhone", "iPad", "WhatsApp",
    "Netflix", "Spotify", "Amazon", "Uber", "Airbnb", "TED", "NATO", "EU", "UN", "BBC", "IELTS", "TOEFL",
    "Cambridge", "Oxford", "Harvard", "Shakespeare", "Eurostar", "Ryanair",
    # forms of address in the curricula
    "Mr", "Mrs", "Ms", "Dr",
}

ACRONYM = re.compile(r"^[A-Z0-9&.\-]{2,}$")


def normalise(item):
    if not item or item in KEEP_AS_IS or not item[0].isupper():
        return item
    first = re.split(r"[\s'’\-]", item, maxsplit=1)[0]
    if first in PROPER_FIRST or ACRONYM.match(first):
        return item
    return item[0].lower() + item[1:]


def main(write=False):
    changed = kept = 0
    survivors = {}
    for track, levels in TRACK_LEVELS.items():
        for path in sorted((CURRICULA / track).glob("*.json")):
            if path.stem.lower() not in levels:
                continue
            data = json.loads(path.read_text(encoding="utf-8"))
            for unit in data["units"]:
                for lesson in unit["lessons"]:
                    vocabulary = lesson.get("vocabulary") or []
                    fixed = []
                    for item in vocabulary:
                        new = normalise(item)
                        if new != item:
                            changed += 1
                        elif item and item[0].isupper():
                            kept += 1
                            survivors.setdefault(item.split()[0], 0)
                            survivors[item.split()[0]] += 1
                        fixed.append(new)
                    if fixed != vocabulary:
                        lesson["vocabulary"] = fixed
            if write:
                path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"lowercased {changed} items, kept {kept} capitals")
    for word, n in sorted(survivors.items(), key=lambda kv: -kv[1])[:45]:
        print(f"  {n:3} {word}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    main(write=ap.parse_args().write)
