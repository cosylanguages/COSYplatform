# Recycling audit

How much of the curriculum vocabulary is asked about after the lesson that introduces it.
A word counted here is one present somewhere in a deck's text; that is a floor, not proof of
learner production. A word **absent** from every later deck cannot have been recycled at all.

- decks scanned: **4042**
- curriculum vocabulary items: **20793** across 13 languages
- items seen in at least one deck: **14054**
- items seen in exactly one deck: **3983** (28.3%)

**28% of the vocabulary is met once and never asked about again.**

## By language

| language | decks | items seen | one deck only | rate |
|---|---|---|---|---|
| en | 1942 | 4585 | 675 | 15% |
| fr | 967 | 3467 | 839 | 24% |
| ru | 487 | 2368 | 1047 | 44% |
| it | 195 | 1123 | 359 | 32% |
| el | 195 | 918 | 270 | 29% |
| pt | 65 | 546 | 273 | 50% |
| es | 65 | 539 | 253 | 47% |
| de | 65 | 508 | 267 | 53% |

## Distribution

| appearances | items | share |
|---|---|---|
| 1 deck only | 3983 | 28.3% |
| 2 | 1965 | 14.0% |
| 3-4 | 1800 | 12.8% |
| 5+ | 6306 | 44.9% |

## The recycling field

- decks with a structured retrieval set (`recycling.priorBlocks`): **14**, carrying 80 planned returns
- distinct `recycling.prior` strings: **1857**
- decks whose prior line is a generic phrase rather than named items: **116**

That is 3% of decks pointing at a level or a unit instead of at the words and structures to reactivate, so nothing downstream can check it.

## What this cannot see

- it cannot tell recognition from production; a word in an instruction may never be used;
- it counts a word anywhere in the deck, including the vocabulary list that introduces it;
- it says nothing about whether the *question* that carries the word is answerable at that level.

