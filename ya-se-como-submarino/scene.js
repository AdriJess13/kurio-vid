import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a)),fr=x=>x-floor(x)
const pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u),hash=i=>fr(sin(i*127.1+3.7)*43758.5)
const WORDS=`Este 0.00 0.23|submarino 0.28 0.73|pesa 0.81 1.09|miles 1.20 1.51|de 1.56 1.61|toneladas... 1.66 2.40|¡y 2.62 2.79|sube 2.86 3.09|con 3.12 3.24|un 3.30 3.34|soplo 3.40 3.66|de 3.70 3.77|aire! 3.81 4.20|¿Cómo? 4.34 4.97|El 5.13 5.27|truco 5.33 5.57|está 5.60 5.75|en 5.79 5.84|su 5.90 5.99|doble 6.05 6.26|casco. 6.29 6.84|Dentro 7.02 7.40|va 7.46 7.57|la 7.63 7.69|tripulación. 7.73 8.44|Y 8.60 8.67|alrededor, 8.75 9.28|unos 9.35 9.55|tanques. 9.61 10.19|Si 10.38 10.49|están 10.53 10.73|llenos 10.76 10.98|de 11.03 11.09|aire, 11.13 11.40|el 11.44 11.52|submarino 11.57 12.02|flota. 12.07 12.53|¿Quiere 12.71 13.04|bajar? 13.07 13.53|Abre 13.75 13.98|las 14.01 14.13|válvulas 14.19 14.55|de 14.59 14.65|arriba. 14.68 15.10|El 15.29 15.43|aire 15.49 15.64|se 15.69 15.75|escapa, 15.78 16.28|y 16.42 16.49|el 16.53 16.59|agua 16.66 16.82|entra 16.85 17.07|por 17.10 17.21|debajo. 17.25 17.72|Ahora 17.86 18.12|pesa 18.18 18.41|más... 18.47 18.82|¡y 18.88 19.02|se 19.10 19.20|hunde! 19.24 19.76|Cuando 20.31 20.60|pesa 20.64 20.84|justo 20.89 21.16|lo 21.20 21.27|mismo 21.30 21.56|que 21.59 21.66|el 21.69 21.73|agua 21.79 21.97|que 22.01 22.08|aparta, 22.11 22.49|se 22.55 22.66|queda 22.72 22.91|quieto, 22.96 23.29|en 23.34 23.42|medio 23.48 23.68|del 23.72 23.84|mar. 23.89 24.18|¿Y 24.29 24.46|para 24.53 24.68|subir? 24.72 25.07|Lleva 25.36 25.59|aire 25.61 25.77|guardado 25.81 26.14|en 26.17 26.21|botellas, 26.25 26.73|a 26.77 26.82|muchísima 26.88 27.36|presión. 27.40 27.95|Lo 28.20 28.30|suelta 28.35 28.62|de 28.65 28.71|golpe, 28.75 29.14|y 29.28 29.35|el 29.40 29.46|aire 29.51 29.65|empuja 29.67 30.02|el 30.05 30.09|agua 30.15 30.34|hacia 30.36 30.59|fuera. 30.64 31.02|El 31.31 31.43|submarino 31.47 31.91|se 31.97 32.08|vuelve 32.11 32.39|ligero... 32.43 32.89|¡y 33.01 33.12|sale 33.20 33.41|disparado! 33.46 34.32`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2]]})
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
const stad=(L,R,d=0)=>{const a=L-R,r=R-d,s=new T.Shape();s.moveTo(-a,-r);s.lineTo(a,-r);s.absarc(a,0,r,-PI/2,PI/2,false);s.lineTo(-a,r);s.absarc(-a,0,r,PI/2,PI*1.5,false);return s}
const ring=(L,R,d)=>{const s=stad(L,R);s.holes.push(new T.Path(stad(L,R,d).getPoints(24)));return new T.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false,curveSegments:24})}
const half=(L,R)=>{const p=[],a=L-R;for(let i=0;i<=20;i++){const w=-PI/2+i/20*PI/2;p.push(new T.Vector2(max(R*cos(w),1e-4),-a+R*sin(w)))}for(let i=0;i<=20;i++){const w=i/20*PI/2;p.push(new T.Vector2(max(R*cos(w),1e-4),a+R*sin(w)))}const g=new T.LatheGeometry(p,48,PI/2,PI);g.rotateZ(PI/2);return g}
const key=(t,K)=>{let i=K.findLastIndex(k=>k[0]<=t);if(i<0)return K[0][1];const a=K[i],b=K[i+1];return b?lerp(a[1],b[1],ease((t-a[0])/(b[0]-a[0]))):a[1]}

window.initFilm=async(W,H)=>{
  await document.fonts.load('900 80px Inter')
  const R=new T.WebGLRenderer({antialias:true});R.setSize(W,H,false);document.body.append(R.domElement)
  R.autoClear=false;R.localClippingEnabled=true;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NeutralToneMapping
  const S=new T.Scene(),cam=new T.PerspectiveCamera(38,W/H,.05,200),u=W/1080
  S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.45
  const sun=new T.DirectionalLight(0xfff3e0,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:30});S.add(sun,sun.target)

  // sea and sky
  const back=mesh(new T.PlaneGeometry(120,80),new T.ShaderMaterial({uniforms:{t:{value:0}},toneMapped:false,vertexShader:'varying vec3 P;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 P;uniform float t;void main(){float y=P.y;vec3 c;if(y>0.){c=mix(vec3(1.,.86,.25),vec3(1.,.25,.52),smoothstep(0.,15.,y));float a=atan(P.x+7.,y+1.);c+=.07*smoothstep(-.1,.1,sin(a*22.+t*.3));}
    else{float d=-y;c=mix(vec3(.02,.93,.9),vec3(.0,.42,.98),smoothstep(0.,8.,d));c=mix(c,vec3(.3,.08,.85),smoothstep(6.,17.,d));float r=sin((P.x+d*.45)*.75+t*.4)+sin((P.x+d*.45)*1.9-t*.5);c+=vec3(.12,.16,.1)*smoothstep(.5,1.6,r)*exp(-d*.13);}gl_FragColor=vec4(c,1.);}`}),S,0,0,-16);back.castShadow=back.receiveShadow=false
  mesh(ball,flat(0xfff6c8),S,-6.5,5.2,-15.6).scale.set(1.9,1.9,.05)
  const wave=(x,z,t)=>.13*sin(x*.9+t*1.7)+.08*sin(x*2.1-t*2.3+z)+.05*sin(z*1.7+t)
  const surf=mesh(new T.PlaneGeometry(60,14.2,150,24).rotateX(-PI/2),std(0x12d8ff,{transparent:true,opacity:.86,roughness:.12,emissiveIntensity:.5,side:T.DoubleSide,depthWrite:false}),S,0,0,-8.9);surf.castShadow=surf.receiveShadow=false;const SP=surf.geometry.attributes.position,S0=SP.array.slice()
  const strip=(h,m)=>{const g=new T.PlaneGeometry(60,1,150,1),o=mesh(g,m,S,0,0,2.02);o.castShadow=o.receiveShadow=false;o.renderOrder=5;const f=t=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=wave(p.getX(i),9.02,t);p.setY(i,i<=150?y:y-h)}p.needsUpdate=true};f.o=o;return f}
  const curtain=strip(30,flat(0x0a7dff,{transparent:true,opacity:.13,depthWrite:false})),foam=strip(.09,flat(0xffffff))
  slab(S,std(0xff9a5c),0,-15.4,-6,60,1,24);[[-5,-3,PINK],[4.6,-4,ORA],[-2.4,-7,TEAL],[2,-8,HOT],[7,-7,PINK],[-8,-8,YEL]].forEach(([x,z,c],i)=>{for(let k=0;k<6;k++){const m=mesh(new T.CapsuleGeometry(.16,1+hash(i*9+k)*1.4,6,12),std(c),S,x+.8*cos(k*1.05),-14.3,z+.6*sin(k*1.05));m.rotation.z=-.45*cos(k*1.05)}})
  const fish=[...Array(14)].map((_,i)=>{const g=new T.Group(),c=std([YEL,PINK,ORA,TEAL][i%4]);S.add(g);mesh(ball,c,g).scale.set(.34,.22,.12);const q=mesh(new T.ConeGeometry(.2,.3,4),c,g,-.42,0,0);q.rotation.z=-PI/2;q.scale.z=.35;for(const k of [-1,1])mesh(ball,flat(INK),g,.18,.05,k*.1).scale.setScalar(.045);return g})

  // submarine in section, bow +x, near half removed
  const B=new T.Group();S.add(B);const L=2.75,RO=1.75,LI=1.85,RI=1.16,yel=std(YEL,{roughness:.28,side:T.DoubleSide,emissiveIntensity:.38}),white=std(0xf2fbff,{side:T.DoubleSide})
  mesh(half(L,RO),yel,B);mesh(half(LI,RI),white,B);mesh(ring(L,RO,.13),std(YEL,{emissiveIntensity:.5}),B,0,0,-.04);mesh(ring(LI,RI,.1),std(PINK),B,0,0,-.04)
  const gap=stad(L,RO,.13);gap.holes.push(new T.Path(stad(LI,RI).getPoints(24)));const gg=new T.ShapeGeometry(gap,24);mesh(gg,std(0xc9f8ff,{roughness:.8}),B,0,0,-.03)
  const clip=new T.Plane(V([0,-1,0]),0),clip2=new T.Plane(V([0,1,0]),0),wat=mesh(gg,flat(0x0a6bff,{clippingPlanes:[clip]}),B,0,0,.0),lip=mesh(gg,flat(0x9ff1ff,{clippingPlanes:[clip,clip2]}),B,0,0,.012)
  for(const x of [-.75,-.25,.25,.75])slab(B,yel,x,1.98,-.45,.52,.7,.8);slab(B,std(HOT),0,2.36,-.45,2.14,.1,.86);mesh(cyl(.07,1.5),std(0xdfe8ff),B,.3,2.9,-.4);const eye=slab(B,std(INK),.42,3.6,-.4,.36,.2,.2);slab(eye,flat(0x35e6ff),.52,0,0,.08,.7,.7)
  slab(B,std(HOT),-.55,2.0,-.02,.0001,.1,.1);const prop=new T.Group();prop.position.set(-L-.28,0,-.05);B.add(prop);const hub=mesh(cyl(.17,.5),std(PINK),B,-L-.12,0,-.05);hub.rotation.z=PI/2;for(let i=0;i<4;i++){const g=new T.Group();g.rotation.x=i*PI/2;prop.add(g);const m=mesh(ball,std(HOT),g,0,.52,0);m.scale.set(.07,.5,.22);m.rotation.y=.5}
  for(const k of [-1,1])slab(B,std(HOT),-L+.35,k*1.35,-.3,.7,.75,.12)
  slab(B,std(0x7a3bff),0,-.33,-.52,2.95,.1,1.05)
  const crewP=[[-.95,[0xffffff,LIQ]],[.32,[LIQ,INK]],[1.1,[TEAL,INK]]].map(([x,c])=>{const p=person(B,.37,...c);p.g.position.set(x,-.28,-.35);mesh(new T.SphereGeometry(.62,28,12,0,TAU,0,PI/2),std(HOT),p.hd,0,.12,-.02);mesh(ball,std(0xffffff),p.hd,0,.76,0).scale.setScalar(.14);return p})
  slab(B,std(LIQ),-1.42,.02,-.55,.34,.6,.6);slab(B,std(0x2a1470),-.35,.05,-.85,.62,.66,.3);for(let i=0;i<6;i++)mesh(ball,flat([HOT,YEL,0x23e06a][i%3]),B,-.53+.18*(i%3),.2-.18*floor(i/3),-.69).scale.setScalar(.055)
  for(const x of [-.75,.7])mesh(new T.TorusGeometry(.2,.045,10,28),std(ORA),B,x,.62,-.86),mesh(cyl(.19,.02),flat(0x19e0ff),B,x,.62,-.88).rotation.x=PI/2
  const valve=mesh(new T.TorusGeometry(.17,.04,8,24),std(HOT),B,-.62,.32,-.42);for(let i=0;i<3;i++){const m=mesh(cyl(.02,.34),std(HOT),valve);m.rotation.z=i*PI/3}
  const bot=[-1.05,-.35,.35,1.05].map(x=>{const g=new T.Group();g.position.set(x,-.7,-.22);B.add(g);const m=mesh(new T.CapsuleGeometry(.19,.24,8,20),std(HOT,{roughness:.25}),g);m.rotation.z=PI/2;const b=mesh(cyl(.197,.1),std(YEL),g);b.rotation.z=PI/2;return g})
  for(const k of [-1,1]){const c=new T.CatmullRomCurve3([[.2*k,-.98,-.05],[1.1*k,-.98,-.05],[1.72*k,-.55,-.05],[2.2*k,-.35,.02]].map(V));mesh(new T.TubeGeometry(c,40,.06,10),std(ORA),B)}
  const lids=[-1.35,1.35].map(x=>{const g=new T.Group();g.position.set(x-.2,1.78,.02);B.add(g);slab(g,std(HOT),.2,.05,-.1,.46,.1,.4);slab(B,flat(INK),x,1.69,.035,.3,.15,.02);return g})
  const HOLES=[-1.35,-.45,.45,1.35];for(const x of HOLES)slab(B,flat(INK),x,-1.69,.045,.26,.15,.02)
  const arrow=c=>{const s=new T.Shape();[[-.28,0],[-.28,1],[-.62,1],[0,1.75],[.62,1],[.28,1],[.28,0]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new T.Group(),e=new T.ExtrudeGeometry(s,{depth:.22,bevelEnabled:true,bevelSize:.05,bevelThickness:.05});mesh(e,std(c,{emissiveIntensity:.35}),g);S.add(g);return g},aUp=arrow(0x23f06a),aDn=arrow(HOT)

  const dummy=new T.Object3D(),small=new T.SphereGeometry(1,12,8),inst=(m,n,p)=>{const o=new T.InstancedMesh(small,m,n);o.frustumCulled=false;p.add(o);return o},put=(o,i,x,y,z,s)=>{dummy.position.set(x,y,z);dummy.scale.setScalar(max(s,1e-4));dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}
  const airM=std(0xffffff,{roughness:.1,emissiveIntensity:.4}),amb=inst(flat(0xffffff,{transparent:true,opacity:.6}),50,S),vent=inst(airM,110,S),jet=inst(flat(0x0a6bff),130,B),puff=inst(airM,110,S),inA=inst(airM,70,B),spray=inst(std(0xffffff,{emissiveIntensity:.3}),260,S),sprayB=inst(flat(0x35e6ff),120,S)

  const yOf=t=>t<2.55?key(t,[[0,1.5],[.55,2.1],[1.75,-.9],[2.55,-.5]]):t<5?key(t,[[2.55,-8],[4.6,-3]]):t<10.35?-3:t<33?key(t,[[10.35,-.45],[17.7,-.45],[20.2,-6.5],[31.2,-6.5],[33,-3.2]]):lerp(-7,1.5,1-(1-(t-33)/2)**1.35)
  const tilt=t=>t<2.55?key(t,[[0,.5],[.5,.42],[1.75,-.16],[2.55,0]]):t<4.6?.3*(1-seg(t,3.6,4.5)):t>=33?.5:t>31.2?.28*seg(t,31.2,32):-.16*seg(t,17.9,18.5)*(1-seg(t,19.6,20.2))
  const fill=t=>t<2.55?.04:t<4.8?lerp(.7,.05,seg(t,2.55,4.3)):key(t,[[4.8,.05],[15.5,.05],[16.4,.3],[19.2,1.02],[29.1,1.02],[31,.1]])
  // [start, cam offset from, look offset, cam offset to, look offset to] relative to the submarine; abs=1: world
  const SHOTS=[
    [0,[-2.6,1.2,17.5],[0,1.7,0],[-1.6,1.4,15.6],[.1,.9,0],1],
    [2.55,[4.4,-3.6,13.6],[0,.6,0],[3.2,-1.5,12.6],[0,.4,0]],
    [4.25,[1.4,.8,15.6],[0,.4,0],[.2,.4,13.6],[0,.3,0]],
    [5.1,[-4.2,1.6,8.8],[-1.1,.3,0],[-2.6,1.2,7],[-1.5,.5,0]],
    [7,[-1.5,.7,5],[-.5,.3,-.3],[.9,.6,4.4],[.45,.35,-.3]],
    [8.58,[3.4,-.8,9.4],[.8,.1,0],[4,.9,8.4],[1.1,.3,0]],
    [10.36,[-2.6,2,16.5],[0,.1,0],[1.6,1.6,14.8],[0,.2,0]],
    [12.7,[-1.9,.8,3.6],[-.85,.45,-.3],[-1.6,.7,3.1],[-.8,.45,-.3]],
    [13.72,[3.6,3.6,6.6],[.9,1.9,0],[3,3,5],[1.2,2,0]],
    [15.25,[-2.6,3,10.6],[0,1.7,0],[-1.6,3.2,11.4],[0,1.9,0]],
    [16.4,[2.6,-2.6,8.4],[.4,-1,0],[1.6,-1.8,7.2],[.3,-1,0]],
    [17.84,[4.6,3,15.5],[0,-.4,0],[2.4,2,14.6],[0,-.2,0]],
    [20.28,[-3.6,.8,15.6],[0,.2,0],[1.8,.6,15],[0,.2,0]],
    [22.6,[1.8,2,22],[0,.4,0],[.6,1.4,28],[0,.6,0]],
    [24.28,[2.2,.6,3.9],[.7,.4,-.3],[1.7,.6,3.3],[.65,.42,-.3]],
    [25.34,[1.9,-.2,4.8],[.3,-.5,0],[.2,-.4,3.7],[-.1,-.55,0]],
    [28.18,[3.4,-1,7.6],[1.1,-.5,0],[3,-.8,6.4],[1.4,-.4,0]],
    [29.24,[-2.8,-3,9.2],[0,-.9,0],[-1.6,-2.2,8.6],[0,-.9,0]],
    [31.24,[3.8,-3.2,14.6],[0,.3,0],[2.6,-2.6,14.2],[0,.3,0]],
    [33,[-5.4,-1.2,16.5],[0,-1.2,0],[-2.6,1.2,17.5],[0,1.7,0],1]]
  // [text, anchor in submarine space, dx, dy (px of 1080), start, end]
  const LAB=[['CASCO 1',[-1.6,1.68,0],-120,-330,5.6,6.95],['CASCO 2',[-1.25,1.1,0],130,-560,6.1,6.95],['TRIPULACIÓN',[.32,.75,-.3],0,-360,7.4,8.55],['TANQUES',[2.25,.2,0],-60,-420,9.3,10.32],['AIRE',[1.6,.9,0],150,-330,10.8,12.65],['VÁLVULA',[1.35,1.9,0],-60,-330,14.1,15.22],['AIRE FUERA',[1.35,2.5,0],0,-300,15.55,16.38],['AGUA DENTRO',[-.45,-1.4,0],0,-560,16.65,17.8],['PESO',0,0,0,18.1,20.2],['PESO',0,0,0,20.6,22.55],['EMPUJE',0,0,0,20.6,22.55],['AIRE A PRESIÓN',[-.35,-.55,0],0,-420,25.7,28.1],['AIRE',[2.2,-.2,0],-90,-400,28.4,29.2],['AGUA FUERA',[.45,-1.4,0],0,-560,29.6,31.2],['EMPUJE',0,0,0,31.5,32.95]]
  const layer=m=>{const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);return s},ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const C=new OffscreenCanvas(W,H),X=C.getContext('2d'),ct=new T.CanvasTexture(C);ct.colorSpace=T.NoColorSpace;ct.generateMipmaps=false;ct.minFilter=T.LinearFilter;ct.premultiplyAlpha=true
  const ui=layer(new T.ShaderMaterial({uniforms:{m:{value:ct}},transparent:true,depthTest:false,premultipliedAlpha:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D m;void main(){gl_FragColor=texture2D(m,v);}'}))
  const caps=[];for(const [w,a,b] of WORDS){const l=caps.at(-1);if(!l||l.end||l.w.length>2||l.w.map(x=>x[0]).join(' ').length+w.length>15)caps.push({w:[],end:0});const c=caps.at(-1);c.w.push([w,a,b]);c.end=/[.,:!?]$/.test(w)}
  const font=s=>X.font=`900 ${s}px Inter`,stroke=(s,x,y,f,lw)=>{X.lineJoin='round';X.lineWidth=lw;X.strokeStyle='#12062e';X.strokeText(s,x,y);X.fillStyle=f;X.fillText(s,x,y)}
  const big=(s,y,fs,f,q=1)=>{X.save();X.translate(540,y);X.scale(q,q);font(fs);const m=X.measureText(s).width;if(m>920)font(fs*920/m);X.textAlign='center';stroke(s,0,0,f,30);X.restore()}
  const drawUI=t=>{
    X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);X.scale(u,u);X.textBaseline='middle'
    if(t<2.5){big('TONELADAS QUE SUBEN',250,90,'#fff');big('DE UN SOPLO',390,150,'#ffe100')}
    if(t>=22.75&&t<24.2)big('QUIETO',330,190,'#ffe100',pop((t-22.75)*2.2))
    for(const [s,a,dx,dy,b,e] of LAB)if(t>=b&&t<e){const g=s=='PESO'?aDn:aUp,q=pop((t-b)*2.2);font(84);const w=X.measureText(s).width
      if(!a){const p=V([g.position.x,g.position.y+(s=='PESO'?-1:1)*(1.75*g.scale.x+.55),.1]).project(cam);X.save();X.translate(clamp((p.x+1)*540,w/2+40,1040-w/2),(1-p.y)*960);X.scale(q,q);X.textAlign='center';stroke(s,0,0,s=='PESO'?'#ff5a6e':'#5cff97',26);X.restore();continue}
      const p=B.localToWorld(V(a)).project(cam),x=clamp((p.x+1)*540,120,960),y=(1-p.y)*960,lx=clamp(x+dx,w/2+60,1020-w/2),ly=clamp(y+dy,s=='CASCO 2'?430:290,900)
      X.lineCap='round';for(const [c,lw] of [['#12062e',22],['#fff',9]]){X.strokeStyle=c;X.lineWidth=lw;X.beginPath();X.moveTo(lx,ly+30);X.lineTo(lerp(lx,x,q),lerp(ly+30,y,q));X.stroke()}
      X.fillStyle='#12062e';X.beginPath();X.arc(x,y,20*q,0,TAU);X.fill();X.fillStyle='#ffe100';X.beginPath();X.arc(x,y,12*q,0,TAU);X.fill();X.save();X.translate(lx,ly);X.scale(q,q);X.textAlign='center';stroke(s,0,0,'#fff',26);X.restore()}
    const c=caps.findLast(c=>c.w[0][1]-.06<=t);if(c&&t<c.w.at(-1)[2]+.4){font(100);X.textAlign='left';const gap=27,ws=c.w.map(x=>X.measureText(x[0]).width),tw=ws.reduce((a,b)=>a+b)+gap*(ws.length-1),k=min(1,930/tw)*(c.w[0][1]?.82+.18*pop((t-c.w[0][1]+.06)*2.4):1)
      X.save();X.translate(540,1455);X.scale(k,k);let x=-tw/2;c.w.forEach((w,j)=>{const on=t>=w[1]-.04&&(j==c.w.length-1||t<c.w[j+1][1]-.04);stroke(w[0],x,0,on?'#ffe100':'#fff',28);x+=ws[j]+gap});X.restore()}
    ct.needsUpdate=true}

  const draw=t=>{
    const i=SHOTS.findLastIndex(s=>s[0]<=t),[t0,p0,l0,p1,l1,abs_]=SHOTS[i],t1=SHOTS[i+1]?.[0]??35,s=t-t0,q=abs_?(i?ease(s/(t1-t0)):ease(s/(t1-t0))):ease(s/(t1-t0)*.9+.05),y=yOf(t)+(t>2.6&&t<33?.06*sin(t*2):0),f=fill(t),oy=abs_?0:y
    B.position.set(0,y,0);B.rotation.z=tilt(t)+(t>2.6&&t<33?.012*sin(t*1.6):0);B.updateMatrixWorld()
    const mv=(a,b)=>a.map((v,k)=>lerp(v,b[k],q)+(k==1?oy:0)),sh=t>28.2&&t<31?.02:0;cam.position.set(...mv(p0,p1));cam.position.x+=sh*sin(t*70);cam.lookAt(...mv(l0,l1));cam.fov=38+(i&&i<SHOTS.length-1?6*exp(-s*10):0);cam.setViewOffset(W,H,0,-.02*H,W,H);cam.updateMatrixWorld()
    sun.position.set(-5,y+10,10);sun.target.position.set(0,y,0)
    const lv=y+lerp(-1.66,1.66,f)+.03*sin(t*5);clip.constant=lv;clip2.constant=-(lv-.07)
    back.material.uniforms.t.value=t;for(let k=0;k<SP.count;k++)SP.setY(k,wave(S0[k*3],S0[k*3+2],t));SP.needsUpdate=true;surf.geometry.computeVertexNormals();curtain.o.visible=foam.o.visible=!(t>12.7&&t<17.84);curtain(t);foam(t)
    fish.forEach((g,k)=>{const d=k%2?1:-1,v=.6+.7*hash(k),x=fr(hash(k+5)+t*v/26)*26-13;g.position.set(d*x,-2.4-10*hash(k+9)+.2*sin(t*2+k),-3-6*hash(k+3));g.rotation.y=(d>0?0:PI)+.25*sin(t*9+k)})
    prop.rotation.x=t*(t>17.8&&t<20.2||t>31?14:4)
    const open=t<2.55||t>28.2&&t<35?0:seg(t,13.95,14.25)*(1-seg(t,20.3,20.8));lids.forEach(g=>g.rotation.z=open*1.9)
    valve.rotation.z=t>12.8&&t<15?-5*seg(t,12.95,14.4):0
    crewP.forEach((p,k)=>{p.mood(t+k,0);const fall=t<2.55||t>=33;p.arms.forEach((a,m)=>{const j=m?1:-1;a.rotation.set(0,0,j*.25);if(fall)a.rotation.set(0,0,j*(2.6+.3*sin(t*14+k)));else if(k==0)a.rotation.set(-1.4+.25*sin(t*6+m*PI)*(t>12.7&&t<15),0,m?.5:-.1);else if(k==1)a.rotation.set(-2.2,0,-j*.25);else a.rotation.set(-.4,0,j*(m?(t>24.2&&t<25.4?2.5+.3*sin(t*12):.5):.3))});p.g.rotation.y=k==0?.75:k==1?.25:-.35;if(k==0)p.g.position.x=-.98})
    const press=seg(t,25.4,27.6)*(t<28.2)+(t>=28.2&&t<30.9);bot.forEach((g,k)=>{g.rotation.z=.05*press*sin(t*60+k*2);g.scale.setScalar(1+.06*press*(.5+.5*sin(t*18+k)))})
    // particles: ambient, vented air, tank jets, expelled bubbles, air inside the tanks, splash
    for(let m=0;m<50;m++){const w=fr(hash(m)+t*(.05+.05*hash(m+4)));put(amb,m,-7+14*hash(m+11)+.2*sin(t*2+m),-15+w*14.8,-5+6*hash(m+21),.04+.05*hash(m+31))}
    const vo=t>14.1&&t<20.2?1:0;for(let m=0;m<110;m++){const w=fr(hash(m+40)+t*1.1),p=B.localToWorld(V([m%2?1.35:-1.35,1.8,.05])),above=yOf(t)>-1;put(vent,m,p.x+(hash(m+50)-.5)*(.25+w*1.3),p.y+w*(above?1.7:4),p.z+(hash(m+60)-.3)*w*.9,vo*(.05+.1*hash(m+70))*sin(PI*w)**.5)}
    const ji=t>15.4&&t<19.2?1:0,jo=t>29&&t<31.1?1:0;for(let m=0;m<130;m++){const w=fr(hash(m+80)+t*(jo?2.1:1.5)),x=HOLES[m%4]+(hash(m+90)-.5)*.2;const a=ji?-2.7+w*1.15:-1.6-w*1.9;put(jet,m,x*(jo?1+.25*w:1+.2*(1-w))+(hash(m+91)-.5)*(ji?1-w:w)*.6,a,.1+(hash(m+92)-.5)*.2,(ji||jo)*(.05+.055*hash(m+93))*sin(PI*w)**.4)}
    const bl=t>=2.55&&t<4.6||t>29.6&&t<=35||t<.25?1:0;for(let m=0;m<110;m++){const w=fr(hash(m+140)+t*.9),p=B.localToWorld(V([HOLES[m%4],-1.8,.1]));put(puff,m,p.x+(hash(m+150)-.5)*(.3+2.2*w),p.y-w*(2.6+hash(m+7)),p.z+(hash(m+160)-.5)*w*1.6,p.y-w*2.6<0?bl*(.07+.15*hash(m+170))*sin(PI*w)**.5:0)}
    const ia=t>28.25&&t<31.1?1:0;for(let m=0;m<70;m++){const w=fr(hash(m+180)+t*1.3),k=m%2?1:-1;put(inA,m,k*(2.05+.42*(hash(m+190)-.5)-w*w*.5),-.35+w*1.45,.1,ia*(.04+.07*hash(m+195))*sin(PI*w)**.5)}
    const ts=t>=33?t-35:t;for(const [o,n,h] of [[spray,260,0],[sprayB,120,900]]){for(let m=0;m<n;m++){const bt=m%3?-.75+1.0*hash(m+h+200):1.2+.6*hash(m+h+200),a=ts-bt,x0=m%3?-2.6+3.4*hash(m+h+210):-3+6*hash(m+h+210),yy=a*(4.2+4.4*hash(m+h+220))-5.4*a*a;put(o,m,x0+a*(x0+.8)*.9*hash(m+h+240),yy,m%7?-2.1-2.2*hash(m+h+230):1.2+.8*hash(m+h+230),(t<2.55||t>=33)&&a>0&&yy>-.1?(.06+.13*hash(m+h+250)):0)}}
    for(const o of [amb,vent,jet,puff,inA,spray,sprayB])o.instanceMatrix.needsUpdate=true
    const E=i=>[18,20.4,31.4][i],ph=t>=18&&t<20.25?0:t>=20.4&&t<22.6?1:t>=31.35&&t<32.98?2:-1,g1=ph<0?0:pop((t-E(ph))*2);aDn.visible=ph==0||ph==1;aUp.visible=ph>0
    const sc=ph==1?.72:1.0+.08*sin(t*9);aDn.scale.set(sc*g1,-sc*g1,sc);aDn.position.set(0,y-2-(ph==0?.12*sin(t*9):0),.3);aUp.scale.setScalar(max(sc*g1,.001));aUp.position.set(ph==1?-1.55:-1.6,y+2+(ph==2?.12*sin(t*9):0),.3);if(ph==1)aDn.position.x=-1.55
    drawUI(t);R.setClearColor(0x5a1fe0);R.clear();R.render(S,cam);R.render(ui,ortho)}
  return {draw,gl:R.getContext()}
}
