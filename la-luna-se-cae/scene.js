import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,exp,sqrt}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a))
const pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u)
let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const WORDS=`¡La 0.0 0.19 N|Luna 0.23 0.48 N|se 0.53 0.6 N|ha 0.63 0.67 N|caído 0.71 1.0 N|en 1.02 1.07 N|el 1.13 1.18 N|jardín 1.23 1.57 N|de 1.62 1.7 N|Kurio! 1.74 2.28 N|¿Te 2.69 2.85 K|has 2.9 3.01 K|hecho 3.06 3.3 K|daño? 3.35 3.99 K|No. 4.3 4.66 L|He 4.9 5.02 L|saltado. 5.07 6.01 L|Llevaba 6.57 6.96 N|cuatro 7.0 7.22 N|mil 7.26 7.36 N|millones 7.4 7.71 N|de 7.75 7.8 N|años 7.84 8.08 N|viendo 8.13 8.35 N|nuestras 8.4 8.65 N|fiestas 8.7 9.02 N|desde 9.07 9.27 N|arriba. 9.3 9.96 N|Y 10.22 10.3 N|nadie 10.39 10.62 N|la 10.65 10.71 N|había 10.73 10.94 N|invitado 10.98 11.41 N|a 11.43 11.46 N|ninguna. 11.48 12.22 N|Kurio 12.63 12.97 N|no 13.01 13.08 N|dijo 13.12 13.29 N|nada. 13.34 13.62 N|Puso 13.68 13.94 N|otro 13.97 14.13 N|plato. 14.15 14.77 N|Cenaron. 15.13 15.84 N|Bailaron. 16.32 16.96 N|Se 17.32 17.46 N|rieron 17.53 17.82 N|hasta 17.87 18.02 N|las 18.04 18.15 N|tantas. 18.19 18.98 N|Pero 19.44 19.7 N|sin 19.73 19.87 N|Luna, 19.91 20.2 N|el 20.24 20.36 N|mar 20.42 20.53 N|se 20.58 20.65 N|quedó 20.7 20.88 N|quieto. 20.94 21.62 N|Y 21.88 21.95 N|los 22.05 22.19 N|lobos 22.26 22.52 N|no 22.59 22.67 N|sabían 22.71 23.03 N|a 23.09 23.12 N|quién 23.16 23.32 N|aullar. 23.38 24.16 N|Tengo 24.57 24.91 L|que 24.95 25.02 L|volver. 25.06 25.63 L|Pero 26.14 26.39 L|allí 26.42 26.57 L|arriba 26.64 26.95 L|estoy 26.97 27.19 L|muy 27.25 27.38 L|sola. 27.44 28.19 L|Entonces 28.65 29.17 N|Kurio 29.23 29.49 N|se 29.53 29.59 N|quitó 29.64 29.83 N|su 29.87 29.96 N|estrella. 30.02 30.79 N|Toma. 31.15 31.58 K|Ahora 31.69 31.89 K|ya 31.93 32.0 K|sois 32.03 32.22 K|dos. 32.25 32.59 K|Por 33.25 33.45 N|eso, 33.49 33.8 N|algunas 33.83 34.19 N|noches, 34.25 34.66 N|hay 34.69 34.8 N|una 34.85 34.96 N|estrella 34.99 35.35 N|pegadita 35.41 35.92 N|a 35.95 35.98 N|la 36.01 36.08 N|Luna. 36.12 36.73 N|Es 37.09 37.27 N|la 37.32 37.41 N|de 37.45 37.51 N|Kurio. 37.55 37.96 N|Si 38.2 38.32 N|la 38.37 38.42 N|ves, 38.46 38.65 N|salúdala. 38.67 39.46 N`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2],p[3]]})
const talk=(t,k)=>WORDS.some(w=>w[3]==k&&t>w[1]-.03&&t<w[2])?.35+.5*abs(sin(t*19)):0
const YEL=0xffcf33,INK=0x1c1035
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.6,...o}),flat=c=>new T.MeshBasicMaterial({color:c,toneMapped:false}),glow=(c,i=1)=>std(c,{emissive:c,emissiveIntensity:i})
const mesh=(g,m,p,x=0,y=0,z=0,s)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);if(s)o.scale.set(...s);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const ball=new T.SphereGeometry(1,40,28),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,40),cone=new T.ConeGeometry(1,1,28),pyr=new T.ConeGeometry(1,1,4)
const inkM=flat(INK),whiteM=flat(0xffffff),hullM=new T.MeshBasicMaterial({color:INK,side:T.BackSide})
const hull=(p,s)=>{mesh(ball,hullM,p,0,0,0,s).castShadow=false}
const sh=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.13:.3,a=i*PI/5;sh.lineTo(r*sin(a),r*cos(a))}
const sg=new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false})
const star=p=>{const g=new T.Group();p.add(g);mesh(sg,inkM,g,0,0,-.05,[1.4,1.4,1]);mesh(sg,flat(0xffe94a),g,0,0,.02);return g}

function face(p,z,s=1){
  const g=new T.Group();g.position.z=z;g.scale.setScalar(s);p.add(g)
  const eyes=[-1,1].map(k=>{
    const e=new T.Group();e.position.set(k*.36,.12,-.03);e.rotation.y=k*.3;g.add(e)
    mesh(ball,inkM,e,0,0,0,[.32,.36,.07]);mesh(ball,whiteM,e,0,0,.03,[.275,.315,.07])
    const q=new T.Group();e.add(q);mesh(ball,inkM,q,0,0,.075,[.15,.17,.04]);mesh(ball,whiteM,q,-.05,.07,.115,[.055,.055,.02])
    mesh(ball,flat(0xff8f6b),g,k*.62,-.24,-.14,[.13,.08,.04]).rotation.y=k*.6
    return {e,q}})
  const brows=[-1,1].map(k=>{const m=mesh(new T.TorusGeometry(.2,.03,8,20,2),inkM,g,k*.36,.38,-.1);m.rotation.set(-.4,k*.35,0);return m})
  const mouth=mesh(ball,inkM,g,0,-.38,0),tongue=mesh(ball,flat(0xff5a78),g,0,-.43,.03),arc=mesh(new T.TorusGeometry(.17,.035,8,24,PI),inkM,g)
  return ({look=[0,0],open=0,blink=0,wink=0,smile=1,brow=.05,sad=0})=>{
    eyes.forEach(({e,q},i)=>{e.scale.y=1-.9*max(blink,i?wink:0);q.position.set(look[0]*.1,look[1]*.12,0)})
    brows.forEach((m,i)=>{m.position.y=.4+brow;m.rotation.z=PI/2-1+(i?-1:1)*sad*.42})
    const o=open>.1;mouth.visible=tongue.visible=o;arc.visible=!o
    mouth.scale.set(.1+.05*open,.03+.14*open,.05);tongue.scale.set(.06,.07*open,.04)
    arc.position.set(0,smile>0?-.3:-.47,.0);arc.rotation.z=smile>0?PI:0}
}
const lids=t=>((t+1.2)%2.7)<.12?1:0
function kurio(p){
  const g=new T.Group(),b=new T.Group();p.add(g);g.add(b);b.position.y=.86
  mesh(ball,std(YEL,{roughness:.32,emissive:YEL,emissiveIntensity:.12}),b,0,0,0,[1,.86,.88]);hull(b,[1.055,.915,.93])
  const set=face(b,.86),ant=new T.Group();ant.position.set(.12,.8,0);b.add(ant)
  mesh(cyl,inkM,ant,0,.27,0,[.045,.55,.045]);mesh(ball,inkM,ant,0,.55,0,[.09,.09,.09]);const st=star(ant);st.position.y=.68
  return {g,st,pose(t,o={}){
    const sq=o.squash??.03*sin(t*9);b.scale.set(1-sq,1+sq,1-sq)
    ant.rotation.z=-.28+.14*sin(t*7);st.rotation.z=.3*sin(t*3);st.visible=!o.bare;set({blink:lids(t),...o})}}
}
const NOISE=`float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}`
const planet=(p,r,moon,freq,x=0,y=0,z=0)=>mesh(new T.SphereGeometry(r,96,64),new T.ShaderMaterial({uniforms:{F:{value:freq}},toneMapped:false,
  vertexShader:'varying vec3 P,N,V;void main(){P=normalize(position);N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);V=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 P,N,V;uniform float F;${NOISE}void main(){vec3 c;float l=max(0.,dot(normalize(N),normalize(vec3(-.5,.65,.75))));float rim=pow(1.-max(0.,dot(normalize(N),V)),3.);
  ${moon?`float k=fbm(P*F);c=mix(vec3(.8,.77,.8),vec3(1.,.97,.87),smoothstep(.3,.62,k));
  for(int i=0;i<3;i++){float s=F*(1.+float(i)*.9);vec3 q=P*s,g=floor(q);float d=length(fract(q)-.5-.2*(h(g)-.5));float R=.16+.2*h(g+3.);c*=1.-.16*smoothstep(R,R-.06,d)*step(.45,h(g+9.));c+=.05*smoothstep(.05,0.,abs(d-R-.02))*step(.45,h(g+9.));}
  c*=.6+.5*l;c+=rim*vec3(.3,.3,.5);`:`float k=fbm(P*F+3.);c=mix(vec3(.05,.3,.75),vec3(.1,.55,.9),smoothstep(.3,.5,k));c=mix(c,mix(vec3(.25,.7,.3),vec3(.75,.68,.4),smoothstep(.55,.7,k)),smoothstep(.5,.515,k));
  c=mix(c,vec3(1),.9*smoothstep(.52,.66,fbm(P*F*1.7+vec3(20.,4.,9.))));c*=.35+.85*l;c+=rim*vec3(.3,.65,1.)*1.1;`}
  gl_FragColor=vec4(pow(c,vec3(.95)),1.);}`}),p,x,y,z)
const MR=1.4
function luna(p){
  const g=new T.Group(),b=new T.Group();p.add(g);g.add(b);b.position.y=MR
  planet(b,MR,1,1.9);hull(b,[MR*1.045,MR*1.045,MR*1.045]);const set=face(b,MR*.985,1.02)
  const halo=mesh(new T.PlaneGeometry(9,9),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float d=length(v);gl_FragColor=vec4(vec3(.62,.7,1.)*pow(max(0.,1.-d),2.2)*.9,1.);}'}),g,0,MR,-1.2);halo.castShadow=false
  const li=new T.PointLight(0xdfe6ff,17,14);li.position.set(-.4,MR+.8,2.6);g.add(li)
  return {g,halo,pose(t,o={}){const sq=o.squash??.022*sin(t*6+1);b.scale.set(1-sq,1+sq,1-sq);b.rotation.z=o.tilt??0;set({blink:lids(t+.9),...o})}}
}

window.initFilm=async(W,H)=>{
  await Promise.all(['900 80px Inter','800 40px Inter'].map(f=>document.fonts.load(f)))
  const R=new T.WebGLRenderer({antialias:true});R.setSize(W,H,false);document.body.append(R.domElement)
  R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NeutralToneMapping
  const S=new T.Scene(),cam=new T.PerspectiveCamera(38,W/H,.05,400)
  S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.42
  const sun=new T.DirectionalLight(0xe4dcff,1.9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;S.add(sun,sun.target)
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.5,far:50})
  const back=new T.DirectionalLight(0xb27bff,1.6);back.position.set(4,3,-6);S.add(back)
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),layer=m=>{const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);return s}
  const U={t:{value:0},a:{value:new T.Color()},b:{value:new T.Color()},rays:{value:0},stars:{value:0},drift:{value:0}}
  const bg=layer(new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform float t,rays,stars,drift;uniform vec3 a,b;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    void main(){vec2 p=(v-vec2(.5,.5))*vec2(1.,1.78);float d=length(p);vec3 c=mix(a,b,smoothstep(0.,1.05,d));
    float k=sin(atan(p.y,p.x)*14.+t*1.2);c*=1.+rays*.22*smoothstep(-.12,.12,k)*smoothstep(.02,.3,d);
    for(int i=0;i<3;i++){float s=14.+float(i)*11.;vec2 q=(v*vec2(1.,1.78)+vec2(0.,drift/(1.+float(i))))*s,g=floor(q);float r=h(g+float(i)*31.);vec2 o=fract(q)-.5-.6*(vec2(h(g+3.),h(g+7.))-.5);
    c+=stars*step(.72,r)*smoothstep(.11,0.,length(o))*(.55+.45*sin(t*3.+r*90.));}
    c+=(h(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`}))
  const C=new OffscreenCanvas(W,H),X=C.getContext('2d'),ct=new T.CanvasTexture(C);ct.colorSpace=T.NoColorSpace;ct.generateMipmaps=false;ct.minFilter=T.LinearFilter;ct.premultiplyAlpha=true
  const ui=layer(new T.ShaderMaterial({uniforms:{m:{value:ct}},transparent:true,depthTest:false,premultipliedAlpha:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D m;void main(){gl_FragColor=texture2D(m,v);}'}))
  const u=W/1080,G=(p=S)=>{const g=new T.Group();p.add(g);return g},look=(x,y,z,tx,ty,tz=0)=>{cam.position.set(x,y,z);cam.lookAt(tx,ty,tz)}
  const K=kurio(S),L=luna(S),gift=star(S),at=(o,x,y,z,s=1,ry=0)=>{o.g.visible=true;o.g.position.set(x,y,z);o.g.scale.setScalar(s);o.g.rotation.set(0,ry,0)}

  const yard=G();mesh(ball,std(0x46b36b,{roughness:.9}),yard,0,-1.6,0,[12,1.6,12])
  const lawn=(x,z)=>1.6*sqrt(max(0,1-(x*x+z*z)/144))-1.6
  const home=G(yard);home.position.set(-3.1,-.2,-4.6);home.rotation.y=.35
  mesh(box,std(0xff8f6e),home,0,1.6,0,[3.4,3.4,3]);const roof=mesh(pyr,std(0x7a35d8),home,0,4.2,0,[3.1,2,2.9]);roof.rotation.y=PI/4
  mesh(box,std(0x9a4b2e),home,1.1,5,-.3,[.5,1.3,.5]);mesh(box,std(0x3aa7c9),home,-.75,1,1.52,[.95,2,.12]);mesh(ball,glow(0xffe07a),home,-.42,1,1.62,[.07,.07,.07])
  const winM=glow(0xffd76a,1.3);[[.85,1.75]].forEach(([x,y])=>{mesh(box,whiteM,home,x,y,1.5,[1.25,1.25,.1]);mesh(box,winM,home,x,y,1.55,[1.05,1.05,.1]);mesh(box,whiteM,home,x,y,1.6,[.08,1.1,.08]);mesh(box,whiteM,home,x,y,1.6,[1.1,.08,.08])})
  const tree=G(yard);tree.position.set(4,-.2,-4.4);mesh(cyl,std(0x8a5a3c),tree,0,1.3,0,[.28,2.8,.28]);[[0,3.6,0,1.5],[-.9,2.9,.4,1],[.9,3,.3,1.1]].forEach(([x,y,z,r],i)=>mesh(ball,std([0x2f9e8f,0x37b38a,0x28877f][i]),tree,x,y,z,[r,r,r]))
  for(let i=0;i<27;i++){const a=PI*(1.04+i/26*.92),x=7.6*cos(a),z=7.6*sin(a);mesh(box,std(0xf3e9ff),yard,x,lawn(x,z)+.5,z,[.34,1.15,.1]).rotation.y=-a-PI/2}
  for(let i=0;i<46;i++){const a=rnd()*TAU,r=2.5+rnd()*6,x=r*cos(a),z=r*sin(a),c=[0xff6fa8,0xffe066,0xffffff,0x9fd0ff][i%4];mesh(ball,glow(c,.35),yard,x,lawn(x,z)+.13,z,[.1,.08,.1])}
  const bulbs=[...Array(15)].map((_,i)=>{const k=i/14,c=[0xffd23f,0xff5a8a,0x4fe0d0,0x9b7bff][i%4];return mesh(ball,glow(c,1.6),yard,lerp(-2.4,3.4,k),4.7-1.5*sin(PI*k),-2.9,[.13,.16,.13])})
  const hole=G(yard);mesh(new T.TorusGeometry(1.35,.3,12,40),std(0x7a5236,{roughness:1}),hole).rotation.x=PI/2;mesh(cyl,std(0x4e3324),hole,0,0,0,[1.3,.12,1.3])
  const table=G(yard);table.scale.set(.86,.72,.86);mesh(cyl,std(0xffffff),table,0,1,0,[1.75,.12,1.15]);mesh(cyl,std(0xff5a8a),table,0,.93,0,[1.8,.1,1.2]);mesh(cyl,std(0x7a35d8),table,0,.45,0,[.16,.95,.16])
  const dish=x=>{const g=G(table);g.position.set(x,1.1,.25);mesh(cyl,std(0x5ad1e6),g,0,0,0,[.5,.06,.42]);mesh(cyl,std(0xffffff),g,0,.04,0,[.36,.05,.3]);mesh(ball,std(0xf0a03c),g,0,.12,0,[.24,.16,.2]);mesh(ball,std(0x59c36a),g,.1,.24,.05,[.08,.08,.08]);return g},plates=[dish(-.95),dish(.95)]
  mesh(cyl,std(0xfff3d0),table,0,1.3,-.2,[.07,.5,.07]);const flame=mesh(ball,glow(0xffb02e,3),table,0,1.66,-.2,[.07,.14,.07])
  const dust=[...Array(20)].map((_,i)=>[mesh(ball,std(0xe9d9ff,{roughness:1}),yard),i*TAU/20,.6+.6*rnd()])

  const space=G(),earth=planet(space,3.3,0,2.4,0,-3.5,0)
  const bursts=[...Array(7)].map((_,i)=>{const g=G(space),a=-.75+i*.25,m=flat([0xffe066,0xff6fa8,0x7df3ff,0xb6ff7a][i%4]);g.position.set(3.75*sin(a),-3.5+3.75*cos(a),1.2+.3*sin(i*5));for(let k=0;k<16;k++)mesh(ball,m,g).castShadow=false;return g})
  const sea=G(),wg=new T.PlaneGeometry(44,44,70,70).rotateX(-PI/2);mesh(wg,std(0x2a6fd6,{roughness:.25,metalness:.1,flatShading:true}),sea)
  const wave=(x,z,t,a)=>a*(.38*sin(x*.9+t*2.2)+.3*sin(z*1.1-t*1.7+x*.4)),waves=(t,a)=>{const p=wg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,wave(p.getX(i),p.getZ(i),t,a));p.needsUpdate=true;wg.computeVertexNormals()}
  const boat=G(sea);mesh(cyl,std(0xd8453f),boat,0,.25,0,[1.3,.7,.62]);mesh(cyl,std(0xf6e2bd),boat,0,.6,0,[1.18,.06,.52]);mesh(cyl,std(0x7a4a2c),boat,0,1.9,0,[.06,2.7,.06])
  const sail=new T.Shape([new T.Vector2(.12,0),new T.Vector2(1.35,.1),new T.Vector2(.12,2.1)]),sailM=mesh(new T.ExtrudeGeometry(sail,{depth:.04,bevelEnabled:false}),std(0xfff6e4),boat,0,1,0)
  const cliff=G();mesh(new T.CylinderGeometry(3,4.4,8,9),std(0x5b4a94,{flatShading:true,roughness:1}),cliff,0,-4,0)
  const wolf=(x,c,ry)=>{const g=G(cliff),m=std(c,{flatShading:true}),l=std(0xd9dcf5,{flatShading:true});g.position.set(x,0,.6);g.rotation.y=ry
    mesh(ball,m,g,0,.75,-.25,[.55,.8,.6]).rotation.x=.35;mesh(ball,l,g,0,.95,.12,[.36,.55,.34]);[-1,1].forEach(k=>{mesh(cyl,m,g,k*.2,.4,.42,[.11,.85,.11]);mesh(ball,m,g,k*.45,.25,.05,[.22,.26,.4])});const tail=mesh(ball,m,g,.5,.3,-.75,[.18,.2,.6]);tail.rotation.y=.8
    const h=G(g);h.position.set(0,1.75,.2);mesh(ball,m,h,0,0,0,[.5,.44,.46]);[-1,1].forEach(k=>{mesh(cone,m,h,k*.28,.48,-.05,[.17,.46,.13]);mesh(ball,whiteM,h,k*.19,.1,.4,[.12,.14,.06]);mesh(ball,inkM,h,k*.17,.12,.46,[.06,.075,.03])})
    mesh(ball,l,h,0,-.13,.48,[.2,.16,.3]);mesh(ball,inkM,h,0,-.04,.76,[.08,.06,.05]);const jaw=mesh(ball,inkM,h,0,-.24,.56,[.1,.05,.14]);return {h,jaw}},wolves=[wolf(-1,0x7d84b8,.35),wolf(1,0x9a86c4,-.35)]
  mesh(pyr,std(0x3b2f73,{flatShading:true}),cliff,-6,-3,-12,[6,10,6]);mesh(pyr,std(0x33296a,{flatShading:true}),cliff,5,-4,-14,[7,10,6])

  const party=()=>{table.visible=true;at(K,-1.55,.15,-.75,.82,.35);at(L,1.5,.05,-1,.8,-.35)}
  // [start, centre colour, edge colour, rays, stars, tag, act(t,s)]
  const night=[0x5a35b8,0x120a3c,0,1],space0=[0x32206e,0x07041c,0,1]
  const SHOTS=[
    [0,...night,['LA LUNA SE CAE'],(t,s)=>{yard.visible=true;hole.visible=s>.5;hole.position.set(1.15,.02,.3)
      const b=s-.5,y=b<0?lerp(2.6,0,((s+.1)/.6)**3):max(0,1.1*sin(min(PI,b*6.5))*exp(-b*2)),k=b<0?-.16:.3*exp(-b*7)*cos(b*24);at(L,1.15,y,.3,1);L.g.rotation.z=b<0?.35-s*.7:.1*exp(-b*2)*sin(b*14)
      L.pose(t,{squash:-k,open:b<0?.9:b<1?.5:0,blink:b>0&&b<.35?1:0,look:[-.4,.1],brow:.12})
      const j=b>0&&b<.7?1.7*sin(b/.7*PI):0;at(K,-1.45,j,.7,.85,.35);K.pose(t,{look:b<0?[.8,1]:[1,-.1],open:b<.75?1:.35,brow:.16,squash:j?.12:undefined})
      dust.forEach(([m,a,r],i)=>{const v=clamp(b/.95);m.visible=b>0&&v<1;const d=1.2+2.3*r*(1-(1-v)**3);m.position.set(1.15+d*cos(a),.25+.7*v*r,.3+d*sin(a));m.scale.setScalar(.42*r*(1-v)*min(1,b*14+.1))})
      const q=b>0?.28*exp(-b*6):0,z=seg(s,1.2,2.5);look(q*sin(t*90),3+q*cos(t*77),lerp(15,12.6,z),-.05,lerp(1.95,1.5,z))}],
    [2.55,...night,0,(t,s)=>{yard.visible=true;at(K,0,0,.7,1,.25);K.pose(t,{look:[.8,.15],open:talk(t,'K'),smile:-1,sad:.8,brow:.1});look(lerp(1.1,.8,s),1.7,7.6,.1,1.05)}],
    [4.18,...night,0,(t,s)=>{yard.visible=true;hole.visible=true;hole.position.set(0,.02,0);at(L,0,0,0,1,-.2);const p=seg(t,5,5.4);L.pose(t,{look:[-.7,-.1],open:talk(t,'L'),brow:.04+.12*p,wink:t>5.9?1:0,tilt:.1*p});look(-.9,1.8,lerp(9.6,8.6,seg(s,0,1.8)),0,1.35)}],
    [6.42,...space0,['4.000 MILLONES','DE AÑOS MIRANDO'],(t,s)=>{space.visible=true;earth.rotation.y=-1+t*.12;at(L,.1,1.55,0,.95);L.pose(t,{look:[.3*sin(t*2),-1],smile:-1,sad:.9,brow:.08});look(0,2.6,lerp(14.8,13.4,s/2.4),0,2.1)}],
    [8.68,...space0,0,(t,s)=>{space.visible=true;earth.rotation.y=-1+t*.12;look(lerp(-1.4,.6,s/1.5),2.3,7.2,0,.2)}],
    [10.15,...space0,['0 INVITACIONES'],(t,s)=>{at(L,0,0,0,1);L.pose(t,{look:[0,-.9],smile:-1,sad:1,brow:.06,tilt:-.08});U.drift.value=s*.02;look(0,1.4,lerp(9.5,24,seg(s,0,2.4)),0,1.4)}],
    [12.5,0x7a3fc4,0x1c0f55,0,.8,0,(t,s)=>{yard.visible=true;party();const q=pop((t-13.7)*1.6);plates[1].scale.setScalar(max(q,.001));plates[1].position.y=1.1+.9*(1-ease((t-13.6)*3));const e=t>13.75
      K.pose(t,{look:[.8,e?-.1:-.6],open:0});L.pose(t,{look:[-.5,e?-.9:.1],open:t>13.9&&t<14.5?.6:0,sad:e?0:.6,smile:e?1:-1,brow:e?.15:.05});look(lerp(-.5,.4,s/2.5),3.9,lerp(14.8,13.8,s/2.5),0,1.25)}],
    [15.02,0xc44f9a,0x35116e,.6,.5,['CENARON'],(t)=>{yard.visible=true;party();const m=k=>.2+.45*abs(sin(t*13+k));K.pose(t,{look:[.3,-.7],open:m(0)});L.pose(t,{look:[-.3,-.8],open:m(1)});plates.forEach((p,i)=>p.rotation.z=.12*sin(t*20+i*2));look(0,3.9,12.9,0,1.15)}],
    [16.2,0xff5fa0,0x4a129a,1,.4,['BAILARON'],(t,s)=>{yard.visible=true;const a=.4+s*4.2,h=k=>.75*abs(sin(t*8+k));at(K,-1.5*cos(a),h(0),1.5*sin(a),.9);at(L,1.35*cos(a),h(1.2),-1.35*sin(a),.9);K.g.rotation.z=.25*sin(t*8);L.g.rotation.z=-.22*sin(t*8);K.pose(t,{open:.8,brow:.14});L.pose(t,{open:.7,brow:.14,look:[.2*sin(t*8),0]});look(1.4*sin(s*2),3,14.2,0,1.9)}],
    [17.25,0xffa04d,0x7a1d8f,.8,.3,0,(t,s)=>{yard.visible=true;const j=abs(sin(t*15))*.12;at(K,-1.4,j,1,1,.35);at(L,1.35,.12-j,.4,.92,-.35);K.g.rotation.z=.1+.05*sin(t*15);L.g.rotation.z=-.1-.05*sin(t*15);const o=.6+.4*sin(t*15);K.pose(t,{blink:.9,open:o,look:[.5,0],brow:.12});L.pose(t,{blink:.9,open:1-.5*o,look:[-.5,0],brow:.12});look(0,2.3,lerp(16,15.2,s/2),0,1.3)}],
    [19.32,0x24386e,0x060a22,0,.35,['SIN LUNA...'],(t)=>{sea.visible=true;const a=1-seg(t,19.9,21);waves(t,a);boat.position.set(0,wave(0,0,t,a)*.9,0);boat.rotation.set(.1*a*sin(t*2),.5,.2*a*sin(t*2.4)+(1-a)*.02);sailM.scale.z=1;look(-1,2.7,11,.2,1.5)}],
    [21.8,0x3a2f86,0x0a0730,0,.7,['¿AUUU...?'],(t,s)=>{cliff.visible=true;const q=seg(t,23,23.3);wolves.forEach(({h,jaw},i)=>{const k=i?-1:1,v=t<23?abs(sin(s*5+i*2)):.1;h.rotation.set(-.55*(1-q),k*.95*q,k*.08*q+.05*sin(t*5+i));jaw.scale.y=.05+.12*v;jaw.position.y=-.24-.07*v});look(0,1.8,lerp(10.6,9.4,s/2.5),0,1.15)}],
    [24.45,...night,0,(t,s)=>{yard.visible=true;at(L,0,0,0,1,-.15);L.pose(t,{look:t<25.7?[-.5,-.4]:[.2,1],open:talk(t,'L'),smile:-1,sad:1,brow:.06});look(-.7,1.7,lerp(9.6,8.5,s/1.6),0,1.35)}],
    [26.05,...night,['MUY SOLA'],(t,s)=>{yard.visible=true;at(K,-1.45,0,.7,.9,.55);at(L,1.25,0,0,.95,-.45);K.pose(t,{look:[1,.2],smile:-1,sad:1});L.pose(t,{look:t<27?[0,1]:[-.7,-.7],open:talk(t,'L'),smile:-1,sad:1});look(0,2.4,lerp(14.4,12.8,s/2.4),0,1.7)}],
    [28.55,0xb03fd0,0x2c0f7a,.6,.3,0,(t,s)=>{yard.visible=true;const p=seg(t,29.55,30.1),off=t>29.75;at(K,0,0,.7,1);K.pose(t,{look:[off?.2:.5,1],open:off?0:.3*(1-p),brow:.14,bare:off,squash:off?.09*exp(-(t-29.75)*5)*cos((t-29.75)*22):-.1*p})
      if(off){const v=t-29.75;gift.visible=true;gift.position.set(.45-.45*ease(v*1.5),2.55+.45*pop(v*1.3),1.2);gift.rotation.set(0,0,v*7*exp(-v));gift.scale.setScalar(1+.75*pop(v*1.5))}look(lerp(-.8,.3,s/2.4),1.9,lerp(10,9,s/2.4),0,1.05)}],
    [31.05,0x7a4fe0,0x1a0c55,.5,.7,0,(t,s)=>{yard.visible=true;const p=seg(t,31.2,32.3);at(K,-1.5,.15*abs(sin(s*6)),.7,.9,.5);at(L,1.25,0,0,.95,-.4);K.pose(t,{look:[1,.3],open:talk(t,'K'),bare:true,brow:.12});L.pose(t,{look:[lerp(-.9,.3,p),lerp(.3,.9,p)],open:p<1?.55:0,brow:.18});gift.visible=true;gift.scale.setScalar(1.5);gift.position.set(lerp(-1.1,1.5,p),lerp(2.4,3.5,p)+.9*sin(PI*p),1.2);gift.rotation.set(0,.4*sin(t*4),t*1.5);look(0,2.5,13.4,0,1.95)}],
    [32.95,...night,0,(t,s)=>{yard.visible=true;const e=seg(s,.05,2.2),y=5.2*e;at(L,1.1-.5*e,y,-1*e,.95);L.pose(t,{look:[-.6,-.8*e],brow:.12});at(K,-1.4,0,.8,.9,.35);K.pose(t,{look:[.6,.3+.7*e],bare:true,brow:.1});const a=s*3;gift.visible=true;gift.scale.setScalar(1.3);gift.position.set(L.g.position.x+2*cos(a),y+1.6+.5*sin(a),L.g.position.z+1.7*sin(a));gift.rotation.set(0,0,s);look(0,2.6+.35*y,14.5,0,1.9+.55*y)}],
    [35,0x4a3ab0,0x0a0630,0,1,0,(t,s)=>{sea.visible=true;boat.position.set(-1.8,wave(-1.8,-2,t,.7),-2);boat.rotation.set(0,.5,.12*sin(t*2.4));waves(t,.7);const y=4.1;at(L,-.35,y,-3,1);L.pose(t,{look:[.9,.3],brow:.1,tilt:-.08});gift.visible=true;gift.scale.setScalar(1.7+.15*sin(t*8));gift.position.set(1.75,y+2.2,-1.6);gift.rotation.set(0,0,.25*sin(t*3));look(0,3.4,lerp(16,14,s/2),0,3.5)}],
    [37,...night,0,(t,s)=>{yard.visible=true;const f=clamp((t-39.45)/.55),y=5+.35*sin(min(1,f*2.2)*PI)*(f>0)-2.1*max(0,f-.45)**1.5;at(L,1,y,-2.2,1.05);L.pose(t,{look:f?[0,-1]:[-.6,-.9],wink:t>38.7&&t<39.15?1:0,open:f?.8:0,brow:.12});gift.visible=true;gift.scale.setScalar(1.3+.2*sin(t*9));gift.position.set(-1.15,7.3,-1.8);gift.rotation.set(0,0,.25*sin(t*3))
      const v=t-38.65,j=v>0&&!f?.75*abs(sin(v*7)):0;at(K,-.75,j,1,1,v>0&&v<.75?0:.2);K.pose(t,{look:v>0&&v<.75?[.1,.1]:[.5,1],open:v>0&&v<.75?.7:f?.6:0,bare:true,brow:.13});look(0,3,17,0,3.05)}]]

  const caps=[];for(const [w,a,b,k] of WORDS){const l=caps.at(-1),txt=w.replace(/[.,:]+$/,'');if(!l||l.end||l.w.length>2||l.w.map(x=>x[0]).join(' ').length+txt.length>15)caps.push({w:[],end:0,k});const c=caps.at(-1);c.w.push([txt,a,b]);c.end=/[.,:!?]$/.test(w)}
  const font=(s,w=900)=>X.font=`${w} ${s}px Inter`,stroke=(s,x,y,f,lw)=>{X.lineJoin='round';X.lineWidth=lw;X.strokeStyle='#160a30';X.strokeText(s,x,y);X.fillStyle=f;X.fillText(s,x,y)}
  const drawUI=(t,s,i,tag)=>{
    X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);X.scale(u,u);X.textBaseline='middle'
    if(tag){const [big,small]=tag;let fs=124;font(fs);const m=X.measureText(big).width;if(m>800)fs*=800/m;font(fs);const w=X.measureText(big).width+90
      const q=i?pop(s*1.6+.05):1;X.save();X.translate(540,300);X.rotate(-.045);X.scale(q,q);X.textAlign='center'
      X.fillStyle='#160a3099';X.beginPath();X.roundRect(-w/2+8,-84+14,w,168,34);X.fill();X.fillStyle='#ffcf33';X.beginPath();X.roundRect(-w/2,-84,w,168,34);X.fill()
      X.fillStyle='#b01038';X.fillText(big,0,8);if(small){font(54);stroke(small,0,138,'#fff',16)}X.restore()}
    const c=caps.findLast(c=>c.w[0][1]-.06<=t);if(c&&t<c.w.at(-1)[2]+.3){font(98);X.textAlign='left';const gap=26,ws=c.w.map(x=>X.measureText(x[0]).width),tw=ws.reduce((a,b)=>a+b)+gap*(ws.length-1),k=min(1,900/tw)*(.8+.2*pop((t-c.w[0][1]+.06)*2.2))
      X.save();X.translate(540,1450);X.scale(k,k);let x=-tw/2;c.w.forEach((w,j)=>{const on=t>=w[1]-.04&&(j==c.w.length-1||t<c.w[j+1][1]-.04);stroke(w[0],x,0,on?(c.k=='L'?'#8fe9ff':'#ffd83d'):'#fff',26);x+=ws[j]+gap});X.restore()}
    const fl=i&&s<.13?.5*(1-s/.13):0;if(fl){X.fillStyle=`rgba(255,250,235,${fl})`;X.fillRect(0,0,1080,1920)}
    ct.needsUpdate=true}
  const draw=t=>{
    const i=SHOTS.findLastIndex(s=>s[0]<=t),[t0,a,b,rays,stars,tag,act]=SHOTS[i],s=t-t0
    for(const o of [yard,space,sea,cliff,hole,table,gift,K.g,L.g])o.visible=false
    dust.forEach(d=>d[0].visible=false);plates.forEach(p=>{p.scale.setScalar(1);p.position.y=1.1;p.rotation.z=0})
    U.t.value=t;U.a.value.set(a);U.b.value.set(b);U.rays.value=rays;U.stars.value=stars;U.drift.value=0
    bulbs.forEach((m,k)=>m.material.emissiveIntensity=1+1.2*(sin(t*(rays>.7?14:4)+k*1.7)>0));flame.scale.y=.14+.03*sin(t*23)
    bursts.forEach((g,k)=>{const v=(t*1.1+k*.37)%1;g.children.forEach((m,j)=>{const q=j*2.4,z=1-2*(j+.5)/16,r=.75*(1-(1-v)**3),h=sqrt(1-z*z);m.position.set(r*h*cos(q),r*z-.2*v*v,r*h*sin(q));m.scale.setScalar(.055*(1-v*v))})})
    act(t,s);cam.fov=38+(i?6*exp(-s*9):0);cam.updateProjectionMatrix();L.halo.quaternion.copy(L.g.quaternion).invert().multiply(cam.quaternion)
    sun.position.set(-6,11,9)
    drawUI(t,s,i,tag);R.clear();R.render(bg,ortho);R.clearDepth();R.render(S,cam);R.render(ui,ortho)}
  return {draw,gl:R.getContext()}
}
