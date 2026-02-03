// run_a11y.js
// Simple static server + Puppeteer + axe-core runner
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 12345;
const root = process.cwd();

function contentType(file) {
  const ext = path.extname(file).toLowerCase();
  return {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png'
  }[ext] || 'application/octet-stream';
}

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(root, p.replace(/^\//, ''));
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': contentType(file) });
    res.end(data);
  });
});

server.listen(PORT, async () => {
  console.log(`Serving ${root} at http://localhost:${PORT}`);
  // run puppeteer + axe
  try {
    const puppeteer = require('puppeteer');
    const axePath = require.resolve('axe-core/axe.min.js');
    const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'networkidle0' });
    // inject axe
    const axeSource = await fs.promises.readFile(axePath, 'utf8');
    await page.addScriptTag({ content: axeSource });
    const results = await page.evaluate(async () => {
      return await axe.run();
    });
    console.log('Axe results:');
    console.log(JSON.stringify(results, null, 2));
    await browser.close();
  } catch (err) {
    console.error('Audit failed', err);
  } finally {
    server.close();
  }
});
