#!/usr/bin/env python3
"""Language-identity guard for Cyrillic-script curricula.

audit-monolingual.py treats every Cyrillic lesson as monolingual, so it cannot
tell a Russian copy of a Bashkir or Tatar course from the real thing. This guard
uses script-distinctive letters that never occur in Russian:

  Bashkir : ҙ ҫ ҡ ғ ң ә ө ү һ
  Tatar   : җ ң ә ө ү һ

A substantial Bashkir/Tatar file that contains none of its target letters is
almost certainly Russian (or otherwise not the target language). Run with
--check to exit non-zero (CI mode).
"""
import json, glob, sys

ROOT = "curriculums"
# Letters that only exist in the target language, never in Russian.
TARGET_LETTERS = {
    "ba": set("ҙҫҡғңәөүһ"),
    "tt": set("җңәөүһ"),
}
MIN_CYRILLIC = 300  # too little text to judge below this


def texts(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for v in obj:
            yield from texts(v)
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from texts(v)


def analyse(path, lang):
    blob = "\n".join(texts(json.load(open(path, encoding="utf-8"))))
    cyr = [c for c in blob if "\u0400" <= c <= "\u04FF"]
    spec = TARGET_LETTERS[lang]
    n_spec = sum(1 for c in cyr if c in spec)
    n_cyr = len(cyr)
    ratio = (n_spec / n_cyr) if n_cyr else 0.0
    return n_cyr, n_spec, ratio


def main(check):
    fails, warns = [], []
    for lang in sorted(TARGET_LETTERS):
        for path in sorted(glob.glob(f"{ROOT}/{lang}/**/*.json", recursive=True)):
            n_cyr, n_spec, ratio = analyse(path, lang)
            if n_cyr < MIN_CYRILLIC:
                continue
            if n_spec == 0:
                fails.append((path, n_cyr, n_spec, ratio))
            elif ratio < 0.005:
                warns.append((path, n_cyr, n_spec, ratio))
            else:
                print(f"OK   {path}  cyr={n_cyr} target_letters={n_spec} ({ratio:.2%})")
    for path, n_cyr, n_spec, ratio in warns:
        print(f"WARN {path}  cyr={n_cyr} target_letters={n_spec} ({ratio:.3%}) -- low target-letter density")
    for path, n_cyr, n_spec, ratio in fails:
        print(f"FAIL {path}  cyr={n_cyr} target_letters=0 -- looks like Russian, not {path.split('/')[1]}")
    print()
    print(f"{len(fails)} failing, {len(warns)} warning(s)")
    if check and fails:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main("--check" in sys.argv))
