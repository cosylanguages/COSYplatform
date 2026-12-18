/**
 * Local visual rehearsal of the live classroom.
 *
 * The classroom is behind Supabase auth, so a reviewer without an account cannot see how a
 * lesson deck renders there. This script serves the page and stubs only the client-side guard
 * (auth-guard.js, presence, studio media) so the real classroom renderer runs against the real
 * lesson XML. It reads nothing and grants nothing: the stubbed client is null.
 *
 *   python3 -m http.server 12001 &
 *   node scripts/rehearse-classroom.mjs lessons/general-french-a1/fr-a1-w1-l1-....xml student fr
 *
 * Screenshots land in .agent_tmp/classroom-<tag>-<role>-s<n>.png.
 */
import { chromium } from 'playwright';

const AUTH_STUB = `
window.CosyAuth = {
  isConfigured: true,
  client: null,
  FULL_MANIFEST: [],
  grantedCourseIds: new Set(),
  activeEnrollments: [],
  enrollmentCourseIds: new Set(),
  getSupabaseClient: function () { return null; },
  getAuthAndProfile: async function () {
    var role = (new URLSearchParams(location.search).get('rehearsalRole')) || 'teacher';
    return { session: { user: { id: 'rehearsal' } }, user: { id: 'rehearsal' },
             profile: { id: 'rehearsal', role: role, language_access: null, course_level: null } };
  },
  redirectToLogin: function () {},
  renderState: function () {},
  renderAccessDenied: function () {},
  isCourseAccessible: function () { return true; },
  loadAccessGrants: async function () {},
  loadActiveEnrollments: async function () {}
};
`;

const PRESENCE_STUB = `
window.CosyClassroomPresence = { create: function () { return { update: function(){}, leave: function(){}, destroy: function(){} }; } };
`;

const MEDIA_STUB = `window.CosyStudioMedia = window.CosyStudioMedia || { hydrate: function () {} };`;

const browser = await chromium.launch();
const lesson = process.argv[2] || 'lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml';
const role = process.argv[3] || 'teacher';
const tag = process.argv[4] || 'fr';

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const problems = [];
page.on('pageerror', e => problems.push('JS ' + e.message));
page.on('console', m => { if (m.type() === 'error') problems.push('console ' + m.text().slice(0, 120)); });

await page.route('**/shared/js/auth-guard.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: AUTH_STUB }));
await page.route('**/shared/js/classroom-presence.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: PRESENCE_STUB }));
await page.route('**/shared/js/studio-media.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: MEDIA_STUB }));

const url = `http://127.0.0.1:12001/classroom.html?lesson=${encodeURIComponent(lesson)}&rehearsalRole=${role}&mediaCheck=0&classroomJourney=0&sessionClock=0&liveSync=0&sessionClock=0`;
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(2500);

const total = await page.locator('#total-slides-num').textContent().catch(() => '?');
console.log('slides:', total, '| body class:', await page.evaluate(() => document.body.className.split(' ').filter(c => c.startsWith('role') || c.startsWith('can-')).join(' ')));

const shots = [];
for (let i = 1; i <= Number(total); i++) {
  if (i > 1) { await page.evaluate(() => window.navigateSlide(1)); await page.waitForTimeout(400); }
  const cur = await page.locator('#current-slide-num').textContent().catch(() => '?');
  const title = await page.locator('.slide-content:not(.hidden) .slide-title, .slide-content:not(.hidden) h2').first().textContent().catch(() => '');
  console.log('slide', cur, '|', (title || '').trim().slice(0, 60));
  const file = `.agent_tmp/classroom-${tag}-${role}-s${i}.png`;
  await page.screenshot({ path: file, fullPage: false });
  shots.push(file);
}
console.log('shots:', shots.length);
console.log('problems:', [...new Set(problems)].slice(0, 8));
await browser.close();
