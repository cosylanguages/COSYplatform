"""French A1 · Week 1 homework 2 — the elision and the mute e.

The second homework deck, and the one that follows lesson 2: the eight people of the lesson
(l'homme, l'étudiant, le garçon, la fille …) carry both rules. Every word is one the learner has
already met in class; nothing here is new vocabulary.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-elision --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 1 · Devoir 2 — L’élision et le e muet'
UNIT = 'Semaine 1 — Premier contact'

WORDS = [
    ("l'homme", "[lɔm]", 'élision devant un h muet'),
    ("l'étudiant", '[letydjɑ̃]', 'élision devant une voyelle'),
    ("l'étudiante", '[letydjɑ̃t]', 'élision, et le t du féminin s’entend'),
    ('le garçon', '[lə ɡaʁsɔ̃]', 'pas d’élision : consonne'),
    ('la fille', '[la fij]', 'pas d’élision ; le -lle = [j]'),
    ('la femme', '[la fam]', 'le e se lit [a] — le piège'),
    ('le professeur', '[lə pʁɔfɛsœʁ]', 'pas d’élision ; -eur = [œʁ]'),
    ('la professeure', '[la pʁɔfɛsœʁ]', 'le -e final ne s’entend pas'),
]

SLIDES = [
    ('Devoir 2 : deux règles, huit mots', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('<strong>l’homme</strong>, pas « le homme » ; <strong>la fille</strong> [la fij], pas « la fill-e ». '
             'Deux règles expliquent tout : l’<strong>élision</strong> et le <strong>e muet</strong>.'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. La règle de l’élision.',
                 '2. Huit mots à trier : <strong>l’</strong> ou <strong>le / la</strong> ?',
                 '3. Le tableau à trous : la prononciation de chaque mot.',
                 '4. Le e muet et son piège : <em>femme</em>.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. L’élision : une voyelle qui tombe', 'grammar', [
        para('<strong>le</strong> et <strong>la</strong> perdent leur voyelle devant une voyelle ou un '
             '<strong>h</strong> muet, et prennent une apostrophe : <em>le + homme → l’homme</em>, '
             '<em>la + étudiante → l’étudiante</em>.'),
        para('Devant une consonne, rien ne tombe : <em>le garçon</em>, <em>la fille</em>, <em>la femme</em>. '
             'C’est pour cela qu’on dit <em>le garçon</em> mais <em>l’homme</em>.'),
        para('Les mêmes mots se collent de la même façon : <em>je + aime → j’aime</em>, '
             '<em>ce + est → c’est</em>, <em>que + il → qu’il</em>.'),
        quote(['le + homme  →  l’homme', 'la + étudiante  →  l’étudiante',
               'le + garçon  →  le garçon  (consonne : rien ne tombe)']),
        test([('On dit …', ["l’homme", 'le homme', 'la homme'], 0),
              ('On dit …', ['le garçon', "l’garçon", 'la garçon'], 0),
              ('« ce » + « est » donne …', ["c’est", 'ce est', 'c’est pas'], 0)]),
    ]),

    ('2. Huit mots : l’ ou le / la ?', 'practice', [
        ins('📦 Deux cases : <strong>l’</strong> (la voyelle tombe) et <strong>le / la</strong> (rien ne tombe).'),
        sort('fr-hw2-sort', [("l’", '🔵'), ('le / la', '🟠')],
             [("l’homme", 0), ("l’étudiant", 0), ("l’étudiante", 0),
              ('le garçon', 1), ('la fille', 1), ('la femme', 1),
              ('le professeur', 1), ('la professeure', 1)]),
        ins('👀 Maintenant le tableau : remets la prononciation dans chaque trou.'),
        table('fr-hw2-table', 'Huit mots, huit prononciations',
              ['Mot', 'Prononciation', 'Pourquoi'],
              [[word, ('gap', ipa), why] for word, ipa, why in WORDS],
              hint='👆 Choisis la prononciation, puis pose-la dans le trou.'),
        para('Regarde la colonne « Pourquoi » : trois mots commencent par <strong>l’</strong>, '
             'cinq gardent <strong>le</strong> ou <strong>la</strong>.'),
    ]),

    ('3. Le e muet : il ne s’entend pas', 'pronunciation', [
        para('Un <strong>e</strong> à la fin d’un mot ne s’entend pas : <em>fille</em> [fij], '
             '<em>professeure</em> [pʁɔfɛsœʁ]. Le féminin sonne exactement comme le masculin '
             '<em>professeur</em>.'),
        para('Le <strong>-e</strong> de <em>étudiante</em> ne s’entend pas non plus, mais le <strong>t</strong> '
             'qui le précède, oui : [letydjɑ̃t]. C’est le <strong>t</strong> qui marque le féminin, pas le e.'),
        para('<strong>Le piège.</strong> Dans <em>femme</em>, le <strong>e</strong> n’est pas muet : il se lit '
             '[a]. <em>la femme</em> [la fam] — pas « la fèm », pas « la fam-e ».'),
        quote(['la fille — [la fij]', 'la femme — [la fam]', 'la professeure — [la pʁɔfɛsœʁ]',
               "l’étudiante — [letydjɑ̃t] : le t s’entend"]),
        ins('🎧 Écoute. 🔁 Répète. Tous les mots viennent de la leçon.'),
        test([('Dans « fille », le -lle se lit …', ['[j]', '[l]', '[lj]'], 0),
              ('Dans « femme », le e se lit …', ['[a]', 'muet', '[e]'], 0),
              ('« professeur » et « professeure » …', ['se prononcent pareil', 'diffèrent par le e final', 'diffèrent par le r'], 0),
              ('Dans « étudiante », on entend …', ['le t', 'le e', 'ni l’un ni l’autre'], 0)]),
        rec(45),
    ]),

    ('4. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Lis à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['l’homme · l’étudiant · l’étudiante · le garçon · la fille · la femme',
               'Qui est-ce ? — C’est l’étudiant.',
               'Qui est-ce ? — C’est la professeure.',
               'C’est l’homme ou la femme ? — C’est la femme.']),
        para('Chaque phrase contient une élision ou un e muet : <em>l’étudiant</em>, <em>la professeure</em>, '
             '<em>la femme</em> [la fam].'),
        rec(60),
        ins('🔁 Réécoute-toi : est-ce que tu entends un « e » à la fin de <em>fille</em> ? Il ne doit pas y en avoir.'),
    ]),

    ('5. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('Quel mot commence par « l’ » ?', ['l’étudiant', 'le garçon', 'la fille'], 0),
              ('Quel mot garde « la » ?', ['la femme', 'l’homme', 'l’étudiante'], 0),
              ('« l’homme » se prononce …', ['[lɔm]', '[lə ɔm]', '[lom]'], 0),
              ('Quel mot a un e qui se lit [a] ?', ['la femme', 'la fille', 'la professeure'], 0)]),
        essay('Écris trois phrases avec une personne de la leçon. '
              'Exemple : « C’est l’étudiant, et voici la professeure. »'),
    ]),

    ('6. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['élision : <strong>le / la + voyelle ou h muet → l’</strong> — <em>l’homme</em>, <em>l’étudiante</em>.',
                 'pas d’élision devant une consonne — <em>le garçon</em>, <em>la fille</em>.',
                 'le <strong>e</strong> final ne s’entend pas — <em>fille</em> [fij], <em>professeure</em> [pʁɔfɛsœʁ].',
                 'le piège : dans <em>femme</em>, le e se lit [a] — [la fam].']),
        para('Prochaine étape : les articles définis et indéfinis de la leçon 1, revus avec ces huit mots.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w1-hw', 'elision-e-muet', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 2
    return deck
