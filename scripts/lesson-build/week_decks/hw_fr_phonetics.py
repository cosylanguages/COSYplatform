"""French A1 · Week 1 homework — phonetics: ou [u] and u [y].

The first homework deck. It is written for a learner alone at home: every instruction says what to
do without a teacher, the self-checks give the answer, and the recording is the hand-in. It only uses
the six words the teacher asked for (vous, menu, jour, université, bijouterie, lune) plus the pairs
that make the contrast audible.

    python3 scripts/lesson-build/build_homework_decks.py --deck hw-fr-phonetics-ou-u --write
"""
from week_decks.common import Deck, essay, ins, bullets, para, quote, rec, sort, table, test

LANG = 'fr'

TITLE = 'Semaine 1 · Devoir — Phonétique : ou [u] et u [y]'
UNIT = 'Semaine 1 — Premier contact'

WORDS = [
    ('vous', '[vu]', 'ou = [u]'),
    ('jour', '[ʒuʁ]', 'ou = [u], le r final s’entend'),
    ('bijouterie', '[biʒutʁi]', 'ou = [u], le e de -te- tombe'),
    ('menu', '[məny]', 'le u final = [y]'),
    ('université', '[ynivɛʁsite]', 'u initial = [y]'),
    ('lune', '[lyn]', 'u = [y]'),
]

SLIDES = [
    ('Devoir : deux voyelles qui se ressemblent', 'warm-up', [
        ins('🏠 Devoir — tu travailles seul, sans professeur. Compte 20 minutes.'),
        para('<strong>ou</strong> et <strong>u</strong> s’écrivent presque pareil et ne sonnent pas du tout pareil : '
             '<strong>vous</strong> [vu] · <strong>menu</strong> [məny].'),
        ins('📋 Ce que tu vas faire'),
        bullets(['1. La recette des deux sons.',
                 '2. Six mots à trier, puis à transcrire.',
                 '3. Cinq paires minimales à écouter et à répéter.',
                 '4. Le piège : <strong>ou</strong> + voyelle.',
                 '5. Tu t’enregistres — c’est ce que tu envoies au professeur.',
                 '6. Tu vérifies ce que tu sais.']),
        ins('🔁 Tu peux répéter chaque étape autant de fois que tu veux. Rien n’est chronométré.'),
    ]),

    ('1. La recette : deux bouches, deux sons', 'pronunciation', [
        para('<strong>u</strong> = [y]. Dis <strong>i</strong> (comme dans <em>midi</em>), puis arrondis les lèvres '
             'sans bouger la langue : elle reste devant, contre les dents du bas.'),
        para('<strong>ou</strong> = [u]. Arrondis les lèvres et recule la langue, comme pour souffler une bougie. '
             'Le son vient du fond de la bouche.'),
        para('Les lèvres sont les mêmes dans les deux cas. Seule la langue change : '
             '<strong>devant = [y]</strong>, <strong>derrière = [u]</strong>.'),
        quote(['i [i]  →  arrondis les lèvres  →  u [y]',
               'souffle une bougie, langue en arrière  →  ou [u]']),
        ins('🎧 Dis trois fois, lentement : i — u — ou. Regarde tes lèvres dans un miroir.'),
        test([('La langue est devant et les lèvres sont rondes : c’est …', ['le [y] de « u »', 'le [u] de « ou »', 'le [i] de « i »'], 0),
              ('Pour le [u] de « ou », la langue est …', ['derrière', 'devant', 'entre les dents'], 0),
              ('Les lèvres de [y] et de [u] sont …', ['les mêmes : rondes', 'étirées pour [y]', 'grandes ouvertes pour [u]'], 0)]),
        rec(30),
    ]),

    ('2. Six mots : trie, puis transcris', 'practice', [
        ins('📦 Deux cases : <strong>ou [u]</strong> et <strong>u [y]</strong>. Mets chaque mot dans sa case.'),
        sort('fr-hw1-sort', [('ou [u]', '🔵'), ('u [y]', '🟠')],
             [('vous', 0), ('jour', 0), ('bijouterie', 0), ('menu', 1), ('université', 1), ('lune', 1)]),
        ins('👀 Maintenant le tableau : remets la prononciation dans chaque trou.'),
        table('fr-hw1-table', 'Six mots, deux sons',
              ['Mot', 'Prononciation', 'Pourquoi'],
              [[word, ('gap', ipa), why] for word, ipa, why in WORDS],
              hint='👆 Choisis la prononciation, puis pose-la dans le trou.'),
        para('Deux mots, deux gestes : <strong>vous</strong> [vu] finit la langue derrière, '
             '<strong>menu</strong> [məny] finit la langue devant.'),
    ]),

    ('3. Cinq paires minimales', 'pronunciation', [
        ins('👂 Une seule chose change entre les deux mots : la langue. Écoute, puis répète.'),
        quote(['vous [vu]  —  vu [vy]',
               'roue [ʁu]  —  rue [ʁy]',
               'tout [tu]  —  tu [ty]',
               'dessous [dəsu]  —  dessus [dəsy]',
               'mou [mu]  —  mue [my]']),
        para('<strong>vous</strong> = you (poli) · <strong>vu</strong> = seen. '
             '<strong>tout</strong> = everything · <strong>tu</strong> = you (familière).'),
        test([('Dans « vu », la voyelle est …', ['[y]', '[u]', '[i]'], 0),
              ('« dessus » rime avec …', ['« tu » [ty]', '« tout » [tu]', '« vous » [vu]'], 0),
              ('« roue » et « rue » diffèrent par …', ['la langue, pas les lèvres', 'les lèvres', 'le nombre de syllabes'], 0)]),
        rec(45),
    ]),

    ('4. Le piège : ou + voyelle', 'grammar', [
        para('<strong>ou</strong> devant une voyelle devient <strong>[w]</strong> : '
             '<em>oui</em> [wi], <em>jouer</em> [ʒwe], <em>trois</em> [tʁwa]. La bouche glisse vers la voyelle suivante.'),
        para('Devant une consonne ou à la fin du mot, <strong>ou</strong> reste <strong>[u]</strong> : '
             '<em>vous</em> [vu], <em>jour</em> [ʒuʁ], <em>bijouterie</em> [biʒutʁi].'),
        para('Et deux <strong>e</strong> muets tombent : <em>bijouterie</em> se dit [biʒutʁi] — trois syllabes, '
             'pas « bi-jou-te-rie ». Dans <em>menu</em> [məny], le <strong>u</strong> final, lui, s’entend.'),
        test([('« oui » commence par …', ['[w]', '[u]', '[y]'], 0),
              ('« bijouterie » a …', ['trois syllabes : bi-jou-trie', 'quatre syllabes', 'deux syllabes'], 0),
              ('Dans « vous », « ou » se lit …', ['[u]', '[w]', '[y]'], 0)]),
    ]),

    ('5. À toi : lis et enregistre', 'practice', [
        ins('🗣️ Lis à voix haute. D’abord doucement, puis à vitesse normale.'),
        quote(['vous · menu · jour · université · bijouterie · lune',
               'Vous avez un menu ?',
               'Le jour de l’université, on va à la bijouterie.',
               'Un menu, s’il vous plaît.']),
        para('« Vous avez un menu ? » contient les deux sons : <strong>vous</strong> [vu] et <strong>menu</strong> [məny].'),
        rec(60),
        ins('🔁 Réécoute-toi : les lèvres restent-elles rondes du début à la fin ?'),
    ]),

    ('6. Vérifie', 'freer-practice', [
        ins('✅ Quatre questions, puis trois phrases à écrire.'),
        test([('Quel mot contient [y] ?', ['lune', 'vous', 'jour'], 0),
              ('Quel mot contient [u] ?', ['bijouterie', 'menu', 'université'], 0),
              ('« université » commence par …', ['[y]', '[u]', '[ju]'], 0),
              ('Dans « menu », le u final se prononce …', ['[y]', 'pas du tout', '[u]'], 0)]),
        essay('Écris trois phrases avec un mot en [y] et un mot en [u]. '
              'Exemple : « Le menu de l’université est sur la table. »'),
    ]),

    ('7. La fin', 'wrap-up', [
        ins('✅ Maintenant tu sais :'),
        bullets(['[y] : langue devant, lèvres rondes — <em>u</em>, <em>menu</em>, <em>lune</em>.',
                 '[u] : langue derrière, lèvres rondes — <em>ou</em>, <em>vous</em>, <em>jour</em>.',
                 '[w] : <strong>ou</strong> + voyelle — <em>oui</em>, <em>jouer</em>, <em>trois</em>.',
                 'les <strong>e</strong> muets tombent — <em>bijouterie</em> [biʒutʁi].']),
        para('Prochaine étape : le son [ø] de <em>deux</em> et de <em>menu</em>.'),
        ins('🏠 Devoir terminé. Envoie ton enregistrement au professeur.'),
    ]),
]


def build(lang=LANG):
    deck = Deck(lang, 'w1-hw', 'phonetique-ou-u', TITLE, UNIT, SLIDES)
    deck.homework = True
    deck.homework_order = 1
    return deck
