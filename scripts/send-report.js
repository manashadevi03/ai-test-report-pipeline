const fs = require('node:fs');
const path = require('node:path');
const { parseReport } = require('./parse-report');

const file = path.join(__dirname, '..', 'test-results', 'results.json');

async function main() {
  if (!fs.existsSync(file)) throw new Error('No results found. Run "npm test" first.');
  const payload = parseReport(JSON.parse(fs.readFileSync(file, 'utf8')), process.env.PROJECT_NAME);

  if (process.argv.includes('--preview')) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const { N8N_WEBHOOK_URL, N8N_WEBHOOK_TOKEN } = process.env;
  if (!N8N_WEBHOOK_URL || !N8N_WEBHOOK_TOKEN) {
    throw new Error('Set N8N_WEBHOOK_URL and N8N_WEBHOOK_TOKEN in your .env file.');
  }

  const res = await fetch(N8N_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-report-token': N8N_WEBHOOK_TOKEN },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(90_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`n8n answered ${res.status}: ${text.slice(0, 300)}`);

  // Slack answers 200 even when it refuses a message, so check what the workflow says.
  let answer = {};
  try { answer = JSON.parse(text); } catch { /* handled below */ }
  if (!answer.sent) throw new Error(`Slack did not accept the report: ${answer.error || text.slice(0, 300)}`);
  console.log(`Report sent to Slack. AI summary used: ${answer.aiUsed ? 'yes' : 'no'}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
