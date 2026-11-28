# Grammar links that cross a level

5481 grammar links resolve to a manual page. 548 point down a level and are revisits:
B2 reviewing the B1 passive with new detail is intended, so the script does not flag them.

37 point **up** a level. That is the list below.

- **0** could be fixed by wiring: a page with the same slug exists at the lesson's own
  level, so the mapping chose the wrong page.
- **37** have no own-level page: the manual has no page for that topic at that level.
  Either the page is missing from the manual, or teaching the topic a level early is the decision.
  That is a content call, not a mapping bug, so nothing here was changed by the audit.

## Content call: no page at that level

| lang | track | level | lesson | link | page level |
|---|---|---|---|---|---|
| en | general | A1 | 5.3 Drinks & Café Ordering | `en-a2-could` | A2 |
| en | general | A2 | Booking Travel & Asking for Information (Indirect Questions) | `en-b1-embedded-indirect-questions` | B1 |
| en | general | A2 | Comparing Options (Comparatives & Superlatives) | `en-b1-modifying-comparatives` | B1 |
| en | general | A2 | Question Tags & Social Agreement | `en-b1-question-tags` | B1 |
| en | general | B1 | Basic Cleft Sentences & Structural Emphasis | `en-b2-cleft-sentences-and-emphasis` | B2 |
| en | general | B1 | Blending B1 | `en-b2-compound-nouns` | B2 |
| en | general | B1 | Nouns Singularia and Pluralia Tantum | `en-b2-compound-nouns` | B2 |
| en | general | B1 | Nouns Followed by Prepositions | `en-b2-dependent-prepositions-noun-preposition` | B2 |
| en | general | B1 | Narrative Tenses & Past Perfect Simple / Continuous | `en-b2-future-in-the-past` | B2 |
| en | general | B1 | Gerund and Infinitive Difference in Meaning | `en-b2-gerunds-and-infinitives-complex-forms` | B2 |
| en | general | B1 | Types of the Infinitive | `en-b2-gerunds-and-infinitives-complex-forms` | B2 |
| en | general | B1 | Participial Clauses | `en-b2-participle-clauses` | B2 |
| en | general | B1 | Clipping B1 | `en-b2-prefixes-and-negative-forms` | B2 |
| en | general | B1 | Blending B1 | `en-b2-suffixes-and-word-formation` | B2 |
| en | general | B1 | Clipping B1 | `en-b2-suffixes-and-word-formation` | B2 |
| en | general | B1 | Gerund or Infinitive | `en-b2-verb-object-infinitive-gerund` | B2 |
| en | general | B1 | Gerund and Infinitive Difference in Meaning | `en-b2-verb-object-infinitive-gerund` | B2 |
| en | general | B1 | Complex Object B1 | `en-b2-verb-object-infinitive-gerund` | B2 |
| it | general | A1 | Mi fa male | `it-a2-dal-medico` | A2 |
| it | general | A1 | Previsioni semplici | `it-a2-fare-previsioni` | A2 |
| it | general | A1 | Il superlativo | `it-a2-il-comparativo-e-il-superlativo` | A2 |
| it | general | A1 | Ordinare al bar e al ristorante | `it-a2-il-condizionale-presente` | A2 |
| it | general | A1 | Il futuro irregolare | `it-a2-il-futuro-irregolare` | A2 |
| it | general | A1 | Il futuro semplice | `it-a2-il-futuro-semplice` | A2 |
| it | general | A1 | Invitare e fissare un appuntamento | `it-a2-il-futuro-semplice` | A2 |
| it | general | A1 | Fare la spesa: quantità | `it-a2-l-articolo-partitivo` | A2 |
| it | general | A1 | L'imperfetto: com'era | `it-a2-limperfetto-indicativo` | A2 |
| it | general | A1 | Sport e attività fisica | `it-a2-sport-e-tempo-libero` | A2 |
| it | general | A1 | Progetti e intenzioni | `it-a2-stare-per-e-intenzioni` | A2 |
| it | general | A2 | Il superlativo assoluto | `it-b1-comparativi-e-superlativi-irregolari` | B1 |
| it | general | A2 | Valutare e dare giudizi | `it-b1-comparativi-e-superlativi-irregolari` | B1 |
| it | general | A2 | Parlare di ciò che sarebbe potuto accadere | `it-b1-condizionale-passato` | B1 |
| it | general | A2 | Esprimere desideri e speranze | `it-b1-congiuntivo-presente` | B1 |
| it | general | A2 | Produzione orale guidata | `it-b1-connettivi-testuali` | B1 |
| it | general | A2 | Produzione scritta guidata | `it-b1-connettivi-testuali` | B1 |
| it | general | A2 | Raccontare una notizia | `it-b1-discorso-indiretto` | B1 |
| it | general | A2 | I pronomi relativi | `it-b1-pronomi-relativi-cui-chi` | B1 |

### Where the gaps sit

- en A1: **1** links with no own-level page
- en A2: **3** links with no own-level page
- en B1: **14** links with no own-level page
- it A1: **11** links with no own-level page
- it A2: **8** links with no own-level page

## How to re-run

```bash
python3 scripts/grammar-ids/report_cross_level.py --manuals /workspace/COSYmanuals --write
```
