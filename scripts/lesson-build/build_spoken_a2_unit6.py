#!/usr/bin/env python3
"""Build the five A2 Unit 6 advanced speaking and capstone lessons."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-a2"
UNIT6 = "Unit 6. Advanced Speaking & Capstone"
WRITE = "--write" in sys.argv

spec = importlib.util.spec_from_file_location(
    "a2_builder", ROOT / "scripts" / "lesson-build" / "build_spoken_a2_unit1_topics.py"
)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)

LESSONS = [
    {
        "id": "en-spoken-a2-discussing-future-dreams-and-ambitions",
        "title": "Discussing Future Dreams & Ambitions",
        "duration": 60,
        "canDo": "I can talk about future goals and ambitions.",
        "objectives": [
            "use I'd like to and I hope to",
            "use the future continuous: This time next year, I'll be...",
            "present three goals and explain why they matter"
        ],
        "materials": "Vision-board cards, goal prompts, a shared notes sheet and a voice recorder.",
        "assessment": "The learner presents three future goals and answers three questions. Evidence: recorded vision-board interview and teacher observation of future forms.",
        "prior": "Recycles plans and advice from A2 Units 1–5.",
        "next": "Lesson 73 moves to conditional negotiation.",
        "vocab": ["ambition", "goal", "career", "achieve", "opportunity", "dream"],
        "grammar": [
            ("id-like", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/id-like.html"),
        ],
        "phonetics": "Stress the hope: I'd LIKE to... . I HOPE to... . This time next YEAR, I'll be... . My GOAL is to... .",
        "warmup": "What is one dream you have for the next five years?",
        "warmup_placeholder": "In five years, I'd like to ... .",
        "retrieval": [
            "What are your goals for this year?",
            "What job would you like to have?",
            "Where would you like to live?",
            "What would you like to learn?",
            "What is one dream you have never told anyone?"
        ],
        "chunks": [
            "I'd like to ...",
            "I hope to ...",
            "This time next year, I'll be ...",
            "My goal is to ...",
            "I want to achieve ...",
            "I'm looking forward to ..."
        ],
        "chunk_questions": [
            "What would you like to do in the future?",
            "What do you hope to achieve?",
            "Where will you be this time next year?",
            "What is your biggest goal?",
            "What are you looking forward to?"
        ],
        "chunk_test": ("Which sentence describes a future goal?", ["I achieved it last year.", "I hope to start a business.", "I'm starting now."]),
        "chunk_input": "One goal: ...",
        "pron_lines": ["I'd LIKE to...", "I HOPE to...", "This time next YEAR, I'll be...", "My GOAL is to..."],
        "pron_test": ("Which word is strongest in 'My goal is to travel'?", ["goal", "is", "travel"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a1-id-like", "I'd like to open a small café.\nI'd like to live near the sea.\nI hope to speak three languages.\nThis time next year, I'll be working abroad."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["I'd like to opening a café.", "I'd like to open a café.", "I'd like open a café."]),
        "grammar_input": "Write a goal: I'd like to ... .",
        "dialogue": "A: What are your goals for the next few years?\nB: I'd like to open a small café. I hope to find a good location near the market.\nA: Where will you be this time next year?\nB: I'll be running the café, I hope.\nA: What are you looking forward to?\nB: Meeting new people and working for myself.",
        "comp_tests": [
            ("What is B's main goal?", ["Open a café", "Move abroad", "Change career"]),
            ("Where does B hope to be next year?", ["Running the café", "Working abroad", "Studying"]),
        ],
        "comp_input": "What is B looking forward to? ...",
        "task_bullets": [
            "Present three future goals.",
            "Use I'd like to, I hope to and the future continuous.",
            "Explain why each goal matters.",
            "Answer three questions from your partner."
        ],
        "task_input": "I'd like to ... . This time next year, I'll be ... .",
        "errors": ["I'd like to achieving my goal.", "I hope I will to travel.", "This time next year I will be work abroad.", "My goal is travel."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one obstacle and one way to overcome it.",
        "adapt": ["Easier: present one goal.", "Harder: present a five-year plan with three stages.", "Group: vision-board interviews."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which goal was most inspiring? Which future form was clearest?",
        "homework_text": "Record a two-minute goals talk. Present three goals and explain why they matter.",
        "closing": "Close: say one small step toward your goal."
    },
    {
        "id": "en-spoken-a2-first-conditional-negotiations",
        "title": "First Conditional Negotiations",
        "duration": 60,
        "canDo": "I can make conditional plans and negotiate simple outcomes.",
        "objectives": [
            "use if + present simple, will + verb",
            "use unless for conditions",
            "negotiate a plan with alternatives"
        ],
        "materials": "Trip planning cards, weather cards, a shared notes sheet and a voice recorder.",
        "assessment": "The learner negotiates a trip plan with two conditions and one alternative. Evidence: recorded negotiation and teacher observation of the first conditional.",
        "prior": "Recycles plans and future forms from Lesson 72.",
        "next": "Lesson 74 compares past and present life.",
        "vocab": ["condition", "possibility", "provided that", "result", "agreement", "unless"],
        "grammar": [
            ("first-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/first-conditional.html"),
            ("present-simple", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/present-simple.html"),
        ],
        "phonetics": "Rise on the if-clause, fall on the result: If it RAINS, we'll stay inside. Unless we leave NOW, we'll be late.",
        "warmup": "When was the last time you made a plan that depended on the weather or money?",
        "warmup_placeholder": "Last time, we planned ... , but ... .",
        "retrieval": [
            "What do you do if your plans change?",
            "How do you make a backup plan?",
            "What happens if you miss a train?",
            "Do you prefer planning or being spontaneous?",
            "How do you negotiate a plan with friends?"
        ],
        "chunks": [
            "If we ... , we'll ...",
            "Unless ...",
            "Provided that ...",
            "What if ...?",
            "That works if ...",
            "If it rains, we'll ..."
        ],
        "chunk_questions": [
            "What will we do if it rains?",
            "What happens if we miss the train?",
            "Unless we book now, what will happen?",
            "What if the budget changes?",
            "Does that work for you?"
        ],
        "chunk_test": ("Which sentence is a first conditional?", ["If it rains, we'll stay inside.", "It rained yesterday.", "I like rain."]),
        "chunk_input": "One condition: ...",
        "pron_lines": ["If it RAINS, we'll stay inside.", "Unless we leave NOW, we'll be late.", "PRO-vided that we book, we'll get a table.", "WHAT if the budget changes?"],
        "pron_test": ("Which word is strongest in 'If it rains, we'll stay inside'?", ["rains", "stay", "inside"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-first-conditional", "If it rains, we'll stay inside.\nIf we leave now, we'll catch the train.\nUnless we book, we won't get a table."),
            ("en-a1-present-simple", "If the weather is good, we'll go to the beach.\nIf the budget changes, we'll choose a cheaper hotel."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["If it will rain, we'll stay inside.", "If it rains, we'll stay inside.", "If it rains, we stay will inside."]),
        "grammar_input": "Write a condition: If ... , we'll ... .",
        "dialogue": "A: Let's plan the weekend trip. If it's sunny, we'll go to the beach.\nB: And if it rains?\nA: We'll visit the museum. Unless we book now, we won't get tickets.\nB: What if the budget changes?\nA: Provided that we save on food, we'll still afford the hotel.",
        "comp_tests": [
            ("What will they do if it's sunny?", ["Go to the beach", "Visit a museum", "Stay home"]),
            ("What happens if they don't book?", ["They won't get tickets", "They'll pay less", "They'll stay longer"]),
        ],
        "comp_input": "What will they do if the budget changes? ...",
        "task_bullets": [
            "Plan a weekend trip with your partner.",
            "Use three if-sentences and one unless-sentence.",
            "Agree on a bad-weather alternative.",
            "Confirm the final plan."
        ],
        "task_input": "If ... , we'll ... . Unless ... , we'll ... .",
        "errors": ["If it will rain...", "Unless we don't book...", "If we go, we will to stay...", "What if the budget will change?"],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one condition about money and one about time.",
        "adapt": ["Easier: plan one condition.", "Harder: negotiate three conditions and a budget.", "Group: trip negotiation with two teams."],
        "adapt_input": "One extra condition I will add: ...",
        "review": "Review: which condition was most realistic? Which result was clearest?",
        "homework_text": "Record a two-minute trip negotiation. Use three if-sentences and one unless-sentence.",
        "closing": "Close: say one backup plan you always use."
    },
    {
        "id": "en-spoken-a2-comparing-past-vs-present-life",
        "title": "Comparing Past vs Present Life",
        "duration": 60,
        "canDo": "I can compare my past and present life and explain changes.",
        "objectives": [
            "use used to for past habits",
            "compare with much easier than and far more",
            "describe personal growth and change"
        ],
        "materials": "Life-timeline cards, a comparison chart, a shared notes sheet and a voice recorder.",
        "assessment": "The learner compares life five years ago with today and explains two changes. Evidence: recorded timeline talk and teacher observation of used to and comparatives.",
        "prior": "Recycles used to and comparisons from A2 Unit 3.",
        "next": "Lesson 75 moves to picture description and storytelling.",
        "vocab": ["transformation", "improvement", "in comparison", "development", "maturity", "change"],
        "grammar": [
            ("used-to", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/used-to.html"),
            ("comparatives-and-superlatives", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/comparatives-and-superlatives.html"),
        ],
        "phonetics": "Stress the contrast: Five years AGO, I used to... . NOW I... . Life is MUCH easier than... . The BIG-gest change is... .",
        "warmup": "How has your life changed in the last five years?",
        "warmup_placeholder": "Five years ago, I ... . Now I ... .",
        "retrieval": [
            "Where did you live five years ago?",
            "What did you use to do for fun?",
            "How has your work changed?",
            "What do you do differently now?",
            "What has improved most?"
        ],
        "chunks": [
            "Five years ago, ...",
            "I used to ...",
            "Now I ...",
            "Life is much ... than ...",
            "The biggest change is ...",
            "I've become more ..."
        ],
        "chunk_questions": [
            "How was your life different five years ago?",
            "What did you use to do?",
            "What do you do now?",
            "What is the biggest change?",
            "Has life become easier or harder?"
        ],
        "chunk_test": ("Which sentence describes a past habit?", ["I live here now.", "I used to live in a small town.", "I'm living here."]),
        "chunk_input": "One change: ...",
        "pron_lines": ["Five years AGO, I used to...", "NOW I...", "Life is MUCH easier than...", "The BIG-gest change is..."],
        "pron_test": ("Which word is strongest in 'Life is much easier now'?", ["Life", "much", "easier"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-used-to", "Five years ago, I used to work in a shop.\nI didn't use to travel much.\nDid you use to live here?"),
            ("en-a2-comparatives-and-superlatives", "Life is much easier than before.\nMy job is far more interesting.\nThe biggest change is my confidence."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["Life is more easier now.", "Life is much easier now.", "Life is the most easy now."]),
        "grammar_input": "Write a comparison: Life is ... than ... .",
        "dialogue": "A: How has your life changed in five years?\nB: Five years ago, I used to work in a shop. Now I manage a small team.\nA: What is the biggest change?\nB: My confidence. Life is much busier, but it's far more interesting.\nA: Do you miss anything?\nB: I miss having more free time.",
        "comp_tests": [
            ("What did B use to do?", ["Work in a shop", "Manage a team", "Study abroad"]),
            ("What is the biggest change?", ["Confidence", "Money", "Home"]),
        ],
        "comp_input": "What does B miss? ...",
        "task_bullets": [
            "Compare your life five years ago with today.",
            "Use three used to sentences.",
            "Use two comparative structures.",
            "Explain one thing you miss and one thing you prefer."
        ],
        "task_input": "Five years ago, I used to ... . Now I ... .",
        "errors": ["I used to living in a small town.", "Life is more easier.", "I have changed since five years.", "Now I am work in an office."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one lesson you learned and one future goal.",
        "adapt": ["Easier: compare two changes.", "Harder: compare three life stages.", "Group: life timeline talks."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which change was biggest? Which comparison was clearest?",
        "homework_text": "Record a two-minute life-timeline talk. Compare five years ago with today.",
        "closing": "Close: say one thing you are proud of changing."
    },
    {
        "id": "en-spoken-a2-picture-description-and-impromptu-storytelling",
        "title": "Picture Description & Impromptu Storytelling",
        "duration": 60,
        "canDo": "I can describe a picture and invent a story about it.",
        "objectives": [
            "describe foreground, background and positions",
            "use present continuous for what is happening",
            "invent a short story about the scene"
        ],
        "materials": "Two complex photo prompts, a description frame, a shared notes sheet and a voice recorder.",
        "assessment": "The learner describes a photo for one minute and invents a short story. Evidence: recorded description and teacher observation of continuous forms.",
        "prior": "Recycles description and past narration from A2 Units 1–5.",
        "next": "Lesson 76 is the A2 spoken capstone.",
        "vocab": ["foreground", "background", "appears to be", "it looks like", "scene", "imagine"],
        "grammar": [
            ("present-continuous-for-future", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/present-continuous-for-future.html"),
            ("preposition-confusions", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/preposition-confusions.html"),
        ],
        "phonetics": "Stress the visual signposts: In the FORE-ground... . In the BACK-ground... . On the LEFT... . It LOOKS like... .",
        "warmup": "Do you enjoy describing photos? What do you notice first in a picture?",
        "warmup_placeholder": "I notice ... first. I enjoy ... because ... .",
        "retrieval": [
            "What can you see in this room?",
            "How do you describe where things are?",
            "What are people doing around you?",
            "What does a happy scene look like?",
            "How do you guess what happened before a photo?"
        ],
        "chunks": [
            "In the foreground, ...",
            "In the background, ...",
            "On the left / right, ...",
            "It looks like ...",
            "They appear to be ...",
            "I imagine that ..."
        ],
        "chunk_questions": [
            "What can you see in the foreground?",
            "What is in the background?",
            "What are the people doing?",
            "What does it look like?",
            "What do you imagine happened?"
        ],
        "chunk_test": ("Which phrase describes a position?", ["In the background...", "I imagine...", "It looks like..."]),
        "chunk_input": "One description: ...",
        "pron_lines": ["In the FORE-ground...", "In the BACK-ground...", "On the LEFT...", "It LOOKS like... ."],
        "pron_test": ("Which word is strongest in 'In the foreground'?", ["In", "foreground", "the"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-present-continuous-for-future", "A woman is sitting on a bench.\nTwo children are playing near the fountain.\nThe sun is shining."),
            ("en-a1-preposition-confusions", "In the foreground.\nOn the left.\nAt the top of the picture.\nBehind the tree."),
        ],
        "grammar_test": ("Choose the correct sentence.", ["In foreground, a man is standing.", "In the foreground, a man is standing.", "On foreground, a man is standing."]),
        "grammar_input": "Describe the picture: In the foreground, ... .",
        "dialogue": "A: What can you see in the picture?\nB: In the foreground, a family is having a picnic. In the background, people are playing football.\nA: What does it look like?\nB: It looks like a warm summer day.\nA: What do you imagine happened before the photo?\nB: I imagine they arrived early to get the best spot.",
        "comp_tests": [
            ("What is in the foreground?", ["A family picnic", "A football match", "A fountain"]),
            ("What is the weather like?", ["Warm and sunny", "Rainy", "Snowy"]),
        ],
        "comp_input": "What does B imagine? ...",
        "task_bullets": [
            "Describe a photo for one minute.",
            "Use foreground, background and left/right.",
            "Use five present continuous sentences.",
            "Invent a short story about the scene."
        ],
        "task_input": "In the foreground, ... . It looks like ... .",
        "errors": ["In foreground...", "On the background...", "They are appear to be...", "It looks like to be sunny."],
        "error_input": "Correct one sentence and explain why.",
        "upgrade": "Add one sound and one feeling to the description.",
        "adapt": ["Easier: describe five details.", "Harder: tell a story with a problem and an ending.", "Group: photo storytelling challenge."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which description was most vivid? Which story was most creative?",
        "homework_text": "Record a two-minute photo description and story. Use five present continuous sentences.",
        "closing": "Close: say one detail you always notice in photos."
    },
    {
        "id": "en-spoken-a2-a2-spoken-capstone-conversational-mastery",
        "title": "A2 Spoken Capstone: Conversational Mastery",
        "duration": 60,
        "canDo": "I can take part confidently in a multi-topic A2 conversation.",
        "objectives": [
            "combine narration, opinion, condition and description",
            "sustain a five-minute conversation",
            "self-correct and keep the conversation flowing"
        ],
        "materials": "Capstone task cards, a conversation map, a shared notes sheet and a voice recorder.",
        "assessment": "The learner completes a three-part conversation: personal story, opinion debate and future plans. Evidence: recorded showcase and teacher observation.",
        "prior": "Recycles all A2 units.",
        "next": "Unit 7 moves to the final A2 topic sequence.",
        "vocab": ["fluency", "expression", "confidence", "mastery", "conversation", "self-correction"],
        "grammar": [
            ("first-conditional", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a2/topics/first-conditional.html"),
        ],
        "phonetics": "Keep a steady flow: Let me TELL you about... . In my O-PIN-ion... . FOR ex-ample... . To SUM up... .",
        "warmup": "Which A2 topic feels easiest now, and which still feels difficult?",
        "warmup_placeholder": "I feel confident about ... . I still need to practise ... .",
        "retrieval": [
            "How do you start a personal story?",
            "How do you give an opinion?",
            "How do you make a conditional plan?",
            "How do you describe a picture?",
            "How do you keep a conversation going?"
        ],
        "chunks": [
            "Let me tell you about ...",
            "In my opinion, ...",
            "If ... , I'll ...",
            "For example, ...",
            "To sum up, ...",
            "Can I add something?"
        ],
        "chunk_questions": [
            "Can you tell me about a memorable day?",
            "What do you think about city life?",
            "What will you do next year?",
            "Can you give an example?",
            "Can you summarise your view?"
        ],
        "chunk_test": ("Which phrase starts a personal story?", ["To sum up...", "Let me tell you about...", "Can I add something?"]),
        "chunk_input": "One conversation starter: ...",
        "pron_lines": ["Let me TELL you about...", "In my O-PIN-ion...", "FOR ex-ample...", "To SUM up..."],
        "pron_test": ("Which word is strongest in 'Let me tell you about it'?", ["tell", "you", "about"]),
        "pron_input": "Record yourself saying the four lines.",
        "grammar_focus": [
            ("en-a2-first-conditional", "If I get the job, I'll move to a new city.\nIf I have time, I'll travel more.\nIf we meet next week, we'll plan the trip."),
        ],
        "grammar_test": ("Choose the best extended answer.", ["Yes.", "Let me tell you about a trip I took last year.", "I don't know."]),
        "grammar_input": "Write one extended answer: Let me tell you about ... .",
        "dialogue": "Examiner: Tell me about a memorable day.\nCandidate: Let me tell you about a trip I took last summer. I went hiking with friends and we got lost.\nExaminer: What do you think about city life?\nCandidate: In my opinion, it's convenient, but it can be noisy. For example, my street is busy at night.\nExaminer: What will you do next year?\nCandidate: If I save enough, I'll take a longer trip. To sum up, I want more balance.",
        "comp_tests": [
            ("What was the memorable day?", ["A hiking trip", "A birthday", "A work day"]),
            ("What does the candidate want next year?", ["More balance", "A new job", "A bigger city"]),
        ],
        "comp_input": "What example does the candidate give about city life? ...",
        "task_bullets": [
            "Part 1: tell a two-minute personal story.",
            "Part 2: give and defend an opinion.",
            "Part 3: explain future plans with if.",
            "Summarise the conversation in three sentences."
        ],
        "task_input": "Let me tell you about ... . In my opinion, ... .",
        "errors": ["Yes. (one-word answer)", "I think it is good. (no example)", "If I will save...", "To sum up I think..."],
        "error_input": "Improve one answer with a detail and an example.",
        "upgrade": "Add one self-correction and one follow-up question.",
        "adapt": ["Easier: complete one part of the conversation.", "Harder: do all three parts under timed conditions.", "Group: full A2 spoken showcase."],
        "adapt_input": "One extra detail I will add: ...",
        "review": "Review: which part felt most fluent? Which phrase helped you keep going?",
        "homework_text": "Record a five-minute A2 conversation: personal story, opinion and future plans.",
        "closing": "Close: say one thing you can do confidently in English now."
    },
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for lesson in LESSONS:
        lesson["unit"] = UNIT6
        data = builder.build(lesson)
        path = OUT / f"{lesson['id']}.json"
        if WRITE:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"wrote {path.relative_to(ROOT)}")
        else:
            print(f"dry run: {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
