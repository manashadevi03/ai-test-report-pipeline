// Turns Playwright's large JSON report into the small payload n8n needs.
const MAX_ERROR = 1200;
const MAX_FAILURES = 20;

// Playwright adds colour codes meant for a terminal.
const stripColours = (text) => text.replace(/\u001b\[[0-9;]*m/g, '');

// Logs go to an outside AI service, so hide anything that looks like a secret or an email.
function maskSecrets(text) {
  return text
    .replace(/\bBearer\s+[\w.~+/=-]+/gi, 'Bearer [hidden]')
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, '[hidden token]')
    .replace(/\b(password|passwd|secret|token|api[_-]?key)(["']?\s*[:=]\s*["']?)[^\s"',;]+/gi, '$1$2[hidden]')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[hidden email]');
}

function clean(text) {
  const safe = maskSecrets(stripColours(text || 'No error message')).trim();
  return safe.length > MAX_ERROR ? `${safe.slice(0, MAX_ERROR)}...` : safe;
}

// Suites can sit inside suites, so walk down until there are none left.
function collectSpecs(suites = [], parents = []) {
  return suites.flatMap((suite) => {
    const path = suite.title && suite.title !== suite.file ? [...parents, suite.title] : parents;
    const own = (suite.specs || []).map((spec) => ({ spec, path }));
    return [...own, ...collectSpecs(suite.suites, path)];
  });
}

function parseReport(report, project = 'Demo shop') {
  const totals = { total: 0, passed: 0, failed: 0, flaky: 0, skipped: 0 };
  const bucket = { expected: 'passed', unexpected: 'failed', flaky: 'flaky', skipped: 'skipped' };
  const failures = [];

  for (const { spec, path } of collectSpecs(report.suites)) {
    for (const test of spec.tests) {
      totals.total++;
      totals[bucket[test.status]]++;
      if (test.status !== 'unexpected') continue;
      const last = test.results[test.results.length - 1] || {};
      failures.push({
        id: `F${failures.length + 1}`,
        title: maskSecrets([...path, spec.title].join(' > ')),
        location: `${spec.file}:${spec.line}`,
        attempts: test.results.length,
        error: clean(last.error && last.error.message),
      });
    }
  }

  // A crash before any test runs (bad config, syntax error) lands here, not in the suites.
  const runErrors = (report.errors || []).slice(0, 5).map((e) => clean(e.message));

  return {
    project,
    startedAt: report.stats && report.stats.startTime,
    durationSeconds: Math.round(((report.stats && report.stats.duration) || 0) / 100) / 10,
    totals,
    failures: failures.slice(0, MAX_FAILURES),
    failuresNotShown: Math.max(0, failures.length - MAX_FAILURES),
    runErrors,
  };
}

module.exports = { parseReport, maskSecrets };
