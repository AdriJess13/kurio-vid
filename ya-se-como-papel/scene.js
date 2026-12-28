import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const {sin,cos,PI,min,max,floor,abs,round,pow,exp}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u))*u*(3-2*u),seg=(t,a,b)=>ease((t-a)/(b-a))
const fr=x=>x-floor(x),pop=u=>u<=0?0:1-exp(-7*u)*cos(13*u)
let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const WORDS=`Con 0.00 0.19|una 0.24 0.37|hoja 0.41 0.58|de 0.61 0.67|papel, 0.72 1.08|puedes 1.18 1.46|llegar 1.49 1.71|a 1.75 1.78|la 1.81 1.87|Luna. 1.93 2.30|Solo 2.52 2.77|hay 2.82 2.91|que 2.95 3.03|doblarla 3.08 3.47|cuarenta 3.52 3.90|y 3.94 3.96|dos 4.00 4.11|veces. 4.17 4.63|Una 4.77 4.97|hoja 5.00 5.20|mide 5.26 5.48|una 5.60 5.77|décima 5.82 6.09|de 6.14 6.19|milímetro. 6.24 6.84|Pero 6.94 7.13|con 7.17 7.30|cada 7.36 7.55|doblez... 7.59 8.17|el 8.28 8.38|grosor 8.44 8.77|se 8.82 8.90|duplica. 8.95 9.53|Diez 9.75 9.97|dobleces: 10.02 10.61|diez 10.73 10.97|centímetros. 10.99 11.85|Veintitrés: 11.99 12.72|¡más 12.78 13.11|alto 13.16 13.35|que 13.39 13.46|cualquier 13.49 13.83|edificio! 13.86 14.58|Veintisiete: 14.93 15.90|ya 16.07 16.18|supera 16.22 16.53|al 16.56 16.61|Everest. 16.67 17.32|Treinta: 17.61 18.30|¡sale 18.52 18.83|al 18.85 18.90|espacio! 18.95 19.64|Y 19.83 19.91|cuarenta 19.98 20.32|y 20.35 20.38|dos: 20.41 20.75|cuatrocientos 20.83 21.48|cuarenta 21.52 21.89|mil 21.93 22.05|kilómetros. 22.11 22.86|¡Te 22.91 23.09|pasas 23.15 23.39|de 23.44 23.50|la 23.53 23.59|Luna! 23.63 24.01|Entonces, 24.17 24.90|¿por 24.94 25.18|qué 25.24 25.32|nadie 25.37 25.55|lo 25.59 25.66|hace? 25.70 26.24|Porque 26.59 26.84|con 26.89 27.02|cada 27.09 27.28|doblez, 27.33 27.83|el 27.93 28.07|papel 28.13 28.43|es 28.50 28.61|el 28.66 28.73|doble 28.80 29.02|de 29.06 29.12|grueso... 29.16 29.85|y 30.14 30.20|mucho 30.27 30.55|más 30.58 30.71|corto. 30.77 31.29|Una 31.70 31.88|estudiante 31.90 32.39|usó 32.45 32.61|un 32.67 32.74|rollo 32.84 33.08|de 33.13 33.19|más 33.24 33.38|de 33.42 33.48|un 33.54 33.60|kilómetro. 33.65 34.30|¡Y 34.46 34.67|llegó 34.70 34.91|a 34.94 34.96|doce! 34.99 35.43|Así 35.52 35.75|que 35.79 35.86|la 35.90 35.97|Luna... 36.01 36.43|sigue 36.62 36.88|esperando. 36.91 37.71`.split('|').map(s=>{const p=s.split(' ');return [p[0],+p[1],+p[2]]})
const YEL=0xffd400,VIO=0x5a1fe0,HOT=0xff1f3d,ORA=0xff8a00,PINK=0xff2f92,TEAL=0x00cdb4,INK=0x170a3a
const nf=(x,d=0)=>x.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'})
const metres=m=>m<.01?nf(m*1000,1)+' mm':m<1?nf(m*100,1)+' cm':m<1000?nf(m)+' m':nf(m/1000,m<1e5?1:0)+' km'
const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.55,...o})
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const tex=(w,h,f,rep)=>{const c=new OffscreenCanvas(w,h);f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const ball=new T.SphereGeometry(1,40,28),box=new T.BoxGeometry(1,1,1),flat=c=>new T.MeshBasicMaterial({color:c,toneMapped:false})
const cyl=(r,h)=>new T.CylinderGeometry(r,r,h,32)

function person(p,s,shirt,pants,helmet){
  const g=new T.Group();g.scale.setScalar(s);p.add(g);const skin=std(0xffb27d),sh=std(shirt),pt=std(pants),ink=flat(INK)
  const limb=(m,x,y,r,l,hand)=>{const a=new T.Group();a.position.set(x,y,0);g.add(a);mesh(new T.CapsuleGeometry(r,l,6,16),m,a,0,-l/2,0);if(hand)mesh(ball,hand,a,0,-l-.08,0).scale.setScalar(r*1.25);return a}
  const legs=[-1,1].map(k=>{const l=limb(pt,k*.2,.95,.16,.62);mesh(box,std(0xffffff),l,0,-.86,.07).scale.set(.32,.16,.5);return l})
  mesh(new T.CapsuleGeometry(.4,.55,8,24),sh,g,0,1.42,0)
  const arms=[-1,1].map(k=>limb(sh,k*.5,1.78,.125,.62,skin)),hd=new T.Group();hd.position.y=2.55;g.add(hd)
  const headM=skin.clone();mesh(ball,headM,hd).scale.set(.54,.54,.52)
  if(helmet){mesh(new T.SphereGeometry(.6,28,12,0,TAU,0,PI/2),std(YEL),hd,0,.1,0);mesh(cyl(.72,.07),std(YEL),hd,0,.12,.08)}
  else{mesh(new T.SphereGeometry(.585,28,16,0,TAU,0,PI*.44),std(0x5b1d0c),hd,0,.05,-.05).rotation.x=-.28}
  const eyes=[-1,1].map(k=>{const e=mesh(ball,ink,hd,k*.19,.02,.49);e.scale.set(.07,.1,.04);return e})
  const mk=()=>mesh(new T.TorusGeometry(.13,.032,8,20,PI),ink,hd,0,-.17,.5),smile=mk(),sad=mk();smile.rotation.z=PI;sad.position.y=-.27
  const drops=[...Array(5)].map(()=>mesh(ball,flat(0x35d6ff),hd))
  return {g,arms,legs,hd,sadOn(){smile.visible=false;sad.visible=true},mood(t,hot){smile.visible=hot<.5;sad.visible=hot>=.5;headM.color.set(0xffb27d).lerp(new T.Color(0xff4a3a),hot*.75);eyes.forEach(e=>e.scale.y=fr(t/2.3+.3)<.05?.015:.1)
    drops.forEach((d,i)=>{const u=fr(t*.9+i*.37),k=i%2?1:-1;d.visible=hot>.4;d.position.set(k*(.42+.5*u),.3-1.1*u*u+.4*u,.32);d.scale.set(.05,.08,.05)})}}
}
const paperTex=tex(256,256,c=>{c.fillStyle='#ffffff';c.fillRect(0,0,256,256);for(let i=0;i<16;i++){c.fillStyle=i%2?'#ffc400':'#b79bff';c.fillRect(0,i*16+11,256,4)}},1)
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
  S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.45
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
  const u=W/1080,K=(()=>{const g=new T.Group();S.add(g);return {g,p:person(g,.62,PINK,0x1f6bff)}})(),wait=(p,q)=>{K.g.position.set(...p);K.g.scale.setScalar(q)}
  const look=(x,y,z,tx,ty,tz)=>{cam.position.set(x,y,z);cam.lookAt(tx,ty,tz)}
  const G=()=>{const g=new T.Group();S.add(g);return g}

  const sheetG=G(),sheetM=std(0xffffff,{roughness:.8,emissive:0xffffff,emissiveIntensity:.12}),half=[0,1].map(()=>mesh(box,sheetM,sheetG)),hinge=new T.Group();sheetG.add(hinge);hinge.add(half[1])
  const lineM=std(0x9db7e8,{roughness:.9}),lines=[...Array(9)].map(()=>mesh(box,lineM,sheetG))
  const floorM=mesh(new T.CylinderGeometry(3.6,3.6,.3,72),std(PINK,{roughness:.6}),sheetG,0,-.15,0)
  // folds 0..n: the moving half swings 180 degrees about the fold line on the top face
  const fold=(f,th0)=>{const k=floor(f),p=f-k,x=3.3/2**floor(k/2),z=4.4/2**floor((k+1)/2),th=th0*2**k,ax=k%2
    const a=p*PI,L=ax?x:z,c=lerp(0,L/4,p)
    half[0].scale.set(ax?x/2:x,th,ax?z:z/2);half[1].scale.copy(half[0].scale)
    half[0].position.set(ax?-L/4+c:0,th/2,ax?0:-L/4+c);hinge.position.set(ax?c:0,th,ax?0:c)
    half[1].position.set(ax?L/4:0,-th/2,ax?0:L/4);hinge.rotation.set(ax?0:-a,0,ax?a:0)
    lines.forEach((m,i)=>{m.visible=f<.001;m.scale.set(2.6,.004,.035);m.position.set(0,th+.002,-1.7+i*.42)});return th*(1+(p>.5?1:0))}

  const deskG=G();mesh(new T.CylinderGeometry(3.4,3.4,.3,72),std(VIO),deskG,0,-.15,0)
  const deskT=tower(deskG,1.5),ruler=mesh(box,[0,0,0,0,1,0].map(i=>i?std(0xffffff,{map:tex(256,1024,c=>{c.fillStyle='#ffd23f';c.fillRect(0,0,256,1024);c.fillStyle='#3a1050';c.font='900 64px Inter';for(let i=0;i<=24;i++){const y=1000-i*40;c.fillRect(0,y-3,i%2?56:100,6);if(i%2==0&&i>0)c.fillText(i/2,124,y+23)}})}):std(0xe0a81e)),deskG,1.45,1.8,0)
  ruler.scale.set(.75,3.6,.1);deskT(1)

  const cityG=G();mesh(new T.CylinderGeometry(14,14,.4,80),std(0x4a18c0),cityG,0,-.2,0)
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
  const moonT=tower(moonG,.62)

  const slab=(p,c,x,y,z,w,h,d)=>{const m=mesh(box,c.isMaterial?c:std(c),p,x,y,z);m.scale.set(w,h,d);return m}
  const edgeG=G();mesh(new T.CylinderGeometry(6,6,.3,72),std(VIO),edgeG,0,-.15,0);slab(edgeG,0xffffff,-1.6,.32,-1,4.4,.64,5);for(const y of [.03,.66])slab(edgeG,YEL,1.15,y,.9,.8,.05,.12);const gap=slab(edgeG,YEL,1.3,.34,.9,.07,.6,.07)
  const rollG=G();mesh(new T.CylinderGeometry(70,70,.3,80),std(VIO),rollG,0,-.15,-40);slab(rollG,0xffffff,0,.02,-39,1.5,.04,80);for(let i=0;i<40;i++)slab(rollG,0xc9b6ff,0,.045,-1-i*2,1.5,.01,.05)
  const roll=new T.Group();roll.position.set(0,.95,.9);rollG.add(roll);const rc=mesh(new T.CylinderGeometry(.95,.95,1.5,48),std(0xffffff),roll);rc.rotation.z=PI/2;for(const k of [-1,1]){const h=mesh(new T.CylinderGeometry(.3,.3,.02,32),std(PINK),roll,k*.76,0,0);h.rotation.z=PI/2;for(let i=0;i<4;i++){const l=slab(roll,0xc9b6ff,k*.76,.62*cos(i*PI/2),.62*sin(i*PI/2),.02,.36,.05);l.rotation.x=i*PI/2}}
  const packG=G();mesh(new T.CylinderGeometry(4.5,4.5,.3,72),std(TEAL),packG,0,-.15,0);const packT=tower(packG,1.9,1)
  const crew=[0,1,2,3].map(i=>person(S,.4,[ORA,TEAL,PINK,HOT][i],INK,1)),her=person(S,.62,0x9b3dff,INK);{const hair=std(0x3a1408);mesh(ball,hair,her.hd,0,.18,-.62).scale.set(.2,.24,.2);const pt=mesh(ball,hair,her.hd,0,-.2,-.72);pt.scale.set(.15,.42,.15);for(const k of [-1,1]){mesh(ball,hair,her.hd,k*.6,-.16,-.02).scale.set(.15,.34,.17);mesh(ball,std(YEL),her.hd,k*.56,.13,0).scale.setScalar(.09)}}
  const arms=(p,l,r,f=0)=>p.arms.forEach((a,k)=>a.rotation.set(f,0,k?r:-l)),up=(t,k=0)=>2.5+.25*sin(t*9+k)
  const man=(p,t,x,y,z,ry,l,r,f)=>{p.g.visible=true;p.g.position.set(x,y,z);p.g.rotation.y=ry;p.mood(t,0);arms(p,l,r,f)}
  const hero=(t,h,o={})=>{wait([0,h,0],o.s??1);K.p.mood(t,0);if(o.sad){K.p.sadOn(1)}K.g.rotation.y=o.ry??0;K.p.hd.rotation.set(o.hx??0,o.hy??0,.05*sin(t*4));arms(K.p,o.l??.25,o.r??.25,o.f??0)}
  const camUp=(top,o)=>look(o.x,top+o.y,o.z,o.tx,top+o.ty,0),num=(m,s=1)=>[metres(1e-4*2**m),floor(m+.01)+' DOBLECES']
  const H0=1.1,hookCam=()=>look(-1.1,H0+.9,8.2,.35,H0+1.75,0),hookMoon=()=>moon.position.set(1.75,H0+3.5,-4)
  const mh=t=>t<22.1?lerp(1.2,19.5,seg(t,19.9,22)):lerp(19.5,25.17,seg(t,22.05,23.6))
  const SKY=[0x7a35ff,0x140548,.35,1]
  // [start, centre colour, edge colour, rays, stars, tag(t,s) -> [big, small], act(t,s)]
  const SHOTS=[
    [0,...SKY,()=>['HASTA LA LUNA','CON UN PAPEL'],(t,s)=>{moonG.visible=true;const e=seg(s,.35,2.4),h=lerp(H0,20.2,e);moonT(h);hookMoon();moon.position.y=lerp(H0+3.5,MOON,e)
      hero(t,h,{l:e>.02?up(t):.3,r:e>.02?up(t,1):.5,hx:-.25*(1-e),hy:.35,s:1.15});const q=[lerp(-1.1,-1.5,e),h+lerp(.9,.7,e),lerp(8.2,10.5,e)];look(...q,lerp(.35,.8,e),h+lerp(1.75,1.5,e),0);U.drift.value=h*.12}],
    [2.42,0x2ff5e0,0x0070d8,1,0,()=>['42 DOBLECES',''],(t,s)=>{sheetG.visible=true;fold(ease(s*.75-.1),.02);hero(t,0,{l:.3+.2*sin(t*6),r:1.4,f:-.8});K.g.position.set(-2.5,0,-1.5);K.g.rotation.y=.5
      man(crew[0],t,2.05,0,-1.3,-.6,up(t),up(t,2));man(crew[1],t,2.3,0,.6,-.9,up(t,3),up(t,1));look(lerp(.6,1.2,s/2.3),6.2,lerp(12.6,11.4,s/2.3),-.05,.9,0)}],
    [4.7,0xff7cc4,0xc4108c,.6,0,()=>['0,1 mm','UNA HOJA'],(t,s)=>{edgeG.visible=true;wait([0,0,0],1);K.g.visible=false;man(crew[0],t,2.05,0,.7,-.45,.3,1.35+.1*sin(t*8));man(crew[2],t,-1.3,.64,.4,.3,up(t),up(t,2));look(lerp(3.2,2.4,s/2.2),1.5,lerp(8.4,7,s/2.2),.75,1,0)}],
    [6.9,0x2ff5e0,0x0070d8,1,0,(t,s)=>{const k=floor(clamp((t-7.3)/.5,0,4.99)+.35);return [metres(1e-4*2**k),k?k+(k==1?' DOBLEZ':' DOBLECES'):'UNA HOJA']},(t,s)=>{sheetG.visible=true;const q=clamp((t-7.3)/.5,0,4.99),z=seg(t,7.3,9.4);fold(floor(q)+ease((q%1)*1.35),.02);hero(t,0,{l:.3,r:1.2+.3*sin(t*12),f:-.9});K.g.position.set(-1.75,0,-1.7);K.g.rotation.y=.5
      man(crew[1],t,lerp(2.2,1.25,z),0,-.5,-.8,up(t),up(t,2));look(lerp(1.5,2.1,z),lerp(5.6,3.6,z),lerp(10.6,7.4,z),-.15,lerp(.6,1,z),-.2)}],
    [9.65,0xffe23a,0xff7a00,.8,0,(t,s)=>num(lerp(5,10,seg(s,.05,1.1))),(t,s)=>{deskG.visible=true;const h=.045+1.62*2**lerp(-5,0,seg(s,.05,1.1));deskT(h);hero(t,h,{l:up(t),r:up(t,1),s:.95});man(crew[2],t,-1.3,0,1,.4,up(t,2),.4);look(lerp(-1.8,-.7,s/2.3),2.8,9,.1,1.95,0)}],
    [11.9,0xff9a4d,0xc0148e,.7,0,(t,s)=>num(lerp(17,23,seg(s,.05,1.9))),(t,s)=>{cityG.visible=true;const h=8.39*2**lerp(-6,0,seg(s,.05,1.9)),e=h/8.39;cityT(h);hero(t,h,{l:up(t),r:up(t,1),hy:.4,s:1.05})
      if(s<1.45)look(lerp(-3.4,-2.4,e),lerp(2.4,7,e),13,.7,lerp(2.8,5.6,e),0);else look(lerp(-3.2,-2.2,seg(s,1.45,2.9)),h+1.6,9.2,.55,h+.65,0)}],
    [14.85,0x7ff0ff,0x1560ff,.4,0,(t,s)=>num(lerp(23,27,seg(s,0,1.7))),(t,s)=>{hillG.visible=true;const h=13.4*2**lerp(-4,0,seg(s,0,1.7)),e=h/13.4;hillT(h);clouds.forEach((c,i)=>{const o=(i%2?-1:1)*.25*s;c.position.x+=o-(c.userData.o??0);c.userData.o=o})
      hero(t,h,{l:.4,r:up(t),hy:.5,hx:.2*e,s:1.1});if(s<1.6)look(-2.6,lerp(3.2,12,e),lerp(13,17,e),1.1,lerp(3,9.2,e),0);else look(-1.6,h+2.4,lerp(9.5,8.4,seg(s,1.6,2.7)),.5,h+.45,0)}],
    [17.5,0x7a35ff,0x0c0550,.2,1,(t,s)=>num(lerp(27,30,seg(s,0,1.4))),(t,s)=>{orbG.visible=true;const e=seg(s,0,1.5),h=lerp(1,7.2,e);orbT(h);hero(t,h,{l:up(t),r:up(t,1),s:1.1});sat.position.set(lerp(4.6,-3.4,s/2.25),h+3,-1.6);sat.rotation.set(.4,s*.7,.35);U.cy.value=.18;U.drift.value=h*.05;look(-2,h+2.2,lerp(11.5,9.5,s/2.25),.1,h+.1,0)}],
    [19.75,...SKY,(t)=>[nf(mh(t)/MOON*384400)+' km',floor(max(30,42+Math.log2(mh(t)/25.17))+.01)+' DOBLECES'],(t,s)=>{moonG.visible=true;const h=mh(t);moonT(h);U.drift.value=h*.12
      const e=seg(t,20,21.6),l=clamp((h-MOON)/1.5,-1,1);hero(t,h,{l:up(t),r:up(t,1),hy:.7,hx:-.3*l*-1,s:1.1});if(t<22.88)look(lerp(-2.5,-1.4,e),h+lerp(3,-.4,e),lerp(8,12.4,e),lerp(0,.95,e),h,0);else look(lerp(-3.4,-2.4,seg(t,22.88,24.1)),h+3.2,10,.7,h+.1,-1)}],
    [24.15,0x2ff5e0,0x0070d8,1,0,()=>0,(t,s)=>{sheetG.visible=true;sheetG.scale.setScalar(1.6);fold(4,.012);half.forEach(m=>m.position.x+=.03*sin(t*40)/2*(s>.8));hero(t,0,{l:1.9,r:1.9+.1*sin(t*6),sad:1,hy:.15*sin(t*3),s:1.15});K.g.position.set(-1.25,0,-.6);K.g.rotation.y=.25;look(lerp(.4,0,s/2.3),2.4,lerp(8,6.6,s/2.3),-.45,1.35,0)}],
    [26.5,0xff7cc4,0xc4108c,.9,0,(t)=>t<28.45?0:t<30.05?['DOBLE DE GRUESO','']:['MÁS CORTO',''],(t,s)=>{sheetG.visible=true;sheetG.scale.setScalar(2.2);const p=clamp((t-26.6)/.55,0,6);fold(floor(p)+ease((p%1)*1.3),.012);wait([0,0,0],1);K.g.visible=false;const z=seg(s,.3,3)
      man(crew[0],t,lerp(-3.4,-1.05,z),0,.4,.9,1.2,1.2,-.6);man(crew[3],t,lerp(3.4,1.1,z),0,.4,-.9,1.2,1.2,-.6);if(s<3.55)look(lerp(1.6,.8,z),lerp(8.4,3.8,z),lerp(12,7.6,z),0,lerp(0,.95,z),0);else look(-1.6,2.6,lerp(6.4,5.6,seg(s,3.55,5)),0,1.05,0)}],
    [31.5,0xffe23a,0xff7a00,.5,0,()=>['+1 km','DE PAPEL'],(t,s)=>{rollG.visible=true;roll.rotation.x=-t*2.2;wait([0,0,0],1);K.g.visible=false;man(her,t,-1.55,0,1.5,.35,up(t),1.4+.15*sin(t*7),0);for(let i=0;i<4;i++)man(crew[i],t,(i%2?-1:1)*1.25,0,-3-i*4.5,(i%2?1:-1)*.8,up(t,i),up(t,i+2));look(lerp(1.6,.9,s/2.9),lerp(2.8,3.9,s/2.9),lerp(10,11,s/2.9),-.45,1.6,0)}],
    [34.4,0xff7cc4,0xc4108c,1,0,()=>['12 DOBLECES','RÉCORD DE 2002'],(t,s)=>{packG.visible=true;packT(1.15);wait([0,0,0],1);K.g.visible=false;man(her,t,0,1.15+abs(sin(s*8))*.25,0,0,up(t),up(t,1));man(crew[1],t,-1.5,0,.6,.4,up(t),up(t,2));man(crew[2],t,1.5,0,.6,-.4,up(t,1),up(t,3));look(.5,2.4,lerp(11.2,10,s),0,1.95,0)}],
    [35.5,...SKY,()=>0,(t,s)=>{moonG.visible=true;moonT(H0);hookMoon();hero(t,H0,{l:.3,r:.5,hx:-.25,hy:.35,s:1.15});const e=seg(s,0,2.5);hookCam();cam.position.x+=(1-e)*2.2;cam.position.z+=(1-e)*2.4;cam.lookAt(.35,H0+1.75,0);U.drift.value=H0*.12}]]
  const caps=[];for(const [w,a,b] of WORDS){const l=caps.at(-1);if(!l||l.end||l.w.length>2||l.w.map(x=>x[0]).join(' ').length+w.length>15)caps.push({w:[],end:0});const c=caps.at(-1);c.w.push([w,a,b]);c.end=/[.,:!?]$/.test(w)}
  const font=s=>X.font=`900 ${s}px Inter`,stroke=(s,x,y,f,lw)=>{X.lineJoin='round';X.lineWidth=lw;X.strokeStyle='#12062e';X.strokeText(s,x,y);X.fillStyle=f;X.fillText(s,x,y)}
  const big=(s,y,fs,f,q=1)=>{X.save();X.translate(540,y);X.scale(q,q);font(fs);const m=X.measureText(s).width;if(m>920)font(fs*920/m);X.textAlign='center';stroke(s,0,0,f,30);X.restore()}
  const drawUI=(t,s,i,tag)=>{
    X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,W,H);X.scale(u,u);X.textBaseline='middle'
    if(tag){const q=i?pop(s*2.4+.05):1;if(i==0){big(tag[1],240,96,'#fff');big(tag[0],385,150,'#ffe100')}else{big(tag[0],290,170,'#ffe100',q);if(tag[1])big(tag[1],430,78,'#fff',q)}}
    const c=caps.findLast(c=>c.w[0][1]-.06<=t);if(c&&t<c.w.at(-1)[2]+.35){font(100);X.textAlign='left';const gap=27,ws=c.w.map(x=>X.measureText(x[0]).width),tw=ws.reduce((a,b)=>a+b)+gap*(ws.length-1),k=min(1,930/tw)*(c.w[0][1]?.82+.18*pop((t-c.w[0][1]+.06)*2.4):1)
      X.save();X.translate(540,1455);X.scale(k,k);let x=-tw/2;c.w.forEach((w,j)=>{const on=t>=w[1]-.04&&(j==c.w.length-1||t<c.w[j+1][1]-.04);stroke(w[0],x,0,on?'#ffe100':'#fff',28);x+=ws[j]+gap});X.restore()}
    ct.needsUpdate=true}
  const groups=[sheetG,deskG,cityG,hillG,orbG,moonG,edgeG,rollG,packG]
  const draw=t=>{
    const i=SHOTS.findLastIndex(s=>s[0]<=t),[t0,a,b,rays,stars,tag,act]=SHOTS[i],s=t-t0
    groups.forEach(g=>g.visible=false);[...crew,her].forEach(p=>p.g.visible=false);K.g.visible=true;sheetG.scale.setScalar(1);K.g.rotation.set(0,0,0);moon.position.set(2,MOON,-2.7)
    U.t.value=t;U.a.value.set(a);U.b.value.set(b);U.rays.value=rays;U.stars.value=stars;U.drift.value=0;U.cy.value=.5
    act(t,s);cam.fov=38+(i&&i<SHOTS.length-1?7*exp(-s*10):0);cam.setViewOffset(W,H,0,-.06*H,W,H)
    const f=K.g.position;sun.target.position.copy(f);sun.position.set(f.x-5,f.y+9,f.z+7);Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-9,near:.5,far:40});sun.shadow.camera.updateProjectionMatrix()
    drawUI(t,s,i,tag(t,s));R.clear();R.render(bg,ortho);R.clearDepth();R.render(S,cam);R.render(ui,ortho)}
  return {draw,gl:R.getContext()}
}
