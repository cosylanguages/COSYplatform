# Exercise catalogue: what a learner does, and what we can build

Status: proposal, 2026-12-19. Owner: content + classroom renderer.

This note starts from eleven exercise templates we saw in a reference lesson builder
(Edvibe, screenshots of 2026-12-19) and answers three questions:

1. which of them does the classroom already run;
2. which are missing, and what would each cost;
3. which *other* exercise types earn their place in a COSY lesson, judged by whether they
   make a learner retrieve something rather than recognise it.

It is a menu, not a mandate. A lesson should use three to five types, not eleven.

---

## 1. The principle we are optimising for

A learner keeps a word when they have to pull it out of memory, not when they see it again.
The classroom already has the machinery for spaced return (`docs/RETRIEVAL_PLAN_general-it-b1.md`,
`catalog`-driven retrieval slots). Exercise types are the surface that machinery needs.

Four levels, cheapest to most expensive for the learner:

| Level | Learner does | Example | Retention |
|---|---|---|---|
| 1. Recognise | sees the answer, picks it | multiple choice, dropdown | weakest, useful for first contact |
| 2. Recall with a cue | picture, definition, L1-free prompt → word | picture match, gap with word bank | strong |
| 3. Recall without a cue | definition or audio → word, typed | typed gap, dictation | strongest for form |
| 4. Use | says or writes something of their own | role-play, essay, record | strongest for fluency |

A lesson that stays at level 1 feels productive and teaches little. A lesson that jumps to
level 4 too early produces silence. The sequence that works for A1 is 1 → 2 → 3 inside one
lesson, then 3 → 4 in the next lesson's retrieval slot.

The claim behind this ladder is old and well tested. Testing yourself beats re-reading the same
material (Roediger & Karpicke, 2006; Karpicke & Roediger, 2008), and the advantage grows as the
retrieval gets harder without becoming impossible (Bjork & Bjork, 2011). For vocabulary
specifically, a word needs repeated retrieval in varied contexts, and productive retrieval
(word from meaning) does more work than receptive recognition (Nation, 2013; Laufer & Hulstijn,
2001). That is the whole argument for this catalogue: the classroom should spend its minutes
on levels 2 to 4, and use level 1 only to open a set.

Three constraints shape everything below:

- **Monolingual.** `docs/lesson-format-spec.md` forbids L1 in the lesson. So "match words"
  means *word ↔ definition* or *word ↔ picture*, never English ↔ Russian. Translation
  exercises are out by policy, not by taste.
- **Touch first.** HTML5 drag-and-drop fails on phones. `shared/js/lesson-match.js` already
  uses tap-a-chip-then-tap-a-target, with drag as a desktop extra. Every new type follows
  that rule.
- **Four renderers, not one.** The same block is drawn by `classroom.html` (two code paths: XML and
  JSON), `student.html` and `teacher.html`. A new type lands in all four, or the paths are
  normalised first. Normalising is the cheaper long-term move and is proposed as phase 0.

---

## 2. The eleven reference templates

Status as of 2026-12-19, read from the renderer, not from the spec.

| # | Reference template | What it trains | COSY status | Tag |
|---|---|---|---|---|
| 1 | Drag the word to the gap | form in context, with support | **missing** (specced only) | `cosy-dnd-text` |
| 2 | Enter the word in the gap | form recall, typed | **exists** | `cosy-input` |
| 3 | Select the word for the gap | recognition in context | **exists** | `cosy-select` |
| 4 | Drag the word to the image | meaning recall, picture cue | **exists** | `cosy-match` |
| 5 | Enter the word to the image | spelling + meaning | **exists** (typed slot) | `cosy-match` |
| 6 | Select the word for the image | recognition, picture cue | **missing** (variant) | `cosy-match mode="select"` |
| 7 | Sentence from words | word order, chunking | **exists** | `cosy-order` |
| 8 | Sort words into columns | category, gender, function | **exists** | `cosy-sort` |
| 9 | Put text in order | discourse, dialogue logic | **missing** | `cosy-order-lines` |
| 10 | Unscramble | spelling, script | **missing** | `cosy-unscramble` |
| 11 | Match words (two columns) | pairing, opposites, collocation | **exists** | `cosy-pairs` |

Seven of eleven already run. The four gaps are the cheap half of the work, because three of them
are small widgets over the pattern `lesson-match.js` already establishes: a bank, a set of
targets, a check button, a score line, five language labels.

Two things the reference does that we should not copy:

- its "match words" is a translation column (English ↔ Russian). Ours is word ↔ definition.
- its gap-fill accepts one answer string. `cosy-input` currently stores only the first
  `<cosy-input-item>` (`answersMap[fKey] = ansList[0]`), so "I'm / I am" cannot both pass.
  Fix that before authoring many gap-fills: accept a list.

**A gap inside a sentence is `cosy-gap`, not `cosy-input`.** The reference's "enter the word in the
gap" is a sentence with one blank; `cosy-input` is a box *under* a sentence. A dialogue line carries
its own blanks (`J’ai <cosy-gap/> frères et <cosy-gap/> sœurs.`), so the learner types into the line
rather than retyping it below. The tag is inline: it is a child of `cosy-blockquote` or `<p>`, one
element per blank, optional `answer="a|b"` when the blank is checkable, and it saves per box the way
every other input does (`lesson-gap-render.test.js`, `tests/lesson-render-xml.test.js`). A blank the
learner fills with their own name has no `answer`, so it is saved and not marked.

---

## 3. The four missing reference types

Each entry gives the tag, the authoring shape, and the acceptance test. All of them reuse the
`lesson-match.js` chrome: bank, hint, check, clear, score, `showAnswers` for the teacher view.

### 3.1 `cosy-dnd-text` — word bank into gaps

Already specified in `docs/lesson-format-spec.md`; nothing implements it.

```xml
<cosy-dnd-text>
  <cosy-dnd-text-drags>
    <cosy-dnd-text-drag id="1">coffee</cosy-dnd-text-drag>
    <cosy-dnd-text-drag id="2">tea</cosy-dnd-text-drag>
    <cosy-dnd-text-drag id="3">card</cosy-dnd-text-drag>
  </cosy-dnd-text-drags>
  <cosy-dnd-text-content>
    <p>— A <cosy-dnd-text-drop drag-ids="1"></cosy-dnd-text-drop>, please.</p>
    <p>— Cash or <cosy-dnd-text-drop drag-ids="3"></cosy-dnd-text-drop>?</p>
  </cosy-dnd-text-content>
</cosy-dnd-text>
```

Accepts: every gap filled with an allowed id, checked per gap. Distractors are drags that no
gap accepts. Fails if a gap has no drag id.

### 3.2 `cosy-match mode="select"` — dropdown under each picture

```xml
<cosy-match mode="select">
  <cosy-match-item src="images/words/coffee.png" answer="coffee"/>
  <cosy-match-item src="images/words/tea.png" answer="tea"/>
</cosy-match>
```

The bank becomes a `<select>` per tile instead of chips plus a text field. Cheap: same data,
different control. This is the A1-safe version of the picture task, for the first time a
learner meets the words.

### 3.3 `cosy-order` — build a sentence from chips (built 2026-12-21)

Shipped in `shared/js/lesson-order.js` and first used on lesson 1's grammar slide, under the
word-order table, in all five languages.

```xml
<cosy-order id="en-w1l1-order">
  <cosy-order-item answer="Is it coffee?" words="Is | it | coffee?"/>
  <cosy-order-item answer="It is not tea, but it is coffee."
                   words="It | is | not | tea, | but | it | is | coffee."/>
</cosy-order>
```

Three decisions differ from the first draft of this spec, each for a reason the deck found:

- **One widget, several sentences.** The spec had one block per sentence. A slide then carries
  three blocks with three banks and three check buttons; one block holding three items gives one
  score line and one clear button, and reads as one task.
- **`words` is authored, not split from the answer.** A French chip is «café ?» with its space,
  a Russian one can be a whole noun. Splitting `answer` on spaces put a lone «?» in the bank.
- **No distractors.** The chip set is exactly the sentence. A distractor is easy to add later as
  an extra word in `words`, but the first use is A1 word order, not vocabulary recall.

Grading: the sentence is marked when the last chip lands, compared case-, accent- and
punctuation-insensitively (the same `CosyLessonMatch.normalize` the match and table widgets use,
so Greek final sigma and Russian ё fold). Tapping a placed chip returns it to the bank and clears
the verdict. `showAnswers` prints the sentence under the task, for the teacher view only.

The bank is shuffled deterministically from the widget `id`, so a re-render does not reshuffle
under the learner's fingers — and the shuffle never reproduces the answer's order, because a task
that is already done is not a task.

### 3.4 `cosy-order-lines` — put a dialogue back in order

```xml
<cosy-order-lines>
  <cosy-line speaker="A">Hello!</cosy-line>
  <cosy-line speaker="B">Coffee or tea?</cosy-line>
  <cosy-line speaker="A">A coffee, please.</cosy-line>
</cosy-order-lines>
```

Learner reorders; check compares to the authored order. Renders as the same bubbles
`cosy-blockquote` already produces, so a dialogue slide can be shown, practised, then taken
apart on the next slide. Highest value per line of code of the five, because every A1 lesson
has a dialogue.

### 3.5 `cosy-unscramble` — letters in the wrong order

```xml
<cosy-unscramble word="coffee" hint="a hot drink"/>
```

One word per block, optional definition as the cue. Essential for Greek and Russian, where
spelling is the hard part, and for A1 English spelling of *please*, *welcome*, *thanks*.

---

## 4. Additional types worth building

Ranked by retention per unit of effort. "Effort" assumes the `lesson-match.js` pattern:
S = a day, M = two to three days, L = a week or more, including tests and five-language labels.

| Type | Tag | Trains | Effort | Why it earns its place |
|---|---|---|---|---|
| Dictation | `cosy-dictation` | listening → spelling | M | The single best A1 exercise for form. Audio plays, learner types the word or sentence. Needs the existing speech synthesis, no new media. |
| Minimal pairs | `cosy-minimal-pairs` | sound discrimination | M | Two words, one audio, learner picks. The only honest way to teach /θ/ vs /t/, Greek /θ/ vs /s/, Russian ы vs и. |
| Table with gaps | `cosy-table` ✅ built | paradigm | M | A gender or conjugation table with holes, filled from a chip bank (tap-then-place, drag on desktop, or typed when `bank="none"`). Lessons 1-7 of week 1 carry one in all five languages. |
| Substitution drill | `cosy-substitution` | frame + slot | S | "I'd like ___, please" with a rolling word bank. Teaches the frame, not the sentence. |
| Error correction | `cosy-correct` | noticing | S | One sentence, one planted error, learner fixes it. Cheap, and the only type that trains monitoring. |
| Gapped summary | `cosy-summary-gaps` | gist → detail | M | Read or listen, then fill a 4-line summary. Forces comprehension, not scanning. |
| Info gap (A/B) | `cosy-info-gap` | asking questions | L | Two panels, each missing what the other has. Needs group mode, which exists. The best speaking task we could add. |
| Role-play cards | `cosy-roleplay` | production | M | Café scene with two cards and a success checklist. Pairs with `cosy-record`. |
| Recorded speaking | `cosy-record` | production | M | Specced, not implemented. Recorder plus timer plus a self-check list. |
| Exit ticket | `cosy-exit-ticket` | self-assessment | S | Three "I can …" statements, learner ticks. Feeds the recap slide. |
| Word → definition match | `cosy-pairs` | meaning | — | Already possible; use it instead of translation everywhere. |
| Odd one out | `cosy-odd-one-out` | category | S | Four words, one does not belong, learner explains why. Cheap speaking prompt. |
| Collocation grid | `cosy-collocations` | chunking | M | Verb × noun grid, learner marks the real pairs. B1 and up. |
| Transformation drill | `cosy-transform` | grammar control | M | "It is tea." → "It is not tea, but it is coffee." Pairs with `cosy-word-order`. |

Deliberately **not** proposed: crossword and word-search generators (recognition only, no
retrieval, high authoring cost), flashcard flip decks (the wordlist plus spaced return already
covers it), and translation exercises (violates the monolingual principle).

---

## 5. How Week 1, Lesson 1 would use this

The five A1 decks already exist. Applying the menu to lesson 1, per slide:

| Slide | Today | With the catalogue |
|---|---|---|
| 2 First words | `cosy-match` chips + typed slots, wordlist, opposites | keep; the typed slot is level 3 already |
| 3 At the café | `cosy-match` for cash/card/coffee/tea | add `cosy-match mode="select"` as the first pass, chips as the second |
| 4 The dialogue | `cosy-blockquote` bubbles | add `cosy-order-lines` on the next slide |
| 5 Practice | `cosy-pairs` | add `cosy-dnd-text`: "A ___, please." / "Cash or ___?" |
| 6 What is it? | explanation + `cosy-input` | add `cosy-word-order` for "It is not tea, but it is coffee" |
| 7 Gender / articles | table | `cosy-table` with the article as the hole |
| 8 Pronunciation | explanation | add `cosy-minimal-pairs` and `cosy-unscramble` |
| 9 The menu | image + `cosy-select` | add `cosy-dictation` for the five drinks |
| 10 The end | recap | add `cosy-exit-ticket` |

That is four new types in one lesson, which is the right density: one new interaction per two
slides, not a new one on every slide.

---

## 6. Implementation plan

**Phase 0 — one renderer (prerequisite).** Parse XML into the same slide model the JSON path
uses, then render once, and let `student.html` and `teacher.html` reuse that renderer instead of
their own copies. Every new type currently costs four implementations; after this it costs one.
No visual change, so it can ship alone.

**Phase 1 — the five reference gaps.** `cosy-dnd-text`, `cosy-match mode="select"`,
`cosy-word-order`, `cosy-order-lines`, `cosy-unscramble`. Shared widget chrome, one PR each
or one PR with five commits. Each needs: the widget in `lesson-match.js` (or a sibling module), five-language labels, a
scoring path, a `showAnswers` teacher view, the four renderer branches, and a Node test that
builds the widget from a fixture and asserts the score for a right and a wrong attempt.

**Phase 2 — listening.** `cosy-dictation`, `cosy-minimal-pairs`. These need the speech
synthesis the decks already use, plus a replay limit so the learner cannot loop the audio.

**Phase 3 — production.** `cosy-record`, `cosy-info-gap`, `cosy-roleplay`. These depend on
group mode and on storing audio, so they are the last and the largest.

**Acceptance for every type:** works with tap only at 390 px, keyboard-reachable, score is
announced through `role="status"`, teacher view shows answers, five language labels, and the
type is added to `docs/lesson-format-spec.md` in the same PR.

---

## 7. Open decisions for the owner

1. Do we fix `cosy-input` to accept several correct answers before authoring more gap-fills?
2. Does phase 0 (one renderer) come first, or do we accept double work for five widgets?
3. Are we willing to add audio-dependent exercises before we have a replay policy?
4. Should the studio expose these types as blocks, or stay JSON/XML-only for now?
