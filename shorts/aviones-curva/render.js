const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const root = __dirname;
const srv = http.createServer((req,res)=>{ const p=path.join(root,decodeURIComponent(req.url.split('?')[0])); fs.readFile(p,(e,d)=>{ if(e){res.writeHead(404);return res.end();} const ext=path.extname(p); res.writeHead(200,{'Content-Type':ext==='.html'?'text/html':ext==='.js'?'text/javascript':'application/json'}); res.end(d);});}).listen(8765);
(async()=>{
  const mode = process.argv[2]||'preview';
  const b = await chromium.launch(); const pg = await b.newPage({viewport:{width:1080,height:1920}});
  pg.on('console', m=>console.log('console:', m.text())); pg.on('pageerror', e=>console.log('ERR', e.message));
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForFunction('window.READY===true',{timeout:60000});
  if(mode==='preview'){
    const ts = process.argv.slice(3).map(Number);
    for(const t of ts){ await pg.evaluate(t=>renderAt(t), t); await pg.locator('canvas').screenshot({path:`prev_${t}.png`}); }
  } else {
    const fps=30, dur=Math.ceil(JSON.parse(fs.readFileSync('timing.json')).words.slice(-1)[0].e + 1.0), N=Math.round(fps*dur);
    const ff = spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-i','voz_final.wav','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-af','apad','-t',String(dur),'-movflags','+faststart','short_aviones.mp4'],{stdio:['pipe','inherit','inherit']});
    for(let i=0;i<N;i++){
      const data = await pg.evaluate(t=>{ renderAt(t); return document.getElementById('c').toDataURL('image/jpeg',0.92); }, i/fps);
      ff.stdin.write(Buffer.from(data.split(',')[1],'base64'));
      if(i%150===0) console.log('frame',i,'/',N);
    }
    ff.stdin.end(); await new Promise(r=>ff.on('close',r));
  }
  await b.close(); srv.close();
})();
