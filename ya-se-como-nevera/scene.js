import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a)),fr=x=>x-floor(x)
const pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u),hash=i=>fr(sin(i*127.1+3.7)*43758.5)
const WORDS=`Tu 0.00 0.16|nevera 0.21 0.49|no 0.55 0.63|crea 0.66 0.86|frío. 0.92 1.33|Lo 1.45 1.57|que 1.61 1.68|hace 1.71 1.92|es 1.99 2.12|sacar 2.16 2.46|el 2.52 2.58|calor. 2.63 3.13|¿Cómo? 3.24 3.87|Por 4.17 4.33|sus 4.37 4.49|tubos 4.55 4.82|viaja 4.89 5.17|un 5.21 5.26|gas 5.33 5.47|especial: 5.53 6.18|el 6.37 6.48|refrigerante. 6.55 7.41|Abajo, 7.55 8.05|el 8.15 8.27|compresor 8.34 8.78|lo 8.85 8.90|aprieta. 8.93 9.51|Y 9.67 9.74|al 9.81 9.87|apretarlo, 9.91 10.58|el 10.68 10.80|gas 10.86 11.02|se 11.04 11.12|calienta 11.17 11.54|muchísimo. 11.57 12.26|Sube 12.46 12.71|por 12.76 12.89|la 12.95 12.99|rejilla 13.06 13.41|de 13.46 13.51|atrás, 13.56 14.10|suelta 14.23 14.57|ese 14.62 14.76|calor 14.79 15.02|en 15.07 15.12|tu 15.16 15.22|cocina... 15.27 15.84|y 15.94 16.01|se 16.08 16.16|vuelve 16.20 16.44|líquido. 16.48 17.02|Ahora 17.16 17.45|viene 17.48 17.66|el 17.68 17.73|truco. 17.79 18.27|Pasa 18.58 18.82|por 18.86 18.97|un 19.03 19.07|tubo 19.13 19.32|finísimo, 19.38 19.98|y 20.12 20.19|la 20.26 20.32|presión 20.36 20.70|cae 20.76 20.91|de 20.93 21.00|golpe. 21.04 21.51|El 21.71 21.84|líquido 21.89 22.23|empieza 22.27 22.64|a 22.66 22.70|hervir. 22.84 23.25|¡Pero 23.37 23.66|a 23.70 23.72|veinte 23.75 24.00|grados 24.03 24.32|bajo 24.37 24.58|cero! 24.61 24.97|Y 25.14 25.20|para 25.27 25.45|hervir, 25.47 25.83|necesita 25.94 26.40|calor. 26.45 26.92|¿De 27.23 27.39|dónde 27.43 27.64|lo 27.69 27.76|saca? 27.81 28.27|¡De 28.43 28.69|tu 28.73 28.82|comida! 28.86 29.49|Vuelve 30.14 30.42|al 30.44 30.49|compresor, 30.55 31.11|y 31.22 31.29|otra 31.36 31.56|vez 31.59 31.72|a 31.75 31.78|empezar. 31.80 32.38|Por 32.68 32.84|eso, 32.89 33.12|si 33.17 33.29|dejas 33.33 33.56|la 33.62 33.69|nevera 33.74 33.99|abierta, 34.02 34.44|tu 34.47 34.57|cocina 34.62 34.91|no 34.97 35.05|se 35.10 35.16|enfría... 35.18 35.76|¡se 36.12 36.39|calienta! 36.43 37.24`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2]]})
const YEL=0xffd400,VIO=0x5a1fe0,HOT=0xff1f3d,ORA=0xff8a00,LIQ=0x1f6bff,ICE=0x19f0ff,PINK=0xff2f92,TEAL=0x00cdb4,INK=0x170a3a
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.45,emissive:o.map||o.vertexColors?0:color,emissiveIntensity:.06,...o}),flat=(color,o={})=>new T.MeshBasicMaterial({color,toneMapped:false,...o})
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const ball=new T.SphereGeometry(1,28,20),box=new T.BoxGeometry(1,1,1),cyl=(r,h,r2=r)=>new T.CylinderGeometry(r2,r,h,32)
const slab=(p,c,x,y,z,w,h,d)=>{const m=mesh(box,c.isMaterial?c:std(c),p,x,y,z);m.scale.set(w,h,d);return m}
const V=a=>new T.Vector3(...a)

function person(p,s,shirt,pants,helmet){
  const g=new T.Group();g.scale.setScalar(s);p.add(g);const skin=std(0xffb27d),sh=std(shirt),pt=std(pants),ink=flat(INK)
  const limb=(m,x,y,r,l,hand)=>{const a=new T.Group();a.position.set(x,y,0);g.add(a);mesh(new T.CapsuleGeometry(r,l,6,16),m,a,0,-l/2,0);if(hand)mesh(ball,hand,a,0,-l-.08,0).scale.setScalar(r*1.25);return a}
  const legs=[-1,1].map(k=>{const l=limb(pt,k*.2,.95,.16,.62);slab(l,0xffffff,0,-.86,.07,.32,.16,.5);return l})
  mesh(new T.CapsuleGeometry(.4,.55,8,24),sh,g,0,1.42,0)
  const arms=[-1,1].map(k=>limb(sh,k*.5,1.78,.125,.62,skin)),hd=new T.Group();hd.position.y=2.55;g.add(hd)
  const headM=skin.clone();mesh(ball,headM,hd).scale.set(.54,.54,.52)
  if(helmet){mesh(new T.SphereGeometry(.6,28,12,0,TAU,0,PI/2),std(YEL),hd,0,.1,0);mesh(cyl(.72,.07),std(YEL),hd,0,.12,.08)}
  else{mesh(new T.SphereGeometry(.585,28,16,0,TAU,0,PI*.44),std(0x4a1b10),hd,0,.05,-.05).rotation.x=-.28}
  const eyes=[-1,1].map(k=>{const e=mesh(ball,ink,hd,k*.19,.02,.49);e.scale.set(.07,.1,.04);return e})
  const mk=()=>mesh(new T.TorusGeometry(.13,.032,8,20,PI),ink,hd,0,-.17,.5),smile=mk(),sad=mk();smile.rotation.z=PI;sad.position.y=-.27
  const drops=[...Array(5)].map(()=>mesh(ball,flat(0x35d6ff),hd))
  return {g,arms,legs,hd,mood(t,hot){smile.visible=hot<.5;sad.visible=hot>=.5;headM.color.set(0xffb27d).lerp(new T.Color(0xff4a3a),hot*.75);eyes.forEach(e=>e.scale.y=fr(t/2.3+.3)<.05?.015:.1)
    drops.forEach((d,i)=>{const u=fr(t*.9+i*.37),k=i%2?1:-1;d.visible=hot>.4;d.position.set(k*(.42+.5*u),.3-1.1*u*u+.4*u,.32);d.scale.set(.05,.08,.05)})}}
}
const pipe=(pts,r=.22)=>{const c=new T.CurvePath(),P=pts.map(V);let a=P[0];for(let i=1;i<P.length;i++){const b=P[i];if(i==P.length-1){c.add(new T.LineCurve3(a,b));break}
  const n=P[i+1],q=min(r,a.distanceTo(b)*.49,b.distanceTo(n)*.49),e=b.clone().lerp(a,q/b.distanceTo(a)),f=b.clone().lerp(n,q/b.distanceTo(n));c.add(new T.LineCurve3(a,e));c.add(new T.QuadraticBezierCurve3(e,b,f));a=f}return c}
const zig=(x0,x1,y0,y1,n,z)=>[...Array(n)].flatMap((_,i)=>{const y=lerp(y0,y1,i/(n-1));return i%2?[[x1,y,z],[x0,y,z]]:[[x0,y,z],[x1,y,z]]})

window.initFilm=async(W,H)=>{
  await document.fonts.load('900 80px Inter')
  const R=new T.WebGLRenderer({antialias:true});R.setSize(W,H,false);document.body.append(R.domElement)
  R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NeutralToneMapping
  const S=new T.Scene(),cam=new T.PerspectiveCamera(38,W/H,.05,200),u=W/1080
  S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.42
  const sun=new T.DirectionalLight(0xfff3e0,2.3);sun.position.set(-6,11,11);sun.target.position.set(0,3,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-7,near:1,far:35});S.add(sun,sun.target)
  const heatL=new T.PointLight(0xff3a10,0,16,1.4);heatL.position.set(3.6,4,1.8);S.add(heatL);const coldL=new T.PointLight(0x40e8ff,14,5,1.5);coldL.position.set(-.3,4.7,.8);S.add(coldL)

  // kitchen
  const wallM=std(VIO,{roughness:.85}),tile=std(0xffffff,{roughness:.6});slab(S,wallM,0,8,-2.9,60,24,.4)
  {const c=new OffscreenCanvas(256,256),x=c.getContext('2d');x.fillStyle='#ff2f92';x.fillRect(0,0,256,256);x.fillStyle='#ff62ae';x.fillRect(0,0,128,128);x.fillRect(128,128,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(12,12);t.anisotropy=8;tile.map=t}
  slab(S,tile,0,-.2,6,40,.4,40);slab(S,0xffffff,0,.2,-2.6,60,.45,.2)
  for(const x of [-10.4,-8,-5.6,5.6,8,10.4]){slab(S,TEAL,x,1.35,-1.6,2.3,2.6,2);slab(S,0xffffff,x+.7,1.9,-.55,.14,.6,.12);slab(S,TEAL,x,8.2,-2,2.3,2.5,1.3);slab(S,0xffffff,x+.7,7.4,-1.3,.14,.5,.12)}
  for(const k of [-1,1])slab(S,0xfff2d0,k*8,2.8,-1.55,7.3,.28,2.3)
  const win=new T.Group();win.position.set(-6.6,5.4,-2.62);S.add(win);slab(win,0xffffff,0,0,0,3.4,3.2,.15);const sky=slab(win,flat(0x3fc4ff),0,0,.06,3,2.8,.1);slab(win,0xffffff,0,0,.14,.14,2.8,.08);mesh(ball,flat(0xffe600),win,.75,.6,.13).scale.set(.42,.42,.02)
  mesh(cyl(.5,.8,.42),std(ORA),S,6.2,3.35,-1.5);[0,1,2,3,4,5].forEach(i=>{const l=mesh(ball,std(0x23e06a),S,6.2+.45*cos(i*1.05),4.1+.2*(i%3),-1.5+.35*sin(i*1.05));l.scale.set(.2,.55,.2);l.rotation.z=-.7*cos(i*1.05)})

  // fridge in section: door side -x, back +x, near side removed
  const F=new T.Group();S.add(F);const shell=std(YEL,{roughness:.3,emissiveIntensity:.3}),inner=std(0xe9fbff,{roughness:.5}),cut=std(0xffe88a)
  slab(F,shell,0,3.55,-1.35,3.3,6.7,.12);slab(F,inner,0,4.3,-1.25,3.1,5,.1)
  slab(F,shell,0,6.82,0,3.3,.16,2.6);slab(F,inner,0,6.68,0,3,.12,2.5);slab(F,shell,1.56,4.35,0,.16,5,2.6);slab(F,inner,1.44,4.35,0,.1,4.9,2.5)
  slab(F,cut,0,1.82,0,3.2,.2,2.6);slab(F,cut,0,5.02,0,3.1,.2,2.5);slab(F,shell,-.2,.32,0,2.9,.16,2.6);slab(F,shell,-1.56,1.02,0,.16,1.5,2.6)
  slab(F,0x0a2fa8,0,5.8,-1.15,2.86,1.66,.06);slab(F,inner,0,5.13,0,2.9,.05,2.5)
  for(const x of [-1.2,1])for(const z of [-1,1])mesh(cyl(.13,.26),std(INK),F,x,.12,z)
  const glass=std(0x9ff4ff,{transparent:true,opacity:.38,roughness:.1,depthWrite:false});for(const y of [2.95,3.95])slab(F,glass,-.05,y,0,2.9,.07,2.4)
  const door=new T.Group();door.position.set(-1.62,0,-1.3);F.add(door);const dg=new T.Group();door.add(dg)
  slab(dg,shell,-.09,4.3,1.3,.16,5.1,2.62);slab(dg,inner,.02,4.3,1.3,.08,4.9,2.4);slab(dg,0xffffff,-.27,4.2,2.3,.14,1.5,.14)
  for(const y of [2.4,3.6,4.8]){slab(dg,glass,.28,y+.16,1.3,.06,.42,2.2);slab(dg,inner,.16,y-.05,1.3,.3,.06,2.2)}
  ;[[2.4,.6,PINK],[2.4,1.2,0x23e06a],[2.4,1.9,ORA],[3.6,.8,HOT],[3.6,1.6,LIQ],[4.8,1.1,0xb45cff],[4.8,1.8,TEAL]].forEach(([y,z,c])=>{mesh(cyl(.13,.62),std(c),dg,.18,y+.3,z);mesh(cyl(.07,.2),std(0xffffff),dg,.18,y+.7,z)})
  // food
  const food=new T.Group();F.add(food);const fd=(x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);food.add(g);return g}
  let g=fd(-.95,2.99,.35);slab(g,0xffffff,0,.36,0,.46,.72,.46);slab(g,LIQ,0,.3,.005,.47,.26,.47);const rf=slab(g,0xffffff,0,.78,0,.33,.33,.45);rf.rotation.z=PI/4
  g=fd(-.2,2.99,.45);for(const [x,z] of [[0,0],[.42,.1],[.2,-.38]]){mesh(ball,std(HOT,{roughness:.25}),g,x,.22,z).scale.setScalar(.23);mesh(cyl(.02,.16),std(0x5b2b10),g,x,.48,z)}
  g=fd(.85,2.99,.2);mesh(new T.CylinderGeometry(.55,.55,.34,32,1,false,0,PI*1.65),std(0xffd21f),g,0,.18,0);
  g=fd(-.75,1.95,.4);mesh(new T.SphereGeometry(.55,36,18,0,TAU,0,PI/2),std(0x12b84f),g,0,.55,0).rotation.x=-PI/2-.25;const wm=mesh(new T.CircleGeometry(.5,36),std(0xff2f4f),g,0,.56,.015);wm.rotation.x=-.25
  for(let i=0;i<8;i++){const s=mesh(ball,flat(INK),wm,.3*cos(i*.8),.3*sin(i*.8),.02);s.scale.set(.03,.05,.02)}
  g=fd(.55,1.95,.3);[[0,0],[.4,.1],[.2,-.35]].forEach(([x,z])=>mesh(ball,std(ORA),g,x,.23,z).scale.setScalar(.24));mesh(ball,std(0x23c552),g,.75,.4,-.2).scale.set(.32,.38,.32)
  g=fd(-.55,3.99,.35);mesh(cyl(.55,.08),std(0xffffff),g,0,.04,0);mesh(cyl(.45,.4),std(PINK),g,0,.28,0);mesh(cyl(.46,.09),std(0xffffff),g,0,.5,0);mesh(ball,std(HOT),g,0,.64,0).scale.setScalar(.1)
  g=fd(.65,3.99,.3);mesh(cyl(.2,.6),std(ORA),g,0,.3,0);mesh(cyl(.21,.1),std(0xffffff),g,0,.64,0);mesh(cyl(.2,.42),std(0xb45cff),g,.5,.21,.1);mesh(cyl(.21,.08),std(YEL),g,.5,.46,.1)

  // refrigerant circuit
  const ey=[6.42,5.42],D=[
    [[[.62,1.52,.3],[.95,1.66,.3],[2,1.66,.3],[2.1,1.9,.1],...zig(2.1,3.4,2.1,4.7,7,0)],.12,130,.05,HOT,ORA,.055],
    [[[3.4,4.7,0],[3.4,5.1,0],[2.1,5.1,0],[2.1,5.5,0],[3.4,5.5,0],[3.4,6.2,0]],.12,86,.092,ORA,LIQ,.014],
    [[[3.4,6.2,0],[3.4,7.35,0],[2.85,7.35,0],...[...Array(33)].map((_,i)=>[2.45+.32*cos(i*PI/4),7.35-.022*i,.32*sin(i*PI/4)]),[2.3,6.3,0],[1.1,6.42,-.75]],.04,120,.034,LIQ,LIQ,0],
    [zig(1.1,-1.15,...ey,4,-.75),.11,100,.058,ICE,ICE,.045],
    [[[1.1,5.42,-.75],[1.78,5.42,-.6],[1.78,5.1,-.45],[1.78,1.25,-.35],[.95,1.25,-.1],[.8,1.1,0]],.1,80,.042,ICE,0x7f8cff,.045]]
  const dummy=new T.Object3D(),cA=new T.Color(),cB=new T.Color(),inst=(geo,m,n)=>{const o=new T.InstancedMesh(geo,m,n);o.frustumCulled=false;o.setColorAt(0,cA);S.add(o);return o}
  const small=new T.SphereGeometry(1,12,8),put=(o,i,x,y,z,s,c)=>{dummy.position.set(x,y,z);dummy.scale.setScalar(max(s,1e-4));dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);if(c)o.setColorAt(i,c)}
  const SEC=D.map(([pts,r,n,br,a,b,j],k)=>{const c=pipe(pts,k==2?.06:.2),geo=new T.TubeGeometry(c,k==2?500:360,r,12),uv=geo.attributes.uv,col=[];for(let i=0;i<uv.count;i++){cA.set(a).lerp(cB.set(b),uv.getX(i));col.push(cA.r,cA.g,cA.b)}
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));const m=mesh(geo,std(0xffffff,{vertexColors:true,transparent:true,opacity:k==2?.45:.36,roughness:.08,depthWrite:false}),S);m.castShadow=k<4
    const LUT=c.getSpacedPoints(900),fr0=[...Array(n)].map((_,i)=>[hash(i)*2-1,hash(i+50)*2-1,hash(i+99)*2-1]);return {c,LUT,len:c.getLength(),fr0,m,o:inst(small,flat(0xffffff),n),n,br,a,b,j,k}})
  const wireM=std(0x2a1470);for(let i=0;i<12;i++)mesh(cyl(.022,3.7),wireM,S,2.2+i*.1,3.8,-.14)

  // compressor
  const K=new T.Group();K.position.set(.55,.42,0);S.add(K)
  mesh(new T.CylinderGeometry(.68,.68,1.15,40,1,true,PI/2,PI),std(LIQ,{side:T.DoubleSide,roughness:.3}),K,0,.6,0);mesh(cyl(.68,.09),std(LIQ),K,0,.03,0)
  mesh(cyl(.3,.06),std(0xffffff),K,0,1.12,0);mesh(cyl(.3,.62),std(0xffffff,{transparent:true,opacity:.28,depthWrite:false}),K,0,.8,0)
  const pist=new T.Group();K.add(pist);mesh(cyl(.27,.13),std(PINK),pist);mesh(cyl(.05,.5),std(0xffffff),pist,0,-.28,0);const wheel=mesh(cyl(.22,.12),std(YEL),K,0,.26,.1);wheel.rotation.x=PI/2;mesh(ball,std(INK),wheel,.13,.08,0).scale.setScalar(.05)
  const gas=inst(small,flat(0xffffff),36),PH=t=>.5-.5*cos(t*TAU*1.15)
  const heat=inst(small,flat(0xffffff,{transparent:true,opacity:.92}),70),halo=inst(small,flat(ORA,{transparent:true,opacity:.2,depthWrite:false}),70)
  const pull=inst(small,flat(0xffffff),44),pullH=inst(small,flat(HOT,{transparent:true,opacity:.22,depthWrite:false}),44),bub=inst(small,std(0xffffff,{roughness:.1}),60),frost=inst(new T.IcosahedronGeometry(1,0),std(0xf4ffff,{flatShading:true,emissive:0x9ff6ff,emissiveIntensity:.35}),220),mist=inst(small,flat(0xbdf8ff,{transparent:true,opacity:.16,depthWrite:false}),40)

  const me=person(S,1.62,PINK,LIQ),wk=[[.08,4.0,.75,.27],[1.15,3.0,.85,.27],[-.55,.42,.6,.33]].map(([x,y,z,s],i)=>{const q=person(S,s,[ORA,PINK,HOT][i],INK,1);q.g.position.set(x,y,z);q.g.rotation.y=[.3,-.4,.5][i];return q})

  // [start, cam from, look from, cam to, look to, flow speed]
  const HOOK=[[-6.4,5.2,17.6],[-.55,3.7,0]],SHOTS=[
    [0,...HOOK,[-5.7,4.9,16],[-.5,3.7,0]],
    [1.42,[8.2,4.2,8.2],[2,3.9,0],[7.2,4.6,7.2],[2.2,4.3,0]],
    [3.18,[1,4.4,15.5],[.9,3.9,0],[.6,4,12.4],[.9,3.8,0]],
    [4.12,[5.6,2.6,7.6],[2.2,2.6,0],[4.9,5,7],[2.3,4.3,0]],
    [6.1,[3.6,3.2,3.6],[2.8,3,0],[3.3,3.4,2.6],[2.8,3.35,0]],
    [7.5,[-1.4,2.1,6.4],[.5,1.2,0],[-.2,1.7,5],[.55,1.15,0]],
    [8.86,[.3,1.6,2.9],[.55,1.2,0],[.45,1.45,2.5],[.55,1.2,0]],
    [9.66,[1.5,2.1,5.4],[.9,1.35,0],[2.6,2.3,4.8],[1.6,1.65,0]],
    [11.1,[3.4,1.9,4.6],[2.3,1.9,0],[3.8,2.7,4.6],[2.6,2.5,0]],
    [12.4,[4.8,2.4,5.6],[2.7,2.3,0],[4.6,5.4,5.6],[2.7,4.8,0]],
    [14.16,[9.5,5,9.5],[2.9,4,0],[8.4,5.2,8.8],[3,4.3,0]],
    [15.92,[4.2,5.8,4.2],[2.8,5.1,0],[3.7,6,3.6],[2.9,5.4,0]],
    [17.12,[3.2,7.4,8.6],[2.4,6.1,0],[3,7.6,6.4],[2.5,6.7,0]],
    [18.52,[3.3,7.8,3.8],[2.6,7.05,0],[2.4,7.5,3.1],[2.45,6.95,0]],
    [20.08,[1,7.3,6],[2,6.7,0],[.3,6.8,5.2],[1.1,6.4,0]],
    [21.66,[-.6,6.3,5],[0,5.95,-.5],[-.2,6.2,4],[0,5.95,-.5]],
    [23.3,[.8,6.4,3.6],[.1,5.95,-.6],[.3,6.1,2.9],[0,5.95,-.6]],
    [25.1,[-1.7,5.6,7.6],[-.1,5.2,0],[-1.2,5.3,6.6],[-.1,5,0]],
    [27.2,[-.9,4.1,5.2],[-.1,3.6,0],[-.5,3.9,4.4],[-.1,3.5,0]],
    [28.38,[1.4,3.7,7.6],[-.1,3.7,0],[.9,4.3,7],[-.1,4.4,0]],
    [30.12,[-1,4.6,14.6],[.9,3.9,0],[2.6,4.6,14],[.9,3.9,0]],
    [32.62,[-7.4,4.6,11],[-1.2,3.7,0],[-6.6,4.6,10.4],[-1.2,3.7,0]],
    [34.45,[-3.9,4.6,9.4],[-2.2,3.9,.8],[-3.7,4.6,8.4],[-2.3,4,.8]],
    [36.02,[-5.4,4.8,14.8],[-.6,3.8,0],...HOOK]]
  // [text, 3D anchor, dx, dy (px of 1080), start, end]
  const LAB=[['CALOR',[3.4,4.6,0],-40,-300,2.2,3.15],['REFRIGERANTE',[2.75,3.4,0],0,-330,6.4,7.48],['COMPRESOR',[.55,1.6,0],0,-300,7.65,9.6],['GAS CALIENTE',[1.6,1.66,.3],0,-300,10.7,12.35],['REJILLA',[2.9,3.9,0],0,-430,12.95,14.1],['CALOR',[3.7,5,.4],0,-320,14.6,15.88],['LÍQUIDO',[2.8,5.5,0],0,-330,16.4,17.08],['TUBO FINÍSIMO',[2.45,7.3,0],0,-280,18.95,20.05],['EVAPORADOR',[-.1,6.42,-.6],0,-300,21.9,23.26],['CALOR',[.25,4.75,.4],0,-300,28.65,30.05]]
  const layer=m=>{const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);return s},ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const C=new OffscreenCanvas(W,H),X=C.getContext('2d'),ct=new T.CanvasTexture(C);ct.colorSpace=T.NoColorSpace;ct.generateMipmaps=false;ct.minFilter=T.LinearFilter;ct.premultiplyAlpha=true
  const ui=layer(new T.ShaderMaterial({uniforms:{m:{value:ct}},transparent:true,depthTest:false,premultipliedAlpha:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D m;void main(){gl_FragColor=texture2D(m,v);}'}))
  const caps=[];for(const [w,a,b] of WORDS){const l=caps.at(-1);if(!l||l.end||l.w.length>2||l.w.map(x=>x[0]).join(' ').length+w.length>15)caps.push({w:[],end:0});const c=caps.at(-1);c.w.push([w,a,b]);c.end=/[.,:!?]$/.test(w)}
  const font=s=>X.font=`900 ${s}px Inter`,stroke=(s,x,y,f,lw)=>{X.lineJoin='round';X.lineWidth=lw;X.strokeStyle='#12062e';X.strokeText(s,x,y);X.fillStyle=f;X.fillText(s,x,y)}
  const big=(s,y,fs,f,q=1)=>{X.save();X.translate(540,y);X.scale(q,q);font(fs);const m=X.measureText(s).width;if(m>920)font(fs*920/m);X.textAlign='center';stroke(s,0,0,f,30);X.restore()}
  const drawUI=(t,s,i)=>{
    X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);X.scale(u,u);X.textBaseline='middle'
    if(t<1.4){big('TU NEVERA',250,104,'#fff');big('NO CREA FRÍO',400,150,'#ffe100')}
    if(t>=23.5&&t<25.06)big('−20 °C',330,230,'#4ff4ff',pop((t-23.6)*2))
    if(t>=20.1&&t<21.6){const p=1-seg(t,20.72,21.15),q=pop((t-20.1)*2.4),a=lerp(-PI*.8,-PI*.2,p)+(p<.02?.05*sin(t*40):.02*sin(t*50));X.save();X.translate(540,440);X.scale(q,q)
      X.fillStyle='#12062e';X.beginPath();X.arc(0,0,196,0,TAU);X.fill();X.fillStyle='#fff';X.beginPath();X.arc(0,0,178,0,TAU);X.fill();X.lineWidth=34
      ;['#19d8ff','#23e06a','#ffc400','#ff1f3d'].forEach((c,k)=>{X.strokeStyle=c;X.beginPath();X.arc(0,0,142,PI+k*PI/4+.02,PI+(k+1)*PI/4-.02);X.stroke()})
      X.strokeStyle='#12062e';X.lineCap='round';X.lineWidth=18;X.beginPath();X.moveTo(0,0);X.lineTo(122*cos(a),122*sin(a));X.stroke();X.fillStyle='#ff2f92';X.beginPath();X.arc(0,0,26,0,TAU);X.fill();font(46);X.textAlign='center';X.fillStyle='#12062e';X.fillText('PRESIÓN',0,84);X.restore()}
    if(t>=36.05){const q=pop((t-36.05)*2.4),l=seg(t,36.1,37.4);X.save();X.translate(540,270);X.scale(q,q);X.rotate(PI/2);const tube=(r,c,b)=>{X.fillStyle=c;X.beginPath();X.roundRect(-r,-330+(b-r),2*r,600,r);X.fill();X.beginPath();X.arc(0,250,b,0,TAU);X.fill()}
      tube(58,'#12062e',104);tube(42,'#fff',88);X.fillStyle='#ff1f3d';X.beginPath();X.arc(0,250,70,0,TAU);X.fill();const h=lerp(160,500,l);X.beginPath();X.roundRect(-24,250-h,48,h,24);X.fill();X.restore()}
    for(const [s,a,dx,dy,b,e] of LAB)if(t>=b&&t<e){const p=V(a).project(cam),x=clamp((p.x+1)*540,120,960),y=(1-p.y)*960,q=pop((t-b)*2.2);font(84);const w=X.measureText(s).width,lx=clamp(x+dx,w/2+60,1020-w/2),ly=clamp(y+dy,300,900)
      X.lineCap='round';for(const [c,lw] of [['#12062e',22],['#fff',9]]){X.strokeStyle=c;X.lineWidth=lw;X.beginPath();X.moveTo(lx,ly+30);X.lineTo(lerp(lx,x,q),lerp(ly+30,y,q));X.stroke()}
      X.fillStyle='#12062e';X.beginPath();X.arc(x,y,20*q,0,TAU);X.fill();X.fillStyle='#ffe100';X.beginPath();X.arc(x,y,12*q,0,TAU);X.fill();X.save();X.translate(lx,ly);X.scale(q,q);X.textAlign='center';stroke(s,0,0,'#fff',26);X.restore()}
    const c=caps.findLast(c=>c.w[0][1]-.06<=t);if(c&&t<c.w.at(-1)[2]+.4){font(100);X.textAlign='left';const gap=27,ws=c.w.map(x=>X.measureText(x[0]).width),tw=ws.reduce((a,b)=>a+b)+gap*(ws.length-1),k=min(1,930/tw)*(c.w[0][1]?.82+.18*pop((t-c.w[0][1]+.06)*2.4):1)
      X.save();X.translate(540,1455);X.scale(k,k);let x=-tw/2;c.w.forEach((w,j)=>{const on=t>=w[1]-.04&&(j==c.w.length-1||t<c.w[j+1][1]-.04);stroke(w[0],x,0,on?'#ffe100':'#fff',28);x+=ws[j]+gap});X.restore()}
    ct.needsUpdate=true}

  const draw=t=>{
    const i=SHOTS.findLastIndex(s=>s[0]<=t),[t0,p0,l0,p1,l1]=SHOTS[i],t1=SHOTS[i+1]?.[0]??38,q=ease((t-t0)/(t1-t0)*.9+.05*(t>t0)),s=t-t0
    const open=t<1.42||t>=32.62?(t<1.42?1:seg(t,32.7,33.5)):0,hot=t<1.42?0:seg(t,34.6,36.4),fast=t>30.1&&t<32.6?2:1
    const mv=(a,b)=>a.map((v,k)=>lerp(v,b[k],q));cam.position.set(...mv(p0,p1));cam.lookAt(...mv(l0,l1));cam.fov=38+(i?6*exp(-s*10):0);cam.setViewOffset(W,H,0,.02*H,W,H);cam.updateMatrixWorld()
    door.rotation.y=-open*PI*.56
    // person fanning in front of the open door
    me.g.visible=t<1.42||t>=32.62;me.g.position.set(-3.1,0,1.5);me.g.rotation.y=lerp(.55,.15,hot);me.mood(t,hot);me.hd.rotation.z=.06*sin(t*3)*(1-hot)+.09*sin(t*7)*hot
    me.arms.forEach((a,k)=>{const d=k?1:-1;a.rotation.set(lerp(-1.1,-2.2,hot)*(k?1:lerp(.9,.15,hot)),0,d*lerp(.35,.45+.25*sin(t*16)*(k?1:0),hot))})
    wk.forEach((w,k)=>{w.g.visible=k<2?(t>25&&t<32.6):(t>7.4&&t<11.1)||(t>30&&t<32.6);w.mood(t,0);w.arms.forEach((a,m)=>a.rotation.x=k==2?-1.2-.5*sin(t*TAU*1.15+m*PI):-2.6+.3*sin(t*8+m));w.g.position.y+=0;w.legs.forEach((l,m)=>l.rotation.x=.25*sin(t*8+m*PI))})
    food.children.forEach((f,k)=>f.rotation.z=t>28.4&&t<30.1?.035*sin(t*38+k):0)
    // refrigerant
    for(const {LUT,len,fr0,o,n,br,a,b,j,k} of SEC){const v=(k==2?4.4:k<2?1.5:1.7)*fast;for(let m=0;m<n;m++){const w=fr(m/n+t*v/len),f=w*900,e=floor(f),A=LUT[e],B=LUT[min(900,e+1)],h=fr0[m],y=k==3?.05*sin(t*22+m*2.4):0
      put(o,m,lerp(A.x,B.x,f-e)+h[0]*j,lerp(A.y,B.y,f-e)+h[1]*j+y,lerp(A.z,B.z,f-e)+h[2]*j,br*(k==3?.7+.6*hash(m+floor(t*9)*0+7):1),cA.set(a).lerp(cB.set(b),w))}o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true}
    const ph=PH(t);pist.position.y=lerp(.56,.88,ph);wheel.rotation.y=t*TAU*1.15
    for(let m=0;m<36;m++){const y0=pist.position.y+.12,r=.2*Math.sqrt(hash(m)),an=hash(m+9)*TAU+t*2;put(gas,m,.55+r*cos(an),.42+lerp(y0,1.05,hash(m+30)),r*sin(an),.045,cA.set(ph<.5?ICE:0xffd000).lerp(cB.set(ph<.5?0xffd000:HOT),ph<.5?ph*2:ph*2-1))}gas.instanceMatrix.needsUpdate=gas.instanceColor.needsUpdate=true
    const HV=t<4.1?1:t<5.9?.5:t<12.3?0:t<15.9?1:t<17.12?.12:t>30?1:.3;for(let m=0;m<70;m++){const w=fr(hash(m)+t*(.32+.2*hash(m+5))),on=hash(m+77)<HV,x=2.1+1.4*hash(m+11)+w*(1.1+1.5*hash(m+3))+.12*sin(t*3+m),y=2.1+3.6*hash(m+21)+w*1.9,z=.15+w*(1.8*hash(m+31)-.2),r=on?.105*sin(PI*w)**.5:0
      put(heat,m,x,y,z,r,cA.set(HOT).lerp(cB.set(0xffd000),w));put(halo,m,x,y,z,r*2.1)}
    const PV=t>25&&t<32.6?1:0;for(let m=0;m<44;m++){const w=fr(hash(m+200)+t*.55),fx=-1+2.1*hash(m+210),fy=[2.4,3.35,4.3][m%3],r=PV*.075*sin(PI*w)**.5,x=lerp(fx,-.9+1.9*hash(m+240),w)+.08*sin(t*5+m),y=lerp(fy,5.75,w),z=lerp(.95,-.5,w*w);put(pull,m,x,y,z,r,cA.set(HOT).lerp(cB.set(ORA),hash(m)));put(pullH,m,x,y,z,r*2.1)}
    for(let m=0;m<60;m++){const row=m%4,y=lerp(6.42,5.42,row/3),w=fr(hash(m+300)+t*1.3);put(bub,m,lerp(1,-1.05,hash(m+310)),y+.02+w*.24,-.62+.1*w,t>21.6&&t<27.2?.055*sin(PI*w):0,cA.set(0xffffff))}
    const fv=t<21.6?.35:lerp(.35,1,seg(t,22.5,24.4));for(let m=0;m<220;m++){const e=m%4;put(frost,m,e<2?-1.4+2.8*hash(m+400):lerp(-1.2,1.1,hash(m+400)),e==0?6.6:e==1?5.16:lerp(6.42,5.42,(floor(m/4)%4)/3)+.1,e<2?-1.1+1.2*hash(m+420):-.75+.12*hash(m+3),fv*(.03+.045*hash(m+440)),cA.set(0xffffff))}
    for(let m=0;m<40;m++){const w=fr(hash(m+500)+t*.3);put(mist,m,-1.3-1.9*w,lerp(2.2+3*hash(m+510),.5+1.6*hash(m+4),w*w),-.7+1.9*hash(m+520),open*(1-hot*.7)*.42*sin(PI*w)*(.6+.6*hash(m)))}
    for(const o of [heat,halo,pull,pullH,bub,frost,mist]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
    heatL.intensity=(HV==1?26:8)+90*hot;wallM.color.set(VIO).lerp(cB.set(0xd3125c),hot*.8);sky.material.color.set(0x3fc4ff).lerp(cB.set(0xff9a1f),hot)
    drawUI(t,s,i);R.setClearColor(VIO);R.clear();R.render(S,cam);R.render(ui,ortho)}
  return {draw,gl:R.getContext()}
}
