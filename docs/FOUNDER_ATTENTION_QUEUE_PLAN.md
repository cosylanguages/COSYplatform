# Founder “Needs a founder” queue — production integration plan

Status: **implemented behind `?founderAttention=1`; default off**. The production founder portal is
unchanged for everyone else. Visual preview: `prototypes/founder-attention-preview.html`.

The founder portal is a stack of panels. The numbers live in the stat cards, the decisions live far
below them, and nothing joins the two. This slice adds a named queue directly under the stat cards,
using only data the portal already loads.

## 1. What it shows

| Row | Source | Rule | Link |
| --- | --- | --- | --- |
| Course access requests | `window.founderCourseAccessState.requests` (`course_access_requests`, pending) | `status === 'pending'` | `#access-requests-container` |
| Urgent safeguarding reports | `window.founderModerationReports` (`moderation_reports`) | status `open` or `triaged`, `priority === 'urgent'` | `#moderation-reports-section` |
| Reports to triage | the same report list | status `open` or `triaged`, priority not `urgent` | `#moderation-reports-section` |

Each row names the people: the student and course for a request, the reporter and target for a
report. The urgent row is visually elevated. The all-clear state points to the live floor.

## 2. What it deliberately does not show

- **Live rooms** — the current portal does not load room presence, and the classroom is a separate
  page.
- **Students with no lesson in 14 days** — the founder dashboard only loads students active in the
  last seven days. Counting the quiet ones needs a new query.
- **Teachers waiting for a reply** — no response-time table exists yet.
- **Capacity by language** — that belongs to the static `founder-ops.html` prototype until the
  schedule data is modelled.

Those are separate data decisions. The queue must not invent them.

## 3. Data flow

`loadCourseAccess()` and `loadModerationReports()` already run on page load. Both call
`refreshFounderAttention()` after they render their own panel:

```js
window.founderCourseAccessState = courseAccessState;
window.founderModerationReports = rows;
window.founderModerationNames = names;
refreshFounderAttention();
```

The queue module receives the pending requests, the profile and course maps, the report rows and the
report-name map. It filters reports to `open`/`triaged` itself, so an `all` filter load is safe. The
moderation loader skips the queue refresh for the `urgent` filter, because that result is partial.

## 4. Files

- `shared/js/founder-attention.js` — `computeFounderAttention`, `render`, `mount`.
- `shared/css/founder-attention.css` — the queue styles.
- `founder.html` — stylesheet link, script tag, `#founder-attention` container, flag, data globals
  and refresh hook.
- `shared/i18n/{en,fr,ru,it,el}.json` — fifteen `founder.attention.*` keys.
- `tests/founder-attention.test.js` — filtering, separation, all-clear, mixed render, mount, preview
  and static flag guard.
- `prototypes/founder-attention-preview.html` — real module and stylesheet, mixed, all-clear and
  360 px.

## 5. Review notes

The English copy is final enough to review. The French, Italian, Russian and Greek copy is written to
the catalogue pattern and needs a native read before the flag becomes the default.

The next candidate is the founder live floor. It needs a real presence model, which is a larger
decision than this queue.
