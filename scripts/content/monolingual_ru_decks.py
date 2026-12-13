"""Take the English out of the Russian A1 practice items.

Twenty-seven Russian A1 decks ask a multiple-choice question with an English sentence as the prompt:
`1. Переведите «I like this book»:`. The options are already Russian, so the English only frames them, and on a
course that is taught entirely in Russian it breaks the monolingual rule the rest of the platform follows.

The prompts are rewritten in Russian. Where the English carried a meaning the options do not, the cue survives in
Russian -- the polite request to a group keeps `(читать)`, and the movement item keeps `(движение)`. Where the
options are full sentences that differ only in grammar, the stem asks the learner to choose the right form, which
is what the item already tested.

Latin terms that belong to a Russian lesson stay: `Amicus curiae` and `Prima facie` in the C2 law lesson, `KPI` and
`hedging` in the management one. `сlogan` is different -- a Latin letter inside a Cyrillic word -- and is fixed.

    python3 scripts/content/monolingual_ru_decks.py [--write]
"""
import argparse
import glob
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHOSEN = "Выберите правильную форму."

# exact strings only: a wrong match here would rewrite a good slide
PROMPTS = {
    "1. Как сказать «I am a student»?": "1. " + CHOSEN,
    "1. «I have no water»:": "1. " + CHOSEN,
    "1. Как сказать «I am twenty»?": "1. " + CHOSEN,
    "1. «I write with a pen»:": "1. " + CHOSEN,
    "1. Переведите «I live in Moscow»:": "1. " + CHOSEN,
    "1. Переведите «I like this book»:": "1. " + CHOSEN,
    "1. Вежливая просьба к группе «Read, please»:": "1. Вежливая просьба к группе (читать):",
    "1. Переведите «I will be reading»:": "1. " + CHOSEN,
    "1. Как сказать «I have a brother»?": "1. " + CHOSEN,
    "1. «I am going to the park» (движение):": "1. " + CHOSEN + " (движение)",
    "1. Переведите: «I am a doctor»": "1. " + CHOSEN,
}
TYPO = ("сlogan", "слоган")


def patch_deck(path: Path, write: bool) -> list[str]:
    data = json.loads(path.read_text(encoding="utf-8"))
    changes = []

    def walk(node, trail=""):
        if isinstance(node, dict):
            for key, value in node.items():
                walk(value, f"{trail}/{key}")
        elif isinstance(node, list):
            for item in node:
                walk(item, trail)
        elif isinstance(node, str):
            return node
        return None

    for slide in data.get("slides", []):
        for element in slide.get("elements", []):
            content = element.get("content")
            if not isinstance(content, str):
                continue
            new = PROMPTS.get(content)
            if new:
                element["content"] = new
                changes.append(f"{content!r} -> {new!r}")
            elif TYPO[0] in content:
                element["content"] = content.replace(*TYPO)
                changes.append("typo сlogan -> слоган")
    if changes and write:
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return changes


def main(write=False):
    total = 0
    files = 0
    for path in sorted(glob.glob(str(ROOT / "lessons" / "*russian*" / "*.json"))):
        changes = patch_deck(Path(path), write)
        if changes:
            files += 1
            total += len(changes)
    print(f"{'rewrote' if write else 'would rewrite'} {total} prompts in {files} decks")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    main(write=ap.parse_args().write)
