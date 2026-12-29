const fs=require('node:fs'),http=require('node:http'),{spawn}=require('node:child_process'),{once}=require('node:events'),{chromium}=require('playwright')
const FPS=30,SEG=4,[dir,out,...a]=process.argv.slice(2),pre=!out.endsWith('.mp4')
const tl=fs.readFileSync(`${__dirname}/build/${dir}/tl.json`,'utf8'),{n:N,w:W,h:H}=JSON.parse(tl),k=+a[0]
const fr=pre?a.map(Number):Array.from({length:N},(_,i)=>i/FPS).slice(Math.floor(N*k/SEG),Math.floor(N*(k+1)/SEG))
const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',''+FPS,'-i','-',...(pre?['-vf','scale=iw/2:-2','-q:v','2',out+'/f%02d.jpg']:['-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','fast','-crf','17','-threads','2','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out])],{stdio:['pipe','inherit','inherit']})
const done=once(ff,'close');let got=0
const srv=http.createServer((q,r)=>{
  if(q.method==='POST'){let n=0;q.on('data',c=>n+=c.length);q.pipe(ff.stdin,{end:false});q.on('end',()=>{if(n!==W*H*4)r.statusCode=400;else if(++got%180===0||got===fr.length)console.error(`seg ${k} ${got}/${fr.length}`);r.end()})}
  else if(q.url==='/')r.setHeader('Content-Type','text/html'),r.end(`<meta charset=utf8><script>const TL=${tl}</script>${['lib.js',dir+'/shots.js','fin.js'].map(f=>`<script src=/${f}></script>`).join('')}`)
  else if(/^\/(lib|fin|\w+\/shots)\.js$|^\/lilita\.woff2$/.test(q.url))r.setHeader('Content-Type',q.url.endsWith('js')?'text/javascript;charset=utf-8':'font/woff2'),fs.createReadStream(__dirname+q.url).pipe(r)
  else r.writeHead(204).end()
})
;(async()=>{
  srv.listen(0,'127.0.0.1');await once(srv,'listening')
  const b=await chromium.launch({args:['--js-flags=--expose-gc']}),p=await b.newPage();let err
  p.on('pageerror',e=>{err=e})
  await p.goto('http://127.0.0.1:'+srv.address().port)
  if(err)throw err
  await p.evaluate(async fr=>{
    const {draw,c}=await initFilm();let q=Promise.resolve()
    for(let i=0;i<fr.length;i++){draw(fr[i]);const d=c.getImageData(0,0,TL.w,TL.h).data;await q;q=fetch('/f',{method:'POST',body:new Blob([d])}).then(r=>{if(!r.ok)throw Error('pipe')});if(i%16===15)gc()}
    await q
  },fr)
  await b.close();ff.stdin.end();const [c]=await done;srv.close();if(c||got!==fr.length)throw Error(`ffmpeg ${c}, ${got}/${fr.length}`)
})().catch(e=>{console.error(e);process.exit(1)})
