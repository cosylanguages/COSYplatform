#!/usr/bin/env python3
"""Build the eight A2 Unit 5 health, feelings and communication lessons."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-a2"
UNIT5 = "Unit 5. Health, Feelings & Communication"
WRITE = "--write" in sys.argv

spec = importlib.util.spec_from_file_location(
    "a2_builder", ROOT / "scripts" / "lesson-build" / "build_spoken_a2_unit1_topics.py"
)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)

LESSONS = [
    {
        "id": "en-spoken-a2-describing-illness-and-doctor-visits",
        "title": "Describing Illness & Doctor Visits",
        "duration": 60,
        "canDo": "I can describe symptoms and answer doctor questions.",
        "objectives": [
            "describe symptoms with have got",
            "answer How long have you had...?",
            "ask about prescriptions and advice"
        ],
        "materials": "Symptom cards, a clinic dialogue, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes an illness and answers three doctor questions. Evidence: recorded consultation and teacher observation of have got.",
        "prior": "Recycles health vocabulary from A2 Unit 2.",
        "next": "Lesson 65 moves to feelings and moods.",
        "vocab": ["sore throat", "fever", "dizzy", "prescription", "symptoms", "cough"],
        "grammar": [
            ("have-got", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/have-got.html"),
        ],
        "phonetics": "Stress the symptom: I've got a SORE throat. I feel DIZ-zy. How LONG have you HAD it?",
        "warmup": "When did you last visit a doctor? What was wrong?",
        "warmup_placeholder": "I last visited a doctor because ... .",
        "retrieval": [
            "What do you do when you have a cold?",
            "Have you ever had a fever?",
            "Do you get headaches often?",
            "What medicine do you take for a cough?",
            "Do you prefer going to the doctor or waiting?"
        ],
        "chunks": [
            "I've got a ...",
            "It hurts here.",
            "How long have you had ...?",
            "I feel dizzy.",
            "I have a fever.",
            "Do I need a prescription?"
        ],
        "chunk_questions": [
            "What's the problem?",
            "How long have you had it?",
            "Do you have a fever?",
            "Does it hurt here?",
            "Are you allergic to anything?"
        ],
        "chunk_test": ("Which sentence describes a symptom?", ["I've got a sore throat.", "I need a prescription.", "I'm at the clinic."]),
        "chunk_input": "One symptom: ...",
        "pron_lines": ["I've got a SORE throat.", "I feel DIZ-zy.", "How LONG have you HAD it?", "Do I need a preSCRIP-tion?"],
        "pron_test": ("Which word is strongest in 'I've got a sore throat'?", ["I've", "sore", "throat"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-have-got", "I've got a sore throat and a cough.\nShe's got a fever.\nHave you got a headache?"),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I've got fever.", "I've got a fever.", "I have got fevers."]),
        "grammar_input": "Describe your symptoms: I've got ... .",
        "dialogue": "A: What's the problem?\nB: I've got a sore throat and a fever.\nA: How long have you had it?\nB: Since Monday. I also feel dizzy.\nA: Do you have a cough?\nB: Yes, and I'm very tired.",
        "comp_tests": [
            ("What symptoms has B got?", ["A sore throat and fever", "A headache and cough", "A stomach ache"]),
            ("How long has B had them?", ["Since Monday", "Since Friday", "Two hours"]),
        ],
        "comp_input": "What else does B feel? ...",
        "task_bullets": [
            "Describe two symptoms to a doctor.",
            "Answer questions about duration and pain.",
            "Ask whether you need a prescription.",
            "Repeat the doctor's advice back."
        ],
        "task_input": "I've got ... . How long ...?",
        "errors": ["I have fever since two days.", "How long you had it?", "I've got a pain.", "I feel me dizzy."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one allergy and one question about medicine.",
        "adapt": ["Easier: describe one symptom.", "Harder: describe a longer illness with two questions.", "Group: doctor and patient role-play."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which symptom was clearest? Which doctor question was hardest?",
        "homework_text": "Record a two-minute doctor visit. Describe symptoms and answer three questions.",
        "closing": "Close: say one thing you do when you feel ill."
    },
    {
        "id": "en-spoken-a2-expressing-feelings-and-moods",
        "title": "Expressing Feelings & Moods",
        "duration": 60,
        "canDo": "I can express feelings and explain what causes them.",
        "objectives": [
            "use -ed and -ing adjectives correctly",
            "use makes me feel",
            "explain the cause of a feeling"
        ],
        "materials": "Feeling cards, situation cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes two feelings and their causes. Evidence: recorded mood check-in and teacher observation of -ed/-ing adjectives.",
        "prior": "Recycles health and daily-life vocabulary from Units 1–4.",
        "next": "Lesson 66 moves to health advice.",
        "vocab": ["exhausted", "anxious", "excited", "relieved", "overwhelmed", "mood"],
        "grammar": [
            ("review-of-verb-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/review-of-verb-tenses.html"),
        ],
        "phonetics": "Stress the feeling: I'm exHAUST-ed. It's exHAUST-ing. It makes me feel ANX-ious. I'm reLIEVED.",
        "warmup": "How do you feel today? What made you feel that way?",
        "warmup_placeholder": "Today I feel ... because ... .",
        "retrieval": [
            "What makes you happy?",
            "What makes you stressed?",
            "How do you feel before an exam?",
            "What do you do when you feel anxious?",
            "When did you last feel relieved?"
        ],
        "chunks": [
            "I feel ...",
            "It makes me feel ...",
            "I'm exhausted because ...",
            "I'm anxious about ...",
            "I'm relieved that ...",
            "It's overwhelming."
        ],
        "chunk_questions": [
            "How do you feel?",
            "What makes you feel that way?",
            "Why are you exhausted?",
            "What are you anxious about?",
            "When did you feel relieved?"
        ],
        "chunk_test": ("Which sentence describes how a person feels?", ["The film is boring.", "I'm bored.", "The film bores me."]),
        "chunk_input": "One feeling: ...",
        "pron_lines": ["I'm exHAUST-ed.", "It's exHAUST-ing.", "It makes me feel ANX-ious.", "I'm reLIEVED."],
        "pron_test": ("Which word is strongest in 'It makes me feel anxious'?", ["makes", "feel", "anxious"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-review-of-verb-tenses", "-ed describes how I feel: I'm bored / exhausted / excited.\n-ing describes the cause: The film is boring. The week was exhausting.\nIt makes me feel anxious."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I am boring at work.", "I am bored at work.", "I am bore at work."]),
        "grammar_input": "Write a feeling: I feel ... because ... .",
        "dialogue": "A: How do you feel today?\nB: I'm exhausted. Work has been really busy.\nA: That sounds overwhelming.\nB: It is. But I'm relieved because the big project is finished.\nA: What made you anxious?\nB: The deadline. It was making me feel stressed every day.",
        "comp_tests": [
            ("How does B feel?", ["Exhausted but relieved", "Excited", "Angry"]),
            ("What made B anxious?", ["The deadline", "A holiday", "A film"]),
        ],
        "comp_input": "Why is B relieved? ...",
        "task_bullets": [
            "Describe two feelings you had this week.",
            "Explain what caused each feeling.",
            "Use two -ed and two -ing adjectives.",
            "Ask your partner two follow-up questions."
        ],
        "task_input": "I feel ... because ... . It makes me feel ... .",
        "errors": ["I am boring at work.", "The week was exhausted.", "It makes me to feel anxious.", "I'm exciting about the trip."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one physical symptom of the feeling.",
        "adapt": ["Easier: describe one feeling.", "Harder: compare two weeks with different moods.", "Group: mood check-in circle."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which feeling was easiest to explain? Which -ed/-ing pair was new?",
        "homework_text": "Record a two-minute mood check-in. Describe two feelings and their causes.",
        "closing": "Close: say one thing that always improves your mood."
    },
    {
        "id": "en-spoken-a2-giving-simple-health-advice",
        "title": "Giving Simple Health Advice",
        "duration": 60,
        "canDo": "I can give practical health advice.",
        "objectives": [
            "give advice with should and shouldn't",
            "suggest with Why don't you and It's a good idea to",
            "talk about rest, exercise, stress and diet"
        ],
        "materials": "Health-problem cards, advice cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner gives three pieces of health advice and responds to one problem. Evidence: recorded wellness consultation and teacher observation of advice language.",
        "prior": "Recycles health vocabulary from Lesson 64 and feelings from Lesson 65.",
        "next": "Lesson 67 moves to empathy and encouragement.",
        "vocab": ["rest", "hydrate", "exercise", "stress", "balanced diet", "wellbeing"],
        "grammar": [
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Keep a supportive tone: You SHOULD rest. WHY don't you try...? It's a good I-DEA to... . Make SURE you drink water.",
        "warmup": "What do you do when you feel stressed or tired?",
        "warmup_placeholder": "When I feel stressed, I ... .",
        "retrieval": [
            "How much sleep do you need?",
            "How often do you exercise?",
            "What do you eat when you are busy?",
            "How do you manage stress?",
            "What is a healthy routine?"
        ],
        "chunks": [
            "You should ...",
            "Why don't you ...?",
            "It's a good idea to ...",
            "Try to ...",
            "You shouldn't ...",
            "Make sure you ..."
        ],
        "chunk_questions": [
            "What should I do?",
            "Why don't you take a break?",
            "Is it a good idea to exercise?",
            "How can I reduce stress?",
            "What shouldn't I do?"
        ],
        "chunk_test": ("Which phrase gives advice?", ["I'm tired.", "You should rest.", "I rested yesterday."]),
        "chunk_input": "One piece of advice: ...",
        "pron_lines": ["You SHOULD rest.", "WHY don't you try...?", "It's a good I-DEA to...", "Make SURE you drink water."],
        "pron_test": ("Which word is strongest in 'You should rest'?", ["You", "should", "rest"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-have-to-must-mustnt", "You should get more sleep.\nYou shouldn't work late every night.\nYou have to take breaks.\nYou don't have to exercise every day."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["You should to rest.", "You should rest.", "You should resting."]),
        "grammar_input": "Write advice: You should ... .",
        "dialogue": "A: I'm exhausted and stressed. I can't sleep.\nB: You should take a break and get more rest.\nA: I don't have time.\nB: Why don't you try a short walk after work? It's a good idea to leave your phone downstairs.\nA: And what about food?\nB: Make sure you eat a balanced diet and drink enough water.",
        "comp_tests": [
            ("What is A's problem?", ["Stress and poor sleep", "A fever", "A broken leg"]),
            ("What does B suggest first?", ["Take a break and rest", "Work later", "Drink coffee"]),
        ],
        "comp_input": "What should A do after work? ...",
        "task_bullets": [
            "Listen to a health or stress problem.",
            "Give three suggestions with should and why don't you.",
            "Add one thing the person shouldn't do.",
            "Ask a follow-up question."
        ],
        "task_input": "You should ... . Why don't you ...?",
        "errors": ["You should to rest.", "Why you don't try?", "It's good idea to walk.", "You shouldn't to work late."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one realistic small step and one reason.",
        "adapt": ["Easier: give two suggestions.", "Harder: give advice for a busy parent.", "Group: wellness advisor role-play."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which suggestion was most practical? Which advice phrase was clearest?",
        "homework_text": "Record a two-minute wellness consultation. Give three suggestions for stress or tiredness.",
        "closing": "Close: say one healthy habit you want to start."
    },
    {
        "id": "en-spoken-a2-showing-empathy-and-encouragement",
        "title": "Showing Empathy & Encouragement",
        "duration": 60,
        "canDo": "I can show empathy and encouragement.",
        "objectives": [
            "respond to bad news with empathy",
            "encourage with Don't worry and You can do it",
            "use warm intonation"
        ],
        "materials": "Bad-news cards, empathy phrase cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner responds to three pieces of bad news with empathy and encouragement. Evidence: recorded practice and teacher observation of supportive language.",
        "prior": "Recycles advice language from Lesson 66.",
        "next": "Lesson 68 reviews health and wellbeing.",
        "vocab": ["sympathy", "encouragement", "support", "understandable", "hang in there", "tough"],
        "grammar": [
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Use a warm, lower tone: I'm SOR-ry to hear that. That must be TOUGH. I un-der-STAND. HANG in there.",
        "warmup": "What do you say when a friend has bad news? What helps you when you feel down?",
        "warmup_placeholder": "I usually say ... . It helps me when ... .",
        "retrieval": [
            "How do you respond to bad news?",
            "What encouragement do you like to hear?",
            "Do you prefer advice or listening?",
            "How do you support a friend?",
            "What do you say at the end of a difficult conversation?"
        ],
        "chunks": [
            "I'm sorry to hear that.",
            "That must be tough.",
            "I understand.",
            "Don't worry.",
            "You're doing great.",
            "Hang in there."
        ],
        "chunk_questions": [
            "What happened?",
            "How are you feeling?",
            "Is there anything I can do?",
            "Do you want to talk about it?",
            "How can I support you?"
        ],
        "chunk_test": ("Which phrase shows empathy?", ["You should try harder.", "I'm sorry to hear that.", "That's your problem."]),
        "chunk_input": "One empathetic response: ...",
        "pron_lines": ["I'm SOR-ry to hear that.", "That must be TOUGH.", "I un-der-STAND.", "HANG in there."],
        "pron_test": ("Which word is strongest in 'That must be tough'?", ["That", "must", "tough"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-have-to-must-mustnt", "You must be exhausted.\nYou should take some time for yourself.\nYou don't have to decide today."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["That must be tough.", "That must to be tough.", "That must being tough."]),
        "grammar_input": "Write an empathetic response: I'm sorry ... .",
        "dialogue": "A: I lost my job yesterday.\nB: I'm sorry to hear that. That must be tough.\nA: I don't know what to do.\nB: I understand. You don't have to decide today.\nA: Thanks. I just need some time.\nB: Of course. Hang in there. You're doing great.",
        "comp_tests": [
            ("What happened to A?", ["Lost a job", "Failed an exam", "Moved house"]),
            ("What does B say A doesn't have to do?", ["Decide today", "Look for work", "Talk about it"]),
        ],
        "comp_input": "What does B encourage A to do? ...",
        "task_bullets": [
            "Respond to three pieces of bad news.",
            "Use two empathy phrases and two encouragement phrases.",
            "Ask one supportive question.",
            "Avoid giving advice too quickly."
        ],
        "task_input": "I'm sorry to hear that. That must ... .",
        "errors": ["I'm sorry to hear.", "That must be hardly.", "Don't worry, everything fine.", "You must to rest."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one offer of practical help.",
        "adapt": ["Easier: respond to one piece of bad news.", "Harder: respond to bad news and offer help.", "Group: empathy practice circle."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which response felt most supportive? Which phrase will you reuse?",
        "homework_text": "Record a two-minute empathy conversation. Respond to bad news and offer encouragement.",
        "closing": "Close: say one thing you can say to support a friend."
    },
    {
        "id": "en-spoken-a2-health-and-wellbeing-roleplay-and-unit-review",
        "title": "Health & Wellbeing Roleplay & Unit Review",
        "duration": 60,
        "canDo": "I can have a supportive conversation about health and wellbeing.",
        "objectives": [
            "combine symptoms, feelings, advice and empathy",
            "ask supportive follow-up questions",
            "summarise a health conversation"
        ],
        "materials": "Health scenario cards, a wellbeing plan, a shared notes sheet and a voice recorder.",
        "assessment": "The learner discusses a friend's stress or illness, gives advice and shows empathy. Evidence: recorded consultation and teacher observation.",
        "prior": "Recycles Lessons 64–67.",
        "next": "Lesson 69 moves to everyday annoyances.",
        "vocab": ["wellbeing", "recovery", "balance", "take care", "healthy", "support"],
        "grammar": [
            ("review-of-verb-tenses", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/review-of-verb-tenses.html"),
        ],
        "phonetics": "Balance warmth and clarity: How are you FEEL-ing? I'm SOR-ry to hear that. You SHOULD rest. Take CARE.",
        "warmup": "What does wellbeing mean to you? What helps you feel balanced?",
        "warmup_placeholder": "Wellbeing means ... to me. I feel balanced when ... .",
        "retrieval": [
            "How do you ask about someone's health?",
            "How do you describe a symptom?",
            "How do you give health advice?",
            "How do you show empathy?",
            "How do you end a supportive conversation?"
        ],
        "chunks": [
            "How are you feeling?",
            "I'm sorry to hear ...",
            "You should ...",
            "Have you tried ...?",
            "Take care.",
            "Let me know ..."
        ],
        "chunk_questions": [
            "How are you feeling?",
            "What happened?",
            "Have you tried anything?",
            "What do you need?",
            "Can I help?"
        ],
        "chunk_test": ("Which phrase offers support?", ["Let me know if you need anything.", "You should have known.", "I don't care."]),
        "chunk_input": "One supportive question: ...",
        "pron_lines": ["How are you FEEL-ing?", "I'm SOR-ry to hear that.", "You SHOULD rest.", "Take CARE."],
        "pron_test": ("Which word is strongest in 'Take care'?", ["Take", "care", "of"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-review-of-verb-tenses", "I've got a headache. (present)\nI've been stressed for weeks. (present perfect)\nI felt awful yesterday. (past)\nYou should rest. (advice)"),
        ],
        "grammar_test": ("Choose the best supportive sentence.", ["You should rest and take care.", "That's not my problem.", "You are always ill."]),
        "grammar_input": "Write a supportive response: I'm sorry ... .",
        "dialogue": "A: How are you feeling?\nB: I've been really stressed. I can't sleep and I've got headaches.\nA: I'm sorry to hear that. Have you tried taking a break?\nB: Not really. I have too much work.\nA: You should talk to your manager. Take care of yourself.\nB: Thanks. I'll try.",
        "comp_tests": [
            ("What symptoms does B have?", ["Headaches and poor sleep", "A fever and cough", "A broken arm"]),
            ("What does A suggest?", ["Talk to the manager", "Work more", "Take medicine"]),
        ],
        "comp_input": "What will B try? ...",
        "task_bullets": [
            "Ask about your partner's health and mood.",
            "Listen and show empathy.",
            "Give two practical suggestions.",
            "Agree on one small wellbeing action."
        ],
        "task_input": "How are you feeling? I'm sorry ... .",
        "errors": ["How you feeling?", "I'm sorry to hear.", "You should to rest.", "Take care of you."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one follow-up question and one offer of help.",
        "adapt": ["Easier: discuss one health problem.", "Harder: combine illness, stress and advice.", "Group: peer consultation simulation."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which support was most helpful? Which part felt most natural?",
        "homework_text": "Record a three-minute wellbeing conversation. Discuss a problem, give advice and show empathy.",
        "closing": "Close: say one thing you do to take care of yourself."
    },
    {
        "id": "it-drives-me-crazy",
        "title": "It Drives Me Crazy",
        "duration": 50,
        "canDo": "I can talk about things that annoy me.",
        "objectives": [
            "describe annoying habits with present simple",
            "use make + object + adjective",
            "complain and request a change politely"
        ],
        "materials": "Annoyance cards, a complaint frame, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes three annoyances and makes one polite request. Evidence: recorded discussion and teacher observation of make + object.",
        "prior": "Recycles feelings and complaints from Units 2 and 5.",
        "next": "Lesson 70 moves to honest but diplomatic feedback.",
        "vocab": ["annoying", "noise", "habit", "delay", "complain", "tolerate", "crazy", "repeat", "polite", "request"],
        "grammar": [
            ("present-simple", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/present-simple.html"),
        ],
        "phonetics": "Stress the annoyance: It DRIVES me CRA-zy. I can't STAND it. It really AN-noys me. Could you PLEASE...?",
        "warmup": "What small everyday things annoy you most?",
        "warmup_placeholder": "It drives me crazy when ... .",
        "retrieval": [
            "What annoys you at home?",
            "What annoys you at work?",
            "How do you deal with noise?",
            "Do you complain or stay quiet?",
            "What habit can you tolerate?"
        ],
        "chunks": [
            "It drives me crazy.",
            "I can't stand ...",
            "It really annoys me.",
            "I wish they would ...",
            "Could you ...?",
            "I try to tolerate it."
        ],
        "chunk_questions": [
            "What annoys you?",
            "Why does it bother you?",
            "Have you complained?",
            "What would you like them to do?",
            "Can you tolerate it?"
        ],
        "chunk_test": ("Which sentence expresses annoyance?", ["It drives me crazy.", "I like it.", "It's fine."]),
        "chunk_input": "One annoyance: ...",
        "pron_lines": ["It DRIVES me CRA-zy.", "I can't STAND it.", "It really AN-noys me.", "Could you PLEASE...?"],
        "pron_test": ("Which word is strongest in 'It drives me crazy'?", ["drives", "me", "crazy"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-present-simple", "My neighbour plays loud music every night.\nThe noise makes me angry.\nIt drives me crazy when people are late."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["The noise makes me to feel angry.", "The noise makes me angry.", "The noise makes me angrily."]),
        "grammar_input": "Write an annoyance: It drives me crazy when ... .",
        "dialogue": "A: What drives you crazy at home?\nB: My neighbour plays loud music every night. It really annoys me.\nA: Have you complained?\nB: Not yet. I don't want to be rude.\nA: You could ask politely. Say: Could you please keep the music down after ten?\nB: That's a good idea.",
        "comp_tests": [
            ("What annoys B?", ["Loud music", "A messy kitchen", "Late buses"]),
            ("Why hasn't B complained?", ["Doesn't want to be rude", "Doesn't care", "The neighbour is away"]),
        ],
        "comp_input": "What does A suggest saying? ...",
        "task_bullets": [
            "Describe three things that annoy you.",
            "Use make + object + adjective.",
            "Make one polite request.",
            "Say what you can tolerate and what you can't."
        ],
        "task_input": "It drives me crazy when ... . Could you ...?",
        "errors": ["It drives me crazy when people late.", "The noise makes me to feel angry.", "I can't stand to loud music.", "Could you to keep it down?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reason and one polite request.",
        "adapt": ["Easier: describe one annoyance.", "Harder: complain and negotiate a solution.", "Group: annoyance roundtable."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which annoyance was most relatable? Which request was most polite?",
        "homework_text": "Record a two-minute talk about annoyances. Describe three and make one polite request.",
        "closing": "Close: say one thing you try to tolerate."
    },
    {
        "id": "honest-or-diplomatic",
        "title": "Honest or Diplomatic",
        "duration": 50,
        "canDo": "I can give honest feedback diplomatically.",
        "objectives": [
            "soften feedback with modals and tentative language",
            "give one positive point and one improvement",
            "avoid sounding blunt"
        ],
        "materials": "Feedback cards, a presentation draft, a shared notes sheet and a voice recorder.",
        "assessment": "The learner gives feedback on a piece of work with one positive and one improvement. Evidence: recorded feedback and teacher observation of softening.",
        "prior": "Recycles opinions and polite disagreement from Unit 3.",
        "next": "Lesson 71 tells an embarrassing story.",
        "vocab": ["honest", "diplomatic", "blunt", "polite", "tactful", "opinion", "offend", "soften", "truth", "feedback"],
        "grammar": [
            ("have-to-must-mustnt", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/have-to-must-mustnt.html"),
        ],
        "phonetics": "Soften the tone: To be HON-est... . Maybe you could...? I think it COULD be... . Don't take this the wrong WAY.",
        "warmup": "Do you prefer honest feedback or polite feedback? Why?",
        "warmup_placeholder": "I prefer ... because ... .",
        "retrieval": [
            "How do you give feedback to a friend?",
            "What makes feedback useful?",
            "How do you disagree without offending?",
            "What is the difference between honest and blunt?",
            "How do you accept feedback?"
        ],
        "chunks": [
            "To be honest, ...",
            "I think it could be ...",
            "Maybe you could ...",
            "I see your point, but ...",
            "Don't take this the wrong way.",
            "It's just a suggestion."
        ],
        "chunk_questions": [
            "What do you think of my work?",
            "Is there anything I could improve?",
            "How can I make it better?",
            "Do you agree with my idea?",
            "Can I give you some feedback?"
        ],
        "chunk_test": ("Which phrase softens feedback?", ["That's wrong.", "Maybe you could try...", "You failed."]),
        "chunk_input": "One piece of feedback: ...",
        "pron_lines": ["To be HON-est...", "Maybe you COULD try...?", "I think it COULD be...", "Don't take this the wrong WAY."],
        "pron_test": ("Which word is strongest in 'Maybe you could try again'?", ["Maybe", "could", "try"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-have-to-must-mustnt", "You should be honest.\nYou mustn't be rude.\nYou could soften the message.\nYou don't have to agree with everything."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["You should to be honest.", "You should be honest.", "You should being honest."]),
        "grammar_input": "Write diplomatic feedback: I think ... .",
        "dialogue": "A: Can I give you some feedback on the presentation?\nB: Sure.\nA: I think the opening is strong. Maybe you could add one example later.\nB: Do you think it's too long?\nA: To be honest, it could be shorter. It's just a suggestion.\nB: Thanks. That's helpful.",
        "comp_tests": [
            ("What is positive about the presentation?", ["The opening", "The ending", "The slides"]),
            ("What could be improved?", ["It could be shorter", "It needs more colours", "The speaker should be louder"]),
        ],
        "comp_input": "How does A soften the feedback? ...",
        "task_bullets": [
            "Give feedback on a short presentation or idea.",
            "Start with one positive point.",
            "Give one improvement with maybe or could.",
            "Respond to feedback politely."
        ],
        "task_input": "I think ... . Maybe you could ... .",
        "errors": ["You are wrong.", "You should to change it.", "It's bad, no offence.", "Maybe you change it."],
        "error_input": "Improve one blunt sentence to make it diplomatic.",
        "upgrade": "Add one question to check understanding.",
        "adapt": ["Easier: give one positive and one suggestion.", "Harder: give feedback on a sensitive topic.", "Group: peer feedback exchange."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which feedback was most useful? Which phrase softened it best?",
        "homework_text": "Record a two-minute feedback conversation. Give one positive point and one diplomatic improvement.",
        "closing": "Close: say one phrase that makes feedback easier to hear."
    },
    {
        "id": "en-spoken-a2-its-embarrassing",
        "title": "Its Embarrassing",
        "duration": 50,
        "canDo": "I can tell an embarrassing story.",
        "objectives": [
            "tell a past story with the past simple",
            "describe embarrassment with wish",
            "react to a story with empathy and humour"
        ],
        "materials": "Embarrassing-story cards, a story frame, a shared notes sheet and a voice recorder.",
        "assessment": "The learner tells a two-minute embarrassing story and answers three questions. Evidence: recorded story and teacher observation of past simple.",
        "prior": "Recycles past narration from A2 Unit 1.",
        "next": "Unit 6 moves to travel and holidays.",
        "vocab": ["embarrassing", "blush", "mistake", "public", "laugh", "apologise", "forget", "awkward", "recover", "story"],
        "grammar": [
            ("past-simple-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/past-simple-review.html"),
        ],
        "phonetics": "Stress the story beats: I WANT-ed to dis-a-PPEAR. I went RED. It was so AWK-ward. I WISH I hadn't... .",
        "warmup": "Do you find embarrassing stories funny or painful? Why?",
        "warmup_placeholder": "I find them ... because ... .",
        "retrieval": [
            "Have you ever made a mistake in public?",
            "What do you do when you feel embarrassed?",
            "Do you laugh at yourself?",
            "How do you recover from an awkward moment?",
            "Who tells the best stories?"
        ],
        "chunks": [
            "I wanted to disappear.",
            "I went red.",
            "I made a mistake.",
            "I apologised.",
            "It was so awkward.",
            "I wish I hadn't ..."
        ],
        "chunk_questions": [
            "What happened?",
            "Where were you?",
            "How did you feel?",
            "What did you do?",
            "What did you learn?"
        ],
        "chunk_test": ("Which sentence expresses regret?", ["I made a mistake.", "I wish I hadn't said that.", "I apologised."]),
        "chunk_input": "One embarrassing moment: ...",
        "pron_lines": ["I WANT-ed to dis-a-PPEAR.", "I went RED.", "It was so AWK-ward.", "I WISH I hadn't... ."],
        "pron_test": ("Which word is strongest in 'It was so awkward'?", ["It", "so", "awkward"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-past-simple-review", "I sent the email to the wrong person.\nI realised it five minutes later.\nI apologised immediately.\nI wish I hadn't sent it."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I wish I didn't send it.", "I wish I hadn't sent it.", "I wish I don't send it."]),
        "grammar_input": "Write one sentence: I wish I hadn't ... .",
        "dialogue": "A: Tell me about an embarrassing moment.\nB: Last year, I sent a message about my boss to my boss by mistake.\nA: Oh no! What happened?\nB: I wanted to disappear. I went red and apologised immediately.\nA: That must have been awkward.\nB: It was. I wish I hadn't pressed send.",
        "comp_tests": [
            ("What mistake did B make?", ["Sent a message to the wrong person", "Forgot a meeting", "Spilled coffee"]),
            ("How did B feel?", ["Embarrassed", "Angry", "Bored"]),
        ],
        "comp_input": "What does B wish? ...",
        "task_bullets": [
            "Tell a two-minute embarrassing story.",
            "Use the past simple for the main events.",
            "Use one wish sentence.",
            "Answer three follow-up questions."
        ],
        "task_input": "Last ... , I ... . I wish ... .",
        "errors": ["I wish I didn't do that.", "I was go red.", "I have made a mistake yesterday.", "It was so embarrass."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one reaction and one lesson.",
        "adapt": ["Easier: tell a one-minute story.", "Harder: add a twist and a lesson.", "Group: embarrassing story circle."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which story was funniest? Which past simple verb was new?",
        "homework_text": "Record a two-minute embarrassing story. Use five past simple verbs and one wish sentence.",
        "closing": "Close: say one thing you can laugh about now."
    },
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        lesson["unit"] = UNIT5
        data = builder.build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
