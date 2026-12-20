"""French A1 · Week 3 homework 3 — les meubles : sur, sous, à côté de.

Follows lesson 11 (week 3, « Où est la lampe ? »). The lesson teaches twelve pieces of furniture and the
prepositions that place them; this deck drills the placing sentence — « la lampe est sur la table » —
and the article each piece needs before it.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-meubles --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 3 · Devoir 3 — les meubles : où est la lampe ?'
UNIT = 'Semaine 3 — La maison et la journée'

POSITIONS = [
    ('La lampe est ___ la table.', 'sur', 'au-dessus, en contact'),
    ('Le chat est ___ la table.', 'sous', 'en dessous'),
    ('La chaise est ___ la table.', 'à côté de', 'tout près'),
    ('Les livres sont ___ l’étagère.', 'dans', 'à l’intérieur'),
    ('Le miroir est ___ la porte.', 'en face de', 'de l’autre côté'),
]

GENDER = [
    ('la table', 'une table', 'féminin'),
    ('le lit', 'un lit', 'masculin'),
    ('la chaise', 'une chaise', 'féminin'),
    ('le canapé', 'un canapé', 'masculin'),
    ('l’armoire', 'une armoire', 'féminin'),
    ('le bureau', 'un bureau', 'masculin'),
]

SLIDES = [
    ('Devoir 3 : placer les meubles', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Pour dire où est un meuble, le français a une phrase toute faite : '
             '<strong>le / la / les</strong> + meuble + <strong>est / sont</strong> + préposition. '
             '<em>La lampe est sur la table.</em>'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. Les cinq prépositions de place.',
                 '2. Un tri : le meuble est masculin ou féminin ?',
                 '3. Le tableau à trous : la préposition de chaque phrase.',
                 '4. L’article de chaque meuble.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. Cinq prépositions de place', 'grammar', [
        bullets(['<strong>sur</strong> — au-dessus, en contact : <em>sur la table</em>.',
                 '<strong>sous</strong> — en dessous : <em>sous la table</em>.',
                 '<strong>dans</strong> — à l’intérieur : <em>dans l’armoire</em>.',
                 '<strong>à côté de</strong> — tout près : <em>à côté du lit</em>.',
                 '<strong>en face de</strong> — de l’autre côté : <em>en face de la porte</em>.']),
        para('Devant <em>le</em>, <strong>de</strong> devient <strong>du</strong> : <em>à côté du bureau</em>. '
             'Devant <em>la</em>, rien ne change : <em>à côté de la table</em>.'),
        test([('On dit …', ['à côté du bureau', 'à côté de le bureau', 'à côté de bureau'], 0),
              ('On dit …', ['à côté de la table', 'à côté du table', 'à côté de le table'], 0),
              ('« sous » veut dire …', ['en dessous', 'au-dessus', 'à l’intérieur'], 0)]),
    ]),

    ('2. Un tri : masculin ou féminin ?', 'practice', [
        ins('📦 Deux cases : le meuble prend « le » ou « la » ?'),
        sort('fr-hw10-sort', [('le · un', '🔵'), ('la · une', '🟠')],
             [('lit', 0), ('canapé', 0), ('bureau', 0), ('table', 1), ('chaise', 1), ('armoire', 1)]),
        ins('👀 Maintenant le tableau : remets la préposition de chaque phrase.'),
        table('fr-hw10-table', 'Cinq phrases, cinq prépositions',
              ['Phrase', 'Préposition', 'Pourquoi'],
              [[sentence.replace('___', '␣'), ('gap', prep), why] for sentence, prep, why in POSITIONS],
              hint='👆 Choisis la préposition, puis pose-le dans le trou.'),
        ins('👀 Et l’article de chaque meuble :'),
        table('fr-hw10-gender', 'Six meubles, six articles',
              ['Défini', 'Indéfini', 'Genre'],
              [[definite, ('gap', indefinite), gender] for definite, indefinite, gender in GENDER],
              hint='👆 Choisis l’article indéfini, puis pose-le dans le trou.'),
    ]),

    ('3. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Décris ta chambre à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['Dans ma chambre, il y a un lit et une armoire.',
               'La lampe est sur la table, à côté du lit.',
               'Les livres sont dans l’étagère.',
               'Le miroir est en face de la porte.']),
        para('Écoute les contractions : <em>à côté du lit</em> [a kote dy li], '
             '<em>dans l’étagère</em> [dɑ̃z‿etaʒɛʁ].'),
        rec(75),
        ins('🔁 Réécoute-toi : as-tu dit « à côté de le lit » ? Il faut « du ».'),
    ]),

    ('4. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis ta chambre en trois phrases.'),
        test([('Le livre est ___ la table. (à l’intérieur)', ['dans', 'sur', 'sous'], 0),
              ('« la table » est …', ['féminin', 'masculin', 'pluriel'], 0),
              ('On dit …', ['à côté du canapé', 'à côté de le canapé', 'à côté de canapé'], 0),
              ('« dans » veut dire …', ['à l’intérieur', 'au-dessus', 'de l’autre côté'], 0)]),
        essay('Décris ta chambre en trois phrases avec trois prépositions différentes. '
              'Exemple : « La lampe est sur la table. Le lit est à côté de l’armoire. »'),
    ]),

    ('5. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['les cinq prépositions : <strong>sur, sous, dans, à côté de, en face de</strong> ;',
                 'la phrase : <em>le / la / les + meuble + est / sont + préposition</em> ;',
                 '<strong>de + le = du</strong> — <em>à côté du bureau</em> ;',
                 'le genre du meuble : <em>la table</em>, <em>le lit</em>, <em>l’armoire</em>.']),
        para('Prochaine étape : les loisirs de la leçon 12 — j’aime, je sais, je joue.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w3-hw', 'meubles-sur-sous-a-cote', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 3
    return deck
