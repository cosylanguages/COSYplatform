const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const report = fs.readFileSync(path.join(root, 'docs', 'UNIT_SIZE.md'), 'utf8');

function courses() {
  const out = [];
  const curriculumRoot = path.join(root, 'curriculums');
  for (const lang of fs.readdirSync(curriculumRoot).sort()) {
    const base = path.join(curriculumRoot, lang);
    if (lang.startsWith('_') || !fs.statSync(base).isDirectory()) continue;
    for (const track of fs.readdirSync(base).sort()) {
      const trackDir = path.join(base, track);
      if (!fs.statSync(trackDir).isDirectory()) continue;
      for (const name of fs.readdirSync(trackDir).sort()) {
        if (!name.endsWith('.json') || !'ABC'.includes(name[0])) continue;
        const data = JSON.parse(fs.readFileSync(path.join(trackDir, name), 'utf8'));
        const units = (data.units || []).filter((u) => (u.lessons || []).length);
        if (!units.length) continue;
        out.push({
          course: `${track}-${lang}-${name.slice(0, -5).toLowerCase()}`,
          sizes: new Set(units.map((u) => u.lessons.length)),
          units: units.length,
        });
      }
    }
  }
  return out;
}

const measured = courses();
const mixed = measured.filter((c) => c.sizes.size > 1);
const single = measured.filter((c) => c.sizes.size === 1 && c.units === 1);

test('the report counts what the curricula currently contain', () => {
  assert.match(report, new RegExp(`courses measured: \\*\\*${measured.length}\\*\\*`));
  assert.match(report, new RegExp(`uniform: \\*\\*${measured.length - mixed.length - single.length}\\*\\*`));
  assert.match(report, new RegExp(`mixed: \\*\\*${mixed.length}\\*\\*`));
  assert.match(report, new RegExp(`one single unit: \\*\\*${single.length}\\*\\*`));
});

test('every course that mixes unit sizes is listed', () => {
  for (const course of mixed) {
    assert.ok(report.includes(`\`${course.course}\``), `${course.course} missing from docs/UNIT_SIZE.md`);
  }
});
