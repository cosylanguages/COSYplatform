'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

global.window = {};
require('../shared/js/student-taught-lessons.js');
require('../shared/js/student-continue.js');
const T = global.window.CosyTaughtLessons;
const Continue = global.window.CosyStudentContinue;

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function rpcClient(result) {
  const calls = [];
  return { calls, rpc: async (name, args) => { calls.push([name, args]); return typeof result === 'function' ? result() : result; } };
}
const rows = [
  { lesson_id: 'en/a1/unit-1/lesson-1.xml', course_id: 'general-en-a1', taught_at: '2026-12-01T10:00:00Z' },
  { lesson_id: '  en/a1/unit-1/lesson-2.xml  ', course_id: 'general-en-a1', taught_at: '2026-12-02T10:00:00Z' },
  { lesson_id: '', course_id: 'ignored-course' },
  { lesson_id: 'fr/b1/lesson-9.xml', course_id: null }
];

test('only students are held to the rule', () => {
  assert.equal(T.appliesTo({ role: 'student' }), true);
  for (const profile of [{ role: 'teacher' }, { role: 'founder' }, {}, null, undefined]) assert.equal(T.appliesTo(profile), false);
});

test('load turns the server list into the lessons and courses the student was taught', async () => {
  const client = rpcClient({ data: rows, error: null });
  const state = await T.load(client);
  assert.deepEqual(client.calls, [['list_my_taught_lessons', undefined]]);
  assert.deepEqual([...state.paths].sort(), ['en/a1/unit-1/lesson-1.xml', 'en/a1/unit-1/lesson-2.xml', 'fr/b1/lesson-9.xml']);
  assert.deepEqual([...state.courseIds], ['general-en-a1', 'ignored-course']);
  const empty = await T.load(rpcClient({ data: [], error: null }));
  assert.equal(empty.paths.size, 0, 'a student with no taught lessons still has the rule on');
});

test('if the list cannot be read the rule is not in force, so nobody is locked out by a fault', async () => {
  const warn = console.warn; console.warn = () => {};
  try {
    assert.equal(await T.load(rpcClient({ data: null, error: { message: 'Could not find the function' } })), null);
    assert.equal(await T.load(rpcClient({ data: 'oops', error: null })), null);
    assert.equal(await T.load(rpcClient(() => { throw new Error('network'); })), null);
    assert.equal(await T.load(null), null);
    assert.equal(await T.load({}), null);
  } finally { console.warn = warn; }
});

test('a lesson opens only if it was taught, matched exactly', async () => {
  const state = await T.load(rpcClient({ data: rows, error: null }));
  assert.equal(T.isOpen(state, 'en/a1/unit-1/lesson-1.xml'), true);
  assert.equal(T.isOpen(state, 'en/a1/unit-1/lesson-2.xml'), true, 'surrounding spaces are ignored');
  assert.equal(T.isOpen(state, 'en/a1/unit-1/lesson-3.xml'), false);
  assert.equal(T.isOpen(state, 'en/a1/unit-1/lesson-1.xml.bak'), false, 'no prefix matching');
  assert.equal(T.isOpen(state, 'en/a1/unit-1'), false, 'a folder is not a lesson');
  assert.equal(T.isOpen(state, ''), false);
  assert.equal(T.isOpen(state, undefined), false);
});

test('without the rule everything stays open, and Studio lessons are left to their own database protection', async () => {
  assert.equal(T.isOpen(null, 'any/lesson.xml'), true);
  assert.equal(T.isOpen(null, ''), true);
  const state = await T.load(rpcClient({ data: [], error: null }));
  assert.equal(T.isOpen(state, 'studio:abc-123'), true);
});

test('the course list shows enrolled, granted and taught courses, not everything in the language and level', async () => {
  const state = await T.load(rpcClient({ data: rows, error: null }));
  const courses = [{ id: 'enrolled' }, { id: 'granted' }, { id: 'general-en-a1' }, { id: 'same-language-level' }];
  const sets = { enrollmentIds: new Set(['enrolled']), grantedIds: new Set(['granted']) };
  assert.deepEqual(T.scopeCourses(state, courses, sets).map(c => c.id), ['enrolled', 'granted', 'general-en-a1']);
  assert.equal(T.scopeCourses(null, courses, sets), courses, 'unchanged when the rule is off');
  assert.deepEqual(T.scopeCourses(state, courses, undefined).map(c => c.id), ['general-en-a1'], 'missing sets are treated as empty');
});

test('a locked lesson card shows only its number and a reason, never the lesson title', () => {
  const html = T.lockedCardHtml(7, key => (key === 'student.lessons.locked.tag' ? 'Ouvre après' : key));
  assert.match(html, /LESSON #7/);
  assert.match(html, /Ouvre après/);
  assert.match(html, /data-lesson-locked/);
  assert.doesNotMatch(html, /<h3/);
  assert.match(T.lockedCardHtml(1), /Opens after class/, 'English when there is no translator');
  assert.doesNotMatch(T.lockedCardHtml('<script>x</script>'), /<script>/);
});

test('the locked lesson page explains itself and links back to the course', () => {
  const html = T.lockedLessonHtml('general-en-a1', null);
  assert.match(html, /This lesson is not open yet/);
  assert.match(html, /after your teacher has taught it in class/);
  assert.match(html, /href="student\.html\?course=general-en-a1"/);
  assert.match(T.lockedLessonHtml('', null), /href="student\.html"/);
  assert.match(T.lockedLessonHtml('a&b"c', null), /course=a%26b%22c/, 'the course id is encoded');
  assert.doesNotMatch(T.lockedLessonHtml('x', key => '<b>' + key + '</b>'), /<b>student/);
});

const state = {
  mode: 'resume',
  course: { id: 'general-en-a1', title: 'General English', level: 'a1' },
  enrollment: null,
  current: { lessonFile: 'en/a1/lesson-1.xml', title: 'Lesson one' },
  next: { lessonFile: 'en/a1/lesson-2.xml', title: 'Lesson two' },
  progress: { answered: 4, correct: 3, last_activity: '2026-12-01T10:00:00Z' }
};

test('the continue card is unchanged when no rule is passed', () => {
  assert.equal(Continue.render(state), Continue.render(state, undefined, undefined, undefined));
  const html = Continue.render(state);
  assert.match(html, /lesson-1\.xml/);
  assert.match(html, /lesson-2\.xml/);
});

test('the continue card offers only lessons that may be opened', () => {
  const onlyFirst = path => path === 'en/a1/lesson-1.xml';
  const html = Continue.render(state, undefined, undefined, onlyFirst);
  assert.match(html, /lesson-1\.xml/);
  assert.doesNotMatch(html, /lesson-2\.xml/, 'a next lesson that is closed is not offered');

  const none = Continue.render(state, undefined, undefined, () => false);
  assert.doesNotMatch(none, /lesson-1\.xml|lesson-2\.xml/, 'no lesson link at all');
  assert.match(none, /course=general-en-a1/, 'the course link remains');
  assert.equal(none, Continue.renderFallback(state.course));
});

test('student.html applies the rule to students only, on the lesson page, the roadmap, the course list and the continue card', () => {
  const html = read('student.html');
  assert.match(html, /shared\/js\/student-taught-lessons\.js/);
  assert.match(html, /CosyTaughtLessons\.appliesTo\(authData\.profile\)[\s\S]{0,160}CosyTaughtLessons\.load\(/);
  // The lesson page asks before it renders anything.
  const gate = html.indexOf('lockedLessonHtml(courseParam');
  assert.ok(gate > 0 && gate < html.indexOf('renderLesson(lessonParam, authData.profile);'), 'the gate comes before the lesson renders');
  assert.match(html, /isOpen\(window\.currentTaughtLessons, lessonPath\)\)[\s\S]{0,200}lockedCardHtml\(item\.lessonNumber/);
  assert.match(html, /roadmapNoteHtml\(studentTaughtTranslate\)/);
  assert.match(html, /scopeCourses\(window\.currentTaughtLessons, \[c\][\s\S]{0,160}enrollmentCourseIds[\s\S]{0,80}grantedCourseIds/);
  assert.match(html, /canOpenLesson: window\.CosyTaughtLessons/);
});

test('every translation key the rule uses exists in all five languages', () => {
  const source = read('shared/js/student-taught-lessons.js');
  const used = [...source.matchAll(/'(student\.lessons\.[\w.]*\w)'/g)].map(m => m[1]);
  assert.equal(new Set(used).size, 5);
  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(read(`shared/i18n/${lang}.json`));
    const missing = used.filter(key => typeof dictionary[key] !== 'string' || !dictionary[key].trim());
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
    if (lang !== 'en') for (const key of used) assert.notEqual(dictionary[key], JSON.parse(read('shared/i18n/en.json'))[key], `${lang} ${key} is still English`);
  }
});

test('the database function only reads, only for the caller, and only signed-in users can run it', () => {
  const sql = read('supabase/migrations/20261209000000_taught_lessons.sql');
  const start = sql.indexOf('CREATE OR REPLACE FUNCTION public.list_my_taught_lessons');
  const body = sql.slice(start, sql.indexOf('$function$;', sql.indexOf('AS $function$', start) + 14));
  assert.match(body, /SECURITY DEFINER/);
  assert.match(body, /auth\.uid\(\)/);
  assert.doesNotMatch(body, /\b(INSERT|UPDATE|DELETE)\b/, 'the function only reads');
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.list_my_taught_lessons\(\) FROM PUBLIC, anon/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.list_my_taught_lessons\(\) TO authenticated/);
});


// ---------- The two other ways to reach a lesson: a course address, and the classroom address bar ----------
function extractFunction(source, name) {
  let start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} not found`);
  if (source.slice(Math.max(0, start - 6), start) === 'async ') start -= 6;
  const body = source.slice(start).search(/\)\s*\{/);
  let depth = 0;
  for (let i = source.indexOf('{', start + body); i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`${name} is not balanced`);
}

test('typing a course address does not open a course that is not the student\'s own', async () => {
  const html = read('student.html');
  const route = html.slice(html.indexOf('} else if (courseParam) {'), html.indexOf('renderStudentCatalog(authData.profile);'));
  assert.match(route, /if \(!window\.CosyAuth\.canAccessCourseId\(courseParam, authData\.profile\) \|\| !courseIsInStudentScope\(courseParam\)\) \{\s*renderAccessDenied\('Course unavailable'/, 'the route refuses a course outside the student\'s scope');
  assert.ok(route.indexOf('courseIsInStudentScope') < route.indexOf('renderCourseRoadmap('), 'and does so before the roadmap is drawn');

  // The decision itself, run for real.
  const code = extractFunction(html, 'courseIsInStudentScope');
  const decide = async ({ rows, enrolled = [], granted = [], error }) => {
    const w = new JSDOM('<body></body>', { runScripts: 'outside-only' }).window;
    w.eval(read('shared/js/student-taught-lessons.js'));
    w.CosyAuth = { FULL_MANIFEST: [{ id: 'mine' }, { id: 'granted-one' }, { id: 'taught-one' }, { id: 'same-language-level' }], enrollmentCourseIds: new Set(enrolled), grantedCourseIds: new Set(granted),
      client: { rpc: async () => ({ data: rows || [], error: error || null }) } };
    const warn = console.warn; console.warn = () => {};
    w.currentTaughtLessons = await w.CosyTaughtLessons.load(w.CosyAuth.client);
    console.warn = warn;
    w.eval(`${code}; window.decide = courseIsInStudentScope;`);
    return w.decide;
  };
  const rule = await decide({ rows: [{ lesson_id: 'x', course_id: 'taught-one' }], enrolled: ['mine'], granted: ['granted-one'] });
  assert.equal(rule('mine'), true);
  assert.equal(rule('granted-one'), true);
  assert.equal(rule('taught-one'), true);
  assert.equal(rule('same-language-level'), false, 'a course that merely matches their language and level is not theirs');
  assert.equal(rule('not-in-the-manifest'), true, 'unknown ids are left to the existing access check');
  const off = await decide({ error: { message: 'Could not find the function' }, enrolled: [] });
  assert.equal(off('same-language-level'), true, 'when the rule is not in force nothing changes');
});

async function classroomHarness({ profile, rows, error, noRule }) {
  const html = read('classroom.html');
  const code = ['mayOpenLessonFromAddress', 'showLessonNotOpenToast'].map(name => extractFunction(html, name)).join('\n');
  const w = new JSDOM('<body></body>', { runScripts: 'outside-only' }).window;
  const toasts = [];
  w.CosyUI = { toast: (message, kind) => toasts.push([message, kind]) };
  w.CosyAuth = { client: { rpc: async () => ({ data: rows || [], error: error || null }) } };
  if (!noRule) w.eval(read('shared/js/student-taught-lessons.js'));
  w.eval(`var userProfile = ${JSON.stringify(profile)}; ${code}; window.may = mayOpenLessonFromAddress; window.notice = showLessonNotOpenToast;`);
  return { may: w.may, notice: w.notice, toasts };
}

test('in the classroom, a student cannot load a lesson from the address bar unless it was taught', async () => {
  const student = { role: 'student' };
  const taught = [{ lesson_id: 'en/a1/lesson-1.xml', course_id: 'c' }];
  const h = await classroomHarness({ profile: student, rows: taught });
  assert.equal(await h.may('en/a1/lesson-1.xml'), true, 'a taught lesson opens');
  assert.equal(await h.may('en/a1/lesson-2.xml'), false, 'a future lesson does not');
  assert.equal(await h.may('studio:abc'), true, 'Studio lessons keep their own protection');
});

test('in the classroom, teachers, founders, a missing rule and a failed read change nothing', async () => {
  for (const profile of [{ role: 'teacher' }, { role: 'founder' }, null]) {
    const h = await classroomHarness({ profile, rows: [] });
    assert.equal(await h.may('any/lesson.xml'), true, JSON.stringify(profile));
  }
  assert.equal(await (await classroomHarness({ profile: { role: 'student' }, noRule: true })).may('any/lesson.xml'), true, 'script missing');
  const warn = console.warn; console.warn = () => {};
  try { assert.equal(await (await classroomHarness({ profile: { role: 'student' }, error: { message: 'Could not find the function' } })).may('any/lesson.xml'), true, 'function not applied yet'); }
  finally { console.warn = warn; }
});

test('the classroom tells a student plainly why nothing loaded', async () => {
  const h = await classroomHarness({ profile: { role: 'student' } });
  h.notice();
  assert.equal(h.toasts.length, 1);
  assert.match(h.toasts[0][0], /This lesson is not open yet\. It opens after your teacher has taught it in class\./);
  assert.equal(h.toasts[0][1], 'warning');
});

test('only the address-bar lesson is held back: the teacher\'s lesson still reaches students', () => {
  const html = read('classroom.html');
  assert.match(html, /shared\/js\/student-taught-lessons\.js/);
  assert.equal(html.split('mayOpenLessonFromAddress(').length - 1, 2, 'defined once and asked once');
  const url = html.indexOf('if (await mayOpenLessonFromAddress(lessonParam))');
  assert.ok(url > 0 && html.indexOf('await loadDynamicLesson(lessonParam);', url) - url < 80, 'the address-bar lesson loads only when allowed');
  // The packets a teacher sends to students are not routed through the rule.
  const sync = html.indexOf("case 'load-lesson':");
  assert.ok(sync > 0, 'the teacher sync handler exists');
  assert.doesNotMatch(html.slice(sync, sync + 400), /mayOpenLessonFromAddress/);
  assert.match(html, /c\.send\(\{ type: 'load-lesson', lessonPath: currentLessonPath/, 'late joiners still receive the current lesson');
});
