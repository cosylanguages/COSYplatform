# Browser end-to-end tests

`npm run test:e2e` runs Playwright against the static site on
`http://127.0.0.1:4173`. The first run needs `npm run test:e2e:install`.

The suite covers the safety flow that the database and static UI tests cannot join:

1. a student signs in;
2. the student requests a course the profile is not entitled to;
3. a founder signs in, approves the request and the grant appears;
4. the student reports the assigned teacher and blocks them;
5. the student unblocks them;
6. the founder sees the report in the moderation queue and resolves it.

## Why a mock

`e2e/support/supabase-mock.js` intercepts the browser's Supabase Auth and REST
calls and keeps state in memory. The pages run their real scripts, so the test
exercises the same login, RLS-shaped queries, render paths and event handlers as
production. A live Supabase project would make the test depend on seeded users,
network access and cleanup; the database rules already have pgTAP coverage in
`supabase/tests/`.

The mock does not replace those tests. It is the missing join: a browser flow
that proves the UI and the query sequence agree.
