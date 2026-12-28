import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a)),fr=x=>x-floor(x)
const pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u),hash=i=>fr(sin(i*127.1+3.7)*43758.5)
const WORDS=`Tu 0.00 0.15|barriga 0.20 0.48|ruge... 0.53 1.02|¡y 1.08 1.23|no 1.29 1.38|siempre 1.43 1.72|es 1.74 1.80|hambre! 1.86 2.26|Dentro 2.48 2.79|tienes 2.82 3.04|un 3.11 3.17|tubo 3.23 3.41|de 3.47 3.53|varios 3.56 3.83|metros, 3.89 4.25|con 4.31 4.45|músculos 4.49 4.92|en 4.98 5.03|las 5.06 5.18|paredes. 5.24 5.76|Aprietan 5.92 6.32|por 6.36 6.48|detrás 6.53 6.87|y 7.04 7.11|empujan 7.16 7.55|todo 7.62 7.83|hacia 7.86 8.03|delante: 8.07 8.57|comida, 8.79 9.30|líquido 9.48 9.95|y 10.07 10.12|aire. 10.19 10.56|Y 10.70 10.77|cuando 10.84 11.11|el 11.13 11.18|aire 11.23 11.37|se 11.41 11.49|cuela 11.53 11.78|entre 11.84 12.06|el 12.09 12.13|líquido... 12.17 12.77|¡suena! 13.12 13.69|Con 14.04 14.18|la 14.21 14.27|barriga 14.31 14.62|llena, 14.64 15.01|la 15.12 15.20|comida 15.24 15.53|tapa 15.60 15.82|el 15.85 15.89|ruido. 15.96 16.42|Pero 16.67 16.86|si 16.89 16.98|lleva 17.01 17.19|un 17.23 17.27|par 17.33 17.46|de 17.52 17.58|horas 17.60 17.77|vacía, 17.82 18.18|empieza 18.25 18.66|la 18.69 18.76|limpieza: 18.80 19.43|una 19.57 19.75|ola 19.81 19.96|barre 20.02 20.22|los 20.27 20.39|restos, 20.45 20.82|de 20.88 20.96|principio 21.00 21.45|a 21.48 21.50|fin. 21.55 21.87|Y 22.09 22.16|en 22.22 22.27|un 22.34 22.39|tubo 22.45 22.63|vacío, 22.67 23.14|todo 23.30 23.53|retumba 23.59 23.96|más. 24.01 24.47|Así 24.58 24.80|que, 24.86 25.00|a 25.04 25.09|veces, 25.14 25.50|tu 25.53 25.61|barriga 25.65 25.96|no 26.02 26.11|pide 26.16 26.33|comida... 26.38 26.98|¡Solo 27.04 27.39|está 27.41 27.57|barriendo! 27.63 28.38`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2]]})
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
const DUR=29,CY=[0x2ff5e0,0x0070d8],PK=[0xff7cc4,0xc4108c],OR=[0xffe23a,0xff7a00],VI=[0x9a5cff,0x3a0ca8]
const SHOTS=[[0,'cuerpo',...CY,[-1.2,8,24],[0,6.2,0],[.6,7.4,21],[0,6,0]],[1.06,'cuerpo',...CY,[1.6,5.6,12.5],[0,4.8,0],[.4,5,10.5],[0,4.7,0]],[2.45,'tubo',...VI,[-9,3.6,14],[-7,.4,0],[4,3,12.5],[5,.3,0]],[4.28,'tubo',...VI,[-1.6,1.6,9.5],[0,.2,0],[.8,1.3,8.5],[.6,.1,0]],[5.88,'tubo',...PK,[-2,2.6,12],[0,.2,0],[1.4,2.2,11],[1,.2,0]],[7.1,'tubo',...PK,[1,1,8.5],[0,0,0],[3,1.2,9.5],[2.2,.1,0]],[8.75,'tubo',...OR,[-1,1.8,10.5],[.4,.1,0],[1.4,1.4,9],[.8,.1,0]],
  [10.68,'tubo',...CY,[-1.4,1.4,9.5],[0,.1,0],[.2,1.2,8.8],[.1,.1,0]],[13.05,'cuerpo',...PK,[1,7,20],[0,5.8,0],[.2,6.4,17],[0,5.6,0]],[14,'cuerpo',...OR,[-2.4,6,14],[0,4.9,0],[-.6,5.4,12],[0,4.8,0]],[15.55,'tubo',...OR,[2,1.8,10.5],[0,.2,0],[0,1.4,9.5],[0,.1,0]],[16.65,'cuerpo',...VI,[2.4,6.4,17],[0,5.4,0],[.6,5.8,14],[0,5.2,0]],[18.22,'tubo',...CY,[-2.4,1.8,11],[-.6,.2,0],[0,1.4,9.5],[0,.1,0]],[19.55,'tubo',...CY,[-1,2,13],[0,.2,0],[1.4,1.6,11.5],[.6,.1,0]],[22.05,'tubo',...VI,[-1,1,12],[0,.2,0],[.6,.8,9],[0,.1,0]],
  [24.55,'cuerpo',...PK,[-2.4,8,19],[0,6.9,0],[-.6,7.6,16.5],[0,6.8,0]],[27,'cuerpo',...CY,[.8,5,10.5],[0,4.7,0],[-1.2,8,24],[0,6.2,0]]]
const BIG=[[0,2.4,'HAY OBREROS','EN TU BARRIGA'],[13.08,14,0,'¡GRRRR!','#ff5aa8'],[17,18.15,'VACÍA','2 HORAS'],[22.2,24.5,0,'¡GRRRR!','#5cff97']]
const LAB=[['VARIOS METROS',t=>[lerp(-6,5,seg(t,2.45,4.2)),1.2,0],0,-420,2.9,4.25],['MÚSCULOS',[.6,1.35,0],0,-430,4.5,5.85],['COMIDA',t=>FOOD(t),-120,-430,8.8,9.4],['LÍQUIDO',[.4,-.65,0],0,-560,9.45,10.05],['AIRE',t=>AIR(t),60,-440,10.1,10.65],['NO SE OYE',[0,4.7,2.6],0,-420,14.9,15.5],['LIMPIEZA',t=>[lerp(-6,8,(t-18.2)/3.85)+.9,-.5,.4],0,-560,18.7,19.5]]
let FOOD=()=>[0,0,0],AIR=()=>[0,0,0]
const build=(set,cam)=>{
  const PKW=0xff6f9f,wall=()=>std(0xff5c93,{roughness:.35}),rim=()=>std(0xffd0df)
  const worker=(p,s,i)=>{const w=person(p,s,[ORA,TEAL,LIQ,VIO][i%4],INK,1),b=G2(w.g,0,1.35,.75);const st=mesh(cyl(.06,2.2),std(YEL),b);slab(b,std(HOT),0,-1.15,0,.75,.32,.3);for(let j=0;j<5;j++)slab(b,std(0xffe9a0),-.28+.14*j,-1.42,0,.09,.3,.22);w.broom=b;return w}
  const sweep=(w,t,x,y,z,i)=>{pose(w,t+i,x,y,z,.35,.5,.5,-1.15+.15*sin(t*9+i));w.broom.rotation.z=.35+.3*sin(t*9+i);w.broom.position.x=.35+.25*sin(t*9+i)}
  const A=set('cuerpo'),big=person(A,3.6,TEAL,LIQ);const cx=0,cy=4.75,cz=1.55;const bellyM=std(TEAL);mesh(ball,bellyM,A,cx,cy,0).scale.set(2.75,2.95,1.75);const disc=mesh(new T.CircleGeometry(2.3,64),std(0xffb3cc),A,cx,cy,cz+.32);const rm=mesh(new T.TorusGeometry(2.35,.22,16,72),std(YEL),A,cx,cy,cz+.32),W0=G2(A,cx,cy,cz+.95);slab(A,std(VIO),0,-.25,0,30,.5,14)
  const rows=[[-1.2,1.75],[.1,1.65],[1.25,1.5],[1.6,.95],[1.1,.55],[0,.6],[-1.15,.55],[-1.6,.0],[-1.1,-.5],[0,-.45],[1.15,-.5],[1.55,-1.05],[1.0,-1.5],[0,-1.55],[-.9,-1.6]],gA=gutter(W0,rows,wall(),rim(),flat(0x19c8ff),260),fA=bits(W0,26,std(ORA)),bA=bits(W0,30,std(0xffffff)),wA=[0,1,2,3].map(i=>worker(W0,.29,i)),grr=[...Array(6)].map(()=>[1,-1].map(k=>{const m=mesh(new T.RingGeometry(.94,1,40,1,k>0?-.45:PI-.45,.9),flat(YEL,{transparent:true,side:T.DoubleSide}),A);m.castShadow=m.receiveShadow=false;return m}))
  const B=set('tubo'),pts=[...Array(17)].map((_,i)=>[-16+i*2,.35*sin(i*1.1)]),gB=gutter(B,pts,wall(),rim(),flat(0x19c8ff),320),food=[...Array(14)].map((_,i)=>{const g=G2(B),k=i%4;if(k==0){mesh(ball,std(0x35d64a),g,0,.12,0).scale.set(.42,.3,.4);for(let j=0;j<4;j++)mesh(ball,std(0x1fbf55),g,-.24+.16*j,.3,.05).scale.setScalar(.17);slab(g,std(0xb6f27a),0,-.2,0,.2,.4,.2)}else if(k==1){mesh(ball,std(HOT),g).scale.setScalar(.4);slab(g,std(0x35d64a),0,.42,0,.08,.18,.08)}else if(k==2){slab(g,std(YEL),0,0,0,.75,.5,.4);for(const [x,y] of [[-.2,.08],[.15,-.1],[.2,.13]])mesh(ball,std(ORA),g,x,y,.17).scale.setScalar(.09)}else{const m=mesh(new T.TorusGeometry(.3,.15,12,28),std(PINK),g);mesh(new T.TorusGeometry(.3,.11,12,28),std(0xd9772a),g,0,0,-.08)}return g}),air=[...Array(7)].map((_,i)=>{const m=mesh(ball,std(0xffffff,{roughness:.08,transparent:true,opacity:.88,emissiveIntensity:.35}),B);return m}),foam=bits(B,120,std(0xd8fbff,{emissiveIntensity:.4})),crumb=bits(B,90,std(ORA),box),wB=[0,1,2,3].map(i=>worker(B,.62,i)),push=[0,1,2,3].map(i=>person(B,.62,[HOT,LIQ,TEAL,ORA][i],INK,1)),mus=[...Array(44)].map((_,i)=>[1,-1].map(k=>mesh(new T.CapsuleGeometry(.13,.34,6,12),std(i%2?HOT:0xff7a9f),B))),son=[...Array(7)].map(()=>{const m=mesh(new T.TorusGeometry(1,.035,8,60),flat(YEL,{transparent:true}),B);m.castShadow=false;return m})
  const uX=x=>clamp((x+16)/32),gs=(d,w)=>exp(-d*d/w)
  return (t,name,s)=>{
    if(name=='cuerpo'){const loud=t<2.45||t>13&&t<14||t>27.9,full=t>=14&&t<16.6,emp=!full&&!(t>13&&t<14),k=loud?1:0,sh=.05*k*sin(t*55);A.position.x=sh
      big.g.position.set(0,-.02,-.6);big.mood(t,0);const sadF=t<1.06||loud||t>16.6&&t<18.3;if(sadF)big.sad(1);big.arms.forEach((a,j)=>a.rotation.set(t>24.5&&t<27?0:-.15,0,(j?1:-1)*(t>24.5&&t<27?1.35+.12*sin(t*6):loud?1.05+.1*sin(t*20):.75)));big.hd.rotation.set(t>24.5&&t<27?0:.22,0,.07*sin(t*4))
      const w0=fr(t*.35);gA.upd(u=>.41*(1-.32*gs(fr(u-w0+.5)-.5,.0016))*(1+k*.07*sin(u*70+t*40)),()=>full?.62:.12,.0,1)
      for(let i=0;i<26;i++){const u=fr(i/26+t*.02),p=gA.at(u);fA(i,p[0]+p[2]*-.08,p[1]+p[3]*-.08,.05,full?.2+.07*hash(i):emp&&i%3==0?.07:0)}for(let i=0;i<30;i++){const u=fr(hash(i)+t*.09),p=gA.at(u);bA(i,p[0]+p[2]*.2,p[1]+p[3]*.2,.1,loud?.07+.08*hash(i+4):0)}
      wA.forEach((w,i)=>{const p=[[-.35,1.28],[-.75,.16],[.55,-.9],[-.25,-1.98]][i];sweep(w,t,p[0]+.55*sin(t*.9+i*2),p[1]+(loud?.04*abs(sin(t*16+i)):0),.22,i);w.g.visible=!full})
      grr.forEach((pr,i)=>pr.forEach((m,j)=>{const w=fr(i/6+t*1.6);m.position.set(0,cy,cz+.6);m.scale.setScalar(2.7+w*2.6);m.material.opacity=k*(1-w)}));return [sh,0,0]}
    const clean=t>=18.2,sound=t>=22.05,sq=t>=10.68&&t<13.05,full=t>=15.5&&t<16.7,v=1.15,adv=t*v,wx=clean?lerp(-6,8,fr((t-18.2)/3.85)):sq?0:t>=5.88&&t<8.75?lerp(-3,3.4,(t-5.88)/2.87):-9+fr((t-2.4)/3.2)*18
    const rad=x=>{const g=gs(x-wx,1.1),b=.95;let r=b*(1-(clean?.0:.5)*g)*(clean?1:1+.14*gs(x-wx-2,1.6));if(sq)r=b*(1-.55*gs(x-.2,.5)*(.8+.2*sin(t*9)));if(sound)r=b*(1.12+.07*sin(x*3-t*30)+.05*sin(t*47));if(clean&&!sound)r=1.12+.06*sin(x*1.3-t*3);return r}
    gB.upd(u=>rad(-16+32*u),u=>clean?.03:.5+.04*sin(u*90-t*7));const Y=x=>gB.at(uX(x))
    mus.forEach((pr,i)=>{const x=-10.75+i*.5,p=Y(x),r=rad(x)+.3;pr.forEach((m,j)=>{const q=(j?-1:1)*r;m.position.set(p[0]+p[2]*q,p[1]+p[3]*q,-.1);m.rotation.z=Math.atan2(p[3],p[2])-PI/2+PI/2;const h=clean?0:gs(x-wx,1.4);m.scale.set(1+.5*h,1+.25*h,1);m.visible=t<10.7||full})})
    food.forEach((g,i)=>{const x=full?-5.6+i*.82+.05*sin(t*3+i):-11+fr(i/14+adv/22)*22,p=Y(x);g.visible=!clean&&!sq;g.position.set(p[0],p[1]-.12+(full?.28*((i%2)-.5)*2:.06*sin(t*5+i)),.15);g.rotation.z=.25*sin(t*3+i);g.scale.setScalar((full?1.05:.95)*(1-.25*gs(x-wx,.6)))});FOOD=()=>{const g=food.filter(g=>g.visible).sort((a,b)=>abs(a.position.x)-abs(b.position.x))[0]?.position??{x:0,y:0};return [g.x,g.y+.2,.2]}
    air.forEach((m,i)=>{const w=sq?fr(i/7+t*.55):0,x=sq?lerp(-3.6,3.8,w):-10+fr(i/7+.07+adv/20)*20,p=Y(x),q=sq?gs(x-.2,.7):0;m.visible=!clean&&!full;m.position.set(p[0],p[1]+lerp(.42,.0,q)+.04*sin(t*8+i),.25);m.scale.set(.3+.28*q,.3-.13*q,.26);if(sq)m.scale.multiplyScalar(1.15)});AIR=()=>{const g=[...air].sort((a,b)=>abs(a.position.x-.5)-abs(b.position.x-.5))[0].position;return [g.x,g.y,.4]}
    for(let i=0;i<120;i++){const x=sq?-3.5+8*fr(hash(i)+t*(.5+hash(i+3))):-11+22*fr(hash(i)+adv/22),p=Y(x),q=lerp(-.8,0,hash(i+5))*rad(x);foam(i,p[0],p[1]+q,.06+.2*hash(i+8),clean?0:.03+.05*hash(i+9)*(sq?1.7:1))}
    for(let i=0;i<90;i++){const x0=-7+15*hash(i),x=clean&&!sound?max(x0,wx+.5+1.6*hash(i+2)*(x0<wx+1.6?1:0)):x0,p=Y(clamp(x,-15,15)),mv=x>x0;crumb(i,p[0],p[1]-rad(x)*.86+(mv?.35*abs(sin(t*11+i))*hash(i+4):0),-.1+.5*hash(i+6),clean&&!sound?.07+.08*hash(i+7):0,t*(mv?5:0)+i)}
    wB.forEach((w,i)=>{const x=sound?(i-1.5)*1.45:wx-.35-i*1.15,p=Y(clamp(x,-15,15));sweep(w,t,p[0],p[1]-rad(x)*.93,.1-.25*(i%2),i);w.g.visible=clean&&abs(x)<15;if(sound){w.arms.forEach((a,k)=>a.rotation.set(-.3,0,(k?1:-1)*2.55));w.broom.visible=false;w.sad(1)}else w.broom.visible=true})
    push.forEach((p,i)=>{const x=wx-.55+1.1*(i%2),dn=i>1,q=Y(clamp(x,-15,15)),r=rad(x)+(sq?.2:.62),h=.06*sin(t*14);pose(p,t+i,q[0],q[1]+(dn?-r-1.95+h:r-.02+h),.1,0,dn?2.75:.35,dn?2.75:.35,dn?0:-.5);p.g.visible=!clean&&!full&&t>4.2;if(!dn)p.g.scale.y=.62*(1-.08*sin(t*14))})
    son.forEach((m,i)=>{const w=fr(i/7+t*.9);m.position.set(0,0,-.2);m.scale.set(1.2+w*4.5,1.2+w*4.5,1);m.material.opacity=sound?(1-w):0;m.visible=sound||sq&&t>12.9});return clean&&!sound?[wx+.5,0,0]:t>=5.88&&t<8.75?[wx-.7,0,0]:[0,0,0]
  }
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
