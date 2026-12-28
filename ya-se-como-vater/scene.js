import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a)),fr=x=>x-floor(x)
const pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u),hash=i=>fr(sin(i*127.1+3.7)*43758.5)
const WORDS=`Cuando 0.00 0.33|tiras 0.37 0.58|de 0.63 0.67|la 0.72 0.78|cadena, 0.81 1.25|empieza 1.36 1.86|un 1.97 2.09|viaje 2.15 2.40|de 2.44 2.50|kilómetros. 2.54 3.27|¿Adónde 3.38 3.76|va 3.81 3.88|todo? 3.92 4.35|Primero 4.49 4.85|cruza 4.89 5.13|el 5.16 5.20|sifón: 5.26 5.77|una 5.96 6.11|curva 6.15 6.38|que 6.43 6.50|siempre 6.55 6.87|guarda 6.90 7.19|agua, 7.25 7.56|para 7.63 7.79|que 7.84 7.91|no 7.96 8.03|suba 8.09 8.31|el 8.34 8.38|olor. 8.44 8.90|Luego 9.54 9.85|cae 9.89 10.07|por 10.10 10.24|la 10.30 10.36|bajante 10.40 10.76|del 10.81 10.91|edificio 10.95 11.42|y 11.59 11.69|llega 11.73 11.96|a 11.98 12.01|la 12.04 12.09|alcantarilla. 12.11 12.91|Ahí 13.16 13.36|casi 13.42 13.65|nunca 13.71 13.99|hace 14.01 14.16|falta 14.22 14.48|motor: 14.52 14.96|el 15.10 15.22|tubo 15.28 15.44|está 15.48 15.62|inclinado, 15.65 16.16|y 16.21 16.25|el 16.31 16.37|agua 16.43 16.62|baja 16.66 16.86|sola. 16.90 17.36|Al 17.52 17.64|final 17.68 17.96|está 18.03 18.24|la 18.30 18.37|depuradora. 18.41 19.14|Unas 19.33 19.55|rejas 19.61 19.86|paran 19.92 20.14|lo 20.20 20.27|que 20.32 20.39|nunca 20.45 20.69|debiste 20.72 21.04|tirar: 21.08 21.44|¡las 21.61 21.86|toallitas! 21.92 22.67|La 22.84 22.93|arena 22.95 23.18|se 23.24 23.32|va 23.37 23.43|al 23.45 23.51|fondo. 23.57 24.01|Y 24.11 24.18|la 24.27 24.32|suciedad... 24.37 25.02|¡se 25.43 25.72|la 25.77 25.83|comen 25.88 26.12|millones 26.18 26.53|de 26.56 26.61|bacterias! 26.64 27.40|El 27.81 27.95|agua 28.00 28.17|sale 28.21 28.39|limpia 28.43 28.73|y 28.78 28.80|vuelve 28.85 29.09|al 29.12 29.16|río. 29.22 29.58|Hasta 29.87 30.13|que 30.17 30.24|alguien 30.27 30.49|tira 30.55 30.73|otra 30.75 30.93|vez 30.96 31.06|de 31.10 31.15|la 31.20 31.25|cadena. 31.29 31.90`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2]]})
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
  return {g,arms,legs,hd,sad(){smile.visible=false;sad.visible=true},mood(t,hot){smile.visible=hot<.5;sad.visible=hot>=.5;headM.color.set(0xffb27d).lerp(new T.Color(0xff4a3a),hot*.75);eyes.forEach(e=>e.scale.y=fr(t/2.3+.3)<.05?.015:.1)
    drops.forEach((d,i)=>{const u=fr(t*.9+i*.37),k=i%2?1:-1;d.visible=hot>.4;d.position.set(k*(.42+.5*u),.3-1.1*u*u+.4*u,.32);d.scale.set(.05,.08,.05)})}}
}
const DUR=32.4,CY=[0x2ff5e0,0x0070d8],PK=[0xff7cc4,0xc4108c],OR=[0xffe23a,0xff7a00],VI=[0x9a5cff,0x3a0ca8]
const uR=t=>t<3.35?lerp(.6,.86,t/3.35):t<9.45?0:t<13.1?lerp(.12,.5,max(0,(t-9.5)/3.6)**1.25):t<17.5?lerp(.5,.74,(t-13.1)/4.4):t>=31.1?lerp(.52,.6,(t-31)/1.4):0
// [start, set, bg centre, bg edge, cam from, look from, cam to, look to]; pipe rides are relative to the rider
const SHOTS=[[0,'casa',...CY,[2.2,1.6,5.6],[.35,.35,0],[3.4,2.2,7.6],[.4,.5,0]],[1.36,'casa',...CY,[4,5,15],[.3,1.8,0],[1,6,19],[.3,2.4,0]],
  [3.37,'casa',...PK,[-1,5,15],[.2,3.1,0],[.2,4.2,12],[.4,2.6,0]],[4.47,'casa',...PK,[1.6,2.4,7],[1,1.3,0],[1.4,1.7,5.6],[1.1,.8,0]],[6.15,'casa',...PK,[.2,1.3,4.6],[1.1,.8,0],[1.6,1.1,4],[1.15,.75,0]],[7.6,'casa',...PK,[2.6,.4,6],[1.6,.4,0],[2.2,.6,5.2],[1.6,.5,0]],
  [9.45,'casa',...OR,[-1.4,2.4,10],[0,-.4,0],[1.2,1,9],[0,-.3,0]],[11.5,'casa',...OR,[3,3,9.5],[.3,.7,0],[2,1.6,8],[.4,.2,0]],[13.1,'casa',...CY,[-1.6,2.4,9],[.6,.4,0],[1.4,1.4,7.5],[.6,.2,0]],[15.05,'casa',...CY,[2,5.4,18],[.6,1.4,0],[.4,4.4,15.5],[.6,.9,0]],
  [17.5,'planta',...VI,[2,6.5,17],[3.6,3,0],[15,6,17],[16.5,2.7,0]],[19.3,'planta',...PK,[1.6,5,12],[3.2,3.1,0],[2.4,4.2,10],[3.5,3,0]],[21.05,'planta',...PK,[2,3.4,6.6],[3.4,2.7,0],[2.6,3,5.4],[3.6,2.6,0]],[22.82,'planta',...OR,[9,4.6,13],[10.4,2.2,0],[11.2,3.4,11],[10.5,1.9,0]],
  [24.1,'planta',...VI,[16,4.6,12.5],[17.4,2.3,0],[17,3.4,10.5],[17.5,2.3,0]],[25.4,'planta',...VI,[18.6,2.8,6.8],[17.6,2.2,0],[17.2,2.6,6],[17.5,2.2,0]],[27.75,'planta',...CY,[24,6,17],[26.2,3,0],[27.4,4.6,14.5],[26.8,2.9,0]],
  [29.8,'casa',...PK,[-2.6,5,10],[-1,3.6,0],[-1.6,4.4,8.4],[-.9,3.5,0]],[31.1,'casa',...CY,[-.6,2.6,9],[.3,.6,0],[2.2,1.6,5.6],[.35,.35,0]]]
const BIG=[[0,3.3,'¿ADÓNDE VA','LO DEL VÁTER?'],[13.2,15,0,'SIN MOTOR'],[25.5,27.6,'SE COMEN','LA SUCIEDAD']]
const LAB=[['SIFÓN',[1.1,.2,0],-190,-420,4.8,6.1],['TAPÓN DE AGUA',[.75,.12,0],0,-520,6.3,7.55],['OLOR',[2.4,-.5,0],60,-420,7.8,9.3],['BAJANTE',[2.95,-4.6,0],0,-440,10.2,11.45],['ALCANTARILLA',[5,-14.1,0],0,-520,12,13.05],['CUESTA ABAJO',[17,-15.3,0],0,-500,15.4,17.4],['REJAS',[3.9,4.2,0],-160,-330,19.7,21],['TOALLITAS',[3.4,2.6,.3],-100,-430,21.5,22.75],['ARENA',[10.5,.9,.2],0,-560,23,24.05],['AGUA LIMPIA',[26.5,3.9,0],0,-420,28,29.7]]
const build=(set,cam)=>{
  const A=set('casa'),wall=std(0xdfe9ff),pipe=gutter(A,[[0,1.6],[.02,.75],[.42,.1],[1,.12],[1.35,.72],[1.85,1.05],[2.35,.6],[2.45,-1],[2.45,-5],[2.45,-9],[2.55,-12],[3.6,-13.7],[6.4,-14.2],[14,-15.1],[24,-16.3],[37,-17.9]],std(0xb9a6ff),std(0xffffff),flat(0x18b4ff),420)
  const sew=u=>seg(u,.3,.42),rf=u=>lerp(lerp(.27,.52,seg(u,.05,.1)),1.05,sew(u))
  slab(A,std(PINK),0,3.4,-2.2,8,7.4,.2);for(let i=0;i<5;i++)slab(A,std(0xff62ad),-3.2+i*1.6,3.4,-2.08,.06,7.4,.03);for(let i=0;i<4;i++)slab(A,std(0xff62ad),0,1.2+i*1.6,-2.08,8,.06,.03)
  for(const [y,c,w] of [[-5.1,ORA,TEAL],[-9.9,YEL,LIQ]]){slab(A,std(c),0,y+2.4,-2.2,8,4.8,.2);slab(A,std(0xffffff),0,y+4.75,-1.1,8.3,.22,2.3);slab(A,std(w),-2.2,y+.75,-1.2,1.9,1.3,1);slab(A,std(PINK),-2.2,y+1.5,-1.6,1.9,1.5,.3)}slab(A,std(0xffffff),0,-9.95,-1.1,8.3,.22,2.3);for(const x of [-4.1,4.1])slab(A,std(YEL),x,-1.4,-1.1,.2,17.1,2.3)
  slab(A,std(0xff5a3c),0,7.3,-1.1,8.8,.5,2.6)
  slab(A,std(0x6b3df0),18,-19.2,-1.8,60,18,.8);slab(A,std(0x2a1470),24,-10,-1.2,39.6,.3,2.4);for(let i=0;i<14;i++)slab(A,std(YEL),6+i*2.6,-9.83,-.6,1.2,.04,.14);for(let i=0;i<60;i++)mesh(ball,std([0x8a5cff,0x5426d6][i%2]),A,-3+hash(i)*42,-11-8.5*hash(i+70),-1.4).scale.setScalar(.12+.25*hash(i+9))
  for(let i=0;i<7;i++){const x=7+i*4.6;slab(A,std([TEAL,PINK,ORA,LIQ][i%4]),x,-7.4,-4,3.4,4.8+2*hash(i),2);for(let k=0;k<4;k++)slab(A,flat(0xfff2a0),x-.8+1.6*(k%2),-8.2+1.7*floor(k/2),-2.98,.7,.8,.04)}
  const cars=[0,1,2,3].map(i=>{const g=G2(A,0,-9.4,-.6);slab(g,std([HOT,YEL,TEAL,PINK][i]),0,0,0,2,.6,.9);slab(g,std(0xffffff),-.1,.5,0,1.1,.5,.8);for(const k of [-.6,.6]){const w=mesh(cyl(.26,.95),std(INK),g,k,-.3,0);w.rotation.x=PI/2}return g})
  const pr=[[.6,-.3],[.6,-.2],[.5,.2],[.55,.9],[.95,1.6],[1.12,2.35]].map(p=>new T.Vector2(...p)),porc=std(0xffffff,{side:T.DoubleSide,roughness:.2});mesh(new T.LatheGeometry(pr,48,PI/2,PI),porc,A);slab(A,std(0xffffff),0,.6,-.75,1.05,1.7,.2);{const s=mesh(new T.TorusGeometry(1.05,.13,12,40,PI),std(YEL),A,0,2.42,0);s.rotation.x=-PI/2}
  slab(A,std(0xffffff),0,-.38,-1.1,8.3,.2,2.3);mesh(new T.SphereGeometry(.95,32,16,PI,PI,PI/2,PI/2),flat(0x18b4ff),A,0,1.75,.0).scale.set(.85,.75,.8);const bw=mesh(new T.CircleGeometry(.8,32,0,PI),flat(0x7fe6ff),A,0,1.75,0);bw.rotation.x=-PI/2
  slab(A,std(0xffffff),.7,5.7,-1.2,3.6,1.2,1.3);slab(A,std(TEAL),.7,6.35,-1.2,3.8,.16,1.5);mesh(cyl(.13,3),std(0xffffff),A,.7,3.9,-1.6);const chain=G2(A,-.95,5.1,-.5);for(let i=0;i<21;i++)mesh(new T.TorusGeometry(.07,.025,6,12),std(YEL),chain,0,-.12*i,0).rotation.y=i%2*PI/2;mesh(ball,std(HOT),chain,0,-2.6,0).scale.setScalar(.17)
  const hero=person(A,1,TEAL,LIQ),nb=[person(A,.85,PINK,INK),person(A,.85,HOT,VIO)],rider=person(A,.36,ORA,LIQ);const ring=mesh(new T.TorusGeometry(.62,.24,14,32),std(HOT),rider.g,0,1.15,0);ring.rotation.x=PI/2;for(let i=0;i<4;i++){const m=mesh(ball,std(0xffffff),rider.g,.72*cos(i*PI/2+.78),1.15,.72*sin(i*PI/2+.78));m.scale.setScalar(.22)}
  const drops=bits(A,170,std(0x9cf0ff,{emissiveIntensity:.4})),paper=bits(A,16,std(0xffffff),new T.BoxGeometry(1,.7,.1)),smell=bits(A,22,flat(0x5dff3a))
  const duck=[0,1,2].map(()=>{const g=G2(A);mesh(ball,std(YEL),g).scale.set(.26,.19,.18);mesh(ball,std(YEL),g,.17,.22,0).scale.setScalar(.14);mesh(new T.ConeGeometry(.05,.12,8),std(ORA),g,.33,.2,0).rotation.z=-PI/2;mesh(ball,flat(INK),g,.23,.27,.1).scale.setScalar(.03);return g})

  const Bq=set('planta'),con=std(0xc9b6ff);slab(Bq,con,10.5,2.4,-2.6,22,5.4,.4);slab(Bq,std(0x8f6bff),10.5,-.3,-1.2,22,.6,3);for(const x of [-.3,7,14,21])slab(Bq,std(0xffffff),x,1.7,-1.2,.35,3.6,2.8);slab(Bq,std(TEAL),30,1,-2.9,18,3.4,.4)
  const COL=[0xe39a2b,0xf5b52e,0x2fc98f,0x12c8ff];const face=COL.map((c,i)=>{const w=i<3?6.65:17,x=i<3?3.35+7*i:29.8;const a=slab(Bq,flat(c),x,2,-2.3,w,4,.1);a.castShadow=false;const f=slab(Bq,flat(c,{transparent:true,opacity:.14,depthWrite:false}),x,2,.25,w,4,.02);f.castShadow=f.receiveShadow=false;f.renderOrder=3;const s=slab(Bq,flat(new T.Color(c).lerp(new T.Color(0xffffff),.45).getHex()),x,4,-1,w,.07,2.6);return s})
  for(let i=0;i<9;i++)slab(Bq,std(YEL),4,2.5,-2+.27*i,.14,4.9,.1);slab(Bq,std(HOT),4,5,-.9,.3,.25,2.6);slab(Bq,std(0xffffff),2,4.75,-2,4.2,.14,.9)
  const wk=person(Bq,.62,LIQ,INK,1),wk2=person(Bq,.62,PINK,INK,1),rake=slab(Bq,std(HOT),3.4,4,-.2,.09,3.2,.09),wipes=[...Array(7)].map((_,i)=>slab(Bq,std(0xffffff,{side:T.DoubleSide}),0,0,0,.95,.05,.75)),sand=bits(Bq,90,std(0xff4d1f)),heap=mesh(new T.ConeGeometry(2.3,1.3,40),std(0xff4d1f),Bq,10.5,.6,-1.1);heap.scale.z=.5;const dirt=bits(Bq,60,std(0x6b3210))
  const bact=[...Array(9)].map((_,i)=>{const g=G2(Bq),c=std([0x5dff3a,PINK,YEL,0x19f0ff][i%4],{roughness:.3});const b=mesh(new T.CapsuleGeometry(.34,.45,8,20),c,g);b.rotation.z=PI/2;for(const k of [-1,1]){mesh(ball,flat(0xffffff),g,.12+k*.17,.17,.3).scale.set(.13,.15,.08);mesh(ball,flat(INK),g,.15+k*.17,.17,.38).scale.setScalar(.06)}const m=mesh(ball,flat(INK),g,.14,-.1,.33);for(let j=0;j<5;j++){const h=slab(g,c,-.35+.17*j,-.42,0,.04,.24,.04);h.rotation.z=.3}return {g,m}})
  slab(Bq,std(0x35d64a),30,4.4,-4,18,.9,3);for(let i=0;i<6;i++){const x=22.5+i*2.1;mesh(cyl(.15,1.4),std(ORA),Bq,x,5.4,-4);mesh(ball,std([0x35d64a,0x1fbf6a][i%2]),Bq,x,6.8,-4).scale.set(.85,1.1,.85)}
  const spout=mesh(new T.TorusGeometry(.55,.16,12,28),std(0xffffff),Bq,21.25,3.1,-.8);spout.rotation.y=PI/2;const clean=bits(Bq,60,std(0xc8fbff,{emissiveIntensity:.5})),fish=[...Array(6)].map((_,i)=>{const g=G2(Bq),c=std([YEL,PINK,ORA][i%3]);mesh(ball,c,g).scale.set(.38,.25,.13);const q=mesh(new T.ConeGeometry(.22,.34,4),c,g,-.46,0,0);q.rotation.z=-PI/2;q.scale.z=.35;mesh(ball,flat(INK),g,.2,.06,.12).scale.setScalar(.05);return g}),kid=person(Bq,.8,YEL,LIQ)
  return (t,s)=>{let on;
    const flush=t<3.35||t>4.5&&t<9.45||t>9.45&&t<18||t>30.4,lv=u=>u<.115?1:lerp(1,.5,sew(u))+(sew(u)>.9?.05*sin(u*160-t*9):0)
    if(s=='casa'){
      const trap=.052;pipe.upd(rf,lv,0,t>7.55&&t<9.45||t>3.35&&t<4.5||t>29.8&&t<30.5?trap:1);cars.forEach((c,i)=>{const d=i%2?1:-1;c.position.x=6+fr(hash(i+3)+d*t*.09)*32;c.scale.x=d})
      const uu=uR(t),[x,y]=pipe.at(uu),ve=1-sew(uu);rider.g.visible=uu>.01;if(uu)pose(rider,t,x,y-.42+.05*sin(t*9)*(1-ve)+(1-ve)*.1,.18,.35+(ve>.5?.4*sin(t*5):0),up(t),up(t,1));rider.g.rotation.z=(1-ve)*(-.12+.08*sin(t*6))
      duck.forEach((d,i)=>{const w=uu+[-.03,.03,.055][i]*(ve>.5?1:.6);d.visible=uu>.01&&w>.1;const p=pipe.at(w);d.position.set(p[0],p[1]+.08*sin(t*8+i)+(1-ve)*.08,.3);d.rotation.z=ve>.5?t*5+i:.15*sin(t*7+i)})
      const base=uu>.01?uu:.05,sp=uu>.01?.09:.05;for(let i=0;i<170;i++){const w=clamp(base-sp+fr(hash(i)+t*(.7+.4*hash(i+5)))*2*sp),p=pipe.at(w),r=rf(w),top=lv(w)*2-1,q=lerp(-.85,top,hash(i+11))*r;on=flush&&(t<7.55||t>9.45)&&w>.002?1:0;drops(i,p[0]+p[2]*q,p[1]+p[3]*q,.05+.2*hash(i+17),on*(.03+.06*hash(i+23))*lerp(.6,1.2,sew(w)))}
      for(let i=0;i<16;i++){const w=clamp(base-sp+fr(hash(i+50)+t*.5)*2*sp),p=pipe.at(w),r=rf(w),q=(hash(i+60)-.5)*r;paper(i,p[0]+p[2]*q,p[1]+p[3]*q,.2,flush&&(t<7.55||t>9.45)&&w>.01?.09+.09*sew(w):0,t*3+i)}
      for(let i=0;i<22;i++){const w=fr(hash(i+30)+t*.55),h=min(w*1.5,1),b=w>.66?sin((w-.66)*9)*.35:0,uw=lerp(.12,.058,h),p=pipe.at(uw);smell(i,p[0]+(hash(i+41)-.5)*.3,p[1]-b*.3+(hash(i+44)-.5)*.25,.1,t>7.55&&t<9.45?.05+.06*hash(i+46):0)}
      const pull=t>29.8&&t<31.1?seg(t,30.1,30.45)*(1-seg(t,30.75,31)):0;chain.position.y=5.1-.45*pull;const bath=t>3.35&&t<9.45||t>29.7&&t<31.1;pose(hero,t,-1.8,-.28,-.45,t>29?.25:.75,t<9?.3:.2,t>29.7?2.6-.5*pull:.9+.2*sin(t*5),t>29.7?0:-.5);hero.hd.rotation.x=t<9.45?.35:-.25;hero.g.visible=bath||t>9.4
      nb.forEach((p,i)=>pose(p,t+i,.6,-5+(-4.8*i),-.9,.5,i?.4:up(t),i?.4:up(t,2),i?-.6:0))
      return bath?[0,0,0]:[x,y,0]}
    pose(wk,t,3-.25*sin(t*5),4.82,-1.9,.5,1.1,1.3+.2*sin(t*5),-.7);pose(wk2,t,1.2,4.82,-1.9,.4,up(t),up(t,2));rake.position.set(3.35+.15*sin(t*5),4.4+.45*sin(t*5),-.3);rake.rotation.z=.25
    wipes.forEach((w,i)=>{const p=clamp((t-18.6-i*.3)/1.3),y=.9+.48*i;w.position.set(lerp(-1.5,3.72-.08*(i%2),p),lerp(3.2,y,p),-.55+.3*(i%3)-.1);w.rotation.set(.25*sin(t*3+i),0,lerp(sin(t*4+i)*.5,1.35+.12*sin(t*6+i),p))})
    for(let i=0;i<90;i++){const w=fr(hash(i)+t*.45),x=lerp(7.4,10.5+(hash(i+3)-.5)*4,min(1,w*1.3));sand(i,x,3.7-w*(2.6+.6*hash(i+8)),-1.6+1.7*hash(i+5),.05+.06*hash(i+7))}
    for(let i=0;i<60;i++){const e=clamp((t-24.6-3*hash(i+90))/.35),w=hash(i+4)*6;dirt(i,14.5+fr(w/6+t*.04)*6,.5+3.1*hash(i+12)+.12*sin(t*2+i),-1.4+1.5*hash(i+15),(.09+.1*hash(i+2))*(1-e))}
    bact.forEach(({g,m},i)=>{g.position.set(15.4+(i%3)*2+.45*sin(t*1.7+i*2),.95+floor(i/3)*1.1+.2*cos(t*2.1+i),-.3+.35*(i%2));g.rotation.z=.25*sin(t*2+i);g.scale.setScalar(1+.1*sin(t*9+i));m.scale.set(.13,.03+.1*abs(sin(t*11+i)),.05)})
    for(let i=0;i<60;i++){const w=fr(hash(i+33)+t*.8);clean(i,21.4+w*2.4,3.2+.3*(hash(i)-.5)-w*w*.2+.5*sin(PI*w)*hash(i+6),-.8+(hash(i+2)-.5)*.8,(.06+.1*hash(i+9))*sin(PI*w))}
    fish.forEach((g,i)=>{g.position.set(22+fr(hash(i)+t*.06)*10,.8+2.5*hash(i+5)+.15*sin(t*3+i),-.4);g.rotation.y=.25*sin(t*9+i)});pose(kid,t,26.8,4.85,-3,0,up(t),up(t,1));heap.scale.y=1+.15*seg(t,22.8,24)}
}
const G2=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const bits=(p,n,m,g=new T.SphereGeometry(1,14,10))=>{const o=new T.InstancedMesh(g,m,n),d=new T.Object3D();o.frustumCulled=false;o.castShadow=true;p.add(o);return (i,x,y,z,s,rz=0)=>{d.position.set(x,y,z);d.scale.setScalar(max(s,1e-4));d.rotation.z=rz;d.updateMatrix();o.setMatrixAt(i,d.matrix);o.instanceMatrix.needsUpdate=true}}
// pipe cut open along its length: back half, pale cut edges and a flat ribbon of liquid; every radius can change per frame
const gutter=(p,pts,wall,rim,liquid,n=200)=>{
  const c=new T.CatmullRomCurve3(pts.map(q=>V([q[0],q[1],0])),false,'catmullrom',.5);c.arcLengthDivisions=600;const P=[...Array(n+1)].map((_,i)=>{const a=c.getPointAt(i/n),t=c.getTangentAt(i/n);return [a.x,a.y,-t.y,t.x]}),K=12
  const strip=(k,m)=>{const g=new T.BufferGeometry(),a=new Float32Array((n+1)*k*3),ix=[];for(let i=0;i<n;i++)for(let j=0;j<k-1;j++){if(k==4&&j==1)continue;const q=i*k+j;ix.push(q,q+1,q+k,q+1,q+k+1,q+k)}g.setAttribute('position',new T.BufferAttribute(a,3));g.setIndex(ix);const o=mesh(g,m,p);o.frustumCulled=false;o.castShadow=false;return [g,a,ix.length/n]}
  m2(wall);m2(rim);m2(liquid);const w=strip(K+1,wall),e=strip(4,rim),l=strip(2,liquid),set=(a,i,k,x,y,z)=>{a[(i*k)*3]=x;a[i*k*3+1]=y;a[i*k*3+2]=z}
  return {len:c.getLength(),at:u=>{const i=clamp(u)*n,j=min(n-1,floor(i)),f=i-j;return P[j].map((v,k)=>lerp(v,P[j+1][k],f))},upd(rf,lv=()=>1,u0=0,u1=1){for(let i=0;i<=n;i++){const [x,y,a,b]=P[i],r=rf(i/n),put=(A,k,j,q,z)=>{const o=(i*k+j)*3;A[o]=x+a*q;A[o+1]=y+b*q;A[o+2]=z}
      for(let j=0;j<=K;j++)put(w[1],K+1,j,cos(PI*j/K)*r,-sin(PI*j/K)*r);put(e[1],4,0,r+.11,.02);put(e[1],4,1,r,.02);put(e[1],4,2,-r,.02);put(e[1],4,3,-r-.11,.02);put(l[1],2,0,-r,-.02);put(l[1],2,1,-r+2*r*lv(i/n),-.02)}
    for(const [g] of [w,e,l]){g.attributes.position.needsUpdate=true;g.computeVertexNormals()}l[0].setDrawRange(floor(u0*n)*l[2],max(0,floor((u1-u0)*n))*l[2])}}}
const m2=m=>{m.side=T.DoubleSide}
const pose=(p,t,x,y,z,ry=0,l=.3,r=.3,f=0,hot=0)=>{p.g.visible=true;p.g.position.set(x,y,z);p.g.rotation.set(0,ry,0);p.mood(t,hot);p.arms.forEach((a,k)=>a.rotation.set(f,0,k?r:-l))},up=(t,k=0)=>2.5+.25*sin(t*10+k)

window.initFilm=async(W,H)=>{
  await document.fonts.load('900 80px Inter')
  const R=new T.WebGLRenderer({antialias:true});R.setSize(W,H,false);document.body.append(R.domElement);R.autoClear=false;R.localClippingEnabled=true;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NeutralToneMapping
  const S=new T.Scene(),cam=new T.PerspectiveCamera(38,W/H,.05,200),u=W/1080;S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.45
  const sun=new T.DirectionalLight(0xfff3e0,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:50});S.add(sun,sun.target)
  const layer=m=>{const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);return s},ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),U={t:{value:0},a:{value:new T.Color()},b:{value:new T.Color()}}
  const bg=layer(new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform float t;uniform vec3 a,b;void main(){vec2 p=(v-vec2(.5,.52))*vec2(1.,1.78);float r=length(p);vec3 c=mix(a,b,smoothstep(.05,.95,r));c+=.06*smoothstep(-.08,.08,sin(atan(p.y,p.x)*14.+t*.5))*smoothstep(.1,.5,r);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}))
  const C=new OffscreenCanvas(W,H),X=C.getContext('2d'),ct=new T.CanvasTexture(C);ct.colorSpace=T.NoColorSpace;ct.generateMipmaps=false;ct.minFilter=T.LinearFilter;ct.premultiplyAlpha=true
  const ui=layer(new T.ShaderMaterial({uniforms:{m:{value:ct}},transparent:true,depthTest:false,premultipliedAlpha:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D m;void main(){gl_FragColor=texture2D(m,v);}'}))
  const caps=[];for(const [w,a,b] of WORDS){const l=caps.at(-1);if(!l||l.end||l.w.length>2||l.w.map(x=>x[0]).join(' ').length+w.length>15)caps.push({w:[],end:0});const c=caps.at(-1);c.w.push([w,a,b]);c.end=/[.,:!?]$/.test(w)}
  const font=s=>X.font=`900 ${s}px Inter`,stroke=(s,x,y,f,lw)=>{X.lineJoin='round';X.lineWidth=lw;X.strokeStyle='#12062e';X.strokeText(s,x,y);X.fillStyle=f;X.fillText(s,x,y)}
  const big=(s,y,fs,f,q=1)=>{X.save();X.translate(540,y);X.scale(q,q);font(fs);const m=X.measureText(s).width;if(m>920)font(fs*920/m);X.textAlign='center';stroke(s,0,0,f,30);X.restore()}
  const sets={},F=build(n=>sets[n]=G2(S),cam)
  const drawUI=t=>{
    X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);X.scale(u,u);X.textBaseline='middle'
    for(const [a,b,s,g,c] of BIG)if(t>=a&&t<b){const q=a?pop((t-a)*2.2+.05):1;if(s)big(s,250,96,'#fff',q);big(g,s?390:330,s?155:170,c||'#ffe100',q)}
    for(const [s,a,dx,dy,b,e] of LAB)if(t>=b&&t<e){const p=V(typeof a=='function'?a(t):a).project(cam),q=pop((t-b)*2.2);font(84);const w=X.measureText(s).width,x=clamp((p.x+1)*540,60,1020),y=(1-p.y)*960,lx=clamp(x+dx,w/2+50,1030-w/2),ly=clamp(y+dy,270,1250),sg=ly<y?30:-30
      X.lineCap='round';for(const [c,lw] of [['#12062e',22],['#fff',9]]){X.strokeStyle=c;X.lineWidth=lw;X.beginPath();X.moveTo(lx,ly+sg);X.lineTo(lerp(lx,x,q),lerp(ly+sg,y,q));X.stroke()}
      for(const [c,r] of [['#12062e',20],['#ffe100',12]]){X.fillStyle=c;X.beginPath();X.arc(x,y,r*q,0,TAU);X.fill()}X.save();X.translate(lx,ly);X.scale(q,q);X.textAlign='center';stroke(s,0,0,'#fff',26);X.restore()}
    const c=caps.findLast(c=>c.w[0][1]-.06<=t);if(c&&t<c.w.at(-1)[2]+.4){font(100);X.textAlign='left';const gap=27,ws=c.w.map(x=>X.measureText(x[0]).width),tw=ws.reduce((a,b)=>a+b)+gap*(ws.length-1),k=min(1,930/tw)*(c.w[0][1]?.82+.18*pop((t-c.w[0][1]+.06)*2.4):1)
      X.save();X.translate(540,1455);X.scale(k,k);let x=-tw/2;c.w.forEach((w,j)=>{const on=t>=w[1]-.04&&(j==c.w.length-1||t<c.w[j+1][1]-.04);stroke(w[0],x,0,on?'#ffe100':'#fff',28);x+=ws[j]+gap});X.restore()}
    ct.needsUpdate=true}
  const draw=t=>{
    const i=SHOTS.findLastIndex(s=>s[0]<=t),[t0,set,a,b,c0,l0,c1,l1]=SHOTS[i],t1=SHOTS[i+1]?.[0]??DUR,q=ease((t-t0)/(t1-t0)*.92+(i==SHOTS.length-1?.08:0)),mv=(a,b)=>a.map((v,k)=>lerp(v,b[k],q)),o=F(t,set,t-t0,i)||[0,0,0]
    for(const k in sets)sets[k].visible=k==set;const L=mv(l0,l1).map((v,k)=>v+o[k]);cam.position.set(...mv(c0,c1).map((v,k)=>v+o[k]));cam.lookAt(...L);cam.fov=38+(i&&i<SHOTS.length-1?6*exp(-(t-t0)*10):0);cam.setViewOffset(W,H,0,-.02*H,W,H);cam.updateMatrixWorld()
    sun.position.set(L[0]-6,L[1]+11,L[2]+13);sun.target.position.set(...L);U.t.value=t;U.a.value.set(a);U.b.value.set(b)
    drawUI(t);R.clear();R.render(bg,ortho);R.clearDepth();R.render(S,cam);R.render(ui,ortho)}
  return {draw,gl:R.getContext()}
}
