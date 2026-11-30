// node render.js frames <samples> <from> <to> <dir>   -> dir/f00000.jpg ...
// node render.js audio <out.wav>                       -> offline sound render
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const [mode, ...a] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 2100 } });
  p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/build/*', (r) => r.fulfill({ path: path.join(__dirname, 'vendor', path.basename(new URL(r.request().url()).pathname)), contentType: 'text/javascript' }));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: "@font-face{font-family:'Oswald';font-weight:200 700;src:url(https://fonts.gstatic.com/local-oswald.woff2) format('woff2');}" }));
  await p.route('https://fonts.gstatic.com/**', (r) => r.fulfill({ path: path.join(__dirname, 'vendor/oswald.woff2'), contentType: 'font/woff2' }));
  await p.goto('file://' + path.join(__dirname, process.env.PAGE || 'index.html') + '?render&samples=' + (mode === 'frames' ? a[0] : 4));
  await p.waitForFunction(() => window.ready, null, { timeout: 300000 });
  if (mode === 'audio') {
    const { b64, sr, frames, peak } = await p.evaluate(async () => {
      const r = await SOUND.renderOffline((k) => style.sound(k), DURATION, 48000, { voiceover: false });
      const pcm = new Int16Array(r.inter.length); for (let i = 0; i < pcm.length; i++) pcm[i] = Math.max(-1, Math.min(1, r.inter[i])) * 32767;
      let s = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return { b64: btoa(s), sr: r.sr, frames: r.frames, peak: r.peak };
    });
    const data = Buffer.from(b64, 'base64'), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
    h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
    fs.writeFileSync(a[0], Buffer.concat([h, data])); console.log('audio', frames, 'peak', peak.toFixed(3));
  } else {
    const [samples, from, to, dir] = a; fs.mkdirSync(dir, { recursive: true });
    for (let i = +from; i < +to; i++) {
      const out = path.join(dir, 'f' + String(i).padStart(5, '0') + '.jpg'); if (fs.existsSync(out)) continue;
      const t0 = Date.now();
      const d = await p.evaluate(([t, n]) => { window.seek(t, n); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, [i / 30, +samples]);
      fs.writeFileSync(out + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(out + '.tmp', out);
      console.log('frame', i, Date.now() - t0, 'ms');
    }
  }
  await b.close();
})();
