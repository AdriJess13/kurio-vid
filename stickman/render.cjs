// Uso: node render.cjs escena.html salida.mp4 [fps=30] [ancho=1080] [alto=1920]
// La escena debe exponer su timeline de GSAP en window.__tl. El vídeo sale sin sonido.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
const [scene, out, fps = 30, w = 1080, h = 1920] = process.argv.slice(2);
if (!scene || !out) { console.error('Uso: node render.cjs escena.html salida.mp4 [fps] [ancho] [alto]'); process.exit(1); }
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stickman-'));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: +w, height: +h } });
    page.on('pageerror', e => console.error('Error en la escena:', e.message));
    await page.goto(pathToFileURL(path.resolve(scene)).href);
    const dur = await page.evaluate(() => { window.__tl.pause(); return window.__tl.duration(); });
    for (let i = 0; i < Math.round(dur * fps); i++) {
      // false: sin él, GSAP no ejecuta los onUpdate del rig y los muñecos no gesticulan.
      // Llaves: no devolver el timeline, o Playwright se cuelga serializándolo.
      await page.evaluate(t => { window.__tl.seek(t, false); }, i / fps);
      await page.screenshot({ path: path.join(dir, String(i).padStart(6, '0') + '.png') });
    }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(dir, '%06d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', out], { stdio: 'inherit' });
  } finally { await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
