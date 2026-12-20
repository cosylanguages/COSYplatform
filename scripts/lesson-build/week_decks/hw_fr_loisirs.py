"""French A1 · Week 3 homework 4 — les loisirs : aimer, jouer à, faire de.

Follows lesson 12 (week 3, « Qu'est-ce que tu fais pendant ton temps libre ? »). The lesson teaches
twelve activities; the grammar behind them is three verbs a learner mixes up — aimer + infinitive
(pleasure), savoir + infinitive (ability), and the jouer à / faire de split for sport.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-loisirs --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 3 · Devoir 4 — les loisirs : j’aime, je sais, je joue'
UNIT = 'Semaine 3 — La maison et la journée'

VERBS = [
    ('j’aime', 'nager', 'le plaisir'),
    ('je sais', 'nager', 'la capacité'),
    ('je joue', 'au football', 'un sport avec un ballon'),
    ('je fais', 'du sport', 'une activité, sans ballon'),
    ('je joue', 'aux jeux vidéo', 'avec une manette'),
    ('je fais', 'de la photo', 'avec un appareil'),
]

SLIDES = [
    ('Devoir 4 : trois verbes pour les loisirs', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Pour parler de ses loisirs, le français a trois verbes et une règle de contraction : '
             '<strong>j’aime</strong> nager (plaisir), <strong>je sais</strong> nager (capacité), '
             '<strong>je joue au</strong> football mais <strong>je fais du</strong> sport.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. <strong>aimer</strong> et <strong>savoir</strong> + infinitif.',
                 '2. <strong>jouer à</strong> ou <strong>faire de</strong> ?',
                 '3. Le tri : le plaisir ou la capacité ?',
                 '4. Le tableau à trous : six phrases.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. aimer et savoir + infinitif', 'grammar', [
        para('<strong>J’aime</strong> + infinitif = le plaisir : <em>j’aime nager</em>, '
             '<em>j’aime lire</em>, <em>j’aime danser</em>.'),
        para('<strong>Je sais</strong> + infinitif = la capacité : <em>je sais nager</em> '
             '(je peux le faire), <em>je ne sais pas dessiner</em>.'),
        para('Le deuxième verbe reste à l’<strong>infinitif</strong> : on ne dit pas « j’aime je nage ».'),
        test([('On dit …', ['J’aime nager.', 'J’aime je nage.', 'J’aime je nage pas.'], 0),
              ('« je sais nager » veut dire …', ['je peux nager', 'j’aime nager', 'je nage mal'], 0),
              ('On dit …', ['Je ne sais pas dessiner.', 'Je ne sais pas je dessine.', 'Je sais pas dessiner pas.'], 0)]),
    ]),

    ('2. jouer à ou faire de ?', 'grammar', [
        para('<strong>jouer à</strong> + un sport ou un jeu : <em>je joue au football</em>, '
             '<em>je joue aux jeux vidéo</em>, <em>je joue au tennis</em>.'),
        para('<strong>faire de</strong> + une activité : <em>je fais du sport</em>, '
             '<em>je fais de la photo</em>, <em>je fais du vélo</em>.'),
        para('Les contractions : <strong>à + le = au</strong>, <strong>à + les = aux</strong>, '
             '<strong>de + le = du</strong>, <strong>de + la = de la</strong>.'),
        test([('On dit …', ['Je joue au football.', 'Je joue le football.', 'Je fais au football.'], 0),
              ('On dit …', ['Je fais du sport.', 'Je fais le sport.', 'Je joue du sport.'], 0),
              ('« jouer » + « les jeux vidéo » donne …', ['je joue aux jeux vidéo', 'je joue à les jeux vidéo', 'je joue des jeux vidéo'], 0)]),
    ]),

    ('3. Le tri : le plaisir ou la capacité ?', 'practice', [
        ins('📦 Deux cases : une phrase qui dit ce que tu <strong>aimes</strong>, une phrase qui dit '
            'ce que tu <strong>sais faire</strong>.'),
        sort('fr-hw8-sort', [('j’aime', '🔵'), ('je sais', '🟠')],
             [('J’aime danser.', 0), ('J’aime écouter de la musique.', 0), ('J’aime voyager.', 0),
              ('Je sais nager.', 1), ('Je sais dessiner.', 1), ('Je sais chanter.', 1)]),
        ins('👀 Maintenant le tableau : remets le verbe et la contraction.'),
        table('fr-hw8-table', 'Six phrases, six formes',
              ['Sujet', 'Suite de la phrase', 'Pourquoi'],
              [[subject, ('gap', rest), why] for subject, rest, why in VERBS],
              hint='👆 Choisis la suite, puis pose-la dans le trou.'),
    ]),

    ('4. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Lis à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['Pendant mon temps libre, j’aime lire et écouter de la musique.',
               'Je joue au football le samedi.',
               'Je fais de la photo avec mon téléphone.',
               'Je sais nager, mais je ne sais pas danser.']),
        para('Écoute les contractions : <em>au</em> football [o], <em>du</em> sport [dy], '
             '<em>aux</em> jeux vidéo [o].'),
        rec(60),
        ins('🔁 Réécoute-toi : as-tu dit « je joue le football » ? Il faut « au ».'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('On dit …', ['J’aime lire.', 'J’aime je lis.', 'J’aime le lire.'], 0),
              ('« Je sais nager » parle de …', ['capacité', 'plaisir', 'goût'], 0),
              ('On dit …', ['Je fais de la photo.', 'Je joue de la photo.', 'Je fais la photo.'], 0),
              ('« jouer » + « le tennis » donne …', ['je joue au tennis', 'je joue le tennis', 'je joue à le tennis'], 0)]),
        essay('Écris trois phrases sur tes loisirs : une avec <strong>j’aime</strong>, une avec '
              '<strong>je sais</strong>, une avec <strong>je joue</strong> ou <strong>je fais</strong>.'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>j’aime</strong> + infinitif — le plaisir ;',
                 '<strong>je sais</strong> + infinitif — la capacité ;',
                 '<strong>jouer à</strong> + sport ou jeu — <em>je joue au football, aux jeux vidéo</em> ;',
                 '<strong>faire de</strong> + activité — <em>je fais du sport, de la photo</em>.']),
        para('Semaine 3 terminée : la routine, le logement, les meubles et les loisirs.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w3-hw', 'loisirs-aimer-jouer-faire', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 4
    return deck
