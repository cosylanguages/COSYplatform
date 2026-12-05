#!/usr/bin/env python3
"""Build B2 practical English lessons 1-11: arrival, home, work and health."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-b2"
UNIT = "B2 Spoken English. Arrival, Home, Work & Health"
WRITE = "--write" in sys.argv

spec = importlib.util.spec_from_file_location(
    "a2_builder", ROOT / "scripts" / "lesson-build" / "build_spoken_a2_unit1_topics.py"
)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def L(**kw):
    base = {
        "materials": "Prompt cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes the task and answers three follow-up questions. Evidence: recorded task and teacher observation.",
        "homework_text": "Record a two-minute response using the lesson language.",
        "prior": "Recycles the previous lesson.",
        "next": "Moves to the next lesson.",
        "phonetics": "Stress the key words and keep a natural, clear intonation.",
        "warmup_placeholder": "My answer: ...",
        "chunk_input": "One sentence: ...",
        "pron_input": "Record yourself saying the four lines.",
        "grammar_input": "Write one sentence: ...",
        "comp_input": "One detail from the dialogue: ...",
        "task_input": "My answer: ...",
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one detail and one follow-up question.",
        "adapt": ["Easier: use fewer details.", "Harder: add a problem and a solution.", "Group: repeat with different roles."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which phrase was most useful?",
        "closing": "Close: say one sentence you can use today.",
    }
    base.update(kw)
    return base


LESSONS = [
    L(
        id="visa-interview",
        title="The visa interview",
        duration=60,
        canDo="I can roleplay a visa interview.",
        objectives=["explain purpose and travel plans", "provide evidence and proof", "answer formal questions clearly"],
        vocab=["visa", "interview", "purpose", "document", "sponsor", "intention", "return", "proof", "officer", "approve"],
        grammar=[("present-tenses-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/present-tenses-review.html"), ("wh-questions-in-the-past", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/wh-questions-in-the-past.html")],
        chunks=["I'm applying for ...", "My purpose is ...", "I have ...", "I intend to ...", "I can prove ...", "I'll return because ..."],
        chunk_questions=["Why do you want this visa?", "How long will you stay?", "Who is sponsoring you?", "What proof do you have?", "When will you return?"],
        chunk_test=("Which phrase states purpose?", ["I have a passport.", "My purpose is to study.", "I am from Spain."]),
        pron_lines=["I'm AP-ply-ing for a visa.", "My PUR-pose is to study.", "I can PROVE it.", "I'll reTURN in June."],
        pron_test=("Which word is strongest in 'My purpose is to study'?", ["purpose", "study", "my"]),
        grammar_focus=[("en-b2-present-tenses-review", "I have a place at a university.\nI'm studying business.\nI've been accepted for September."), ("en-b1-wh-questions-in-the-past", "Why did you choose this course?\nWhen did you apply?\nWhat did you study before?")],
        grammar_test=("Choose the correct sentence.", ["I have apply for a visa.", "I have applied for a visa.", "I am applied for a visa."]),
        dialogue="Officer: Why do you want this visa?\nApplicant: My purpose is to study business. I have a place at a university in Boston.\nOfficer: How will you pay?\nApplicant: My sponsor is my uncle. I can prove his income.\nOfficer: When will you return?\nApplicant: In June, after the course.",
        comp_tests=[("Why does the applicant want the visa?", ["To study business", "To work", "To visit family"]), ("Who is the sponsor?", ["The applicant's uncle", "The university", "A friend"])],
        task_bullets=["Roleplay a visa interview.", "State purpose and duration.", "Provide two pieces of evidence.", "Explain your return plan."],
        errors=["My purpose is study.", "I have apply.", "I can proof it.", "I return in June."],
        retrieval=["Have you ever applied for a visa?", "Why do people travel to the USA?", "What documents are important?", "How do you prove your plans?", "What makes a strong interview answer?"],
        warmup="What would you say in a visa interview?",
        task_input="My purpose is ... . I can prove ... .",
        closing="Close: say one document you must never forget."
    ),
    L(
        id="on-my-way-to-usa",
        title="On my way to the USA",
        duration=60,
        canDo="I can describe a journey to the USA.",
        objectives=["describe travel plans and arrival", "talk about customs and luggage", "narrate a journey"],
        vocab=["journey", "visa", "flight", "border", "luggage", "customs", "destination", "plan", "arrive", "document"],
        grammar=[("future-forms-expressing-future-time", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/future-forms-expressing-future-time.html"), ("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html")],
        chunks=["I'm flying to ...", "I'll arrive ...", "I had to ...", "At customs, ...", "My luggage ...", "I'm planning to ..."],
        chunk_questions=["Where are you flying?", "When will you arrive?", "What happened at customs?", "Where is your luggage?", "What are you planning to do first?"],
        chunk_test=("Which sentence describes a future arrangement?", ["I flew to New York.", "I'm flying to New York tomorrow.", "I fly to New York last year."]),
        pron_lines=["I'm FLY-ing to New York.", "I'll arRIVE at six.", "At CUS-toms...", "I'm PLAN-ning to..."],
        pron_test=("Which word is strongest in 'I'll arrive at six'?", ["arrive", "six", "I'll"]),
        grammar_focus=[("en-b2-future-forms-expressing-future-time", "I'm flying to New York tomorrow.\nI'll arrive at six in the evening.\nBy the time I get there, I'll have been travelling for ten hours."), ("en-b2-narrative-tenses", "I had checked in when the flight was delayed.\nI was waiting at the gate when they called my name.")],
        grammar_test=("Choose the correct sentence.", ["I'm fly to New York tomorrow.", "I'm flying to New York tomorrow.", "I will flying to New York tomorrow."]),
        dialogue="A: Tell me about your journey to the USA.\nB: I'm flying to New York tomorrow. I'll arrive at six.\nA: Have you packed everything?\nB: Yes, but at customs I'll have to show my documents.\nA: What are you planning to do first?\nB: I'll take a taxi to my hotel.",
        comp_tests=[("Where is B flying?", ["New York", "Boston", "Chicago"]), ("What will B do first?", ["Take a taxi to the hotel", "Go shopping", "Visit a friend"])],
        task_bullets=["Describe a journey to the USA.", "Use two future forms.", "Explain what happens at customs.", "Talk about one travel problem."],
        errors=["I'm fly tomorrow.", "I will arriving at six.", "At customs I show documents.", "I'm planning take a taxi."],
        retrieval=["Have you travelled long-distance?", "What do you do at customs?", "How do you prepare for a flight?", "What is in your hand luggage?", "What surprises you about travel?"],
        warmup="What do you always take on a long flight?",
        task_input="I'm flying to ... . I'll ... .",
        closing="Close: say one thing you do first after landing."
    ),
    L(
        id="place-to-call-home",
        title="A place to call home",
        duration=60,
        canDo="I can discuss what makes a place feel like home.",
        objectives=["describe belonging and identity", "use relative clauses", "compare homes and communities"],
        vocab=["home", "belonging", "rent", "community", "settle", "comfortable", "move", "neighbourhood", "memory", "identity"],
        grammar=[("relative-clauses-review-and-deepening", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/relative-clauses-review-and-deepening.html")],
        chunks=["A place that ...", "What makes it home is ...", "I feel I belong when ...", "It's somewhere where ...", "I've settled ...", "Home is ..."],
        chunk_questions=["What makes a place feel like home?", "Where do you feel you belong?", "What do you miss most?", "Have you settled in?", "What makes a community?"],
        chunk_test=("Which sentence uses a relative clause?", ["I live in a flat.", "I live in a flat that has a balcony.", "My flat is nice."]),
        pron_lines=["A place that FEELS safe.", "What makes it HOME is...", "I feel I beLONG when...", "It's somewhere where..."],
        pron_test=("Which word is strongest in 'What makes it home is people'?", ["home", "people", "makes"]),
        grammar_focus=[("en-b2-relative-clauses-review-and-deepening", "A place that feels safe is home.\nThe neighbourhood where I grew up is special.\nPeople who make you feel welcome create home.")],
        grammar_test=("Choose the correct sentence.", ["The place where I grew up is special.", "The place which I grew up is special.", "The place where I grew up it is special."]),
        dialogue="A: What makes a place feel like home?\nB: A place where you feel safe and welcome.\nA: Is it about the flat?\nB: Partly, but mostly the people who live nearby.\nA: Have you settled in your new city?\nB: Slowly. The neighbours who helped me made a big difference.",
        comp_tests=[("What makes home according to B?", ["Safety and welcome", "A big flat", "A job"]), ("Who helped B settle in?", ["The neighbours", "The landlord", "The employer"])],
        task_bullets=["Describe a place you call home.", "Use three relative clauses.", "Explain what belonging means.", "Compare two homes."],
        errors=["A place where feels safe.", "The people which helped me.", "I have settled in slowly.", "Home is where people who..."],
        retrieval=["Where is home for you?", "What do you miss when you travel?", "Have you ever moved abroad?", "What makes a neighbourhood good?", "Can home be a person?"],
        warmup="What makes a place feel like home to you?",
        task_input="A place that ... . What makes it home is ... .",
        closing="Close: say one thing that makes you feel at home."
    ),
    L(
        id="hello-neighbors",
        title="Hello, neighbors!",
        duration=60,
        canDo="I can meet new neighbours and make a good impression.",
        objectives=["introduce yourself and ask questions", "discuss local area and boundaries", "offer and accept help"],
        vocab=["neighbour", "introduce", "community", "help", "noise", "boundary", "friendly", "local", "respect", "chat"],
        grammar=[("present-tenses-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/present-tenses-review.html"), ("wh-questions-in-the-past", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/wh-questions-in-the-past.html")],
        chunks=["I'm your new neighbour.", "I just moved in.", "Have you lived here long?", "Let me know if ...", "I'd love to ...", "Welcome to ..."],
        chunk_questions=["How long have you lived here?", "What's the area like?", "Do you know a good café?", "Is there a community group?", "How can we keep in touch?"],
        chunk_test=("Which phrase introduces yourself?", ["I just moved in.", "The area is quiet.", "I like it here."]),
        pron_lines=["I'm your NEW neigh-bour.", "I just MOVED in.", "Have you LIVED here long?", "Let me KNOW if..."],
        pron_test=("Which word is strongest in 'I just moved in'?", ["just", "moved", "in"]),
        grammar_focus=[("en-b2-present-tenses-review", "I've lived here for a week.\nI'm still unpacking.\nThe area feels friendly."), ("en-b1-wh-questions-in-the-past", "How long did you live there?\nWhy did you move?\nWhat did you like about it?")],
        grammar_test=("Choose the correct sentence.", ["I've lived here since a week.", "I've lived here for a week.", "I live here since a week."]),
        dialogue="A: Hi, I'm your new neighbour. I just moved in.\nB: Welcome! How long have you lived here?\nA: Only a week. The area seems friendly.\nB: It is. There's a community group that meets on Sundays.\nA: I'd love to join. Let me know when.",
        comp_tests=[("How long has A lived there?", ["A week", "A year", "A month"]), ("What does B invite A to join?", ["A community group", "A gym", "A book club"])],
        task_bullets=["Meet a new neighbour.", "Ask three questions about the area.", "Offer one piece of help.", "Agree on one way to stay in touch."],
        errors=["I've lived here since a week.", "I just move in.", "How long you lived here?", "Let me know when."],
        retrieval=["Do you know your neighbours?", "How do you welcome new neighbours?", "What makes a good neighbour?", "Have you ever had a neighbour problem?", "What community groups exist near you?"],
        warmup="How would you welcome a new neighbour?",
        task_input="I just ... . Have you ...?",
        closing="Close: say one thing a good neighbour does."
    ),
    L(
        id="weekend-rush",
        title="Weekend rush",
        duration=60,
        canDo="I can describe a weekend that went wrong.",
        objectives=["narrate a sequence of past events", "use past continuous and past perfect", "describe delays and exhaustion"],
        vocab=["weekend", "rush", "delay", "traffic", "plan", "cancel", "busy", "queue", "arrive", "exhausted"],
        grammar=[("en-b1-narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/narrative-tenses.html"), ("en-b2-narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html")],
        chunks=["I was ... when ...", "We had planned to ...", "Suddenly, ...", "We ended up ...", "By the time ...", "It was exhausting."],
        chunk_questions=["What were you doing?", "What had you planned?", "What went wrong?", "Where did you end up?", "How did you feel?"],
        chunk_test=("Which sentence sets the scene?", ["We cancelled the trip.", "We were waiting at the station.", "We arrived late."]),
        pron_lines=["I was WAIT-ing when...", "We had PLANNED to...", "SUDDEN-ly...", "We END-ed up..."],
        pron_test=("Which word is strongest in 'We ended up going home'?", ["ended", "home", "up"]),
        grammar_focus=[("en-b1-narrative-tenses", "We were waiting for the train when it was cancelled.\nWe had planned to visit the coast.\nWe ended up staying home."), ("en-b2-narrative-tenses", "By the time we arrived, the restaurant had closed.\nWe had been travelling for hours.")],
        grammar_test=("Choose the correct sentence.", ["We were waiting when the train cancelled.", "We were waiting when the train was cancelled.", "We waited when the train was cancelling."]),
        dialogue="A: How was your weekend?\nB: Terrible. We had planned to visit the coast, but the train was cancelled.\nA: What did you do?\nB: We were waiting for two hours. By the time we got home, everywhere was closed.\nA: That sounds exhausting.",
        comp_tests=[("What had B planned?", ["A trip to the coast", "A dinner", "A party"]), ("Why was the weekend bad?", ["The train was cancelled", "The food was cold", "It rained"])],
        task_bullets=["Describe a weekend that went wrong.", "Use three narrative tenses.", "Include two problems.", "End with how you felt."],
        errors=["We were wait when...", "We had plan to...", "By the time we arrive...", "It was exhaust."],
        retrieval=["How was your last weekend?", "Have you had a travel delay?", "What do you do when plans change?", "Do you get stressed in queues?", "What makes a weekend relaxing?"],
        warmup="What was your most hectic weekend?",
        task_input="I was ... when ... . We had planned ... .",
        closing="Close: say one thing you do when plans go wrong."
    ),
    L(
        id="why-should-we-hire-you",
        title="Why should we hire you?",
        duration=60,
        canDo="I can answer the job interview question 'Why should we hire you?'",
        objectives=["present strengths and achievements", "link experience to the role", "use confident formal language"],
        vocab=["hire", "strength", "experience", "skill", "contribution", "team", "motivation", "achievement", "fit", "interview"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html"), ("present-tenses-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/present-tenses-review.html")],
        chunks=["I have ...", "My strength is ...", "I can contribute ...", "I'm motivated by ...", "In my last role, ...", "I'd be a good fit because ..."],
        chunk_questions=["What are your strengths?", "What experience do you have?", "Why this company?", "What can you contribute?", "Where do you see yourself?"],
        chunk_test=("Which phrase highlights a strength?", ["I have a degree.", "My strength is solving problems.", "I live in London."]),
        pron_lines=["My STRENGTH is problem-solving.", "I can contRIB-ute...", "In my LAST role...", "I'd be a good FIT because..."],
        pron_test=("Which word is strongest in 'My strength is problem-solving'?", ["strength", "problem-solving", "my"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "I'm allowed to work independently.\nI have to meet deadlines.\nI'm not permitted to share client data."), ("en-b2-present-tenses-review", "I've worked in marketing for five years.\nI'm currently managing a small team.\nI've been leading this project since January.")],
        grammar_test=("Choose the correct sentence.", ["I've worked here since five years.", "I've worked here for five years.", "I work here since five years."]),
        dialogue="A: Why should we hire you?\nB: My strength is solving problems. In my last role, I reduced complaints by thirty percent.\nA: What can you contribute here?\nB: I can improve customer support and train the team.\nA: Why this company?\nB: I'd be a good fit because I value clear communication.",
        comp_tests=[("What is B's strength?", ["Solving problems", "Design", "Sales"]), ("What did B reduce?", ["Complaints", "Costs", "Staff"])],
        task_bullets=["Answer the interview question.", "Give two achievements.", "Link experience to the role.", "Ask one question about the company."],
        errors=["I've worked here since five years.", "My strength are...", "I can contributes...", "I'd be good fit."],
        retrieval=["What are your strengths?", "What achievement are you proud of?", "Why do you want this job?", "How do you work in a team?", "What question would you ask?"],
        warmup="How would you answer 'Why should we hire you?'",
        task_input="My strength is ... . In my last role, ... .",
        closing="Close: say one achievement you are proud of."
    ),
    L(
        id="clean-bill-of-health",
        title="Clean bill of health",
        duration=60,
        canDo="I can discuss the results of a health check.",
        objectives=["describe symptoms and results", "ask about treatment and prevention", "use passive and modal forms"],
        vocab=["health", "check-up", "result", "treatment", "prevention", "symptom", "recovery", "lifestyle", "doctor", "advice"],
        grammar=[("passive-verbs-with-two-objects", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/passive-verbs-with-two-objects.html"), ("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["I've been feeling ...", "The results show ...", "I was advised to ...", "You should ...", "It can be treated ...", "I'm relieved ..."],
        chunk_questions=["How have you been feeling?", "What do the results show?", "What treatment is needed?", "What should I change?", "When is the follow-up?"],
        chunk_test=("Which sentence is passive?", ["The doctor gave me advice.", "I was given advice.", "I asked the doctor."]),
        pron_lines=["I've been FEEL-ing tired.", "The reSULTS show...", "I was adVISED to...", "It can be TREAT-ed..."],
        pron_test=("Which word is strongest in 'The results show low iron'?", ["results", "low", "iron"]),
        grammar_focus=[("en-b2-passive-verbs-with-two-objects", "I was given a check-up.\nThe doctor was sent the results.\nI was advised to rest."), ("en-b2-permission-obligation-and-prohibition", "You should take iron supplements.\nYou mustn't ignore the symptoms.\nYou're allowed to exercise gently.")],
        grammar_test=("Choose the correct sentence.", ["I was gave advice.", "I was given advice.", "I gave was advice."]),
        dialogue="A: How have you been feeling?\nB: Tired and dizzy. The results show low iron.\nA: What treatment was recommended?\nB: I was advised to take supplements and rest.\nA: Is it serious?\nB: No, it can be treated easily.",
        comp_tests=[("What are the symptoms?", ["Tiredness and dizziness", "A cough", "A headache"]), ("What was recommended?", ["Supplements and rest", "Surgery", "Nothing"])],
        task_bullets=["Describe a health check.", "Use two passive sentences.", "Ask about treatment.", "Give one prevention tip."],
        errors=["I was give advice.", "The results shows...", "I advised to rest.", "It can treat easily."],
        retrieval=["Do you have regular check-ups?", "How do you stay healthy?", "What do you do when you feel unwell?", "Is prevention important?", "Do you trust health advice online?"],
        warmup="When did you last have a health check?",
        task_input="I've been feeling ... . The results show ... .",
        closing="Close: say one healthy habit you keep."
    ),
    L(
        id="office-etiquette",
        title="Office etiquette",
        duration=60,
        canDo="I can discuss office etiquette and write three rules.",
        objectives=["discuss workplace behaviour", "use modals of obligation and prohibition", "make polite requests"],
        vocab=["etiquette", "office", "email", "meeting", "dress code", "punctuality", "respect", "colleague", "noise", "policy"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["We're expected to ...", "You shouldn't ...", "It's considered polite to ...", "Could you ...?", "I'd appreciate it if ...", "The policy says ..."],
        chunk_questions=["What are the office rules?", "Is there a dress code?", "How should meetings start?", "What is considered rude?", "Can we use phones?"],
        chunk_test=("Which sentence states a rule?", ["I work in an office.", "We're expected to be on time.", "The office is big."]),
        pron_lines=["We're exPECT-ed to be on time.", "You SHOULD-n't shout.", "It's conSID-ered polite...", "The POL-i-cy says..."],
        pron_test=("Which word is strongest in 'We're expected to be on time'?", ["expected", "time", "on"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "We're expected to reply within a day.\nYou shouldn't take calls in meetings.\nYou're not allowed to wear shorts.\nCould you keep the kitchen clean?")],
        grammar_test=("Choose the correct sentence.", ["You aren't allowed to smoke here.", "You don't allowed to smoke here.", "You aren't allow to smoke here."]),
        dialogue="A: What are the main office rules?\nB: We're expected to be on time and reply to emails within a day.\nA: Is there a dress code?\nB: Yes, smart casual. You're not allowed to wear shorts.\nA: What about phones?\nB: You shouldn't take calls in meetings.",
        comp_tests=[("What is the dress code?", ["Smart casual", "Formal", "No rules"]), ("What shouldn't you do in meetings?", ["Take calls", "Take notes", "Ask questions"])],
        task_bullets=["Discuss five office rules.", "Use two modal forms.", "Write three rules.", "Make one polite request."],
        errors=["You don't allowed to...", "We're expected be on time.", "You shouldn't to shout.", "Could you keeping..."],
        retrieval=["What is good office etiquette?", "Is punctuality important?", "Should offices have dress codes?", "How do you handle noise?", "What makes a respectful workplace?"],
        warmup="What office rule annoys you most?",
        task_input="We're expected to ... . You shouldn't ... .",
        closing="Close: say one rule every office needs."
    ),
    L(
        id="dating-issues",
        title="Dating issues",
        duration=60,
        canDo="I can discuss the challenges of modern dating.",
        objectives=["discuss expectations and boundaries", "use mixed conditionals and reported speech", "give advice about communication"],
        vocab=["dating", "app", "date", "expectation", "consent", "respect", "ghosting", "relationship", "communicate", "boundary"],
        grammar=[("mixed-conditionals", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/mixed-conditionals.html"), ("reported-speech-statements", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/reported-speech-statements.html")],
        chunks=["If I ..., I'd ...", "She said that ...", "I think ...", "It's important to ...", "I'd rather ...", "Have you ever ...?"],
        chunk_questions=["How do people meet today?", "What are the challenges of dating apps?", "Is ghosting acceptable?", "What boundaries matter?", "How should people communicate?"],
        chunk_test=("Which phrase reports speech?", ["She ghosted me.", "She said that she needed space.", "She is busy."]),
        pron_lines=["If I MET someone...", "She SAID that...", "It's imPOR-tant to...", "I'd RATH-er..."],
        pron_test=("Which word is strongest in 'It's important to communicate'?", ["important", "communicate", "to"]),
        grammar_focus=[("en-b2-mixed-conditionals", "If I had met her earlier, I'd be in a relationship now.\nIf he were more honest, she wouldn't have left.\nIf they had talked more, they would still be together."), ("en-b1-reported-speech-statements", "She said that she needed space.\nHe told me that he was sorry.\nThey said they had met online.")],
        grammar_test=("Choose the correct sentence.", ["If I had met her earlier, I would be happier now.", "If I met her earlier, I would have been happier now.", "If I had met her earlier, I will be happier now."]),
        dialogue="A: What are the challenges of modern dating?\nB: Apps make meeting easy, but people ghost instead of talking.\nA: Is ghosting ever acceptable?\nB: I think it's hurtful. She said that she needed space, but she just disappeared.\nA: What should people do?\nB: Communicate clearly and respect boundaries.",
        comp_tests=[("What is the problem with apps?", ["People ghost instead of talking", "They are expensive", "They are slow"]), ("What does B recommend?", ["Clear communication", "More apps", "Ignoring people"])],
        task_bullets=["Discuss modern dating.", "Use one mixed conditional.", "Report one thing someone said.", "Give one piece of advice."],
        errors=["If I had met her, I will be happier.", "She said that she need space.", "It's important communicate.", "I'd rather to talk."],
        retrieval=["How do people meet today?", "Are dating apps good?", "Is ghosting acceptable?", "What boundaries matter?", "How do you communicate?"],
        warmup="What is the biggest challenge in modern dating?",
        task_input="If I ... , I'd ... . She said that ... .",
        closing="Close: say one rule for respectful dating."
    ),
    L(
        id="a-month-in-america",
        title="A month in America",
        duration=60,
        canDo="I can describe a month living in another country.",
        objectives=["narrate a longer stay abroad", "describe cultural differences", "reflect on adaptation"],
        vocab=["culture", "custom", "travel", "adapt", "accent", "food", "routine", "impression", "difference", "experience"],
        grammar=[("narrative-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/narrative-tenses.html")],
        chunks=["When I first arrived, ...", "I had expected ...", "What surprised me was ...", "I got used to ...", "By the end, ...", "It was an experience ..."],
        chunk_questions=["Where did you go?", "What surprised you?", "What did you find difficult?", "How did you adapt?", "What did you learn?"],
        chunk_test=("Which phrase describes an expectation?", ["I arrived in June.", "I had expected it to be easy.", "I went home."]),
        pron_lines=["When I first arRIVED...", "I had exPECT-ed...", "What surPRISED me was...", "I got USED to..."],
        pron_test=("Which word is strongest in 'What surprised me was the food'?", ["surprised", "food", "me"]),
        grammar_focus=[("en-b2-narrative-tenses", "When I first arrived, I had expected everything to be easy.\nI was staying with a family.\nBy the end, I had got used to the routine.")],
        grammar_test=("Choose the correct sentence.", ["By the end, I had got used to the routine.", "By the end, I got used to the routine.", "By the end, I was got used to the routine."]),
        dialogue="A: Tell me about your month in America.\nB: When I first arrived, I had expected it to be easy. But the accents were difficult.\nA: What surprised you?\nB: How friendly people were. I got used to the food quickly.\nA: What did you learn?\nB: To ask for help sooner.",
        comp_tests=[("What was difficult?", ["The accents", "The weather", "The transport"]), ("What surprised B?", ["How friendly people were", "The food", "The prices"])],
        task_bullets=["Describe a month abroad.", "Use three narrative tenses.", "Explain two cultural differences.", "Say how you adapted."],
        errors=["I had expect it to be easy.", "What surprise me was...", "I got used to eat...", "By the end I have learned..."],
        retrieval=["Have you lived abroad?", "What culture shock did you experience?", "How do you adapt to a new place?", "What do you miss from home?", "What did travel teach you?"],
        warmup="What would surprise you most about living in the USA?",
        task_input="When I first arrived, ... . I had expected ... .",
        closing="Close: say one thing travel taught you."
    ),
    L(
        id="lets-go-to-movies",
        title="Let's go to the movies!",
        duration=60,
        canDo="I can choose a film and review it.",
        objectives=["discuss genres and plots", "use gradable and extreme adjectives", "recommend or criticise a film"],
        vocab=["cinema", "film", "genre", "plot", "actor", "review", "recommend", "ticket", "screen", "subtitle"],
        grammar=[("gradable-vs-extreme-adjectives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/gradable-vs-extreme-adjectives.html")],
        chunks=["It's absolutely ...", "The plot is ...", "It's much better than ...", "I'd recommend ...", "It's worth watching.", "The acting is ..."],
        chunk_questions=["What genre do you like?", "What is the plot?", "Was the acting good?", "Would you recommend it?", "Is it better than the book?"],
        chunk_test=("Which sentence uses an extreme adjective?", ["The film is quite good.", "The film is absolutely brilliant.", "The film is long."]),
        pron_lines=["It's AB-so-lute-ly brilliant.", "The PLOT is...", "It's MUCH better than...", "I'd rec-o-MMEND it."],
        pron_test=("Which word is strongest in 'The acting is absolutely brilliant'?", ["absolutely", "brilliant", "acting"]),
        grammar_focus=[("en-b2-gradable-vs-extreme-adjectives", "The film is very good.\nThe film is absolutely brilliant.\nThe plot is quite interesting.\nThe ending is completely ridiculous.")],
        grammar_test=("Choose the correct sentence.", ["The film is absolutely good.", "The film is absolutely brilliant.", "The film is very brilliant."]),
        dialogue="A: Let's go to the movies. What do you want to see?\nB: The new thriller. The plot is really gripping.\nA: Is the acting good?\nB: Absolutely brilliant. It's much better than his last film.\nA: Would you recommend it?\nB: Definitely. It's worth watching on the big screen.",
        comp_tests=[("What genre is the film?", ["Thriller", "Comedy", "Romance"]), ("How is the acting?", ["Absolutely brilliant", "Quite bad", "Average"])],
        task_bullets=["Choose a film.", "Describe the plot and acting.", "Use two extreme adjectives.", "Give a recommendation."],
        errors=["It's absolutely good.", "The acting are brilliant.", "It's worth to watch.", "I recommend to see it."],
        retrieval=["What is your favourite film?", "Do you prefer cinema or streaming?", "What makes a film good?", "Do you read reviews?", "Who is your favourite actor?"],
        warmup="What was the last film you watched?",
        task_input="The plot is ... . The acting is absolutely ... .",
        closing="Close: say one film everyone should watch."
    ),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        lesson["unit"] = UNIT
        data = builder.build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
