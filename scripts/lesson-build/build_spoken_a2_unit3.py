#!/usr/bin/env python3
"""Build the seven A2 Unit 3 opinion and discussion lessons."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-a2"
UNIT3 = "Unit 3. Opinions, Preferences & Discussion"
WRITE = "--write" in sys.argv

spec = importlib.util.spec_from_file_location(
    "a2_builder", ROOT / "scripts" / "lesson-build" / "build_spoken_a2_unit1_topics.py"
)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)

LESSONS = [
    {
        "id": "en-spoken-a2-giving-reasons-and-justifications",
        "title": "Giving Reasons & Justifications",
        "duration": 60,
        "canDo": "I can state my opinion and support it with clear reasons.",
        "objectives": [
            "give opinions with In my view and Personally, I think",
            "link reasons with because, so and that's why",
            "support a choice with three reasons"
        ],
        "materials": "City/country picture cards, a reasons chart, a shared notes sheet and a voice recorder.",
        "assessment": "The learner chooses city or country life and gives three reasons. Evidence: recorded debate and teacher observation of causal connectors.",
        "prior": "Recycles comparisons and lifestyle vocabulary from Unit 2.",
        "next": "Lesson 45 moves to agreement and polite disagreement.",
        "vocab": ["opinion", "reason", "preference", "mainly", "believe", "choice", "lifestyle"],
        "grammar": [
            ("conjunctions", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/conjunctions.html"),
        ],
        "phonetics": "Stress the opinion and cause: In MY view... . THAT'S why... . MAIN-ly because... . PER-sonally, I think... .",
        "warmup": "Would you rather live in the city or the countryside? Why?",
        "warmup_placeholder": "I would rather live in ... because ... .",
        "retrieval": [
            "What do you like about your town?",
            "What is the biggest advantage of city life?",
            "What is the biggest advantage of country life?",
            "What would you change about where you live?",
            "Is life better now than in the past? Why?"
        ],
        "chunks": [
            "In my view, ...",
            "Personally, I think ...",
            "because ...",
            "That's why ...",
            "mainly because ...",
            "For example, ..."
        ],
        "chunk_questions": [
            "Which do you prefer: city or country?",
            "Why do you think that?",
            "What is your main reason?",
            "Can you give an example?",
            "What is the disadvantage?"
        ],
        "chunk_test": ("Which phrase introduces a reason?", ["In my view...", "That's why...", "Personally..."]),
        "chunk_input": "One opinion: ...",
        "pron_lines": ["In MY view...", "THAT'S why...", "MAIN-ly because...", "PER-sonally, I think..."],
        "pron_test": ("Which word is strongest in 'That's why I prefer the city'?", ["That's", "why", "city"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-conjunctions", "I prefer the city because there are more jobs.\nThe city is convenient, so I live here.\nThat's why I don't want to move."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I prefer the city because there are more jobs.", "I prefer the city because of there are more jobs.", "I prefer the city so there are more jobs."]),
        "grammar_input": "Write your opinion: In my view, ... because ... .",
        "dialogue": "A: Would you rather live in the city or the countryside?\nB: In my view, the city is better for young people.\nA: Why?\nB: Mainly because there are more jobs and things to do. That's why I moved here.\nA: But it's noisy and expensive.\nB: That's true. Personally, I think the advantages are bigger.",
        "comp_tests": [
            ("What does B prefer?", ["The city", "The countryside", "A small town"]),
            ("What is B's main reason?", ["More jobs and things to do", "Cheaper housing", "Quiet streets"]),
        ],
        "comp_input": "What disadvantage does A mention? ...",
        "task_bullets": [
            "Choose city or country life.",
            "Give three reasons with because, so and that's why.",
            "Give one example for each reason.",
            "Answer one disagreement from your partner."
        ],
        "task_input": "In my view, ... because ... . That's why ... .",
        "errors": ["In my view I think...", "because of I like it.", "That's why because I moved.", "Personally I am think..."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one disadvantage and one comparison.",
        "adapt": ["Easier: give one reason.", "Harder: defend the opposite view for one minute.", "Group: choice debate with two teams."],
        "adapt_input": "One extra reason I will add: ...",
        "review": "Review: which reason was strongest? Which connector was clearest?",
        "homework_text": "Record a two-minute opinion. Choose city or country life and give three reasons.",
        "closing": "Close: say one thing that makes your choice better."
    },
    {
        "id": "en-spoken-a2-expressing-agreement-and-polite-disagreement",
        "title": "Expressing Agreement & Polite Disagreement",
        "duration": 60,
        "canDo": "I can agree warmly and disagree politely.",
        "objectives": [
            "agree with I agree entirely and That's true",
            "disagree softly with I'm not so sure and I see what you mean, but...",
            "use on the other hand and fair point"
        ],
        "materials": "Debate cards, agreement/disagreement cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner agrees twice and disagrees twice politely in a short debate. Evidence: recorded debate and teacher observation of diplomatic language.",
        "prior": "Recycles opinion and reason language from Lesson 44.",
        "next": "Lesson 46 moves to recommendations.",
        "vocab": ["exactly", "fair point", "disagree", "perspective", "on the other hand", "agree"],
        "grammar": [
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Soften the disagreement: I'm not SO sure... . I see what you MEAN, but... . On the OTH-er hand... . FAIR point.",
        "warmup": "Do you find it easy or difficult to disagree politely? Why?",
        "warmup_placeholder": "I find it ... because ... .",
        "retrieval": [
            "What topics do people disagree about?",
            "How do you disagree with a friend?",
            "Do you prefer ebooks or print books?",
            "Is social media good or bad?",
            "How do you end a disagreement?"
        ],
        "chunks": [
            "I agree entirely.",
            "That's true.",
            "I'm not so sure.",
            "I see what you mean, but ...",
            "On the other hand, ...",
            "Fair point."
        ],
        "chunk_questions": [
            "Do you agree?",
            "What do you think about ebooks?",
            "Why do you disagree?",
            "Can you see the other side?",
            "What is your perspective?"
        ],
        "chunk_test": ("Which phrase disagrees politely?", ["I agree entirely.", "I'm not so sure.", "That's true."]),
        "chunk_input": "One polite disagreement: ...",
        "pron_lines": ["I'm not SO sure.", "I see what you MEAN, but...", "On the OTH-er hand...", "FAIR point."],
        "pron_test": ("Which word is strongest in 'I'm not so sure'?", ["not", "so", "sure"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-question-forms", "Do you agree with that?\nWhat do you think about ebooks?\nCan you see the other side?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I am not agree.", "I don't agree.", "I not agree."]),
        "grammar_input": "Write a polite disagreement: I see what you mean, but ... .",
        "dialogue": "A: I think ebooks are better than print books.\nB: I agree entirely. They're cheaper and easier to carry.\nA: But many people prefer the feel of paper.\nB: That's true. On the other hand, ebooks are better for travel.\nA: Fair point, but I'm not so sure about the screen.\nB: I see what you mean, but you can change the light.",
        "comp_tests": [
            ("What does B agree with?", ["Ebooks are cheaper and easier", "Print books are better", "Reading is boring"]),
            ("How does B disagree about the screen?", ["I see what you mean, but...", "You are wrong.", "I don't know."]),
        ],
        "comp_input": "What does B say about the light? ...",
        "task_bullets": [
            "Choose a mild debate topic.",
            "Agree twice and disagree twice politely.",
            "Use on the other hand and fair point.",
            "End with one point you both accept."
        ],
        "task_input": "I agree that ... . However, I'm not so sure ... .",
        "errors": ["I am not agree.", "I disagree you.", "I see what you mean but...", "On other hand..."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one concession and one question.",
        "adapt": ["Easier: agree or disagree with one sentence.", "Harder: debate a topic you feel strongly about.", "Group: friendly debate with two teams."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which disagreement sounded most polite? Which phrase will you reuse?",
        "homework_text": "Record a two-minute friendly debate. Agree twice and disagree twice politely.",
        "closing": "Close: say one phrase that keeps a disagreement friendly."
    },
    {
        "id": "en-spoken-a2-recommending-movies-books-and-restaurants",
        "title": "Recommending Movies, Books & Restaurants",
        "duration": 60,
        "canDo": "I can recommend a film, book or restaurant and explain why.",
        "objectives": [
            "recommend with You should definitely and I highly recommend",
            "describe with relative clauses: a film which, an actor who",
            "give reasons and a warning"
        ],
        "materials": "Film/book/restaurant cards, recommendation prompts, a shared notes sheet and a voice recorder.",
        "assessment": "The learner recommends one film, book or restaurant and answers three questions. Evidence: recorded recommendation and teacher observation of relative clauses.",
        "prior": "Recycles agreement and opinion language from Lessons 44–45.",
        "next": "Lesson 47 moves to past and present habits.",
        "vocab": ["plot", "worth seeing", "atmosphere", "character", "highly recommend", "review"],
        "grammar": [
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Stress the recommendation: You should DEF-initely see it. It's WORTH seeing. I HIGHLY recommend it. The AT-mosphere is great.",
        "warmup": "What is the last film, book or restaurant you really enjoyed? Why?",
        "warmup_placeholder": "The last ... I enjoyed was ... . I liked it because ... .",
        "retrieval": [
            "What kind of films do you like?",
            "Who is your favourite actor?",
            "What makes a good restaurant?",
            "Do you read reviews before you go?",
            "What would you recommend to a visitor?"
        ],
        "chunks": [
            "You should definitely ...",
            "It's worth seeing.",
            "It's a film which ...",
            "He's an actor who ...",
            "The atmosphere is ...",
            "I highly recommend ..."
        ],
        "chunk_questions": [
            "What would you recommend?",
            "Why is it worth seeing?",
            "What is the plot about?",
            "Who is in it?",
            "What is the atmosphere like?"
        ],
        "chunk_test": ("Which sentence describes a film?", ["It's a film which makes you think.", "I saw it yesterday.", "You should watch it."]),
        "chunk_input": "One recommendation: ...",
        "pron_lines": ["You should DEF-initely see it.", "It's WORTH seeing.", "I HIGHLY recommend it.", "The AT-mosphere is great."],
        "pron_test": ("Which word is strongest in 'I highly recommend it'?", ["highly", "recommend", "it"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-have-to-must-mustnt", "You should definitely see it.\nYou ought to try the pasta.\nYou mustn't miss the ending."),
            ("en-a2-question-forms", "It's a film which makes you think.\nShe's an actor who plays the mother.\nWhat kind of film do you like?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["It's a film who makes you think.", "It's a film which makes you think.", "It's a film what makes you think."]),
        "grammar_input": "Write a recommendation: It's a ... which ... .",
        "dialogue": "A: Can you recommend a film for tonight?\nB: You should definitely see 'The Lunchbox'. It's a film which makes you think.\nA: What's the plot?\nB: A lonely man and a woman exchange letters through a lunchbox. It's warm and funny.\nA: Is it worth seeing at the cinema?\nB: Yes, but the atmosphere at home is fine too.",
        "comp_tests": [
            ("What does B recommend?", ["A film", "A book", "A restaurant"]),
            ("What is the film about?", ["Letters exchanged through a lunchbox", "A family holiday", "A famous actor"]),
        ],
        "comp_input": "Is it worth seeing at the cinema? ...",
        "task_bullets": [
            "Recommend one film, book or restaurant.",
            "Use two relative clauses.",
            "Give two reasons and one warning.",
            "Answer three questions from your partner."
        ],
        "task_input": "I highly recommend ... . It's a ... which ... .",
        "errors": ["You should definitely to see it.", "It's a film who...", "I recommend you to see it.", "It's worth to see."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one comparison with another film or restaurant.",
        "adapt": ["Easier: recommend one thing with two reasons.", "Harder: recommend three options for different people.", "Group: culture guide exchange."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which recommendation was most persuasive? Which relative clause was correct?",
        "homework_text": "Record a two-minute recommendation. Recommend one film, book or restaurant with two reasons.",
        "closing": "Close: recommend one thing everyone should try."
    },
    {
        "id": "en-spoken-a2-comparing-habits-and-lifestyles",
        "title": "Comparing Habits & Lifestyles",
        "duration": 60,
        "canDo": "I can compare my past and present habits.",
        "objectives": [
            "use used to + infinitive for past habits",
            "contrast with whereas and while",
            "describe lifestyle changes"
        ],
        "materials": "Then/now picture cards, a lifestyle interview sheet, a shared notes sheet and a voice recorder.",
        "assessment": "The learner compares three past habits with present habits. Evidence: recorded interview and teacher observation of used to and contrast connectors.",
        "prior": "Recycles routines from A2 Unit 1 and comparisons from Lesson 44.",
        "next": "Lesson 48 reviews the unit with a group discussion.",
        "vocab": ["lifestyle", "habit", "nowadays", "in the past", "change", "routine"],
        "grammar": [
            ("used-to", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/used-to.html"),
            ("prepositions-place", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/prepositions-place.html"),
        ],
        "phonetics": "Link and stress: I USED to /ˈjuːstə/ play outside. NOWadays I stay in. WHERE-as... . In the PAST... .",
        "warmup": "What did you use to do as a child that you don't do now?",
        "warmup_placeholder": "I used to ... , but now I ... .",
        "retrieval": [
            "What was your daily routine ten years ago?",
            "What did you use to eat as a child?",
            "Where did you use to play?",
            "How has your lifestyle changed?",
            "What do you do now that you didn't use to do?"
        ],
        "chunks": [
            "I used to ...",
            "Nowadays, ...",
            "In the past, ...",
            "Whereas ...",
            "While ...",
            "Things have changed."
        ],
        "chunk_questions": [
            "What did you use to do?",
            "What do you do now?",
            "How has your routine changed?",
            "What is different about your lifestyle?",
            "Do you prefer your life now?"
        ],
        "chunk_test": ("Which sentence describes a past habit?", ["I play outside.", "I used to play outside.", "I'm playing outside."]),
        "chunk_input": "One past habit: ...",
        "pron_lines": ["I USED to play outside.", "NOWadays I stay in.", "WHERE-as...", "In the PAST... ."],
        "pron_test": ("Which word is strongest in 'I used to play outside'?", ["used", "play", "outside"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-used-to", "I used to play outside every day.\nI didn't use to have a phone.\nDid you use to walk to school?"),
            ("en-a1-prepositions-place", "I used to play in the park.\nNow I work at home.\nWe met at a café near the station."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I used to playing outside.", "I used to play outside.", "I use to played outside."]),
        "grammar_input": "Write a past habit: I used to ... .",
        "dialogue": "A: What did you use to do as a child?\nB: I used to play outside every day. Nowadays I spend more time online.\nA: What else has changed?\nB: I used to walk everywhere, whereas now I take the bus.\nA: Do you prefer your life now?\nB: In some ways, yes. But I miss the free time.",
        "comp_tests": [
            ("What did B use to do?", ["Play outside", "Study all day", "Work online"]),
            ("What does B do now?", ["Take the bus", "Walk everywhere", "Play outside"]),
        ],
        "comp_input": "What does B miss? ...",
        "task_bullets": [
            "Interview your partner about childhood habits.",
            "Use used to for three past habits.",
            "Contrast past and present with whereas and while.",
            "Say whether life is better now and why."
        ],
        "task_input": "I used to ... , whereas now I ... .",
        "errors": ["I used to playing outside.", "I use to play outside.", "Nowadays I am play online.", "Whereas I like it."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason for the change.",
        "adapt": ["Easier: compare two habits.", "Harder: compare childhood, teenage years and now.", "Group: then-and-now interviews."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which change was biggest? Which used to sentence was correct?",
        "homework_text": "Record a two-minute then-and-now comparison. Use five used to sentences and two contrast connectors.",
        "closing": "Close: say one childhood habit you miss."
    },
    {
        "id": "en-spoken-a2-opinion-exchange-discussion-and-unit-review",
        "title": "Opinion Exchange Discussion & Unit Review",
        "duration": 60,
        "canDo": "I can lead and take part in a group opinion discussion.",
        "objectives": [
            "summarise pros and cons",
            "lead a discussion and include others",
            "reach a group conclusion"
        ],
        "materials": "Discussion topic cards, a summary frame, a shared notes sheet and a voice recorder.",
        "assessment": "The learner takes part in a five-minute roundtable and summarises the group conclusion. Evidence: recorded discussion and teacher observation of turn-taking.",
        "prior": "Recycles Unit 3 opinions, agreement and comparisons.",
        "next": "Lesson 49 practises encouraging action.",
        "vocab": ["discussion", "conclusion", "pros and cons", "in summary", "opinion", "roundtable"],
        "grammar": [
            ("review-of-verb-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/review-of-verb-tenses.html"),
        ],
        "phonetics": "Stress the signposts: In SUM-mary... . The PROS and CONS are... . On the WHOLE... . Let's con-CLUDE.",
        "warmup": "What makes a good group discussion? What makes it difficult?",
        "warmup_placeholder": "A good discussion ... . It is difficult when ... .",
        "retrieval": [
            "How do you give an opinion?",
            "How do you disagree politely?",
            "How do you recommend something?",
            "How do you compare past and present?",
            "How do you summarise a discussion?"
        ],
        "chunks": [
            "In summary, ...",
            "The pros and cons are ...",
            "On the whole, ...",
            "Let's conclude ...",
            "What do you think?",
            "Can we agree?"
        ],
        "chunk_questions": [
            "What do you think about this topic?",
            "What are the pros and cons?",
            "Can we agree on one point?",
            "What is your conclusion?",
            "Who has a different view?"
        ],
        "chunk_test": ("Which phrase summarises?", ["In summary...", "I agree...", "What do you think?"]),
        "chunk_input": "One conclusion: ...",
        "pron_lines": ["In SUM-mary...", "The PROS and CONS are...", "On the WHOLE...", "Let's con-CLUDE."],
        "pron_test": ("Which word is strongest in 'The pros and cons are clear'?", ["pros", "cons", "clear"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-review-of-verb-tenses", "I think... (opinion)\nI used to... (past habit)\nI've changed... (present perfect)\nIf I were you, I'd... (advice)"),
        ],
        "grammar_test": ("Choose the best summary sentence.", ["In summary, we agree that both options have pros and cons.", "I like pizza.", "Because."]),
        "grammar_input": "Write a conclusion: In summary, ... .",
        "dialogue": "A: Let's discuss city life. What do you think?\nB: In my view, it's more convenient, but it's also more expensive.\nC: I agree, although the countryside is quieter.\nA: So the pros are jobs and transport, and the cons are noise and cost?\nB: Exactly. In summary, it depends on what you value.\nC: Can we agree that a balance is best?",
        "comp_tests": [
            ("What are the pros of city life?", ["Jobs and transport", "Quiet and space", "Cheap housing"]),
            ("What is the group conclusion?", ["A balance is best", "The city is always better", "The country is always better"]),
        ],
        "comp_input": "What are the cons of city life? ...",
        "task_bullets": [
            "Lead or join a five-minute roundtable.",
            "Give an opinion, agree and disagree politely.",
            "List two pros and two cons.",
            "Summarise the group conclusion."
        ],
        "task_input": "In summary, we agree that ... .",
        "errors": ["In summary I think...", "The pros and cons is...", "Can we agree?"],
        "error_input": "Improve one summary sentence.",
        "upgrade": "Add one comparison and one recommendation.",
        "adapt": ["Easier: discuss one question for two minutes.", "Harder: lead the discussion and manage disagreement.", "Group: full roundtable with a chairperson."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which point was most convincing? Which summary was clearest?",
        "homework_text": "Record a three-minute group discussion. Give an opinion, disagree politely and summarise the conclusion.",
        "closing": "Close: say one conclusion your group reached."
    },
    {
        "id": "just-do-it",
        "title": "Just Do It",
        "duration": 50,
        "canDo": "I can encourage someone to take action.",
        "objectives": [
            "use imperatives to encourage action",
            "use should and why don't you for suggestions",
            "respond to excuses"
        ],
        "materials": "Action cards, excuse cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner encourages a partner to start an action and responds to two excuses. Evidence: recorded role-play and teacher observation of imperatives and modals.",
        "prior": "Recycles advice language from Unit 2.",
        "next": "Lesson 50 compares country and city life.",
        "vocab": ["motivation", "decision", "action", "risk", "excuse", "start", "finish", "habit", "confidence", "try"],
        "grammar": [
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the encouragement: JUST do it. WHY don't you...? GIVE it a try. You CAN do it.",
        "warmup": "What is something you keep delaying? What stops you from starting?",
        "warmup_placeholder": "I keep delaying ... because ... .",
        "retrieval": [
            "What motivates you?",
            "Do you make decisions quickly?",
            "What excuse do you use most often?",
            "How do you start a new habit?",
            "Who encourages you?"
        ],
        "chunks": [
            "Just do it.",
            "Why don't you ...?",
            "You should ...",
            "Don't wait.",
            "Give it a try.",
            "You can do it."
        ],
        "chunk_questions": [
            "What are you waiting for?",
            "Why don't you start today?",
            "What's stopping you?",
            "Can you try for one week?",
            "What do you need to begin?"
        ],
        "chunk_test": ("Which phrase encourages action?", ["Maybe next year.", "Just do it.", "I'm not sure."]),
        "chunk_input": "One encouragement: ...",
        "pron_lines": ["JUST do it.", "WHY don't you start today?", "GIVE it a try.", "You CAN do it."],
        "pron_test": ("Which word is strongest in 'Just do it'?", ["Just", "do", "it"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-imperatives", "Start today.\nDon't wait.\nGive it a try."),
            ("en-a2-have-to-must-mustnt", "You should start with five minutes.\nYou don't have to be perfect.\nYou mustn't let fear stop you."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["You should to try.", "You should try.", "You should trying."]),
        "grammar_input": "Write encouragement: Why don't you ...?",
        "dialogue": "A: I want to start a language course, but I'm too busy.\nB: Just do it. Why don't you start with one lesson a week?\nA: I'm worried I'll fail.\nB: You don't have to be perfect. Give it a try for a month.\nA: What if I don't have time?\nB: Start small. You can do it.",
        "comp_tests": [
            ("What does A want to start?", ["A language course", "A new job", "A sport"]),
            ("What is A worried about?", ["Failing", "Money", "Travel"]),
        ],
        "comp_input": "What does B suggest first? ...",
        "task_bullets": [
            "Choose one action you want to start.",
            "Encourage your partner with three phrases.",
            "Respond to two excuses.",
            "Agree on a first small step."
        ],
        "task_input": "Why don't you ...? You can ... .",
        "errors": ["You should to try.", "Why you don't start?", "Just doing it.", "You must to try."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one small first step and one reward.",
        "adapt": ["Easier: encourage one action.", "Harder: respond to three excuses and set a deadline.", "Group: motivation corner with three goals."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which encouragement was most motivating? Which excuse was hardest?",
        "homework_text": "Record a two-minute encouragement. Help someone start an action and agree a first step.",
        "closing": "Close: say one thing you will start this week."
    },
    {
        "id": "en-spoken-a2-country-in-the-city",
        "title": "Country in the City",
        "duration": 50,
        "canDo": "I can compare country and city life.",
        "objectives": [
            "compare with comparative and superlative adjectives",
            "discuss green space, noise, transport and lifestyle",
            "give a balanced opinion"
        ],
        "materials": "City/country picture cards, a comparison chart, a shared notes sheet and a voice recorder.",
        "assessment": "The learner compares city and country life and gives a balanced opinion. Evidence: recorded discussion and teacher observation of comparatives.",
        "prior": "Recycles comparisons from Lesson 44 and Unit 2.",
        "next": "Unit 4 moves to health and lifestyle.",
        "vocab": ["countryside", "city", "green space", "noise", "transport", "quiet", "fresh", "convenient", "lifestyle", "balance"],
        "grammar": [
            ("comparatives-and-superlatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/comparatives-and-superlatives.html"),
        ],
        "phonetics": "Stress the comparison: The CITY is more conVENient. The COUN-tryside is QUI-eter. GREEN space. On the OTH-er hand... .",
        "warmup": "Would you rather live in the city or the countryside? Why?",
        "warmup_placeholder": "I would rather live in ... because ... .",
        "retrieval": [
            "What are the advantages of city life?",
            "What are the advantages of country life?",
            "Where do you feel healthier?",
            "How is transport different?",
            "What do you need for a good lifestyle?"
        ],
        "chunks": [
            "The city is more ...",
            "The countryside is ...",
            "It's quieter / cheaper.",
            "There is more green space.",
            "On the other hand, ...",
            "I prefer ..."
        ],
        "chunk_questions": [
            "Which is better for work?",
            "Which is better for health?",
            "Where is life cheaper?",
            "What is the biggest difference?",
            "Which do you prefer?"
        ],
        "chunk_test": ("Which sentence compares two places?", ["The city is more convenient.", "I live in the city.", "The city has a park."]),
        "chunk_input": "One comparison: ...",
        "pron_lines": ["The CITY is more conVENient.", "The COUN-tryside is QUI-eter.", "There is more GREEN space.", "On the OTH-er hand... ."],
        "pron_test": ("Which word is strongest in 'The countryside is quieter'?", ["countryside", "quieter", "is"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-comparatives-and-superlatives", "The city is more convenient than the countryside.\nThe countryside is quieter and cheaper.\nThe city has the best transport.\nThe countryside has the most green space."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["The city is more noisier.", "The city is noisier.", "The city is the most noisy than the country."]),
        "grammar_input": "Write a comparison: The ... is ... than the ... .",
        "dialogue": "A: Would you rather live in the city or the countryside?\nB: I prefer the city because it's more convenient.\nA: But the countryside is quieter and has more green space.\nB: That's true. On the other hand, there are more jobs in the city.\nA: Maybe the best option is a small town near the city.\nB: Yes, that could give you the best of both worlds.",
        "comp_tests": [
            ("Why does B prefer the city?", ["It's more convenient", "It's quieter", "It's cheaper"]),
            ("What does A say about the countryside?", ["It's quieter and greener", "It's busier", "It's more expensive"]),
        ],
        "comp_input": "What is the best option for A? ...",
        "task_bullets": [
            "Compare city and country life.",
            "Use three comparatives and two superlatives.",
            "Give one advantage and one disadvantage of each.",
            "Give a balanced final opinion."
        ],
        "task_input": "The city is ... , whereas the countryside is ... .",
        "errors": ["The city is more noisier.", "The country is the most cheapest.", "City is more convenient that country.", "There is more green spaces."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one personal example and one recommendation.",
        "adapt": ["Easier: compare three features.", "Harder: compare a city, a town and a village.", "Group: debate city vs country."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which comparison was clearest? Which lifestyle would you choose?",
        "homework_text": "Record a two-minute city-and-country comparison. Use three comparatives and two superlatives.",
        "closing": "Close: say one thing you would miss if you moved."
    },
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        lesson["unit"] = UNIT3
        data = builder.build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
