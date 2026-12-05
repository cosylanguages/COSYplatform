#!/usr/bin/env python3
"""Build C1 practical English lessons 1-11: work, networking, media and travel."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "lessons" / "spoken-en-c1"
UNIT = "C1 Spoken English. Work, Media & Travel"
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
        id="introduce-self-presentation",
        title="Introduce yourself: professional self-presentation",
        duration=65,
        canDo="I can deliver a professional self-introduction.",
        objectives=["craft a concise professional narrative", "use cleft sentences and inversion", "make a memorable impression"],
        vocab=["introduction", "background", "achievement", "strength", "goal", "audience", "impression", "concise", "confident", "narrative"],
        grammar=[("inversion-after-negative-and-limiting-adverbials", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inversion-after-negative-and-limiting-adverbials.html"), ("advanced-discourse-connectors-and-subordinators", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/advanced-discourse-connectors-and-subordinators.html")],
        chunks=["What sets me apart is ...", "It was ... that ...", "I've spent ...", "My focus is ...", "Not only ... but ...", "To sum up, ..."],
        chunk_questions=["Could you introduce yourself?", "What is your background?", "What are you known for?", "What is your current focus?", "What do you want to achieve?"],
        chunk_test=("Which sentence uses a cleft structure?", ["I work in finance.", "What sets me apart is my analytical background.", "I have a background."]),
        pron_lines=["What SETS me apart is...", "It was THERE that...", "Not ON-ly... but also...", "To SUM up..."],
        pron_test=("Which word is strongest in 'What sets me apart is my experience'?", ["sets", "apart", "experience"]),
        grammar_focus=[("en-c1-inversion-after-negative-and-limiting-adverbials", "Not only have I led global teams, but I have also rebuilt failing products.\nRarely have I seen such a clear strategy.\nLittle did I know how much I would learn."), ("en-c1-advanced-discourse-connectors-and-subordinators", "What sets me apart is my ability to simplify complexity.\nIt was this experience that shaped my approach.\nTo sum up, I combine strategy with delivery.")],
        grammar_test=("Choose the correct sentence.", ["Not only I have led teams, but I have also rebuilt products.", "Not only have I led teams, but I have also rebuilt products.", "Not only have I led teams, but I also have rebuilt products."]),
        dialogue="A: Could you introduce yourself?\nB: What sets me apart is my background in both finance and design. I've spent ten years simplifying complex products.\nA: What is your focus now?\nB: Not only am I leading a global team, but I'm also building a new research practice.\nA: Thank you. That was concise.",
        comp_tests=[("What is B's background?", ["Finance and design", "Law and medicine", "Teaching"]), ("What is B building?", ["A research practice", "A factory", "A school"])],
        task_bullets=["Deliver a two-minute self-introduction.", "Use two cleft or inverted sentences.", "Name one achievement.", "End with a clear focus."],
        errors=["Not only I have led teams...", "What sets me apart are...", "I've spent ten years to simplify...", "To sum up, I..."],
        retrieval=["How do you introduce yourself professionally?", "What makes an introduction memorable?", "How long should it be?", "What achievement matters most?", "How do you adapt to an audience?"],
        warmup="How would you introduce yourself in two minutes?",
        task_input="What sets me apart is ... . Not only ... but ... .",
        closing="Close: say one sentence that sums up your professional value."
    ),
    L(
        id="burnout-experience",
        title="Burnout experience",
        duration=65,
        canDo="I can discuss burnout and recovery.",
        objectives=["describe chronic stress and exhaustion", "use perfect aspect and hedging", "discuss boundaries and recovery"],
        vocab=["burnout", "workload", "stress", "boundary", "recovery", "exhaustion", "support", "balance", "performance", "wellbeing"],
        grammar=[("present-perfect-simple-vs-continuous", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b1/topics/present-perfect-simple-vs-continuous.html"), ("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html")],
        chunks=["I've been feeling ...", "It got to the point where ...", "I should have ...", "What helped was ...", "I've learned to ...", "It's important to ..."],
        chunk_questions=["What led to burnout?", "How did you feel?", "What should you have done?", "What helped?", "What have you changed?"],
        chunk_test=("Which sentence describes a prolonged state?", ["I was tired yesterday.", "I'd been feeling exhausted for months.", "I am tired now."]),
        pron_lines=["I'd been FEEL-ing exhausted.", "It got to the POINT where...", "What HELPED was...", "I've LEARNED to..."],
        pron_test=("Which word is strongest in 'It got to the point where I couldn't work'?", ["point", "couldn't", "work"]),
        grammar_focus=[("en-b1-present-perfect-simple-vs-continuous", "I'd been working long hours for months.\nI've learned to set boundaries.\nI've been recovering slowly."), ("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It would be fair to say that I ignored the signs.\nIt is arguably essential to ask for support.\nWere I to face it again, I would seek help earlier.")],
        grammar_test=("Choose the correct sentence.", ["Were I to face it again, I would seek help earlier.", "If I were face it again, I would seek help earlier.", "Were I face it again, I will seek help earlier."]),
        dialogue="A: Have you experienced burnout?\nB: Yes. I'd been working long hours for months.\nA: What was the turning point?\nB: It got to the point where I couldn't concentrate. What helped was taking a proper break.\nA: What have you changed?\nB: I've learned to set boundaries.",
        comp_tests=[("How long had B been working long hours?", ["Months", "Days", "Years"]), ("What helped?", ["A proper break", "More coffee", "A promotion"])],
        task_bullets=["Describe a burnout experience.", "Use two perfect-aspect sentences.", "Explain two warning signs.", "Give one recovery strategy."],
        errors=["I'd been work long hours.", "What helped were...", "I've learn to...", "Were I to faced it..."],
        retrieval=["What causes burnout?", "How do you set boundaries?", "What are the warning signs?", "What support helps?", "How can employers prevent burnout?"],
        warmup="What does burnout look like?",
        task_input="I'd been ... . What helped was ... .",
        closing="Close: say one boundary you protect."
    ),
    L(
        id="workation",
        title="Workation",
        duration=65,
        canDo="I can debate the pros and cons of workations.",
        objectives=["discuss remote work and travel", "use future forms and inverted conditionals", "debate policy and wellbeing"],
        vocab=["workation", "remote", "flexibility", "boundary", "productivity", "travel", "policy", "wellbeing", "connectivity", "balance"],
        grammar=[("future-forms-expressing-future-time", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/future-forms-expressing-future-time.html"), ("inverted-conditionals-with-should-were-had", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/inverted-conditionals-with-should-were-had.html")],
        chunks=["I'd consider ...", "If I ..., I'd ...", "The main benefit is ...", "The downside is ...", "Should companies ...?", "I'd rather ..."],
        chunk_questions=["Would you take a workation?", "What are the benefits?", "What are the risks?", "Should companies allow it?", "How do you keep boundaries?"],
        chunk_test=("Which sentence uses an inverted conditional?", ["If I took a workation, I'd choose a quiet place.", "Were I to take a workation, I'd choose a quiet place.", "I would take a workation."]),
        pron_lines=["I'd conSID-er a workation.", "Were I to GO, I'd...", "The MAIN benefit is...", "The DOWN-side is..."],
        pron_test=("Which word is strongest in 'The main benefit is flexibility'?", ["main", "benefit", "flexibility"]),
        grammar_focus=[("en-b2-future-forms-expressing-future-time", "I'm going to try a workation next month.\nI'll work from Lisbon for two weeks.\nBy then, I'll have finished the project."), ("en-c1-inverted-conditionals-with-should-were-had", "Were I to take a workation, I'd choose a quiet town.\nShould the company allow it, productivity might rise.\nHad I known the Wi-Fi was poor, I'd have stayed home.")],
        grammar_test=("Choose the correct sentence.", ["Were I to take a workation, I would choose a quiet town.", "If I were take a workation, I would choose a quiet town.", "Were I take a workation, I will choose a quiet town."]),
        dialogue="A: Would you take a workation?\nB: I'd consider it. The main benefit is flexibility.\nA: What's the downside?\nB: Boundaries. Were I to work from a beach, I'd probably work too much.\nA: Should companies allow workations?\nB: Yes, if they set clear policies.",
        comp_tests=[("What is the main benefit?", ["Flexibility", "Higher pay", "Free travel"]), ("What is the downside?", ["Boundaries", "Wi-Fi", "Cost"])],
        task_bullets=["Debate workations.", "Give two benefits and two risks.", "Use one inverted conditional.", "Suggest one company policy."],
        errors=["Were I to took...", "The main benefit are...", "Should companies allows...", "I'd rather to stay..."],
        retrieval=["Would you work from another country?", "What are the risks?", "Should employers allow it?", "How do you separate work and travel?", "Is productivity affected?"],
        warmup="Would you like to take a workation?",
        task_input="Were I to ... , I'd ... .",
        closing="Close: say one rule for a successful workation."
    ),
    L(
        id="new-ways-of-networking",
        title="New ways of networking",
        duration=65,
        canDo="I can discuss how networking has changed.",
        objectives=["compare traditional and digital networking", "use advanced discourse markers", "build reciprocal relationships"],
        vocab=["networking", "digital", "community", "mentor", "referral", "relationship", "platform", "trust", "opportunity", "reciprocal"],
        grammar=[("advanced-discourse-connectors-and-subordinators", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/advanced-discourse-connectors-and-subordinators.html")],
        chunks=["Networking has shifted ...", "What matters is ...", "I've built ...", "It's less about ...", "You should ...", "In my experience, ..."],
        chunk_questions=["How has networking changed?", "Where do you network?", "What builds trust?", "Is digital networking effective?", "What makes a relationship reciprocal?"],
        chunk_test=("Which phrase contrasts old and new?", ["Networking is useful.", "It's less about cards and more about relationships.", "I have a network."]),
        pron_lines=["Networking has SHIFT-ed...", "What MAT-ters is...", "It's LESS about...", "In my exPE-ri-ence..."],
        pron_test=("Which word is strongest in 'What matters is trust'?", ["matters", "trust", "what"]),
        grammar_focus=[("en-c1-advanced-discourse-connectors-and-subordinators", "Whereas traditional networking relied on events, digital networking is continuous.\nWhat matters is trust, not the number of contacts.\nProvided you offer value, relationships deepen.")],
        grammar_test=("Choose the correct sentence.", ["Whereas traditional networking relied on events, digital networking is continuous.", "Whereas traditional networking relies on events, digital networking continuous.", "Whereas traditional networking relied on events, but digital networking is continuous."]),
        dialogue="A: How has networking changed?\nB: It's less about exchanging cards and more about building relationships online.\nA: What matters most?\nB: Trust. Whereas a CV shows skills, a referral shows confidence.\nA: How do you build that?\nB: By offering help before asking for it.",
        comp_tests=[("What matters most?", ["Trust", "Number of contacts", "Job titles"]), ("How do you build relationships?", ["Offer help first", "Ask for favours", "Send many messages"])],
        task_bullets=["Compare old and new networking.", "Use three discourse markers.", "Explain how trust is built.", "Give one practical tip."],
        errors=["Whereas traditional networking relied on events, digital networking is continuous.", "It's less about cards and more about relationships.", "What matter is trust.", "In my experience, ..."],
        retrieval=["How do you network?", "Is LinkedIn effective?", "What makes a good mentor?", "How do you build trust online?", "What is reciprocal networking?"],
        warmup="How has networking changed in the last ten years?",
        task_input="Networking has shifted ... . What matters is ... .",
        closing="Close: say one way to build trust."
    ),
    L(
        id="intercultural-communication",
        title="Intercultural communication",
        duration=65,
        canDo="I can manage communication across cultures with sensitivity.",
        objectives=["adapt register and directness", "check meaning and intent", "avoid cultural miscommunication"],
        vocab=["intercultural", "adaptability", "global fluency", "diplomacy", "rapport", "directness", "context", "sensitivity", "misunderstanding", "repair"],
        grammar=[("permission-obligation-and-prohibition", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/permission-obligation-and-prohibition.html")],
        chunks=["In some cultures, ...", "It might be considered ...", "I'd avoid ...", "What's appropriate here?", "Could you clarify ...?", "I appreciate ..."],
        chunk_questions=["How direct should we be?", "Is this appropriate here?", "What might cause offence?", "How do you check understanding?", "How do you repair a misunderstanding?"],
        chunk_test=("Which phrase checks cultural appropriateness?", ["In my country...", "What's appropriate here?", "I don't know."]),
        pron_lines=["In SOME cultures...", "It might be conSID-ered...", "What's apPRO-pri-ate here?", "Could you CLA-ri-fy?"],
        pron_test=("Which word is strongest in 'What's appropriate here?'", ["appropriate", "here", "what's"]),
        grammar_focus=[("en-b2-permission-obligation-and-prohibition", "You should avoid personal questions at first.\nYou mustn't assume directness is rude.\nYou're allowed to ask for clarification.")],
        grammar_test=("Choose the correct sentence.", ["You should avoid to ask personal questions.", "You should avoid asking personal questions.", "You should avoiding personal questions."]),
        dialogue="A: In some cultures, direct feedback can feel rude.\nB: What's appropriate here?\nA: I'd soften it with a question. Could you clarify how the team prefers feedback?\nB: Good point. I'll ask before the meeting.\nA: I appreciate your sensitivity.",
        comp_tests=[("What can direct feedback feel like?", ["Rude", "Helpful", "Neutral"]), ("What does A suggest?", ["Asking about preferences", "Avoiding feedback", "Being more direct"])],
        task_bullets=["Discuss two cultural differences.", "Use three sensitivity phrases.", "Practise one clarification.", "Repair one misunderstanding."],
        errors=["You should avoid to ask...", "It might be consider rude.", "What appropriate here?", "I appreciate for your..."],
        retrieval=["Have you worked across cultures?", "What misunderstandings have you seen?", "How do you adapt your style?", "Is directness always good?", "How do you repair a mistake?"],
        warmup="What cultural difference surprises you most?",
        task_input="In some cultures, ... . What's appropriate here?",
        closing="Close: say one phrase that shows cultural sensitivity."
    ),
    L(
        id="psychology-mental-health",
        title="Psychology and mental health",
        duration=65,
        canDo="I can discuss mental health and access to support.",
        objectives=["discuss stigma and access", "use formal hedging and passives", "respond with sensitivity"],
        vocab=["psychology", "mental health", "stigma", "therapy", "resilience", "diagnosis", "support", "wellbeing", "stress", "access"],
        grammar=[("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html"), ("distancing-passives-and-reporting-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/distancing-passives-and-reporting-structures.html")],
        chunks=["It's often assumed ...", "There's growing evidence ...", "People should ...", "It can be ...", "I'd argue ...", "Access to ..."],
        chunk_questions=["Why is mental health stigmatised?", "What support is available?", "Should therapy be free?", "How do we talk about it?", "What can employers do?"],
        chunk_test=("Which phrase hedges a claim?", ["Therapy works.", "There's growing evidence that therapy helps.", "Everyone needs therapy."]),
        pron_lines=["It's OF-ten assumed...", "There's GROW-ing evidence...", "I'd AR-gue...", "AC-cess to support..."],
        pron_test=("Which word is strongest in 'There's growing evidence that support helps'?", ["growing", "evidence", "support"]),
        grammar_focus=[("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It is widely assumed that stigma is declining.\nThere would appear to be a lack of access.\nWere support to be free, more people might seek help."), ("en-c1-distancing-passives-and-reporting-structures", "It is reported that waiting lists are long.\nMental health is often discussed in terms of resilience.\nSupport is said to be underfunded.")],
        grammar_test=("Choose the correct sentence.", ["It is reported that waiting lists are long.", "It reported that waiting lists are long.", "It is report that waiting lists are long."]),
        dialogue="A: Why is mental health still stigmatised?\nB: It's often assumed that people should cope alone.\nA: What would help?\nB: There's growing evidence that early support works. Were therapy more accessible, fewer people would reach crisis.\nA: So access is the key issue?\nB: I'd argue so.",
        comp_tests=[("What is the key issue?", ["Access to support", "Medication", "Diagnosis"]), ("What would help?", ["Early support", "Ignoring stress", "Longer hours"])],
        task_bullets=["Discuss mental health and stigma.", "Use two hedging structures.", "Explain one access barrier.", "Suggest one support measure."],
        errors=["There's growing evidence that...", "Were therapy free, more people seek help.", "It is report that...", "I'd argue that..."],
        retrieval=["Is mental health stigmatised?", "What support exists?", "Should employers provide therapy?", "How do you talk about stress?", "What is resilience?"],
        warmup="How openly do people discuss mental health where you live?",
        task_input="It's often assumed ... . There's growing evidence ... .",
        closing="Close: say one way to reduce stigma."
    ),
    L(
        id="fast-living-vs-slow-living",
        title="Fast living vs slow living",
        duration=65,
        canDo="I can debate fast living versus slow living.",
        objectives=["compare pace and values", "use concession and proportion clauses", "give a balanced conclusion"],
        vocab=["fast living", "slow living", "pace", "consumption", "wellbeing", "productivity", "choice", "burnout", "balance", "values"],
        grammar=[("adverbial-modifier-placement", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-modifier-placement.html"), ("adverbial-clauses-of-concession-and-proportion", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/adverbial-clauses-of-concession-and-proportion.html")],
        chunks=["Whereas ...", "The faster ..., the more ...", "Although ...", "I'd rather ...", "It comes down to ...", "On balance, ..."],
        chunk_questions=["Do you prefer fast or slow living?", "What are the benefits of each?", "What are the costs?", "How does pace affect wellbeing?", "What would you choose?"],
        chunk_test=("Which sentence uses concession?", ["Fast living is exciting.", "Although fast living is exciting, it can exhaust you.", "I like fast living."]),
        pron_lines=["The FAST-er we live, the more we consume.", "AL-though...", "It comes DOWN to values.", "On BAL-ance..."],
        pron_test=("Which word is strongest in 'The faster we live, the more we consume'?", ["faster", "consume", "more"]),
        grammar_focus=[("en-c1-adverbial-modifier-placement", "We increasingly prioritise speed.\nPeople are working more intensively than ever.\nSlow living deliberately resists this pressure."), ("en-c1-adverbial-clauses-of-concession-and-proportion", "Although fast living brings opportunities, it can cause burnout.\nThe faster the pace, the harder it is to switch off.\nWhereas slow living protects wellbeing, it may limit ambition.")],
        grammar_test=("Choose the correct sentence.", ["The faster we live, the more we consume.", "The faster we live, the more we consuming.", "The faster we live, more we consume."]),
        dialogue="A: Do you prefer fast or slow living?\nB: On balance, slow living. Although fast living is exciting, it can exhaust you.\nA: But doesn't slow living limit opportunity?\nB: It can. It comes down to values. The faster you live, the less time you have for what matters.\nA: So it's a trade-off?\nB: Exactly.",
        comp_tests=[("What does B prefer?", ["Slow living", "Fast living", "Neither"]), ("What is the trade-off?", ["Opportunity versus wellbeing", "Money versus fame", "Travel versus work"])],
        task_bullets=["Debate fast and slow living.", "Use two concession clauses.", "Give one proportional comparison.", "State your preference."],
        errors=["The faster we live, more we consume.", "Although fast living is exciting, but...", "It comes down on values.", "On balance, I..."],
        retrieval=["Are you a fast or slow person?", "What pace suits you?", "Is slow living realistic?", "How does speed affect quality?", "What values guide your choices?"],
        warmup="Would you rather live fast or slow?",
        task_input="Although ... , ... . The faster ... , the more ... .",
        closing="Close: say one value that guides your pace."
    ),
    L(
        id="content-today",
        title="Content today",
        duration=65,
        canDo="I can analyse how media content is produced and consumed.",
        objectives=["discuss algorithms and attention", "use passives and discourse markers", "evaluate media trust"],
        vocab=["content", "media", "attention", "algorithm", "quality", "engagement", "platform", "monetise", "trust", "consume"],
        grammar=[("distancing-passives-and-reporting-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/distancing-passives-and-reporting-structures.html"), ("advanced-discourse-connectors-and-subordinators", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/advanced-discourse-connectors-and-subordinators.html")],
        chunks=["Content is designed to ...", "It's been ...", "The algorithm ...", "What concerns me is ...", "We should ...", "It's worth ..."],
        chunk_questions=["How is content produced?", "What drives engagement?", "How do algorithms shape what we see?", "Should platforms be regulated?", "How do you judge trust?"],
        chunk_test=("Which sentence is passive?", ["Algorithms promote content.", "Content is promoted by algorithms.", "Algorithms are powerful."]),
        pron_lines=["Content is deSIGNED to...", "The AL-go-rithm...", "What conCERNS me is...", "It's WORTH..."],
        pron_test=("Which word is strongest in 'What concerns me is trust'?", ["concerns", "trust", "me"]),
        grammar_focus=[("en-c1-distancing-passives-and-reporting-structures", "Content is designed to capture attention.\nIt is often claimed that algorithms amplify outrage.\nPlatforms are said to prioritise engagement over accuracy."), ("en-c1-advanced-discourse-connectors-and-subordinators", "Whereas traditional media employed editors, platforms rely on algorithms.\nWhat concerns me is the erosion of trust.\nProvided users are informed, regulation can help.")],
        grammar_test=("Choose the correct sentence.", ["Content is design to capture attention.", "Content is designed to capture attention.", "Content designed is to capture attention."]),
        dialogue="A: How is content produced today?\nB: It's designed to capture attention. Algorithms amplify whatever keeps people watching.\nA: What concerns you?\nB: It is often claimed that outrage drives engagement, which erodes trust.\nA: Should platforms be regulated?\nB: Provided users are informed, yes.",
        comp_tests=[("What is content designed to do?", ["Capture attention", "Inform only", "Entertain only"]), ("What erodes trust?", ["Outrage-driven engagement", "Editors", "Long articles"])],
        task_bullets=["Analyse one media trend.", "Use two passive structures.", "Explain one concern.", "Suggest one solution."],
        errors=["Content is design to...", "It is often claim that...", "What concern me is...", "Provided users informed..."],
        retrieval=["How do you consume content?", "Do algorithms shape your views?", "Is media trust declining?", "Should platforms be regulated?", "What is quality content?"],
        warmup="How much content do you consume daily?",
        task_input="Content is designed to ... . What concerns me is ... .",
        closing="Close: say one way to consume media more critically."
    ),
    L(
        id="quality-content",
        title="Quality content",
        duration=65,
        canDo="I can evaluate the quality of content.",
        objectives=["define quality criteria", "use formal hedging and evaluation", "compare two pieces of content"],
        vocab=["quality", "criteria", "audience", "depth", "accuracy", "bias", "originality", "value", "source", "evaluate"],
        grammar=[("formulaic-subjunctive-and-formal-hedging-structures", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/formulaic-subjunctive-and-formal-hedging-structures.html"), ("advanced-hedging-and-academic-stance-devices", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/c1/topics/advanced-hedging-and-academic-stance-devices.html")],
        chunks=["It's arguably ...", "The extent to which ...", "I'd evaluate it by ...", "There's a tendency to ...", "It may be ...", "All things considered, ..."],
        chunk_questions=["What makes content high quality?", "Is it accurate?", "Is it biased?", "Who is the audience?", "How do you evaluate it?"],
        chunk_test=("Which phrase hedges an evaluation?", ["It's bad.", "It's arguably weaker than it appears.", "I hate it."]),
        pron_lines=["It's AR-gu-a-bly...", "The exTENT to which...", "I'd eVAL-u-ate it by...", "All things conSID-ered..."],
        pron_test=("Which word is strongest in 'It's arguably the best analysis'?", ["arguably", "best", "analysis"]),
        grammar_focus=[("en-c1-formulaic-subjunctive-and-formal-hedging-structures", "It is arguably the case that depth matters more than speed.\nWere we to apply stricter criteria, much content would fail.\nThere would appear to be a bias towards engagement."), ("en-c1-advanced-hedging-and-academic-stance-devices", "The extent to which it is accurate remains unclear.\nIt may be that the sample is too small.\nThere is a tendency to confuse popularity with quality.")],
        grammar_test=("Choose the correct sentence.", ["It is arguably the case that depth matters.", "It is arguably the case that depth matter.", "It arguably is case that depth matters."]),
        dialogue="A: How do you evaluate content quality?\nB: I'd evaluate it by accuracy, depth and originality.\nA: Is popular content always high quality?\nB: Not necessarily. There's a tendency to confuse popularity with quality.\nA: So what matters?\nB: All things considered, trust and evidence.",
        comp_tests=[("What criteria does B use?", ["Accuracy, depth and originality", "Likes and shares", "Length"]), ("What is often confused with quality?", ["Popularity", "Price", "Speed"])],
        task_bullets=["Evaluate two pieces of content.", "Use three hedging phrases.", "Apply three criteria.", "Give a balanced verdict."],
        errors=["It's arguably that...", "The extent which...", "There's a tendency to confusing...", "All things considered, ..."],
        retrieval=["What makes content trustworthy?", "Can popular content be low quality?", "How do you spot bias?", "What criteria matter?", "Do you pay for quality content?"],
        warmup="What makes content worth your attention?",
        task_input="It's arguably ... . The extent to which ... .",
        closing="Close: say one criterion for quality."
    ),
    L(
        id="traveling-trends",
        title="Traveling trends",
        duration=65,
        canDo="I can discuss current and future travel trends.",
        objectives=["describe tourism trends", "use present perfect and future forms", "discuss sustainability and overtourism"],
        vocab=["tourism", "trend", "experience", "sustainable", "remote", "digital nomad", "overtourism", "authentic", "segment", "forecast"],
        grammar=[("present-tenses-review", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/present-tenses-review.html"), ("future-forms-expressing-future-time", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/future-forms-expressing-future-time.html")],
        chunks=["There's been a shift ...", "More people are ...", "It's likely that ...", "Overtourism has ...", "I'd recommend ...", "Looking ahead, ..."],
        chunk_questions=["How is travel changing?", "What trends do you see?", "Has overtourism got worse?", "What will change?", "What should travellers do?"],
        chunk_test=("Which sentence describes a recent change?", ["People travel.", "There's been a shift towards sustainable travel.", "Travel is popular."]),
        pron_lines=["There's been a SHIFT...", "MORE people are...", "O-ver-TOUR-ism has...", "LOOK-ing ahead..."],
        pron_test=("Which word is strongest in 'Overtourism has got worse'?", ["overtourism", "worse", "got"]),
        grammar_focus=[("en-b2-present-tenses-review", "Tourism has recovered since the pandemic.\nMore people are choosing sustainable travel.\nOvertourism has become a major issue."), ("en-b2-future-forms-expressing-future-time", "By 2030, remote work will change travel patterns.\nIt's likely that travellers will seek longer stays.\nLooking ahead, regulation will be needed.")],
        grammar_test=("Choose the correct sentence.", ["There's been a shift towards sustainable travel.", "There's been a shift for sustainable travel.", "There have been a shift towards sustainable travel."]),
        dialogue="A: How is travel changing?\nB: There's been a shift towards sustainable travel. More people are choosing longer, slower trips.\nA: What about overtourism?\nB: It's got worse in some cities. Looking ahead, regulation will be needed.\nA: What would you recommend?\nB: Visit off-season and stay local.",
        comp_tests=[("What shift has happened?", ["Towards sustainable travel", "Towards shorter trips", "Towards fewer trips"]), ("What will be needed?", ["Regulation", "More airports", "Cheaper flights"])],
        task_bullets=["Describe two travel trends.", "Use present perfect and future forms.", "Discuss one overtourism problem.", "Give one recommendation."],
        errors=["There's been a shift for...", "Overtourism have got worse.", "Looking ahead, regulation will needed.", "More people is choosing..."],
        retrieval=["How do you travel?", "Have you noticed overtourism?", "Is sustainable travel realistic?", "What will travel look like in 2030?", "Do you prefer short or long trips?"],
        warmup="What travel trend have you noticed?",
        task_input="There's been a shift ... . Looking ahead, ... .",
        closing="Close: say one sustainable travel habit."
    ),
    L(
        id="future-of-traveling",
        title="Future of traveling",
        duration=65,
        canDo="I can predict the future of travel.",
        objectives=["make predictions about travel", "use future forms and speculation", "discuss access and regulation"],
        vocab=["travel", "AI", "sustainability", "space", "virtual", "hyperloop", "regulation", "experience", "access", "forecast"],
        grammar=[("future-forms-expressing-future-time", "https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/b2/topics/future-forms-expressing-future-time.html")],
        chunks=["By 2050, ...", "It could ...", "We may see ...", "I doubt ...", "If ..., ...", "The key question is ..."],
        chunk_questions=["How will we travel in 2050?", "Will space tourism grow?", "Will AI plan our trips?", "What about sustainability?", "Who will have access?"],
        chunk_test=("Which phrase expresses doubt?", ["It will happen.", "I doubt it will replace normal travel.", "It might happen."]),
        pron_lines=["By 2050, travel will CHANGE.", "It COULD become...", "I DOUBT...", "The KEY question is..."],
        pron_test=("Which word is strongest in 'I doubt it will replace normal travel'?", ["doubt", "replace", "normal"]),
        grammar_focus=[("en-b2-future-forms-expressing-future-time", "By 2050, AI will plan most trips.\nSpace tourism could become more common.\nWe may see virtual travel as a mainstream option.\nBy then, regulation will have changed.")],
        grammar_test=("Choose the correct sentence.", ["By 2050, AI will plan most trips.", "By 2050, AI will plans most trips.", "By 2050, AI planning most trips."]),
        dialogue="A: How will we travel in 2050?\nB: AI will plan most trips, and virtual travel may become mainstream.\nA: Will space tourism grow?\nB: It could, but I doubt it will replace normal travel.\nA: What's the key question?\nB: Access. Will these options be available to everyone?",
        comp_tests=[("What will AI do?", ["Plan most trips", "Replace all travel", "Drive cars only"]), ("What is the key question?", ["Access", "Price", "Speed"])],
        task_bullets=["Predict three travel changes.", "Use three future forms.", "Express one doubt.", "Discuss access."],
        errors=["By 2050, AI will plans...", "It could becomes...", "I doubt it will replaces...", "The key question are..."],
        retrieval=["How will travel change?", "Would you go to space?", "Is virtual travel real travel?", "Who benefits from new travel tech?", "What should be regulated?"],
        warmup="What will travel look like in 2050?",
        task_input="By 2050, ... . It could ... .",
        closing="Close: say one travel experience you hope will exist."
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
