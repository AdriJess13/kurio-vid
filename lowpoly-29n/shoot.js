// node shoot.js <samples> <out-prefix> t1 t2 ...   -> renders stills as JPG
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const [samples, prefix, ...times] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1200 } });
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 300)); });
  p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/build/*', (r) => r.fulfill({ path: path.join(__dirname, 'vendor', path.basename(new URL(r.request().url()).pathname)), contentType: 'text/javascript' }));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: "@font-face{font-family:'Oswald';font-weight:200 700;src:url(https://fonts.gstatic.com/local-oswald.woff2) format('woff2');}" }));
  await p.route('https://fonts.gstatic.com/**', (r) => r.fulfill({ path: path.join(__dirname, 'vendor/oswald.woff2'), contentType: 'font/woff2' }));
  await p.goto('file://' + path.join(__dirname, process.env.PAGE || 'index.html') + '?render&samples=' + samples);
  await p.waitForFunction(() => window.ready, null, { timeout: 300000 });
  for (const t of times) {
    const t0 = Date.now();
    const data = await p.evaluate(([t, n]) => { window.seek(+t, +n); return document.getElementById('c').toDataURL('image/jpeg', 0.9); }, [t, samples]);
    fs.writeFileSync(`${prefix}${t}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
    console.log('t', t, (Date.now() - t0) + 'ms');
  }
  await b.close();
})();
