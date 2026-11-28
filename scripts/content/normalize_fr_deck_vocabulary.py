"""Carry the French vocabulary pass into the decks built before it.

The general French A1 to B2 decks were built before `normalize_fr_vocabulary.py` existed, and their vocabulary
is copied into four places: `links.vocabulary`, the objectives line, the revision line on slide 2 and the glossed
list on slide 3. Rebuilding those levels needs the builder that made them, which this repository no longer has,
so the same normalisation is applied to the four places instead.

    python3 scripts/content/normalize_fr_deck_vocabulary.py [--write]
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/content"))
from normalize_fr_vocabulary import normalise

FOLDERS = ["general-french-a1", "general-french-a2", "general-french-b1", "general-french-b2"]


def fix_deck(deck):
    changed = 0
    vocab = deck.get("links", {}).get("vocabulary") or []
    fixed = [normalise(item) for item in vocab]
    if fixed != vocab:
        deck["links"]["vocabulary"] = fixed
        changed += sum(1 for a, b in zip(vocab, fixed) if a != b)

    objectives = deck.get("objectives") or []
    for i, line in enumerate(objectives):
        if " mots : " in line:
            head, _, tail = line.partition(" mots : ")
            items = [chunk.strip() for chunk in tail.split(",")]
            new_items = [normalise(item) for item in items]
            if new_items != items:
                objectives[i] = head + " mots : " + ", ".join(new_items)
                changed += 1

    for slide in deck.get("slides") or []:
        for element in slide.get("elements") or []:
            content = element.get("content")
            if not isinstance(content, str):
                continue
            if content.startswith("Vocabulaire révisé : "):
                items = [chunk.strip().rstrip(".") for chunk in content[len("Vocabulaire révisé : "):].split(",")]
                new_items = [normalise(item) for item in items]
                if new_items != items:
                    element["content"] = "Vocabulaire révisé : " + ", ".join(new_items) + "."
                    changed += 1
            elif slide.get("stage") == "input" and element.get("type") == "blockquote":
                lines = content.split("\n")
                new_lines = []
                for line in lines:
                    head = re.split(r" — |\. Exemple", line, maxsplit=1)[0]
                    new_lines.append(normalise(line) if head in vocab or head in fixed else line)
                if new_lines != lines:
                    element["content"] = "\n".join(new_lines)
                    changed += 1
    return changed


def main(write=False):
    total = files = 0
    for folder in FOLDERS:
        for path in sorted((ROOT / "lessons" / folder).glob("*.json")):
            deck = json.loads(path.read_text(encoding="utf-8"))
            changed = fix_deck(deck)
            if changed:
                files += 1
                total += changed
                if write:
                    path.write_text(json.dumps(deck, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{total} edits in {files} decks")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    main(write=ap.parse_args().write)
