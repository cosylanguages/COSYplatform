#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ROADMAPS_DIR = path.join(ROOT, 'roadmaps');
const LEGACY_DIR = path.join(ROADMAPS_DIR, '_legacy');
const CURRICULUMS_DIR = path.join(ROOT, 'curriculums');
const LEVEL = String(
  (process.argv.find(arg => arg.startsWith('--level=')) || '').split('=')[1]
    || process.argv[process.argv.indexOf('--level') + 1]
    || ''
).toUpperCase();
const WRITE = process.argv.includes('--write');

if (!['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(LEVEL)) {
  console.error('Usage: node scripts/align-spoken-en-level.js --level A2 [--write]');
  process.exit(1);
}

const courseId = `spoken-en-${LEVEL.toLowerCase()}`;
const curriculumFile = path.join(CURRICULUMS_DIR, 'en', 'spoken', `${LEVEL}.json`);
const roadmapFile = path.join(ROADMAPS_DIR, `${courseId}.json`);
const legacyFile = path.join(LEGACY_DIR, `${courseId}.json`);

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function normalizeTitle(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'lesson';
}

if (!fs.existsSync(curriculumFile)) {
  console.error(`Missing curriculum: ${path.relative(ROOT, curriculumFile)}`);
  process.exit(1);
}
if (!fs.existsSync(roadmapFile)) {
  console.error(`Missing roadmap: ${path.relative(ROOT, roadmapFile)}`);
  process.exit(1);
}

const curriculum = readJson(curriculumFile);
const roadmap = readJson(roadmapFile);
const oldSequence = Array.isArray(roadmap.sequence) ? roadmap.sequence : [];
const existingByTitle = new Map();
for (const entry of oldSequence) {
  const key = normalizeTitle(entry.title);
  if (!existingByTitle.has(key)) existingByTitle.set(key, entry);
}

const usedIds = new Set();
const sequence = [];
let matched = 0;
let drafted = 0;
let planned = 0;

for (const [unitIndex, unit] of (curriculum.units || []).entries()) {
  for (const lesson of (unit.lessons || [])) {
    const title = lesson.title;
    const existing = existingByTitle.get(normalizeTitle(title));
    if (existing) matched += 1;

    let id = existing && existing.id ? existing.id : `en-spoken-${LEVEL.toLowerCase()}-${slugify(title)}`;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${existing && existing.id ? existing.id : `en-spoken-${LEVEL.toLowerCase()}-${slugify(title)}`}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    const file = existing && existing.lessonFile;
    const hasFile = Boolean(file) && fs.existsSync(path.resolve(ROOT, file));
    const status = hasFile && existing.status !== 'legacy' ? 'drafted' : 'planned';
    if (status === 'drafted') drafted += 1;
    else planned += 1;

    const entry = {
      lessonNumber: sequence.length + 1,
      id,
      title,
      module: unit.title || unit.unit || `Unit ${unitIndex + 1}`,
      section: unitIndex + 1,
      status,
      type: lesson.type || 'spoken',
      duration_minutes: lesson.duration_minutes || 60,
      speaking_percent: lesson.speaking_percent,
      curriculumUnit: unit.title || unit.unit,
      curriculumLesson: lesson.lesson
    };
    if (hasFile) entry.lessonFile = file;
    sequence.push(entry);
  }
}

const output = {
  curriculumId: courseId,
  title: roadmap.title || `Spoken English ${LEVEL}`,
  totalLessons: sequence.length,
  supportedDurations: roadmap.supportedDurations || [60],
  sequence
};

console.log(`Level ${LEVEL}: ${sequence.length} curriculum lessons, ${matched} title matches, ${drafted} drafted, ${planned} planned.`);
console.log(`Old roadmap entries moved to legacy: ${oldSequence.length}.`);

if (!WRITE) {
  console.log('Dry run. Add --write to replace the roadmap and preserve the old one under roadmaps/_legacy/.');
  process.exit(0);
}

fs.mkdirSync(LEGACY_DIR, { recursive: true });
if (!fs.existsSync(legacyFile)) {
  fs.writeFileSync(legacyFile, JSON.stringify(roadmap, null, 2) + '\n');
} else {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const stamped = path.join(LEGACY_DIR, `${courseId}.${stamp}.json`);
  fs.writeFileSync(stamped, JSON.stringify(roadmap, null, 2) + '\n');
  console.log(`Legacy roadmap already existed; wrote ${path.relative(ROOT, stamped)}.`);
}
fs.writeFileSync(roadmapFile, JSON.stringify(output, null, 2) + '\n');
console.log(`Wrote ${path.relative(ROOT, roadmapFile)}.`);
