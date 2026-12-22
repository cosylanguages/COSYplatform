#!/usr/bin/env node

/**
 * Content Integrity Checker
 * Verifies repository structural integrity, duplicate detection, roadmap sequence markers,
 * manifest file mapping, and orphan curriculum detection.
 */

const fs = require('fs');
const path = require('path');

let hasErrors = false;

function logError(checkName, message) {
  console.error(`❌ [${checkName}] ${message}`);
  hasErrors = true;
}

function logSuccess(checkName, message) {
  console.log(`✅ [${checkName}] ${message}`);
}

const ROOT_DIR = path.resolve(__dirname, '..');

// Helper to recursively find JSON files
function findJsonFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== '_archive' && file !== '_schema' && file !== '_out_of_scope') {
        findJsonFiles(fullPath, fileList);
      }
    } else if (file.endsWith('.json')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

// ---------------------------------------------------------------------------
// Check 1: Duplicate Curriculum & Roadmap Detection
// ---------------------------------------------------------------------------
function checkDuplicates() {
  console.log('\n🔍 Check 1: Duplicate Curriculum & Roadmap Detection...');
  let checkPassed = true;

  // 1a: Curriculum duplicates
  const currDir = path.join(ROOT_DIR, 'curriculums');
  const currFiles = findJsonFiles(currDir);
  const currMap = new Map();

  for (const filePath of currFiles) {
    const relPath = path.relative(currDir, filePath);
    const parts = relPath.split(path.sep);
    if (parts.length >= 3) {
      const lang = parts[0].toLowerCase();
      const track = parts[1].toLowerCase();
      const level = path.basename(parts[2], '.json').toLowerCase();
      const key = `${lang}:${track}:${level}`;

      if (!currMap.has(key)) currMap.set(key, []);
      currMap.get(key).push(relPath);
    }
  }

  for (const [key, files] of currMap.entries()) {
    if (files.length > 1) {
      logError('Check 1 (Duplicates)', `Multiple curriculum files for ${key}: ${files.join(', ')}`);
      checkPassed = false;
    }
  }

  // 1b: Roadmap duplicates
  const roadmapsDir = path.join(ROOT_DIR, 'roadmaps');
  const roadmapMap = new Map();

  if (fs.existsSync(roadmapsDir)) {
    const rmFiles = fs.readdirSync(roadmapsDir).filter(f => f.endsWith('.json'));

    for (const rmFile of rmFiles) {
      const slug = rmFile.replace(/\.json$/, '');
      let key;

      if (slug === 'introductory-english') {
        key = 'en:introductory:all';
      } else {
        const match = slug.match(/^([a-z-]+)-([a-z]{2})-([a-z0-9-]+)$/);
        if (match) {
          const track = match[1].toLowerCase();
          const lang = match[2].toLowerCase();
          const level = match[3].toLowerCase();
          key = `${lang}:${track}:${level}`;
        } else {
          key = `unknown:${slug}`;
        }
      }

      if (!roadmapMap.has(key)) roadmapMap.set(key, []);
      roadmapMap.get(key).push(rmFile);
    }

    for (const [key, files] of roadmapMap.entries()) {
      if (files.length > 1) {
        logError('Check 1 (Duplicates)', `Multiple roadmap files for ${key}: ${files.join(', ')}`);
        checkPassed = false;
      }
    }
  }

  if (checkPassed) {
    logSuccess('Check 1 (Duplicates)', 'No duplicate curriculums or roadmaps found.');
  }
}

// ---------------------------------------------------------------------------
// Check 2: Unresolved / Undeclared Roadmap Sequence Entries
// ---------------------------------------------------------------------------
function checkRoadmapSequenceEntries() {
  console.log('\n🔍 Check 2: Roadmap Sequence Entries Validation...');
  let checkPassed = true;
  const roadmapsDir = path.join(ROOT_DIR, 'roadmaps');

  if (fs.existsSync(roadmapsDir)) {
    const rmFiles = fs.readdirSync(roadmapsDir).filter(f => f.endsWith('.json'));

    for (const rmFile of rmFiles) {
      const fullPath = path.join(roadmapsDir, rmFile);
      try {
        const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        const sequence = data.sequence || [];

        sequence.forEach((entry, idx) => {
          const hasLessonFile = Boolean(entry.lessonFile && entry.lessonFile.trim());
          const isPlanned = entry.status === 'planned';

          if (!hasLessonFile && !isPlanned) {
            logError(
              'Check 2 (Roadmap Entries)',
              `In roadmaps/${rmFile} (entry #${idx + 1} "${entry.id || entry.title}"): missing "lessonFile" and no explicit "status": "planned" marker.`
            );
            checkPassed = false;
          }

          // A roadmap entry that names a deck which is not on disk sends the
          // learner to "This lesson could not be loaded", and nothing else in CI
          // resolves this path.
          if (hasLessonFile && !fs.existsSync(path.join(ROOT_DIR, entry.lessonFile.trim()))) {
            logError(
              'Check 2 (Roadmap Entries)',
              `In roadmaps/${rmFile} (entry #${idx + 1} "${entry.id || entry.title}"): lessonFile "${entry.lessonFile}" does not exist.`
            );
            checkPassed = false;
          }
        });
      } catch (err) {
        logError('Check 2 (Roadmap Entries)', `Failed to parse JSON in roadmaps/${rmFile}: ${err.message}`);
        checkPassed = false;
      }
    }
  }

  if (checkPassed) {
    logSuccess('Check 2 (Roadmap Entries)', 'All roadmap sequence entries are properly mapped or marked as planned.');
  }
}

// ---------------------------------------------------------------------------
// Check 3: FULL_MANIFEST Referenced Files Check
// ---------------------------------------------------------------------------
function parseFullManifest() {
  const authGuardPath = path.join(ROOT_DIR, 'shared', 'js', 'auth-guard.js');
  if (!fs.existsSync(authGuardPath)) {
    logError('Check 3 (Manifest)', 'shared/js/auth-guard.js does not exist.');
    return [];
  }

  const content = fs.readFileSync(authGuardPath, 'utf8');
  const startIdx = content.indexOf('window.CosyAuth.FULL_MANIFEST = [');
  if (startIdx === -1) {
    logError('Check 3 (Manifest)', 'Could not find FULL_MANIFEST in shared/js/auth-guard.js.');
    return [];
  }

  const bracketStart = content.indexOf('[', startIdx);
  const bracketEnd = content.indexOf('];', bracketStart);
  if (bracketEnd === -1) {
    logError('Check 3 (Manifest)', 'Could not locate end of FULL_MANIFEST array in shared/js/auth-guard.js.');
    return [];
  }

  const jsonStr = content.substring(bracketStart, bracketEnd + 1);
  try {
    return JSON.parse(jsonStr);
  } catch (err) {
    logError('Check 3 (Manifest)', `Failed to parse FULL_MANIFEST JSON: ${err.message}`);
    return [];
  }
}

function checkManifestFilesExist() {
  console.log('\n🔍 Check 3: FULL_MANIFEST Active Files Check...');
  let checkPassed = true;
  const manifest = parseFullManifest();

  for (const course of manifest) {
    const status = course.status || 'active';
    if (status === 'not_yet_available') {
      continue; // Explicitly marked as planned / coming soon
    }

    const courseId = course.id;
    const lang = course.lang ? course.lang.toLowerCase() : '';
    const track = course.track ? course.track.toLowerCase() : '';
    const levelUpper = course.level ? course.level.toUpperCase() : '';
    const levelLower = course.level ? course.level.toLowerCase() : '';

    const possiblePaths = [
      path.join(ROOT_DIR, 'roadmaps', `${courseId}.json`),
      path.join(ROOT_DIR, 'curriculums', lang, track, `${levelUpper}.json`),
      path.join(ROOT_DIR, 'curriculums', lang, track, `${levelLower}.json`)
    ];

    const fileExists = possiblePaths.some(p => fs.existsSync(p));

    if (!fileExists) {
      logError(
        'Check 3 (Manifest)',
        `Active manifest course "${courseId}" (${course.title}) has no corresponding roadmap or curriculum file on disk.`
      );
      checkPassed = false;
    }
  }

  if (checkPassed) {
    logSuccess('Check 3 (Manifest)', 'All active manifest courses have corresponding files on disk.');
  }
}

// ---------------------------------------------------------------------------
// Check 4: Orphan Curriculum Check
// ---------------------------------------------------------------------------
function checkOrphanCurriculums() {
  console.log('\n🔍 Check 4: Orphan Curriculum Check...');
  let checkPassed = true;
  const manifest = parseFullManifest();

  const manifestSet = new Set();
  for (const m of manifest) {
    const lang = m.lang ? m.lang.toLowerCase() : '';
    const track = m.track ? m.track.toLowerCase() : '';
    const levels = Array.isArray(m.levels) && m.levels.length
      ? m.levels
      : [m.level];
    for (const level of levels) {
      if (!level) continue;
      manifestSet.add(`${lang}:${track}:${level.toLowerCase()}`);
    }
  }

  const currDir = path.join(ROOT_DIR, 'curriculums');
  const currFiles = findJsonFiles(currDir);

  for (const filePath of currFiles) {
    const relPath = path.relative(currDir, filePath);
    const parts = relPath.split(path.sep);
    if (parts.length >= 3) {
      const lang = parts[0].toLowerCase();
      const track = parts[1].toLowerCase();
      const level = path.basename(parts[2], '.json').toLowerCase();
      const key = `${lang}:${track}:${level}`;

      if (!manifestSet.has(key)) {
        logError(
          'Check 4 (Orphan Curriculums)',
          `Curriculum file "${relPath}" (${key}) has no corresponding manifest entry in FULL_MANIFEST.`
        );
        checkPassed = false;
      }
    }
  }

  if (checkPassed) {
    logSuccess('Check 4 (Orphan Curriculums)', 'All curriculum files are tracked in FULL_MANIFEST.');
  }
}

// ---------------------------------------------------------------------------
// Check 5: Active Catalog Courses Must Have a Local Roadmap
// ---------------------------------------------------------------------------
function checkActiveCatalogRoadmaps() {
  console.log('\n🔍 Check 5: Active Catalog Roadmaps...');
  let checkPassed = true;
  const manifest = parseFullManifest();

  for (const course of manifest) {
    if (course.status === 'not_yet_available') continue;

    const roadmapPath = path.join(ROOT_DIR, 'roadmaps', `${course.id}.json`);
    if (!fs.existsSync(roadmapPath)) {
      logError(
        'Check 5 (Catalog Roadmaps)',
        `Active catalog course "${course.id}" has no roadmaps/${course.id}.json. ` +
        'The catalog fetches this file when a visitor opens the roadmap. ' +
        'Add the roadmap or mark the course "not_yet_available".'
      );
      checkPassed = false;
    }
  }

  if (checkPassed) {
    logSuccess('Check 5 (Catalog Roadmaps)', 'Every active catalog course has a roadmap file.');
  }
}

// ---------------------------------------------------------------------------
// Check 6: Every Lesson File Is Listed By A Roadmap
// ---------------------------------------------------------------------------
function checkOrphanLessonFiles() {
  console.log('\n🔍 Check 6: Lesson Files Listed By A Roadmap...');

  const referenced = new Set();
  const roadmapsDir = path.join(ROOT_DIR, 'roadmaps');
  for (const rmFile of fs.readdirSync(roadmapsDir).filter(f => f.endsWith('.json'))) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(roadmapsDir, rmFile), 'utf8'));
    } catch (err) {
      continue;
    }
    for (const entry of data.sequence || []) {
      const lessonFile = (entry.lessonFile || '').trim();
      if (lessonFile) referenced.add(lessonFile);
    }
  }

  const allowedPath = path.join(ROOT_DIR, 'scripts', 'data', 'orphan-lessons.json');
  let allowed = new Set();
  if (fs.existsSync(allowedPath)) {
    try {
      allowed = new Set((JSON.parse(fs.readFileSync(allowedPath, 'utf8')).allowed || []).map(e => e.path));
    } catch (err) {
      logError('Check 6 (Orphan Lessons)', `scripts/data/orphan-lessons.json does not parse: ${err.message}`);
      return;
    }
  }

  const lessonsDir = path.join(ROOT_DIR, 'lessons');
  const orphans = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '_media') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.(xml|json)$/i.test(entry.name) || entry.name === 'manifest.json') continue;
      const relative = path.relative(ROOT_DIR, full).split(path.sep).join('/');
      if (!referenced.has(relative) && !allowed.has(relative)) orphans.push(relative);
    }
  };
  if (fs.existsSync(lessonsDir)) walk(lessonsDir);

  if (orphans.length) {
    for (const orphan of orphans.sort()) {
      logError(
        'Check 6 (Orphan Lessons)',
        `${orphan} is not listed by any roadmap, so no learner can reach it. ` +
        'List it in a roadmap, or declare it in scripts/data/orphan-lessons.json with a reason.'
      );
    }
    return;
  }

  logSuccess('Check 6 (Orphan Lessons)', `Every lesson file is listed by a roadmap or declared (${allowed.size} declared).`);
}

// ---------------------------------------------------------------------------
// Main Runner
// ---------------------------------------------------------------------------
function main() {
  console.log('🏁 Running COSYplatform Content Integrity Checks...');

  checkDuplicates();
  checkRoadmapSequenceEntries();
  checkManifestFilesExist();
  checkOrphanCurriculums();
  checkActiveCatalogRoadmaps();
  checkOrphanLessonFiles();

  console.log('\n---------------------------------------------------');
  if (hasErrors) {
    console.error('❌ Content integrity checks failed! See errors above.');
    process.exit(1);
  } else {
    console.log('✨ All content integrity checks passed successfully!');
    process.exit(0);
  }
}

main();
