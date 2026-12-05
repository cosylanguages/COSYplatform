#!/usr/bin/env python3
"""Build the next five A2 Unit 1 topic lessons from one content table."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-a2"
UNIT = "Unit 1. Interactive Everyday Speech & Social Connections"
WRITE = "--write" in __import__("sys").argv

LESSONS = [
    {
        "id": "en-spoken-a2-planning-a-route",
        "title": "Planning a Route",
        "duration": 50,
        "canDo": "I can plan a route and explain it clearly.",
        "objectives": [
            "use imperatives to give clear directions",
            "use the first conditional to warn about traffic or time",
            "use the chunks: What's the best way to..., Go past..., Turn left at..., Take the second exit..., You can't miss it"
        ],
        "materials": "A simple town map, route prompt cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains a route from the station to a chosen place and answers two questions. Evidence: recorded route and teacher observation of imperatives and first conditional.",
        "homework": "Record a two-minute route from your home to a place you know. Use three imperatives and two first conditional sentences.",
        "prior": "Recycles place description and past narration from Lessons 3–5.",
        "next": "Lesson 7 recycles routes and adds a difficult-journey story.",
        "vocab": ["route", "map", "turn", "junction", "motorway", "exit", "avoid", "traffic", "short cut", "arrive"],
        "grammar": [
            ("first-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/first-conditional.html"),
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
        ],
        "phonetics": "Stress the direction word: go PAST, turn LEFT, SECOND exit. Keep 'to' weak in 'the best way to get'.",
        "warmup": "Think of a journey you make often. What is the best way to get there, and why?",
        "warmup_placeholder": "The best way to ... is ... because ...",
        "retrieval": [
            "How do you usually travel to work or school?",
            "What is the nearest station or bus stop to your home?",
            "Do you prefer the bus or the train? Why?",
            "What do you do when there is a lot of traffic?",
            "What is one place in your town a visitor should see?"
        ],
        "chunks": [
            "What's the best way to get to ...?",
            "Go past the ...",
            "Turn left at the ...",
            "Take the second exit.",
            "Avoid the ... at rush hour.",
            "If you leave now, you'll ...",
            "You can't miss it."
        ],
        "chunk_questions": [
            "What's the best way to get to the station?",
            "How do I get to the museum from here?",
            "Should I take the bus or walk?",
            "Where do I turn for the market?",
            "What should I avoid at five o'clock?"
        ],
        "chunk_test": ("Which phrase gives a warning about time?", ["Go past the bank.", "If you leave now, you'll catch it.", "You can't miss it."]),
        "chunk_input": "One direction I will use: ...",
        "pron_lines": ["Go PAST the station.", "TURN left at the lights.", "Take the SECOND exit.", "You can't MISS it."],
        "pron_test": ("Which word carries the main stress in 'Turn left at the lights'?", ["Turn", "left", "lights"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-first-conditional", "If you leave now, you'll catch the train.\nIf you take the motorway, you'll avoid the traffic."),
            ("en-a1-imperatives", "Go straight on.\nTurn left at the lights.\nTake the second exit.\nDon't go through the centre."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["If you will leave now, you catch the train.", "If you leave now, you'll catch the train.", "If you leave now, you catch the train."]),
        "grammar_input": "Write one direction and one warning: ...",
        "dialogue": "A: What's the best way to get to the museum?\nB: Go past the station and turn left at the lights.\nA: Is it far?\nB: No, about ten minutes. Take the second exit at the roundabout.\nA: Should I take the bus?\nB: If you leave now, you'll get there before the crowds. You can't miss it.",
        "comp_tests": [
            ("Where does B say to turn left?", ["At the station", "At the lights", "At the museum"]),
            ("Why does B suggest leaving now?", ["To avoid the crowds", "To buy a ticket", "To meet a friend"]),
        ],
        "comp_input": "What is the final direction? ...",
        "task_bullets": [
            "Plan a route from the station to a place in town.",
            "Use three imperatives and two first conditional sentences.",
            "Explain the route to your partner; your partner draws it.",
            "Then compare drawings and fix one unclear direction."
        ],
        "task_input": "My route: First, ... . Then, ... .",
        "errors": ["Go straightly.", "Turn on left.", "If you will leave now, you miss it.", "Take second exit."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one shortcut and one warning about traffic.",
        "adapt": ["Easier: give a direct route with three steps.", "Harder: add a closed road and a time problem.", "Group: plan three different routes and choose the fastest."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which direction was clearest? Which warning was most useful?",
        "homework_text": "Record a two-minute route from your home to a place you know. Use three imperatives and two first conditional sentences.",
        "closing": "Close: give your partner one direction they can repeat."
    },
    {
        "id": "what-a-journey",
        "title": "What a Journey",
        "duration": 50,
        "canDo": "I can tell a story about a difficult journey.",
        "objectives": [
            "use the past simple for the main events",
            "use the past continuous for the background",
            "use the chunks: What a journey!, We set off..., We got stuck..., We missed..., In the end..."
        ],
        "materials": "Journey prompt cards, a short model story, a shared notes sheet and a voice recorder.",
        "assessment": "The learner tells a two-minute difficult-journey story and answers three follow-up questions. Evidence: recorded story and teacher observation of past narrative tenses.",
        "homework": "Record a two-minute story about a difficult journey. Use five past simple verbs and two past continuous sentences.",
        "prior": "Recycles route language from Lesson 6 and past narration from Lesson 2.",
        "next": "Lesson 8 recycles journey vocabulary and adds travel budgets.",
        "vocab": ["journey", "delay", "miss", "catch", "platform", "traffic", "arrive", "lost", "smooth", "nightmare"],
        "grammar": [
            ("review-of-verb-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/review-of-verb-tenses.html"),
        ],
        "phonetics": "Stress the reaction: What a JOUR-ney! We got STUCK. We MISSED the train. In the END.",
        "warmup": "What was the last journey you took? Was it smooth or difficult?",
        "warmup_placeholder": "My last journey was ... . It was ... because ...",
        "retrieval": [
            "Where did you go on your last trip?",
            "How did you travel?",
            "What time did you leave?",
            "Was the journey smooth? Why?",
            "What did you do when you arrived?"
        ],
        "chunks": [
            "What a journey!",
            "We set off at ...",
            "We got stuck in ...",
            "We missed the ...",
            "We had to ...",
            "In the end, ...",
            "It was a nightmare."
        ],
        "chunk_questions": [
            "How was your journey?",
            "What time did you set off?",
            "What went wrong?",
            "What did you have to do?",
            "How did it end?"
        ],
        "chunk_test": ("Which chunk shows the final result?", ["We set off at six.", "We got stuck in traffic.", "In the end, we arrived late."]),
        "chunk_input": "One sentence from my journey story: ...",
        "pron_lines": ["What a JOUR-ney!", "We got STUCK in traffic.", "We MISSED the train.", "In the END, we arrived."],
        "pron_test": ("Which word is strongest in 'What a journey!'?", ["What", "a", "journey"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-review-of-verb-tenses", "Past simple for main events: We missed the train.\nPast continuous for background: It was raining and people were waiting.\nPast perfect for an earlier event: The train had already left."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["We was waiting on the platform.", "We were waiting on the platform.", "We waiting on the platform."]),
        "grammar_input": "Set the scene: It was ... and people were ... .",
        "dialogue": "A: What a journey! We set off at six, but the traffic was terrible.\nB: Oh no. Did you miss the train?\nA: Yes. We got to the station late and the train had already left.\nB: What did you do?\nA: We had to wait two hours. In the end, we arrived at midnight.\nB: That sounds like a nightmare!",
        "comp_tests": [
            ("Why did they miss the train?", ["The traffic was terrible.", "They woke up late.", "The train was cancelled."]),
            ("What did they have to do?", ["Take a taxi", "Wait two hours", "Go home"]),
        ],
        "comp_input": "How did the journey end? ...",
        "task_bullets": [
            "Tell a two-minute story about a difficult journey.",
            "Use five past simple verbs and two past continuous sentences.",
            "Use at least four chunks from the lesson.",
            "The group asks three follow-up questions."
        ],
        "task_input": "My story starts: We set off at ... and ...",
        "errors": ["I miss the train yesterday.", "We was waiting for two hours.", "The train had delay.", "I have seen the announcement."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one background detail and one reaction.",
        "adapt": ["Easier: tell a one-minute story with three events.", "Harder: add a problem, a surprise and a lesson.", "Group: chain story — each person adds one sentence."],
        "adapt_input": "One detail I will add: ...",
        "review": "Review: which tense made the story clearest? Which reaction sounded most natural?",
        "homework_text": "Record a two-minute story about a difficult journey. Use five past simple verbs and two past continuous sentences.",
        "closing": "Close: say what you learned from the journey."
    },
    {
        "id": "en-spoken-a2-money-matters-travelling",
        "title": "Money Matters Travelling",
        "duration": 50,
        "canDo": "I can discuss a travel budget and make money choices.",
        "objectives": [
            "ask about prices with How much...?",
            "use much, many, little and few",
            "use should and have to for money advice",
            "use the chunks: I can't afford..., It's worth it, We should save on..., Let's budget..."
        ],
        "materials": "Budget cards, price cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner plans a weekend budget with a partner and agrees on two savings. Evidence: recorded budget conversation and teacher observation of quantity and advice language.",
        "homework": "Record a two-minute weekend budget plan. Use three quantity phrases and two pieces of advice.",
        "prior": "Recycles journey language from Lessons 6–7.",
        "next": "Lesson 9 recycles shopping and adds countable and uncountable food nouns.",
        "vocab": ["budget", "currency", "exchange", "cash", "card", "fee", "tip", "expensive", "afford", "save"],
        "grammar": [
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the money word: How MUCH does it COST? I can't afFORD it. It's WORTH it. CASH or CARD?",
        "warmup": "How much do you usually spend on a weekend trip? What do you spend it on?",
        "warmup_placeholder": "I usually spend ... on ... . I spend most on ... .",
        "retrieval": [
            "How much does a coffee cost in your town?",
            "Do you prefer cash or card? Why?",
            "What is the most expensive thing you bought last month?",
            "How do you save money when you travel?",
            "Is it better to book early or late? Why?"
        ],
        "chunks": [
            "How much does ... cost?",
            "I can't afford ...",
            "It's worth it.",
            "We should save on ...",
            "Let's budget ... for ...",
            "Cash or card?",
            "That's too expensive."
        ],
        "chunk_questions": [
            "How much does the hotel cost?",
            "Can we afford a taxi?",
            "Is the museum worth it?",
            "Where should we save money?",
            "How much should we budget for food?"
        ],
        "chunk_test": ("Which phrase gives advice?", ["How much does it cost?", "We should save on transport.", "Cash or card?"]),
        "chunk_input": "One money choice: ...",
        "pron_lines": ["How MUCH does it COST?", "I can't afFORD it.", "It's WORTH it.", "CASH or CARD?"],
        "pron_test": ("Which word is strongest in 'I can't afford it'?", ["I", "can't", "afford"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-much-many-little-few", "How much money do you need?\nHow many tickets did you buy?\nWe have little time and few options."),
            ("en-a2-have-to-must-mustnt", "We have to book early.\nYou should save on food.\nWe mustn't spend everything on the hotel."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How much tickets did you buy?", "How many tickets did you buy?", "How many money do you need?"]),
        "grammar_input": "Write one budget sentence: We have ... and we need ... .",
        "dialogue": "A: How much does the train cost?\nB: Forty euros return. But we have little time, so we should take the fast train.\nA: Can we afford a hotel near the station?\nB: No, it's too expensive. Let's budget eighty euros for a hostel.\nA: Good. We can save on food and eat at the market.\nB: It's worth it. The market is the best part of the trip.",
        "comp_tests": [
            ("How much is the train?", ["Twenty euros", "Forty euros", "Eighty euros"]),
            ("Where will they save money?", ["On the train", "On food", "On the hostel"]),
        ],
        "comp_input": "What is their hotel budget? ...",
        "task_bullets": [
            "Plan a weekend budget with your partner.",
            "Include transport, accommodation, food and one activity.",
            "Use three quantity phrases and two pieces of advice.",
            "Agree on two things to save on."
        ],
        "task_input": "Our budget: transport ... , hotel ... , food ... .",
        "errors": ["How much money cost?", "I have few money.", "We should to save.", "It's too much expensive."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason why something is worth it.",
        "adapt": ["Easier: plan a one-day budget.", "Harder: add an unexpected cost and a currency exchange.", "Group: compare two budgets and choose the better value."],
        "adapt_input": "One extra cost I will add: ...",
        "review": "Review: which saving was most useful? Which quantity phrase was new?",
        "homework_text": "Record a two-minute weekend budget plan. Use three quantity phrases and two pieces of advice.",
        "closing": "Close: say one thing you can afford and one thing you can't."
    },
    {
        "id": "en-spoken-a2-cereals-you-forget",
        "title": "Cereals You Forget",
        "duration": 50,
        "canDo": "I can talk about breakfast shopping and quantities.",
        "objectives": [
            "use countable and uncountable nouns",
            "ask and answer with how much and how many",
            "use the chunks: We're out of..., Could you pick up...?, A packet of..., We don't have enough..."
        ],
        "materials": "Breakfast shopping list, food picture cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes a breakfast shopping role-play with quantities and checks the list. Evidence: recorded role-play and teacher observation of countable/uncountable nouns.",
        "homework": "Record a two-minute breakfast shopping list. Use five quantities and three 'We're out of...' sentences.",
        "prior": "Recycles money and budget language from Lesson 8.",
        "next": "Lesson 10 recycles shopping and adds gift buying.",
        "vocab": ["cereal", "oats", "muesli", "breakfast", "packet", "bowl", "sugar", "milk", "healthy", "forget"],
        "grammar": [
            ("countable-uncountable", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/countable-uncountable.html"),
        ],
        "phonetics": "Stress the quantity: a PACK-et of oats, a BOT-tle of juice, e-NOUGH. Link 'out of' in 'We're out of milk'.",
        "warmup": "What do you usually have for breakfast? What do you always forget to buy?",
        "warmup_placeholder": "I usually have ... . I always forget ... .",
        "retrieval": [
            "What is in your fridge now?",
            "How much milk do you drink in a week?",
            "How many eggs are in your fridge?",
            "Do you eat cereal for breakfast?",
            "What do you buy every week?"
        ],
        "chunks": [
            "We're out of ...",
            "Could you pick up ...?",
            "A packet of ...",
            "A bottle of ...",
            "A bowl of ...",
            "We don't have enough ...",
            "How much ... do we need?"
        ],
        "chunk_questions": [
            "What are we out of?",
            "Could you pick up some milk?",
            "How much cereal do we need?",
            "How many eggs do we have?",
            "Do we have enough sugar?"
        ],
        "chunk_test": ("Which phrase asks about an uncountable noun?", ["How many eggs?", "How much milk?", "How many packets?"]),
        "chunk_input": "One shopping item: ...",
        "pron_lines": ["We're OUT of milk.", "A PACK-et of oats.", "A BOT-tle of juice.", "We don't have e-NOUGH."],
        "pron_test": ("Which word is strongest in 'a packet of oats'?", ["a", "packet", "oats"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-countable-uncountable", "Countable: eggs, packets, bottles. How many?\nUncountable: milk, sugar, cereal. How much?\nUse a packet of, a bottle of, a bowl of to count uncountable nouns."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How many milk do we need?", "How much milk do we need?", "How much eggs do we need?"]),
        "grammar_input": "Write your list: We need ... and ... .",
        "dialogue": "A: We're out of milk and cereal.\nB: Could you pick up a bottle of milk and a packet of oats?\nA: How much milk do we need?\nB: Two bottles. And we don't have enough sugar.\nA: How many eggs are left?\nB: Only two. Let's add a box of eggs.",
        "comp_tests": [
            ("What are they out of?", ["Milk and cereal", "Bread and eggs", "Sugar and tea"]),
            ("How much milk do they need?", ["One bottle", "Two bottles", "A packet"]),
        ],
        "comp_input": "What else do they need? ...",
        "task_bullets": [
            "Role-play a breakfast shopping conversation.",
            "Use five quantities: a packet of, a bottle of, a bowl of, a box of, a kilo of.",
            "Ask two how much and two how many questions.",
            "Check the list together at the end."
        ],
        "task_input": "Our list: ...",
        "errors": ["We need a cereal.", "How many milk?", "I need a bread.", "We don't have enough of eggs."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one healthy choice and one treat.",
        "adapt": ["Easier: shop for one breakfast.", "Harder: shop for a family of four with a budget.", "Group: compare lists and find three differences."],
        "adapt_input": "One extra item I will add: ...",
        "review": "Review: which quantity phrase was easiest? Which noun is uncountable?",
        "homework_text": "Record a two-minute breakfast shopping list. Use five quantities and three 'We're out of...' sentences.",
        "closing": "Close: say one thing you need and how much of it."
    },
    {
        "id": "en-spoken-a2-buying-small-gifts",
        "title": "Buying Small Gifts",
        "duration": 50,
        "canDo": "I can buy a small gift in a shop.",
        "objectives": [
            "ask for a product with I'm looking for...",
            "ask about price with How much is...?",
            "ask for wrapping and a receipt",
            "use the chunks: Do you have...?, I'll take it, Could you wrap it?"
        ],
        "materials": "Gift-shop picture cards, price cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner buys a gift under a budget and asks three questions. Evidence: recorded shop role-play and teacher observation of polite requests.",
        "homework": "Record a two-minute gift-shop dialogue. Ask three questions and buy one item under twenty pounds.",
        "prior": "Recycles quantities and shopping from Lesson 9.",
        "next": "Lesson 11 moves to public transport and services.",
        "vocab": ["gift", "present", "souvenir", "wrap", "receipt", "choose", "price", "useful", "special", "shop assistant"],
        "grammar": [
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
        ],
        "phonetics": "Stress the request: I'm LOOK-ing for a GIFT. How MUCH is it? Could you WRAP it? I'll TAKE it.",
        "warmup": "When did you last buy a gift? Who was it for, and what did you choose?",
        "warmup_placeholder": "I last bought a gift for ... . I chose ... because ...",
        "retrieval": [
            "What do you usually buy for a birthday?",
            "Do you prefer giving experiences or objects? Why?",
            "How much do you usually spend on a gift?",
            "Where do you buy gifts in your town?",
            "Do you keep receipts? Why?"
        ],
        "chunks": [
            "I'm looking for ...",
            "Do you have ...?",
            "How much is ...?",
            "Could you wrap it?",
            "I'll take it.",
            "Can I have a receipt?"
        ],
        "chunk_questions": [
            "Can I help you?",
            "What are you looking for?",
            "Do you have this in blue?",
            "How much is this?",
            "Would you like it wrapped?"
        ],
        "chunk_test": ("Which phrase asks for a receipt?", ["I'll take it.", "Can I have a receipt?", "Could you wrap it?"]),
        "chunk_input": "One gift idea: ...",
        "pron_lines": ["I'm LOOK-ing for a GIFT.", "How MUCH is it?", "Could you WRAP it?", "I'll TAKE it."],
        "pron_test": ("Which word is strongest in 'How much is it?'", ["How", "much", "is"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-much-many-little-few", "How much is this gift?\nHow many gifts did you buy?\nI have little time and few ideas."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How much cost this?", "How much is this?", "How many is this?"]),
        "grammar_input": "Ask about a gift: How much ...?",
        "dialogue": "A: I'm looking for a gift for a friend.\nB: Do you have a price in mind?\nA: Under twenty pounds. Do you have anything useful?\nB: How about this notebook? It's twelve pounds.\nA: How much is the blue one?\nB: Fifteen. Would you like it wrapped?\nA: Yes, please. Could you wrap it? And can I have a receipt?",
        "comp_tests": [
            ("What is the budget?", ["Under ten pounds", "Under twenty pounds", "Under fifty pounds"]),
            ("What does A buy?", ["A blue notebook", "A wrapped gift", "A receipt"]),
        ],
        "comp_input": "How much is the blue notebook? ...",
        "task_bullets": [
            "Buy a gift for a friend with a twenty-pound budget.",
            "Ask three questions: Do you have...? How much...? Could you wrap...?",
            "Ask for a receipt.",
            "The shop assistant offers one alternative."
        ],
        "task_input": "I'm looking for ... for ... .",
        "errors": ["I look for a gift.", "How much cost?", "I want buy this.", "I take it."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason why the gift is special.",
        "adapt": ["Easier: buy one item with a clear price.", "Harder: compare three gifts and negotiate a small discount.", "Group: buy gifts for three different people."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which question was most polite? Which gift was best value?",
        "homework_text": "Record a two-minute gift-shop dialogue. Ask three questions and buy one item under twenty pounds.",
        "closing": "Close: say what you bought and why."
    },
]


def slide(slide_id, title, stage, elements):
    return {"id": slide_id, "title": title, "stage": stage, "duration": 60, "mode": "all", "elements": elements}


def build(lesson):
    base = lesson["id"]
    slides = [
        slide(f"{base}-slide-1", "1. Communication Goal & Warm-Up", "warm-up", [
            {"type": "instruction", "content": f"Communication goal: {lesson['canDo']}"},
            {"type": "blockquote", "content": f"Lesson overview:\n- Level: A2 Spoken English\n- Unit: {UNIT}\n- Time: {lesson['duration']} minutes"},
            {"type": "instruction", "content": f"Warm-up: {lesson['warmup']}"},
            {"type": "input", "placeholder": lesson["warmup_placeholder"]},
        ]),
        slide(f"{base}-slide-2", "2. Retrieval: Five Quick Questions", "recycling", [
            {"type": "instruction", "content": "Answer the five questions out loud in full sentences."},
            {"type": "blockquote", "content": "\n".join(f"{i}. {q}" for i, q in enumerate(lesson["retrieval"], 1))},
            {"type": "instruction", "content": "Keep going for two minutes. The teacher will only prompt if you stop."},
        ]),
        slide(f"{base}-slide-3", "3. Core Chunks", "input", [
            {"type": "instruction", "content": "Use these chunks to keep the conversation moving."},
            {"type": "blockquote", "content": "\n".join(lesson["chunks"])},
            {"type": "instruction", "content": "Question-first practice: answer each question with one chunk."},
            {"type": "blockquote", "content": "\n".join(f"{i}. {q}" for i, q in enumerate(lesson["chunk_questions"], 1))},
            {"type": "test", "content": lesson["chunk_test"][0], "options": lesson["chunk_test"][1]},
            {"type": "input", "placeholder": lesson["chunk_input"]},
        ]),
        slide(f"{base}-slide-4", "4. Pronunciation: Stress the Key Word", "pronunciation", [
            {"type": "instruction", "content": "Listen and repeat. Stress the key word and keep the sentence musical."},
            {"type": "blockquote", "content": "\n".join(lesson["pron_lines"])},
            {"type": "instruction", "content": "Say each line with a different emotion: neutral, surprised, polite."},
            {"type": "test", "content": lesson["pron_test"][0], "options": lesson["pron_test"][1]},
            {"type": "input", "placeholder": lesson["pron_input"]},
        ]),
        slide(f"{base}-slide-5", "5. Grammar Frame", "grammar", [
            {"type": "instruction", "content": "Grammar frame: notice the form, then use it in the conversation."},
            *[{"type": "grammar-focus", "grammarId": gid, "content": content} for gid, content in lesson["grammar_focus"]],
            {"type": "test", "content": lesson["grammar_test"][0], "options": lesson["grammar_test"][1]},
            {"type": "input", "placeholder": lesson["grammar_input"]},
        ]),
        slide(f"{base}-slide-6", "6. Model Dialogue", "reading-listening", [
            {"type": "instruction", "content": "Listen to or read the model dialogue. Notice the target chunks and grammar."},
            {"type": "blockquote", "content": lesson["dialogue"]},
            {"type": "instruction", "content": "Answer the comprehension questions."},
            *[{"type": "test", "content": q, "options": opts} for q, opts in lesson["comp_tests"]],
            {"type": "input", "placeholder": lesson["comp_input"]},
        ]),
        slide(f"{base}-slide-7", "7. Conversation Task", "freer-practice", [
            {"type": "instruction", "content": "Conversation task: use the language in a realistic exchange."},
            {"type": "blockquote", "content": "\n".join(lesson["task_bullets"])},
            {"type": "instruction", "content": "The teacher will not interrupt. Corrections go in the shared notes."},
            {"type": "input", "placeholder": lesson["task_input"]},
        ]),
        slide(f"{base}-slide-8", "8. Frequent Errors & Upgrade", "adaptation", [
            {"type": "instruction", "content": "Frequent errors: fix the sentence, then say it correctly."},
            {"type": "blockquote", "content": "\n".join(lesson["errors"])},
            {"type": "input", "placeholder": lesson["error_input"]},
            {"type": "instruction", "content": f"Upgrade: {lesson['upgrade']}"},
        ]),
        slide(f"{base}-slide-9", "9. Adapt the Task", "adaptation", [
            {"type": "instruction", "content": "Choose one version and repeat the conversation."},
            {"type": "blockquote", "content": "\n".join(lesson["adapt"])},
            {"type": "input", "placeholder": lesson["adapt_input"]},
        ]),
        slide(f"{base}-slide-10", "10. Review & Recording Homework", "cool-down", [
            {"type": "instruction", "content": lesson["review"]},
            {"type": "blockquote", "content": f"Homework: {lesson['homework_text']}"},
            {"type": "input", "placeholder": "One sentence I want to say more naturally next time: ..."},
            {"type": "instruction", "content": f"Close: {lesson['closing']}"},
        ]),
    ]
    return {
        "id": base,
        "title": lesson["title"],
        "level": "A2",
        "language": "en",
        "unit": UNIT,
        "canDo": lesson["canDo"],
        "defaultDuration": lesson["duration"],
        "defaultMode": "all",
        "objectives": lesson["objectives"],
        "materials": lesson["materials"],
        "assessment": lesson["assessment"],
        "homework": lesson["homework_text"],
        "recycling": {"prior": lesson["prior"], "next": lesson["next"]},
        "differentiation": {
            "individual": "The teacher plays the other role and adds one unexpected detail.",
            "group": "Small groups repeat the task with different roles and compare outcomes.",
            "children": "Use picture cards and a shorter version of the task.",
            "teens": "Use a realistic situation from school, travel or free time.",
            "adults": "Use a realistic situation from work, travel or family life.",
            "seniors": "Use large-print prompts and a slower pace.",
        },
        "links": {
            "vocabulary": lesson["vocab"],
            "grammar": [{"topic_id": gid, "manual_url": url} for gid, url in lesson["grammar"]],
            "phonetics": lesson["phonetics"],
        },
        "slides": slides,
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        data = build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
