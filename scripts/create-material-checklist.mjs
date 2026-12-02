import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
function load(file) {
  const module = { exports: {} };
  new Function('exports', 'module', ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(module.exports, module);
  return module.exports;
}
const { curriculum } = load('src/curriculum.ts');
const { contributedMedia } = load('src/materials.ts');
const csv = rows => '\ufeff' + rows.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n';
function save(file, content) {
  if (existsSync(file) && !process.argv.includes('--force')) {
    console.log(`Preserved existing ${file}. Use --force only after backing up filled review data.`);
    return;
  }
  writeFileSync(file, content);
}
const expansions = {
  'A–Z fingerspelling': [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => `fingerspelling ${l}`),
  'numbers 0–20': Array.from({ length: 21 }, (_, n) => `number ${n}`),
  'numbers 21–100': Array.from({ length: 80 }, (_, n) => `number ${n + 21}`),
  'days of the week': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  'colors': ['black', 'white', 'red', 'blue', 'green', 'yellow', 'orange', 'pink', 'purple', 'brown', 'gray'],
};
const rows = [['Request ID', 'Stage', 'Unit', 'Material type', 'English concept or scene prompt', 'Supplied candidate files', 'Status', 'Image requirement', 'Reviewer notes']];
const seen = new Set();
let serial = 1;
for (const [stageIndex, stage] of curriculum.entries()) {
  for (const [unitIndex, unit] of stage.units.entries()) {
    for (const concept of unit.concepts) {
      for (const title of expansions[concept] || [concept]) {
        if (seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());
        const candidates = contributedMedia.filter(m => m.aliases.some(a => a.toLowerCase() === title.toLowerCase()) || m.concepts.includes(title.toLowerCase().replaceAll(' ', '-')));
        rows.push([`K-${String(serial++).padStart(3, '0')}`, stageIndex + 1, unit.title, 'Concept demonstration', title, candidates.map(m => m.filename).join('; '), candidates.length ? 'Supplied; review and permission pending' : 'Needed', 'Extract one reviewed poster; optional reviewed start/middle/end sequence', 'English prompt only. Educator may merge, split, rephrase or replace to reflect natural FSL.']);
      }
    }
    for (const lesson of unit.lessons) rows.push([`K-${String(serial++).padStart(3, '0')}`, stageIndex + 1, unit.title, 'Context clip', `${lesson}: ${unit.scene}`, '', 'Needed', 'One contextual still; can be extracted with permission', 'One natural FSL exchange for this lesson. Educator writes translation and questions.']);
    rows.push([`K-${String(serial++).padStart(3, '0')}`, stageIndex + 1, unit.title, unitIndex === 3 ? 'Stage assessment clip' : 'Checkpoint clip', unitIndex === 3 ? stage.assessment : `New take/signing context covering ${unit.title}`, '', 'Needed', 'No answer-revealing thumbnail in the assessment', 'Separate from teaching take. Approved comprehension/recall answer keys; production needs an educator rubric.']);
  }
}
save('docs/FSL_MATERIALS_SHOT_LIST.csv', csv(rows));
save('docs/FSL_SUPPLIED_MEDIA_REVIEW.csv', csv([
  ['ID', 'File', 'Filename-derived label', 'FSL meaning reviewed', 'Usage or variant notes', 'Segment start', 'Segment end', 'Performer credit', 'Contributor permission reference', 'FSL reviewer reference', 'Framing check', 'English translation', 'Filipino translation', 'Captions or VTT', 'Approved image times', 'Status'],
  ...contributedMedia.map(m => [m.id, m.filename, m.title, '', m.note || '', '', '', '', '', '', '', '', '', '', '', 'Awaiting review']),
]));
const concepts = rows.filter(row => row[3] === 'Concept demonstration');
console.log(JSON.stringify({ conceptRequests: concepts.length, suppliedConceptCandidates: concepts.filter(r => r[5]).length, contextClips: 80, checkpoints: 15, stageAssessments: 5, totalRequests: rows.length - 1 }));
