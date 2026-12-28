import * as T from 'three'
const {sin,cos,PI,min,max,floor,abs,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a)),pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u)
const hash=i=>{const v=sin(i*127.1+3.7)*43758.5;return v-floor(v)}
const WORDS=`Te 0.00 0.14 N|despiertas 0.20 0.83 N|en 0.89 0.93 N|un 1.02 1.07 N|faro, 1.12 1.53 N|en 1.61 1.71 N|mitad 1.78 2.05 N|del 2.07 2.20 N|mar. 2.27 2.78 N|No 3.05 3.21 N|hay 3.24 3.36 N|barca. 3.41 3.89 N|No 4.33 4.46 N|hay 4.50 4.59 N|salida. 4.64 5.37 N|Solo 5.61 5.93 N|él, 5.99 6.30 N|que 6.51 6.62 N|tampoco 6.67 7.15 N|recuerda 7.24 7.67 N|nada. 7.72 8.30 N|Y 8.67 8.76 N|una 8.84 8.97 N|nota: 9.03 9.43 N|«No 9.48 9.84 N|apaguéis 9.88 10.40 N|la 10.47 10.54 N|luz». 10.60 11.16 N|A 11.57 11.64 N|lo 11.71 11.78 N|lejos 11.82 12.12 N|aparece 12.19 12.54 N|un 12.57 12.63 N|barco. 12.69 13.14 N|¡Estáis 13.35 13.96 N|salvados! 13.99 14.88 N|Le 15.16 15.32 N|hacéis 15.35 15.71 N|señales 15.73 16.21 N|con 16.27 16.39 N|la 16.43 16.48 N|luz. 16.52 16.93 N|Y 17.36 17.46 N|viene 17.54 17.80 N|directo 17.85 18.25 N|hacia 18.29 18.48 N|vosotros. 18.52 19.35 N|Pero 19.67 19.92 N|desde 19.97 20.17 N|el 20.19 20.26 N|barco 20.31 20.66 N|no 20.71 20.80 N|saludan. 20.86 21.46 N|Gritan. 21.78 22.57 N|¡Apagad 22.80 23.24 L|la 23.29 23.35 L|luz! 23.37 23.96 L|Demasiado 24.33 25.07 N|tarde. 25.15 25.87 N|El 26.19 26.36 N|barco 26.44 26.81 N|desaparece. 26.87 27.60 N|De 27.97 28.09 N|un 28.18 28.33 N|solo 28.42 28.67 N|bocado. 28.71 29.42 N|Entonces 29.92 30.49 N|miras 30.54 30.75 N|hacia 30.79 31.00 N|abajo. 31.02 31.62 N|El 31.95 32.12 N|faro 32.21 32.52 N|no 32.59 32.66 N|está 32.70 32.92 N|sobre 32.98 33.23 N|una 33.28 33.42 N|roca. 33.49 33.92 N|Está 34.43 34.95 N|sobre 35.07 35.34 N|un 35.42 35.51 N|pez. 35.60 36.26 N|Y 36.62 36.71 N|la 36.79 36.85 N|luz... 36.89 37.24 N|es 37.46 37.57 N|el 37.62 37.71 N|cebo. 37.78 38.32 N|¿La 38.73 38.88 K|apagamos? 38.92 39.73 K|Si 40.10 40.26 N|la 40.33 40.45 N|apagas, 40.49 41.00 N|se 41.02 41.12 N|despierta. 41.17 41.87 N|Si 42.20 42.33 N|la 42.38 42.46 N|dejas, 42.52 42.90 N|vendrá 42.93 43.22 N|otro 43.28 43.47 N|barco. 43.51 44.20 N|¿Tú 44.52 44.69 N|qué 44.75 44.87 N|harías? 44.91 45.60 N`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2],p[3]]})
const talk=(t,k)=>WORDS.some(w=>w[3]==k&&t>w[1]-.03&&t<w[2])?.3+.7*abs(sin(t*17)):0
const INK='#0b0a14',SKIN='#e9a066',HAIR='#5a2d1c',PINK='#ffaea6',SUIT='#262a4d'
let X,Z=1
const at=(x,y,s,f,r=0)=>{X.save();X.translate(x,y);X.rotate(r);X.scale(s,abs(s));const z=Z;Z*=abs(s);f();Z=z;X.restore()}
const lw=(p=9)=>p*clamp(Z,.4,1.15)/Z
const ink=(p,c=INK)=>{if(p){X.lineWidth=lw(p);X.strokeStyle=c;X.lineJoin=X.lineCap='round';X.stroke()}}
const poly=(pts,fill,p=9,close=1)=>{X.beginPath();pts.forEach(([x,y],i)=>i?X.lineTo(x,y):X.moveTo(x,y));if(close)X.closePath();if(fill){X.fillStyle=fill;X.fill()}ink(p)}
// smooth closed/open curve through points
const blob=(p,fill,w=9,close=1,c)=>{const n=p.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];X.beginPath();if(close){X.moveTo(...m(p[n-1],p[0]));p.forEach((q,i)=>X.quadraticCurveTo(...q,...m(q,p[(i+1)%n])));X.closePath()}else{X.moveTo(...p[0]);for(let i=1;i<n-1;i++)X.quadraticCurveTo(...p[i],...(i<n-2?m(p[i],p[i+1]):p[n-1]))}if(fill){X.fillStyle=fill;X.fill()}ink(w,c)}
const oval=(x,y,a,b,fill,p=9,r=0)=>{X.beginPath();X.ellipse(x,y,max(a,0),max(b,0),r,0,TAU);if(fill){X.fillStyle=fill;X.fill()}ink(p)}
const rect=(x,y,w,h,fill,p=9,r=0)=>{X.beginPath();X.roundRect(x,y,w,h,r);X.fillStyle=fill;X.fill();ink(p)}
const vgrad=(y0,y1,...c)=>{const g=X.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));return g}
const glow=(x,y,r,c,a=1)=>{const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');X.globalAlpha=a;X.fillStyle=g;X.fillRect(x-r,y-r,2*r,2*r);X.globalAlpha=1}
const clip=(f,g)=>{X.save();X.beginPath();f();X.clip();g();X.restore()}

const limb=(pts,w,col,skin=SKIN,cuff=col)=>{const go=(p,k,c)=>{X.beginPath();p.forEach(([x,y],i)=>i?X.lineTo(x,y):X.moveTo(x,y));X.lineWidth=k;X.strokeStyle=c;X.lineJoin='round';X.lineCap='butt';X.stroke()}
  const [a,b]=pts.slice(-2),d=Math.hypot(b[0]-a[0],b[1]-a[1]),e=[(b[0]-a[0])/d,(b[1]-a[1])/d],r=Math.atan2(e[1],e[0])
  at(b[0]+e[0]*w*.42,b[1]+e[1]*w*.42,1,()=>{oval(0,0,w*.5,w*.4,skin);oval(-w*.02,-w*.36,w*.26,w*.13,skin,6);[-.12,.06].forEach(k=>poly([[w*.18,w*k],[w*.44,w*(k+.02)]],0,5,0))},r)
  go(pts,w+2*lw(),INK);go(pts,w,col);go([[b[0]-e[0]*w*.28,b[1]-e[1]*w*.28],b],w+2*lw(7),INK);go([[b[0]-e[0]*w*.22,b[1]-e[1]*w*.22],[b[0]-e[0]*2,b[1]-e[1]*2]],w,cuff)}
const strands=(l,c='#3a1a10',p=6)=>l.forEach(q=>blob(q,0,p,0,c))
const eye=(outline,ix,iy,r,{look=[0,0],blink=0,wide=0},lid)=>{const f=()=>outline(1-.92*blink);clip(f,()=>{X.fillStyle='#fff';X.fillRect(-900,-900,3e3,3e3);oval(ix+look[0]*r*.7,iy+look[1]*r*.6,r*(1-.35*wide),r*(1.08-.35*wide),INK,0);oval(ix+look[0]*r*.7+r*.3,iy+look[1]*r*.6-r*.35,r*.24,r*.24,'#fff',0)});X.beginPath();f();ink(6);lid?.()}
const braid=(p,n,w)=>{for(let i=0;i<n;i++){const u=i/(n-1)*(p.length-1),k=min(floor(u),p.length-2),v=u-k,x=lerp(p[k][0],p[k+1][0],v),y=lerp(p[k][1],p[k+1][1],v);oval(x,y,w*.62,w,i%2?'#b0592f':'#9a4826',5,i%2?.55:-.55)}}
// head coordinates: about 520 x 520, chin at (390,522)
const ellaBackHair=()=>blob([[320,38],[120,45],[25,190],[15,420],[-40,760],[-60,960],[40,900],[260,930],[470,900],[560,960],[545,640],[530,300],[500,110],[430,45]],HAIR)
const ellaHead=(o={})=>{
  poly([[245,470],[238,610],[385,610],[380,500]],'#d58a52')
  blob([[355,95],[250,130],[190,240],[158,330],[158,420],[230,470],[395,540],[480,430],[512,320],[498,190],[440,110]],SKIN)
  if(o.scared){poly([[196,226],[262,186],[324,176],[326,192],[266,204],[200,242]],HAIR,4);poly([[394,178],[436,180],[478,212],[476,228],[434,198],[396,194]],HAIR,4)}else{poly([[200,212],[270,206],[326,246],[318,264],[262,234],[202,226]],HAIR,4);poly([[396,264],[428,212],[474,204],[474,220],[440,232],[406,270]],HAIR,4)}
  const w=o.wide?20:0
  eye(k=>{X.moveTo(190,310);X.quadraticCurveTo(240,310-(52+w)*k,342,342);X.quadraticCurveTo(250,342+(18+w)*k,190,310)},262,318,34,o,()=>{X.beginPath();X.moveTo(190,310);X.quadraticCurveTo(240,310-(52+w)*(1-.92*(o.blink??0)),342,342);ink(13);poly([[148,276],[232,288],[192,318]],INK,3)})
  eye(k=>{X.moveTo(393,342);X.quadraticCurveTo(420,342-(66+w)*k,490,300);X.quadraticCurveTo(478,300+(44+w)*k,393,342)},441,316,27,o,()=>{X.beginPath();X.moveTo(393,342);X.quadraticCurveTo(420,342-(66+w)*(1-.92*(o.blink??0)),490,300);ink(13);poly([[534,266],[466,286],[492,316]],INK,3)})
  poly([[384,344],[406,352],[388,370]],0,6,0)
  if(o.open>.05)oval(362,418,26+8*o.open,8+32*o.open,'#6e1f33',8);else{blob([[300,400],[340,374],[366,384],[420,374],[400,430],[340,442]],'#d3778b',7);blob([[312,402],[365,406],[410,392]],0,5,0)}
  blob([[368,92],[300,118],[232,205],[192,300],[176,430],[196,600],[205,760],[150,930],[90,850],[20,930],[-20,700],[14,400],[30,190],[130,60],[290,36]],HAIR)
  blob([[352,92],[430,112],[482,200],[502,320],[478,440],[430,560],[440,760],[500,930],[530,800],[560,640],[545,420],[530,220],[470,80],[380,36],[300,36]],HAIR)
  strands([[[330,50],[180,110],[90,280],[70,520],[60,800]],[[335,60],[230,140],[140,300],[120,560],[130,830]],[[360,50],[450,110],[505,240],[515,420],[490,620],[515,820]],[[330,45],[140,80],[55,230],[30,480],[10,720]]])
  braid([[305,122],[246,230],[222,420],[205,600],[196,720]],22,17);braid([[430,122],[478,240],[494,400],[470,560]],16,14)
}
// full body, feet at y=790
const ella=(o={})=>{const {arms='down',back,bob=0}=o
  poly([[98,470],[172,470],[166,758],[88,758]],'#4a2a28');poly([[172,470],[246,470],[266,762],[188,762]],'#4a2a28')
  poly([[84,760],[168,760],[168,786],[70,786]],'#fff');poly([[188,764],[268,764],[284,790],[188,790]],'#fff')
  at(0,bob,1,()=>{
  if(!back)at(84,22,.35,ellaBackHair)
  const A={down:[[[100,290],[62,390],[84,480]],[[244,290],[284,390],[266,480]]],up:[[[100,290],[30,250],[20,130]],[[244,290],[312,250],[322,130]]],point:[[[100,290],[62,390],[84,480]],[[244,290],[330,300],[430,250]]],rail:[[[100,290],[56,370],[40,450]],[[244,290],[296,370],[312,450]]],face:[[[100,295],[50,370],[118,238]],[[244,295],[316,370],[282,238]]]}[arms]
  const dr=()=>A.forEach(p=>limb(p,50,PINK,SKIN,'#ff948f'));if(arms!='face')dr()
  blob([[96,262],[172,240],[248,262],[262,330],[250,478],[172,486],[92,478],[80,330]],PINK);rect(92,456,158,30,'#ff948f',7,8);for(let i=0;i<9;i++)poly([[104+i*17,462],[104+i*17,480]],0,3,0)
  if(back){blob([[172,20],[108,30],[82,110],[78,260],[70,400],[90,430],[172,424],[254,430],[276,400],[266,260],[262,110],[236,30]],HAIR);strands([0,1,2,3,4,5,6].map(i=>[[172,34],[118+i*18,90],[96+i*26,240],[92+i*27,410]]));return}
  rect(140,208,62,52,'#ff948f',8,10);for(let i=0;i<4;i++)poly([[152+i*13,218],[152+i*13,250]],0,3,0)
  poly([[180,400],[206,366]],0,5,0);at(84,22,.35,()=>ellaHead(o));if(arms=='face')dr()})}
const spikes=[[160,240],[176,200],[148,184],[172,156],[142,132],[186,116],[186,70],[226,78],[258,42],[290,60],[330,34],[350,58],[396,40],[402,70],[444,72],[442,102],[480,108],[468,140],[496,166],[474,190],[482,280],[434,280],[428,200],[404,158],[300,156],[218,170],[180,206]]
const elHead=(o={})=>{
  poly([[262,430],[256,580],[430,580],[434,400]],'#cf8248');oval(456,322,30,48,SKIN);poly([[448,304],[464,318],[454,344]],0,5,0)
  poly([[168,190],[164,290],[184,330],[228,446],[312,496],[418,446],[440,330],[442,190],[400,140],[200,150]],SKIN)
  X.globalAlpha=.42;poly([[212,378],[260,356],[355,346],[436,350],[418,440],[312,488],[230,442]],'#a5673a',0);X.globalAlpha=1
  for(let i=0;i<17;i++){const u=i/16,x=lerp(222,424,u),y=u<.42?lerp(420,486,u/.42):lerp(486,420,(u-.42)/.58);poly([[x,y-6],[x+(310-x)*.12,y-34]],0,4,0)}
  const b=o.scared?-24:0;poly([[172,224+b*.3],[234,206+b],[264,236+b],[236,232+b],[178,242+b*.3]],INK,5);poly([[284,206+b],[388,178+b*.3],[412,216+b*.3],[384,202+b*.3],[290,222+b]],INK,5)
  const e=(x,y,a,c,r)=>k=>X.ellipse(x,y,a,c*k,r,0,TAU),w=o.wide?10:0
  eye(e(230,290,42,27+w,0),246,287,22,o,()=>poly([[186,276-w],[230,262-w],[274,280-w]],0,10,0));eye(e(350,274,56,31+w,-.12),368,268,26,o,()=>poly([[292,268-w],[348,242-w],[406,258-w]],0,10,0))
  poly([[264,262],[256,322],[276,332]],0,7,0)
  if(o.open>.05)oval(314,386,30+6*o.open,6+26*o.open,'#5e1a26',8);else{blob([[270,374],[310,362],[358,364]],0,8,0);blob([[296,400],[308,408],[322,400]],0,6,0)}
  poly(spikes,'#3b1d14');[[[230,150],[250,100],[290,80]],[[300,150],[330,100],[380,76]],[[380,150],[410,110],[446,104]],[[190,170],[205,130],[232,112]]].forEach(q=>blob(q,0,6,0,'#21100b'))}
const el=(o={})=>{const {arms='down',back,bob=0}=o,D='#1c2040'
  poly([[108,470],[178,470],[168,776],[106,776]],D);poly([[178,470],[244,470],[242,776],[190,776]],D)
  blob([[100,776],[170,772],[170,812],[90,812]],INK);blob([[190,772],[246,776],[262,812],[188,812]],INK)
  at(0,bob,1,()=>{
  const A={down:[[[104,312],[74,410],[66,500]],[[250,312],[282,410],[288,500]]],up:[[[104,312],[34,270],[22,140]],[[250,312],[322,270],[334,140]]],shrug:[[[104,312],[52,410],[-20,372]],[[250,312],[304,410],[376,372]]],point:[[[104,312],[74,410],[66,500]],[[250,312],[330,340],[420,300]]],rail:[[[104,312],[60,390],[44,470]],[[250,312],[300,390],[316,470]]]}[arms]
  A.forEach(p=>limb(p,56,SUIT,SKIN,'#f4f0ff'))
  if(!back)poly([[148,250],[232,250],[228,430],[140,430]],'#f1ecff')
  blob([[92,300],[130,268],[178,262],[226,268],[264,300],[262,380],[246,506],[176,512],[104,506],[94,380]],SUIT)
  if(back){poly([[178,280],[178,500]],0,5,0);rect(150,226,58,46,'#cf8248',8);oval(98,172,16,26,SKIN);oval(256,172,16,26,SKIN);blob([[178,212],[116,206],[104,150],[108,80],[178,54],[248,80],[252,150],[240,206]],'#3b1d14');at(5,0,.535,()=>poly(spikes.slice(0,20).concat([[482,250],[300,300],[170,250]]),'#3b1d14',8));at(5,0,.535,()=>oval(325,230,150,120,'#3b1d14',0));return}
  poly([[142,258],[178,430],[226,258]],'#f1ecff',7);poly([[168,270],[200,270],[192,298],[176,298]],'#9c1553',7);poly([[176,298],[192,298],[202,390],[184,420],[168,390]],'#9c1553',7)
  for(let i=0;i<7;i++)oval(180+(i%2)*10,310+i*13,2.4,2.4,'#ff9fc8',0)
  poly([[142,258],[112,300],[128,320],[118,334],[178,440]],'#30355e',7);poly([[226,258],[252,300],[236,320],[246,334],[180,440]],'#30355e',7);poly([[180,440],[178,508]],0,5,0)
  at(19,0,.535,()=>elHead(o))})}

const sky=(k,hz=1000)=>{const m=(a,b)=>`rgb(${a.map((v,i)=>floor(lerp(v,b[i],k)))})`;X.fillStyle=vgrad(0,hz,m([48,38,120],[8,10,40]),m([190,84,150],[22,28,82]),m([255,172,106],[52,58,130]));X.fillRect(0,0,1080,1920);X.globalAlpha=.25+.75*k;for(let i=0;i<60;i++)oval(hash(i)*1080,hash(i+99)*hz*.8,2+2.5*hash(i+7),2+2.5*hash(i+7),'#fff',0);X.globalAlpha=1}
const cloud=(x,y,s,c='#ffe3dc')=>at(x,y,s,()=>blob([[-150,20],[-140,-40],[-70,-50],[-40,-110],[50,-100],[80,-50],[150,-40],[160,20],[0,34]],c))
const moon=(x,y,r)=>{glow(x,y,r*3,'#fff3c9',.5);oval(x,y,r,r,'#ffeeb0');oval(x-r*.3,y-r*.2,r*.2,r*.2,'#ecd48b',0);oval(x+r*.35,y+r*.3,r*.27,r*.27,'#ecd48b',0)}
const sea=(y,t,k=0,front)=>{const c=k?['#1b3f8c','#0a1440']:['#2b7fc4','#123a86'];X.beginPath();X.moveTo(-60,2000);for(let x=-60;x<=1140;x+=30)X.lineTo(x,y+10*sin(x*.018+t*2.2)+6*sin(x*.041-t*1.6));X.lineTo(1140,2000);X.closePath();X.fillStyle=vgrad(y,1920,...c);X.fill();ink(9)
  if(!front)for(let i=0;i<26;i++){const v=hash(i+20),yy=y+50+v*(1900-y),s=.5+v*1.3,x=((hash(i)*1400+t*22*s)%1300)-100;blob([[x,yy],[x+22*s,yy-15*s],[x+44*s,yy],[x+66*s,yy-13*s],[x+88*s,yy]],0,6,0,k?'#5f8fe0':'#a5e2f7')}}
const beam=(x,y,a,len,w,al=.5)=>{X.save();X.translate(x,y);X.rotate(a);const g=X.createLinearGradient(0,0,len,0);g.addColorStop(0,'#fff6b8');g.addColorStop(1,'#fff6b800');X.globalAlpha=al;X.fillStyle=g;X.beginPath();X.moveTo(0,-16);X.lineTo(len,-w);X.lineTo(len,w);X.lineTo(0,16);X.fill();X.restore()}
// lighthouse, base centre at (0,0), lamp at (0,-775)
const faro=(t,o={})=>{const w=y=>lerp(112,72,-y/660)
  if(!o.bare)blob([[-250,30],[-230,-40],[-150,-70],[-60,-100],[70,-96],[160,-60],[240,-36],[262,30],[0,70]],'#3d4a63')
  for(let i=0;i<6;i++){const a=-i*115,b=a-115;poly([[-w(a),a],[w(a),a],[w(b),b],[-w(b),b]],i%2?'#fff4ea':'#e2383c')}
  poly([[w(0)*.45,0],[w(0),0],[w(-660),-660],[w(-660)*.45,-660]],'#0b0a1430',0);[-150,-370,-560].forEach(y=>{rect(-20,y-46,40,58,'#ffd76a',7,20)})
  glow(0,-775,260,'#ffe98a',.55+.2*sin(t*5));rect(-60,-830,120,120,'#ffef9e',8);[-20,20].forEach(x=>poly([[x,-830],[x,-710]],0,6,0));oval(0,-770,24,34,'#fff',0)
  poly([[-84,-828],[0,-920],[84,-828]],'#e2383c');oval(0,-930,12,12,'#e2383c',7);rect(-112,-710,224,24,'#2b3048',8);[-104,-62,-20,20,62,104].forEach(x=>poly([[x,-710],[x,-764]],0,6,0));poly([[-112,-764],[112,-764]],0,8,0)}
const ship=(t,o={})=>{ // front view, waterline y=0
  [0,1,2].forEach(i=>{const v=(t*.5+i/3)%1;oval(20+60*v,-390-150*v,24+34*v,24+30*v,'#6d6a80',6*(1-v))});rect(-44,-385,88,100,'#e2383c');rect(-44,-352,88,28,'#fff',0);rect(-44,-385,88,100,'#0000')
  rect(-140,-290,280,130,'#fff');[-100,-35,30].forEach(x=>rect(x,-255,58,46,'#ffe27a',8))
  poly([[-230,-165],[0,-140],[230,-165],[150,10],[-150,10]],'#22407e');poly([[-168,-25],[168,-25],[150,14],[-150,14]],'#c9342f',0);poly([[-230,-165],[0,-140],[230,-165],[150,10],[-150,10]]);poly([[0,-140],[0,10]],0,7,0);[-90,90].forEach(x=>oval(x,-80,20,20,'#bfe6ff',8));if(o.crew)[-70,0,70].forEach((x,i)=>at(x,-172,1,()=>{const a=sin(t*13+i*2)*16;limb([[-10,-22],[-34,-50],[-30+a,-86]],12,'#2f6fb0');limb([[10,-22],[34,-50],[30+a,-86]],12,'#2f6fb0');rect(-20,-34,40,40,'#2f6fb0',6,8);oval(0,-52,17,19,SKIN,6);rect(-18,-78,36,14,'#fff',5,5)}))}
const teeth=(p,n,l,up)=>{for(let i=0;i<n;i++){const u=i/n*(p.length-1),q=k=>{const j=min(floor(k),p.length-2),v=k-j;return [lerp(p[j][0],p[j+1][0],v),lerp(p[j][1],p[j+1][1],v)]},a=q(u),b=q(min(u+(p.length-1)/n*.92,p.length-1)),h=l*(.7+.5*hash(i+l));poly([a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2+(up?-h:h)]],'#fff6dc',7)}}
const FISH='#1f5a5e',FISHD='#174449'
const slit=(x,y,r,open,o={})=>{oval(x,y,r*1.22,r*1.12,'#123236');clip(()=>X.ellipse(x,y,r*1.12,max(.5,r*open),0,0,TAU),()=>{X.fillStyle='#f0d9a0';X.fillRect(x-2*r,y-2*r,4*r,4*r);const g=X.createRadialGradient(x,y,r*.1,x,y,r);g.addColorStop(0,'#ffd23f');g.addColorStop(1,'#e2601f');oval(x,y,r*.92,r*.92,g,9);for(let i=0;i<22;i++){const a=i/22*TAU;poly([[x+cos(a)*r*.5,y+sin(a)*r*.5],[x+cos(a)*r*.82,y+sin(a)*r*.82]],0,4,0)}oval(x,y,r*(o.pupil??.24),r*.86,INK,0);o.inside?.();oval(x+r*.36,y-r*.4,r*.17,r*.12,'#ffffffd0',0,.5)});X.beginPath();X.ellipse(x,y,r*1.12,max(.5,r*open),0,0,TAU);ink(11);if(open<.1)poly([[x-r*1.1,y],[x+r*1.1,y]],0,13,0)}
const pez=(t,o={})=>{const j=o.jaw??0,f=20*sin(t*2)
  blob([[520,330],[700,170+f],[830,120+f],[780,330],[850,560-f],[690,520-f]],FISHD);blob([[120,30],[230,-110],[330,-60],[420,-70],[430,130]],FISHD)
  poly([[-430,350],[-110,460],[-500,560+j]],'#4a1020');blob([[-460,335],[-400,120],[-230,0],[0,-24],[260,10],[470,160],[610,330],[480,560],[260,740],[0,790+j*.5],[-300,790+j],[-520,640+j],[-520,545+j],[-330,570+j],[-110,480],[-300,420]],FISH)
  teeth([[-450,352],[-300,410],[-130,452]],7,100);teeth([[-515,570+j],[-330,585+j],[-130,500]],7,100,1)
  for(let i=0;i<16;i++)oval(60+hash(i)*420,150+hash(i+40)*450,14+24*hash(i+9),12+18*hash(i+9),FISHD,0);blob([[90,430],[300,470+f],[330,590+f],[210,600],[80,540]],FISHD);[0,1,2].forEach(i=>poly([[130,460+i*34],[270,490+i*36+f]],0,6,0))
  slit(-170,190,88,o.eye??0);blob([[-300,110-(o.eye??0)*30],[-190,56],[-50,110]],0,16,0)}
const water=(t,off=0)=>{X.fillStyle=vgrad(0,1920,'#1a5f9a','#0a2658','#040a24');X.fillRect(0,0,1080,1920);X.globalAlpha=.1;[150,420,700,950].forEach((x,i)=>{const s=40*sin(t+i);poly([[x+s,-50],[x+110+s,-50],[x-10+s*2,2100],[x-380+s*2,2100]],'#bfe9ff',0)});X.globalAlpha=1;for(let i=0;i<24;i++){const y=1980-((hash(i)*2000+t*(70+90*hash(i+3)))%2060),r=5+14*hash(i+5);oval(hash(i+50)*1080+14*sin(t*3+i),y,r,r,'#ffffff18',4)}}
const lamproom=(t,k=1)=>{sky(k,1100);sea(1010,t,1);X.fillStyle='#0b0a1455';X.fillRect(0,0,1080,1920);[0,300,780,1080].forEach(x=>rect(x-16,-20,32,1330,'#3a405e',8));rect(-30,1290,1140,700,'#6a3b34');for(let i=0;i<5;i++)poly([[0,1380+i*120],[1080,1380+i*120]],0,5,0);rect(-30,1260,1140,46,'#2b3048')}
const lamp=(t,on=1)=>{if(on)glow(0,0,620,'#ffe98a',.75);rect(-110,180,220,330,'#3a405e');rect(-150,150,300,50,'#d9a441');blob([[0,-190],[120,-150],[165,0],[120,140],[0,165],[-120,140],[-165,0],[-120,-150]],on?'#fff0a0':'#56607e');[60,110].forEach(r=>oval(0,-10,r,r*1.25,0,7));oval(0,-10,28,36,on?'#fff':'#39415c',7);rect(-120,-230,240,46,'#d9a441')}
const lever=(u,t)=>{rect(-210,-300,420,640,'#7d8aa8',10,30);rect(-150,-240,300,90,'#1d2238',8,14);X.font='900 66px Inter';X.textAlign='center';X.textBaseline='middle';X.fillStyle=u<.5?'#ffe27a':'#ff5a5a';X.fillText(u<.5?'LUZ: SÍ':'LUZ: NO',0,-192);rect(-34,-110,68,390,'#1d2238',8,30);[[-160,-250],[160,-250],[-160,300],[160,300]].forEach(([x,y])=>oval(x*1.12,y,13,13,'#4c5775',6));const y=lerp(-60,210,u);poly([[-24,80],[24,80],[34,y],[-34,y]],'#c9cfdf');oval(0,y,74,58,'#e2383c');oval(-22,y-20,16,10,'#ffb3a8',0)}

window.initFilm=async(W,H)=>{
  await document.fonts.load('900 80px Inter')
  const R=new T.WebGLRenderer();R.setSize(W,H,false);document.body.append(R.domElement)
  const C=new OffscreenCanvas(W,H),ct=new T.CanvasTexture(C),u=W/1080;X=C.getContext('2d');ct.colorSpace=T.NoColorSpace;ct.generateMipmaps=false;ct.minFilter=T.LinearFilter
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),S=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{m:{value:ct}},depthTest:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D m;void main(){vec2 p=v-.5;gl_FragColor=vec4(texture2D(m,v).rgb*(1.-.75*pow(length(p*vec2(1.,.85)),2.4)),1.);}'}));q.frustumCulled=false;S.add(q)
  const blinks=t=>(t+.8)%2.9<.12?1:0,cu=(x,y,s,f)=>at(x,y,s,f)
  const zoom=(k,x,y,f)=>at(x,y,k,()=>at(-x,-y,1,f))
  const gallery=()=>{for(let x=20;x<1100;x+=130)rect(x,1250,22,330,'#e2383c',8);rect(-20,1220,1120,44,'#e2383c');rect(-20,1540,1120,420,'#2b3048')}
  const SHOTS=[
    [0,(t,s)=>zoom(1+.09*s,560,700,()=>{sky(0,1080);cloud(180,330,.8);cloud(930,520,.6);moon(880,345,56);sea(1080,t);const a=-.15+.5*sin(t*1.7);at(540,1190,1.02,()=>{beam(0,-775,a,900,150,.6);beam(0,-775,a+PI,900,150,.6);faro(t)});sea(1235,t+3,0,1)})],
    [1.5,(t,s)=>{lamproom(t,.1);glow(900,300,900,'#ffd98a',.5);const b=s<.35?1:s<.6?.5:s<.7?1:0;cu(130,520-20*s,2.45,()=>ella({blink:b,look:[.7*sin(s*4),-.1],wide:s>.7}))}],
    [2.98,(t,s)=>zoom(1.02+.03*s,540,900,()=>{sky(.1,1000);cloud(860,250,.7);sea(1000,t);at(240,520,1.12,()=>ella({arms:'rail',look:[s<.6?-1:.9,.2],blink:blinks(t),bob:3*sin(t*4)}));gallery()})],
    [4.3,(t,s)=>{sky(.12,520);sea(500,t);at(560,lerp(1000,900,s/1.2),1.35,()=>faro(t));sea(lerp(1035,935,s/1.2),t+3,0,1)}],
    [5.55,(t,s)=>{lamproom(t,.2);glow(200,260,900,'#ffd98a',.5);const k=seg(s,1,1.5);cu(120,lerp(520,500,s/3),lerp(2.15,1.55,k),()=>at(lerp(0,90,k),0,1,()=>el({arms:s>1.2?'shrug':'down',look:[s<.7?-1:s<1.4?1:.1,0],blink:blinks(t+1),bob:s>1.2?-8*seg(s,1.2,1.5):0})))}],
    [8.55,(t,s)=>{lamproom(t,.25);at(540,1050,1.1,()=>lamp(t));const p=pop(s*1.5);at(540,lerp(2100,900,p),1.05,()=>{limb([[400,2300],[330,500],[250,300]],120,PINK,SKIN,'#ff948f');poly([[-360,-330],[300,-350],[330,-60],[352,300],[-330,330],[-352,20]],'#fff3d2');poly([[300,-350],[240,-300],[306,-270]],'#dcc795');X.font='900 118px Inter';X.textAlign='center';X.textBaseline='middle';X.fillStyle='#b3131f';['NO','APAGUÉIS','LA LUZ'].forEach((w,i)=>X.fillText(w,0,-190+i*150));blob([[-250,215],[-120,232],[40,206],[250,226]],0,9,0,'#b3131f');oval(268,290,62,44,SKIN)},-.05+.02*sin(t*3))}],
    [11.45,(t,s)=>{sky(.35,900);cloud(230,300,.7,'#c9a3c8');moon(850,250,60);sea(900,t,1);at(560,906,lerp(.2,.34,s/3.6),()=>ship(t));sea(925,t+2,1,1);const j=s>1.8?abs(sin((s-1.8)*8))*46:0,a=s>1.8?'up':'rail';at(90,740-j,1.18,()=>ella({back:1,arms:a}));at(560,730-j*.8,1.18,()=>el({back:1,arms:a}));gallery()}],
    [15.05,(t,s)=>{lamproom(t,.45);const a=sin(s*4.5)*.5;beam(560,820,a-PI/2,1500,420,.6);at(560,820,1.25,()=>lamp(t),.12*sin(s*4.5));at(-30,740,1.3,()=>el({arms:'point',look:[1,-.2],bob:5*sin(s*9)}))}],
    [17.15,(t,s)=>{sky(.6,900);sea(880,t,1);beam(540,-120,PI/2,1500,480,.5);const k=lerp(.45,2.1,(s/2.45)**1.6);at(540+14*sin(t*3),lerp(900,1330,(s/2.45)**1.6),k,()=>ship(t),.04*sin(t*3));sea(lerp(925,1350,(s/2.45)**1.6),t+2,1,1)}],
    [19.6,(t,s)=>{sky(.7,820);sea(800,t,1);at(540,1330,lerp(2.1,2.5,s/3),()=>ship(t,{crew:1}),.05*sin(t*2.5));sea(1350,t+2,1,1)}],
    [22.75,(t,s)=>{sky(.75,1100);const sh=9*sin(t*60);X.save();X.translate(sh,0);for(let i=0;i<18;i++){const a=i/18*TAU+t*.3;poly([[540+cos(a)*430,800+sin(a)*520],[540+cos(a-.05)*1500,800+sin(a-.05)*1500],[540+cos(a+.05)*1500,800+sin(a+.05)*1500]],'#ff5a3c55',0)}const o=max(.12,talk(t,'L'));blob([[180,1900],[200,1420],[400,1290],[680,1290],[880,1420],[900,1900]],'#22407e');limb([[210,1600],[90,1300],[270,1090]],130,'#22407e',SKIN,'#ffd76a');limb([[870,1600],[990,1300],[810,1090]],130,'#22407e',SKIN,'#ffd76a');oval(540,900,250,320,SKIN);blob([[300,880],[330,1010],[420,980],[540,960],[660,980],[750,1010],[780,880],[800,1120],[700,1300],[540,1350],[380,1300],[280,1120]],'#e8ecf5');oval(540,1090,84,30+120*o,'#5e1a26',10);oval(540,1130+50*o,46,34*o,'#ff6f7d',0);[-1,1].forEach(k=>{oval(540+k*105,810,62,70,'#fff');oval(540+k*100,815,20,24,INK,0);poly([[540+k*40,740],[540+k*180,690]],'#e8ecf5',26,0);poly([[540+k*40,740],[540+k*180,690]],0,0,0)});oval(540,900,48,60,'#d98a5a');blob([[270,680],[250,520],[380,430],[540,410],[700,430],[830,520],[810,680],[540,620]],'#fff');blob([[262,690],[540,620],[818,690],[780,760],[540,690],[300,760]],INK);oval(540,540,44,44,'#ffd23f');X.restore()}],
    [24.2,(t,s)=>{lamproom(t,.8);glow(900,300,900,'#ffd98a',.45);cu(70,500,lerp(2.3,2.75,s/1.8),()=>ella({arms:'face',wide:1,scared:1,open:.75,look:[.15,0]}))}],
    [26.05,(t,s)=>{const c=1.75,sh=s>c&&s<c+.5?18*sin(t*70):0;X.save();X.translate(0,sh);sky(.85,900);sea(900,t,1);const r=seg(s,.25,1.3),b=seg(s,c-.12,c),dn=seg(s,2.05,2.9),y=1000+dn*900
      at(540,y+lerp(760,0,r),1,()=>{const top=lerp(-640,-150,b);blob([[-500,300],[-520,top+260],[-420,top+20],[-200,top-110],[0,top-140],[200,top-110],[420,top+20],[520,top+260],[500,300]],FISH);blob([[-420,300],[-420,top+260],[-250,top+90],[0,top+50],[250,top+90],[420,top+260],[420,300]],'#4a1020');teeth([[-400,top+250],[-240,top+110],[0,top+66],[240,top+110],[400,top+250]],11,150)})
      if(s<c)at(540,1010+20*sin(t*8),.95,()=>ship(t,{crew:1}),.1*sin(t*7));at(540,y+lerp(760,0,r),1,()=>{teeth([[-470,110],[-250,190],[0,215],[250,190],[470,110]],11,170,1);blob([[-540,60],[-470,110],[-250,200],[0,226],[250,200],[470,110],[540,60],[600,700],[-600,700]],FISH);for(let i=0;i<9;i++)oval(-380+i*95,340+60*hash(i),20,15,FISHD,0)})
      if(s>c)for(let i=0;i<22;i++){const v=s-c,a=-PI*hash(i),p=900*(.4+.6*hash(i+9));oval(540+cos(a)*p*v,1050+sin(a)*p*v*1.5+1500*v*v,22*hash(i+4)+8,26*hash(i+4)+8,'#a5e2f7',6)}
      sea(1190,t+2,1,1);if(s>2.5){at(560,1190+10*sin(t*3),1,()=>{oval(0,0,92,50,'#e2383c');oval(0,-3,44,20,'#123a86');[-70,70].forEach(x=>rect(x-13,-22,26,44,'#fff',5))},.1*sin(t*2))}X.restore()}],
    [29.75,(t,s)=>{sky(.9,700);sea(700,t,1);at(110,lerp(420,520,seg(s,0,1)),1.95,()=>ella({arms:'rail',look:[0,1],scared:1,wide:1,open:s>1.2?.3:0}),.07*seg(s,0,1));gallery()}],
    [31.8,(t,s)=>{const z=seg(s,2.75,3.6),c=lerp(lerp(-560,1330,seg(s,.35,2.3)),625,z),k=lerp(1,.46,z);water(t);at(lerp(540,390,z),960,k,()=>{X.translate(0,-c);X.fillStyle=vgrad(-1700,0,'#080a28','#2a2f78');X.fillRect(-1600,-2400,3800,2400);for(let i=0;i<70;i++)oval(-900+hash(i)*2500,-1700+hash(i+9)*1300,4,4,'#fff',0)
      blob([[-70,-20],[-60,250],[-40,520],[60,760],[150,960],[250,940],[150,720],[70,500],[60,250],[80,-20]],FISH);at(190,930,1,()=>pez(t,{eye:s>3.6?.12+.05*sin(t*4):0,jaw:14*sin(t*1.6)}));at(0,0,.95,()=>faro(t));X.globalAlpha=.55;X.beginPath();X.moveTo(-1600,900);X.lineTo(-1600,0);for(let x=-1600;x<=2200;x+=30)X.lineTo(x,9*sin(x*.02+t*2));X.lineTo(2200,900);X.fillStyle=vgrad(0,900,'#2b7fc4','#2b7fc400');X.fill();X.globalAlpha=1})}],
    [36.5,(t,s)=>{water(t);const k=lerp(.56,.62,s/2);at(470,lerp(560,580,s),k,()=>{glow(-60,-60,900,'#ffe98a',.75);at(-60,40,.42,()=>faro(t));blob([[-100,40],[-110,180],[10,420],[90,600],[170,590],[90,400],[-30,180],[-20,40]],FISH);at(110,560,1,()=>pez(t,{jaw:50+30*sin(t*2)}))})}],
    [38.6,(t,s)=>{lamproom(t,.9);glow(150,350,900,'#ffd98a',.5);cu(130,500,lerp(1.95,2.1,s),()=>el({look:[lerp(-.2,.9,seg(s,.5,.8)),.1],open:talk(t,'K'),scared:1,wide:1}))}],
    [39.98,(t,s)=>{X.fillStyle='#2b6b5c';X.fillRect(0,0,1080,1920);for(let r=0;r<11;r++)for(let c=0;c<6;c++)blob([[-10+c*210+(r%2)*100,r*180],[90+c*210+(r%2)*100,r*180-30],[180+c*210+(r%2)*100,r*180],[86+c*210+(r%2)*100,r*180+130]],'#2f7564',8,1,'#123a38');const o=seg(s,.7,1.05);[1.35,1.2].forEach(k=>oval(540,800,430*k,400*k*(.88+.12*o),'#235a50',10));slit(540,800,380,o*.86,{pupil:.27,inside:()=>{at(420,640,.34,()=>ella({arms:'up',scared:1,wide:1,open:.6}));at(540,630,.34,()=>el({scared:1,wide:1}))}})}],
    [42.1,(t,s)=>{sky(.95,900);moon(230,260,60);sea(900,t,1);beam(1060,330,2.5+.12*sin(t*2),1500,230,.5);at(430,906,lerp(.3,.42,s/2.3),()=>ship(t));sea(925,t+2,1,1);at(120,740,1.18,()=>ella({back:1,arms:'rail'}));at(580,730,1.18,()=>el({back:1,arms:'rail'}));gallery()}],
    [44.45,(t,s)=>{const off=t>46.12;lamproom(t,1);glow(540,700,1000,'#ffd98a',off?0:.5);const u=off?1:.06*abs(sin(s*9))*(s>.5);at(540,820,1.15,()=>lever(u,t));const h=off?230:lerp(420,-60,seg(s,.1,.7))+12*sin(t*20);at(560,820+h,1,()=>limb([[480,1900],[260,420],[120,110]],120,PINK,SKIN,'#ff948f'))
      if(!off)at(540,240,pop(s*1.7),()=>{X.font='900 104px Inter';X.textAlign='center';X.textBaseline='middle';[['¿LA APAGAS',-60,'#fff'],['O LA DEJAS?',60,'#ffd23f']].forEach(([w,y,c])=>{X.lineWidth=26;X.strokeStyle=INK;X.lineJoin='round';X.strokeText(w,0,y);X.fillStyle=c;X.fillText(w,0,y)})})
      else{X.fillStyle='#02030cee';X.fillRect(0,0,1080,1920);slit(540,860,300,seg(t,46.18,46.3)*.8,{pupil:.16})}}]]
  const caps=[];for(const [w,a,b,k] of WORDS){const l=caps.at(-1);if(!l||l.end||l.w.length>2||(l.w.join(' ')+w).length>15)caps.push({w:[],a,k});const c=caps.at(-1);c.w.push(w);c.b=b;c.end=/[.,:!?»]$/.test(w)}
  const draw=t=>{
    X.setTransform(u,0,0,u,0,0);Z=1
    const i=SHOTS.findLastIndex(s=>s[0]<=t),s=t-SHOTS[i][0],k=1+(i?.05*exp(-s*10):0);X.fillStyle='#000';X.fillRect(0,0,1080,1920);zoom(k,540,960,()=>SHOTS[i][1](t,s))
    const c=caps.findLast(c=>c.a-.05<=t);if(c&&t<c.b+.25&&t<46.1){const p=.86+.14*pop((t-c.a+.06)*2.6),big=c.k=='L',txt=c.w.join(' ').toUpperCase();X.font=`900 ${big?116:88}px Inter`;const m=X.measureText(txt).width,f=min(1,940/m);at(540,1475,p*f,()=>{X.textAlign='center';X.textBaseline='middle';X.lineJoin='round';X.lineWidth=22;X.strokeStyle='#000';X.strokeText(txt,0,0);X.fillStyle=big?'#ff5a4a':'#fff';X.fillText(txt,0,0)})}
    if(t<2.98)at(540,165,1,()=>{X.font='900 84px Inter';X.textAlign='center';X.textBaseline='middle';X.lineJoin='round';X.lineWidth=24;X.strokeStyle=INK;X.strokeText('NO APAGUES LA LUZ',0,0);X.fillStyle='#ffd23f';X.fillText('NO APAGUES LA LUZ',0,0)})
    ct.needsUpdate=true;R.render(S,cam)}
  return {draw,gl:R.getContext()}
}
