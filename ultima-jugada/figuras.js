// Personajes y campo del canal de deportes: cabeza, busto, jugador articulado, estadio, balon, copa, marcador
import {X,at,con,abs,capa,rect,oval,P,linea,txt,sprite,pega,luz,lg,claro,oscuro,sin,cos,PI,TAU,min,max,floor,clamp,lerp,pop,hash} from './base.js'
const round=Math.round
export const NO='#141a33',ORO='#ffc93c',ROJ='#e8283c',VER='#19b05a',BLA='#f7f8ff',PI1='#eab38c',PI2='#c98a62',PI3='#8a5636'
// reloj para el parpadeo: cada escena lo pone en hora
let T=0;export const hora=t=>{T=t}
const TINTA='#1d2238'
// miembro que se estrecha: lista de [a,b,ra,rb]; primero toda la tinta y luego el color, sin raya en las juntas
const casco=([a,b,ra,rb],k)=>{const d=max(1,Math.hypot(b[0]-a[0],b[1]-a[1])),g=Math.atan2(b[1]-a[1],b[0]-a[0]),q=Math.acos(clamp((ra-rb)/d,-1,1));X.beginPath();X.arc(...a,ra+k,g+q,g-q+TAU);X.arc(...b,rb+k,g-q,g+q);X.closePath();X.fill()}
const tubo=(s,c,k=4.5)=>{X.fillStyle=TINTA;s.forEach(q=>casco(q,k));X.fillStyle=c;s.forEach(q=>casco(q,0))}
const mitad=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)]
const recorte=(d,f)=>{X.save();X.clip(new Path2D(d));f();X.restore()}

const CARA='M-97,-205 C-99,-150 -95,-112 -83,-78 C-69,-42 -34,-16 0,-16 C34,-16 69,-42 83,-78 C95,-112 99,-150 97,-205 C95,-284 54,-314 0,-314 C-54,-314 -95,-284 -97,-205Z'
const CARACR='M-91,-205 C-94,-152 -93,-116 -87,-80 C-81,-52 -52,-18 -26,-11 Q0,-7 26,-11 C52,-18 81,-52 87,-80 C93,-116 94,-152 91,-205 C89,-284 54,-314 0,-314 C-54,-314 -89,-284 -91,-205Z'
const DIENTES='#fbfcff',LABIO=s=>oscuro(s,.34)
const BOCA={serio:s=>{P('M-27,-72 Q0,-77 27,-72',0,NO,7);P('M-15,-56 Q0,-51 15,-56',0,oscuro(s,.24),6)},
 feliz:s=>{P('M-40,-84 Q0,-74 40,-84 Q32,-46 0,-45 Q-32,-46 -40,-84Z','#5a1020',NO,6);P('M-34,-80 Q0,-72 34,-80 L29,-68 Q0,-61 -29,-68Z',DIENTES);P('M-48,-90 q-6,6 -4,12 M48,-90 q6,6 4,12',0,oscuro(s,.26),5)},
 triste:s=>{P('M-28,-60 Q0,-80 28,-60',0,NO,7);P('M-14,-48 Q0,-54 14,-48',0,oscuro(s,.24),6)},
 oh:s=>{oval(0,-68,19,24,'#5a1020',NO,6);oval(0,-54,11,8,'#d2566a')},
 fuerza:s=>{P('M-38,-84 Q0,-92 38,-84 Q42,-58 32,-54 Q0,-48 -32,-54 Q-42,-58 -38,-84Z',DIENTES,NO,6);P('M-36,-69 Q0,-72 36,-69 M-19,-86 L-17,-53 M0,-88 L0,-51 M19,-86 L17,-53',0,'#8d95b8',3)},
 grito:s=>{P('M-46,-98 Q0,-88 46,-98 Q48,-30 0,-28 Q-48,-30 -46,-98Z','#5a1020',NO,7);P('M-40,-93 Q0,-83 40,-93 L36,-77 Q0,-68 -36,-77Z',DIENTES);P('M-26,-44 Q0,-66 26,-44 Q0,-28 -26,-44Z','#e8566a');P('M-57,-106 q-8,10 -4,22 M57,-106 q8,10 4,22',0,oscuro(s,.26),5)}}
// pelo por detras y por delante de la cara
const SONRISA=s=>{P('M-46,-90 Q0,-78 46,-90 Q40,-44 0,-42 Q-40,-44 -46,-90Z','#5a1020',NO,6);P('M-40,-86 Q0,-75 40,-86 Q36,-62 0,-60 Q-36,-62 -40,-86Z','#ffffff');P('M-13,-79 L-12,-62 M13,-79 L12,-62 M0,-78 L0,-61',0,'#d5dcec',2);P('M-56,-97 q-7,8 -3,16 M56,-97 q7,8 3,16',0,oscuro(s,.28),6)}
// rapado a los lados y tupe peinado hacia arriba
const PELO={cr:h=>{P('M-95,-168 C-102,-214 -98,-262 -76,-292 L76,-292 C98,-262 102,-214 95,-168 L86,-196 C86,-226 78,-246 66,-256 L-66,-256 C-78,-246 -86,-226 -86,-196Z',h+'b0');P('M-84,-240 C-104,-286 -92,-334 -46,-346 C-30,-366 2,-368 18,-356 C44,-370 78,-352 84,-328 C102,-306 98,-264 84,-238 C80,-252 70,-262 56,-266 C38,-256 20,-268 4,-262 C-14,-254 -34,-266 -50,-262 C-66,-260 -78,-252 -84,-240Z',h);P('M-62,-286 C-58,-314 -40,-328 -22,-334 M-28,-282 C-24,-312 -4,-334 14,-340 M8,-282 C12,-310 30,-330 48,-332 M42,-284 C46,-304 58,-316 68,-316',0,claro(h,.2),8)},
 corto:h=>{P('M-101,-176 C-116,-262 -92,-330 4,-332 C94,-330 116,-262 101,-176 C95,-196 92,-220 80,-240 C48,-252 -40,-256 -78,-238 C-92,-220 -95,-196 -101,-176Z',h);P('M-58,-300 Q-4,-326 56,-300',0,claro(h,.22),9)},
 punta:h=>{P('M-101,-172 C-114,-250 -104,-312 -62,-322 L-52,-344 L-28,-328 L-8,-352 L12,-330 L38,-348 L52,-324 C104,-312 114,-250 101,-172 C96,-200 92,-218 82,-236 L58,-226 L40,-246 L16,-226 L-8,-246 L-30,-226 L-54,-246 L-80,-232 C-92,-214 -96,-196 -101,-172Z',h);P('M-60,-292 L-44,-312 M-18,-298 L-4,-322 M28,-296 L42,-316',0,claro(h,.24),8)},
 rizo:h=>{P('M-101,-168 C-120,-262 -92,-322 0,-326 C92,-322 120,-262 101,-168 C96,-206 90,-226 74,-240 Q0,-262 -74,-240 C-90,-226 -96,-206 -101,-168Z',h);for(let i=0;i<11;i++){const a=PI*(1.02-.104*i+.0);oval(cos(a)*100,-236-sin(a)*84,25,23,h)}for(let i=0;i<7;i++)oval(-72+i*24,-244-12*sin(i*PI/6),19,16,h);for(let i=0;i<9;i++){const a=PI*(.93-.107*i);P(`M${cos(a)*84-10},${-238-sin(a)*70} q10,-17 21,-1`,0,claro(h,.24),6)}},
 gorra:h=>{P('M-101,-206 C-112,-300 -70,-334 0,-334 C70,-334 112,-300 101,-206 Q0,-236 -101,-206Z',h,TINTA,4.5);P('M-92,-212 Q0,-262 108,-214 Q150,-196 146,-184 Q40,-216 -92,-198Z',oscuro(h,.14),TINTA,4.5);P('M-52,-304 Q0,-318 40,-308',0,claro(h,.5),8)},
 largo:h=>{P('M-99,-120 C-128,-262 -96,-328 0,-330 C96,-328 128,-262 99,-120 C104,-190 86,-226 34,-254 C0,-232 -60,-224 -80,-206 C-94,-184 -98,-150 -99,-120Z',h);P('M-66,-290 Q-10,-322 52,-296 M-84,-246 Q-60,-262 -28,-262',0,claro(h,.22),8)}}
const cuello=o=>{const s=o.piel??PI1;P('M-47,-92 C-46,-50 -52,-30 -72,-14 Q0,62 72,-14 C52,-30 46,-50 47,-92Z',oscuro(s,.08));recorte('M-47,-92 C-46,-50 -52,-30 -72,-14 Q0,62 72,-14 C52,-30 46,-50 47,-92Z',()=>oval(0,-64,74,54,oscuro(s,.26)));P('M-70,-16 Q0,64 70,-16',0,TINTA,25);P('M-70,-16 Q0,64 70,-16',0,o.v??oscuro(o.c,.3),16)}
// origen: base del cuello; alto unos 315
export const cabeza=(o={})=>{const s=o.piel??PI1,c=o.cara??'serio',mx=(o.mx??0)*9,my=(o.my??0)*8,h=o.pc??'#2a1a14',px=mx*.7,os=oscuro(s,.2),cr=o.cr,CARA_=cr?CARACR:CARA
 ;[-1,1].forEach(k=>{oval(k*99-px*.4,-162,18,31,s,TINTA,4.5);P(`M${k*104-px*.4},-180 q${k*8},16 ${-k*2},34 M${k*98-px*.4},-168 q${k*8},6 ${k*2},16`,0,os,5)})
 P(CARA_,s,TINTA,4.5)
 recorte(CARA_,()=>{P('M60,-330 C78,-230 84,-120 30,-10 L130,-10 L130,-330Z',oscuro(s,.09));[-1,1].forEach(k=>oval(k*62+px,-112,25,16,'#e8506426'))
  if(cr){P('M-110,-128 C-84,-112 -70,-92 -52,-88 Q0,-112 52,-88 C70,-92 84,-112 110,-128 L110,0 L-110,0Z','#2b1a1424');oval(px*.6,-66,40,17,s+'88');[-1,1].forEach(k=>P(`M${k*88},-116 Q${k*66},-96 ${k*57},-66`,0,oscuro(s,.13),6))}
  if(o.barba){P('M-120,-168 C-88,-150 -78,-118 -46,-108 Q0,-120 46,-108 C78,-118 88,-150 120,-168 L120,0 L-120,0Z',o.barba);oval(px*.6,-66,38,18,s+'66')}
  if(o.pelo=='zidane'){oval(0,-318,88,62,h+'2e');[-1,1].forEach(k=>at(0,0,[k,1],()=>{P('M-110,-128 L-88,-136 C-90,-160 -80,-176 -84,-198 C-88,-226 -78,-246 -62,-262 C-74,-292 -96,-300 -120,-290Z',h);P('M-86,-150 L-84,-196',0,claro(h,.16),5)}))}
  if(o.pelo=='calvo')P('M-110,-170 L-90,-190 C-86,-236 -52,-258 0,-258 C52,-258 86,-236 90,-190 L110,-170 L110,-340 L-110,-340Z','#1a0f0c2e')
  if(o.pelo=='zidane'||o.pelo=='calvo'){P('M-40,-284 Q-6,-300 34,-288',0,'#ffffff70',11);oval(54,-277,6,5,'#ffffff70')}})
 PELO[o.pelo]?.(h);if(cr)[-1,1].forEach(k=>{oval(k*104-px*.4,-137,7,7,'#f4f8ff','#8a94b8',2.5)})
 const g=c=='grito'||c=='feliz',e=c=='oh'?1.2:c=='triste'?.92:1,par=o.cierra||((T*.31+(o.num??3)*.37)%1<.036),lid=c=='serio'?.42:c=='fuerza'?.5:c=='triste'?.34:.16
 ;[-1,1].forEach(k=>{const x=k*41+px,y=-168
  if(par||c=='fuerza'&&o.aprieta)P(`M${x-21},${y} q21,13 42,0`,0,NO,8);else{const d=`M${x-24*e},${y+2} C${x-15*e},${y-23*e} ${x+15*e},${y-23*e} ${x+24*e},${y+2} C${x+14*e},${y+18*e} ${x-14*e},${y+18*e} ${x-24*e},${y+2}Z`;P(d,'#ffffff')
   recorte(d,()=>{oval(x+mx,y+my,13,14,o.ojo??'#5d3a22');oval(x+mx,y+my,7.5,8.5,'#0d0f1c');oval(x+mx-4.5,y+my-5,4,4,'#ffffff');rect(x-30,y-30,60,12+22*lid,oscuro(s,.12))})
   P(`M${x-25*e},${y+2} C${x-15*e},${y-23*e+20*lid} ${x+15*e},${y-23*e+20*lid} ${x+25*e},${y+2}`,0,NO,6.5);P(`M${x-14},${y+21} q14,6 28,0`,0,oscuro(s,.16),4)}
  const a=c=='triste'?-12:c=='oh'?-3:c=='fuerza'?13:g?-3:9,b=c=='oh'?-15:g?-6:c=='fuerza'?5:0,w=o.ceja??1,q=o.cc??(o.pelo=='calvo'?'#1c1210':oscuro(h,.1))
  P(`M${x-k*25},${y-33+a+b+8*w} L${x-k*22},${y-33+a+b-7*w} Q${x+k*6},${y-46-a*.5+b-6*w} ${x+k*32},${y-29-a+b} Q${x+k*8},${y-34-a*.3+b} ${x-k*25},${y-33+a+b+8*w}Z`,q)})
 const n=(o.nariz??1),nx=px*1.5;P(`M${nx+9},-164 C${nx+13},-140 ${nx+20*n},-128 ${nx+17*n},-114 C${nx+12},-104 ${nx-12},-104 ${nx-17*n},-113`,0,oscuro(s,.3),6.5);P(`M${nx-4},-160 L${nx-4},-128`,0,claro(s,.28),7)
 if(c=='fuerza'||c=='serio')P(`M${px-6},-186 l-3,-13 M${px+7},-186 l3,-13`,0,os,4.5)
 if(o.bigote)P(`M${px-36},-92 Q${px},-116 ${px+36},-92 Q${px},-100 ${px-36},-92Z`,o.bigote,o.bigote,7)
 X.save();X.translate(px*.6,0);(cr&&c=='feliz'?SONRISA:BOCA[c])(s);X.restore()
 if(o.llora)[-1,1].forEach(k=>{const x=k*50+px;P(`M${x},-140 Q${x+k*12},-104 ${x+k*8},-74`,0,'#a9dcffd0',10);const u=(T*.9+(k>0?.45:0))%1;oval(x+k*10,-140+u*96,8,12,'#d8f1ff')})}

// mano: r tamano, a direccion de los dedos (0 = arriba); abre 1 = dedos abiertos, 0 = puno
export const mano=(x,y,r,o,a=0,abre=0)=>at(x,y,r/44,()=>{const s=o.guantes?'#f2f5ff':o.piel??PI1,k=o.guantes?1.28:1,d=o.guantes?o.v??ROJ:0
 ;at(0,0,k,()=>{tubo([[[-20,8],[-46,-14-10*abre],14,11]],s);if(abre)[-24,-8,9,25].forEach((q,i)=>tubo([[[q*.9,-10],[q*(1+.55*abre),-52+abs(i-1.4)*7],12,10]],s));tubo([[[-10,8],[12,8],32,32]],s);tubo([[[0,34],[0,40],24,24]],s,0)
  if(!abre){[-26,-8,10,28].forEach(q=>tubo([[[q,-20],[q,-4],11.5,10.5]],s,3.5));tubo([[[-32,12],[2,16],12,11]],s,3.5)}else P('M-16,14 Q2,2 20,12',0,oscuro(s,.22),4)
  if(d){rect(-29,38,58,20,d,7);if(abre)oval(0,8,16,14,d+'99')}})},a)
const dir=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])+PI/2
const CUE='M-72,-16 C-128,0 -214,18 -250,92 C-268,150 -262,420 -266,760 L266,760 C262,420 268,150 250,92 C214,18 128,0 72,-16 Q0,62 -72,-16Z'
const TIR='M-150,2 C-146,120 -190,196 -262,236 L-266,760 L266,760 L262,236 C190,196 146,120 150,2 L72,-16 Q0,62 -72,-16Z'
// busto; brazos: lista de [hombro,codo,mano,abre]
export const busto=(x,y,s,o,r=0)=>at(x,y,s,()=>capa(()=>{const c=o.c,som=oscuro(c,.13)
 P(CUE,o.tir?o.piel??PI1:c,TINTA,5);if(o.tir){P(TIR,c,TINTA,5);P('M-150,8 C-150,120 -186,190 -226,226 M150,8 C150,120 186,190 226,226',0,o.v,13)}recorte(o.tir?TIR:CUE,()=>{if(o.peto){[-1,1].forEach(k=>rect(k*96-20,-40,40,260,o.peto));rect(-130,190,260,700,o.peto,16);[-1,1].forEach(k=>oval(k*96,212,13,13,ORO))}if(o.r)for(let i=-2;i<=2;i++)rect(i*112-28,-60,56,900,o.r);if(!o.tir){P('M150,-20 C206,140 176,420 210,800 L330,800 L330,-20Z',som+'aa');P('M-190,128 C-168,220 -184,330 -176,470 M192,128 C168,226 186,330 176,470',0,som,9);}if(!o.r)P('M-120,120 q46,34 104,30 M126,118 q-40,36 -96,34 M-150,430 q70,34 130,20 M156,400 q-60,40 -120,34',0,som,8);if(o.v&&!o.tir)P('M-74,2 C-130,16 -196,38 -236,104 M74,2 C130,16 196,38 236,104',0,o.v,11)})
 if(o.num)txt(o.num,0,265,o.nz?o.nz*2.2:190,o.n);cuello(o);cabeza(o)
 ;(o.brazos??[]).forEach(([a,b,d,ab=0])=>{const m=mitad(a,b,.82);if(o.tir)tubo([[a,mitad(a,b,.6),58,42]],o.piel??PI1);tubo([[b,mitad(b,d,.35),35,37],[mitad(b,d,.35),mitad(b,d,.88),37,23],[mitad(a,b,.6),b,42,35]],o.piel??PI1);if(o.guantes||o.manga)tubo([[b,mitad(b,d,.8),40,30]],c)
  if(o.tir){X.fillStyle=o.piel??PI1;casco([a,[a[0]*.72,a[1]+34],54,52],0);mano(...d,44,o,dir(b,d),ab);return}
  tubo([[a,m,62,56]],c);X.fillStyle=c;casco([a,[a[0]*.72,a[1]+34],58,56],0);const u=dir(a,b);at(...m,1,()=>rect(-54,-9,108,16,o.v??som,5),u);P(`M${mitad(a,b,.3)[0]-20},${mitad(a,b,.3)[1]+8} q20,12 40,2`,0,som,7);mano(...d,44,o,dir(b,d),ab)})},{r:480,c:[0,60],g:o.g??7}),r)

const pt=(p,a,l)=>[p[0]+sin(a)*l,p[1]+cos(a)*l]
// poses: angulo 0 = hacia abajo, positivo = hacia delante (+x). t = inclinacion del tronco, f = de frente, m = manos abiertas
export const POSE={siu:{t:0,bi:[-.78,-.5],bd:[.78,.5],pi:[-.5,-.42],pd:[.5,.42],c:-.06,f:1,m:1},quieto:{t:0,bi:[-.42,-.16],bd:[.42,.16],pi:[-.14,-.1],pd:[.14,.1],c:0,f:1,m:0},mira:{t:-.1,bi:[-.8,-.6],bd:[.75,1.1],pi:[-.26,-.34],pd:[.28,.1],c:-.16,f:0,m:1},
 carga:{t:-.3,bi:[-1.7,-1.4],bd:[1.5,1.9],pi:[.08,-.02],pd:[-.75,-2.1],c:-.05,f:0,m:1},golpe:{t:-.62,bi:[-2,-2.2],bd:[1.25,2.1],pi:[.16,-.02],pd:[1.45,1.62],c:.35,f:0,m:1},sigue:{t:-.5,bi:[-1.6,-1.2],bd:[1.2,1.9],pi:[.12,0],pd:[2.05,2.35],c:.3,f:0,m:1},
 pica:{t:-.22,bi:[-1.5,-1.3],bd:[.9,1.5],pi:[.02,-.2],pd:[.7,.5],c:.12,f:0,m:1},globo:{t:-.36,bi:[-1.8,-1.6],bd:[1.2,1.8],pi:[.1,-.04],pd:[1.0,1.1],c:.18,f:0,m:1},
 corre1:{t:.2,bi:[.75,2.1],bd:[-1.05,.15],pi:[-.6,-1.6],pd:[.9,.1],c:-.08,f:0,m:0},corre2:{t:.2,bi:[-1.05,.15],bd:[.75,2.1],pi:[.9,.1],pd:[-.6,-1.6],c:-.08,f:0,m:0},
 vuela:{t:0,bi:[3.05,3.08],bd:[2.85,3],pi:[-.2,-.5],pd:[.15,.05],c:0,f:0,m:1},fiesta:{t:-.05,bi:[-2.05,-2.95],bd:[2.05,2.95],pi:[-.2,-.14],pd:[.22,.12],c:-.05,f:1,m:0},cabecea:{t:.35,bi:[-1.3,-2],bd:[1.5,2.1],pi:[-.5,-1.3],pd:[-.1,-.7],c:.1,f:0,m:1},tiro:{t:-.05,bi:[-2.5,-3],bd:[2.55,2.95],pi:[-.2,-.7],pd:[.3,-.3],c:-.12,f:0,m:1},bota:{t:.25,bi:[-.8,.2],bd:[.7,1.1],pi:[-.6,-1.3],pd:[.7,.1],c:-.1,f:0,m:1},mate:{t:.1,bi:[-1.2,-1.8],bd:[2.5,2.8],pi:[-.9,-1.9],pd:[1.1,-.3],c:-.2,f:0,m:1},hombros:{t:0,bi:[-.55,-2.1],bd:[.55,2.1],pi:[-.14,-.1],pd:[.14,.1],c:.1,f:1,m:1},cuello:{t:.05,bi:[-.6,-.2],bd:[1.3,3.6],pi:[-.2,-.14],pd:[.2,.14],c:.38,f:1,m:0},salida:{t:1.2,bi:[-.1,.1],bd:[.12,.05],pi:[.75,-1.25],pd:[1.35,-.75],c:-.75,f:0,m:1},rodilla:{t:.5,bi:[.2,.5],bd:[.9,-.5],pi:[.05,-1.5],pd:[1.35,-.1],c:.1,f:0,m:1},coja1:{t:.16,bi:[-1.1,-.5],bd:[.35,.2],pi:[.12,-.12],pd:[.5,-.75],c:.05,f:0,m:1},coja2:{t:.26,bi:[-.6,.1],bd:[.4,.15],pi:[-.28,-.5],pd:[.7,-.35],c:.1,f:0,m:1},anda1:{t:.08,bi:[-.5,-.2],bd:[.5,.8],pi:[-.32,-.55],pd:[.34,.1],c:0,f:0,m:0},anda2:{t:.08,bi:[.4,.7],bd:[-.4,-.1],pi:[.34,.1],pd:[-.32,-.55],c:0,f:0,m:0},suelo:{t:-1.35,bi:[-2.2,-1.9],bd:[1.15,1.35],pi:[1.45,1.5],pd:[2.1,.9],c:0,f:0,m:0}}
export const mez=(a,b,u)=>{u=clamp(u);u=u*u*(3-2*u);const r={};for(const k in a)r[k]=Array.isArray(a[k])?a[k].map((v,i)=>lerp(v,b[k][i],u)):lerp(a[k],b[k],u);return r}
const TRONCO='M-34,-200 C-58,-196 -76,-186 -80,-160 C-74,-110 -60,-60 -62,12 Q0,26 62,12 C60,-60 74,-110 80,-160 C76,-186 58,-196 34,-200 Q0,-176 -34,-200Z'
export const jug=(x,y,s,p,o,r=0)=>{const f=o.esp?-1:1;if(abs(r)<.06&&abs(p.t)<1)oval(x,y+280*s,135*s,20*s,'#04301c59');at(x,y,[s*f,s],()=>capa(()=>{const ct=cos(p.t),st=sin(p.t),loc=(a,b)=>[a*ct-b*st,a*st+b*ct],sh=loc(0,-186),piel=o.piel??PI1
  const pierna=(q,k)=>{const h=[k*21,2],a=pt(h,q[0],130),b=pt(a,q[1],128),m=k<0?oscuro(o.m,.1):o.brillo?ORO:o.m,sk=o.pan?k<0?oscuro(o.p,.13):o.p:k<0?oscuro(piel,.1):piel,pa=k<0?oscuro(o.p,.13):o.p,z=mitad(a,b,.2)
   ;at(...b,[p.f>.5&&k<0?-1:1,1],()=>{P('M-23,-24 L20,-26 C34,-8 72,-6 78,16 L78,22 L-25,22Z',o.bota??'#20263f',TINTA,4.5);rect(-25,17,104,9,'#e9edff',4);P('M22,-10 l12,14 M34,-5 l11,12',0,'#ffffffcc',5)},(p.f>.5&&k<0?1:-1)*q[1])
   tubo([[h,a,38,26],[a,mitad(a,b,.38),25,27]],sk);P(`M${a[0]-9},${a[1]+7} q9,7 18,0`,0,oscuro(sk,.22),4)
   if(o.tir)tubo([[mitad(a,b,.38),b,27,17]],sk),tubo([[mitad(a,b,.8),b,19,18]],m);else tubo([[z,mitad(a,b,.42),25,27],[mitad(a,b,.42),b,27,17]],m);if(!o.tir&&!o.pan)at(...z,1,()=>rect(-27,-7,54,14,o.v??oscuro(o.m,.25),5),-q[1])
   const PA='M-40,-14 C-42,30 -46,66 -49,100 Q0,110 49,100 C46,66 42,30 40,-14 Q0,-44 -40,-14Z';at(...h,1,()=>{P(PA,pa,TINTA,4.5);recorte(PA,()=>{rect(k*33-6,-60,12,190,o.pan?oscuro(o.p,.1):o.v??oscuro(o.p,.25),0);P(`M${-k*12},56 q${k*8},22 ${k*2},46`,0,oscuro(o.p,.2),5)})},-q[0]);X.fillStyle=pa;casco([[-k*8,-6],h,38,36],0)}
  const brazo=(q,k)=>{const h=loc(k*60,-164),a=pt(h,q[0],88),b=pt(a,q[1],86),sk=k<0?oscuro(piel,.08):piel,cc=k<0?oscuro(o.c,.09):o.c,m=pt(h,q[0],62)
   tubo([[h,a,22,18],[a,mitad(a,b,.3),18,19],[mitad(a,b,.3),b,19,12]],sk);if(o.guantes||o.manga)tubo([[a,mitad(a,b,.85),21,16]],cc)
   mano(...b,23,o,PI-q[1],p.m>.5?1:0);if(o.tir){X.fillStyle=sk;casco([h,loc(k*46,-150),20,20],0);return}tubo([[h,m,29,30]],cc);X.fillStyle=cc;casco([h,loc(k*34,-150),25,24],0);at(...m,1,()=>rect(-29,-5,58,10,o.v??oscuro(o.c,.25),4),-q[0])}
  const izqDetras=!(p.f>.5);if(izqDetras)brazo(p.bi,-1);pierna(p.pi,-1);pierna(p.pd,1)
  at(0,0,1,()=>{P(TRONCO,o.c,TINTA,4.5);recorte(TRONCO,()=>{if(o.r)[-48,0,48].forEach(k=>rect(k-12,-220,24,260,o.r));const q=oscuro(o.c,.13);P('M44,-210 C40,-120 26,-50 34,40 L110,40 L110,-210Z',q+'88');P('M-58,-20 q28,16 54,6 M58,-46 q-26,18 -48,14',0,q,6);if(o.peto){rect(-44,-128,88,180,o.peto,8);[-1,1].forEach(k=>rect(k*34-8,-215,16,100,o.peto))}});if(o.num)at(-2,-92,[f,1],()=>txt(o.num,0,0,o.nz??84,o.n))},p.t)
  if(!izqDetras)brazo(p.bi,-1)
  at(...loc(0,-192),.58,()=>{cuello(o);cabeza(o)},p.t+p.c);brazo(p.bd,1)},{r:330,c:[0,-80],g:o.g??6}),r*f)}

export const balon=(x,y,r,g=0)=>at(x,y,r/100,()=>{capa(()=>{oval(0,0,100,100,lg(-80,-80,80,80,'#ffffff','#f0f3ff','#b9c2e0'));X.save();X.beginPath();X.arc(0,0,100,0,TAU);X.clip();X.rotate(g);const pe=(x,y,q,a)=>{X.beginPath();for(let i=0;i<5;i++){const b=a+i*TAU/5;X[i?'lineTo':'moveTo'](x+cos(b)*q,y+sin(b)*q)}X.closePath();X.fillStyle=NO;X.fill()};pe(0,0,36,-PI/2);for(let i=0;i<5;i++){const b=-PI/2+i*TAU/5;linea([[cos(b)*36,sin(b)*36],[cos(b)*74,sin(b)*74]],7,NO);pe(cos(b)*98,sin(b)*98,34,b+PI)}X.restore()},{r:110,g:max(4,min(8,r*.09))})})
export const estela=(f,n=9,r=60,c='#fff2b0')=>{for(let i=n;i>0;i--){const [x,y]=f(i);luz(x,y,r*(1.5-i/n),c,.4*(1-i/n)+.05)}}

const grada=(k,cs)=>sprite('grada'+k,1500,640,0,()=>{X.fillStyle=lg(0,-640,0,0,'#0d1436','#1a2458');X.fillRect(-750,-640,1500,640);for(let j=0;j<9;j++)for(let i=0;i<31;i++){const id=j*37+i,x=-750+i*50+(j%2)*25+hash(id)*10,y=-590+j*70,c=cs[floor(hash(id+9)*cs.length)];rect(x-23,y+14,46,60,oscuro(c,.42-.03*j),16);oval(x,y,17,19,oscuro([PI1,PI2,PI3][id%3],.35-.02*j))}X.fillStyle=lg(0,-640,0,0,'#0d1436cc','#0d143600');X.fillRect(-750,-640,1500,640)})
export const estadio=(t,o={})=>{const y=o.y??980,b=o.salta?14*Math.abs(sin(t*9)):4*sin(t*2.4);X.fillStyle=lg(0,0,0,y,o.a??'#0a1033',o.b??'#27378c');X.fillRect(-200,-200,1480,y+260)
 for(let i=0;i<26;i++)oval(hash(i)*1240-80,hash(i+50)*(y-640)*.95-40,2.5+2*hash(i+7),2.5+2*hash(i+7),'#ffffffaa');[[165,150],[915,150]].forEach(([x,q],k)=>{linea([[x,q],[x,y-300]],18,'#101638');rect(x-92,q-52,184,96,'#1b2350',14);for(let i=0;i<8;i++){const a=x-66+(i%4)*44,d=q-26+floor(i/4)*44;oval(a,d,16,16,'#fffbe0')}luz(x,q,330,'#fff3c0',.42)})
 pega(grada(o.k??'m',o.cs??[BLA,BLA,'#c9d2ff','#8a94d8',ORO]),540,y+b,1);for(let i=0;i<7;i++){const f=(t*2.3+hash(i)*9)%1;if(f<.12)luz(hash(i+floor(t*2.3+hash(i)*9))*1080,y-560*hash(i+3+floor(t*2.3))-40,60,'#ffffff',.9)}
 rect(-200,y-34,1480,46,'#0f1738');rect(-200,y-34,1480,8,o.v??ORO);X.fillStyle=lg(0,y,0,1920,'#0e8a48','#17b45d');X.fillRect(-200,y+8,1480,1200);X.save();X.beginPath();X.rect(-200,y+8,1480,1200);X.clip();for(let i=-8;i<8;i+=2)P(`M${540+i*70},${y} L${540+(i+1)*70},${y} L${540+(i+1)*330},2200 L${540+i*330},2200Z`,'#ffffff14');X.restore()}
export const porteria=(x,y,w,h,m=0)=>{X.save();X.beginPath();X.rect(x-w/2,y-h,w,h);X.clip();X.fillStyle='#0a123855';X.fillRect(x-w/2,y-h,w,h);const n=round(w/46);for(let i=0;i<=n;i++){const q=x-w/2+i*w/n;P(`M${q},${y-h} Q${q+m*40*sin(i)},${y-h/2} ${q},${y}`,0,'#ffffff66',3)}for(let i=0;i<=round(h/46);i++){const q=y-h+i*46;P(`M${x-w/2},${q} Q${x},${q+m*70*sin(i*1.3+1)} ${x+w/2},${q}`,0,'#ffffff66',3)}X.restore();linea([[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],30,NO);linea([[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],18,'#ffffff')}
// copa de orejas grandes; base en 0, alto 430
export const copa=(x,y,s,c='#dfe6f7',r=0)=>at(x,y,s,()=>capa(()=>{const o=oscuro(c,.35);[-1,1].forEach(k=>P(`M${k*92},-372 C${k*230},-420 ${k*236},-190 ${k*62},-150`,0,lg(0,-400,0,-150,claro(c,.4),o),30));P('M-112,-430 L112,-430 C112,-250 78,-150 34,-112 L30,-60 L-30,-60 L-34,-112 C-78,-150 -112,-250 -112,-430Z',lg(-112,0,112,0,o,claro(c,.6),c,o));oval(0,-430,112,20,oscuro(c,.45));P('M-66,-390 C-62,-270 -44,-190 -24,-150',0,'#ffffffcc',14);rect(-74,-64,148,64,lg(-74,0,74,0,o,claro(c,.4),o),12)},{r:260,c:[0,-220],g:7}),r)
export const marcador=(x,y,u,a,ga,gb,b,ca,cb,o={})=>{if(u<=0)return;at(x,y,pop(u)*(o.s??1),()=>{capa(()=>{rect(-430,-150,860,300,lg(0,-150,0,150,'#222b5c','#10163a'),40);rect(-400,-20,250,140,ca,22);rect(150,-20,250,140,cb,22);rect(-130,-20,120,140,'#070a1e',18);rect(10,-20,120,140,'#070a1e',18)},{r:400,g:8});txt(o.sub??'',0,-84,58,ORO);const f=(s,q,c)=>{X.font='900 60px Inter';const w=X.measureText(s).width;txt(s,q,52,60*min(1,226/w),c)};f(a,-275,o.ta??NO);f(b,275,o.tb??'#ffffff');txt(ga,-70,54,(ga>99?62:112)*(o.g1??1),'#ffffff');txt(gb,70,54,(gb>99?62:112)*(o.g2??1),'#ffffff')})}
export const confeti=(t,s,n=60,cs=[BLA,ORO,'#8fa2ff'])=>{for(let i=0;i<n;i++){const v=260+240*hash(i),y=(hash(i+3)*2100+s*v)%2100-100;at(hash(i)*1160-40+40*sin(t*2+i),y,[1,cos(t*6+i*2)],()=>rect(-11,-17,22,34,cs[i%cs.length],4),t*2+i)}}

// fondos y objetos comunes de las historias
export const liso=(a,b,c)=>{X.fillStyle=lg(0,0,0,1920,a,b);X.fillRect(-200,-200,1480,2320);if(c)luz(540,900,900,c,.4)}
export const rayos=(t,c='#ffffff0d',x=540,y=960)=>at(x,y,1,()=>{for(let i=0;i<12;i++)at(0,0,1,()=>P('M0,0 L-190,-1700 L190,-1700Z',c),i*TAU/12+t*.18)})
export const cancha=(t,o={})=>{const y=o.y??1080,v=o.v??0;estadio(t,{y,k:'b',cs:['#5fb0ff','#dfe6ff','#2b3a8c','#8fa2ff',ROJ],a:'#0a0d22',b:'#20285c',salta:o.salta});rect(-200,y+10,1480,1300,lg(0,y,0,1920,'#c98a4a','#eab26c'))
 for(let i=0;i<9;i++)rect(-200,y+20+i*i*13,1480,3+i*.5,'#9c602b66');for(let i=0;i<14;i++){const j=i%6,x=((i*230-t*v)%2300+2300)%2300-300;rect(x,y+20+j*j*13,4,(2*j+1)*13,'#9c602b66')}rect(-200,y+70,1480,10,'#fffdf5dd')}
export const canasta=(x,y,s,m=0)=>at(x,y,s,()=>{capa(()=>{rect(-24,40,30,900,'#3a4266',8);rect(-190,-250,380,270,'#f6f8ff',16);rect(-70,-130,140,110,0,6,ROJ,12);rect(-190,-250,380,270,0,16,'#3a4266',12)},{r:260,c:[0,-110]});for(let i=0;i<7;i++){const a=-78+i*26;linea([[a,26],[a*.62+m*18*sin(i+m*3),150+m*16]],5,'#ffffffdd')}for(let j=0;j<3;j++){const w=70-j*11;linea([[-w,55+j*34],[w,55+j*34]],4,'#ffffffaa')}oval(0,22,84,15,0,'#ff6a2a',14)})
export const balonB=(x,y,r,g=0)=>at(x,y,r/100,()=>capa(()=>{oval(0,0,100,100,lg(-80,-80,80,80,'#ffa455','#ee7a28','#b84f10'));at(0,0,1,()=>{linea([[-100,0],[100,0]],8,NO);linea([[0,-100],[0,100]],8,NO);P('M-70,-72 Q-20,0 -70,72 M70,-72 Q20,0 70,72',0,NO,8)},g)},{r:110,g:max(4,min(8,r*.09))}))
export const camiseta=(x,y,s,o={},r=0)=>at(x,y,s,()=>{if(o.percha)P('M0,-250 q34,-34 0,-56 q-30,-6 -26,22 M0,-250 L-150,-190 M0,-250 L150,-190',0,'#c9d2ee',14);capa(()=>{P('M-150,-210 L-70,-230 Q0,-170 70,-230 L150,-210 Q140,-110 196,-60 L190,270 L-190,270 L-196,-60 Q-140,-110 -150,-210Z',o.c??'#d3202f',NO,5);P('M-150,-210 Q-140,-110 -196,-60 M150,-210 Q140,-110 196,-60 M-70,-230 Q0,-170 70,-230',0,'#17181f',14);if(o.nombre)txt(o.nombre,0,-82,58,BLA);txt(o.n??23,0,78,230,BLA,{b:'#17181f'})},{r:280})},r)
// vestuario: techo de placas (hueco = placa quitada), taquillas y banco
export const vestuario=(t,o={})=>{liso('#39457c','#1c2348');rect(-200,-200,1480,820,'#cfd6ea');const xs=j=>i=>540+(i-4)*(150+j*46);for(let j=0;j<5;j++){const y0=620-j*70-j*j*10,y1=620-(j+1)*70-(j+1)**2*10;for(let i=0;i<8;i++){const a=xs(j),b=xs(j+1);if(o.hueco!=null&&j==0&&i==4){P(`M${a(i)},${y0} L${a(i+1)},${y0} L${b(i+1)},${y1} L${b(i)},${y1}Z`,'#0a0d1c');continue}P(`M${a(i)},${y0} L${a(i+1)},${y0} L${b(i+1)},${y1} L${b(i)},${y1}Z`,(i+j)%2?'#dfe5f5':'#d3daee','#9aa6c8',5)}}
 rect(-200,612,1480,16,'#8a96bd');for(let i=0;i<6;i++){const x=-60+i*205;rect(x,700,190,760,lg(0,700,0,1460,'#5a74c4','#3c51a0'),12,NO,6);for(let k=0;k<3;k++)rect(x+45,750+k*26,100,9,'#2a3a7c',4);oval(x+160,1080,9,18,ORO)}rect(-200,1460,1480,700,lg(0,1460,0,1920,'#59648f','#39426e'));rect(-200,1452,1480,16,'#8a96bd')}
export const taquilla=(x,y,s,f)=>at(x,y,s,()=>{capa(()=>{rect(-300,-460,600,920,'#5a74c4',20);rect(-256,-416,512,832,'#141a3a',12)},{r:460});rect(-256,-330,512,14,'#8a96bd');f?.();P('M300,-460 L430,-400 L430,520 L300,460Z','#3c51a0',NO,7)})
export const oveja=(x,y,s,t=0,o={})=>at(x,y-8*abs(sin(t*8)),[s*(o.esp?-1:1),s],()=>capa(()=>{[[-60,-.3],[-25,.3],[30,-.3],[62,.3]].forEach(([a,k])=>linea([[a,30],[a+26*sin(t*8+k*8),104]],18,'#2b2433'));[[-70,-10,56],[-20,-40,62],[36,-34,60],[74,0,50],[0,16,74],[-46,22,54],[48,26,52]].forEach(q=>oval(q[0],q[1],q[2],q[2]*.9,'#f4f1ea'));oval(118,-34,40,48,'#2b2433');oval(84,-62,24,13,'#2b2433');oval(130,-44,9,10,'#fff');oval(132,-43,4.5,5.5,'#0d0f1c');oval(100,-76,30,20,'#f4f1ea')},{r:150,g:6}))
// carretera de lado con colinas; noche 0..1
export const carretera=(t,o={})=>{const n=o.noche??0,v=o.v??0;X.fillStyle=lg(0,0,0,1200,...(n?['#070b26','#1b2866','#3a4a94']:['#4aa8ee','#a9dcff','#ffe9b8']));X.fillRect(-200,-200,1480,1500)
 if(n){for(let i=0;i<40;i++)oval(hash(i)*1080,420+hash(i+9)*480,2+3*hash(i+4),2+3*hash(i+4),'#ffffffaa');oval(850,560,74,74,'#fff3c4');oval(818,540,62,62,'#141d52')}else{luz(840,560,260,'#fff2b0',.4);oval(840,560,76,76,'#fff0a8')}
 const col=(h,c,k,w)=>{for(let i=-1;i<5;i++){const x=((i*w-t*v*k)%(5*w)+5*w)%(5*w)-w;oval(x,1130,w*.75,h,c)}};col(270,n?'#1d2a62':'#9fc98a',.08,380);col(170,n?'#18224f':'#7bb368',.18,300);rect(-200,1100,1480,1000,n?'#1c3a3a':'#c9a35a')
 for(let i=0;i<7;i++){const x=((i*330-t*v*.7)%2310+2310)%2310-300,h=.8+.4*hash(i);at(x,1130,h,()=>{linea([[0,20],[6,-120]],16,n?'#10142e':'#8a6a4a');oval(0,-160,74,48,n?'#142a3a':'#5c9a56');oval(44,-126,48,32,n?'#142a3a':'#6aab62')})}
 rect(-200,1270,1480,470,lg(0,1270,0,1740,n?'#22263f':'#5c6078',n?'#2e3352':'#747891'));rect(-200,1270,1480,10,'#ffffffbb');rect(-200,1730,1480,10,'#ffffffbb');for(let i=0;i<8;i++){const x=((i*290-t*v)%2320+2320)%2320-300;rect(x,1420,150,14,'#ffe08a',6)}}
export const mal=(x,y,r,u,c='#ff4757')=>{if(u<=0)return;const a=clamp(u*7),b=clamp(u*7-1);linea([[x-r,y-r],[x-r+2*r*a,y-r+2*r*a]],r*.26,c);if(b>0)linea([[x+r,y-r],[x+r-2*r*b,y-r+2*r*b]],r*.26,c)}
export const medalla=(x,y,s,g=0)=>at(x,y,s,()=>capa(()=>{P('M-90,-330 L-30,-330 L24,-100 L-24,-90Z','#d8283c');P('M90,-330 L30,-330 L-24,-100 L24,-90Z','#1f3f9c');oval(0,0,120,120,lg(-90,-90,90,90,'#fff3b0','#ffc93c','#c77c08'));oval(0,0,92,92,0,'#b96c04',7);txt('1',0,8,130,'#a35c02')},{r:200}),g)
export const titulo=(q,x,y,z,c)=>at(x,y,1,()=>{txt(q,8,12,z,'#05081a',{b:'#05081a'});txt(q,0,0,z,c,{b:NO})},-.045)
