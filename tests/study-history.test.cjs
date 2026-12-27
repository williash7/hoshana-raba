const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const memory = new Map();
const storage = {
  getItem: key => memory.has(key) ? memory.get(key) : null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: key => memory.delete(key),
};
const context = {
  console, Intl, Date, URL, encodeURIComponent, decodeURIComponent,
  setTimeout, clearTimeout, AbortController,
  localStorage: storage, sessionStorage: storage,
  matchMedia: () => ({matches: false}), screen: {width: 390, height: 844}, innerWidth: 390,
  document: {documentElement: {style: {setProperty() {}}, setAttribute() {}}},
};
context.window = context;
vm.createContext(context);
const source = fs.readFileSync(path.join(__dirname, '..', 'common.js'), 'utf8');
vm.runInContext(source + `
  globalThis.studyTest = {studySubjectOf, studyDueDate, recordStudyCompletion, studyLedger,
    wkSet, wkFrac, unitFrac, studyGaps, setStudyGap, markLessonLearned, resetLesson, tpFrac, tflKindDone, tflSetDone, tflPieceIds, tflWholeId};
`, context);
const api = context.studyTest;

assert.equal(api.studySubjectOf('dm:rambam3:2@2026-12-13'), 'rambam3');
assert.equal(api.studySubjectOf('tan:4'), 'tan');
assert.equal(api.studyDueDate('tan:3', '2026-12-13'), '2026-12-16');
assert.equal(api.studyDueDate('dm:rambam1:6', '2026-12-13'), '2026-12-19');

api.wkSet('chu:0@2020-01-05', 1, true);
let ledger = api.studyLedger();
assert.equal(ledger.events['chu:0@2020-01-05'].mode, 'makeup');

api.wkSet('tan:6@2099-01-04', 1, true);
ledger = api.studyLedger();
assert.equal(ledger.events['tan:6@2099-01-04'].mode, 'ontime');

api.wkSet('tan:6@2099-01-04', 0, true);
ledger = api.studyLedger();
assert.equal(ledger.events['tan:6@2099-01-04'], undefined);

const lesson = 'chu:2@2026-12-13';
const laterLesson = 'chu:3@2026-12-13';
api.wkSet(lesson, 1, true);
api.wkSet(laterLesson, 1, true);
const savedTrack = memory.get('track-v2');
const savedLedger = memory.get('study-history-v1');
api.setStudyGap(lesson, 'verse 3', .15);
api.setStudyGap(lesson, 'verse 8', .1);
assert.equal(api.unitFrac(lesson), .75);
assert.equal(api.unitFrac(laterLesson), 1);
assert.equal(api.wkFrac(lesson), 1);
assert.equal(memory.get('track-v2'), savedTrack);
assert.equal(memory.get('study-history-v1'), savedLedger);
api.setStudyGap(lesson, 'verse 3', 0);
assert.deepEqual(Object.keys(api.studyGaps(lesson)), ['verse 8']);
assert.equal(api.unitFrac(lesson), .9);
api.markLessonLearned(lesson);
assert.equal(api.unitFrac(lesson), 1);
assert.deepEqual(Object.keys(api.studyGaps(lesson)), []);
assert.equal(api.wkFrac('chu:0@2020-01-05'), 1);

const readerSource = fs.readFileSync(path.join(__dirname, '..', 'session.html'), 'utf8');
assert.match(readerSource, /await document\.fonts\.ready/);
assert.match(readerSource, /function confirmedRead\(/);
assert.match(readerSource, /getBoundingClientRect\(\)\.bottom<=edge\+1/);

const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const schedule = index.match(/^SCHED=(\{[^\r\n]+?\});/m);
assert.ok(schedule, 'the dashboard loads the Torah reading schedule');
const vayigashRanges = vm.runInContext(`
  SCHED=${schedule[1]};
  Array.from({length:7}, (_,d) => chumashFor(new Date(2026,11,13+d),false).refs[0].ref).join(',');
`, context);
assert.equal(vayigashRanges, [
  'Genesis 44:18-44:30', 'Genesis 44:31-45:7', 'Genesis 45:8-45:27',
  'Genesis 45:28-46:7', 'Genesis 46:8-46:27', 'Genesis 46:28-47:10', 'Genesis 47:11-47:27',
].join(','));
assert.equal(vm.runInContext('shnayimRefs(2,new Date(2026,11,19)).refs[0].ref', context), 'Genesis 45:8-45:27');
function sourceBetween(start, end) {
  const startAt = index.indexOf(start);
  const endAt = index.indexOf(end, startAt);
  assert.ok(startAt >= 0 && endAt > startAt);
  return index.slice(startAt, endAt);
}
vm.runInContext(`
  const today = new Date(2026, 11, 18, 12);
  const CURWK = '2026-12-13';
  const makeupTrack = u => studySubjectOf(u.id);
  const dirty = () => {};
  ${sourceBetween('const STUDY_POLICY_KEY=', 'function v2Icon(')}
  ${sourceBetween('function validStudyDate(', 'function makeupDateLink(')}
  globalThis.cutoffTest = {eligibleMakeups, setStudyTrackedFrom, validStudyDate, shiftStudyDate};
`, context);
const cutoff = context.cutoffTest;
assert.equal(cutoff.validStudyDate('2026-02-30'), false);
assert.equal(cutoff.validStudyDate('2026-12-19'), false);
assert.equal(cutoff.shiftStudyDate('2026-12-01', -1), '2026-11-30');
const lessons = [lesson, laterLesson, 'teh:5@2026-12-13'].map(id => ({id, wk: '2026-12-13'}));
assert.equal(cutoff.eligibleMakeups(lessons).length, 3);
const savedBeforeCutoff = new Map(memory);
assert.equal(cutoff.setStudyTrackedFrom('chu', '2026-12-16'), true);
assert.equal(cutoff.eligibleMakeups(lessons).map(u => u.id).join(','), lessons.slice(1).map(u => u.id).join(','));
for (const [key, value] of savedBeforeCutoff) assert.equal(memory.get(key), value, key);
assert.equal(cutoff.setStudyTrackedFrom('chu', ''), true);
assert.equal(cutoff.eligibleMakeups(lessons).length, 3);

{ // a paragraph of a prayer marked as not said yet re-opens the piece and the whole prayer
  api.tflSetDone('mincha', true);
  assert.equal(api.tflKindDone('mincha').f, 1);
  const piece = api.tflPieceIds('mincha').find(id => /m_amida/.test(id));
  api.setStudyGap(piece, 'x', .2);
  assert.equal(api.tpFrac(piece), .8);
  assert.ok(api.tflKindDone('mincha').f < 1);
  assert.ok(api.tpFrac(api.tflWholeId('mincha')) < 1);
  api.setStudyGap(piece, 'x', 0);
  assert.equal(api.tflKindDone('mincha').f, 1);
}
console.log('Study history tests passed');
