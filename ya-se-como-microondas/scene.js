import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a)),fr=x=>x-floor(x)
const pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u),hash=i=>fr(sin(i*127.1+3.7)*43758.5)
const WORDS=`Esta 0.00 0.26|pizza 0.30 0.56|se 0.60 0.67|calienta 0.72 1.11|sin 1.16 1.29|fuego. 1.35 1.90|¿Cómo? 2.02 2.57|Casi 2.68 2.93|toda 2.97 3.15|la 3.19 3.24|comida 3.29 3.59|tiene 3.63 3.83|agua 3.88 4.05|dentro. 4.09 4.50|Y 4.64 4.71|cada 4.79 4.97|molécula 5.02 5.40|de 5.45 5.50|agua 5.54 5.74|tiene 5.78 5.96|un 6.00 6.06|lado 6.12 6.32|positivo 6.36 6.86|y 6.97 7.04|otro 7.12 7.31|negativo. 7.36 8.07|El 8.71 8.85|microondas 8.90 9.46|lanza 9.72 10.03|ondas 10.09 10.34|que 10.40 10.48|cambian 10.54 10.86|de 10.90 10.96|sentido 11.01 11.44|miles 11.69 12.02|de 12.06 12.11|millones 12.16 12.48|de 12.52 12.56|veces 12.61 12.85|por 12.91 13.04|segundo. 13.10 13.72|Las 13.88 14.03|moléculas 14.08 14.50|intentan 14.56 14.95|seguirlas: 15.01 15.62|giran, 15.78 16.22|chocan, 16.28 16.70|se 16.73 16.83|rozan... 16.90 17.43|¡y 17.45 17.62|ese 17.68 17.82|baile 17.86 18.10|es 18.15 18.22|el 18.29 18.36|calor! 18.41 18.91|Las 19.20 19.34|paredes 19.40 19.69|son 19.71 19.84|de 19.89 19.95|metal, 19.99 20.43|así 20.60 20.77|que 20.82 20.89|las 20.93 21.04|ondas 21.09 21.32|rebotan 21.48 21.90|y 21.97 22.01|no 22.08 22.16|salen. 22.22 22.71|Pero 22.93 23.10|no 23.14 23.22|llegan 23.25 23.48|igual 23.53 23.74|a 23.80 23.82|todas 23.87 24.09|partes. 24.15 24.66|Por 24.80 24.94|eso 24.98 25.12|el 25.16 25.20|plato 25.26 25.52|gira. 25.57 26.01|Si 26.11 26.23|se 26.27 26.34|para, 26.39 26.66|un 26.74 26.84|trozo 26.90 27.14|quema... 27.20 27.69|y 27.79 27.88|otro 27.96 28.16|sigue 28.22 28.45|helado. 28.48 28.91|Así 29.01 29.22|que 29.27 29.34|déjala 29.38 29.65|dar 29.70 29.80|vueltas. 29.86 30.56`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2]]})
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
const DUR=31,CY=[0x2ff5e0,0x0070d8],PK=[0xff7cc4,0xc4108c],OR=[0xffe23a,0xff7a00],VI=[0x9a5cff,0x3a0ca8],RD=[0xffb03a,0xe3122f]
const SHOTS=[[0,'horno',...CY,[-1.6,4.6,11.5],[0,1.9,-1.2],[.6,4,10],[0,1.8,-1.2]],[2,'horno',...VI,[-3,4.4,25],[-1,2.6,0],[-3.4,4.2,22],[-1.6,2.6,0]],[2.68,'gota',...OR,[1.6,3.6,10],[0,.7,0],[.4,2.2,7.6],[0,.5,0]],[4.64,'mol',...CY,[0,.6,17],[0,.1,0],[0,.4,14.5],[0,0,0]],[6.12,'mol',...CY,[-1.6,.6,14.5],[0,-.1,0],[1.4,.4,13],[0,-.2,0]],
  [8.7,'horno',...PK,[5,5,15],[1.4,2.1,0],[2,4.2,12.5],[.2,2,0]],[10.4,'mol',...VI,[1.4,.4,12],[0,.2,0],[-.6,.3,10.5],[0,.2,0]],[11.65,'mol',...VI,[-.6,.3,13],[0,.2,0],[.4,.3,11.5],[0,.2,0]],[13.88,'baile',...PK,[-2,2,17],[0,.2,0],[1,1,14.5],[0,.2,0]],[15.75,'baile',...OR,[1.6,.5,10],[.3,.2,0],[.4,.3,8.6],[.2,.2,0]],[17.45,'baile',...RD,[0,.6,12],[0,.2,0],[0,.4,16],[0,.4,0]],
  [19.2,'horno',...CY,[-4,3.4,12],[-.6,2.2,-1],[-2.4,3,11],[-.2,2.1,-1]],[20.6,'horno',...CY,[3,2.6,9],[1,2.3,-1],[1.6,2.6,8],[.6,2.3,-1]],[22.9,'horno',...VI,[0,9,7],[0,.6,-1.3],[0,8.4,5.6],[0,.6,-1.3]],[24.8,'horno',...PK,[2,4.6,9.5],[0,1.1,-1.3],[-1,4,8.6],[0,1.1,-1.3]],[26.1,'horno',...RD,[2.6,3.4,5.6],[.9,1.1,-1],[2.2,3,4.8],[.9,1.2,-1]],[27.75,'horno',...CY,[-2.6,3.4,5.6],[-.9,1.1,-1],[-2.2,3,4.8],[-.9,1.2,-1]],[29,'horno',...CY,[.8,3.2,8.5],[0,1.6,-1.2],[-1.6,4.6,11.5],[0,1.9,-1.2]]]
const BIG=[[0,2,'SE CALIENTA','SIN FUEGO'],[11.7,13.8,'MILES DE MILLONES','POR SEGUNDO'],[18.1,19.15,0,'¡CALOR!']]
const LAB=[['AGUA',[0,.75,.9],0,-520,3.4,4.6],['LADO +',[-1.35,1.35,.3],-130,-420,6.35,8.6],['LADO −',[.1,-1.0,.9],330,-40,7.1,8.6],['ONDAS',[2.2,2.6,.3],-80,-420,9.7,10.35],['METAL',[-2.95,3,-.4],120,-480,19.7,20.55],['REBOTAN',[2.9,2.5,-.3],-120,-520,21.2,22.8],['QUEMA',[1,.9,-.6],340,-640,26.7,27.7],['HELADO',[-1,.9,-.6],-340,-640,27.95,28.95]]
const build=(set,cam)=>{
  const A=set('horno'),shell=std(YEL),inn=std(0xe6f3ff,{metalness:.35,roughness:.25}),box5=(c,m,x0,x1,y0,y1,z0,z1,w)=>{const mx=(x0+x1)/2,my=(y0+y1)/2,mz=(z0+z1)/2;slab(c,m,mx,my,z0-w/2,x1-x0+2*w,y1-y0+2*w,w);slab(c,m,mx,y0-w/2,mz,x1-x0+2*w,w,z1-z0);slab(c,m,mx,y1+w/2,mz,x1-x0+2*w,w,z1-z0);slab(c,m,x0-w/2,my,mz,w,y1-y0,z1-z0);slab(c,m,x1+w/2,my,mz,w,y1-y0,z1-z0)}
  box5(A,inn,-3,3,0,4.2,-3.6,.6,.12);box5(A,shell,-3.13,5.1,-.13,4.33,-3.75,.62,.3);slab(A,std(PINK),4.12,2.1,-2.2,1.8,4.4,2.6)
  const mag=G2(A,4.1,2.8,-.5);const mc=mesh(cyl(.5,1),std(HOT),mag);for(let i=0;i<4;i++)mesh(cyl(.68,.08),std(0xffffff),mag,0,-.36+.24*i,0);const tip=mesh(cyl(.16,.8),std(ORA),mag,-.6,0,0);tip.rotation.z=PI/2;slab(A,std(INK),3.05,2.8,-.5,.3,.9,.9);for(let i=0;i<9;i++)slab(A,std([TEAL,YEL,0xffffff][i%3]),3.65+.45*(i%3),1.5-.42*floor(i/3),-.85,.3,.26,.14)
  slab(A,std(VIO),0,-.85,-1.5,40,.8,9);slab(A,std(0x7a3bff),0,-6,-1.5,40,9.5,8.6);const legsM=std(INK);for(const x of [-2.6,4.6])slab(A,legsM,x,-.44,-.2,.5,.14,.5)
  const tt=G2(A,0,.28,-1.35);mesh(cyl(1.95,.08),std(0x9ff3ff,{roughness:.1}),tt);mesh(cyl(.3,.3),std(INK),A,0,.12,-1.35)
  const sl=[...Array(8)].map((_,i)=>{const g=G2(tt,0,.08,0),m=std(0xffc52e),cr=std(0xd9772a);const c=mesh(new T.CylinderGeometry(1.55,1.55,.16,12,1,false,i*PI/4,PI/4-.03),m,g,0,.1,0);c.material.side=T.DoubleSide;const k=mesh(new T.TorusGeometry(1.6,.15,10,14,PI/4-.03),cr,g,0,.12,0);k.rotation.set(-PI/2,0,i*PI/4-PI/2+.0);for(const [r,a] of [[.72,.4],[1.15,.22],[1.18,.6]]){const w=i*PI/4+a;mesh(cyl(.17,.06),std(HOT),g,r*sin(w),.2,r*cos(w))}return m})
  const rider=person(A,.72,TEAL,LIQ),hero=person(A,1.15,PINK,LIQ),steam=bits(A,60,std(0xffffff,{emissiveIntensity:.5,transparent:true,opacity:.75})),ice=bits(A,26,std(0xc8fbff,{emissiveIntensity:.5}),new T.OctahedronGeometry(1)),wv=[0x19f0ff,PINK,YEL].map(c=>bits(A,240,flat(c)))
  const spots=bits(A,9,flat(0xff2a1f,{transparent:true,opacity:.55}))
  const D=set('gota');mesh(cyl(2.6,.7),std(0xffa24a),D,0,-.4,-.4);mesh(cyl(2.55,.25),std(0xffd23a),D,0,.05,-.4);mesh(new T.TorusGeometry(2.6,.34,14,60),std(0xd9772a),D,0,-.1,-.4).rotation.x=PI/2;for(const [x,z] of [[-1.4,.2],[1.3,-.2],[.1,-1.8],[-.6,1.4]])mesh(cyl(.5,.12),std(HOT),D,x,.2,z-.3)
  const dg=new T.SphereGeometry(1,24,18);{const p=dg.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){const k=1-.75*p.getY(i)**1.5;p.setXYZ(i,p.getX(i)*k,p.getY(i)*1.6,p.getZ(i)*k)}dg.computeVertexNormals()}
  const dp=[...Array(15)].map((_,i)=>{const g=G2(D);mesh(dg,std(0x1fb0ff,{roughness:.12,emissiveIntensity:.25}),g);for(const k of [-1,1])mesh(ball,flat(INK),g,k*.32,.15,.88).scale.set(.1,.16,.06);const m=mesh(new T.TorusGeometry(.22,.05,8,16,PI),flat(INK),g,0,-.15,.93);m.rotation.z=PI;return g})
  const mol=(par,s)=>{const g=G2(par);g.scale.setScalar(s);mesh(ball,std(HOT,{roughness:.25}),g);for(const k of [-1,1]){mesh(ball,std(0xffffff,{roughness:.25}),g,k*1.05,.95,0).scale.setScalar(.66);slab(g,flat(LIQ),k*1.05,.95,.68,.52,.15,.08);slab(g,flat(LIQ),k*1.05,.95,.68,.15,.52,.08);mesh(ball,flat(0xffffff),g,k*.33,.12,.9).scale.set(.22,.26,.12);mesh(ball,flat(INK),g,k*.33,.12,1.0).scale.set(.1,.14,.06)}const o=mesh(ball,flat(INK),g,0,-.33,.93);slab(g,flat(YEL),0,-.72,.76,.5,.14,.12);return {g,o}}
  const M=set('mol'),one=mol(M,1.45),arr=[-1,1].map(k=>{const g=G2(M,k*2.35,0,-1.5),m=std(YEL,{emissiveIntensity:.4});slab(g,m,0,-.4,0,.42,1.9,.3);const h=mesh(new T.ConeGeometry(.62,.95,4),m,g,0,.95,0);h.scale.z=.45;return g}),mw=[0,1,2,3].map(i=>bits(M,90,flat([0x19f0ff,PINK,YEL,0xffffff][i])))
  const N=set('baile'),ms=[...Array(15)].map((_,i)=>mol(N,.72)),spark=bits(N,70,flat(0xfff04a),new T.OctahedronGeometry(1))
  const tri=x=>abs(fr(x)*2-1),wave=(t,on)=>wv.forEach((b,k)=>{for(let i=0;i<240;i++){const w=i*.0055-t*.5+k*.37,x=lerp(-2.85,2.85,tri(w)),y=lerp(1.35,4.0,tri(w*1.43+.2+k*.21));b(i,x,y+.17*sin(i*.33-t*14),-3.1+k*.25,on?.062:0)}})
  return (t,set,s)=>{
    if(set=='horno'){
      const stop=t>=26.1&&t<29,uneven=t>=22.9&&t<24.8||stop,ang=stop?0:t>=29?(t-31)*2.2:t*2.2;tt.rotation.y=uneven?0:ang;wave(t,t<1.99||t>8.6&&t<22.9||t>=24.8&&t<26.1||t>=29);
      sl.forEach((m,i)=>{const x=sin(i*PI/4+PI/8);m.color.set(!uneven?0xffc52e:x>.3?0xff3a1f:x<-.3?0x7fdcff:0xffc52e);m.emissive.copy(m.color);m.emissiveIntensity=uneven?.25:.06})
      const hot=uneven?1:0;for(let i=0;i<60;i++){const w=fr(hash(i)+t*.6),x=uneven?.4+1.1*hash(i+4):(hash(i+4)-.5)*2.6;steam(i,x+.15*sin(t*4+i),.7+w*2.2,-1.35+(hash(i+8)-.5)*2,(t<2||t>23)&&!(t>27.75&&t<29)?(.05+.13*w)*(1-w)*2:0)}
      for(let i=0;i<26;i++)ice(i,-.35-1.15*hash(i+3),.55+.22*hash(i+5),-1.35+(hash(i+7)-.5)*2,uneven?.07+.1*hash(i+9):0,i)
      for(let i=0;i<9;i++){const x=(i%3-1)*1.15,z=-1.35+(floor(i/3)-1)*1.1;spots(i,x,.62,z,t>=22.9&&t<24.8&&i%2==0?.32+.1*sin(t*8+i):0)}
      const px=stop?(t<27.75?1:-1):0;pose(rider,t,px*.95,.52+(stop&&px>0?abs(sin(t*13))*.28:0),stop?-1.0:-1.35,stop?0:t<2||t>=29?.15*sin(t*2):ang,stop&&px<0?.5:up(t),stop&&px<0?.5:up(t,1),stop&&px<0?-1.3:0,stop&&px>0?1:0);if(stop&&px<0){rider.sad(1);rider.g.position.x+=.03*sin(t*60)}rider.g.visible=!(t>=22.9&&t<24.8);tt.visible=true
      pose(hero,t,-4.9,-.45,.6,.5,1.9+.1*sin(t*6),1.9);hero.g.visible=t>=2&&t<8;mc.scale.setScalar(1+.05*sin(t*40))}
    else if(set=='gota')dp.forEach((g,i)=>{const u=pop((s-.12*i+.25)*1.6),a=i*2.4,r=i?.55*Math.sqrt(i):0;g.position.set(r*cos(a)*.95,.45+.7*u+.12*sin(t*6+i),r*sin(a)*.75-.2);g.scale.setScalar((i?.33+.12*hash(i):.72)*max(u,.001));g.rotation.z=.15*sin(t*5+i)})
    else if(set=='mol'){const fast=t>11.65,w=t<8.7?.18*sin(t*3):fast?t*17:(t-10.4)*5,a=t<8.7?w:fast?1.1*sin(w):1.2*sin(w);one.g.rotation.z=a;one.o.scale.set(.2,t<8.7?.06:.17,.06);arr.forEach(g=>{g.visible=t>10.3;g.rotation.z=sin(w+.5)>0?0:PI;g.scale.setScalar(1+.12*sin(t*20))});mw.forEach((b,k)=>{for(let i=0;i<90;i++)b(i,-5+i*.115,-3.2+k*2.2+.35*sin(i*.32-t*(fast?26:12)+k),-2.6,t>10.3?.085:0)})}
    else{const h=seg(t,15.7,18.3);ms.forEach(({g,o},i)=>{const k=1+1.2*h;g.position.set((i%3-1)*2.15+.28*k*sin(t*(7+i%4)+i*2),(floor(i/3)-2)*2.25+.24*k*cos(t*(8+i%3)+i),.5*sin(i*3+t*4));g.rotation.z=1.2*sin(t*13+i*.5*h)+h*.5*sin(t*19+i);o.scale.set(.16,.1+.1*abs(sin(t*9+i)),.06)});for(let i=0;i<70;i++){const w=fr(hash(i)+t*1.7);spark(i,(hash(i+3)-.5)*6.5+(hash(i+5)-.5)*w*2,(hash(i+7)-.5)*11+w,1.2,(t>15.7?.17:0)*sin(PI*w)*(.4+h),t*6+i)}}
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
