import * as T from 'three'
export const {sin,cos,PI,min,max,floor,abs,exp,hypot,atan2,round}=Math,TAU=2*PI
export const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a)),pop=u=>u<=0?0:1-exp(-6*u)*cos(11*u)
export const hash=i=>{const v=sin(i*127.1+3.7)*43758.5;return v-floor(v)}
const D=await(await fetch('/words.json')).json()
export const DUR=D.dur,L=i=>D.lines[i]
export const W=(w,n=0)=>{const q=D.words.filter(q=>q[0].toLowerCase().replace(/[¿?¡!.,:]/g,'')==w)[n];if(!q)throw Error('palabra '+w);return q[1]}
export const ORO='#ffc93c',ROJO='#ff4757',VERDE='#2fe07d',CREMA='#fff6e0'
export let X,AH=0
export const encima=[]
const LA=[];let nivel=0
// draws f on its own layer, then adds light/shade, dark outline and flat shadow; o: g outline px, r + c lit area in local units
export const capa=(f,o={})=>{const d=X,M=d.getTransform(),{width:w,height:h}=d.canvas,k=w/1080,[c,s]=LA[nivel]??=[lienzo(w,h),lienzo(w,h)].map(q=>q.getContext('2d')),r=o.r??500,[cx,cy]=o.c??[0,0];nivel++
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.setTransform(M);X=c;f();c.save();c.globalCompositeOperation='source-atop';c.fillStyle=lg(cx-r,cy-r,cx+r,cy+r,'#ffffff3c','#ffffff00','#0a063252');c.setTransform(1,0,0,1,0,0);const q=new Path2D(),z=new Path2D();z.rect(0,0,w,h);q.addPath(z,M.inverse());c.setTransform(M);c.fill(q);c.restore()
  s.globalCompositeOperation='copy';s.drawImage(c.canvas,0,0);s.globalCompositeOperation='source-in';s.fillStyle='#1d2238';s.fillRect(0,0,w,h)
  X=d;nivel--;d.save();d.setTransform(1,0,0,1,0,0);const a=d.globalAlpha,g=(o.g??7)*k;d.globalAlpha=a*.26;d.drawImage(s.canvas,20*k,28*k);d.globalAlpha=a;for(let i=0;i<12;i++)d.drawImage(s.canvas,cos(i*PI/6)*g,sin(i*PI/6)*g);d.drawImage(c.canvas,0,0);d.restore()}
export const at=(x,y,s,f,r=0)=>{X.save();X.translate(x,y);X.rotate(r);Array.isArray(s)?X.scale(...s):X.scale(s,s);f();X.restore()}
export const con=(a,f)=>{if(a<=0)return;X.save();X.globalAlpha*=min(1,a);f();X.restore()}
export const lg=(x0,y0,x1,y1,...c)=>{const g=X.createLinearGradient(x0,y0,x1,y1);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));return g}
export const rg=(x,y,r,...c)=>{const g=X.createRadialGradient(x,y,0,x,y,r);c.forEach((k,i)=>g.addColorStop(i/(c.length-1),k));return g}
const h6=c=>c.length==4?'#'+[...c.slice(1)].map(q=>q+q).join(''):c
const num=c=>(c=h6(c),[1,3,5]).map(i=>parseInt(c.slice(i,i+2),16))
export const mix=(a,b,u)=>{const p=num(a),q=num(b);return '#'+p.map((v,i)=>round(lerp(v,q[i],clamp(u))).toString(16).padStart(2,'0')).join('')}
export const claro=(c,u)=>mix(c,'#ffffff',u),oscuro=(c,u)=>mix(c,'#05030f',u)
export const rect=(x,y,w,h,f,r=0,c,l=6)=>{X.beginPath();X.roundRect(x,y,w,h,r);if(f){X.fillStyle=f;X.fill()}if(c){X.lineWidth=l;X.strokeStyle=c;X.stroke()}}
export const oval=(x,y,a,b,f,c,l=6)=>{X.beginPath();X.ellipse(x,y,max(a,0),max(b,0),0,0,TAU);if(f){X.fillStyle=f;X.fill()}if(c){X.lineWidth=l;X.strokeStyle=c;X.stroke()}}
export const P=(d,f,c,l=6)=>{const q=new Path2D(d);if(f){X.fillStyle=f;X.fill(q)}if(c){X.lineWidth=l;X.lineJoin=X.lineCap='round';X.strokeStyle=c;X.stroke(q)}}
export const linea=(p,l,c)=>{X.beginPath();p.forEach((q,i)=>i?X.lineTo(...q):X.moveTo(...q));X.lineWidth=l;X.lineCap=X.lineJoin='round';X.strokeStyle=c;X.stroke()}
export const luz=(x,y,r,c,a=1)=>{if(a<=0)return;c=h6(c);X.save();X.globalCompositeOperation='lighter';X.globalAlpha*=clamp(a);X.fillStyle=rg(x,y,r,c,c+'55',c+'00');X.fillRect(x-r,y-r,2*r,2*r);X.restore()}
export const sombra=(x,y,a,b=a*.22,o=.55)=>at(x,y,[a,b],()=>{X.fillStyle=rg(0,0,1,`rgba(0,0,0,${o})`,`rgba(0,0,0,${o*.6})`,'rgba(0,0,0,0)');X.fillRect(-1,-1,2,2)})
export const txt=(s,x,y,z,c='#fff',o={})=>{X.font=`${o.w??900} ${z}px Inter`;X.textAlign=o.al??'center';X.textBaseline='middle';if(o.b){X.lineJoin='round';X.lineWidth=z*.2;X.strokeStyle=o.b;X.strokeText(s,x,y)}X.fillStyle=c;X.fillText(s,x,y)}
const memo={}
function lienzo(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
// sprite once per key, with a 1/4 copy for far-away instances; origin = bottom centre + base
export const sprite=(k,w,h,base,f)=>memo[k]??=(()=>{const c=lienzo(w,h),o=X;X=c.getContext('2d');X.translate(w/2,h-base);f();const m=lienzo(w>>2,h>>2);X=m.getContext('2d');X.imageSmoothingQuality='high';X.drawImage(c,0,0,w>>2,h>>2);X=o;return {c,m,w,h,base}})()
export const pega=(p,x,y,s)=>X.drawImage(s<.3?p.m:p.c,x-p.w/2*s,y-(p.h-p.base)*s,p.w*s,p.h*s)

// glossy figure: feet at 0, total height ~430
const CARA={feliz:()=>P('M-26,-326 Q0,-300 26,-326',0,'#140c22',8),serio:()=>P('M-18,-318 L18,-318',0,'#140c22',8),triste:()=>P('M-24,-310 Q0,-332 24,-310',0,'#140c22',8),oh:()=>oval(0,-314,13,17,'#140c22'),risa:()=>{P('M-34,-334 Q0,-326 34,-334 Q28,-286 0,-286 Q-28,-286 -34,-334Z','#5a0f22','#140c22',6);P('M-28,-331 Q0,-324 28,-331 L26,-321 Q0,-315 -26,-321Z','#fff')},aguanta:()=>{P('M-22,-316 q7,-9 14,0 t14,0 t14,0',0,'#140c22',8);[-1,1].forEach(s=>oval(s*62,-322,26,24,'#ff6a7acc'))}}
export const mun=(x,y,s,c,o={})=>{const cara=o.cara??'feliz',mx=o.mira??0;const p=sprite(`m${c}${cara}${mx}${o.corbata??''}${o.pelo??''}`,340,520,30,()=>{
    const b='M-98,0 C-112,-70 -110,-214 -74,-248 Q0,-286 74,-248 C110,-214 112,-70 98,0 Q0,24 -98,0Z';sombra(0,4,150,24)
    P(b,lg(-108,0,112,0,oscuro(c,.25),claro(c,.28),c,oscuro(c,.35),oscuro(c,.72)));X.save();X.clip(new Path2D(b));X.fillStyle=lg(0,-280,0,20,'#ffffff40','#ffffff00','#00000000','#00000070');X.fillRect(-130,-300,260,330);P('M-70,-220 C-84,-150 -84,-90 -78,-30',0,'#ffffff80',14);P('M108,-230 C118,-140 116,-60 102,10',0,claro(c,.55),10);sombra(0,-262,96,40,.6);X.restore()
    if(o.corbata){P('M-46,-262 L0,-216 L46,-262 L30,-272 L-30,-272Z','#f4f1ff');P('M-13,-238 L13,-238 L24,-120 L0,-92 L-24,-120Z',o.corbata,oscuro(o.corbata,.4),4)}
    oval(0,-350,86,86,rg(-30,-386,150,claro(c,.6),c,oscuro(c,.62)));X.save();X.beginPath();X.arc(0,-350,86,0,TAU);X.clip();P('M52,-420 A86,86 0 0 1 52,-280',0,claro(c,.5)+'aa',12);X.restore();oval(-34,-398,24,13,'#ffffffb0')
    if(o.pelo=='calvo')[-1,1].forEach(k=>oval(k*78,-352,20,34,'#e8e4f4'));else if(o.pelo)P('M-88,-352 C-100,-460 -30,-470 0,-446 C40,-474 104,-450 88,-352 C70,-396 40,-404 0,-400 C-44,-398 -70,-392 -88,-352Z',lg(0,-460,0,-350,claro(o.pelo,.2),o.pelo))
    if(cara!='nada'){[-1,1].forEach(k=>{if(cara=='risa'||cara=='aguanta')P(`M${k*32+mx*9-15},-354 q15,-18 30,0`,0,'#140c22',8);else{oval(k*30+mx*9,-358,cara=='oh'?15:12,cara=='oh'?21:17,'#140c22');oval(k*30+mx*9-4,-365,4.5,6,'#fff')}});if(cara=='serio')[-1,1].forEach(k=>linea([[k*48+mx*9,-388],[k*16+mx*9,-380]],8,'#140c22'));at(mx*9,0,1,CARA[cara])}})
  o.r||o.sy?at(x,y,[1,o.sy??1],()=>pega(p,0,0,s),o.r??0):pega(p,x,y,s)}

// coins: spinning (moneda), lying flat (plana), pile (pila)
export const moneda=(x,y,r,g=0,s='')=>{const k=cos(g),p=sprite('mon'+s,240,240,120,()=>{oval(0,0,114,114,lg(-80,-90,90,90,'#fff3b0','#ffc93c','#c77c08'));oval(0,0,92,92,lg(80,90,-80,-90,'#fff0a0','#ffbe2a','#b96c04'));oval(0,0,84,84,rg(-24,-30,130,'#ffe680','#ffc02e','#d98a0c'));if(s)txt(s,0,6,s.length>1?84:112,'#a35c02');P('M-88,-34 A94,94 0 0 1 -34,-88',0,'#ffffffcc',9)});if(abs(k)<.97){const e=sin(g)*r*.16;oval(x+e,y,r*abs(k),r*.98,'#9c5a04')}at(x,y,[max(.05,abs(k)),1],()=>pega(p,0,0,r/114))}
export const plana=(x,y,r,h=r*.3)=>{const p=sprite('plana',260,150,60,()=>{X.fillStyle=lg(-110,0,110,0,'#a35c02','#ffe27a','#ffc02e','#8a4a02');X.beginPath();X.ellipse(0,0,110,44,0,0,PI);X.lineTo(-110,-33);X.ellipse(0,-33,110,44,0,PI,0,true);X.fill();for(let i=-9;i<10;i++)linea([[i*11.5,-33+44*(1-(i/9.6)**2)**.5],[i*11.5,44*(1-(i/9.6)**2)**.5]],2,'#8a4a0255');oval(0,-33,110,44,lg(-90,-60,90,10,'#fff3b0','#ffc93c','#d98a0c'));oval(0,-33,84,32,0,'#c77c08aa',5)});pega(p,x,y,r/110)}
export const pila=(x,y,n,r,t=9)=>{sombra(x,y+r*.12,r*1.5,r*.5);for(let i=0;i<n;i++){const u=clamp(t*14-i);if(u<=0)break;plana(x+(hash(i+x)-.5)*r*.14,y-i*r*.31-(1-ease(u))*260,r)}}
export const tarro=(x,y,s,lleno,t=0)=>at(x,y,s,()=>{sombra(0,6,200,40);X.save();X.beginPath();X.roundRect(-150,-330,300,330,54);X.clip();X.fillStyle=lg(-150,0,150,0,'#cfe6ff30','#cfe6ff0c','#cfe6ff30');X.fillRect(-150,-330,300,330);const n=round(lleno*42);for(let i=0;i<n;i++){const f=floor(i/6);plana(-112+(i%6)*45+(f%2)*14,-6-f*40-hash(i)*8,52)}X.restore();rect(-150,-330,300,330,0,54,'#dff0ffaa',7);P('M-116,-276 L-116,-90',0,'#ffffffb0',14);rect(-164,-378,328,58,lg(0,-378,0,-320,'#f6f8ff','#8d95ad'),20);rect(-70,-360,140,16,'#1b1d2e',8)})

// phone: 440x900 screen centred; f draws inside
export const movil=(x,y,s,f,r=0,c1='#0b3b36',c2='#07201f')=>at(x,y,s,()=>{rect(-246,-486,492,972,lg(-246,0,246,0,'#8f98b3','#2a2d42','#11121f','#4b5068'),86);rect(-232,-472,464,944,'#05060c',74);X.save();X.beginPath();X.roundRect(-216,-456,432,912,60);X.clip();X.fillStyle=lg(0,-456,0,456,c1,c2);X.fillRect(-216,-456,432,912);f();X.fillStyle=lg(-216,-456,160,300,'#ffffff26','#ffffff08','#ffffff00');X.beginPath();X.moveTo(-216,-456);X.lineTo(120,-456);X.lineTo(-216,260);X.fill();X.restore();rect(-62,-440,124,30,'#000',15)},r)
export const globo=(x,y,w,h,c,lado=1)=>{P(lado>0?`M${x+w/2-50},${y+h/2-20} L${x+w/2+26},${y+h/2+22} L${x+w/2-6},${y+h/2-56}Z`:`M${x-w/2+50},${y+h/2-20} L${x-w/2-26},${y+h/2+22} L${x-w/2+6},${y+h/2-56}Z`,c);rect(x-w/2,y-h/2,w,h,lg(0,y-h/2,0,y+h/2,claro(c,.25),c),34)}
export const placa=(s,x,y,z,c='#fff',a=1,o={})=>{if(a<=0)return;c=h6(c);at(x,y,a,()=>{X.font=`900 ${z}px Inter`;const w=X.measureText(s).width+z*.9;if(w>1000)X.scale(1000/w,1000/w);rect(-w/2,-z*.78,w,z*1.56,o.f??'#0a0a18e6',z*.38,o.c??c+'99',5);txt(s,0,z*.05,z,c);if(o.sub){let q=z*.42;X.font=`800 ${q}px Inter`;q*=min(1,980/X.measureText(o.sub).width);txt(o.sub,0,z*.85+q*.8,q,'#fff',{b:'#05050f',w:800})}},o.r??0)}
export const precio=(x,y,s,a,b,r=0,c='#0c8f5a')=>at(x,y,s,()=>{linea([[0,-1500],[0,-150]],5,'#ffffff90');P('M0,-190 L150,-90 L150,190 Q150,214 126,214 L-126,214 Q-150,214 -150,190 L-150,-90Z',lg(-150,-190,150,214,'#fffdf0','#f7e9bd','#d9c388'),'#7a643044',5);oval(0,-120,20,20,'#2a2338','#b79f5e',8);txt(a,0,-24,58,c);txt(b,0,96,140,'#17332a')},r)
export const sello=(s,x,y,z,c,u,r=-.12)=>{if(u<=0)return;con(clamp(u*8),()=>at(x,y,1+1.6*exp(-u*16),()=>{X.font=`900 ${z}px Inter`;const w=X.measureText(s).width+z*.7;rect(-w/2,-z*.75,w,z*1.5,'#0a0614d9',z*.2,c,z*.1);txt(s,0,z*.05,z,c)},r))}
export const tacha=(x,y,r,u,c=ROJO)=>{if(u<=0)return;const a=clamp(u*7),b=clamp(u*7-1);X.save();X.shadowColor='#000';X.shadowBlur=18;linea([[x-r,y-r],[x-r+2*r*a,y-r+2*r*a]],r*.26,c);if(b>0)linea([[x+r,y-r],[x+r-2*r*b,y-r+2*r*b]],r*.26,c);X.restore()}
export const tienda=(x,y,s,o={})=>{const c=o.c??'#2f7bff',b=o.t??'VIDEO',mk=on=>sprite(`t${c}${b}${on}`,560,500,30,()=>{const k=on?0:.78,q=v=>oscuro(v,k);sombra(0,4,280,34);rect(-210,-350,420,350,lg(-210,0,210,0,q(claro(c,.15)),q(c),q(oscuro(c,.5))),14);rect(-180,-206,360,176,on?lg(0,-206,0,-30,'#fff2b8','#ffc557'):'#0c0d1c',10,q('#20243c'),8);for(let i=0;i<3;i++)for(let j=0;j<7;j++)if(j!=3)rect(-168+j*49,-190+i*52,36,40,q([ROJO,'#2f7bff','#1fbf8f','#8a5cff'][(i*3+j)%4]),4);rect(-44,-196,88,196,on?'#ffe9a8':'#090a16',6,q('#20243c'),8);for(let i=0;i<8;i++)P(`M${-240+i*60},-262 L${-180+i*60},-262 L${-180+i*60},-214 Q${-210+i*60},-184 ${-240+i*60},-214Z`,q(i%2?'#fff6e0':o.a??'#ffc93c'));rect(-216,-386,432,112,q('#141833'),20,on?o.a??'#ffc93c':'#23263c',8);txt(b,0,-328,b.length>6?62:78,on?CREMA:'#34384f')});const l=o.on??1;if(l<1)pega(mk(0),x,y,s);if(l>0)con(l,()=>pega(mk(1),x,y,s))}

// perspective ground: camera (x,y,z), horizon h, focal f; calls d(sx,sy,k,id,wx,wz) from far to near, k = px per unit
export const mar=(cam,d,{paso=1.15,lejos=46,cerca=1,jit=.5}={})=>{const f=cam.f??1500,h=cam.h??760;for(let r=floor((cam.z+lejos)/paso);r*paso>cam.z+cerca*.5;r--){const w=560/f*(r*paso-cam.z)+1.2;for(let i=floor((cam.x-w)/paso);i*paso<cam.x+w;i++){const id=abs(i*7919+r*104729)%99991,x=(i+(r%2?.5:0)+(hash(id)-.5)*jit)*paso,z=(r+(hash(id+5)-.5)*jit)*paso,q=z-cam.z;if(q<cerca)continue;const k=f/q;d(540+(x-cam.x)*k,h+cam.y*k,k,id,x,z)}}}
export const fondo=(a,b,c,y=900,l=.5)=>{X.fillStyle=lg(0,0,0,1920,a,b);X.fillRect(-200,-200,1480,2320);if(c)luz(540,y,1000,c,l)}
export const suelo=(y,a,b,c)=>{X.fillStyle=lg(0,y,0,1920,a,b);X.fillRect(-200,y,1480,2200-y);if(c)at(540,y+240,[1,.32],()=>luz(0,0,760,c,.5))}
export const haces=(t,cs,y=760,a=.5)=>{X.save();X.globalCompositeOperation='lighter';cs.forEach((c,i)=>{const x=(i+.5)/cs.length*1240-80,q=sin(t*.9+i*2.1)*300;X.fillStyle=lg(0,y,0,y-900,c+'aa',c+'00');X.globalAlpha=a*(.7+.3*sin(t*2+i));X.beginPath();X.moveTo(x-16,y);X.lineTo(x+q-130,y-1000);X.lineTo(x+q+130,y-1000);X.lineTo(x+16,y);X.fill()});X.restore()}
export const foco=(x,y,w,c='#ffffff',a=.28)=>{c=h6(c);X.save();X.globalCompositeOperation='lighter';X.globalAlpha*=a;X.fillStyle=lg(0,-100,0,y,c,c+'30');X.beginPath();X.moveTo(x-70,-200);X.lineTo(x+70,-200);X.lineTo(x+w,y);X.ellipse(x,y,w,w*.2,0,0,PI);X.fill();X.restore()}
export const polvo=(t,c='#ffffff',n=26,a=.5)=>{for(let i=0;i<n;i++)luz((hash(i)*1200+t*18*(hash(i+3)-.5)*4)%1200-60,(hash(i+40)*1920-t*30*hash(i+9)+3840)%1920,5+hash(i+7)*12,c,a*(.4+.6*abs(sin(t*1.4+i))))}
export const chispas=(x,y,u,c=ORO,n=16,R=300)=>{if(u<=0||u>1)return;for(let i=0;i<n;i++){const a=i/n*TAU+hash(i),r=R*(1-exp(-4*u))*(.5+hash(i+4)*.6);luz(x+cos(a)*r,y+sin(a)*r+160*u*u,34*(1-u)+6,c,1-u)}}
export const arco=(a,b,u,h)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)-4*h*u*(1-u)]
export const miles=n=>round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.')
export const sino=(t,t0)=>[['SÍ',300,VERDE],['NO',780,ROJO]].forEach(([s,x,c],i)=>placa(s,x,1480+10*sin(t*6+i*2),130,'#fff',pop(t-t0-i*.12)*(1+.03*sin(t*8+i*3)),{f:oscuro(c,.2),c:claro(c,.4)}))
export const film=(tomas,o={})=>{window.initFilm=async(w,h)=>{
  await Promise.all([800,900].map(k=>document.fonts.load(`${k} 80px Inter`)));if(!document.fonts.check('900 80px Inter'))throw Error('falta Inter')
  const cv=lienzo(w,h),u=w/1080;X=cv.getContext('2d');X.imageSmoothingQuality='medium'
  const R=new T.WebGLRenderer({antialias:false});R.setPixelRatio(1);R.setSize(w,h);document.body.append(R.domElement)
  const m=new T.CanvasTexture(cv);m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true;m.wrapS=m.wrapT=T.MirroredRepeatWrapping
  const mat=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{m:{value:m},t:{value:0},w:{value:new T.Vector2()},b:{value:log2(w/540)}},vertexShader:'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`in vec2 v;out vec4 o;uniform sampler2D m;uniform float t,b;uniform vec2 w;
   void main(){vec3 c=vec3(0.),g=c;vec2 d=w*(1.-smoothstep(.74,.79,v.y));if(d==vec2(0.))c=textureLod(m,v,0.).rgb;else for(int j=0;j<14;j++)c+=textureLod(m,v+d*(.4+float(j)/14.),0.).rgb/14.;for(int i=0;i<4;i++){float l=2.+float(i)+b,r=exp2(l)*.8;for(int k=0;k<8;k++){float a=float(k)*.7854+float(i)*.4;vec3 q=textureLod(m,v+vec2(cos(a)/1080.,sin(a)/1920.)*r*1080./float(textureSize(m,0).x),l).rgb;g+=max(q-.74,0.)*(1.-.15*float(i));}}
   c+=g*.05;c=mix(c,c*c*(3.-2.*c),.22);vec2 p=(v-.5)*vec2(.9,1.);c*=1.-.42*dot(p,p)*1.5;float n=fract(sin(dot(floor(v*vec2(1080.,1920.)),vec2(12.9898,78.233))+t*7.)*43758.5);o=vec4(c+(n-.5)*.022,1.);}`})
  const S=new T.Scene(),cam=new T.Camera();S.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  // captions: words appear as they are said, spoken word in colour
  const caps=[];for(const [s,a,b,l] of D.words){const c=caps.at(-1);if(!c||c.fin||c.l!=l||c.w.length>3||(c.w.map(q=>q[0]).join(' ')+s).length>19)caps.push({w:[],a,l});const k=caps.at(-1);k.w.push([s,a]);k.b=b;k.fin=/[.,:?]$/.test(s)}
  for(let i=1;i<caps.length;i++){const p=caps[i-1],c=caps[i];if(p.l==c.l&&(c.w.length<2||p.w.length<2)&&(p.w.length+c.w.length)<5&&[...p.w,...c.w].map(q=>q[0]).join(' ').length<24){p.w.push(...c.w);p.b=c.b;p.fin=c.fin;caps.splice(i--,1)}}
  const sub=t=>{const c=caps.findLast(c=>c.a-.04<=t);if(!c||t>c.b+.45)return;X.font='900 86px Inter';const g=X.measureText(' ').width,ws=c.w.map(q=>[q[0],X.measureText(q[0]).width,q[1]]),m=ws.reduce((a,q)=>a+q[1]+g,-g),on=ws.findLastIndex(q=>q[2]-.04<=t);at(540,o.sub??330,min(1,960/m),()=>{let x=-m/2;ws.forEach(([s,w,a],i)=>{const v=clamp((t-a+.05)*9+(c==caps[0]&&!i?1:0));if(v>0)con(v,()=>at(x+w/2,(1-v)*24,.85+.15*pop((t-a+.05)*3),()=>txt(s,0,0,86,i==on?o.acento??ORO:'#fff',{b:'#05040ed0'})));x+=w+g})})}
  const golpes=o.golpes??[]
  const draw=t=>{AH=t;encima.length=0;X.setTransform(u,0,0,u,0,0);X.globalAlpha=1;X.globalCompositeOperation='source-over';X.fillStyle='#05040e';X.fillRect(0,0,1080,1920)
    if(t<0){mat.uniforms.w.value.set(0,0);o.portada();mat.uniforms.t.value=0;m.needsUpdate=true;R.render(S,cam);return}
    const i=max(0,tomas.findLastIndex(q=>q[0]<=t)),s=t-tomas[i][0],[tp,px,py,pz]=tomas[i][2]??[99,540,960,1],e=ease((s-tp)*4.5),k=(1.03+.02*s+(i?.06*exp(-s*9):0))*lerp(1,pz,e);let gx=0,gy=0;for(const g of golpes)if(t>=g){const q=16*exp(-(t-g)*9);gx+=q*sin((t-g)*70);gy+=q*cos((t-g)*83)}
    at(540+gx,960+gy,k,()=>at(-lerp(540,px,e)+8*sin(t*1.3),-lerp(960,py,e)+10*cos(t*1.1),1,()=>tomas[i][1](t,s)));encima.forEach(f=>f());const wq=i&&s<.2?(1-s/.2)**2*.3:0;mat.uniforms.w.value.set(i%3==2?0:(i%2?wq:-wq),i%3==2?-wq*.6:0)
    sub(t);mat.uniforms.t.value=t;m.needsUpdate=true;R.render(S,cam)}
  return {draw,gl:R.getContext()}}}
const log2=Math.log2
