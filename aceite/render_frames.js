// Renders every frame of the piece to frames/video/f_XXXX.jpg (skips frames already on disk, so it can resume).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = path.join(__dirname, 'frames/video'); fs.mkdirSync(dir, { recursive: true });
  const samples = +(process.argv[2] || 3), fps = 30;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('[err]', e.message));
  await p.goto(`http://localhost:8765/render.html?samples=${samples}&map=2048&sw=5&sh=3`);
  await p.waitForFunction(() => window.ready, null, { timeout: 300000 });
  const n = Math.round((await p.evaluate(() => window.DURATION)) * fps);
  for (let i = 0; i < n; i++) {
    const f = path.join(dir, `f_${String(i).padStart(4, '0')}.jpg`);
    if (fs.existsSync(f)) continue;
    const t0 = Date.now();
    const data = await p.evaluate((t) => { seek(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, i / fps);
    fs.writeFileSync(f + '.tmp', Buffer.from(data.split(',')[1], 'base64')); fs.renameSync(f + '.tmp', f);
    console.log(i + 1, '/', n, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  await b.close(); console.log('DONE');
})();
