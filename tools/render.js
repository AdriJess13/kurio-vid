// Render a video: node tools/render.js videos/<slug> [--preview t1,t2,...]
// Drives tools/scene.html frame by frame in headless Chromium and pipes the
// frames into ffmpeg together with build/voice.wav.
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

(async () => {
  const vdir = path.resolve(process.argv[2]);
  const pi = process.argv.indexOf("--preview");
  const tl = JSON.parse(fs.readFileSync(path.join(vdir, "build/timeline.json"), "utf8"));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.resolve(__dirname, "scene.html"));
  await page.evaluate(t => window.setup(t), tl);
  await page.evaluate(() => document.fonts.load('80px Lucky').then(() => document.fonts.load('900 60px Nun')));

  if (pi > 0) {
    const times = process.argv[pi + 1].split(",").map(Number);
    fs.mkdirSync(path.join(vdir, "build/preview"), { recursive: true });
    for (const t of times) {
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: path.join(vdir, `build/preview/t${t.toFixed(1)}.png`) });
    }
    await browser.close();
    return;
  }

  const out = path.join(vdir, "out");
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, `${path.basename(vdir)}.mp4`);
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y",
    "-f", "image2pipe", "-framerate", String(tl.fps), "-c:v", "mjpeg", "-i", "-",
    "-i", path.join(vdir, "build/voice.wav"),
    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
    "-shortest", "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] });

  const n = Math.ceil(tl.duration * tl.fps);
  for (let f = 0; f < n; f++) {
    await page.evaluate(t => window.render(t), f / tl.fps);
    const buf = await page.screenshot({ type: "jpeg", quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
    if (f % 150 === 0) console.log(`frame ${f}/${n}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on("close", r));
  await browser.close();
  console.log("done:", file);
})();
