/**
 * Local visual rehearsal of the teacher lesson view and its rail.
 *
 * teacher.html is behind Supabase auth, so a reviewer without an account cannot see how a deck and
 * its rail (Lesson / Homework / Materials) render there. This script serves the page and stubs only
 * the client-side guard and the Supabase client, so the real renderer runs against the real lesson
 * file. It reads nothing and grants nothing: the stubbed client is null.
 *
 *   python3 -m http.server 12001 &
 *   node scripts/rehearse-teacher-lesson.mjs lessons/general-english-a1/en-a1-w1-l2-who-is-it.xml en
 *
 * Screenshots land in .agent_tmp/<tag>-rail-{lesson,homework,materials,grid}.png.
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
    return { session: { user: { id: 'r' } }, user: { id: 'r' },
             profile: { id: 'r', role: role, name: 'Review', language_access: null, course_level: null } };
  },
  redirectToLogin: function () {},
  renderState: function () {},
  renderAccessDenied: function () {},
  isCourseAccessible: function () { return true; },
  canAccessCourseId: function () { return true; },
  loadAccessGrants: async function () {},
  loadActiveEnrollments: async function () {},
  requireRole: async function () { return { profile: { id: 'r', role: 'teacher', name: 'Review' } }; }
};
`;

const lesson = process.argv[2];
const tag = process.argv[3] || 'rail';
if (!lesson) {
  console.error('usage: node scripts/rehearse-teacher-lesson.mjs <lesson-path> [tag]');
  process.exit(1);
}
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const problems = [];
page.on('pageerror', e => problems.push('JS ' + e.message));
page.on('console', m => { if (m.type() === 'error') problems.push('console ' + m.text().slice(0, 160)); });
await page.route('**/shared/js/auth-guard.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: AUTH_STUB }));
await page.route('**/vendor/supabase-js-2.49.1/supabase.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.supabase={createClient:function(){return null;}};' }));

const url = `http://127.0.0.1:12001/teacher.html?lesson=${encodeURIComponent(lesson)}&rehearsalRole=teacher`;
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(2500);
await page.screenshot({ path: `.agent_tmp/${tag}-rail-lesson.png`, fullPage: false });
const tabs = await page.$$eval('[data-lo-tab]', els => els.map(e => e.getAttribute('data-lo-tab')));
console.log('tabs', tabs);
await page.click('[data-lo-tab="homework"]');
await page.waitForTimeout(600);
await page.screenshot({ path: `.agent_tmp/${tag}-rail-homework.png`, fullPage: false });
await page.click('[data-lo-tab="materials"]');
await page.waitForTimeout(600);
await page.screenshot({ path: `.agent_tmp/${tag}-rail-materials.png`, fullPage: false });
await page.click('[data-lo-tab="lesson"]');
await page.click('[data-lo-grid]');
await page.waitForTimeout(600);
await page.screenshot({ path: `.agent_tmp/${tag}-rail-grid.png`, fullPage: false });
console.log('problems:', problems);
await browser.close();
