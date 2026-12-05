#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const AUTH_GUARD = path.join(ROOT, 'shared', 'js', 'auth-guard.js');
const ROADMAPS_DIR = path.join(ROOT, 'roadmaps');
const CURRICULUMS_DIR = path.join(ROOT, 'curriculums');
const OUTPUT_JSON = path.join(ROOT, 'data', 'english-course-plan.json');
const OUTPUT_MD = path.join(ROOT, 'docs', 'ENGLISH_COMPLETION_PLAN.md');
const CHECK_MODE = process.argv.includes('--check');

const LEVEL_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
const CORE_FAMILIES = ['general', 'spoken', 'relocation', 'exam', 'professional', 'travelling'];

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

function normalizeTitle(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function levelRank(level) {
  const index = LEVEL_ORDER.indexOf(String(level || '').toLowerCase());
  return index === -1 ? LEVEL_ORDER.length : index;
}

function familyFor(course) {
  return CORE_FAMILIES.find(family => course.id.startsWith(`${family}-`)) || null;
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

function readCurriculum(course, family) {
  const file = path.join(
    CURRICULUMS_DIR,
    course.lang,
    family,
    `${String(course.level || '').toUpperCase()}.json`
  );
  if (!fs.existsSync(file)) return null;
  const data = readJson(file);
  const lessons = [];
  for (const unit of data.units || []) {
    for (const lesson of unit.lessons || []) {
      if (lesson && typeof lesson === 'object') lessons.push(lesson);
    }
  }
  return {
    file: path.relative(ROOT, file).split(path.sep).join('/'),
    lessons
  };
}

function coursePlan(course) {
  const family = familyFor(course);
  const roadmap = readRoadmap(course.id);
  const curriculum = readCurriculum(course, family);
  const sequence = roadmap ? roadmap.sequence : [];
  const curriculumTitles = new Set(
    (curriculum ? curriculum.lessons : []).map(lesson => normalizeTitle(lesson.title))
  );
  const roadmapTitles = sequence.map(item => normalizeTitle(item.title));

  let available = 0;
  let planned = 0;
  let matched = 0;
  let availableUnmatched = 0;
  let plannedMatched = 0;
  let plannedUnmatched = 0;
  const roadmapOnly = [];
  const availableUnmatchedTitles = [];

  for (const item of sequence) {
    const title = normalizeTitle(item.title);
    const hasFile = Boolean(item.lessonFile)
      && fs.existsSync(path.resolve(ROOT, item.lessonFile));
    const isPlanned = ['planned', 'upcoming', 'todo'].includes(item.status);
    const isAvailable = hasFile && !isPlanned;
    const inCurriculum = curriculumTitles.has(title);

    if (isAvailable) available += 1;
    else planned += 1;
    if (inCurriculum) matched += 1;
    else roadmapOnly.push(item.title);
    if (isAvailable && !inCurriculum) {
      availableUnmatched += 1;
      availableUnmatchedTitles.push(item.title);
    }
    if (!isAvailable && inCurriculum) plannedMatched += 1;
    if (!isAvailable && !inCurriculum) plannedUnmatched += 1;
  }

  const roadmapTitleSet = new Set(roadmapTitles);
  const curriculumOnly = (curriculum ? curriculum.lessons : [])
    .filter(lesson => !roadmapTitleSet.has(normalizeTitle(lesson.title)))
    .map(lesson => lesson.title);

  let alignment = 'no-curriculum';
  if (curriculum) {
    if (roadmapOnly.length === 0 && curriculumOnly.length === 0
      && sequence.length === curriculum.lessons.length) {
      alignment = 'aligned';
    } else if (matched > 0) {
      alignment = 'partial';
    } else {
      alignment = 'mismatched';
    }
  }

  const hidden = course.status === 'not_yet_available';
  let state;
  if (hidden) state = 'hidden';
  else if (!roadmap) state = 'no-roadmap';
  else if (sequence.length === 0) state = 'empty';
  else if (available === sequence.length) state = 'complete';
  else if (available > 0) state = 'partial';
  else state = 'announced';

  let action;
  if (hidden) action = 'hidden';
  else if (!roadmap) action = 'add-roadmap';
  else if (!curriculum) action = 'write-curriculum';
  else if (state === 'complete') action = 'complete';
  else if (alignment === 'aligned') action = 'build';
  else action = 'align-then-build';

  return {
    courseId: course.id,
    title: course.title,
    language: course.lang,
    family,
    level: String(course.level || '').toLowerCase(),
    status: hidden ? 'hidden' : 'active',
    state,
    action,
    lessons: { available, planned, total: sequence.length },
    roadmap: roadmap ? roadmap.file : null,
    curriculum: curriculum ? {
      file: curriculum.file,
      lessons: curriculum.lessons.length
    } : null,
    alignment: {
      status: alignment,
      matched,
      roadmapOnly: roadmapOnly.length,
      curriculumOnly: curriculumOnly.length,
      availableUnmatched,
      plannedMatched,
      plannedUnmatched,
      roadmapOnlyTitles: roadmapOnly,
      curriculumOnlyTitles: curriculumOnly,
      availableUnmatchedTitles
    }
  };
}

function buildPlan() {
  const manifest = readManifest();
  const courses = manifest
    .filter(course => course.lang === 'en' && familyFor(course))
    .map(coursePlan)
    .sort((a, b) =>
      CORE_FAMILIES.indexOf(a.family) - CORE_FAMILIES.indexOf(b.family)
      || levelRank(a.level) - levelRank(b.level)
      || a.courseId.localeCompare(b.courseId)
    );

  const active = courses.filter(course => course.status === 'active');
  const buildQueue = active
    .filter(course => course.lessons.planned > 0)
    .sort((a, b) =>
      levelRank(a.level) - levelRank(b.level)
      || b.lessons.planned - a.lessons.planned
      || a.courseId.localeCompare(b.courseId)
    );

  return {
    generatedAt: new Date().toISOString().slice(0, 10),
    summary: {
      courses: courses.length,
      active: active.length,
      hidden: courses.length - active.length,
      complete: active.filter(course => course.state === 'complete').length,
      partial: active.filter(course => course.state === 'partial').length,
      announced: active.filter(course => course.state === 'announced').length,
      aligned: active.filter(course => course.alignment.status === 'aligned').length,
      needsAlignment: active.filter(course => course.alignment.status !== 'aligned').length,
      availableLessons: active.reduce((sum, course) => sum + course.lessons.available, 0),
      plannedLessons: active.reduce((sum, course) => sum + course.lessons.planned, 0),
      availableUnmatched: active.reduce((sum, course) => sum + course.alignment.availableUnmatched, 0)
    },
    courses,
    buildQueue
  };
}

function renderMarkdown(plan) {
  const lines = [];
  lines.push('# English completion plan');
  lines.push('');
  lines.push(`Generated by \`npm run audit:english\` on ${plan.generatedAt}. Do not edit by hand.`);
  lines.push('');
  lines.push('English only, six core families. Add-ons, practice tracks and the introductory diagnostic are excluded.');
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push(`- English core courses: **${plan.summary.courses}** (${plan.summary.active} active, ${plan.summary.hidden} hidden).`);
  lines.push(`- Complete: **${plan.summary.complete}**; partial: **${plan.summary.partial}**; announced: **${plan.summary.announced}**.`);
  lines.push(`- Available lessons: **${plan.summary.availableLessons}**; planned lessons: **${plan.summary.plannedLessons}**.`);
  lines.push(`- Aligned roadmap/curriculum pairs: **${plan.summary.aligned}**; needing alignment: **${plan.summary.needsAlignment}**.`);
  lines.push(`- Available files that do not match the curriculum: **${plan.summary.availableUnmatched}**.`);
  lines.push('');
  lines.push('## English core courses');
  lines.push('');
  lines.push('| Course | Family | Level | State | Lessons | Curriculum | Title match | Alignment | Action |');
  lines.push('| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |');
  for (const course of plan.courses) {
    const curriculum = course.curriculum ? course.curriculum.lessons : '—';
    const match = course.curriculum ? `${course.alignment.matched}/${course.lessons.total}` : '—';
    lines.push(`| ${course.courseId} | ${course.family} | ${course.level} | ${course.state} | ${course.lessons.available}/${course.lessons.total} | ${curriculum} | ${match} | ${course.alignment.status} | ${course.action} |`);
  }
  lines.push('');
  lines.push('## Alignment detail');
  lines.push('');
  lines.push('A title match is a normalised title that appears in both the roadmap and the curriculum. Available unmatched files are usually legacy content that is not part of the current curriculum.');
  lines.push('');
  lines.push('| Course | Roadmap only | Curriculum only | Available unmatched | Planned matched | Planned unmatched |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: |');
  for (const course of plan.courses.filter(course => course.alignment.status !== 'aligned')) {
    lines.push(`| ${course.courseId} | ${course.alignment.roadmapOnly} | ${course.alignment.curriculumOnly} | ${course.alignment.availableUnmatched} | ${course.alignment.plannedMatched} | ${course.alignment.plannedUnmatched} |`);
  }
  lines.push('');
  lines.push('## English build queue');
  lines.push('');
  lines.push('| Course | Level | Missing | Buildable now | Needs alignment | First action |');
  lines.push('| --- | --- | ---: | ---: | ---: | --- |');
  for (const course of plan.buildQueue) {
    lines.push(`| ${course.courseId} | ${course.level} | ${course.lessons.planned} | ${course.alignment.plannedMatched} | ${course.alignment.plannedUnmatched} | ${course.action} |`);
  }
  lines.push('');
  lines.push('## What the content says');
  lines.push('');
  const aligned = plan.courses.filter(course => course.alignment.status === 'aligned' && course.status === 'active');
  const misaligned = plan.courses.filter(course => course.alignment.status !== 'aligned' && course.status === 'active');
  lines.push(`- Aligned and active: ${aligned.map(course => course.courseId).join(', ') || 'none'}.`);
  lines.push(`- Active but needing alignment: ${misaligned.map(course => course.courseId).join(', ') || 'none'}.`);
  const hidden = plan.courses.filter(course => course.status === 'hidden');
  lines.push(`- Hidden English courses: ${hidden.map(course => course.courseId).join(', ') || 'none'}.`);
  lines.push('');
  lines.push('### Recommended order');
  lines.push('');
  const misalignedSpoken = plan.courses
    .filter(course => course.family === 'spoken' && course.status === 'active' && course.alignment.status !== 'aligned')
    .map(course => course.courseId);
  lines.push(`1. Align the remaining spoken roadmaps: ${misalignedSpoken.join(', ') || 'none'}. ${plan.summary.availableUnmatched} available files do not match the current curricula.`);
  if (plan.buildQueue.length) {
    lines.push(`2. Build in curriculum order: ${plan.buildQueue.map(course => `**${course.courseId}**`).join(', ')}.`);
    const ready = plan.buildQueue
      .filter(course => course.alignment.status === 'aligned')
      .map(course => course.courseId);
    if (ready.length) lines.push(`   Aligned and ready now: ${ready.join(', ')}.`);
  }
  lines.push('3. Resolve the duplicate English A2 general courses before publishing another A2 build.');
  lines.push('4. Publish English relocation only after at least one full level is built.');
  lines.push('');
  return lines.join('\n');
}

function comparable(plan) {
  const copy = JSON.parse(JSON.stringify(plan));
  delete copy.generatedAt;
  return JSON.stringify(copy, null, 2);
}

function main() {
  const plan = buildPlan();
  const markdown = renderMarkdown(plan);

  if (CHECK_MODE) {
    const problems = [];
    if (!fs.existsSync(OUTPUT_JSON)) {
      problems.push('data/english-course-plan.json is missing. Run npm run audit:english.');
    } else {
      const current = JSON.parse(fs.readFileSync(OUTPUT_JSON, 'utf8'));
      if (comparable(current) !== comparable(plan)) {
        problems.push('data/english-course-plan.json is stale. Run npm run audit:english.');
      }
    }
    if (!fs.existsSync(OUTPUT_MD)) {
      problems.push('docs/ENGLISH_COMPLETION_PLAN.md is missing. Run npm run audit:english.');
    } else if (fs.readFileSync(OUTPUT_MD, 'utf8') !== markdown + '\n') {
      problems.push('docs/ENGLISH_COMPLETION_PLAN.md is stale. Run npm run audit:english.');
    }
    if (problems.length) {
      console.error(problems.join('\n'));
      process.exit(1);
    }
    console.log('English completion plan matches the current manifest, roadmaps and curricula.');
    process.exit(0);
  }

  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(plan, null, 2) + '\n');
  fs.writeFileSync(OUTPUT_MD, markdown + '\n');
  console.log(`Wrote ${path.relative(ROOT, OUTPUT_JSON)} and ${path.relative(ROOT, OUTPUT_MD)}.`);
  console.log(`English core: ${plan.summary.complete} complete, ${plan.summary.partial} partial, ${plan.summary.plannedLessons} planned lessons.`);
}

if (require.main === module) main();

module.exports = { buildPlan, renderMarkdown };
