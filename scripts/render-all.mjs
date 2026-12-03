// Renders every composition to out/<id>.mp4.
// Usage: npm run render:all [-- <id> ...]   (env CHROME=/path/to/chrome, GL=swangle|angle)
import {execFileSync} from 'node:child_process';

const ALL = ['00-Base', '01-PixelArt', '02-ChalkBoard', '03-GlowSketch', '04-PS2', '05-ComicArt', '06-FlatVector', '07-MinimalLine', '08-CGIMotion', '09-LegoStyle', '10-Explainer3D'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const extra = [];
if (process.env.CHROME) extra.push(`--browser-executable=${process.env.CHROME}`);
extra.push(`--gl=${process.env.GL ?? 'angle'}`);

for (const id of ids) {
  console.log(`\n=== ${id}`);
  execFileSync('npx', ['remotion', 'render', 'src/index.ts', id, `out/${id}.mp4`, '--codec=h264', '--crf=18', ...extra], {stdio: 'inherit'});
}
