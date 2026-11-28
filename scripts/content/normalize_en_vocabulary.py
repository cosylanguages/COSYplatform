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
TRACK_LEVELS = {"exam": ("b1", "b2", "c1", "c2"), "professional": ("b1", "b2", "c1", "c2"),
                "travelling": ("a1", "a2", "b1"), "relocation": ("a2", "b1", "b2", "c1"),
                "spoken": ("a1", "a2", "b1", "b2", "c1", "c2"),
                "discussion": ("a2", "b1", "b2", "c1")}
# a word that must never lose its capital even mid-item
KEEP_WORDS = {"I", "I'm", "I've", "I'd", "I'll", "LinkedIn", "ChatGPT", "YouTube", "TikTok",
              "Wi-Fi", "WiFi"}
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

# place names made of several words: protected before the word pass so that "Park" is not lowered
PROTECT_PHRASES = ("Central Park", "Hyde Park", "Regent's Park", "Silicon Valley", "Wall Street",
                   "New York", "New Zealand", "New Delhi", "Hong Kong", "Los Angeles", "San Francisco",
                   "Great Britain", "United States", "United Kingdom")

ACRONYM = re.compile(r"^[A-Z0-9&.\-]{2,}$")
WORD = re.compile(r"[A-Za-z][A-Za-z'’\-]*")


def _fix_word(match, item):
    word = match.group(0)
    if word[0].islower():
        return word
    base = re.split(r"['’]", word)[0]
    if word in KEEP_WORDS or base in KEEP_WORDS or base in PROPER_FIRST:
        return word
    if ACRONYM.match(word) or any(ch.isdigit() for ch in word):
        return word
    # a lone capital inside a symbol cluster is a label, not an article ("Q&A", "Q/A", "vitamin A")
    if len(word) == 1:
        # a lone capital is a label ("vitamin A", "plan B", "Q&A") unless it is the article that opens the item
        before = item[match.start() - 1] if match.start() else ""
        after = item[match.end()] if match.end() < len(item) else ""
        if match.start() > 0 or " " not in item or (before and before in "&/") or (after and after in "&/"):
            return word
    return word[0].lower() + word[1:]


def normalise(item):
    """Sentence case for the whole item.

    The exam, professional and travelling lists only capitalise the first word, so lowering one character was
    enough there. The discussion and spoken lists capitalise every word (`Synaptic Plasticity`), so each word is
    considered on its own and proper nouns, acronyms and the pronoun I are left alone.
    """
    if not item or item in KEEP_AS_IS:
        return item
    held = {}
    for i, phrase in enumerate(PROTECT_PHRASES):
        if phrase in item:
            token = f"\x00{i}\x00"
            held[token] = phrase
            item = item.replace(phrase, token)
    fixed = WORD.sub(lambda m: _fix_word(m, item), item)
    for token, phrase in held.items():
        fixed = fixed.replace(token, phrase)
    return fixed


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
