"""Give the French exam B1 and B2 lessons grammar ids.

Those two levels shipped with a `grammar` list — three phrases per lesson, drawn from a rotating window over
eight points per level — but no ids, while exam C1 and C2 had them. The phrases name the point plainly
("Si + plus-que-parfait → conditionnel passé", "Bien que + subjonctif"), so the mapping is a phrase table, not
a matcher. Each lesson cites the page of its first phrase and the page of its second, which keeps the pair
tied to what the lesson actually says it teaches.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHELF = Path("/workspace/COSYmanuals/manuals/fr/grammar")

PAGES = {
    "b1": {
        "Passé composé et imparfait dans le récit":
            ["passe-compose-vs-imparfait-dans-le-recit",
             "alternance-passe-compose-imparfait-pour-decrire-sa-carriere"],
        "Futur simple et futur proche":
            ["futur-simple-pour-prendre-des-engagements-fermes", "futur-proche-pour-organiser-des-rendez-vous"],
        "Conditionnel présent pour formuler une demande polie":
            ["conditionnel-de-politesse-et-dattenuation", "verbes-modaux-de-politesse-pouvoir-vouloir-au-conditionnel"],
        "Subjonctif présent après il faut que / bien que":
            ["il-faut-que-subjonctif", "bien-que-subjonctif-introduction-simple"],
        "Connecteurs logiques : d'abord, ensuite, cependant, donc":
            ["connecteurs-de-structuration-tout-dabord-ensuite-pour-conclure",
             "maitrise-des-connecteurs-logiques-cause-consequence-opposition-concession-but"],
        "Discours indirect au présent":
            ["discours-indirect-au-passe-il-ma-dit-que-elle-a-explique-que",
             "synthese-des-temps-du-recit-du-discours-indirect-de-la-voix-passive-et-du-conseil"],
        "Pronoms relatifs simples : qui, que, où":
            ["pronoms-relatifs-ou-et-dont", "pronoms-relatifs-cod-coi-combines"],
        "Comparatifs et superlatifs":
            ["adjectifs-au-comparatif-superlatif-appliques-a-largumentation-commerciale",
             "superlatifs-et-comparatifs-de-proportion-de-plus-en-plus-de-moins-en-moins"],
    },
    "b2": {
        "Subjonctif passé et concordance des temps":
            ["bien-que-subjonctif-passe", "passe-simple-et-imparfait-du-subjonctif-dans-la-comprehension-de-textes-classiques"],
        "Concession : bien que, quoique, même si":
            ["propositions-de-concession-bien-que-subjonctif-meme-si-indicatif",
             "structures-de-concession-avancee-quoi-que-subjonctif-quel-que-soit-nom"],
        "Hypothèse : si + plus-que-parfait, conditionnel passé":
            ["si-plus-que-parfait-conditionnel-passe", "formation-du-conditionnel-passe-auxiliaire-au-conditionnel-participe-passe"],
        "Voix passive et tournures impersonnelles":
            ["passif-et-constructions-impersonnelles-pour-la-neutralite-du-style",
             "formes-participiales-impersonnelles-compte-tenu-de-vu-que-etant-donne-que"],
        "Nominalisation et style formel":
            ["passif-et-nominalisation-dans-lecrit-historique", "style-officiel-des-declarations-de-politique-culturelle"],
        "Connecteurs avancés : en revanche, par conséquent, dans la mesure où":
            ["connecteurs-de-transition-avances", "connecteurs-de-consequence-logique-avancee"],
        "Discours rapporté et modalisateurs":
            ["discours-rapporte-complexe-avec-nuance-de-veracite", "les-modalisateurs-certainement-sans-doute-probablement"],
        "Articulation cause-conséquence-but":
            ["expressions-de-cause-et-de-consequence-complexes-en-raison-de-par-suite-de-au-point-de",
             "articulateurs-logiques-de-cause-consequence-et-justification-en-consequence-des-lors"],
    },
}


def main():
    for level, table in PAGES.items():
        for phrase, slugs in table.items():
            for slug in slugs:
                if not (SHELF / level / "topics" / f"{slug}.html").exists():
                    raise SystemExit(f"{level}: no page {slug} for {phrase!r}")

    for level in ("b1", "b2"):
        path = ROOT / f"curriculums/fr/exam/{level.upper()}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        wired = 0
        for unit in data["units"]:
            for lesson in unit["lessons"]:
                phrases = lesson.get("grammar") or []
                if len(phrases) < 2:
                    raise SystemExit(f"{level} {lesson['lesson']}: fewer than two phrases")
                table = PAGES[level]
                first = table[phrases[0]][0]
                second = table[phrases[1]][0]
                ids = [f"fr-{level}-{first}", f"fr-{level}-{second}"]
                if lesson.get("grammarIds") != ids:
                    wired += 1
                lesson["grammarIds"] = ids
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        unique = {i for u in data["units"] for l in u["lessons"] for i in l["grammarIds"]}
        print(f"{level}: {wired} lessons written, {len(unique)} unique pages")


if __name__ == "__main__":
    main()
