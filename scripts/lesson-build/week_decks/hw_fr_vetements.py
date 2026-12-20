"""French A1 · Week 5 homework 1 — les vêtements et les couleurs.

Follows lesson 17. The lesson's new rule is colour agreement; this deck drills the four forms of
«blanc» and «noir», then «porter» against «mettre», then the weather the learner already has —
«en hiver, je porte un manteau».

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-vetements --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 5 · Devoir 1 — les vêtements et les couleurs'
UNIT = 'Semaine 5 — Les vêtements et la nourriture'

COLOURS = [
    ('un pantalon', 'noir', 'masculin singulier'),
    ('une chemise', 'blanche', 'féminin singulier'),
    ('des chaussures', 'noires', 'féminin pluriel'),
    ('des gants', 'noirs', 'masculin pluriel'),
]

PORT = [
    ('je', 'porte'),
    ('tu', 'portes'),
    ('il / elle', 'porte'),
    ('nous', 'portons'),
    ('vous', 'portez'),
    ('ils / elles', 'portent'),
]

WEATHER_CLOTHES = [
    ('il fait froid', 'un manteau et une écharpe'),
    ('il pleut', 'un parapluie et des chaussures'),
    ('il fait chaud', 'un t-shirt et une jupe'),
    ('il neige', 'des gants et un bonnet'),
]

SLIDES = [
    ('Devoir 1 : les vêtements', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Tu connais déjà le temps (leçon 16) et le verbe « porter » arrive aujourd’hui. '
             'Ce devoir relie les deux : <strong>quand il fait froid, je porte un manteau</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. La couleur après le nom : quatre formes.',
                 '2. Le tableau : « porter » au présent.',
                 '3. Le tri : « porter » ou « mettre » ?',
                 '4. Le temps et les vêtements.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux.'),
    ]),

    ('1. La couleur après le nom', 'grammar', [
        para('En français, la couleur vient <strong>après</strong> le nom et elle s’accorde. '
             '« Blanc » a quatre formes : blanc, blanche, blancs, blanches.'),
        table('fr-hw15-colours', 'Quatre formes, quatre accords',
              ['Le vêtement', 'La couleur', 'Pourquoi'],
              [[item, ('gap', colour), why] for item, colour, why in COLOURS],
              hint='👆 Choisis la couleur, puis pose-la dans le trou.'),
        test([('une jupe …', ['rouge', 'rouges', 'rouge de'], 0),
              ('des chaussettes …', ['blanches', 'blancs', 'blanche'], 0),
              ('un sac …', ['noir', 'noire', 'noirs'], 0)]),
    ]),

    ('2. Porter au présent', 'practice', [
        ins('✍️ Complète le tableau, puis lis-le à voix haute.'),
        table('fr-hw15-porter', 'Le verbe « porter »',
              ['Sujet', 'Forme'],
              [[subject, ('gap', form)] for subject, form in PORT],
              hint='👆 Choisis la forme, puis pose-la dans le trou.'),
        para('Rappel : <strong>porter</strong> = avoir sur soi (je porte un manteau). '
             '<strong>Mettre</strong> = l’action de s’habiller (je mets mon manteau).'),
    ]),

    ('3. Porter ou mettre ?', 'practice', [
        ins('📦 Deux cases. Lis la phrase, puis choisis le verbe.'),
        sort('fr-hw15-sort', [('porter — avoir sur soi', '👕'), ('mettre — l’action', '🤚')],
             [('je porte un manteau en hiver', 0), ('je mets mon manteau', 1),
              ('elle porte des lunettes', 0), ('il met ses chaussures', 1),
              ('nous portons un sac', 0), ('vous mettez votre écharpe', 1)]),
        test([('Je … des lunettes.', ['porte', 'mets', 'portes'], 0),
              ('Il … ses chaussures.', ['met', 'porte', 'mets'], 0),
              ('Nous … un sac.', ['portons', 'mettons', 'portez'], 0)]),
    ]),

    ('4. Le temps et les vêtements', 'practice', [
        ins('🗣️ Lis à voix haute : chaque phrase réutilise le temps de la leçon 16.'),
        quote(['Quand il fait froid, je porte un manteau et une écharpe.',
               'Quand il pleut, je prends un parapluie.',
               'Quand il fait chaud, je porte un t-shirt.',
               'Quand il neige, je porte des gants.']),
        rec(75),
        ins('✍️ Puis complète le tableau.'),
        table('fr-hw15-weather', 'Quel temps, quels vêtements ?',
              ['Le temps', 'Les vêtements'],
              [[weather, ('gap', clothes)] for weather, clothes in WEATHER_CLOTHES],
              hint='👆 Choisis les vêtements, puis pose-les dans le trou.'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis ta tenue en trois phrases.'),
        test([('une chemise …', ['blanche', 'blanc', 'blancs'], 0),
              ('des chaussures …', ['noires', 'noir', 'noirs'], 0),
              ('Nous … des gants.', ['portons', 'portez', 'portent'], 0),
              ('Il … son manteau.', ['met', 'porte', 'mets'], 0)]),
        essay('Écris trois phrases : ce que tu portes aujourd’hui, ce que tu portes en hiver, et '
              'la couleur de ton vêtement préféré. Exemple : « Aujourd’hui, je porte un t-shirt '
              'blanc. En hiver, je porte un manteau noir. Ma couleur préférée, c’est le bleu. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['la couleur après le nom : une chemise blanche, des chaussures noires ;',
                 'blanc → blanche, blancs, blanches ;',
                 '<strong>porter</strong> = avoir sur soi ; <strong>mettre</strong> = l’action ;',
                 'relier le temps et les vêtements : quand il pleut, je prends un parapluie.']),
        para('Prochaine étape : la nourriture — « je voudrais un café », « du pain », « de l’eau ».'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w5-hw', 'vetements-couleurs-et-porter', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 1
    return deck
