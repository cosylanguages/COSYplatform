"""Bring French vocabulary to sentence case, the way the rest of the platform writes it.

The French curricula list their words in Title Case (`Centres de langue`, `Bonjour`, `Pass Navigo`), while the
French decks and the other shelves write `centre de langue`, `bonjour`. Only the first character is touched: an
item such as `Séjours linguistiques en France` becomes `séjours linguistiques en France`, because the capital
inside the phrase names a country and must stay.

A capital is kept when the first word is a place, a festival, an institution or a product (`Paris`, `Noël`,
`Académie française`, `Navigo`) or when it is an acronym (`UE`, `SNCF`, `RGPD`). The list below is built from
the words these curricula actually use, not from a general dictionary, so it stays reviewable.

    python3 scripts/content/normalize_fr_vocabulary.py [--write]
"""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CURRICULA = ROOT / "curriculums/fr"

PROPER_FIRST = {
    # places
    "France", "Paris", "Bruxelles", "Belgique", "Suisse", "Canada", "Québec", "Europe", "Afrique", "Asie",
    "Amérique", "Italie", "Espagne", "Allemagne", "Royaume-Uni", "États-Unis", "Chine", "Japon", "Inde",
    "Marseille", "Lyon", "Toulouse", "Nice", "Bordeaux", "Lille", "Strasbourg", "Nantes", "Montpellier",
    "Rennes", "Reims", "Metz", "Auxerre", "Chamonix", "Corse", "Bretagne", "Normandie", "Provence",
    "Occitanie", "Alsace", "Outre-mer", "Saül", "Guyane", "Réunion", "Martinique", "Guadeloupe",
    # festivals and calendar
    "Noël", "Pâques", "Toussaint", "Ramaḍan", "Hanouka",
    # institutions, works and products
    "Académie", "Institut", "Sorbonne", "Louvre", "Sénat", "Assemblée", "République", "Conseil", "Cour",
    "Navigo", "Wi-Fi", "Bluetooth", "Bac",
}

VOCABULARY_OVERRIDES = {
    # the stray entry was a bare adjective in capitals; the lesson teaches the protection of fundamental rights
    ("B2", 2, 5): ["cour pénale", "jurisprudence", "crime contre l'humanité", "asile", "extradition",
                   "liberté fondamentale", "inaliénable", "recours"],
    # the loanword is written in lowercase in French; the capitals came from the source sheet
    ("B2", 3, 5): ["incubateur", "levée de fonds", "capital-risque", "valorisation", "modèle économique",
                   "scalabilité", "pitch", "rupture"],
    # as in the Russian C2 finale, three entries described the exam instead of listing its words
    ("C2", 13, 2): ["aisance naturelle", "contrôle stylistique", "érudition culturelle",
                    "registre soutenu", "implicite culturel", "fluidité conceptuelle"],
}

ACRONYM = re.compile(r"^[A-ZÀ-Ý0-9&.\-]{2,}$")


def normalise(item):
    """Lower the first letter of an item, keeping proper nouns and acronyms."""
    if not item or not item[0].isupper():
        return item
    first = re.split(r"[\s'’\-]", item, maxsplit=1)[0]
    if first in PROPER_FIRST or ACRONYM.match(first):
        return item
    return item[0].lower() + item[1:]


def main(write=False):
    changed = kept = 0
    survivors = {}
    for path in sorted(CURRICULA.glob("*/*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        touched = False
        for unit in data["units"]:
            for lesson in unit["lessons"]:
                vocabulary = list(VOCABULARY_OVERRIDES.get(
                    (path.stem, unit["unit"], lesson["lesson"]), lesson.get("vocabulary") or []))
                fixed = []
                for item in vocabulary:
                    new = normalise(item)
                    if new != item:
                        changed += 1
                        touched = True
                    elif item and item[0].isupper():
                        kept += 1
                        survivors.setdefault(item.split()[0], []).append(item)
                    fixed.append(new)
                if touched and fixed != vocabulary:
                    lesson["vocabulary"] = fixed
                touched = False
        if write:
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"lowercased {changed} items, kept {kept} capitals")
    for word, items in sorted(survivors.items(), key=lambda kv: -len(kv[1]))[:40]:
        print(f"  {len(items):4} {word:20} {items[0][:50]}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    main(write=ap.parse_args().write)
