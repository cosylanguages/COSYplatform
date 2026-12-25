#!/usr/bin/env python3
"""Build form -> lemma maps from the inflected forms COSYdictionary already records.

A learner dictionary holds lemmas, but a course names the forms it teaches: *πόλεις*, *ήμουν*,
*ragazze*. Writing those as new entries would put *ήμουν* beside *είμαι* as if they were different words.
This script instead reads the form fields COSYdictionary already carries -- plural_form, feminine_form,
neuter_form, definite_form, negative_form and related_forms -- and records which lemma each form belongs to.

Only recorded forms are used, so every link is checkable: the dictionary itself states that πόλεις is the
plural of πόλη. A form that two lemmas both claim is dropped rather than guessed.

Usage:
  python3 scripts/build-form-lemmas.py --cosydictionary /workspace/COSYdictionary --write
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORM_FIELDS = ("plural_form", "feminine_form", "neuter_form", "masculine_form", "definite_form", "negative_form")


def fold(text: str) -> str:
    text = unicodedata.normalize("NFD", (text or "").strip().lower())
    text = "".join(char for char in text if unicodedata.category(char) != "Mn")
    return text.replace("ς", "σ").replace("\u2019", "'")


def entries_of(path: str) -> list[dict]:
    with open(path, encoding="utf-8") as handle:
        data = json.load(handle)
    if isinstance(data, dict):
        data = data.get("entries", [])
    return [entry for entry in data if isinstance(entry, dict) and entry.get("id")]


def language_files(cosydictionary: str, language: str) -> list[str]:
    pattern = os.path.join(cosydictionary, "vocabulary", language, "**", "*.json")
    return [path for path in glob.glob(pattern, recursive=True) if not os.path.basename(path).endswith("index.json")]


def forms_of(entry: dict) -> list[tuple[str, str]]:
    found = []
    for field in FORM_FIELDS:
        value = entry.get(field)
        if isinstance(value, str) and value.strip():
            found.append((field, value))
    related = entry.get("related_forms")
    if isinstance(related, list):
        for value in related:
            # related_forms also carries COSYtools references such as cosytools:el-klisi-rimaton:αγαπω
            if isinstance(value, str) and value.strip() and ":" not in value:
                found.append(("related_forms", value))
    return found


def lemma_rows(cosydictionary: str, language: str) -> dict[str, dict]:
    rows = {}
    for path in sorted(language_files(cosydictionary, language)):
        for entry in entries_of(path):
            word = entry.get("word") or ""
            if word and fold(word) not in rows:
                rows[fold(word)] = entry
    return rows


def claim(row: dict, field: str) -> dict:
    return {
        "lemmaId": row["id"],
        "lemma": row.get("word") or "",
        "level": row.get("level") or "",
        "form": row.get("form") or "",
        "field": field,
    }


def conjugation_claims(cosydictionary: str, language: str, lemmas: dict[str, dict]) -> dict[str, list[dict]]:
    path = os.path.join(cosydictionary, "shared", "conjugation-index.json")
    if not os.path.isfile(path):
        return {}
    with open(path, encoding="utf-8") as handle:
        index = json.load(handle)
    claims: dict[str, list[dict]] = {}
    for key, table in index.items():
        parts = key.split(":")
        if len(parts) < 2 or parts[1] != language:
            continue
        row = lemmas.get(fold(table.get("infinitive") or ""))
        if not row:
            continue
        for form in (table.get("table") or {}).values():
            if not isinstance(form, str) or not form.strip():
                continue
            folded = fold(form)
            if folded == fold(row.get("word") or ""):
                continue
            claims.setdefault(folded, []).append(claim(row, "conjugation"))
    return claims


def build_language(cosydictionary: str, language: str) -> dict:
    claims: dict[str, list[dict]] = {}
    lemmas = lemma_rows(cosydictionary, language)
    for path in sorted(language_files(cosydictionary, language)):
        for entry in entries_of(path):
            head = fold(entry.get("word") or "")
            for field, form in forms_of(entry):
                key = fold(form)
                if not key or key == head:
                    continue
                claims.setdefault(key, []).append(claim(entry, field))
    for key, rows in conjugation_claims(cosydictionary, language, lemmas).items():
        claims.setdefault(key, []).extend(rows)
    resolved, ambiguous = {}, []
    for key, rows in claims.items():
        ids = {row["lemmaId"] for row in rows}
        if len(ids) > 1:
            ambiguous.append({"form": key, "lemmas": sorted(ids)})
            continue
        resolved[key] = rows[0]
    return resolved, ambiguous


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cosydictionary", required=True)
    parser.add_argument("--languages", default="el,it")
    parser.add_argument("--out-dir", default=os.path.join(ROOT, "data", "form-lemmas"))
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()

    languages = [code.strip() for code in args.languages.split(",") if code.strip()]
    os.makedirs(args.out_dir, exist_ok=True)
    for language in languages:
        resolved, ambiguous = build_language(args.cosydictionary, language)
        payload = {
            "meta": {
                "language": language,
                "generatedBy": "scripts/build-form-lemmas.py",
                "source": "COSYdictionary form fields",
                "forms": len(resolved),
                "ambiguousDropped": len(ambiguous),
                "ambiguous": ambiguous,
            },
            "forms": dict(sorted(resolved.items())),
        }
        target = os.path.join(args.out_dir, f"{language}.json")
        if args.write:
            with open(target, "w", encoding="utf-8") as handle:
                json.dump(payload, handle, ensure_ascii=False, indent=1)
                handle.write("\n")
        print(f"{language}: {len(resolved)} forms, {len(ambiguous)} ambiguous dropped -> {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
