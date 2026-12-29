const {sin,cos,PI,min,max,abs,floor,exp}=Math,TAU=2*PI,W=1920,H=1080,INK='#2a1a24'
const cl=x=>min(1,max(0,x)),ez=x=>(x=cl(x),x*x*(3-2*x)),lerp=(a,b,u)=>a+(b-a)*u,back=x=>(x=cl(x),1+2.7*(x-1)**3+1.7*(x-1)**2)
const hash=n=>{const s=sin(n*127.1+31.7)*43758.5453;return s-floor(s)}
const {L,ch,w:OW,h:OH}=TL,VT=OH>OW,CX=OW/2,CY=OH/2,at=(i,w=0)=>L[i][w][1],eur=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.')+' €'
let c,T=0
const P=f=>{const p=new Path2D;f(p);return p},el=(x,y,rx,ry=rx)=>P(p=>p.ellipse(x,y,rx,ry,0,0,TAU)),rr=(x,y,w,h,r=20)=>P(p=>p.roundRect(x,y,w,h,r)),D=s=>new Path2D(s)
const fill=(p,f)=>{c.fillStyle=f;c.fill(p)},line=(p,s=INK,w=7)=>{c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
const at2=(x,y,s,r,f)=>{c.save();c.translate(x,y);c.rotate(r);Array.isArray(s)?c.scale(...s):c.scale(s,s);f();c.restore()}
// relleno con sombra de cómic en media luna + contorno
function cel(p,f,w=7,k=12){c.save();c.clip(p);fill(p,f);const q=P(g=>{g.rect(-4e3,-4e3,8e3,8e3);g.addPath(p,new DOMMatrix([1,0,0,1,-k,-k*.8]))});c.fillStyle='rgba(50,10,60,.17)';c.fill(q,'evenodd');c.restore();if(w)line(p,INK,w)}
function txt(s,x,y,sz,f='#ffd91c',o={}){c.save();c.translate(x,y);c.rotate(o.r||0);const k=o.k??1;c.scale(k,k);c.font=`${sz}px Lilita`;c.textAlign=o.a||'center';c.textBaseline='middle';if(o.w!==0){c.strokeStyle=o.st||INK;c.lineWidth=o.w||sz*.2;c.strokeText(s,0,sz*.03)}c.fillStyle=f;c.fillText(s,0,0);c.restore()}
const popt=(s,x,y,sz,t0,f,o={})=>T>t0&&txt(s,x,y,sz,f,{...o,k:back((T-t0)/.28)})
const glow=(x,y,r,f)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f);g.addColorStop(1,f.replace(/[\d.]+\)$/,'0)'));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
const grad=(a,b,h=H)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
const full=f=>{c.fillStyle=f;c.fillRect(-400,-400,2800,2800)}

// ---------- personajes ----------
const WHO={tu:{sk:'#ffe3c4',top:'#e8a92c',leg:'#3d4a63'},ruben:{sk:'#f6c199',top:'#2f3f66',leg:'#26304a',hair:'#5a3420'},marta:{sk:'#fbd0ae',top:'#e2606b',leg:'#4a3550',hair:'#2b2230'},ivan:{sk:'#b9794f',top:'#2f9b92',leg:'#5b5346',hair:'#231a1c'},lucia:{sk:'#fbd3b5',top:'#8a62c9',leg:'#3a4a5e',hair:'#c9602a'},toni:{sk:'#e9ae84',top:'#ff8a3d',leg:'#6b5a48',hair:'#3a2a22'}}
function limb(x0,y0,x1,y1,b,f,sk,w=44){const mx=(x0+x1)/2,my=(y0+y1)/2,dx=x1-x0,dy=y1-y0,q=P(p=>{p.moveTo(x0,y0);p.quadraticCurveTo(mx-dy*b,my+dx*b,x1,y1)});c.lineCap='round';line(q,INK,w+13);line(q,f,w);cel(el(x1,y1,27),sk,6,8)}
function face(who,m,o){const lx=o.lx||0,ly=o.ly||0,b=(T*.37+hash(who.length*3+1))%1<.035,ex=40,ey=-392+ly,I=INK
  c.lineCap='round';c.lineJoin='round'
  const arc=(x,y,r,a,b2,w=8)=>line(P(p=>p.arc(x,y,r,a,b2)),I,w)
  for(const s of[-1,1]){const x=s*ex+lx
    if(m==='laugh'||m==='happy')arc(x,ey+8,16,PI*1.1,PI*1.9);else if(m==='sleep'||b)arc(x,ey-6,15,PI*.1,PI*.9)
    else{fill(el(x,ey,12,m==='shock'?19:17),I);fill(el(x+4,ey-6,4.5,5.5),'#fff')}
    if(who!=='tu'||['sad','worry','smug','shock'].includes(m)){const t={sad:.35,worry:.35,smug:-.22,shock:.1}[m]||0,h={shock:-46,laugh:-36}[m]||-33;at2(x,ey+h,1,s*t,()=>line(P(p=>{p.moveTo(-17,0);p.quadraticCurveTo(0,-8,17,0)}),I,8))}}
  if(m==='laugh'||m==='happy'||m==='smile'){c.globalAlpha=.4;for(const s of[-1,1])fill(el(s*68+lx,-358+ly,18,11),'#ff7a6b');c.globalAlpha=1}
  const y=-345+ly,talk=o.talk?abs(sin(T*17)+sin(T*11.3))/2:0
  if(m==='laugh'){const p=P(p=>{p.moveTo(-40+lx,y-8);p.quadraticCurveTo(lx,y-2,40+lx,y-8);p.quadraticCurveTo(32+lx,y+44,lx,y+44);p.quadraticCurveTo(-32+lx,y+44,-40+lx,y-8)});c.save();fill(p,'#8c2036');c.clip(p);fill(el(lx,y+42,26,16),'#ff7d86');fill(rr(lx-40,y-14,80,15,4),'#fff');c.restore();line(p,I,6)}
  else if(talk>.1){fill(el(lx,y+4,17,4+17*talk),'#8c2036');line(el(lx,y+4,17,4+17*talk),I,6)}
  else if(m==='shock'){fill(el(lx,y+8,14,18),'#8c2036');line(el(lx,y+8,14,18),I,6)}
  else if(m==='sad'||m==='worry')arc(lx,y+22,20,PI*1.18,PI*1.82);else if(m==='neutral'||m==='sleep')line(P(p=>{p.moveTo(lx-14,y+4);p.lineTo(lx+14,y+4)}),I,7)
  else if(m==='smug')line(P(p=>{p.moveTo(lx-16,y+6);p.quadraticCurveTo(lx+12,y+14,lx+30,y-8)}),I,8);else arc(lx,y-12,24,PI*.18,PI*.82)}
// origen en los pies; o: m(ood) l/r (manos) bl/br (curvatura) hold talk look sit flip
function man(who,x,y,s,o={}){const q=WHO[who],m=o.m||'smile',ph=hash(who.length+who.charCodeAt(0))*6,lau=m==='laugh'
  const by=lau?abs(sin(T*9+ph))*-9:sin(T*2.2+ph)*3,l=o.l||[-104,-140],r=o.r||[104,-140]
  at2(x,y,o.flip?[-s,s]:s,o.rot||0,()=>{
    if(!o.sit){c.globalAlpha=.2;fill(el(0,4,120,18),'#000');c.globalAlpha=1;for(const i of[-1,1]){const w=o.walk?sin(T*9)*i*22:0;cel(rr(i*34-26+w,-130,52,118,14),q.leg);cel(el(i*36+w+4,-8,37,18),who==='ruben'?'#5b3322':'#f4efe8',6,7)}}
    c.translate(0,by)
    if(who==='marta')cel(D('M-130,-395C-140,-545 140,-545 130,-395L138,-292C100,-262 -100,-262 -138,-292Z'),q.hair)
    if(who==='lucia'){cel(el(0,-540,46,42),q.hair);cel(D('M-124,-390C-130,-535 130,-535 124,-390L112,-330H-112Z'),q.hair)}
    const sh=(i,h,b,f)=>limb(i*62,-262,...h,b*i,q.top,q.sk)
    if(!o.front){sh(-1,l,o.bl??.18);sh(1,r,o.br??.18)}
    const B=D('M-74,-250C-74,-310 74,-310 74,-250L82,-118C82,-96 -82,-96 -82,-118Z');cel(B,q.top)
    c.save();c.clip(B)
    if(who==='ruben'){fill(D('M-32,-310L32,-310L0,-165Z'),'#fff');fill(D('M-10,-290L10,-290L15,-205L0,-180L-15,-205Z'),'#c93a3a');line(D('M-34,-310L0,-165L34,-310M0,-165L0,-90'),INK,6)}
    if(who==='marta'){fill(D('M-30,-310L30,-310L0,-245Z'),q.sk);line(D('M-30,-310L0,-245L30,-310'),INK,6);fill(rr(-90,-140,180,14,0),'#ffd91c')}
    if(who==='ivan'){for(let i=-2;i<3;i++)line(D(`M${i*34},-320V-80`),'rgba(255,255,255,.28)',9);line(D('M0,-300V-90'),INK,5)}
    if(who==='tu'){line(D('M-20,-290V-235M20,-290V-235'),'#fff',7);line(D('M-44,-150Q0,-172 44,-150V-90M-44,-150V-90'),INK,5)}
    if(who==='lucia'){fill(D('M-30,-310L30,-310L0,-262Z'),q.sk);line(D('M-30,-310L0,-262L30,-310M0,-262V-90'),INK,5);for(let i=0;i<3;i++)fill(el(14,-225+i*42,6),'#fff')}
    if(who==='toni'){for(let i=0;i<9;i++)fill(el(-60+i%3*60,-280+floor(i/3)*70,13),i%2?'#ffe27a':'#2f9b92');line(P(p=>p.arc(0,-318,52,.15*PI,.85*PI)),'#ffd91c',10)}
    c.restore()
    if(o.badge)at2(o.badge*30,-205,1,.05,()=>{cel(rr(-24,-30,48,58,7),'#fff',5,5);fill(el(0,-12,10),q.top);fill(rr(-14,6,28,6,3),INK)})
    c.save();c.translate(0,-300);c.rotate((o.tilt||0)+(lau?sin(T*9+ph)*.045:sin(T*1.6+ph)*.018));c.translate(0,300)
    if(who!=='tu')for(const i of[-1,1])cel(el(i*110,-385,18,24),q.sk,6,6)
    cel(el(0,-400,112,106),q.sk)
    if(who==='ruben')cel(D('M-114,-392C-138,-500 -70,-548 10,-534C96,-552 136,-476 112,-388C104,-424 92,-444 72,-458C24,-436 -44,-446 -84,-466C-100,-440 -108,-418 -114,-392Z'),q.hair)
    if(who==='marta'){cel(D('M-114,-380C-126,-508 -50,-524 0,-520C74,-526 122,-498 114,-380C100,-436 66,-464 26,-474C-20,-446 -84,-430 -114,-380Z'),q.hair);for(const i of[-1,1])cel(el(i*112,-346,9),'#ffd91c',5,3)}
    if(who==='lucia'){cel(D('M-114,-384C-124,-512 -40,-528 10,-522C84,-526 124,-492 114,-384C104,-430 84,-452 60,-464C10,-436 -60,-440 -88,-458C-104,-432 -110,-410 -114,-384Z'),q.hair);for(const i of[-1,1])cel(el(i*112,-350,8),'#7fe0ff',5,3)}
    if(who==='toni'){for(const i of[-1,1])cel(D(`M${i*114},-372C${i*132},-440 ${i*112},-480 ${i*84},-492C${i*92},-450 ${i*98},-410 ${i*114},-372Z`),q.hair);line(P(p=>p.arc(-30,-450,40,PI*1.1,PI*1.5)),'rgba(255,255,255,.6)',9)}
    if(who==='ivan'){const H2=[[-96,-440,30],[-72,-482,36],[-26,-506,40],[26,-508,40],[72,-484,37],[97,-440,30]];for(const h of H2)line(el(...h),INK,14);for(const h of H2)fill(el(...h),q.hair);for(const h of H2)line(P(p=>p.arc(h[0]-4,h[1]-4,h[2]*.55,PI,PI*1.6)),'rgba(255,255,255,.16)',6)}
    face(who,m,o)
    if(who==='toni')cel(D(`M${o.lx||0},-362c-20,-14 -52,-6 -62,16c24,6 46,4 62,-4c16,8 38,10 62,4c-10,-22 -42,-30 -62,-16Z`),q.hair,6,4)
    if(o.cool){const X=o.lx||0;for(const i of[-1,1]){const g=rr(X+i*42-36,-420,72,50,18);cel(g,'#1d1a28',7,4);line(D(`M${X+i*42-20},-408l16,0`),'#8fd6f2',7)}line(D(`M${X-8},-404H${X+8}`),INK,8)}
    if(who==='ivan'){for(const i of[-1,1]){fill(el(i*40+(o.lx||0),-392,31),'rgba(255,255,255,.2)');line(el(i*40+(o.lx||0),-392,31),INK,7)}line(D(`M${-9+(o.lx||0)},-394H${9+(o.lx||0)}`),INK,7)}
    if(who==='tu'){cel(el(0,-532,24),'#fff');cel(D('M-114,-430C-116,-562 116,-562 114,-430Z'),'#2e9e63');for(let i=-2;i<3;i++)line(D(`M${i*36},-520Q${i*44},-480 ${i*42},-450`),'rgba(0,0,0,.15)',6);cel(rr(-124,-458,248,46,23),'#37b974')}
    if(o.tear)fill(el(58+(o.lx||0),-360+((T*60)%50),8,12),'#7fd0ff')
    c.restore()
    if(o.front){sh(-1,l,o.bl??.18);sh(1,r,o.br??.18)}
    if(o.hold)at2(...(o.hp||r),1,0,()=>{if(o.flip)c.scale(-1,1);o.hold()})
  })}

// ---------- objetos ----------
const lent=(x,y,rx,ry)=>{const p=el(x,y,rx,ry);c.save();c.clip(p);fill(p,'#8a4a22');for(let i=0;i<90;i++){const a=hash(i)*TAU,r=hash(i+200)**.5;fill(el(x+cos(a)*r*rx,y+sin(a)*r*ry,rx*.06,ry*.1),['#b56a2f','#6d3517','#d08a45','#e8702a'][i%4])}c.restore();line(p,INK,6)}
function taper(x,y,s,o={}){at2(x,y,s,o.r||0,()=>{const f=o.f||'#ff6b2c';if(o.open){lent(0,-62,150,34);cel(D('M-170,-60C-170,-20 -150,70 -125,84H125C150,70 170,-20 170,-60C150,-22 -150,-22 -170,-60Z'),f,8,16);for(let i=-1;i<2;i++){const u=(T*.5+i*.33+1)%1;c.globalAlpha=.5*sin(PI*u);line(P(p=>{p.moveTo(i*60,-110-u*90);p.bezierCurveTo(i*60+26,-140-u*90,i*60-26,-170-u*90,i*60,-205-u*90)}),'#fff',12);c.globalAlpha=1}}
  else{cel(D('M-160,-46H160C156,10 142,72 122,84H-122C-142,72 -156,10 -160,-46Z'),f,8,16);cel(rr(-176,-84,352,48,18),o.lid||'#fff3df',8,10);cel(rr(-34,-94,68,24,10),f,6,5)}
  fill(rr(-104,2,18,46,9),'rgba(255,255,255,.45)')})}
function plate(x,y,s){at2(x,y,s,0,()=>{cel(el(0,0,130,36),'#fff',6,8);line(el(0,-3,92,22),'#d8cfd8',5);cel(D('M-62,-12C-60,-52 40,-56 62,-22C70,2 -50,16 -62,-12Z'),'#9a4a2c',6,8);for(let i=0;i<3;i++)line(D(`M${-34+i*28},-34L${-22+i*28},-6`),'#5e2716',6)})}
function glass(x,y,s,f='#c22f4a'){at2(x,y,s,0,()=>{c.globalAlpha=.85;cel(D('M-34,-120C-40,-40 40,-40 34,-120Z'),'#ffffff66',0);c.globalAlpha=1;fill(D('M-35,-95C-32,-46 32,-46 35,-95Z'),f);line(D('M-34,-120C-44,-40 44,-40 34,-120ZM0,-58V0M-28,0H28'),INK,6)})}
function phone(x,y,s,r,scr,on=1){at2(x,y,s,r,()=>{cel(rr(-170,-330,340,660,44),'#26222e',9,10);const p=rr(-150,-308,300,616,28);fill(p,on?'#f7f3ea':'#15131b');c.save();c.clip(p);scr&&scr();c.restore();fill(rr(-45,-300,90,20,10),'#26222e')})}
function coin(x,y,r,sq=1,o={}){at2(x,y,[r/60*sq,r/60],o.r||0,()=>{cel(el(0,0,60),'#ffc93c',7,10);line(el(0,0,44),'#d98f12',6);if(!o.nosym)txt('€',0,2,58,'#b96e08',{w:0})})}
function pile(x,y,n,s=1){for(let i=0;i<n;i++)at2(x+(hash(i+3)-.5)*14*s,y-i*24*s,s,0,()=>{cel(P(p=>{p.ellipse(0,0,74,22,0,0,PI);p.lineTo(-74,-20);p.ellipse(0,-20,74,22,0,PI,TAU);p.closePath()}),'#eaa520',6,8);cel(el(0,-20,74,22),'#ffd34d',6,5)})}
function bub(x,y,w,h,t,f='#fff',col=INK,side=-1,sz=44){const k=back((T-bub.t)/.25);if(k<=0)return;at2(x,y,k,0,()=>{cel(P(p=>{p.roundRect(-w/2,-h/2,w,h,34)}),f,7,8);const b=D(`M${side*w*.34},${h/2-5}l${side*34},44l${-side*4},-46Z`);fill(b,f);line(D(`M${side*w*.34},${h/2}l${side*34},40L${side*w*.34+side*52},${h/2}`),INK,7);t.split('|').forEach((q,i,a)=>txt(q,0,(i-(a.length-1)/2)*sz*1.2,sz,col,{w:0}))})}
function stamp(s,x,y,t0,sz=120){const u=(T-t0)/.18;if(u>0)at2(x,y,lerp(2.4,1,ez(u)),-.14,()=>{c.globalAlpha=cl(u);c.font=`${sz}px Lilita`;const w=c.measureText(s).width+70;fill(rr(-w/2,-sz*.72,w,sz*1.44,18),'#fff');line(rr(-w/2,-sz*.72,w,sz*1.44,18),'#d8232f',14);txt(s,0,0,sz,'#d8232f',{w:0});c.globalAlpha=1})}
function chart(x,y,w,h,f,u,col,lw=14){line(D(`M${x},${y-h}V${y}H${x+w}`),INK,9);const n=140,p=P(p=>{for(let i=0;i<=n*u;i++)p[i?'lineTo':'moveTo'](x+w*i/n,y-h*f(i/n))});c.lineJoin='round';line(p,INK,lw+12);line(p,col,lw);const e=[x+w*u,y-h*f(u)];cel(el(...e,20),'#fff',7,4);return e}
function table(y=760,f='#a8643a'){cel(P(p=>p.roundRect(-200,y,W+400,600,30)),f,9,0);fill(rr(-200,y+8,W+400,26,0),'rgba(255,255,255,.18)');for(let i=0;i<7;i++)line(D(`M${i*330-60},${y+80+i%3*60}h${180+i%2*90}`),'rgba(60,20,20,.18)',7)}
function car(x,y,s){at2(x,y,s,0,()=>{c.globalAlpha=.25;fill(el(0,78,420,24),'#000');c.globalAlpha=1;cel(D('M-400,40C-410,-40 -360,-60 -250,-74C-190,-150 -120,-176 0,-176C120,-176 170,-140 230,-74C340,-66 400,-40 400,40C400,60 380,66 360,66H-370C-390,66 -400,56 -400,40Z'),'#e33b3b',10,22);cel(D('M-205,-76C-160,-134 -110,-148 -20,-148V-76Z'),'#bfe6f5',7,10);cel(D('M10,-148C100,-148 140,-124 180,-76H10Z'),'#bfe6f5',7,10);for(const i of[-235,235]){cel(el(i,62,72),'#2b2730',9,8);cel(el(i,62,38),'#d9dde4',7,6);for(let k=0;k<5;k++)line(P(p=>{p.moveTo(i,62);p.lineTo(i+cos(k*TAU/5+T)*32,62+sin(k*TAU/5+T)*32)}),'#777',7)}fill(el(376,-14,18,14),'#fff2a8');line(D('M-60,-40h44'),INK,8);line(D('M-330,-30C-200,-44 100,-44 330,-30'),'rgba(255,255,255,.45)',8)})}

// ---------- fondos (en caché, ligeramente desenfocados) ----------
const BG={
  resto(){full(grad('#c9793d','#7c3b27'));for(let i=0;i<9;i++)fill(rr(i*240-60,0,14,H,0),'rgba(60,20,20,.14)');fill(rr(-50,560,2100,600,0),'#5f2a22');line(D('M-50,560H2000'),INK,9);for(let i=0;i<4;i++){const x=130+i*480;cel(rr(x,130,300,330,20),'#2b3a5c',10);for(let k=0;k<9;k++)fill(rr(x+20+k%3*90,170+floor(k/3)*96,56,60,4),hash(i*9+k)>.45?'#ffd77a':'#3d5080');line(D(`M${x+150},130v330M${x},295h300`),INK,9)}for(let i=0;i<3;i++){const x=440+i*520;line(D(`M${x},-20V60`),INK,8);cel(D(`M${x-70},120L${x-34},50H${x+34}L${x+70},120Z`),'#e8a92c',8);glow(x,130,380,'rgba(255,214,120,.55)')}for(let i=0;i<5;i++)cel(rr(i*430-60,600,360,300,40),'#a33a3a',9,24)},
  ofi(){full(grad('#dff1f4','#b7d8dc'));for(let i=0;i<4;i++){cel(rr(60+i*470,90,390,400,14),'#8fd0ee',10,0);fill(D(`M${90+i*470},490l150,-400h80l-150,400Z`),'rgba(255,255,255,.4)');for(let k=0;k<4;k++)fill(rr(75+i*470+k*92,490-90-hash(i*4+k)*150,78,90+hash(i*4+k)*150,4),'rgba(60,110,150,.35)')}fill(rr(-50,760,2100,500,0),'#7f9fae');line(D('M-50,760H2000'),INK,8);for(let i=0;i<4;i++){cel(rr(i*520-40,620,360,30,8),'#f3e3c8',8);cel(rr(i*520+80,500,150,104,10),'#3a4254',8);line(D(`M${i*520+155},604v16`),INK,12)}cel(rr(1780,560,90,120,10),'#c96f43',8);for(let i=0;i<6;i++)cel(el(1825+cos(i*1.1)*60,520-abs(sin(i*1.1))*70,34,48),'#3fa866',7)},
  crema(){const g=c.createRadialGradient(960,460,80,960,540,1200);g.addColorStop(0,'#fff6e2');g.addColorStop(1,'#efcf9f');full(g);for(let i=0;i<260;i++)fill(el(hash(i)*W,hash(i+500)*H,2+hash(i+9)*3),'rgba(150,90,40,.09)')},
  casa(){full(grad('#2b2f57','#1c1b38'));cel(rr(1180,90,520,430,16),'#0f1a3c',12,0);for(let i=0;i<40;i++)fill(el(1200+hash(i)*480,110+hash(i+50)*200,2.5),'#fff');for(let i=0;i<7;i++){const h=90+hash(i+4)*170;fill(rr(1190+i*72,510-h,66,h,0),'#26376a');for(let k=0;k<6;k++)if(hash(i*7+k)>.5)fill(rr(1202+i*72+k%2*26,524-h+floor(k/2)*34,14,18,0),'#ffd77a')}cel(el(1580,190,46),'#fff2c4',0);line(D('M1440,90V520'),INK,10);line(rr(1180,90,520,430,16),INK,12);fill(rr(-50,800,2100,400,0),'#3a2c4d');line(D('M-50,800H2000'),INK,8);cel(rr(130,150,330,40,8),'#6d4a5e',8);[['#c96f43',130],['#37b974',170],['#e8a92c',110],['#7fb4e0',150],['#e2606b',125]].forEach(([f,h],i)=>cel(rr(150+i*50,150-h,42,h,6),f,7,6));line(D('M1790,420V800'),INK,16);cel(D('M1700,420L1740,280H1840L1880,420Z'),'#ffd98a',9);glow(1790,430,520,'rgba(255,205,120,.5)')},
  playa(){full(grad('#4fc3ee','#c8f1f5',620));glow(1500,190,420,'rgba(255,240,170,.95)');cel(el(1500,190,84),'#ffe066',0);fill(rr(-50,520,2100,700,0),'#1fa8c4');for(let i=0;i<14;i++)line(D(`M${hash(i)*1900},${545+i*14}q40,-14 80,0`),'rgba(255,255,255,.6)',6);cel(D('M-100,1200V790C500,690 1300,760 2100,700V1200Z'),'#ffe1a3',9,0);for(const[x,s]of[[230,1],[1760,-1]]){line(D(`M${x},860C${x+s*20},640 ${x+s*70},480 ${x+s*130},380`),INK,46);line(D(`M${x},860C${x+s*20},640 ${x+s*70},480 ${x+s*130},380`),'#a8703f',32);for(let i=0;i<6;i++)at2(x+s*130,380,1,i*1.05-.2,()=>cel(D('M0,0C70,-70 190,-60 250,40C170,0 80,10 0,0Z'),'#2fae5d',7))}},
  calle(){full(grad('#ffb56b','#ffe5b0',700));for(let i=0;i<10;i++){const h=260+hash(i+2)*330;cel(rr(i*210-60,760-h,190,h+40,8),['#d9785b','#c25f6a','#e09a52','#8f5a7c'][i%4],8,16);for(let k=0;k<12;k++)fill(rr(i*210-34+k%3*52,790-h+floor(k/3)*70,32,42,4),hash(i*12+k)>.5?'#ffe9a8':'#6d3b55')}fill(rr(-50,770,2100,60,0),'#cbb9b0');line(D('M-50,770H2000M-50,830H2000'),INK,8);fill(rr(-50,834,2100,400,0),'#5a5468');for(let i=0;i<8;i++)fill(rr(i*280-40,960,150,16,0),'#fff')},
  tormenta(){full(grad('#2b2440','#7a3247'));for(let i=0;i<16;i++)fill(el(hash(i)*W,60+hash(i+30)*150,220,90),['#3b3156','#4a3b66','#2f2747'][i%3])},
  noche(){full(grad('#0f1430','#2a2150'));glow(960,480,900,'rgba(90,110,220,.35)')},
  fiesta(){full(grad('#3a1d5c','#a63a6c'));for(let i=0;i<26;i++)glow(hash(i)*W,hash(i+70)*760,60+hash(i+7)*110,['rgba(255,214,90,.5)','rgba(255,120,170,.5)','rgba(120,220,255,.45)'][i%3]);line(D('M-50,120Q480,300 960,120T2000,120'),INK,7);for(let i=0;i<20;i++){const x=i*100;cel(el(x,120+90*abs(sin(x/960*PI)),16),['#ffd91c','#ff7d86','#7fe0ff'][i%3],5,4)}fill(rr(-50,800,2100,400,0),'#41204f')}
}
const cache={},bg=(k,blur=3)=>{if(!cache[k]){const o=new OffscreenCanvas(W+160,H+90),m=c,g=o.getContext('2d');c=g;g.translate(80,45);g.lineJoin='round';BG[k]();c=m;const b=new OffscreenCanvas(W+160,H+90),h=b.getContext('2d');h.filter=`blur(${blur}px)`;h.drawImage(o,0,0);cache[k]=b}VT?c.drawImage(cache[k],540-1040*1.8,-81,2080*1.8,1125*1.8):c.drawImage(cache[k],-80,-45)}
const rain=()=>{c.globalAlpha=.45;for(let i=0;i<170;i++){const y=(hash(i+9)*2100+T*1500)%2100-100,x=hash(i)*2200-y*.2;line(D(`M${x},${y}l-10,52`),'#a9c4ff',4)}c.globalAlpha=1}

// ---------- mesa compartida ----------
function mesa(o={}){bg('resto');const m=o.m||'smile',pt=o.pt
  man('lucia',760,1080,1,{sit:1,m:o.mi||m,lx:o.lx??-10,...(pt?{l:[-178,-345],bl:-.1}:{})});man('marta',1110,1080,1,{sit:1,m:o.mm||m,lx:o.lx??-14,...(pt?{l:[-172,-340],bl:-.1}:{})})
  man('ruben',1500,1110,1.12,{sit:1,m:o.mr||m,lx:o.lx??-16,talk:o.rt,...(pt?{l:[-205,-350],bl:-.1}:{}),...o.r});if(o.dim){c.fillStyle='rgba(20,8,30,.6)';c.fillRect(-300,-300,W+600,H+600);glow(330,560,560,'rgba(255,220,120,.55)')}
  man('tu',330,1110,1.12,{sit:1,m:o.mt||'smile',lx:o.tx??10,...o.t});table(810);(o.dim?[330]:[330,760,1110,1500]).forEach(x=>{plate(x,868,1);glass(x+150,880,.95)})}
const chat=(who,ms,t0)=>()=>{fill(rr(-150,-308,300,96,0),'#2e9e63');txt(who,0,-248,40,'#fff',{w:0});fill(rr(-150,-212,300,600,0),'#efe6d8');ms.forEach(([me,s,dt],i)=>{const k=back((T-t0-dt)/.22);if(k>0)at2(me?20:-20,-150+i*96,k,0,()=>{fill(rr(-118,-36,236,74,20),me?'#c9f2c0':'#fff');s.split('|').forEach((q,j,a)=>txt(q,0,(j-(a.length-1)/2)*30,27,INK,{w:0}))})})}
const bank=(v,k=1)=>()=>{fill(rr(-150,-308,300,616,0),'#17774c');txt('MI FONDO',0,-200,38,'#c9f7dc',{w:0});txt(v,0,-110,58*k,'#fff',{w:0});line(P(p=>{for(let i=0;i<=30;i++)p.lineTo(-130+i*8.7,180-exp(i/12)*17-sin(i*1.3)*7)}),'#7dffb4',10)}
const crash=x=>x<.55?.42+x*.75+sin(x*31)*.03:max(.1,.83-(x-.55)*1.75+sin(x*60)*.035)
const napkin=(ls)=>{at2(960,500,1,-.025,()=>{cel(P(p=>{p.moveTo(-560,-340);for(let i=0;i<=28;i++)p.lineTo(-560+i*40,-340+(i%2)*9);p.lineTo(560,340);for(let i=28;i>=0;i--)p.lineTo(-560+i*40,340+(i%2)*9);p.closePath()}),'#fffdf6',9,16);line(D('M-540,0H540M0,-330V330'),'rgba(120,90,60,.13)',7);ls.forEach(([s,y,sz,t0,f])=>{const u=cl((T-t0)/.45);if(u>0){c.save();c.beginPath();c.rect(-560,y-sz,1120*u,sz*2);c.clip();txt(s,0,y,sz,f||'#28407e',{w:0});c.restore()}})})}
const wed=()=>{bg('fiesta');man('marta',480,960,1.05,{m:'laugh',l:[-150,-370]});man('ruben',1440,960,1.05,{m:'laugh',r:[150,-370]});man('ivan',1130,960,1.05,{m:'laugh',r:[120,-380]});man('tu',800,960,1.05,{m:'laugh',l:[-150,-330],r:[140,-330]})
  for(let i=0;i<60;i++)at2(hash(i)*W,(hash(i+40)*1100+T*(160+hash(i)*160))%1150-40,1,T*4+i,()=>fill(rr(-9,-5,18,10,2),['#ffd91c','#ff7d86','#7fe0ff','#7dffb4'][i%4]))}

// ---------- objetos del Gordo ----------
const N0='27418'
function decimo(x,y,s,r=0,g=0){at2(x,y,s,r,()=>{g&&glow(0,0,430,'rgba(255,225,120,.8)');cel(rr(-250,-150,500,300,16),'#fff6dc',9,12);line(rr(-232,-132,464,264,8),'#c9302f',7);cel(rr(-214,-112,130,224,8),'#c9302f',5,8);c.save();c.translate(-149,-20);for(let i=0;i<5;i++){c.rotate(TAU/5);fill(D('M0,-52L15,0H-15Z'),'#ffd91c')}c.restore();txt('20 €',-149,74,40,'#fff',{w:0});txt('NAVIDAD',75,-82,48,'#c9302f',{w:0});txt(N0,75,8,104,INK,{w:0});txt('1 DÉCIMO',75,90,36,'#8a7a80',{w:0})})}
function pos(x,y,s,m,r=0){at2(x,y,s,r,()=>{const f={no:'#e3242b',si:'#2fa860'}[m]||'#bfe0d2';cel(rr(-160,-260,320,540,40),'#34384c',10,16);cel(rr(-128,-226,256,170,16),f,7,0);if(m==='no'){txt('TARJETA',0,-172,46,'#fff',{w:0});txt('RECHAZADA',0,-116,44,'#fff',{w:0})}else if(m==='si')line(D('M-50,-142L-12,-104L56,-186'),'#fff',22);else txt('· · ·',0,-140,90,INK,{w:0});for(let i=0;i<12;i++)cel(rr(-116+i%3*82,-26+floor(i/3)*68,68,52,12),i===9?'#e3242b':i===11?'#37b974':'#f1ede4',5,5)})}
const card=(x,y,s,f,r=0)=>at2(x,y,s,r,()=>{cel(rr(-150,-95,300,190,22),f,8,12);cel(rr(-118,-40,56,42,8),'#ffd34d',5,5);fill(rr(-150,-72,300,20,0),'rgba(0,0,0,.25)');txt('•••• 0007',30,52,36,'#fff',{w:0})})
function tv(x,y,s,f){at2(x,y,s,0,()=>{cel(rr(-420,-260,840,520,30),'#26222e',10);const p=rr(-390,-230,780,460,14);fill(p,'#7a1f3a');c.save();c.clip(p);f();c.restore();line(D('M-120,262l-50,60M120,262l50,60'),INK,20)})}
const bola=(x,y,r,s)=>{cel(el(x,y,r),'#f1d9a8',7,r*.2);txt(s,x,y+3,r*1.15,INK,{w:0})}
function bus(x,y,s,who){at2(x,y,s,0,()=>{cel(rr(-520,-330,1040,400,44),'#37b974',10,22);fill(rr(-515,-60,1030,26,0),'#fff');for(let i=0;i<4;i++){const p=rr(-480+i*215,-290,185,190,16);cel(p,'#bfe6f5',8,8);if(who&&i===2){c.save();c.clip(p);man(who,-480+i*215+92,40,.62,{sit:1,m:'smile'});c.restore();line(p,INK,8)}}cel(rr(390,-290,105,330,14),'#bfe6f5',8,8);for(const i of[-300,290]){cel(el(i,74,66),'#2b2730',9,8);cel(el(i,74,30),'#d9dde4',6,5)}cel(rr(-120,-385,240,54,12),'#26222e',7);txt('OFICINA',0,-357,38,'#ffb52e',{w:0})})}
function bar(x,y,s,off){at2(x,y,s,0,()=>{cel(rr(-430,-430,860,560,14),off?'#8d8590':'#d9785b',10,22);cel(rr(-390,-400,780,120,16),off?'#4b4654':'#2b3a5c',8);txt('BAR EL CUÑADO',0,-338,84,off?'#a39ba6':'#ffd91c');if(off){for(let i=0;i<9;i++)cel(rr(-350,-250+i*40,700,42,4),'#a9a4b0',5,4)}else{cel(rr(-350,-230,400,220,10),'#ffe9a8',8,10);cel(rr(120,-230,190,360,10),'#6d3b2b',8,12);glass(-250,-14,1.1);glass(-60,-14,1.1,'#ffc93c')}for(let i=0;i<9;i++)cel(D(`M${-405+i*90},-280h90v26q-45,44 -90,0Z`),i%2?'#fff':off?'#77707c':'#e3242b',6,4)})}
BG.bar=()=>{full(grad('#4b2b3f','#8a4a3a'));for(let i=0;i<3;i++){cel(rr(60,130+i*160,1800,20,4),'#8a5a35',7);for(let k=0;k<20;k++)cel(rr(90+k*88,130+i*160-90-hash(i*20+k)*20,40,90+hash(i*20+k)*20,[14,14,4,4]),['#37b974','#e8a92c','#c93a5a','#7fb4e0'][floor(hash(i*30+k)*4)],6,6)}fill(rr(-50,760,2100,500,0),'#5f3322');line(D('M-50,760H2000'),INK,9)}
BG.noct=()=>{BG.calle();c.fillStyle='rgba(18,14,60,.66)';c.fillRect(-300,-300,2800,2000);for(const x of[330,1590]){line(D(`M${x},830V330`),INK,18);cel(el(x,310,34),'#fff2c4',8,0);glow(x,330,420,'rgba(255,214,120,.6)')}}
// moneda con mordisco: recorta los círculos g y dibuja su borde solo dentro de la moneda
function mordida(x,y,r,g){c.save();for(const h of g)c.clip(P(p=>{p.rect(-400,-400,2800,2800);p.arc(...h,0,TAU)}),'evenodd');coin(x,y,r,1,{nosym:1});c.clip(el(x,y,r+8));for(const h of g)line(el(...h),INK,26);c.restore()}
const mk=a=>a.map(([i,w,f,a,b])=>({t0:i===0&&w===0?0:at(i,w)-.06,f,a,b}))
