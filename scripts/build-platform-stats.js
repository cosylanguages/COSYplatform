#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const AUTH_GUARD = path.join(ROOT, 'shared', 'js', 'auth-guard.js');
const ROADMAPS_DIR = path.join(ROOT, 'roadmaps');
const LESSONS_DIR = path.join(ROOT, 'lessons');
const OUTPUT = path.join(ROOT, 'data', 'platform-stats.json');
const CHECK_MODE = process.argv.includes('--check');
const CORE_PREFIXES = ['general-', 'spoken-', 'exam-', 'professional-', 'travelling-', 'relocation-'];
const NON_COURSE_PREFIXES = [
  'introductory-',
  'vocabulary-',
  'phrasal-verbs-',
  'grammar-',
  'pronunciation-',
  'cinema-',
  'discussion-'
];

function isCoreCourse(course) {
  if (!course) return false;
  if (NON_COURSE_PREFIXES.some(prefix => course.id.startsWith(prefix))) return false;
  return CORE_PREFIXES.some(prefix => course.id.startsWith(prefix));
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

function walkFiles(dir, extension, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, extension, out);
    else if (path.extname(entry.name).toLowerCase() === extension) out.push(full);
  }
  return out;
}

function lessonFilesOnDisk() {
  return [
    ...walkFiles(LESSONS_DIR, '.json'),
    ...walkFiles(LESSONS_DIR, '.xml')
  ].filter(file => path.basename(file) !== 'manifest.json');
}

function relative(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function buildStats() {
  const manifest = readManifest();
  const manifestById = new Map(manifest.map(course => [course.id, course]));
  const active = new Map(
    manifest
      .filter(course => course.status !== 'not_yet_available')
      .map(course => [course.id, course])
  );
  const activeCore = [...active.values()].filter(isCoreCourse);
  const activeTracks = [...active.values()].filter(course => !isCoreCourse(course));

  const roadmapFiles = fs.readdirSync(ROADMAPS_DIR).filter(file => file.endsWith('.json'));
  const referencedLessons = new Set();
  const courseProgress = new Map();
  let totalLessons = 0;
  let availableLessons = 0;
  let plannedLessons = 0;
  let hiddenLessons = 0;
  let unlistedLessons = 0;
  let coreTotal = 0;
  let coreAvailable = 0;
  let corePlanned = 0;
  let coreHidden = 0;
  let addOnTotal = 0;
  let addOnAvailable = 0;
  let addOnPlanned = 0;
  let addOnHidden = 0;
  let unlistedTotal = 0;

  for (const file of roadmapFiles) {
    const courseId = path.basename(file, '.json');
    const course = manifestById.get(courseId);
    const core = isCoreCourse(course);
    const roadmap = JSON.parse(fs.readFileSync(path.join(ROADMAPS_DIR, file), 'utf8'));
    const sequence = Array.isArray(roadmap.sequence) ? roadmap.sequence : [];
    const isActive = active.has(courseId);
    totalLessons += sequence.length;
    if (!course) unlistedTotal += sequence.length;
    else if (core) coreTotal += sequence.length;
    else addOnTotal += sequence.length;

    if (isActive) {
      courseProgress.set(courseId, { core, available: 0, total: sequence.length });
    } else if (!course) {
      unlistedLessons += sequence.length;
    } else {
      hiddenLessons += sequence.length;
      if (core) coreHidden += sequence.length;
      else addOnHidden += sequence.length;
    }

    for (const item of sequence) {
      if (item.lessonFile) referencedLessons.add(item.lessonFile);
      if (!isActive) continue;
      const hasFile = Boolean(item.lessonFile)
        && fs.existsSync(path.resolve(ROOT, item.lessonFile));
      const isPlanned = ['planned', 'upcoming', 'todo'].includes(item.status);
      if (hasFile && !isPlanned) {
        availableLessons += 1;
        if (core) coreAvailable += 1;
        else addOnAvailable += 1;
        courseProgress.get(courseId).available += 1;
      } else {
        plannedLessons += 1;
        if (core) corePlanned += 1;
        else addOnPlanned += 1;
      }
    }
  }

  function summarizeProgress(core) {
    let complete = 0;
    let partial = 0;
    let empty = 0;
    let withRoadmap = 0;
    for (const progress of courseProgress.values()) {
      if (progress.core !== core) continue;
      withRoadmap += 1;
      if (progress.total === 0 || progress.available === 0) empty += 1;
      else if (progress.available === progress.total) complete += 1;
      else partial += 1;
    }
    return { complete, partial, empty, withRoadmap };
  }

  const coreProgress = summarizeProgress(true);
  const trackProgress = summarizeProgress(false);
  const hiddenCore = manifest
    .filter(course => course.status === 'not_yet_available' && isCoreCourse(course)).length;
  const hiddenTracks = manifest
    .filter(course => course.status === 'not_yet_available' && !isCoreCourse(course)).length;

  const diskFiles = lessonFilesOnDisk();
  const unlinked = diskFiles.filter(file => !referencedLessons.has(relative(file)));
  const languages = [...new Set(manifest.map(course => course.lang).filter(Boolean))].sort();
  const coreLanguages = [...new Set(activeCore.map(course => course.lang).filter(Boolean))].sort();
  const trackLanguages = [...new Set(activeTracks.map(course => course.lang).filter(Boolean))].sort();

  return {
    languages: {
      total: languages.length,
      withAvailableCourse: coreLanguages.length,
      withCoreCourse: coreLanguages.length,
      withTrack: trackLanguages.length,
      codes: coreLanguages,
      trackCodes: trackLanguages
    },
    courses: {
      available: activeCore.length,
      complete: coreProgress.complete,
      partial: coreProgress.partial,
      empty: coreProgress.empty,
      withoutRoadmap: activeCore.length - coreProgress.withRoadmap,
      hidden: hiddenCore,
      total: activeCore.length + hiddenCore
    },
    tracks: {
      available: activeTracks.length,
      complete: trackProgress.complete,
      partial: trackProgress.partial,
      empty: trackProgress.empty,
      withoutRoadmap: activeTracks.length - trackProgress.withRoadmap,
      hidden: hiddenTracks,
      total: activeTracks.length + hiddenTracks
    },
    lessons: {
      available: availableLessons,
      coreAvailable,
      addOnAvailable,
      planned: plannedLessons,
      corePlanned,
      addOnPlanned,
      hidden: hiddenLessons,
      coreHidden,
      addOnHidden,
      unlisted: unlistedLessons,
      total: totalLessons,
      coreTotal,
      addOnTotal,
      unlistedTotal
    },
    manifestEntries: manifest.length,
    lessonFilesOnDisk: diskFiles.length,
    unlinkedLessonFiles: unlinked.length,
    generatedAt: new Date().toISOString().slice(0, 10)
  };
}

function comparable(stats) {
  const copy = JSON.parse(JSON.stringify(stats));
  delete copy.generatedAt;
  return JSON.stringify(copy, null, 2);
}

function main() {
  const stats = buildStats();

  if (CHECK_MODE) {
    if (!fs.existsSync(OUTPUT)) {
      console.error('data/platform-stats.json is missing. Run npm run stats:build.');
      process.exit(1);
    }
    const current = JSON.parse(fs.readFileSync(OUTPUT, 'utf8'));
    if (comparable(current) !== comparable(stats)) {
      console.error('data/platform-stats.json is stale. Run npm run stats:build and commit the result.');
      console.error('\nExpected:\n' + comparable(stats));
      console.error('\nActual:\n' + comparable(current));
      process.exit(1);
    }
    console.log('data/platform-stats.json matches the current manifest, roadmaps and lesson files.');
    process.exit(0);
  }

  fs.writeFileSync(OUTPUT, JSON.stringify(stats, null, 2) + '\n');
  console.log(`Wrote ${path.relative(ROOT, OUTPUT)}: ${stats.courses.available}/${stats.courses.total} core courses ` +
    `(${stats.courses.complete} complete, ${stats.courses.partial} partial, ${stats.courses.empty} empty, ` +
    `${stats.courses.withoutRoadmap} without roadmap), ` +
    `${stats.tracks.available}/${stats.tracks.total} add-on/diagnostic tracks, ` +
    `${stats.lessons.available}/${stats.lessons.total} lessons available ` +
    `(${stats.lessons.planned} planned, ${stats.lessons.hidden} hidden, ${stats.lessons.unlisted} unlisted), ` +
    `${stats.lessonFilesOnDisk} lesson files.`);
}

if (require.main === module) main();

module.exports = { buildStats };
