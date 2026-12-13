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
  globalThis.studyTest = {studySubjectOf, studyDueDate, recordStudyCompletion, studyLedger, wkSet};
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

console.log('Study history tests passed');
