const test = require('node:test');
const assert = require('node:assert/strict');
const { parseReport, maskSecrets } = require('../scripts/parse-report');

const spec = (title, status, message, runs = 1) => ({
  title, file: 'a.spec.js', line: 5,
  tests: [{ status, results: Array.from({ length: runs }, () => ({ error: message ? { message } : undefined })) }],
});
const report = (specs, extra = {}) => ({
  stats: { startTime: '2026-01-01T00:00:00.000Z', duration: 1234 },
  suites: [{ title: 'a.spec.js', file: 'a.spec.js', suites: [{ title: 'Login', file: 'a.spec.js', specs }] }],
  ...extra,
});

test('counts each kind of result', () => {
  const { totals } = parseReport(report([spec('a', 'expected'), spec('b', 'unexpected', 'x'), spec('c', 'flaky'), spec('d', 'skipped')]));
  assert.deepEqual(totals, { total: 4, passed: 1, failed: 1, flaky: 1, skipped: 1 });
});

test('describes a failure and removes terminal colours', () => {
  const { failures } = parseReport(report([spec('locks', 'unexpected', '\u001b[31mExpected\u001b[39m locked', 2)]));
  assert.deepEqual(failures, [{ id: 'F1', title: 'Login > locks', location: 'a.spec.js:5', attempts: 2, error: 'Expected locked' }]);
});

test('hides secrets and emails', () => {
  const out = maskSecrets('password: hunter2 token="abc123" Authorization: Bearer xyz.789 mail a.b@test.com');
  for (const leaked of ['hunter2', 'abc123', 'xyz.789', 'a.b@test.com']) assert.ok(!out.includes(leaked), leaked);
});

test('cuts very long errors and long failure lists', () => {
  const many = Array.from({ length: 25 }, (_, i) => spec(`t${i}`, 'unexpected', 'x'.repeat(5000)));
  const out = parseReport(report(many));
  assert.equal(out.failures.length, 20);
  assert.equal(out.failuresNotShown, 5);
  assert.ok(out.failures[0].error.length < 1300);
});

test('reports a crash before any test ran', () => {
  const out = parseReport({ stats: {}, suites: [], errors: [{ message: 'SyntaxError: bad config' }] });
  assert.equal(out.totals.total, 0);
  assert.deepEqual(out.runErrors, ['SyntaxError: bad config']);
});
