#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const AUTH_GUARD = path.join(ROOT, 'shared', 'js', 'auth-guard.js');
const ROADMAPS_DIR = path.join(ROOT, 'roadmaps');
const CURRICULUMS_DIR = path.join(ROOT, 'curriculums');
const OUTPUT_JSON = path.join(ROOT, 'data', 'course-family-matrix.json');
const OUTPUT_MD = path.join(ROOT, 'docs', 'COURSE_FAMILY_MATRIX.md');
const CHECK_MODE = process.argv.includes('--check');

const LEVEL_ORDER = ['introductory', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const CEFR_LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const CORE_FAMILIES = ['general', 'spoken', 'relocation', 'exam', 'professional', 'travelling'];
const TRACK_TO_FAMILY = {
  General: 'general',
  Spoken: 'spoken',
  Relocation: 'relocation',
  Exam: 'exam',
  Professional: 'professional',
  Travelling: 'travelling',
  Cinema: 'cinema',
  Discussion: 'discussion',
  Pronunciation: 'pronunciation',
  Grammar: 'grammar'
};
const PREFIX_TO_FAMILY = [
  ['introductory-', 'diagnostic'],
  ['vocabulary-', 'vocabulary'],
  ['phrasal-verbs-', 'phrasal-verbs'],
  ['grammar-', 'grammar'],
  ['pronunciation-', 'pronunciation'],
  ['cinema-', 'cinema'],
  ['discussion-', 'discussion']
];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function readManifest() {
  const source = fs.readFileSync(AUTH_GUARD, 'utf8');
  const start = source.indexOf('window.CosyAuth.FULL_MANIFEST = [');
  const bracketStart = source.indexOf('[', start);
  const bracketEnd = source.indexOf('];', bracketStart);
  if (start === -1 || bracketEnd === -1) {
    throw new Error('Could not read FULL_MANIFEST from shared/js/auth-guard.js');
  }
  return JSON.parse(source.slice(bracketStart, bracketEnd + 1));
}

function normalizeLevel(level) {
  const lower = String(level || '').toLowerCase();
  return lower.startsWith('introductory') ? 'introductory' : lower;
}

function levelRank(level) {
  const index = LEVEL_ORDER.indexOf(normalizeLevel(level));
  return index === -1 ? LEVEL_ORDER.length : index;
}

function uniqueSorted(values) {
  return [...new Set(values)].sort();
}

function summarizeNumbers(values) {
  const numbers = values.filter(value => typeof value === 'number' && Number.isFinite(value));
  if (!numbers.length) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  return {
    count: numbers.length,
    min: sorted[0],
    median: sorted[Math.floor(sorted.length / 2)],
    max: sorted[sorted.length - 1]
  };
}

function familyKey(course) {
  for (const [prefix, family] of PREFIX_TO_FAMILY) {
    if (course.id.startsWith(prefix)) return family;
  }
  return TRACK_TO_FAMILY[course.track] || String(course.track || 'other').toLowerCase();
}

function familyKind(key) {
  if (CORE_FAMILIES.includes(key)) return 'core';
  if (key === 'diagnostic') return 'diagnostic';
  if (['grammar', 'vocabulary', 'phrasal-verbs'].includes(key)) return 'practice';
  return 'addon';
}

function formatBand(band) {
  if (!band) return 'none';
  return band.from === band.to ? band.from : `${band.from}–${band.to}`;
}

function curriculumFile(course) {
  const family = familyKey(course);
  const level = String(course.level || '').toUpperCase();
  const candidates = [
    path.join(CURRICULUMS_DIR, course.lang, family, `${level}.json`),
    path.join(CURRICULUMS_DIR, course.lang, family, `${String(course.level || '').toLowerCase()}.json`)
  ];
  return candidates.find(file => fs.existsSync(file)) || null;
}

function readCurriculum(course) {
  const file = curriculumFile(course);
  if (!file) return null;
  const data = readJson(file);
  const lessons = [];
  for (const unit of data.units || []) {
    for (const lesson of unit.lessons || []) {
      if (lesson && typeof lesson === 'object') lessons.push(lesson);
    }
  }
  return {
    file: path.relative(ROOT, file).split(path.sep).join('/'),
    lessons: lessons.length,
    speaking: summarizeNumbers(lessons.map(lesson => lesson.speaking_percent)),
    durations: uniqueSorted(lessons.map(lesson => lesson.duration_minutes).filter(Number.isFinite)),
    practiceTypes: uniqueSorted(lessons.flatMap(lesson =>
      Array.isArray(lesson.practice_types) ? lesson.practice_types : []
    ))
  };
}

function readRoadmap(courseId) {
  const file = path.join(ROADMAPS_DIR, `${courseId}.json`);
  if (!fs.existsSync(file)) return null;
  const data = readJson(file);
  return {
    file: path.relative(ROOT, file).split(path.sep).join('/'),
    sequence: Array.isArray(data.sequence) ? data.sequence : []
  };
}

function courseRow(course) {
  const roadmap = readRoadmap(course.id);
  const sequence = roadmap ? roadmap.sequence : [];
  let available = 0;
  let planned = 0;
  for (const item of sequence) {
    const hasFile = Boolean(item.lessonFile)
      && fs.existsSync(path.resolve(ROOT, item.lessonFile));
    const isPlanned = ['planned', 'upcoming', 'todo'].includes(item.status);
    if (hasFile && !isPlanned) available += 1;
    else planned += 1;
  }

  const total = sequence.length;
  const hidden = course.status === 'not_yet_available';
  let state;
  if (hidden) state = 'hidden';
  else if (!roadmap) state = 'no-roadmap';
  else if (total === 0) state = 'empty';
  else if (available === total) state = 'complete';
  else if (available > 0) state = 'partial';
  else state = 'announced';

  return {
    courseId: course.id,
    title: course.title,
    language: course.lang,
    level: normalizeLevel(course.level),
    track: course.track,
    family: familyKey(course),
    status: hidden ? 'hidden' : 'active',
    state,
    lessons: { available, planned, total },
    roadmap: roadmap ? roadmap.file : null,
    curriculum: readCurriculum(course)
  };
}

function cefrOnly(levels) {
  return levels.filter(level => CEFR_LEVELS.includes(level));
}

function languageSummary(rows) {
  const active = rows.filter(row => row.status === 'active');
  const hidden = rows.filter(row => row.status === 'hidden');
  const availableLevels = uniqueSorted(active
    .filter(row => row.lessons.available > 0)
    .map(row => row.level));
  const completeLevels = uniqueSorted(active
    .filter(row => row.state === 'complete')
    .map(row => row.level));
  const partialLevels = uniqueSorted(active
    .filter(row => row.state === 'partial')
    .map(row => row.level));
  const announcedLevels = uniqueSorted(active
    .filter(row => row.state === 'announced')
    .map(row => row.level));
  const hiddenLevels = uniqueSorted(hidden.map(row => row.level));
  const hiddenOnlyLevels = hiddenLevels.filter(level => !availableLevels.includes(level));
  const duplicateLevels = uniqueSorted(active
    .map(row => row.level)
    .filter((level, index, all) => all.indexOf(level) !== index));
  const availableCefr = cefrOnly(availableLevels);
  const completeCefr = cefrOnly(completeLevels);

  return {
    activeCourses: active.length,
    hiddenCourses: hidden.length,
    availableLessons: active.reduce((sum, row) => sum + row.lessons.available, 0),
    plannedLessons: active.reduce((sum, row) => sum + row.lessons.planned, 0),
    availableLevels,
    completeLevels,
    partialLevels,
    announcedLevels,
    hiddenLevels,
    hiddenOnlyLevels,
    duplicateLevels,
    entryBand: availableCefr[0] || null,
    exitBand: availableCefr[availableCefr.length - 1] || null,
    completeBand: completeCefr.length
      ? { from: completeCefr[0], to: completeCefr[completeCefr.length - 1] }
      : null
  };
}

function familySummary(rows) {
  const languages = {};
  for (const language of uniqueSorted(rows.map(row => row.language))) {
    languages[language] = languageSummary(rows.filter(row => row.language === language));
  }

  const active = rows.filter(row => row.status === 'active');
  const hidden = rows.filter(row => row.status === 'hidden');
  const speakingMedians = active
    .map(row => row.curriculum && row.curriculum.speaking && row.curriculum.speaking.median)
    .filter(Number.isFinite);

  return {
    courses: rows.length,
    activeCourses: active.length,
    hiddenCourses: hidden.length,
    completeCourses: active.filter(row => row.state === 'complete').length,
    partialCourses: active.filter(row => row.state === 'partial').length,
    announcedCourses: active.filter(row => row.state === 'announced').length,
    noRoadmapCourses: active.filter(row => row.state === 'no-roadmap').length,
    emptyCourses: active.filter(row => row.state === 'empty').length,
    availableLessons: active.reduce((sum, row) => sum + row.lessons.available, 0),
    plannedLessons: active.reduce((sum, row) => sum + row.lessons.planned, 0),
    hiddenLessons: hidden.reduce((sum, row) => sum + row.lessons.total, 0),
    speaking: summarizeNumbers(speakingMedians),
    languages
  };
}

function buildMatrix() {
  const manifest = readManifest();
  const rows = manifest.map(courseRow);
  const families = {};

  for (const family of uniqueSorted(rows.map(row => row.family))) {
    const familyRows = rows
      .filter(row => row.family === family)
      .sort((a, b) =>
        a.language.localeCompare(b.language)
        || levelRank(a.level) - levelRank(b.level)
        || a.courseId.localeCompare(b.courseId)
      );
    families[family] = {
      key: family,
      label: family.charAt(0).toUpperCase() + family.slice(1),
      kind: familyKind(family),
      core: CORE_FAMILIES.includes(family),
      summary: familySummary(familyRows),
      courses: familyRows
    };
  }

  return {
    generatedAt: new Date().toISOString().slice(0, 10),
    levelOrder: LEVEL_ORDER,
    coreFamilies: CORE_FAMILIES,
    families
  };
}

function pct(value) {
  return value == null ? '—' : `${value}%`;
}

function lessonsLabel(row) {
  return `${row.lessons.available}/${row.lessons.total}`;
}

function speakingLabel(curriculum) {
  if (!curriculum || !curriculum.speaking) return '—';
  const { min, median, max } = curriculum.speaking;
  return `${min}–${max} (med ${median})`;
}

function bandText(summary) {
  const parts = [];
  for (const language of Object.keys(summary.languages).sort()) {
    const row = summary.languages[language];
    if (!row.activeCourses) continue;
    const available = row.entryBand
      ? (row.entryBand === row.exitBand ? row.entryBand : `${row.entryBand}–${row.exitBand}`)
      : 'none';
    const complete = formatBand(row.completeBand);
    const suffix = complete !== available ? ` (complete ${complete})` : '';
    parts.push(`${language.toUpperCase()} ${available}${suffix}`);
  }
  return parts.length ? parts.join('; ') : 'no active course';
}

function renderMarkdown(matrix) {
  const lines = [];
  lines.push('# Course family matrix');
  lines.push('');
  lines.push(`Generated by \`npm run audit:families\` on ${matrix.generatedAt}. Do not edit by hand.`);
  lines.push('');
  lines.push('This report follows the content: a course is **complete** only when every roadmap slot has a real lesson file, **partial** when some do, **announced** when none do, and **hidden** when the manifest marks the course `not_yet_available`.');
  lines.push('');
  lines.push('## Core families at a glance');
  lines.push('');
  lines.push('| Family | Active | Complete | Partial | Announced | Hidden | Lessons available | Lessons planned | Median course speaking share |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const family of matrix.coreFamilies) {
    const data = matrix.families[family];
    if (!data) continue;
    const s = data.summary;
    lines.push(`| ${data.label} | ${s.activeCourses} | ${s.completeCourses} | ${s.partialCourses} | ${s.announcedCourses} | ${s.hiddenCourses} | ${s.availableLessons} | ${s.plannedLessons} | ${pct(s.speaking && s.speaking.median)} |`);
  }
  lines.push('');
  lines.push('The speaking column is the median of each course median `speaking_percent`, not a lesson-weighted average. Exam is task-dependent: reading and writing lessons are lower, speaking lessons are higher.');
  lines.push('');
  lines.push('## Content-suggested bands');
  lines.push('');
  lines.push('The bands below come from available lesson files, not from the declared plan. A complete band means every lesson in that level has a file.');
  lines.push('');
  lines.push('| Family | Language | Entry (available) | Exit (available) | Complete band | Partial | Announced | Hidden only |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const family of matrix.coreFamilies) {
    const data = matrix.families[family];
    if (!data) continue;
    for (const language of Object.keys(data.summary.languages).sort()) {
      const row = data.summary.languages[language];
      if (!row.activeCourses && !row.hiddenCourses) continue;
      const complete = formatBand(row.completeBand);
      lines.push(`| ${data.label} | ${language.toUpperCase()} | ${row.entryBand || '—'} | ${row.exitBand || '—'} | ${complete} | ${row.partialLevels.join(', ') || '—'} | ${row.announcedLevels.join(', ') || '—'} | ${row.hiddenOnlyLevels.join(', ') || '—'} |`);
    }
  }
  lines.push('');
  lines.push('## Core family detail');
  for (const family of matrix.coreFamilies) {
    const data = matrix.families[family];
    if (!data) continue;
    lines.push('');
    lines.push(`### ${data.label}`);
    lines.push('');
    lines.push(`**Content suggests:** ${bandText(data.summary) || 'no available course yet'}.`);
    lines.push('');
    lines.push('| Language | Level | Course | State | Lessons | Curriculum | Speaking | Duration |');
    lines.push('| --- | --- | --- | --- | ---: | --- | --- | --- |');
    for (const row of data.courses.filter(course => course.status === 'active')) {
      const duration = row.curriculum && row.curriculum.durations.length
        ? row.curriculum.durations.join(', ')
        : '—';
      lines.push(`| ${row.language.toUpperCase()} | ${row.level} | ${row.courseId} | ${row.state} | ${lessonsLabel(row)} | ${row.curriculum ? row.curriculum.file : '—'} | ${speakingLabel(row.curriculum)} | ${duration} |`);
    }
    const duplicateLanguages = Object.keys(data.summary.languages).sort()
      .filter(language => data.summary.languages[language].duplicateLevels.length);
    if (duplicateLanguages.length) {
      lines.push('');
      lines.push(`Duplicate active levels: ${duplicateLanguages
        .map(language => `${language.toUpperCase()} ${data.summary.languages[language].duplicateLevels.join(', ')}`)
        .join('; ')}.`);
    }
    const hidden = data.courses.filter(course => course.status === 'hidden');
    if (hidden.length) {
      const byLanguage = {};
      for (const row of hidden) {
        byLanguage[row.language] = byLanguage[row.language] || [];
        byLanguage[row.language].push(row.level);
      }
      const parts = Object.keys(byLanguage).sort().map(language =>
        `${language.toUpperCase()} ${uniqueSorted(byLanguage[language]).join(', ')}`
      );
      lines.push('');
      lines.push(`Hidden courses: ${parts.join('; ')}.`);
    }
  }
  lines.push('');
  lines.push('## Add-on and diagnostic tracks');
  lines.push('');
  lines.push('These are not standalone courses. They are add-ons, practice tracks, or the first-lesson diagnostic.');
  lines.push('');
  lines.push('| Track | Kind | Active | Complete | Partial | Announced | Hidden | Lessons available | Lessons planned |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const family of Object.keys(matrix.families).sort()) {
    if (matrix.coreFamilies.includes(family)) continue;
    const data = matrix.families[family];
    const s = data.summary;
    lines.push(`| ${data.label} | ${data.kind} | ${s.activeCourses} | ${s.completeCourses} | ${s.partialCourses} | ${s.announcedCourses} | ${s.hiddenCourses} | ${s.availableLessons} | ${s.plannedLessons} |`);
  }
  lines.push('');
  lines.push('## Largest announced gaps');
  lines.push('');
  lines.push('| Course | Language | Level | Available | Planned |');
  lines.push('| --- | --- | --- | ---: | ---: |');
  const gaps = matrix.coreFamilies
    .flatMap(family => matrix.families[family].courses)
    .filter(row => row.status === 'active' && row.lessons.planned > 0)
    .sort((a, b) => b.lessons.planned - a.lessons.planned)
    .slice(0, 20);
  for (const row of gaps) {
    lines.push(`| ${row.courseId} | ${row.language.toUpperCase()} | ${row.level} | ${row.lessons.available} | ${row.lessons.planned} |`);
  }
  lines.push('');
  lines.push('## What the content suggests');
  lines.push('');
  for (const family of matrix.coreFamilies) {
    const data = matrix.families[family];
    if (!data) continue;
    lines.push(`- ${data.label}: ${bandText(data.summary)}.`);
  }
  const outside = Object.keys(matrix.families).filter(family => !matrix.coreFamilies.includes(family));
  if (outside.length) {
    lines.push(`- Outside the six core families: ${outside.map(family => {
      const data = matrix.families[family];
      return `${data.label} (${data.kind}) ${data.summary.activeCourses}/${data.summary.courses} active`;
    }).join('; ')}.`);
  }
  lines.push('- Introductory is the diagnostic used in the first lesson of any course, not a General course.');
  const generalLanguages = matrix.families.general.summary.languages;
  const selfStudy = Object.keys(generalLanguages).sort().filter(language => {
    const row = generalLanguages[language];
    return row.activeCourses === 0
      || (row.completeBand && row.completeBand.from === 'a1' && row.completeBand.to === 'a1');
  });
  if (selfStudy.length) {
    lines.push(`- General tracks with no active course or only A1 are self-study candidates, not teacher-led products: ${selfStudy.map(language => language.toUpperCase()).join(', ')}.`);
  }
  lines.push(`- Median course speaking share: ${matrix.coreFamilies.map(family => {
    const summary = matrix.families[family].summary;
    return `${matrix.families[family].label} ${pct(summary.speaking && summary.speaking.median)}`;
  }).join('; ')}.`);
  lines.push('- A complete band means every roadmap slot has a file. A partial band is not a finished product.');
  lines.push('');
  return lines.join('\n');
}

function comparable(matrix) {
  const copy = JSON.parse(JSON.stringify(matrix));
  delete copy.generatedAt;
  return JSON.stringify(copy, null, 2);
}

function main() {
  const matrix = buildMatrix();
  const markdown = renderMarkdown(matrix);

  if (CHECK_MODE) {
    const problems = [];
    if (!fs.existsSync(OUTPUT_JSON)) {
      problems.push('data/course-family-matrix.json is missing. Run npm run audit:families.');
    } else {
      const current = JSON.parse(fs.readFileSync(OUTPUT_JSON, 'utf8'));
      if (comparable(current) !== comparable(matrix)) {
        problems.push('data/course-family-matrix.json is stale. Run npm run audit:families.');
      }
    }
    if (!fs.existsSync(OUTPUT_MD)) {
      problems.push('docs/COURSE_FAMILY_MATRIX.md is missing. Run npm run audit:families.');
    } else if (fs.readFileSync(OUTPUT_MD, 'utf8') !== markdown + '\n') {
      problems.push('docs/COURSE_FAMILY_MATRIX.md is stale. Run npm run audit:families.');
    }
    if (problems.length) {
      console.error(problems.join('\n'));
      process.exit(1);
    }
    console.log('Course family matrix matches the current manifest, roadmaps and curricula.');
    process.exit(0);
  }

  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(matrix, null, 2) + '\n');
  fs.writeFileSync(OUTPUT_MD, markdown + '\n');
  const core = matrix.coreFamilies
    .map(family => `${family}: ${matrix.families[family].summary.activeCourses}/${matrix.families[family].summary.courses}`)
    .join(', ');
  console.log(`Wrote ${path.relative(ROOT, OUTPUT_JSON)} and ${path.relative(ROOT, OUTPUT_MD)}.`);
  console.log(`Core families: ${core}.`);
}

if (require.main === module) main();

module.exports = { buildMatrix, renderMarkdown };
