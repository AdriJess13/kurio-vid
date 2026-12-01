const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+__dirname+'/scenes.html');await p.evaluate(()=>document.fonts.ready);
fs.mkdirSync(__dirname+'/fr',{recursive:true});
const N=+process.argv[2]||60;
for(let s=0;s<8;s++)for(let f=0;f<N;f++){await p.evaluate(([s,t])=>show(s,t),[s,f/30]);
 await p.screenshot({path:`${__dirname}/fr/s${s}_${String(f).padStart(3,'0')}.jpg`,type:'jpeg',quality:92})}
await b.close()})();
