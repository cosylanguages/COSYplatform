#!/usr/bin/env python3
"""Build the 13 A2 Unit 4 work, transport and service lessons."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-a2"
UNIT4 = "Unit 4. Work, Transport & Everyday Services"
WRITE = "--write" in sys.argv

spec = importlib.util.spec_from_file_location(
    "a2_builder", ROOT / "scripts" / "lesson-build" / "build_spoken_a2_unit1_topics.py"
)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)

LESSONS = [
    {
        "id": "en-spoken-a2-describing-job-tasks-and-workplace-routines",
        "title": "Describing Job Tasks & Workplace Routines",
        "duration": 60,
        "canDo": "I can describe my job tasks and daily routine.",
        "objectives": [
            "use the present simple for routines and the present continuous for current projects",
            "use responsible for + -ing",
            "describe deadlines, colleagues and projects"
        ],
        "materials": "Job-profile cards, a daily-task chart, a shared notes sheet and a voice recorder.",
        "assessment": "The learner introduces their job tasks to a new colleague and answers three questions. Evidence: recorded profile exchange and teacher observation of present tenses.",
        "prior": "Recycles routines and opinions from A2 Units 1–3.",
        "next": "Lesson 52 moves to telephone calls and messages.",
        "vocab": ["responsibilities", "colleague", "project", "deadline", "manage", "routine"],
        "grammar": [
            ("present-simple", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/present-simple.html"),
        ],
        "phonetics": "Stress the action: I'm responsiBLE for... . I MAN-age a small team. At the MO-ment I'm working on... .",
        "warmup": "What does a typical working day look like for you, or for someone you know?",
        "warmup_placeholder": "A typical day starts with ... . Then I ... .",
        "retrieval": [
            "What is your job or dream job?",
            "What time do you start work?",
            "What do you do first?",
            "Do you work alone or in a team?",
            "What is the most difficult part of your work?"
        ],
        "chunks": [
            "I'm responsible for ...",
            "I usually ...",
            "At the moment I'm ...",
            "I manage ...",
            "My deadline is ...",
            "I work with ..."
        ],
        "chunk_questions": [
            "What are you responsible for?",
            "What do you usually do?",
            "What are you working on now?",
            "Who do you work with?",
            "When is your deadline?"
        ],
        "chunk_test": ("Which sentence describes a current project?", ["I usually answer emails.", "At the moment I'm training a new colleague.", "I start at nine."]),
        "chunk_input": "One responsibility: ...",
        "pron_lines": ["I'm responsiBLE for...", "I MAN-age a small team.", "At the MO-ment I'm working on...", "My DEAD-line is Friday."],
        "pron_test": ("Which word is strongest in 'I manage a small team'?", ["manage", "small", "team"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-present-simple", "I usually start at nine.\nI answer emails every morning.\nI'm responsible for customer support.\nAt the moment I'm working on a new project."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I am responsible of customer support.", "I am responsible for customer support.", "I responsible for customer support."]),
        "grammar_input": "Write one responsibility: I'm responsible for ... .",
        "dialogue": "A: Welcome to the team. What do you do here?\nB: I'm responsible for customer support. I usually answer emails and calls.\nA: What are you working on at the moment?\nB: I'm training a new colleague and updating our help pages.\nA: When is your deadline?\nB: Friday. I manage the project with two colleagues.",
        "comp_tests": [
            ("What is B responsible for?", ["Customer support", "Sales", "Design"]),
            ("What is B working on now?", ["Training a colleague", "A holiday plan", "A new office"]),
        ],
        "comp_input": "When is the deadline? ...",
        "task_bullets": [
            "Introduce your job tasks to a new colleague.",
            "Use present simple and present continuous.",
            "Mention one responsibility, one project and one deadline.",
            "Answer three questions from your partner."
        ],
        "task_input": "I'm responsible for ... . At the moment I'm ... .",
        "errors": ["I am responsible of support.", "I working on a project.", "I manage to a team.", "My deadline is in Friday."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one skill and one colleague.",
        "adapt": ["Easier: describe three tasks.", "Harder: explain a typical week and a current problem.", "Group: professional profile exchange."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which task was clearest? Which tense did you use for current projects?",
        "homework_text": "Record a two-minute job profile. Describe routines, one project and one deadline.",
        "closing": "Close: say one part of your work you enjoy."
    },
    {
        "id": "en-spoken-a2-telephoning-and-leaving-messages",
        "title": "Telephoning & Leaving Messages",
        "duration": 60,
        "canDo": "I can make a call, ask for someone and leave a message.",
        "objectives": [
            "ask for someone with May I speak to...?",
            "leave a message with Could you tell him that...?",
            "promise to call back with I'll call back"
        ],
        "materials": "Phone message forms, voicemail prompts, a shared notes sheet and a voice recorder.",
        "assessment": "The learner calls a company, finds the contact is away and leaves a clear message. Evidence: recorded call and teacher observation of phone formulas.",
        "prior": "Recycles requests and future forms from Lessons 51 and Unit 2.",
        "next": "Lesson 53 moves to appointments.",
        "vocab": ["available", "leave a message", "voicemail", "urgent", "call back", "contact"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
            ("will-vs-going-to", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/will-vs-going-to.html"),
        ],
        "phonetics": "Speak slowly and clearly: May I SPEAK to...? Could you TELL him that...? I'll CALL back. It's UR-gent.",
        "warmup": "Do you prefer phone calls or messages? Why?",
        "warmup_placeholder": "I prefer ... because ... .",
        "retrieval": [
            "How do you answer the phone at work?",
            "What do you say if the person is not available?",
            "How do you leave a clear message?",
            "What information should a message include?",
            "How do you end a work call?"
        ],
        "chunks": [
            "May I speak to ...?",
            "Could you tell him that ...?",
            "I'll call back.",
            "Can I leave a message?",
            "It's urgent.",
            "Thanks for calling."
        ],
        "chunk_questions": [
            "Who would you like to speak to?",
            "Can I take a message?",
            "What is your name?",
            "When should he call you back?",
            "Is it urgent?"
        ],
        "chunk_test": ("Which phrase asks for a person?", ["I'll call back.", "May I speak to Anna?", "It's urgent."]),
        "chunk_input": "One phone request: ...",
        "pron_lines": ["May I SPEAK to Anna?", "Could you TELL her that...?", "I'll CALL back.", "It's UR-gent."],
        "pron_test": ("Which word is strongest in 'It's urgent'?", ["It's", "urgent", "is"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "May I speak to Anna, please?\nCould you tell her that I called?\nCould I leave a message?"),
            ("en-a2-will-vs-going-to", "I'll call back this afternoon.\nI'm going to send an email later.\nShe'll be in the office tomorrow."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["May I speak to Anna?", "May I speaking to Anna?", "May I to speak Anna?"]),
        "grammar_input": "Write a message: Could you tell him that ... .",
        "dialogue": "A: Good morning, Bright Office. How can I help?\nB: May I speak to Anna, please?\nA: I'm afraid she's not available. Can I take a message?\nB: Yes. Could you tell her that Tom called about the urgent order?\nA: Of course. What is your number?\nB: She has it. I'll call back this afternoon.",
        "comp_tests": [
            ("Who does B want to speak to?", ["Anna", "Tom", "The manager"]),
            ("Why is B calling?", ["About an urgent order", "About a holiday", "About a bill"]),
        ],
        "comp_input": "When will B call back? ...",
        "task_bullets": [
            "Make a call and ask for a colleague.",
            "Leave a message with your name, reason and number.",
            "Say when you will call back.",
            "Repeat the message back to check it."
        ],
        "task_input": "May I speak to ...? Could you tell ... that ...?",
        "errors": ["I want speak to Anna.", "May I speaking to Anna?", "I call back tomorrow.", "Can you tell him I call?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one urgent detail and one confirmation.",
        "adapt": ["Easier: leave a short message.", "Harder: take a message for someone else.", "Group: office phone role-play with three calls."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which message was clearest? Which phone phrase was most useful?",
        "homework_text": "Record a two-minute phone call. Ask for someone, leave a message and say when you will call back.",
        "closing": "Close: say one thing every phone message needs."
    },
    {
        "id": "en-spoken-a2-making-and-rescheduling-appointments",
        "title": "Making & Rescheduling Appointments",
        "duration": 60,
        "canDo": "I can make, confirm and reschedule appointments.",
        "objectives": [
            "ask about availability with Are you free on...?",
            "reschedule politely with I'm afraid I can't make it",
            "confirm a new time"
        ],
        "materials": "Calendar cards, appointment prompts, a shared notes sheet and a voice recorder.",
        "assessment": "The learner makes an appointment, reschedules it and confirms the new time. Evidence: recorded call and teacher observation of polite regret formulas.",
        "prior": "Recycles phone language from Lesson 52.",
        "next": "Lesson 54 moves to workplace instructions.",
        "vocab": ["appointment", "reschedule", "postpone", "convenient", "confirm", "available"],
        "grammar": [
            ("conjunctions", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/conjunctions.html"),
        ],
        "phonetics": "Stress the apology and alternative: I'm aFRAID I can't make it. How A-bout Tuesday? That WORKS for me.",
        "warmup": "How do you arrange a meeting or appointment? Do you use a calendar?",
        "warmup_placeholder": "I arrange ... by ... . I use ... .",
        "retrieval": [
            "How do you ask if someone is free?",
            "How do you cancel politely?",
            "How do you suggest a new time?",
            "How do you confirm an appointment?",
            "What do you do if you are late?"
        ],
        "chunks": [
            "Are you free on ...?",
            "How about ...?",
            "I'm afraid I can't make it because ...",
            "Can we postpone ...?",
            "I'll confirm by email.",
            "That works for me."
        ],
        "chunk_questions": [
            "Are you free on Monday?",
            "How about Tuesday morning?",
            "Can we reschedule?",
            "What time works for you?",
            "Can you confirm by email?"
        ],
        "chunk_test": ("Which phrase reschedules politely?", ["I'm afraid I can't make it.", "I'll be there.", "That works for me."]),
        "chunk_input": "One appointment request: ...",
        "pron_lines": ["Are you FREE on Monday?", "I'm aFRAID I can't make it.", "How A-bout Tuesday?", "That WORKS for me."],
        "pron_test": ("Which word is strongest in 'I'm afraid I can't make it'?", ["afraid", "can't", "make"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-conjunctions", "I can't make it because I have another meeting.\nI'm free on Tuesday, so let's meet then.\nI'll confirm by email after I check my calendar."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I can't make it because of I'm busy.", "I can't make it because I'm busy.", "I can't make it so I'm busy."]),
        "grammar_input": "Write a reschedule request: I'm afraid ... because ... .",
        "dialogue": "A: Are you free on Monday at ten?\nB: I'm afraid I can't make it because I have another meeting.\nA: How about Tuesday at two?\nB: That works for me. Can we postpone the report discussion too?\nA: Of course. I'll confirm by email.\nB: Thanks. See you Tuesday.",
        "comp_tests": [
            ("Why can't B meet on Monday?", ["Another meeting", "A holiday", "A doctor's appointment"]),
            ("When will they meet?", ["Tuesday at two", "Monday at ten", "Tuesday at ten"]),
        ],
        "comp_input": "How will A confirm? ...",
        "task_bullets": [
            "Make an appointment for next week.",
            "Reschedule it once with a reason.",
            "Suggest two alternative times.",
            "Confirm the final time by email."
        ],
        "task_input": "Are you free on ...? I'm afraid ... .",
        "errors": ["Are you free in Monday?", "I can't make it because of I'm busy.", "How about to meet Tuesday?", "I confirm you by email."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one apology and one alternative.",
        "adapt": ["Easier: make one appointment.", "Harder: reschedule twice and manage a conflict.", "Group: calendar conflict negotiation."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which reschedule was most polite? Which time phrase was clearest?",
        "homework_text": "Record a two-minute appointment call. Make, reschedule and confirm one appointment.",
        "closing": "Close: say one phrase you use to cancel politely."
    },
    {
        "id": "en-spoken-a2-workplace-instructions-and-explanations",
        "title": "Workplace Instructions & Explanations",
        "duration": 60,
        "canDo": "I can give step-by-step instructions for a workplace task.",
        "objectives": [
            "use imperatives for processes",
            "use have to, need to and don't have to",
            "check understanding with make sure and any questions?"
        ],
        "materials": "Office-equipment cards, a process checklist, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains a workplace task in clear steps and checks understanding. Evidence: recorded explanation and teacher observation of imperatives.",
        "prior": "Recycles instructions and obligations from Unit 2.",
        "next": "Lesson 55 reviews workplace interactions.",
        "vocab": ["procedure", "equipment", "step", "make sure", "safety", "trainee"],
        "grammar": [
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
            ("verb-patterns-infinitive-ing", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/verb-patterns-infinitive-ing.html"),
        ],
        "phonetics": "Stress the step markers: FIRST, open the app. NEXT, click share. MAKE SURE you save. Any QUES-tions?",
        "warmup": "What is one work task you could explain to a new colleague?",
        "warmup_placeholder": "I could explain how to ... .",
        "retrieval": [
            "How do you explain a process?",
            "What equipment do you use at work?",
            "What safety rules are important?",
            "How do you check that someone understands?",
            "What do you do if a machine stops working?"
        ],
        "chunks": [
            "First, ...",
            "Next, ...",
            "Make sure you ...",
            "You have to ...",
            "You don't have to ...",
            "Then press ..."
        ],
        "chunk_questions": [
            "How do I use this machine?",
            "What do I do first?",
            "Do I have to save it?",
            "What should I check?",
            "Any questions?"
        ],
        "chunk_test": ("Which phrase checks understanding?", ["First, open the app.", "Any questions?", "Then press send."]),
        "chunk_input": "One step: ...",
        "pron_lines": ["FIRST, open the app.", "NEXT, click share.", "MAKE SURE you save.", "Any QUES-tions?"],
        "pron_test": ("Which word is strongest in 'Make sure you save'?", ["Make", "sure", "save"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-imperatives", "Open the app.\nClick share.\nDon't close the window."),
            ("en-a1-verb-patterns-infinitive-ing", "You have to log in first.\nYou need to check the settings.\nYou don't have to print it."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["You have to pressing save.", "You have to press save.", "You have pressing save."]),
        "grammar_input": "Write one instruction: First, ... .",
        "dialogue": "A: Can you show me how to use the printer?\nB: First, turn it on. Then select your document.\nA: Do I have to choose colour?\nB: No, you don't have to. Make sure you check the paper size.\nA: What next?\nB: Press start. Any questions?",
        "comp_tests": [
            ("What does A want to use?", ["The printer", "The coffee machine", "The projector"]),
            ("Does A have to choose colour?", ["No", "Yes", "Only for photos"]),
        ],
        "comp_input": "What should A check? ...",
        "task_bullets": [
            "Explain a workplace task in five steps.",
            "Use imperatives and have to/need to.",
            "Include one safety check.",
            "Ask your partner two understanding questions."
        ],
        "task_input": "First, ... . Next, ... . Make sure you ... .",
        "errors": ["First you are click.", "You have to pressing save.", "Make sure to saving.", "You don't have to printing."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one warning and one shortcut.",
        "adapt": ["Easier: explain three steps.", "Harder: explain a process with a problem.", "Group: tech-helper role-play."],
        "adapt_input": "One extra step I will add: ...",
        "review": "Review: which step was clearest? Which instruction was easiest to follow?",
        "homework_text": "Record a two-minute explanation of a workplace task. Use five imperatives and two obligation phrases.",
        "closing": "Close: say one instruction you give often."
    },
    {
        "id": "en-spoken-a2-workplace-spoken-interactions-and-unit-review",
        "title": "Workplace Spoken Interactions & Unit Review",
        "duration": 60,
        "canDo": "I can handle a short workplace briefing and coordinate tasks.",
        "objectives": [
            "field a call and take a message",
            "reschedule a meeting",
            "brief a colleague on a task"
        ],
        "materials": "Workplace scenario cards, a task board, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes a three-part workplace simulation: call, reschedule and briefing. Evidence: recorded simulation and teacher observation.",
        "prior": "Recycles Lessons 51–54.",
        "next": "Lesson 56 moves to public transport.",
        "vocab": ["collaboration", "teamwork", "efficiency", "feedback", "in touch", "briefing"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Keep a professional, friendly tone: Could you...? I'll take CARE of it. Let's TOUCH base. I'll get BACK to you.",
        "warmup": "What makes a workplace briefing clear and useful?",
        "warmup_placeholder": "A good briefing is ... because ... .",
        "retrieval": [
            "How do you answer a work call?",
            "How do you reschedule a meeting?",
            "How do you explain a task?",
            "How do you ask for an update?",
            "How do you end a work conversation?"
        ],
        "chunks": [
            "Could you ...?",
            "I'll take care of ...",
            "Can you update ...?",
            "Let's touch base ...",
            "I'll get back to you.",
            "Thanks for your help."
        ],
        "chunk_questions": [
            "Could you take this call?",
            "Can you update the task board?",
            "When can we touch base?",
            "Who will take care of it?",
            "Can you send feedback?"
        ],
        "chunk_test": ("Which phrase offers to handle something?", ["I'll take care of it.", "Can you update it?", "Let's touch base."]),
        "chunk_input": "One workplace request: ...",
        "pron_lines": ["Could you take this CALL?", "I'll take CARE of it.", "Let's TOUCH base.", "I'll get BACK to you."],
        "pron_test": ("Which word is strongest in 'I'll take care of it'?", ["take", "care", "it"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Could you take this call?\nCould we move the meeting?\nCould you update the task board?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Could you to update the board?", "Could you update the board?", "Could you updating the board?"]),
        "grammar_input": "Write a request: Could you ...?",
        "dialogue": "A: Could you take this call? I'm with a client.\nB: Of course. I'll take care of it.\nA: Thanks. Can you also update the task board before lunch?\nB: Sure. Let's touch base at two to review the project.\nA: Perfect. I'll get back to you after the client meeting.",
        "comp_tests": [
            ("What does A ask B to do first?", ["Take a call", "Update the board", "Book a room"]),
            ("When will they touch base?", ["At two", "At lunch", "Tomorrow"]),
        ],
        "comp_input": "What will A do after the client meeting? ...",
        "task_bullets": [
            "Field a call and take a message.",
            "Reschedule one meeting.",
            "Brief a colleague on a project task.",
            "Confirm two next steps."
        ],
        "task_input": "Could you ...? I'll ... .",
        "errors": ["Could you to take this call?", "I'll take care for it.", "Let's touch base in two.", "I get back to you."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one priority and one deadline.",
        "adapt": ["Easier: complete two parts.", "Harder: add a difficult client and a team conflict.", "Group: workplace day simulation."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which interaction went best? Which phrase was most professional?",
        "homework_text": "Record a three-minute workplace simulation: call, reschedule and brief a colleague.",
        "closing": "Close: say one phrase that makes you sound professional at work."
    },
    {
        "id": "en-spoken-a2-public-transport-how-to-use",
        "title": "Public Transport How to Use",
        "duration": 50,
        "canDo": "I can explain how to use public transport.",
        "objectives": [
            "give instructions with imperatives",
            "ask and answer questions about routes and tickets",
            "explain ticket validation and apps"
        ],
        "materials": "Transport map, ticket machine cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains a public transport journey to a visitor and answers three questions. Evidence: recorded explanation and teacher observation of imperatives.",
        "prior": "Recycles directions and instructions from Unit 1 and Lesson 54.",
        "next": "Lesson 57 moves to paying for transport.",
        "vocab": ["ticket", "machine", "validate", "stop", "line", "route", "map", "app", "pass", "change"],
        "grammar": [
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Stress the steps: BUY a ticket. VAL-idate it here. Take LINE three. Get OFF at the market.",
        "warmup": "How do you usually use public transport in your town? Is it easy for visitors?",
        "warmup_placeholder": "I usually ... . It is ... for visitors because ... .",
        "retrieval": [
            "What public transport is available in your town?",
            "How do you buy a ticket?",
            "Do you need to validate a ticket?",
            "How do you find the right stop?",
            "What app do you use for routes?"
        ],
        "chunks": [
            "First, buy a ticket.",
            "Validate it here.",
            "Take line ...",
            "Get off at ...",
            "You can use the app.",
            "Ask the driver."
        ],
        "chunk_questions": [
            "How do I buy a ticket?",
            "Where do I validate it?",
            "Which line goes to the centre?",
            "Where do I get off?",
            "Can I use an app?"
        ],
        "chunk_test": ("Which sentence gives an instruction?", ["Take line 3.", "The line is green.", "I took the bus."]),
        "chunk_input": "One transport instruction: ...",
        "pron_lines": ["BUY a ticket.", "VAL-idate it here.", "Take LINE three.", "Get OFF at the market."],
        "pron_test": ("Which word is strongest in 'Get off at the market'?", ["Get", "off", "market"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-imperatives", "Buy a ticket.\nValidate it here.\nTake line three.\nGet off at the market."),
            ("en-a2-question-forms", "Which line goes to the centre?\nWhere do I get off?\nCan I use an app?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Take line three and get off to the market.", "Take line three and get off at the market.", "Take line three and get off in the market."]),
        "grammar_input": "Write one instruction: First, ... .",
        "dialogue": "A: How do I get to the market by metro?\nB: First, buy a ticket from the machine.\nA: Do I need to validate it?\nB: Yes, validate it before you get on. Then take line three.\nA: Where do I get off?\nB: Get off at Central and follow the signs for the market.",
        "comp_tests": [
            ("Which line should A take?", ["Line three", "Line two", "Line five"]),
            ("Where should A get off?", ["Central", "Market", "Station"]),
        ],
        "comp_input": "What should A do before getting on? ...",
        "task_bullets": [
            "Explain a journey using three steps.",
            "Use imperatives and two questions.",
            "Mention ticket validation and the right stop.",
            "Answer two questions from your partner."
        ],
        "task_input": "First, ... . Then take ... . Get off at ... .",
        "errors": ["You must to validate.", "Take line three and get off to Central.", "Where I get off?", "Buy a ticket in the machine."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one app tip and one warning about the last train.",
        "adapt": ["Easier: explain a two-step journey.", "Harder: explain a journey with a change.", "Group: tourist information role-play."],
        "adapt_input": "One extra step I will add: ...",
        "review": "Review: which instruction was clearest? Which transport tip was most useful?",
        "homework_text": "Record a two-minute explanation of a public transport journey. Use five imperatives.",
        "closing": "Close: say one transport rule visitors should know."
    },
    {
        "id": "paying-for-public-transport",
        "title": "Paying for Public Transport",
        "duration": 50,
        "canDo": "I can pay for a journey.",
        "objectives": [
            "ask about fares with How much...?",
            "ask about payment methods with Can I...?",
            "understand zones, passes and fines"
        ],
        "materials": "Ticket machine cards, fare table, a shared notes sheet and a voice recorder.",
        "assessment": "The learner buys a ticket and asks about payment, zones and fines. Evidence: recorded role-play and teacher observation of fare questions.",
        "prior": "Recycles transport language from Lesson 56.",
        "next": "Lesson 58 moves to transport etiquette.",
        "vocab": ["fare", "ticket", "card", "contactless", "cash", "machine", "pay", "fine", "zone", "pass"],
        "grammar": [
            ("much-many-little-few", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/much-many-little-few.html"),
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the fare and method: How MUCH is the fare? Can I pay by CARD? Is CONTACT-less OK? Which ZONE is it?",
        "warmup": "How do you usually pay for public transport? Cash, card or app?",
        "warmup_placeholder": "I usually pay by ... because ... .",
        "retrieval": [
            "How much is a bus ticket in your town?",
            "Can you pay by card?",
            "What is a travel pass?",
            "What happens if you don't validate a ticket?",
            "How many zones are there?"
        ],
        "chunks": [
            "How much is the fare?",
            "Can I pay by card?",
            "Is contactless OK?",
            "Do I need a ticket?",
            "Where can I top up?",
            "Is there a fine?"
        ],
        "chunk_questions": [
            "How much is a ticket to the centre?",
            "Can I pay by card?",
            "Do I need a travel pass?",
            "Which zone is the airport?",
            "Where can I top up my card?"
        ],
        "chunk_test": ("Which question asks about payment?", ["Where is the stop?", "Can I pay by card?", "When does it leave?"]),
        "chunk_input": "One fare question: ...",
        "pron_lines": ["How MUCH is the fare?", "Can I pay by CARD?", "Is CONTACT-less OK?", "Which ZONE is it?"],
        "pron_test": ("Which word is strongest in 'How much is the fare?'", ["How", "much", "fare"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-much-many-little-few", "How much is a ticket?\nHow many zones are there?\nThere are few ticket machines here."),
            ("en-a2-could", "Can I pay by card?\nCould I have a receipt?\nCould you top up my card?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["How much cost the fare?", "How much is the fare?", "How many is the fare?"]),
        "grammar_input": "Write a question: How much ...?",
        "dialogue": "A: How much is a ticket to the centre?\nB: Three pounds for one zone.\nA: Can I pay by card?\nB: Yes, contactless is fine. Do you need a return ticket?\nA: Yes, please. Is there a fine if I don't validate it?\nB: Yes, so validate it before you travel.",
        "comp_tests": [
            ("How much is a one-zone ticket?", ["Three pounds", "Five pounds", "Two pounds"]),
            ("Can A pay by card?", ["Yes, contactless", "No, cash only", "Only online"]),
        ],
        "comp_input": "What happens if A doesn't validate the ticket? ...",
        "task_bullets": [
            "Buy a ticket for a journey.",
            "Ask about price, zones and payment.",
            "Ask one question about fines or passes.",
            "Check the change and receipt."
        ],
        "task_input": "How much is ...? Can I pay by ...?",
        "errors": ["How much cost?", "How many is the ticket?", "Can I pay with card?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one question about a weekly pass.",
        "adapt": ["Easier: buy one single ticket.", "Harder: compare a single, return and day pass.", "Group: ticket office role-play."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which payment method is easiest? Which fare question was clearest?",
        "homework_text": "Record a two-minute ticket-buying conversation. Ask about price, payment and zones.",
        "closing": "Close: say one way to save money on transport."
    },
    {
        "id": "etiquette-on-public-transport",
        "title": "Etiquette on Public Transport",
        "duration": 50,
        "canDo": "I can discuss transport etiquette.",
        "objectives": [
            "use should and mustn't for rules",
            "discuss seats, noise, phones and queues",
            "give polite advice to a visitor"
        ],
        "materials": "Etiquette picture cards, a rule sheet, a shared notes sheet and a voice recorder.",
        "assessment": "The learner explains five transport rules and answers two questions. Evidence: recorded discussion and teacher observation of should/mustn't.",
        "prior": "Recycles obligation language from Lessons 54 and 58.",
        "next": "Lesson 59 moves to the subway.",
        "vocab": ["etiquette", "seat", "priority", "noise", "phone", "bag", "queue", "polite", "crowded", "stand"],
        "grammar": [
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Stress the rule: You SHOULD give up your seat. You MUSTN'T smoke. Keep the NOISE down. Let people OFF first.",
        "warmup": "What behaviour annoys you most on public transport? What behaviour do you appreciate?",
        "warmup_placeholder": "I dislike ... . I appreciate ... .",
        "retrieval": [
            "What do you do when the bus is crowded?",
            "Who should get priority seats?",
            "Is it OK to play music without headphones?",
            "Should you eat on public transport?",
            "How do you queue politely?"
        ],
        "chunks": [
            "You should ...",
            "You mustn't ...",
            "Give up your seat ...",
            "Keep the noise down.",
            "Let people off first.",
            "Stand on the right."
        ],
        "chunk_questions": [
            "What should I do with my bag?",
            "Should I give up my seat?",
            "Can I play music?",
            "What mustn't I do?",
            "How do I behave in a crowd?"
        ],
        "chunk_test": ("Which sentence gives strong advice?", ["You should give up your seat.", "The seat is free.", "I stood up."]),
        "chunk_input": "One etiquette rule: ...",
        "pron_lines": ["You SHOULD give up your seat.", "You MUSTN'T smoke.", "Keep the NOISE down.", "Let people OFF first."],
        "pron_test": ("Which word is strongest in 'You mustn't smoke'?", ["You", "mustn't", "smoke"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-have-to-must-mustnt", "You should give up your seat to older people.\nYou mustn't play loud music.\nYou have to let people off before you get on.\nYou don't have to stand if you feel unwell."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["You should to give up your seat.", "You should give up your seat.", "You should giving up your seat."]),
        "grammar_input": "Write one rule: You should ... .",
        "dialogue": "A: I'm visiting your city next week. What should I know about the metro?\nB: You should stand on the right on escalators.\nA: Can I play music?\nB: You mustn't play it loudly. Use headphones.\nA: What about seats?\nB: Give up your seat to older people or pregnant women.",
        "comp_tests": [
            ("Where should A stand on escalators?", ["On the right", "On the left", "In the middle"]),
            ("What mustn't A do?", ["Play loud music", "Stand", "Buy a ticket"]),
        ],
        "comp_input": "Who should get priority seats? ...",
        "task_bullets": [
            "Explain five transport etiquette rules.",
            "Use should and mustn't.",
            "Give one reason for each rule.",
            "Answer two questions from a visitor."
        ],
        "task_input": "You should ... . You mustn't ... .",
        "errors": ["You should to give up your seat.", "You mustn't to smoke.", "Give up seat to old people.", "Keep noise down."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one rule about bags and one about food.",
        "adapt": ["Easier: explain three rules.", "Harder: compare etiquette in two countries.", "Group: create a transport etiquette poster."],
        "adapt_input": "One extra rule I will add: ...",
        "review": "Review: which rule is most important? Which rule is most often broken?",
        "homework_text": "Record a two-minute transport etiquette guide. Use five rules with should and mustn't.",
        "closing": "Close: say one polite thing to do on public transport."
    },
    {
        "id": "using-the-subway",
        "title": "Using the Subway",
        "duration": 50,
        "canDo": "I can navigate the subway.",
        "objectives": [
            "ask which line to take",
            "explain transfers and exits",
            "follow and give subway directions"
        ],
        "materials": "Subway map, station signs, a shared notes sheet and a voice recorder.",
        "assessment": "The learner asks for a subway route and repeats the directions back. Evidence: recorded role-play and teacher observation of directions.",
        "prior": "Recycles transport and direction language from Lessons 56–58.",
        "next": "Lesson 60 moves to taxis.",
        "vocab": ["subway", "platform", "line", "direction", "transfer", "exit", "entrance", "train", "map", "announce"],
        "grammar": [
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Stress the route: Take LINE two. TransFER at Central. Get OFF at Park. Use EXIT three.",
        "warmup": "Have you ever used a subway in a big city? Was it easy to navigate?",
        "warmup_placeholder": "I have / haven't used ... . It was ... .",
        "retrieval": [
            "What is the difference between a subway and a bus?",
            "How do you read a subway map?",
            "What is a transfer?",
            "How do you find the right platform?",
            "What do you do if you miss your stop?"
        ],
        "chunks": [
            "Which line goes to ...?",
            "Take line ...",
            "Transfer at ...",
            "Get off at ...",
            "Follow the signs.",
            "Which exit?"
        ],
        "chunk_questions": [
            "Which line goes to the museum?",
            "Where do I transfer?",
            "Which platform is it?",
            "Which exit should I use?",
            "How many stops is it?"
        ],
        "chunk_test": ("Which sentence explains a transfer?", ["Take line two.", "Transfer at Central.", "The train is late."]),
        "chunk_input": "One subway direction: ...",
        "pron_lines": ["Take LINE two.", "TransFER at Central.", "Get OFF at Park.", "Use EXIT three."],
        "pron_test": ("Which word is strongest in 'Transfer at Central'?", ["Transfer", "at", "Central"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-imperatives", "Take line two.\nTransfer at Central.\nGet off at Park.\nUse exit three."),
            ("en-a2-question-forms", "Which line goes to the museum?\nWhere do I transfer?\nWhich exit should I use?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Transfer in Central.", "Transfer at Central.", "Transfer on Central."]),
        "grammar_input": "Write one direction: Take ... and transfer at ... .",
        "dialogue": "A: Excuse me, which line goes to the museum?\nB: Take line two and transfer at Central.\nA: How many stops is that?\nB: Three stops. Then take line five and get off at Park.\nA: Which exit should I use?\nB: Use exit three and follow the signs.",
        "comp_tests": [
            ("Which line goes to the museum first?", ["Line two", "Line five", "Line three"]),
            ("Where should A transfer?", ["Central", "Park", "Museum"]),
        ],
        "comp_input": "Which exit should A use? ...",
        "task_bullets": [
            "Ask for a subway route to a landmark.",
            "Use three imperatives.",
            "Repeat the route back to check it.",
            "Ask about the exit and number of stops."
        ],
        "task_input": "Which line goes to ...? Do I transfer at ...?",
        "errors": ["Which line go to the museum?", "Transfer in Central.", "Get off to Park.", "Which exit I use?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one announcement and one alternative route.",
        "adapt": ["Easier: ask for a direct route.", "Harder: add a closed line and a transfer.", "Group: subway information desk."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which route was clearest? Which subway phrase was most useful?",
        "homework_text": "Record a two-minute subway journey. Ask for a route, transfer and exit.",
        "closing": "Close: say one thing that makes a subway easy to use."
    },
    {
        "id": "taking-a-taxi",
        "title": "Taking a Taxi",
        "duration": 50,
        "canDo": "I can take a taxi and give directions.",
        "objectives": [
            "ask to be taken to a destination",
            "ask about time and price",
            "give directions and stop the taxi"
        ],
        "materials": "Taxi destination cards, a fare meter card, a shared notes sheet and a voice recorder.",
        "assessment": "The learner takes a taxi, gives directions and asks about the fare. Evidence: recorded role-play and teacher observation of could and how long.",
        "prior": "Recycles directions and transport language from Lessons 56–59.",
        "next": "Lesson 61 moves to car parts and driving.",
        "vocab": ["taxi", "driver", "address", "fare", "meter", "traffic", "destination", "stop", "tip", "arrive"],
        "grammar": [
            ("could", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/could.html"),
        ],
        "phonetics": "Stress the destination and request: Could you take me to...? How LONG will it take? Stop HERE, please. How MUCH is it?",
        "warmup": "How often do you take a taxi? When is a taxi better than public transport?",
        "warmup_placeholder": "I take a taxi ... . It is better when ... .",
        "retrieval": [
            "How do you call a taxi?",
            "What do you say to the driver?",
            "How do you ask about the fare?",
            "What do you do if the traffic is bad?",
            "Do you tip taxi drivers?"
        ],
        "chunks": [
            "Could you take me to ...?",
            "How long will it take?",
            "Stop here, please.",
            "How much is it?",
            "Can I pay by card?",
            "Keep the change."
        ],
        "chunk_questions": [
            "Where would you like to go?",
            "How long will it take?",
            "Can you stop here?",
            "How much is the fare?",
            "Can I pay by card?"
        ],
        "chunk_test": ("Which phrase gives the destination?", ["Could you take me to the station?", "How much is it?", "Stop here."]),
        "chunk_input": "One taxi request: ...",
        "pron_lines": ["Could you TAKE me to...?", "How LONG will it take?", "Stop HERE, please.", "How MUCH is it?"],
        "pron_test": ("Which word is strongest in 'Stop here, please'?", ["Stop", "here", "please"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-could", "Could you take me to the station?\nCould you stop at the corner?\nCould I pay by card?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Could you take me at the station?", "Could you take me to the station?", "Could you taking me to the station?"]),
        "grammar_input": "Write a request: Could you take me to ...?",
        "dialogue": "A: Could you take me to the train station?\nB: Of course. How long will it take?\nA: About twenty minutes if the traffic is good.\nB: Can you stop at the corner? I need to buy a ticket.\nA: Sure. That will be twelve pounds.\nB: Can I pay by card?",
        "comp_tests": [
            ("Where is A going?", ["The train station", "The airport", "A hotel"]),
            ("How much is the fare?", ["Twelve pounds", "Twenty pounds", "Two pounds"]),
        ],
        "comp_input": "Why does A want to stop? ...",
        "task_bullets": [
            "Take a taxi to a destination.",
            "Ask about time and price.",
            "Give one direction during the ride.",
            "Ask to stop and pay."
        ],
        "task_input": "Could you take me to ...? How long ...?",
        "errors": ["Take me at the station.", "How long it takes?", "Stop in here.", "How much cost?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one traffic problem and one alternative route.",
        "adapt": ["Easier: take a taxi with one destination.", "Harder: add a traffic jam and a fare dispute.", "Group: taxi role-play with three passengers."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which request was clearest? Which fare question was correct?",
        "homework_text": "Record a two-minute taxi ride. Give a destination, ask about time and price, and stop the taxi.",
        "closing": "Close: say one thing you always check in a taxi."
    },
    {
        "id": "en-spoken-a2-inside-a-car",
        "title": "Inside a Car",
        "duration": 50,
        "canDo": "I can describe parts of a car and driving actions.",
        "objectives": [
            "name car parts and controls",
            "give safety instructions with imperatives",
            "describe what is happening with the present continuous"
        ],
        "materials": "Car diagram, driving-action cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes five car parts and gives three safety instructions. Evidence: recorded explanation and teacher observation of imperatives.",
        "prior": "Recycles instructions from Lessons 54 and 56.",
        "next": "Lesson 62 moves to skin care treatments.",
        "vocab": ["seat belt", "mirror", "brake", "accelerator", "steering wheel", "petrol", "park", "reverse", "passenger", "drive"],
        "grammar": [
            ("present-continuous-for-future", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/present-continuous-for-future.html"),
            ("imperatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/imperatives.html"),
        ],
        "phonetics": "Stress the action: PUT on your SEAT belt. CHECK the MIR-ror. PRESS the BRAKE. Turn the STEER-ing wheel.",
        "warmup": "Do you drive? What do you check before you start a car?",
        "warmup_placeholder": "I ... drive. Before I start, I check ... .",
        "retrieval": [
            "What are the most important parts of a car?",
            "What do you do before driving?",
            "How do you reverse safely?",
            "What do you do at a red light?",
            "What is a passenger responsible for?"
        ],
        "chunks": [
            "Put on your seat belt.",
            "Check the mirror.",
            "Press the brake.",
            "The steering wheel ...",
            "The petrol tank ...",
            "Reverse carefully."
        ],
        "chunk_questions": [
            "What should I check first?",
            "How do I start the car?",
            "Where is the brake?",
            "How do I reverse?",
            "What is the passenger doing?"
        ],
        "chunk_test": ("Which sentence gives a safety instruction?", ["The mirror is small.", "Check the mirror.", "I checked the mirror."]),
        "chunk_input": "One car instruction: ...",
        "pron_lines": ["PUT on your SEAT belt.", "CHECK the MIR-ror.", "PRESS the BRAKE.", "Turn the STEER-ing wheel."],
        "pron_test": ("Which word is strongest in 'Press the brake'?", ["Press", "the", "brake"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-present-continuous-for-future", "I'm driving to the airport tomorrow.\nWe're meeting at the garage at nine.\nShe's taking the car to the mechanic."),
            ("en-a1-imperatives", "Put on your seat belt.\nCheck the mirror.\nPress the brake.\nDon't use your phone."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I am drive to work.", "I am driving to work.", "I driving to work."]),
        "grammar_input": "Write an action: I'm ... .",
        "dialogue": "A: Before you start, put on your seat belt and check the mirror.\nB: OK. What do I do next?\nA: Press the brake, then start the engine.\nB: How do I reverse?\nA: Look behind you and turn the steering wheel slowly. Don't accelerate too fast.",
        "comp_tests": [
            ("What should B do first?", ["Put on the seat belt", "Press the accelerator", "Open the window"]),
            ("How should B reverse?", ["Slowly", "Quickly", "Without looking"]),
        ],
        "comp_input": "What shouldn't B do? ...",
        "task_bullets": [
            "Describe five parts of a car.",
            "Give three safety instructions.",
            "Explain one driving action.",
            "Ask two questions about the controls."
        ],
        "task_input": "First, put on ... . Then check ... .",
        "errors": ["Put the seat belt.", "You must to brake.", "I am drive now.", "Check mirror."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one warning about petrol and one about parking.",
        "adapt": ["Easier: describe three parts.", "Harder: explain a full safety check.", "Group: driving-school role-play."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which safety instruction is most important? Which car part was easiest?",
        "homework_text": "Record a two-minute car safety explanation. Describe five parts and give three instructions.",
        "closing": "Close: say one thing you always do before driving."
    },
    {
        "id": "en-spoken-a2-skin-care-treatments",
        "title": "Skin Care Treatments",
        "duration": 50,
        "canDo": "I can discuss skin care and book a treatment.",
        "objectives": [
            "describe skin type and concerns",
            "ask for recommendations with should",
            "book a treatment with I'd like"
        ],
        "materials": "Skin-care product cards, a treatment menu, a shared notes sheet and a voice recorder.",
        "assessment": "The learner discusses a skin concern, gets a recommendation and books a treatment. Evidence: recorded consultation and teacher observation of should and I'd like.",
        "prior": "Recycles beauty and appointment language from A2 Unit 1.",
        "next": "Lesson 63 moves to work experience.",
        "vocab": ["skin", "cream", "cleanser", "moisturiser", "treatment", "sensitive", "dry", "oily", "routine", "appointment"],
        "grammar": [
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
            ("id-like", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/id-like.html"),
        ],
        "phonetics": "Stress the concern and request: My skin is DRY. What do you recOMMend? How OFten should I use it? I'd like to BOOK.",
        "warmup": "What is your skin type? What do you use every day?",
        "warmup_placeholder": "My skin is ... . I use ... every day.",
        "retrieval": [
            "What skin types do people have?",
            "What products do you use?",
            "How often do you clean your face?",
            "What makes skin dry or oily?",
            "Have you ever had a facial treatment?"
        ],
        "chunks": [
            "I'd like ...",
            "My skin is ...",
            "What do you recommend?",
            "How often should I ...?",
            "Does it include ...?",
            "I'd like to book ..."
        ],
        "chunk_questions": [
            "What is your skin type?",
            "What do you recommend for dry skin?",
            "How often should I use it?",
            "Does the treatment include a massage?",
            "When can I book?"
        ],
        "chunk_test": ("Which sentence books a treatment?", ["My skin is dry.", "I'd like to book a facial.", "What do you recommend?"]),
        "chunk_input": "One skin concern: ...",
        "pron_lines": ["My skin is DRY.", "What do you recOMMend?", "How OFten should I use it?", "I'd like to BOOK."],
        "pron_test": ("Which word is strongest in 'My skin is dry'?", ["My", "skin", "dry"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-have-to-must-mustnt", "You should use a gentle cleanser.\nYou mustn't use hot water on sensitive skin.\nYou have to apply moisturiser every morning."),
            ("en-a1-id-like", "I'd like a facial.\nI'd like to book a treatment.\nI'd like something for dry skin."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I'd like book a facial.", "I'd like to book a facial.", "I'd like booking a facial."]),
        "grammar_input": "Write a request: I'd like ... .",
        "dialogue": "A: My skin is dry and sensitive. What do you recommend?\nB: You should use a gentle cleanser and a rich moisturiser.\nA: How often should I use them?\nB: Twice a day. You mustn't use hot water.\nA: I'd like to book a facial treatment.\nB: Of course. Does Saturday morning work?",
        "comp_tests": [
            ("What is A's skin type?", ["Dry and sensitive", "Oily", "Normal"]),
            ("What treatment does A book?", ["A facial", "A massage", "A manicure"]),
        ],
        "comp_input": "How often should A use the products? ...",
        "task_bullets": [
            "Describe your skin type and one concern.",
            "Ask for a recommendation and how often to use it.",
            "Book one treatment with I'd like.",
            "Ask what the treatment includes."
        ],
        "task_input": "My skin is ... . I'd like ... .",
        "errors": ["I'd like book a facial.", "What you recommend?", "I should to use cream.", "My skin have dry."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one product and one routine step.",
        "adapt": ["Easier: describe one skin concern.", "Harder: compare two treatments and choose.", "Group: skin-care consultation role-play."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which recommendation was most useful? Which treatment sounds best?",
        "homework_text": "Record a two-minute skin-care consultation. Describe your skin and book a treatment.",
        "closing": "Close: say one skin-care habit you want to start."
    },
    {
        "id": "the-world-of-work",
        "title": "The World of Work",
        "duration": 50,
        "canDo": "I can talk about work experience.",
        "objectives": [
            "use the present perfect for experience",
            "ask and answer job-interview questions",
            "describe skills and career goals"
        ],
        "materials": "CV cards, interview question cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes work experience and answers three interview questions. Evidence: recorded interview and teacher observation of present perfect.",
        "prior": "Recycles work language from Lessons 51–55.",
        "next": "Unit 5 moves to health and lifestyle.",
        "vocab": ["job", "career", "interview", "CV", "salary", "colleague", "manager", "apply", "experience", "skill"],
        "grammar": [
            ("present-perfect-form-use", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/present-perfect-form-use.html"),
            ("question-forms", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/question-forms.html"),
        ],
        "phonetics": "Stress the experience: I've WORKED as... . I have exPE-rience in... . I'm GOOD at... . What does the job inVOLVE?",
        "warmup": "What jobs have you done, or would you like to do? What skills do you have?",
        "warmup_placeholder": "I have worked as ... . I'm good at ... .",
        "retrieval": [
            "What is your current job or dream job?",
            "What skills do you need for it?",
            "Have you ever had an interview?",
            "What makes a good CV?",
            "What do you want to do in the future?"
        ],
        "chunks": [
            "I've worked as ...",
            "I have experience in ...",
            "I'm good at ...",
            "I'd like to apply for ...",
            "What does the job involve?",
            "Could you tell me about ...?"
        ],
        "chunk_questions": [
            "What work experience have you got?",
            "What are you good at?",
            "Why do you want this job?",
            "What does the job involve?",
            "Could you tell me about the team?"
        ],
        "chunk_test": ("Which sentence describes experience?", ["I work here now.", "I've worked in sales for three years.", "I'm working tomorrow."]),
        "chunk_input": "One experience: ...",
        "pron_lines": ["I've WORKED as...", "I have exPE-rience in...", "I'm GOOD at...", "What does the job inVOLVE?"],
        "pron_test": ("Which word is strongest in 'I'm good at communication'?", ["good", "at", "communication"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-present-perfect-form-use", "I've worked in customer service for three years.\nI've managed small projects.\nI haven't worked in sales."),
            ("en-a2-question-forms", "What does the job involve?\nWhat are you good at?\nCould you tell me about the team?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I have worked here since three years.", "I have worked here for three years.", "I work here since three years."]),
        "grammar_input": "Write one experience: I've ... .",
        "dialogue": "A: Tell me about your work experience.\nB: I've worked in customer service for three years.\nA: What are you good at?\nB: I'm good at solving problems and working in a team.\nA: What does this job involve?\nB: It involves managing small projects and helping clients.",
        "comp_tests": [
            ("How long has B worked in customer service?", ["Three years", "Three months", "Ten years"]),
            ("What is B good at?", ["Solving problems", "Driving", "Cooking"]),
        ],
        "comp_input": "What does the job involve? ...",
        "task_bullets": [
            "Describe two work experiences with the present perfect.",
            "Name three skills.",
            "Ask two interview questions.",
            "Answer one question about your future goals."
        ],
        "task_input": "I've worked as ... . I'm good at ... .",
        "errors": ["I have worked here since three years.", "I am good in teamwork.", "What involves the job?", "I want apply for this job."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one achievement and one career goal.",
        "adapt": ["Easier: describe one job and two skills.", "Harder: do a full mock interview.", "Group: interview panel role-play."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which experience was strongest? Which interview question was hardest?",
        "homework_text": "Record a two-minute work-experience talk. Use five present perfect sentences and three skills.",
        "closing": "Close: say one skill you want to improve."
    },
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        lesson["unit"] = UNIT4
        data = builder.build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
