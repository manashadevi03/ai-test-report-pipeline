// A tiny shop to test. It has two bugs on purpose, so the report has something to say.
// Start it with DEMO_BUGS=off to see the same tests pass.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 4173;
const bugs = process.env.DEMO_BUGS !== 'off';

http
  .createServer((req, res) => {
    if (req.url !== '/') {
      res.writeHead(404).end();
      return;
    }
    const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(page.replace('__BUGS__', String(bugs)));
  })
  .listen(PORT, () => console.log(`Demo shop on http://localhost:${PORT} (bugs: ${bugs ? 'on' : 'off'})`));
