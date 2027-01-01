const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require('playwright-core')
const exe=process.platform==='win32'?{}:{executablePath:'/opt/pw-browsers/chromium'}
const W=1080,H=1920,FPS=30,film=process.argv[2],DUR=JSON.parse(fs.readFileSync(path.join(__dirname,film+'.json'),'utf8')).dur,N=Math.round(FPS*DUR)
const out=process.argv[3],ts=process.argv.slice(4).map(Number),pre=ts.length>0
const mini=pre&&ts[0]>=0,rw=mini?W>>1:W,rh=mini?H>>1:H,td=path.dirname(require.resolve('three')),jsm=path.join(td,'../examples/jsm')
const map={'/three.js':path.join(td,'three.module.js'),'/three.core.js':path.join(td,'three.core.js'),'/scene.js':path.join(__dirname,film+'.js'),'/base.js':path.join(__dirname,'base.js'),'/figuras.js':path.join(__dirname,'figuras.js'),'/cris.js':path.join(__dirname,'cris.js'),'/words.json':path.join(__dirname,film+'.json')}
const html='<!doctype html><script type="importmap">{"imports":{"three":"/three.js","three/addons/":"/addons/"}}</script><script type=module src=/scene.js></script>'
const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${rw}x${rh}`,'-r',String(FPS),'-i','pipe:0',
 '-vf','vflip,scale=out_color_matrix=bt709:out_range=tv','-an','-threads','6',
 ...(pre?['-strict','unofficial','-q:v','2',path.join(out,'f%02d.jpg')]:['-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','15','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-movflags','+faststart',out])],{stdio:['pipe','inherit','inherit']})
ff.stdin.on('error',e=>{console.error(e);bad=true;browser?.close()})
const ffDone=once(ff,'close').then(([c])=>{if(c){process.exitCode=1;bad=true;browser?.close();console.error('ffmpeg '+c)}})
let got=0,bad=false,browser,t0=Date.now(),[A,B]=(process.env.TRAMO||`0-${N}`).split('-').map(Number),total=pre?ts.length:B-A
const srv=http.createServer((req,res)=>{
 if(req.url==='/f'&&req.method==='POST'){
  let n=0;req.on('data',c=>{n+=c.length});req.pipe(ff.stdin,{end:false})
  req.on('end',()=>{if(n!==rw*rh*4){bad=true;res.statusCode=400}else if(++got%180===0||got===total)console.error(`frame ${got}/${total} (${((Date.now()-t0)/1e3).toFixed(1)}s)`);res.end()})
 }else if(map[req.url]||req.url.startsWith('/addons/')){
  res.setHeader('Content-Type','text/javascript');fs.createReadStream(map[req.url]||path.join(jsm,req.url.slice(8))).pipe(res)
 }else if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html)}else res.writeHead(204).end()
})
;(async()=>{
 srv.listen(0,'127.0.0.1');await once(srv,'listening')

 browser=await chromium.launch({...exe,headless:true,args:[
  '--headless=new','--js-flags=--expose-gc','--no-sandbox','--disable-gpu-sandbox','--disable-dev-shm-usage','--ignore-gpu-blocklist','--disable-gpu-watchdog',...(process.platform==='win32'?['--use-angle=vulkan','--enable-features=Vulkan']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const page=await browser.newPage({viewport:{width:rw,height:rh}})
 page.on('pageerror',e=>{console.error(e);bad=true;browser.close()})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text());bad=true;browser.close()}})
 await page.goto('http://127.0.0.1:'+srv.address().port)
 await page.waitForFunction(()=>typeof window.initFilm==='function',null,{timeout:60000})
 const list=pre?ts:Array.from({length:B-A},(_,i)=>(A+i)/FPS)
 await page.evaluate(async([w,h,frames])=>{
  const {draw,gl}=await window.initFilm(w,h),bufs=[new Uint8Array(w*h*4),new Uint8Array(w*h*4)]
  let req=Promise.resolve()
  for(let i=0;i<frames.length;i++){
   draw(frames[i]);const b=bufs[i&1];gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b)
   if(gl.isContextLost()||gl.getError())throw Error('WebGL err '+i)
   await req;req=fetch('/f',{method:'POST',body:new Blob([b])}).then(r=>{if(!r.ok)throw Error('pipe '+r.status)})
  }
  await req
 },[rw,rh,list])
 await browser.close();ff.stdin.end();await ffDone;srv.close();if(bad)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1;browser?.close();ff.stdin.destroy();ff.kill();srv.close()})
