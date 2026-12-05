#!/usr/bin/env python3
"""Build the 13 A2 Unit 2 transaction and problem-solving lessons."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-a2"
UNIT2 = "Unit 2. Transactions, Services & Problem Solving"
WRITE = "--write" in sys.argv

spec = importlib.util.spec_from_file_location(
    "a2_builder", ROOT / "scripts" / "lesson-build" / "build_spoken_a2_unit1_topics.py"
)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)

LESSONS = [
    {
        "id": "en-spoken-a2-returning-items-and-shop-complaints",
        "title": "Returning Items & Shop Complaints",
        "duration": 60,
        "canDo": "I can explain a product fault and ask for a refund or replacement.",
        "objectives": [
            "use too + adjective and not + adjective + enough",
            "link a complaint with because, so and although",
            "ask for a refund, replacement or repair politely"
        ],
        "materials": "Faulty-item cards, receipts, a customer-service desk sign, a shared notes sheet and a voice recorder.",
        "assessment": "The learner returns a faulty item and negotiates a refund or replacement. Evidence: recorded role-play and teacher observation of too/enough and complaint language.",
        "prior": "Recycles shopping and quantities from A2 Unit 1.",
        "next": "Lesson 32 moves to hotel requests and room problems.",
        "vocab": ["defective", "damaged", "exchange", "refund", "receipt", "faulty", "replace", "manager"],
        "grammar": [
            ("too-and-enough", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/too-and-enough.html"),
            ("conjunctions", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/conjunctions.html"),
        ],
        "phonetics": "Stress the complaint: I'd like to reTURN this. It's TOO small. It isn't BIG enough. Could I have a REfund?",
        "warmup": "Have you ever returned something to a shop? What was wrong with it?",
        "warmup_placeholder": "I returned ... because ... . The shop ... .",
        "retrieval": [
            "What do you do if a product is faulty?",
            "Do you keep receipts? Why?",
            "Have you ever asked for a refund?",
            "Do you prefer a refund or an exchange?",
            "What makes good customer service?"
        ],
        "chunks": [
            "I'd like to return this because ...",
            "It's damaged / faulty.",
            "It's too small.",
            "It isn't big enough.",
            "Could I have a refund?",
            "Could you replace it?"
        ],
        "chunk_questions": [
            "Can I help you?",
            "What's the problem with it?",
            "Have you got the receipt?",
            "Would you like a refund or an exchange?",
            "Could you speak to the manager?"
        ],
        "chunk_test": ("Which sentence asks for money back?", ["Could you replace it?", "Could I have a refund?", "It's damaged."]),
        "chunk_input": "One complaint: ...",
        "pron_lines": ["I'd like to reTURN this.", "It's TOO small.", "It isn't BIG enough.", "Could I have a REfund?"],
        "pron_test": ("Which word is strongest in 'It's too small'?", ["It's", "too", "small"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-too-and-enough", "The jumper is too small.\nThe bag isn't big enough.\nIt's too expensive, so I'd like a refund."),
            ("en-a1-conjunctions", "I'm returning it because it's faulty.\nIt's damaged, so I'd like a replacement.\nAlthough I have the receipt, they won't refund it."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["It's too much small.", "It's too small.", "It's enough small."]),
        "grammar_input": "Describe the problem: It's too ... / It isn't ... enough.",
        "dialogue": "A: Good morning. I'd like to return these headphones.\nB: What's the problem?\nA: They're faulty. The left side doesn't work, so I'd like a refund.\nB: Have you got the receipt?\nA: Yes, here it is. I bought them last week.\nB: Of course. Would you like a refund or an exchange?",
        "comp_tests": [
            ("What is wrong with the headphones?", ["The left side doesn't work", "They are too big", "They are the wrong colour"]),
            ("What does A ask for?", ["A refund", "A repair", "A new receipt"]),
        ],
        "comp_input": "What does B offer? ...",
        "task_bullets": [
            "Return a faulty item at a customer-service desk.",
            "Explain the problem with too/enough and because/so.",
            "Ask for a refund, replacement or repair.",
            "Negotiate one alternative with the assistant."
        ],
        "task_input": "I'd like to return ... because ... .",
        "errors": ["I want return this.", "It's too much small.", "It isn't enough big.", "Could you to replace it?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason for your choice and one polite request.",
        "adapt": ["Easier: return one item with a receipt.", "Harder: no receipt and a manager request.", "Group: customer-service desk with three customers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which complaint was clearest? Which request was most polite?",
        "homework_text": "Record a two-minute shop complaint. Explain one fault and ask for a refund or replacement.",
        "closing": "Close: say one thing you would never accept in a shop."
    },
    {
        "id": "en-spoken-a2-hotel-reservations-and-accommodation-issues",
        "title": "Hotel Reservations & Accommodation Issues",
        "duration": 60,
        "canDo": "I can handle hotel check-in requests and resolve room problems.",
        "objectives": [
            "use have got for reservations and facilities",
            "make polite requests with could",
            "ask indirect questions with Do you know if...?"
        ],
        "materials": "Hotel booking form, room-problem cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner checks in, requests a room change and resolves one problem. Evidence: recorded front-desk role-play and teacher observation of could and indirect questions.",
        "prior": "Recycles requests and complaints from Lesson 31.",
        "next": "Lesson 33 moves to restaurant requests and bills.",
        "vocab": ["reservation", "air conditioning", "noisy", "upgrade", "amenities", "front desk", "room service"],
        "grammar": [
            ("have-got", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/have-got.html"),
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the request: I have a reserVAtion. Could I have a QUI-et room? Do you know IF breakfast is included?",
        "warmup": "What do you need in a hotel room? What annoys you most when you stay in a hotel?",
        "warmup_placeholder": "I need ... in a hotel room. I dislike ... .",
        "retrieval": [
            "How do you book a hotel?",
            "What facilities do you expect?",
            "Do you prefer a city hotel or a quiet one?",
            "What do you do if your room is noisy?",
            "Have you ever asked for a room upgrade?"
        ],
        "chunks": [
            "I have a reservation.",
            "Could I have a room with ...?",
            "Do you know if ...?",
            "The air conditioning isn't working.",
            "Could you change my room?",
            "Is there a quieter room?"
        ],
        "chunk_questions": [
            "Can I help you?",
            "What name is the reservation under?",
            "Could I have a room with a view?",
            "Do you know if breakfast is included?",
            "Is there a problem with the room?"
        ],
        "chunk_test": ("Which question asks indirectly?", ["Is breakfast included?", "Do you know if breakfast is included?", "I want breakfast."]),
        "chunk_input": "One hotel request: ...",
        "pron_lines": ["I have a reserVAtion.", "Could I have a QUI-et room?", "Do you know IF breakfast is included?", "The air conDITioning isn't working."],
        "pron_test": ("Which word is strongest in 'Could I have a quiet room?'", ["Could", "quiet", "room"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-have-got", "I've got a reservation for two nights.\nWe've got a room with a balcony.\nHave you got a quieter room?"),
            ("en-a2-could", "Could I have a room with a view?\nCould you change my room?\nDo you know if the pool is open?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Could you to change my room?", "Could you change my room?", "Could you changing my room?"]),
        "grammar_input": "Write a request: Could I have ...?",
        "dialogue": "A: Good evening. I have a reservation under Silva.\nB: Welcome. You've got room 304.\nA: Do you know if breakfast is included?\nB: Yes, it is. Is everything OK?\nA: The air conditioning isn't working and the street is noisy. Could you change my room?\nB: Of course. I can offer a quieter room on the fifth floor.",
        "comp_tests": [
            ("What is the problem with the room?", ["The air conditioning isn't working", "The bed is too small", "There is no breakfast"]),
            ("What does B offer?", ["A quieter room", "A free dinner", "A later check-out"]),
        ],
        "comp_input": "Is breakfast included? ...",
        "task_bullets": [
            "Check in at the hotel.",
            "Ask two questions about facilities.",
            "Report one room problem and request a change.",
            "Accept or refuse the alternative politely."
        ],
        "task_input": "I have a reservation. Could I ...?",
        "errors": ["I have reservation.", "Could you to change my room?", "The air conditioning don't work.", "Do you know if is breakfast included?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one polite reason and one alternative request.",
        "adapt": ["Easier: check in and ask one question.", "Harder: overbooking and a room upgrade.", "Group: hotel front desk with three guests."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which request was most polite? Which hotel problem was easiest to solve?",
        "homework_text": "Record a two-minute hotel check-in. Ask two questions and resolve one room problem.",
        "closing": "Close: say one thing a good hotel must have."
    },
    {
        "id": "en-spoken-a2-dining-out-special-requests-and-bills",
        "title": "Dining Out: Special Requests & Bills",
        "duration": 60,
        "canDo": "I can order food with dietary needs and split the bill.",
        "objectives": [
            "explain allergies and dietary needs",
            "ask for recommendations with could and would",
            "request a split bill and check the service charge"
        ],
        "materials": "Restaurant menu, allergy cards, a bill, a shared notes sheet and a voice recorder.",
        "assessment": "The learner orders a meal with one dietary request and asks to split the bill. Evidence: recorded restaurant role-play and teacher observation of polite requests.",
        "prior": "Recycles food vocabulary from Unit 1 and requests from Lesson 32.",
        "next": "Lesson 34 moves to directions and local recommendations.",
        "vocab": ["allergic", "vegetarian", "recommendation", "split the bill", "service charge", "starter", "main course"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the request: I'm alLERgic to nuts. What do you recOMMend? Could we SPLIT the bill? Is SERVICE charge included?",
        "warmup": "Do you have any food allergies or preferences? What do you usually order in a restaurant?",
        "warmup_placeholder": "I'm allergic to ... / I don't eat ... . I usually order ... .",
        "retrieval": [
            "What is your favourite restaurant dish?",
            "Do you prefer starters or desserts?",
            "How often do you eat out?",
            "Do you check the bill?",
            "What do you do if the food is cold?"
        ],
        "chunks": [
            "I'm allergic to ...",
            "Is this vegetarian?",
            "What do you recommend?",
            "Could we split the bill?",
            "Is service charge included?",
            "Could we have the bill, please?"
        ],
        "chunk_questions": [
            "Are you ready to order?",
            "Do you have any allergies?",
            "What do you recommend?",
            "Would you like anything to drink?",
            "How would you like to pay?"
        ],
        "chunk_test": ("Which sentence explains a dietary need?", ["Could we have the bill?", "I'm allergic to nuts.", "What do you recommend?"]),
        "chunk_input": "One dietary request: ...",
        "pron_lines": ["I'm alLERgic to nuts.", "What do you recOMMend?", "Could we SPLIT the bill?", "Is SERVICE charge included?"],
        "pron_test": ("Which word is strongest in 'I'm allergic to nuts'?", ["I'm", "allergic", "nuts"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Could we have a table for two?\nCould I have the soup without cream?\nWould it be possible to split the bill?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Could we to split the bill?", "Could we split the bill?", "Could we splitting the bill?"]),
        "grammar_input": "Write a request: Could we ...?",
        "dialogue": "A: Good evening. A table for two, please.\nB: Of course. Are you ready to order?\nA: I'm allergic to nuts. Is the pasta safe?\nB: Yes, it is. What would you like?\nA: I'll have the pasta. Could we split the bill later?\nB: Of course. Service charge is included.",
        "comp_tests": [
            ("What is A allergic to?", ["Nuts", "Cheese", "Fish"]),
            ("What does A ask about the bill?", ["Splitting it", "Paying by card", "A discount"]),
        ],
        "comp_input": "Is service charge included? ...",
        "task_bullets": [
            "Order a meal with one allergy or dietary request.",
            "Ask for a recommendation.",
            "Ask to split the bill and check the service charge.",
            "Deal with one small problem politely."
        ],
        "task_input": "I'm allergic to ... . Could I have ...?",
        "errors": ["I have allergy to nuts.", "I am vegetarian food.", "Can we split bill?", "The bill is include service?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one recommendation and one special request.",
        "adapt": ["Easier: order one main course.", "Harder: group dinner with three separate bills.", "Group: restaurant role-play with waiter and four guests."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which request was most polite? Which dish sounded best?",
        "homework_text": "Record a two-minute restaurant order. Explain one dietary need and ask to split the bill.",
        "closing": "Close: say one dish you would recommend."
    },
    {
        "id": "en-spoken-a2-asking-for-detailed-directions-and-recommendations",
        "title": "Asking for Detailed Directions & Recommendations",
        "duration": 60,
        "canDo": "I can ask for route advice and local recommendations.",
        "objectives": [
            "use prepositions of movement: past, across, through, along",
            "ask for directions and repeat them back",
            "ask for local recommendations"
        ],
        "materials": "Town map, landmark cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner asks for a route and a recommendation, then repeats the route back. Evidence: recorded role-play and teacher observation of prepositions of movement.",
        "prior": "Recycles route language from A2 Unit 1 Lesson 6.",
        "next": "Lesson 35 reviews the unit with a transaction simulation.",
        "vocab": ["landmark", "crossroads", "shortcut", "neighbourhood", "highly recommended", "within walking distance"],
        "grammar": [
            ("prepositions-of-movement", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/prepositions-of-movement.html"),
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Group the steps: go PAST the bank / turn LEFT at the crossroads / walk ALONG the river. Stress the landmark.",
        "warmup": "How do you usually find your way in a new city? Do you use a map or ask people?",
        "warmup_placeholder": "I usually ... because ... .",
        "retrieval": [
            "What landmarks are near your home?",
            "How do you give directions?",
            "Do you prefer walking or public transport?",
            "What is a good shortcut in your town?",
            "What restaurant would you recommend?"
        ],
        "chunks": [
            "What's the best way to ...?",
            "Is there a shortcut?",
            "Go past ...",
            "Turn left at ...",
            "Can you recommend ...?",
            "Is it within walking distance?"
        ],
        "chunk_questions": [
            "How do I get to the museum?",
            "Is there a shortcut?",
            "Where should I turn?",
            "Can you recommend a good café?",
            "Is it far from here?"
        ],
        "chunk_test": ("Which phrase asks for a recommendation?", ["How do I get there?", "Can you recommend a restaurant?", "Is it far?"]),
        "chunk_input": "One direction: ...",
        "pron_lines": ["Go PAST the bank.", "Turn LEFT at the crossroads.", "Walk ALONG the river.", "Is it within WAL-king distance?"],
        "pron_test": ("Which word is strongest in 'Turn left at the crossroads'?", ["Turn", "left", "crossroads"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-prepositions-of-movement", "Go past the bank.\nWalk across the square.\nGo through the park.\nWalk along the river."),
            ("en-a2-question-forms", "What's the best way to get to the station?\nIs there a shortcut?\nCan you recommend a good restaurant?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Go past of the bank.", "Go past the bank.", "Go passing the bank."]),
        "grammar_input": "Write one direction: Go ... .",
        "dialogue": "A: Excuse me, what's the best way to get to the museum?\nB: Go past the bank and turn left at the crossroads.\nA: Is there a shortcut?\nB: Yes, walk through the park. It's faster.\nA: Thanks. Can you recommend a good café near the museum?\nB: The one on the square is highly recommended.",
        "comp_tests": [
            ("Where should A turn left?", ["At the crossroads", "At the museum", "At the café"]),
            ("What is the shortcut?", ["Through the park", "Along the river", "Past the station"]),
        ],
        "comp_input": "Which café is recommended? ...",
        "task_bullets": [
            "Ask for a route to a landmark.",
            "Use four prepositions of movement.",
            "Repeat the route back to check it.",
            "Ask for one local recommendation."
        ],
        "task_input": "What's the best way to ...?",
        "errors": ["How I get to the museum?", "Go past of the bank.", "Turn left in the crossroads.", "Is far from here?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one landmark and one walking-time detail.",
        "adapt": ["Easier: ask for a route with three steps.", "Harder: add a closed street and a shortcut.", "Group: tourist information booth with three visitors."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which direction was clearest? Which recommendation sounded best?",
        "homework_text": "Record a two-minute route explanation. Use four prepositions of movement and one recommendation.",
        "closing": "Close: recommend one place in your town."
    },
    {
        "id": "en-spoken-a2-real-world-transaction-simulations-and-unit-review",
        "title": "Real-World Transaction Simulations & Unit Review",
        "duration": 60,
        "canDo": "I can complete several service interactions and resolve problems.",
        "objectives": [
            "combine requests, complaints and directions",
            "resolve three service problems politely",
            "review Unit 2 language"
        ],
        "materials": "Three errand cards, a city map, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes three short service interactions: a shop return, a hotel complaint and a split bill. Evidence: recorded simulations and teacher observation.",
        "prior": "Recycles Lessons 31–34.",
        "next": "Lesson 36 focuses on a formal shop complaint.",
        "vocab": ["assist", "resolution", "satisfaction", "confirmation", "much appreciated", "service"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Keep a calm, polite tone: Could you HELP me? There's a PROBlem with... What's the resoLUtion? Much apPREciated.",
        "warmup": "Which service situation makes you most nervous: a complaint, a hotel problem or a restaurant bill?",
        "warmup_placeholder": "I find ... most difficult because ... .",
        "retrieval": [
            "How do you start a complaint politely?",
            "How do you ask for a refund?",
            "How do you ask for a room change?",
            "How do you split a bill?",
            "How do you thank someone for help?"
        ],
        "chunks": [
            "I'd like to ...",
            "There's a problem with ...",
            "Could you help me ...?",
            "What's the resolution?",
            "Could I have confirmation?",
            "Much appreciated."
        ],
        "chunk_questions": [
            "Can I help you?",
            "What's the problem?",
            "What would you like me to do?",
            "Would you like a refund or replacement?",
            "Is there anything else?"
        ],
        "chunk_test": ("Which phrase asks for a solution?", ["I'd like to complain.", "What's the resolution?", "Much appreciated."]),
        "chunk_input": "One problem: ...",
        "pron_lines": ["Could you HELP me?", "There's a PROBlem with...", "What's the resoLUtion?", "Much apPREciated."],
        "pron_test": ("Which word is strongest in 'There's a problem with the bill'?", ["There's", "problem", "bill"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Could you help me with this?\nCould I have a refund?\nCould we split the bill?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Could you to help me?", "Could you help me?", "Could you helping me?"]),
        "grammar_input": "Write one request: Could you ...?",
        "dialogue": "A: Excuse me, could you help me? There's a problem with this shirt.\nB: What's wrong with it?\nA: It's damaged, and I'd like a refund.\nB: Of course. Have you got the receipt?\nA: Yes. Could I have confirmation of the refund?\nB: Certainly. Here you are.",
        "comp_tests": [
            ("What is the problem?", ["The shirt is damaged", "The shirt is too big", "The receipt is missing"]),
            ("What does A ask for?", ["Confirmation of the refund", "A new shirt", "A manager"]),
        ],
        "comp_input": "What does B ask for? ...",
        "task_bullets": [
            "Complete three errands: shop return, hotel complaint, split bill.",
            "Use polite requests and complaint language.",
            "Resolve each problem with one solution.",
            "Thank the person and confirm the result."
        ],
        "task_input": "There's a problem with ... . Could you ...?",
        "errors": ["I want complain.", "Could you to help me?", "I need resolution now.", "Give me refund."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one confirmation question and one thank-you.",
        "adapt": ["Easier: complete two errands.", "Harder: add a time limit and a difficult customer.", "Group: city errand sprint with three stations."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which interaction went best? Which phrase will you reuse?",
        "homework_text": "Record three short service interactions: a return, a hotel problem and a split bill.",
        "closing": "Close: say one phrase that makes a complaint sound polite."
    },
    {
        "id": "grounds-for-complaint",
        "title": "Grounds for Complaint",
        "duration": 50,
        "canDo": "I can make a complaint in a shop.",
        "objectives": [
            "use the present perfect for a past purchase with a present problem",
            "use too and enough to describe the fault",
            "ask for a refund, replacement or manager"
        ],
        "materials": "Faulty-product cards, receipts, a complaint form, a shared notes sheet and a voice recorder.",
        "assessment": "The learner makes a formal shop complaint and requests a solution. Evidence: recorded role-play and teacher observation of present perfect and too/enough.",
        "prior": "Recycles complaint language from Lessons 31 and 35.",
        "next": "Lesson 37 moves to sustainability and carbon footprints.",
        "vocab": ["complaint", "refund", "faulty", "damaged", "receipt", "service", "manager", "apology"],
        "grammar": [
            ("present-perfect-form-use", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/present-perfect-form-use.html"),
            ("too-and-enough", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/too-and-enough.html"),
        ],
        "phonetics": "Stress the complaint: I've HAD this for two weeks. It's TOO noisy. It isn't WORKing. I'd like to speak to the MANager.",
        "warmup": "What makes you complain in a shop or restaurant? Do you complain directly or online?",
        "warmup_placeholder": "I complain when ... . I usually ... .",
        "retrieval": [
            "What do you say when you want a refund?",
            "How do you describe a faulty product?",
            "Do you ask for the manager? Why?",
            "What is good complaint service?",
            "Have you ever written a complaint?"
        ],
        "chunks": [
            "I'd like to complain about ...",
            "I've had this for ...",
            "It's faulty.",
            "I've already tried ...",
            "I'd like a refund / replacement.",
            "Could I speak to the manager?"
        ],
        "chunk_questions": [
            "Can I help you?",
            "What's the problem?",
            "How long have you had it?",
            "Have you tried using it?",
            "What would you like us to do?"
        ],
        "chunk_test": ("Which sentence uses the present perfect?", ["I bought it last week.", "I've had it for two weeks.", "I'm buying it now."]),
        "chunk_input": "One complaint: ...",
        "pron_lines": ["I've HAD this for two weeks.", "It's TOO noisy.", "It isn't WORKing.", "Could I speak to the MANager?"],
        "pron_test": ("Which word is strongest in 'It isn't working'?", ["It", "isn't", "working"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-present-perfect-form-use", "I've had this kettle for two weeks.\nIt's stopped working.\nI've already tried a different plug."),
            ("en-a2-too-and-enough", "It's too noisy.\nThe cable isn't long enough.\nIt's too expensive for a faulty item."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I have this for two weeks.", "I've had this for two weeks.", "I had this since two weeks."]),
        "grammar_input": "Describe the complaint: I've had ... for ... .",
        "dialogue": "A: I'd like to complain about this kettle.\nB: What's the problem?\nA: I've had it for two weeks and it's stopped working. It's faulty.\nB: Have you tried a different plug?\nA: Yes, I've already tried that. I'd like a refund.\nB: I can offer a replacement, but I'll need the receipt.",
        "comp_tests": [
            ("How long has A had the kettle?", ["Two weeks", "Two days", "Two months"]),
            ("What does A want?", ["A refund", "A new plug", "A manager"]),
        ],
        "comp_input": "What does B need? ...",
        "task_bullets": [
            "Make a formal complaint about a faulty item.",
            "Use the present perfect and too/enough.",
            "Ask for a refund, replacement or manager.",
            "Respond to one alternative politely."
        ],
        "task_input": "I'd like to complain about ... . I've had it for ... .",
        "errors": ["I have this for two weeks.", "It's too much faulty.", "I want refund.", "I've already tried it, no?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one detail about what you have already tried.",
        "adapt": ["Easier: complain about one simple fault.", "Harder: no receipt and a manager request.", "Group: complaint desk with three customers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which complaint was most convincing? Which solution was fairest?",
        "homework_text": "Record a two-minute shop complaint. Use the present perfect and too/enough.",
        "closing": "Close: say one thing a shop should do when a product is faulty."
    },
    {
        "id": "en-spoken-a2-avito-carbon-footprint-a2",
        "title": "Avito Carbon Footprint A2",
        "duration": 50,
        "canDo": "I can discuss ways to reduce my carbon footprint.",
        "objectives": [
            "compare choices with comparatives and superlatives",
            "discuss transport, food, energy and waste",
            "agree on the best change"
        ],
        "materials": "Carbon-footprint choice cards, a comparison chart, a shared notes sheet and a voice recorder.",
        "assessment": "The learner compares five everyday choices and agrees on the best change. Evidence: recorded discussion and teacher observation of comparatives.",
        "prior": "Recycles comparatives from A2 Unit 1 Lesson 3.",
        "next": "Lesson 38 moves to asking for and offering help.",
        "vocab": ["carbon", "footprint", "recycle", "transport", "energy", "waste", "local", "impact", "reduce", "choice"],
        "grammar": [
            ("comparatives-and-superlatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/comparatives-and-superlatives.html"),
        ],
        "phonetics": "Stress the comparison: It's BET-ter than driving. The BIG-gest impact is food. The MOST effective choice is...",
        "warmup": "What do you do to reduce waste or save energy? What is easy and what is difficult?",
        "warmup_placeholder": "I ... to reduce waste. It is ... because ... .",
        "retrieval": [
            "How do you travel to work or school?",
            "Do you recycle? What do you recycle?",
            "Do you buy local food?",
            "How do you save energy at home?",
            "What is the biggest environmental problem in your town?"
        ],
        "chunks": [
            "I try to ...",
            "It's better than ...",
            "I could ...",
            "The biggest impact is ...",
            "For example, ...",
            "I'd rather ..."
        ],
        "chunk_questions": [
            "What do you do to reduce your footprint?",
            "Is public transport better than driving?",
            "What is the biggest impact?",
            "What could you change easily?",
            "Which choice is the most effective?"
        ],
        "chunk_test": ("Which sentence compares two choices?", ["I recycle.", "Public transport is better than driving.", "The impact is big."]),
        "chunk_input": "One comparison: ...",
        "pron_lines": ["It's BET-ter than driving.", "The BIG-gest impact is food.", "The MOST effective choice is...", "I'd RATH-er walk."],
        "pron_test": ("Which word is strongest in 'the biggest impact'?", ["the", "biggest", "impact"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-comparatives-and-superlatives", "Public transport is better than driving.\nCycling is the most effective choice.\nThe biggest impact is food waste.\nLocal food is cheaper than imported food."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Cycling is more better than driving.", "Cycling is better than driving.", "Cycling is the best than driving."]),
        "grammar_input": "Write one comparison: ... is ... than ... .",
        "dialogue": "A: What do you do to reduce your carbon footprint?\nB: I cycle to work. It's better than driving, and it's cheaper.\nA: What's the biggest impact?\nB: I think food waste is the biggest problem.\nA: I could buy more local food. Which choice is the most effective?\nB: Probably eating less meat. It's the most effective change for most people.",
        "comp_tests": [
            ("What does B do to reduce their footprint?", ["Cycle to work", "Fly less", "Buy more clothes"]),
            ("What is the biggest problem for B?", ["Food waste", "Transport", "Energy"]),
        ],
        "comp_input": "Which choice is the most effective? ...",
        "task_bullets": [
            "Compare five everyday choices.",
            "Use three comparatives and two superlatives.",
            "Agree on the best change for each person.",
            "Give one example from your own life."
        ],
        "task_input": "I try to ... . It's better than ... .",
        "errors": ["Cycling is more better.", "It's the most cheapest.", "I can to reduce waste.", "The biggest impact are food."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one cost benefit and one difficulty.",
        "adapt": ["Easier: compare three choices.", "Harder: compare a city and a village lifestyle.", "Group: create a class sustainability challenge."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which choice was easiest? Which comparison was clearest?",
        "homework_text": "Record a two-minute carbon-footprint discussion. Compare five choices and choose the best change.",
        "closing": "Close: say one change you could make this week."
    },
    {
        "id": "en-spoken-a2-avito-lending-helping-hand-a2",
        "title": "Avito Lending Helping Hand A2",
        "duration": 50,
        "canDo": "I can ask for and offer help.",
        "objectives": [
            "use can and could to ask for help",
            "use borrow and lend correctly",
            "promise to return something"
        ],
        "materials": "Favour cards, household-object cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner asks for three favours, offers one and agrees a return time. Evidence: recorded role-play and teacher observation of borrow/lend.",
        "prior": "Recycles requests from Lessons 31–37.",
        "next": "Lesson 39 moves to helping stray animals.",
        "vocab": ["lend", "borrow", "help", "favour", "return", "neighbour", "tool", "need", "ask", "grateful"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the favour: Could you LEND me a drill? Can I BORROW your ladder? I'll GIVE it BACK tomorrow. I OWE you one.",
        "warmup": "When did you last ask a neighbour or friend for help? What did you need?",
        "warmup_placeholder": "I last asked ... for ... . They ... .",
        "retrieval": [
            "What do you borrow from friends?",
            "Do you lend your things? Why?",
            "How do you ask for a favour politely?",
            "What do you say when someone helps you?",
            "What happens if you don't return something?"
        ],
        "chunks": [
            "Could you lend me ...?",
            "Can I borrow ...?",
            "I'll give it back ...",
            "Of course.",
            "I'm afraid I can't.",
            "Thanks, I owe you one."
        ],
        "chunk_questions": [
            "Could you lend me a drill?",
            "Can I borrow your ladder?",
            "When will you give it back?",
            "Do you need any help?",
            "Can I do anything for you?"
        ],
        "chunk_test": ("Which sentence asks to use something temporarily?", ["Could you lend me a drill?", "I'll buy a drill.", "I have a drill."]),
        "chunk_input": "One favour: ...",
        "pron_lines": ["Could you LEND me a drill?", "Can I BORROW your ladder?", "I'll GIVE it BACK tomorrow.", "I OWE you one."],
        "pron_test": ("Which word is strongest in 'I'll give it back tomorrow'?", ["give", "back", "tomorrow"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Could you lend me a drill?\nCan I borrow your ladder?\nCould I ask you a favour?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Can you borrow me a drill?", "Can you lend me a drill?", "Can I lend your drill?"]),
        "grammar_input": "Write a request: Could you lend me ...?",
        "dialogue": "A: Hi, could you lend me a drill? I need to fix a shelf.\nB: Of course. When do you need it?\nA: This afternoon. I'll give it back tomorrow.\nB: No problem. Do you need any help?\nA: No, thanks. I owe you one.\nB: Don't worry about it.",
        "comp_tests": [
            ("What does A need?", ["A drill", "A ladder", "A shelf"]),
            ("When will A return it?", ["Tomorrow", "Next week", "Tonight"]),
        ],
        "comp_input": "What does B offer? ...",
        "task_bullets": [
            "Ask for three favours politely.",
            "Offer one favour in return.",
            "Agree a return time for each item.",
            "Refuse one request politely."
        ],
        "task_input": "Could you lend me ...? I'll give it back ... .",
        "errors": ["Can you borrow me a drill?", "Can I lend your drill?", "I'll give back it tomorrow.", "I lend it from my neighbour."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason for the favour and one thank-you.",
        "adapt": ["Easier: ask for one item.", "Harder: refuse one request and suggest an alternative.", "Group: neighbourhood help exchange."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which request was most polite? Which return promise was clearest?",
        "homework_text": "Record a two-minute favour conversation. Ask for two things, offer one and agree a return time.",
        "closing": "Close: say one thing you would lend to a neighbour."
    },
    {
        "id": "avito-helping-stray-animals-a2",
        "title": "Avito Helping Stray Animals A2",
        "duration": 50,
        "canDo": "I can discuss helping stray animals.",
        "objectives": [
            "use should, could and have to for suggestions",
            "discuss volunteering, donating and adopting",
            "agree on a community action"
        ],
        "materials": "Animal-shelter cards, a community action plan, a shared notes sheet and a voice recorder.",
        "assessment": "The learner discusses three ways to help stray animals and agrees on one action. Evidence: recorded discussion and teacher observation of should/have to.",
        "prior": "Recycles advice and obligation language from Lessons 23 and 29.",
        "next": "Lesson 40 moves to the life cycle of a bottle.",
        "vocab": ["stray", "animal", "shelter", "feed", "adopt", "volunteer", "donate", "care", "rescue", "community"],
        "grammar": [
            ("present-simple", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/present-simple.html"),
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the suggestion: We SHOULD help. We COULD volunteer. We HAVE to feed them. What ABOUT a shelter?",
        "warmup": "Are there stray animals in your town? What do people do about them?",
        "warmup_placeholder": "There are ... . People ... .",
        "retrieval": [
            "What animals do people keep as pets?",
            "What does a shelter need?",
            "How can people help animals?",
            "Is it better to adopt or buy a pet?",
            "What should a community do about stray animals?"
        ],
        "chunks": [
            "We should ...",
            "We could ...",
            "I think we need to ...",
            "For example, ...",
            "What about ...?",
            "That's a good idea."
        ],
        "chunk_questions": [
            "What should we do to help?",
            "Could we volunteer at a shelter?",
            "What do stray animals need?",
            "What about donating food?",
            "Is adopting a good idea?"
        ],
        "chunk_test": ("Which sentence makes a suggestion?", ["We should volunteer.", "We volunteered last year.", "The shelter is old."]),
        "chunk_input": "One suggestion: ...",
        "pron_lines": ["We SHOULD help.", "We COULD volunteer.", "We HAVE to feed them.", "What ABOUT a shelter?"],
        "pron_test": ("Which word is strongest in 'We should help'?", ["We", "should", "help"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-present-simple", "Stray animals need food and water.\nThe shelter takes care of them.\nVolunteers walk the dogs every day."),
            ("en-a2-have-to-must-mustnt", "We should help the shelter.\nWe could donate food.\nWe have to be responsible pet owners."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["We should to help.", "We should help.", "We should helping."]),
        "grammar_input": "Write a suggestion: We should ... .",
        "dialogue": "A: There are many stray cats near my building. What should we do?\nB: We should contact a shelter. They can rescue them.\nA: Could we volunteer there?\nB: Yes, and we could collect food from neighbours.\nA: What about adopting one?\nB: That's a good idea, but we have to be ready for the responsibility.",
        "comp_tests": [
            ("What problem are they discussing?", ["Stray cats", "A lost dog", "A new pet shop"]),
            ("What does B suggest first?", ["Contact a shelter", "Adopt a cat", "Buy food"]),
        ],
        "comp_input": "What do they have to be ready for? ...",
        "task_bullets": [
            "Discuss three ways to help stray animals.",
            "Use should, could and have to.",
            "Agree on one community action.",
            "Explain who will do what."
        ],
        "task_input": "We should ... . We could ... .",
        "errors": ["We should to help.", "We must helping.", "There is many strays.", "What about to volunteer?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one benefit and one difficulty.",
        "adapt": ["Easier: discuss two actions.", "Harder: plan a fundraising event.", "Group: create a community action plan."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which action is most realistic? Which suggestion was clearest?",
        "homework_text": "Record a two-minute discussion about helping stray animals. Suggest three actions and choose one.",
        "closing": "Close: say one thing your community could do for animals."
    },
    {
        "id": "en-spoken-a2-life-cycle-of-a-bottle",
        "title": "Life Cycle of a Bottle",
        "duration": 50,
        "canDo": "I can explain the life cycle of a bottle.",
        "objectives": [
            "use the present and past simple passive",
            "order a process with first, then, after that, finally",
            "explain recycling and waste"
        ],
        "materials": "Bottle life-cycle pictures, a process chart, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains the life cycle of a bottle and orders the pictures correctly. Evidence: recorded explanation and teacher observation of the passive.",
        "prior": "Recycles sequencing and environment language from Lesson 37.",
        "next": "Lesson 41 moves to selling services.",
        "vocab": ["bottle", "plastic", "recycle", "produce", "use", "throw away", "reuse", "waste", "environment", "process"],
        "grammar": [
            ("present-and-past-simple-passive", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/present-and-past-simple-passive.html"),
        ],
        "phonetics": "Stress the process verbs: It is MADE from plastic. It is USED once. It is THROWN away. It can be reCY-cled.",
        "warmup": "How many plastic bottles do you use in a week? What happens to them after you throw them away?",
        "warmup_placeholder": "I use about ... bottles a week. After that, ... .",
        "retrieval": [
            "What is a plastic bottle made of?",
            "How long does plastic take to decompose?",
            "What can be recycled?",
            "What happens at a recycling centre?",
            "How can we use fewer bottles?"
        ],
        "chunks": [
            "First, ...",
            "It is made ...",
            "It is used ...",
            "Then it is ...",
            "It can be recycled.",
            "Finally, ..."
        ],
        "chunk_questions": [
            "What is the first step?",
            "What is the bottle made of?",
            "What happens after it is used?",
            "Can it be recycled?",
            "What is the final step?"
        ],
        "chunk_test": ("Which sentence uses the passive?", ["People make bottles from plastic.", "Bottles are made from plastic.", "We make bottles."]),
        "chunk_input": "One process step: ...",
        "pron_lines": ["It is MADE from plastic.", "It is USED once.", "It is THROWN away.", "It can be reCY-cled."],
        "pron_test": ("Which word is strongest in 'It is made from plastic'?", ["It", "made", "plastic"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-present-and-past-simple-passive", "Present: Bottles are made from plastic. Water is sold in bottles.\nPast: The bottle was thrown away. It was recycled last week."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["The bottle is make from plastic.", "The bottle is made from plastic.", "The bottle makes from plastic."]),
        "grammar_input": "Write one passive sentence: It is ... .",
        "dialogue": "A: Can you explain the life cycle of a bottle?\nB: First, oil is turned into plastic. Then the bottle is made and filled with water.\nA: What happens after we use it?\nB: It is thrown away or recycled. If it is recycled, it is cleaned and made into a new bottle.\nA: And if it isn't recycled?\nB: It goes to landfill and stays there for hundreds of years.",
        "comp_tests": [
            ("What is the bottle made from?", ["Oil-based plastic", "Glass", "Paper"]),
            ("What happens if it isn't recycled?", ["It goes to landfill", "It disappears", "It becomes food"]),
        ],
        "comp_input": "What is the final step? ...",
        "task_bullets": [
            "Explain the life cycle of a bottle.",
            "Use five passive sentences.",
            "Order the pictures correctly.",
            "Add one way to reduce plastic waste."
        ],
        "task_input": "First, ... . Then, ... . Finally, ... .",
        "errors": ["The bottle is make from plastic.", "It was threw away.", "It is use once.", "People is recycle it."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one environmental impact and one solution.",
        "adapt": ["Easier: explain four steps.", "Harder: compare a plastic bottle and a glass bottle.", "Group: present a recycling process."],
        "adapt_input": "One extra step I will add: ...",
        "review": "Review: which step was clearest? Which passive sentence was correct?",
        "homework_text": "Record a two-minute explanation of a bottle's life cycle. Use five passive sentences.",
        "closing": "Close: say one thing you can reuse instead of throwing away."
    },
    {
        "id": "en-spoken-a2-avito-selling-services-freelance-a2",
        "title": "Avito Selling Services Freelance A2",
        "duration": 50,
        "canDo": "I can offer a service and negotiate the terms.",
        "objectives": [
            "describe a service you can offer",
            "ask about price, time and what is included",
            "negotiate politely"
        ],
        "materials": "Service advert cards, a simple contract, a shared notes sheet and a voice recorder.",
        "assessment": "The learner offers a service, answers three client questions and agrees terms. Evidence: recorded negotiation and teacher observation of question forms.",
        "prior": "Recycles work and service language from Lessons 31–40.",
        "next": "Lesson 42 moves to asking for and giving advice.",
        "vocab": ["service", "freelance", "client", "price", "skill", "advertise", "agree", "deliver", "review", "payment"],
        "grammar": [
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Stress the terms: How much do you CHARGE? What's IN-cluded? When can you START? Could you do it for...?",
        "warmup": "What skill could you offer as a freelance service? What would you charge?",
        "warmup_placeholder": "I could offer ... . I would charge ... .",
        "retrieval": [
            "What services do people sell online?",
            "How do you choose a freelancer?",
            "What is a fair price for a small job?",
            "What should be included in the price?",
            "How do you pay online safely?"
        ],
        "chunks": [
            "I can help you with ...",
            "How much do you charge?",
            "What's included?",
            "When can you start?",
            "Could you do it for ...?",
            "That works for me."
        ],
        "chunk_questions": [
            "What service do you offer?",
            "How much do you charge?",
            "What's included in the price?",
            "When can you start?",
            "Can you deliver by Friday?"
        ],
        "chunk_test": ("Which question asks about price?", ["What's included?", "How much do you charge?", "When can you start?"]),
        "chunk_input": "One service: ...",
        "pron_lines": ["How much do you CHARGE?", "What's IN-cluded?", "When can you START?", "Could you do it for...?"],
        "pron_test": ("Which word is strongest in 'How much do you charge?'", ["How", "much", "charge"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-question-forms", "What service do you offer?\nHow much do you charge?\nWhat's included in the price?\nWhen can you start?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How much you charge?", "How much do you charge?", "How much does you charge?"]),
        "grammar_input": "Write a client question: ...?",
        "dialogue": "A: I saw your advert. You offer website help, right?\nB: Yes, I can help with small websites and photos.\nA: How much do you charge?\nB: Fifty pounds for a simple page. It includes two changes.\nA: Could you do it for forty? I'm on a small budget.\nB: I can do forty-five if you pay today. That works for me.",
        "comp_tests": [
            ("What service does B offer?", ["Website help", "Cooking", "Tutoring"]),
            ("What price do they agree?", ["Forty-five pounds", "Fifty pounds", "Forty pounds"]),
        ],
        "comp_input": "What is included in the price? ...",
        "task_bullets": [
            "Offer a freelance service.",
            "Answer three client questions about price, time and scope.",
            "Negotiate one change politely.",
            "Confirm the final terms."
        ],
        "task_input": "I can help you with ... . It costs ... .",
        "errors": ["How much you charge?", "I can to help you.", "What includes?", "I want fifty pound."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one deadline and one extra service.",
        "adapt": ["Easier: offer one simple service.", "Harder: negotiate a discount and a deadline.", "Group: client and freelancer speed meetings."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which service sounded most useful? Which negotiation was fairest?",
        "homework_text": "Record a two-minute freelance negotiation. Offer a service, ask three questions and agree terms.",
        "closing": "Close: say one skill you could sell online."
    },
    {
        "id": "en-spoken-a2-if-you-ask-advice",
        "title": "If You Ask Advice",
        "duration": 50,
        "canDo": "I can ask for and give advice.",
        "objectives": [
            "use the second conditional to imagine options",
            "give advice with should and have to",
            "ask for and respond to advice"
        ],
        "materials": "Problem cards, advice cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner presents a problem, asks for advice and responds to two suggestions. Evidence: recorded conversation and teacher observation of second conditional.",
        "prior": "Recycles advice language from Lessons 23 and 29.",
        "next": "Lesson 43 moves to borrowing and lending.",
        "vocab": ["advice", "problem", "option", "suggest", "consider", "choose", "risk", "better", "listen", "decide"],
        "grammar": [
            ("second-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/second-conditional.html"),
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the advice: If I WERE you, I'd... . You SHOULD consider... . What WOULD you do if...? That's a good I-DEA.",
        "warmup": "Who do you ask for advice when you have a problem? Why?",
        "warmup_placeholder": "I ask ... for advice because ... .",
        "retrieval": [
            "What do you do when you have a difficult choice?",
            "Do you listen to advice from friends?",
            "Have you ever regretted a decision?",
            "What is good advice?",
            "Do you prefer to decide alone or with others?"
        ],
        "chunks": [
            "If I were you, I'd ...",
            "You should ...",
            "Have you thought about ...?",
            "What would you do if ...?",
            "I'm not sure ...",
            "That's a good idea."
        ],
        "chunk_questions": [
            "What's the problem?",
            "What would you do if you were me?",
            "Should I take the job?",
            "Have you thought about moving?",
            "What are my options?"
        ],
        "chunk_test": ("Which sentence gives advice?", ["If I were you, I'd wait.", "I waited last year.", "I'm waiting now."]),
        "chunk_input": "One piece of advice: ...",
        "pron_lines": ["If I WERE you, I'd...", "You SHOULD consider...", "What WOULD you do if...?", "That's a good I-DEA."],
        "pron_test": ("Which word is strongest in 'If I were you, I'd wait'?", ["If", "were", "wait"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-second-conditional", "If I were you, I'd take the job.\nIf you moved, you'd have more opportunities.\nWhat would you do if you had more time?"),
            ("en-a2-have-to-must-mustnt", "You should consider the cost.\nYou have to decide soon.\nYou mustn't rush."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["If I would be you, I'd wait.", "If I were you, I'd wait.", "If I am you, I'd wait."]),
        "grammar_input": "Write advice: If I were you, I'd ... .",
        "dialogue": "A: I have a job offer in another city, but I'm not sure.\nB: What would you do if you were me?\nA: That's the problem. I don't know.\nB: If I were you, I'd compare the salary and the cost of living.\nA: Good idea. I'm also worried about leaving my friends.\nB: You should consider how often you could visit. You mustn't rush the decision.",
        "comp_tests": [
            ("What is A's problem?", ["A job offer in another city", "A difficult exam", "A family argument"]),
            ("What does B advise first?", ["Compare salary and cost of living", "Refuse the job", "Move immediately"]),
        ],
        "comp_input": "What is A worried about? ...",
        "task_bullets": [
            "Present a real or invented problem.",
            "Ask for advice with What would you do if...?",
            "Give two pieces of advice with should and If I were you.",
            "Respond to each suggestion."
        ],
        "task_input": "I have a problem: ... . What would you do?",
        "errors": ["If I would be you...", "You should to wait.", "What you would do?", "I must to decide."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one risk and one benefit of each option.",
        "adapt": ["Easier: discuss one option.", "Harder: compare three options and choose.", "Group: advice panel with three problems."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which advice was most useful? Which conditional was correct?",
        "homework_text": "Record a two-minute advice conversation. Present a problem and give three suggestions.",
        "closing": "Close: say one piece of advice you often give."
    },
    {
        "id": "borrowing-and-lending",
        "title": "Borrowing and Lending",
        "duration": 50,
        "canDo": "I can borrow and lend things politely.",
        "objectives": [
            "use Can I borrow...? and Could you lend me...?",
            "agree when to return something",
            "refuse a request politely"
        ],
        "materials": "Everyday-object cards, a return-date sheet, a shared notes sheet and a voice recorder.",
        "assessment": "The learner borrows three items, lends one and agrees return times. Evidence: recorded role-play and teacher observation of borrow/lend.",
        "prior": "Recycles favour language from Lesson 38.",
        "next": "Unit 3 moves to health and lifestyle.",
        "vocab": ["borrow", "lend", "return", "owe", "money", "book", "charger", "favour", "promise", "remind"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the request and promise: Can I BORROW your charger? Could you LEND me the book? I'll GIVE it BACK tomorrow. I OWE you one.",
        "warmup": "What do people often borrow from friends? Do you always return things on time?",
        "warmup_placeholder": "People often borrow ... . I ... return things on time.",
        "retrieval": [
            "What have you borrowed recently?",
            "Do you lend money to friends?",
            "What do you say if you forget to return something?",
            "How do you remind someone politely?",
            "Is it OK to borrow without asking?"
        ],
        "chunks": [
            "Can I borrow ...?",
            "Could you lend me ...?",
            "I'll give it back tomorrow.",
            "I owe you one.",
            "No problem.",
            "I'm afraid I need it."
        ],
        "chunk_questions": [
            "Can I borrow your charger?",
            "Could you lend me a book?",
            "When will you return it?",
            "Do you need it today?",
            "Can I do anything for you?"
        ],
        "chunk_test": ("Which sentence asks to use something temporarily?", ["I'll buy your charger.", "Can I borrow your charger?", "I have a charger."]),
        "chunk_input": "One borrowing request: ...",
        "pron_lines": ["Can I BORROW your charger?", "Could you LEND me the book?", "I'll GIVE it BACK tomorrow.", "I OWE you one."],
        "pron_test": ("Which word is strongest in 'I'll give it back tomorrow'?", ["give", "back", "tomorrow"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Can I borrow your charger?\nCould you lend me the book?\nCould I borrow some money until Friday?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Can you borrow me your charger?", "Can I borrow your charger?", "Can I lend your charger?"]),
        "grammar_input": "Write a request: Can I borrow ...?",
        "dialogue": "A: Can I borrow your charger? My phone is dead.\nB: Sure. When do you need it back?\nA: I'll give it back tomorrow morning.\nB: No problem. I have another one.\nA: Thanks, I owe you one. Could you also lend me your umbrella?\nB: I'm afraid I need it today.",
        "comp_tests": [
            ("What does A borrow?", ["A charger", "An umbrella", "A book"]),
            ("Why does B refuse the second request?", ["B needs the umbrella", "B doesn't have one", "B is angry"]),
        ],
        "comp_input": "When will A return the charger? ...",
        "task_bullets": [
            "Borrow three items politely.",
            "Lend one item and agree a return time.",
            "Refuse one request politely.",
            "Remind your partner about a return."
        ],
        "task_input": "Can I borrow ...? I'll give it back ... .",
        "errors": ["Can you borrow me your charger?", "Can I lend your charger?", "I'll give back it tomorrow.", "I borrow it to you."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason and one alternative offer.",
        "adapt": ["Easier: borrow one item.", "Harder: borrow money and agree a repayment plan.", "Group: borrow-and-lend market with three items."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which request was most polite? Which refusal was kindest?",
        "homework_text": "Record a two-minute borrowing conversation. Borrow two items, lend one and agree return times.",
        "closing": "Close: say one thing you always return on time."
    },
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        lesson["unit"] = UNIT2
        data = builder.build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
