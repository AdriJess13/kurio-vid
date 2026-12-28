import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,round,pow,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a))
const pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u)
let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const WORDS=`Si 0.00 0.16|doblas 0.21 0.50|un 0.59 0.64|papel 0.70 0.99|cuarenta 1.06 1.39|y 1.43 1.45|dos 1.49 1.62|veces... 1.68 2.30|¡llegas 2.44 2.90|a 2.97 3.00|la 3.04 3.10|Luna! 3.13 3.71|Y 3.98 4.08|no 4.19 4.33|es 4.39 4.46|broma: 4.52 5.10|son 5.24 5.53|matemáticas. 5.60 6.56|Una 6.83 7.09|hoja 7.13 7.37|mide 7.44 7.65|una 7.72 7.85|décima 7.89 8.26|de 8.29 8.35|milímetro, 8.39 9.10|y 9.27 9.35|con 9.44 9.58|cada 9.65 9.86|doblez, 9.90 10.47|el 10.61 10.76|grosor 10.81 11.19|se 11.27 11.37|duplica. 11.41 12.11|Con 12.42 12.63|diez 12.68 12.86|dobleces, 12.90 13.47|ya 13.51 13.61|mide 13.66 13.87|diez 13.94 14.20|centímetros. 14.26 15.14|Con 15.28 15.45|veintitrés, 15.51 16.28|supera 16.39 16.82|al 16.86 16.92|edificio 16.97 17.50|más 17.55 17.80|alto 17.89 18.15|del 18.20 18.31|mundo. 18.36 18.92|Con 19.16 19.34|veintisiete, 19.39 20.23|deja 20.32 20.62|atrás 20.64 20.96|el 21.03 21.08|Everest. 21.13 21.76|Con 22.12 22.30|treinta, 22.35 22.94|¡sale 22.98 23.38|al 23.43 23.50|espacio! 23.56 24.28|Y 24.44 24.53|con 24.65 24.80|cuarenta 24.86 25.24|y 25.27 25.30|dos... 25.34 25.82|¡cuatrocientos 26.05 26.93|cuarenta 26.99 27.36|mil 27.41 27.55|kilómetros! 27.61 28.41|Te 28.77 28.90|pasas 28.95 29.35|de 29.40 29.45|la 29.50 29.56|Luna. 29.61 30.13|¿El 30.36 30.58|problema? 30.64 31.42|Que 31.65 31.78|nadie 31.83 32.15|puede. 32.18 32.75|Una 33.06 33.29|estudiante 33.31 33.87|hizo 33.89 34.18|historia... 34.21 34.96|¡con 35.19 35.48|solo 35.55 35.79|doce! 35.84 36.32|¿Cuántos 36.48 37.02|consigues 37.08 37.51|tú? 37.56 37.87|¡Dímelo 37.99 38.51|en 38.53 38.58|los 38.63 38.74|comentarios! 38.79 39.75`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2]]})
const YEL=0xffcf33,INK=0x1c1035
const nf=(x,d=0)=>x.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'})
const metres=m=>m<.01?nf(m*1000,1)+' mm':m<1?nf(m*100,1)+' cm':m<1000?nf(m)+' m':nf(m/1000,m<1e5?1:0)+' km'
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.55,...o})
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const tex=(w,h,f,rep)=>{const c=new OffscreenCanvas(w,h);f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const ball=new T.SphereGeometry(1,40,28),box=new T.BoxGeometry(1,1,1),flat=c=>new T.MeshBasicMaterial({color:c,toneMapped:false})
const inkM=flat(INK),whiteM=flat(0xffffff)

function face(p,z,s=1){
  const g=new T.Group();g.position.z=z;g.scale.setScalar(s);p.add(g)
  const eyes=[-1,1].map(k=>{
    const e=new T.Group();e.position.set(k*.36,.12,-.03);e.rotation.y=k*.3;g.add(e)
    mesh(ball,inkM,e).scale.set(.32,.36,.07);mesh(ball,whiteM,e,0,0,.03).scale.set(.275,.315,.07)
    const q=new T.Group();e.add(q);mesh(ball,inkM,q,0,0,.075).scale.set(.15,.17,.04);mesh(ball,whiteM,q,-.05,.07,.115).scale.set(.055,.055,.02)
    const c=mesh(ball,flat(0xff8f6b),g,k*.62,-.24,-.14);c.scale.set(.13,.08,.04);c.rotation.y=k*.6
    return {e,q}})
  const mouth=mesh(ball,inkM,g,0,-.38,0),tongue=mesh(ball,flat(0xff5a78),g,0,-.43,.03)
  return ({look=[0,0],open=.5,blink=0})=>{
    for(const {e,q} of eyes){e.scale.y=1-.9*blink;q.position.set(look[0]*.1,look[1]*.12,0)}
    mouth.scale.set(.1+.05*open,.03+.14*open,.05);tongue.scale.set(.06,.07*open,.04)}
}
function kurio(p){
  const g=new T.Group(),b=new T.Group();p.add(g);g.add(b);b.position.y=.86
  mesh(ball,std(YEL,{roughness:.32}),b).scale.set(1,.86,.88)
  const hull=mesh(ball,new T.MeshBasicMaterial({color:INK,side:T.BackSide}),b);hull.scale.set(1.055,.915,.93);hull.castShadow=false
  const set=face(b,.86)
  const brows=[-1,1].map(k=>{const m=mesh(new T.TorusGeometry(.2,.028,8,20,2),inkM,b,k*.36,.36,.7);m.rotation.set(-.4,k*.35,PI/2-1);return m})
  const ant=new T.Group();ant.position.set(.12,.8,0);b.add(ant)
  mesh(new T.CylinderGeometry(.045,.045,.55),inkM,ant,0,.27,0)
  const sh=new T.Shape();for(let i=0;i<8;i++){const r=i%2?.09:.3,a=i*PI/4;sh.lineTo(r*sin(a),r*cos(a))}
  const sg=new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false}),star=new T.Group();star.position.y=.68;ant.add(star)
  const s0=mesh(sg,inkM,star,0,0,-.05);s0.scale.set(1.5,1.5,1);mesh(sg,flat(0xffe94a),star,0,0,.02)
  return {g,b,pose(t,o={}){
    const sq=o.squash??.03*sin(t*9);b.scale.set(1-sq,1+sq,1-sq)
    ant.rotation.z=-.28+.14*sin(t*7);star.rotation.z=.3*sin(t*3)
    brows.forEach((m,i)=>{m.position.y=.38+(o.brow??.05);m.rotation.z=PI/2-1+(i?-1:1)*(o.sad??0)*.35})
    set({blink:((t+1.2)%2.7)<.12?1:0,...o})}}
}
const paperTex=tex(256,256,c=>{c.fillStyle='#fff6e2';c.fillRect(0,0,256,256);for(let i=0;i<16;i++){c.fillStyle=i%2?'#dccba8':'#efe1c4';c.fillRect(0,i*16+11,256,4)}},1)
const paperTop=std(0xfff8ea,{roughness:.8})
function tower(p,w,d=w){
  const tx=paperTex.clone();const s=std(0xffffff,{map:tx,roughness:.8,emissive:0xffe9c0,emissiveIntensity:.12})
  const m=mesh(box,[s,s,paperTop,paperTop,s,s],p);m.scale.set(w,1,d)
  return h=>{h=max(h,1e-3);m.scale.y=h;m.position.y=h/2;tx.repeat.set(1,h/w*.6)}
}
const NOISE=`float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}`
const planet=(p,r,moon,freq,x=0,y=0,z=0)=>{
  const m=mesh(new T.SphereGeometry(r,96,64),new T.ShaderMaterial({uniforms:{F:{value:freq}},toneMapped:false,
    vertexShader:'varying vec3 P,N,V;void main(){P=normalize(position);N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);V=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 P,N,V;uniform float F;${NOISE}void main(){vec3 c;float l=max(0.,dot(normalize(N),normalize(vec3(-.5,.65,.75))));float rim=pow(1.-max(0.,dot(normalize(N),V)),3.);
    ${moon?`float k=fbm(P*F);c=mix(vec3(.62,.6,.7),vec3(.96,.93,.9),smoothstep(.3,.62,k));
    for(int i=0;i<3;i++){float s=F*(1.+float(i)*.9);vec3 q=P*s,g=floor(q);float d=length(fract(q)-.5-.2*(h(g)-.5));float R=.16+.2*h(g+3.);c*=1.-.2*smoothstep(R,R-.06,d)*step(.45,h(g+9.));c+=.07*smoothstep(.05,0.,abs(d-R-.02))*step(.45,h(g+9.));}
    c*=.38+.75*l;c+=rim*vec3(.35,.3,.5);`:`float k=fbm(P*F+3.);c=mix(vec3(.05,.3,.75),vec3(.1,.55,.9),smoothstep(.3,.5,k));c=mix(c,mix(vec3(.25,.7,.3),vec3(.75,.68,.4),smoothstep(.55,.7,k)),smoothstep(.5,.515,k));
    c=mix(c,vec3(1),.9*smoothstep(.52,.66,fbm(P*F*1.7+vec3(20.,4.,9.))));c*=.35+.85*l;c+=rim*vec3(.3,.65,1.)*1.1;`}
    gl_FragColor=vec4(pow(c,vec3(.95)),1.);}`}),p,x,y,z);m.castShadow=false;return m}

window.initFilm=async(W,H)=>{
  await Promise.all(['900 80px Inter','800 40px Inter'].map(f=>document.fonts.load(f)))
  const R=new T.WebGLRenderer({antialias:true});R.setSize(W,H,false);document.body.append(R.domElement)
  R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=.95
  const S=new T.Scene(),cam=new T.PerspectiveCamera(38,W/H,.05,400)
  S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.55
  const sun=new T.DirectionalLight(0xfff0dc,2.6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;S.add(sun,sun.target)
  const back=new T.DirectionalLight(0xb27bff,1.4);back.position.set(4,3,-6);S.add(back)
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),layer=m=>{const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);return s}
  const U={t:{value:0},a:{value:new T.Color()},b:{value:new T.Color()},rays:{value:0},stars:{value:0},drift:{value:0},cy:{value:.5}}
  const bg=layer(new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform float t,rays,stars,drift,cy;uniform vec3 a,b;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    void main(){vec2 p=(v-vec2(.5,cy))*vec2(1.,1.78);float d=length(p);vec3 c=mix(a,b,smoothstep(0.,1.05,d));
    float k=sin(atan(p.y,p.x)*14.+t*.5);c*=1.+rays*.16*smoothstep(-.12,.12,k)*smoothstep(.02,.3,d);
    for(int i=0;i<3;i++){float s=14.+float(i)*11.;vec2 q=(v*vec2(1.,1.78)+vec2(0.,drift/(1.+float(i))))*s,g=floor(q);float r=h(g+float(i)*31.);vec2 o=fract(q)-.5-.6*(vec2(h(g+3.),h(g+7.))-.5);
    c+=stars*step(.72,r)*smoothstep(.11,0.,length(o))*(.55+.45*sin(t*3.+r*90.));}
    c+=(h(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`}))
  const C=new OffscreenCanvas(W,H),X=C.getContext('2d'),ct=new T.CanvasTexture(C);ct.colorSpace=T.NoColorSpace;ct.generateMipmaps=false;ct.minFilter=T.LinearFilter;ct.premultiplyAlpha=true
  const ui=layer(new T.ShaderMaterial({uniforms:{m:{value:ct}},transparent:true,depthTest:false,premultipliedAlpha:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D m;void main(){gl_FragColor=texture2D(m,v);}'}))
  const u=W/1080,K=kurio(S),wait=(p,q)=>{K.g.position.set(...p);K.g.scale.setScalar(q)}
  const look=(x,y,z,tx,ty,tz)=>{cam.position.set(x,y,z);cam.lookAt(tx,ty,tz)}
  const G=()=>{const g=new T.Group();S.add(g);return g}

  const sheetG=G(),sheetM=std(0xfff6e4,{roughness:.8}),half=[0,1].map(()=>mesh(box,sheetM,sheetG)),hinge=new T.Group();sheetG.add(hinge);hinge.add(half[1])
  const lineM=std(0x9db7e8,{roughness:.9}),lines=[...Array(9)].map(()=>mesh(box,lineM,sheetG))
  const floorM=mesh(new T.CylinderGeometry(3.6,3.6,.3,72),std(0x7a3bd0,{roughness:.6}),sheetG,0,-.15,0)
  // folds 0..n: the moving half swings 180 degrees about the fold line on the top face
  const fold=(f,th0)=>{const k=floor(f),p=f-k,x=3.3/2**floor(k/2),z=4.4/2**floor((k+1)/2),th=th0*2**k,ax=k%2
    const a=p*PI,L=ax?x:z,c=lerp(0,L/4,p)
    half[0].scale.set(ax?x/2:x,th,ax?z:z/2);half[1].scale.copy(half[0].scale)
    half[0].position.set(ax?-L/4+c:0,th/2,ax?0:-L/4+c);hinge.position.set(ax?c:0,th,ax?0:c)
    half[1].position.set(ax?L/4:0,-th/2,ax?0:L/4);hinge.rotation.set(ax?0:-a,0,ax?a:0)
    lines.forEach((m,i)=>{m.visible=f<.001;m.scale.set(2.6,.004,.035);m.position.set(0,th+.002,-1.7+i*.42)});return th*(1+(p>.5?1:0))}

  const deskG=G();mesh(new T.CylinderGeometry(3.4,3.4,.3,72),std(0x2f9e8f),deskG,0,-.15,0)
  const deskT=tower(deskG,1.5),ruler=mesh(box,[0,0,0,0,1,0].map(i=>i?std(0xffffff,{map:tex(256,1024,c=>{c.fillStyle='#ffd23f';c.fillRect(0,0,256,1024);c.fillStyle='#3a1050';c.font='900 64px Inter';for(let i=0;i<=24;i++){const y=1000-i*40;c.fillRect(0,y-3,i%2?56:100,6);if(i%2==0&&i>0)c.fillText(i/2,124,y+23)}})}):std(0xe0a81e)),deskG,1.45,1.8,0)
  ruler.scale.set(.75,3.6,.1);deskT(1)

  const cityG=G();mesh(new T.CylinderGeometry(14,14,.4,80),std(0x4b3a7c),cityG,0,-.2,0)
  const wins=[0x5866c9,0x7a55c4,0xc0578f,0x3f86c4].map(col=>{const t=tex(128,256,c=>{c.fillStyle='#'+col.toString(16);c.fillRect(0,0,128,256);for(let y=0;y<12;y++)for(let x=0;x<5;x++){c.fillStyle=rnd()<.6?'#ffe59a':'#2b2358';c.fillRect(10+x*23,10+y*20,15,12)}});return std(0xffffff,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35})})
  for(let i=0;i<90;i++){const a=rnd()*TAU,r=2.6+rnd()*9.5,h=.7+rnd()*2.6*(1-r/18),x=r*cos(a),z=r*sin(a);if(z>3.5&&abs(x)<3)continue;const w=.7+rnd()*.5;mesh(box,wins[i%4],cityG,x,h/2,z).scale.set(w,h,w)}
  const steel=std(0x9fd4ee,{metalness:.55,roughness:.25});[[.75,2.4],[.6,4.2],[.45,5.8],[.3,7],[.14,7.7],[.045,8.28]].forEach(([r,h])=>{for(let k=0;k<3;k++)mesh(new T.CylinderGeometry(r*.55,r*.62,h-k*r*.9,20),steel,cityG,1.75+r*.55*cos(k*TAU/3),(h-k*r*.9)/2,r*.55*sin(k*TAU/3))})
  const cityT=tower(cityG,1.05)

  const hillG=G(),peak=(x,z,h,r)=>{const g=new T.ConeGeometry(r,h,72,40,true),p=g.attributes.position,c=[],n=new T.Vector3()
    for(let i=0;i<p.count;i++){n.fromBufferAttribute(p,i);const a=Math.atan2(n.z,n.x),v=(n.y+h/2)/h,j=(1-v)*r*(.13*sin(a*5+x)+.09*sin(a*11+v*9)+.05*sin(a*23+v*21));n.x+=j*cos(a);n.z+=j*sin(a);n.y+=.22*sin(a*7+v*30)*(1-v)*v*4;p.setXYZ(i,n.x,n.y,n.z)
      const s=v+.07*sin(a*9)+.05*sin(a*17+2)>.56;c.push(...(s?[.95,.97,1]:[.2+.1*v,.2+.08*v,.36+.1*v]))}
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}),hillG,x,h/2,z)}
  peak(3.3,-5,8.85,5.4);peak(-5.2,-6,6.4,4.6);peak(8.5,-8,6.9,5);peak(-1,-11,7.2,6)
  mesh(new T.CylinderGeometry(30,30,.4,60),std(0x5a7fb8),hillG,0,-.2,0)
  const puff=(p,x,y,z,s)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);for(let i=0;i<5;i++){const m=mesh(ball,cloudM,g,(i-2)*.55,.18*sin(i*2),.2*cos(i*3));m.scale.setScalar(.75-.14*abs(i-2));m.castShadow=false}g.scale.setScalar(s);return g}
  const cloudM=std(0xffffff,{roughness:1,emissive:0xcfd8ff,emissiveIntensity:.35}),clouds=[[-2.6,3.4,1,.8],[3.4,5.2,1.6,.7],[-3.4,7.4,-1,.9],[2.7,10.4,-.5,.6],[-2.2,11.8,-2,.55]].map(a=>puff(hillG,...a))
  const hillT=tower(hillG,1.1)

  const orbG=G();planet(orbG,30,0,7,0,-30,0);const orbT=tower(orbG,1);const sat=new T.Group();orbG.add(sat)
  mesh(box,std(0xf2c14e,{metalness:.6,roughness:.3}),sat).scale.set(.5,.6,.5);[-1,1].forEach(k=>mesh(box,std(0x2c55c9,{metalness:.4,roughness:.25}),sat,k*.95,0,0).scale.set(1.2,.5,.04))

  const moonG=G(),MOON=22,earth=planet(moonG,2.4,0,2.6,0,-2.35,0),moon=new T.Group();moon.position.set(2,MOON,-2.7);moonG.add(moon);planet(moon,1.9,1,2.4)
  const moonFace=face(moon,1.86,1.25),moonT=tower(moonG,.62)

  const camUp=(top,o)=>look(o.x,top+o.y,o.z,o.tx,top+o.ty,0)
  // [start, centre colour, edge colour, rays, stars, tag(t,s) -> [big,small], act(t,s,d)]
  const purple=[0xb03fd0,0x2c0f7a,1,0],space=[0x32206e,0x07041c,.35,1]
  const SHOTS=[
    [0,...space,(t)=>t<3.95?['42 DOBLECES','¿HASTA DÓNDE LLEGA?']:0,(t,s)=>{moonG.visible=true;const h=lerp(2.2,20.6,seg(s,.1,3));moonT(h);wait([0,h,0],.95)
      K.pose(t,{look:[.5,1],open:s>2.3?1:.55,brow:.12});camUp(h,{x:-1.2,y:lerp(1.4,-.6,seg(s,0,3)),z:lerp(6.6,11,seg(s,.2,3)),ty:lerp(.5,1.2,seg(s,1.5,3)),tx:lerp(0,.95,seg(s,1.8,3))})
      moonFace({look:[-.7,-.8],open:.35});U.drift.value=h*.12}],
    [3.95,...purple,(t)=>t<6.8?0:t<9.4?['0,1 mm','UNA HOJA DE PAPEL']:[metres(1e-4*2**floor(clamp((t-9.4)/.55,0,5)+.35)),'DOBLEZ '+floor(clamp((t-9.4)/.55,0,5)+.35)],(t,s)=>{sheetG.visible=true
      const q=clamp((t-9.4)/.55,0,5),f=floor(q)+ease((q%1)*1.35),z=seg(t,9.4,12.1);fold(f,.02);wait([-1.75,0,-1.9],.95)
      K.pose(t,{look:[.6,-.5],open:t<6.6?.4+.3*sin(t*14):.3+.3*z});K.g.rotation.y=.35;look(lerp(1.5,2.1,s/8),lerp(6.2,3.9,z),lerp(8.8,5.9,z),lerp(-.1,-.35,z),lerp(.1,.7,z),lerp(-.1,-.4,z))}],
    [12.3,0x35c4a8,0x0b3f66,1,0,(t,s)=>{const m=lerp(5,10,seg(s,.1,1.2));return [metres(1e-4*2**m),'DOBLEZ '+round(m)]},(t,s)=>{deskG.visible=true;const h=.045+1.62*(2**lerp(-5,0,seg(s,.1,1.2)));deskT(h);wait([0,h,0],.78)
      K.pose(t,{look:[.7,-.5],open:.7,brow:.12});look(lerp(-1.6,-.5,s/3),2.9,7.4,.35,1.55,0)}],
    [15.2,0xff8a5c,0x5b1f8f,.7,0,(t,s)=>{const m=lerp(17,23,seg(s,.1,2.3));return [metres(1e-4*2**m),'DOBLEZ '+floor(m+.01)]},(t,s)=>{cityG.visible=true;const h=8.39*2**lerp(-6,0,seg(s,.1,2.3)),e=h/8.39;cityT(h);wait([0,h,0],.85)
      K.pose(t,{look:[.8,lerp(1,-.4,e)],open:.4+.5*e,brow:.1});look(lerp(-3.4,-1.6,e),lerp(2.4,9.6,e),lerp(11.5,12.5,e),lerp(.6,.8,e),lerp(2.8,7.5,e),0)}],
    [19,0x9fd8ff,0x2b62c9,.35,0,(t,s)=>{const m=lerp(23,27,seg(s,0,2));return [metres(1e-4*2**m),'DOBLEZ '+floor(m+.01)]},(t,s)=>{hillG.visible=true;const h=13.4*2**lerp(-4,0,seg(s,0,2)),e=h/13.4;hillT(h);wait([0,h,0],.95)
      clouds.forEach((c,i)=>{const o=(i%2?-1:1)*.25*s;c.position.x+=o-(c.userData.o??0);c.userData.o=o})
      K.pose(t,{look:[.7,-.9],open:.7});look(-2.6,lerp(3.2,13.4,e),lerp(12.5,16.5,e),1.1,lerp(3,10.7,e),0)}],
    [21.95,0x3d6fe0,0x090526,.2,1,(t,s)=>{const m=lerp(27,30,seg(s,0,1.6));return [metres(1e-4*2**m),'DOBLEZ '+floor(m+.01)]},(t,s)=>{orbG.visible=true;const e=seg(s,0,1.7),h=lerp(1,7.2,e);orbT(h);wait([0,h,0],.95)
      K.pose(t,{look:[.3+.5*sin(s*2),.3],open:.9,brow:.14});sat.position.set(lerp(4.6,-3.8,s/2.5),h+2.9,-1.6);sat.rotation.set(.4,s*.7,.35);U.cy.value=.18;U.drift.value=h*.05;look(-2,h+2.4,11.5,.1,h-.7,0)}],
    [24.35,...space,(t,s)=>{const h=mh(t);return [nf(h/MOON*384400)+' km','DOBLEZ '+floor(max(30,42+Math.log2(h/25.17))+.01)]},(t,s)=>{moonG.visible=true;const h=mh(t);moonT(h);wait([0,h,0],.95)
      const e=seg(t,24.5,25.9),l=clamp((h-MOON)/1.5,-1,1);K.pose(t,{look:[.9,-l*.8],open:.8,brow:.14});moonFace({look:[-.9,l],open:.3+.7*seg(t,27,28.3)});U.drift.value=h*.12
      look(lerp(-2.5,-1.4,e),h+lerp(3,-.6,e),lerp(7,12.2,e),lerp(0,.95,e),h-lerp(0,.9,seg(t,28,29.6)),0)}],
    [30.2,0xe04f7a,0x3a0f6e,1,0,(t)=>t>33.2&&t<36.4?['12 DOBLECES','BRITNEY GALLIVAN, 2002']:0,(t,s)=>{sheetG.visible=true;const p=s<.9?s/.9*6:6+.33*abs(sin((s-.9)*4.2))*(s<3?1:0),k=s<.9?floor(p)+ease((p%1)*1.3):p,sh=s>.9&&s<3?.03*sin(s*70):0
      sheetG.scale.setScalar(2.4);fold(k,.012);half.forEach(m=>m.position.x+=sh/2);wait([-1.55,0,.5],.8);const hop=s>3?abs(sin((s-3)*7))*.35*clamp(6.2-s):0;K.g.position.y=hop
      K.pose(t,{look:s<3?[.8,-.6]:[.2,.4],open:s<3?.15:.9,sad:s<3?1:0,brow:s<3?0:.14});K.g.rotation.y=.3;look(.7,lerp(4.6,3,seg(s,.2,1)),lerp(9.5,8,seg(s,.2,1.6)),lerp(-.2,-.6,seg(s,.2,1)),.8,0)}],
    [36.42,...purple,(t,s)=>['TÚ: '+(s<2.3?1+floor(s*7)%9:'¿?'),'¿CUÁNTOS DOBLECES?'],(t,s)=>{sheetG.visible=true;half.forEach(m=>m.visible=false);lines.forEach(m=>m.visible=false)
      wait([0,abs(sin(s*5.2))*.4*exp(-s*.35),0],1.1);K.pose(t,{look:[.15*sin(s*2),.15],open:.3+.6*abs(sin(s*11))*(s<3.4?1:0),brow:.1,squash:.05*sin(s*10.4)});look(.5*sin(s*.8),2,7.6,0,.85,0)}]]
  const mh=t=>t<26.3?lerp(1.2,19.5,seg(t,24.5,26.4)):lerp(lerp(1.2,19.5,seg(26.3,24.5,26.4)),25.17,seg(t,26.3,29.4))

  const caps=[];for(const [w,a,b] of WORDS){const l=caps.at(-1),txt=w.replace(/[.,:]+$/,'');if(!l||l.end||l.w.length>2||l.w.map(x=>x[0]).join(' ').length+txt.length>15)caps.push({w:[],end:0});const c=caps.at(-1);c.w.push([txt,a,b]);c.end=/[.,:!?]$/.test(w)}
  const font=(s,w=900)=>X.font=`${w} ${s}px Inter`,stroke=(s,x,y,f,lw)=>{X.lineJoin='round';X.lineWidth=lw;X.strokeStyle='#160a30';X.strokeText(s,x,y);X.fillStyle=f;X.fillText(s,x,y)}
  const drawUI=(t,s,i,tag)=>{
    X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);X.scale(u,u);X.textBaseline='middle'
    if(tag){const [big,small]=tag;let fs=132;font(fs);const m=X.measureText(big).width;if(m>800)fs*=800/m;font(fs);const w=X.measureText(big).width+90
      const born=tagBorn(i),q=pop((t-born)*1.6);X.save();X.translate(540,300);X.rotate(-.045);X.scale(q,q);X.textAlign='center'
      X.fillStyle='#160a3099';X.beginPath();X.roundRect(-w/2+8,-88+14,w,176,34);X.fill();X.fillStyle='#ffcf33';X.beginPath();X.roundRect(-w/2,-88,w,176,34);X.fill()
      X.fillStyle='#b01038';X.fillText(big,0,8);font(50);stroke(small,0,140,'#fff',16);X.restore()}
    let c=caps.findLast(c=>c.w[0][1]-.06<=t);if(c&&t<c.w.at(-1)[2]+.45){font(98);X.textAlign='left';const gap=26,ws=c.w.map(x=>X.measureText(x[0]).width),tw=ws.reduce((a,b)=>a+b)+gap*(ws.length-1),k=min(1,900/tw)*(.8+.2*pop((t-c.w[0][1]+.06)*2.2))
      X.save();X.translate(540,1450);X.scale(k,k);let x=-tw/2;c.w.forEach((w,j)=>{const on=t>=w[1]-.04&&(j==c.w.length-1||t<c.w[j+1][1]-.04);stroke(w[0],x,0,on?'#ffd83d':'#fff',26);x+=ws[j]+gap});X.restore()}
    const fl=i&&s<.16?.75*(1-s/.16):0;if(fl){X.fillStyle=`rgba(255,250,235,${fl})`;X.fillRect(0,0,1080,1920)}
    ct.needsUpdate=true}
  const tagBorn=i=>[.05,6.8,12.3,15.2,19,21.95,24.35,33.2,36.42][i]
  const groups=[sheetG,deskG,cityG,hillG,orbG,moonG]
  const draw=t=>{
    const i=SHOTS.findLastIndex(s=>s[0]<=t),[t0,a,b,rays,stars,tag,act]=SHOTS[i],s=t-t0
    groups.forEach(g=>g.visible=false);half.forEach(m=>m.visible=true);sheetG.scale.setScalar(1);K.g.rotation.set(0,0,0)
    U.t.value=t;U.a.value.set(a);U.b.value.set(b);U.rays.value=rays;U.stars.value=stars;U.drift.value=0;U.cy.value=.5
    act(t,s);cam.fov=38+(i?9*exp(-s*9):0);cam.setViewOffset(W,H,0,-.1*H,W,H)
    const f=K.g.position;sun.target.position.copy(f);sun.position.set(f.x-5,f.y+9,f.z+7);Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-9,near:.5,far:40});sun.shadow.camera.updateProjectionMatrix()
    drawUI(t,s,i,tag(t,s));R.clear();R.render(bg,ortho);R.clearDepth();R.render(S,cam);R.render(ui,ortho)}
  return {draw,gl:R.getContext()}
}
