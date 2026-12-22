"""French A1 · Week 1 homework 3 — mon, ma, mes.

The third homework deck, and the one that follows lesson 3: the possessives, drilled on the eleven
family words of the lesson. The deck is built around the one decision the learner actually has to
make — is the noun masculine, feminine or plural — plus the trap that a feminine noun starting with a
vowel still takes « mon » (mon amie, not « ma amie »).

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-possessifs --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 1 · Devoir 3 — mon, ma, mes : à qui ?'
UNIT = 'Semaine 1 — Premier contact'

PHRASES = [
    ('mon père', '[mɔ̃ pɛʁ]', 'masculin'),
    ('ma mère', '[ma mɛʁ]', 'féminin'),
    ('mon frère', '[mɔ̃ fʁɛʁ]', 'masculin'),
    ('ma sœur', '[ma sœʁ]', 'féminin'),
    ('ma famille', '[ma famij]', 'féminin'),
    ('mes parents', '[mɛ paʁɑ̃]', 'pluriel'),
    ('mon amie', '[mɔ̃n ami]', 'féminin, mais voyelle : mon'),
]

SLIDES = [
    ('Devoir 3 : une seule question, trois réponses', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('Pour dire « à qui », le français regarde le <strong>nom</strong>, pas la personne : '
             '<strong>mon père</strong>, <strong>ma mère</strong>, <strong>mes parents</strong>. '
             'Trois formes, une seule question : le nom est-il masculin, féminin ou pluriel ?'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. La règle : mon, ma, mes.',
                 '2. Neuf groupes de mots à trier.',
                 '3. Le tableau à trous : l’article de chaque phrase.',
                 '4. Le piège : <strong>mon amie</strong>, pas « ma amie ».',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. La règle : mon, ma, mes', 'grammar', [
        para('<strong>mon</strong> + nom masculin : <em>mon père</em>, <em>mon frère</em>, <em>mon chien</em>.'),
        para('<strong>ma</strong> + nom féminin : <em>ma mère</em>, <em>ma sœur</em>, <em>ma famille</em>.'),
        para('<strong>mes</strong> + nom pluriel : <em>mes parents</em>, <em>mes frères</em>, <em>mes amis</em>.'),
        para('Le choix dépend du <strong>nom</strong>, pas de la personne qui parle : une femme dit '
             '<em>mon père</em>, un homme dit <em>ma mère</em>.'),
        test([('On dit …', ['mon père', 'ma père', 'mes père'], 0),
              ('On dit …', ['ma mère', 'mon mère', 'mes mère'], 0),
              ('On dit …', ['mes parents', 'mon parents', 'ma parents'], 0)]),
    ]),

    ('2. Neuf groupes : mon, ma ou mes ?', 'practice', [
        ins('📦 Trois cases. Lis le nom, puis choisis la case.'),
        sort('fr-hw3-sort', [('mon', '🔵'), ('ma', '🟠'), ('mes', '⚪')],
             [('père', 0), ('mère', 1), ('frère', 0), ('sœur', 1), ('fils', 0),
              ('fille', 1), ('chien', 0), ('famille', 1), ('parents', 2)]),
        ins('👀 Maintenant le tableau : remets la forme et la prononciation dans chaque trou.'),
        table('fr-hw3-table', 'Sept phrases, sept formes',
              ['Phrase', 'Prononciation', 'Pourquoi'],
              [[phrase, ('gap', ipa), why] for phrase, ipa, why in PHRASES],
              hint='👆 Choisis la prononciation, puis pose-la dans le trou.'),
        para('Trois mots seulement commencent par <strong>ma</strong> : <em>mère</em>, <em>sœur</em>, '
             '<em>famille</em>. Tous les autres noms de la leçon sont masculins ou pluriels.'),
    ]),

    ('3. Le piège : mon amie', 'grammar', [
        para('<em>Amie</em> est féminin, et pourtant on dit <strong>mon amie</strong> : devant une voyelle, '
             '<strong>ma</strong> devient <strong>mon</strong> pour éviter deux voyelles de suite.'),
        para('On écrit <strong>mon amie</strong>, <strong>mon école</strong>, <strong>mon adresse</strong> — '
             'même si les trois noms sont féminins.'),
        para('Et on entend le <strong>n</strong> : <em>mon amie</em> [mɔ̃n ami]. C’est la liaison.'),
        test([('On dit …', ['mon amie', 'ma amie', 'mes amie'], 0),
              ('« mon école » est …', ['féminin', 'masculin', 'pluriel'], 0),
              ('Dans « mon amie », on entend …', ['le n de mon', 'rien entre les deux mots', 'un t'], 0)]),
    ]),

    ('4. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Lis à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['mon père · ma mère · mon frère · ma sœur · ma famille · mes parents',
               'Voici ma famille : mon père, ma mère, mon frère et ma sœur.',
               'Mon frère a deux enfants : mon neveu et ma nièce.',
               'Mes parents ont un chien.']),
        para('Chaque groupe contient la forme et le nom : <em>mon père</em> [mɔ̃ pɛʁ], '
             '<em>ma famille</em> [ma famij], <em>mes parents</em> [mɛ paʁɑ̃].'),
        rec(60),
        ins('🔁 Réécoute-toi : est-ce que tu entends le <strong>n</strong> dans <em>mon amie</em> ?'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('Quelle forme va avec « famille » ?', ['ma', 'mon', 'mes'], 0),
              ('Quelle forme va avec « parents » ?', ['mes', 'mon', 'ma'], 0),
              ('Quelle forme va avec « frère » ?', ['mon', 'ma', 'mes'], 0),
              ('« … amie » : quelle forme ?', ['mon', 'ma', 'mes'], 0)]),
        essay('Écris trois phrases sur ta famille avec <strong>mon</strong>, <strong>ma</strong> et '
              '<strong>mes</strong>. Exemple : « Voici ma famille : mon père, ma mère et mes deux frères. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['<strong>mon</strong> + masculin — <em>mon père</em>, <em>mon frère</em>.',
                 '<strong>ma</strong> + féminin — <em>ma mère</em>, <em>ma famille</em>.',
                 '<strong>mes</strong> + pluriel — <em>mes parents</em>, <em>mes amis</em>.',
                 'devant une voyelle, <strong>ma</strong> devient <strong>mon</strong> — <em>mon amie</em> [mɔ̃n ami].']),
        para('Prochaine étape : les nombres de la leçon 4, avec les prix et les âges.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w1-hw', 'possessifs-mon-ma-mes', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 4
    return deck
