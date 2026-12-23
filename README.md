# AI test report pipeline

Runs a Playwright test suite, asks an AI agent in n8n why tests failed, and posts a short report to Slack.

```
Playwright tests -> results.json -> send-report.js -> n8n webhook -> AI agent -> Slack
```

If the AI service is down or gives a broken answer, the report still goes out with the raw errors.

## What the Slack report shows

- Counts of passed, failed, flaky and skipped tests. These come from the test run, never from the AI.
- For each failure: test name, file and line, likely cause and next step.
- A note that causes are AI suggestions to check before raising a bug.

A run with no failures skips the AI step, so it costs nothing.

## Run it

You need Node.js 24, a Slack workspace, and an API key for OpenAI or a service with an OpenAI-compatible API.

### 1. Tests

```
npm install
npx playwright install chromium
npm test
```

Expect **5 passed and 2 failed**. The demo shop has two bugs on purpose: the account never locks, and the coupon takes off 10 instead of 10 percent. To see all 7 pass, turn them off:

- Windows PowerShell: `$env:DEMO_BUGS="off"; npm test`
- macOS or Linux: `DEMO_BUGS=off npm test`

See what would be sent, without sending it: `npm run report:preview`

### 2. Slack

1. At api.slack.com/apps, create an app and give its bot the `chat:write` scope.
2. Install it to your workspace and copy the bot token (starts with `xoxb-`).
3. Create a channel called `#test-reports` and invite the bot to it.

### 3. n8n

1. Run `npx n8n` and open http://localhost:5678
2. Create a workflow and import `n8n/workflow.json` from the menu.
3. Add a credential to these three nodes:

| Node | Credential type | Value |
| --- | --- | --- |
| Receive report | Header Auth | Name `x-report-token`, value: a long random password you make up |
| AI model | OpenAI | Your API key. Then pick a model your account can use |
| Send to Slack | Bearer Auth | The Slack bot token |

4. For another channel, change `slackChannel` in the Settings node.
5. Publish the workflow.

### 4. Send a report

1. Copy `env.example` to `.env` and put the same random password in `N8N_WEBHOOK_TOKEN`.
2. Run `npm test`, then `npm run report`.

## Files

| Path | What it is |
| --- | --- |
| `demo-app/` | Small shop to test, with two bugs on purpose |
| `tests/` | Playwright tests and a page object |
| `scripts/parse-report.js` | Turns Playwright's report into a small payload and hides secrets |
| `scripts/send-report.js` | Sends the payload to n8n and checks Slack accepted it |
| `unit/` | Unit tests for the parser (`npm run test:unit`) |
| `n8n/workflow.json` | The n8n workflow, without any credentials |

## Limits

- Masking catches common patterns (passwords, tokens, emails). It can't catch everything, so don't log real customer data.
- It reads Playwright's JSON report only.
- The AI sees error messages, not screenshots or source code, so its causes are guesses.

Built with help from Claude (AI).
