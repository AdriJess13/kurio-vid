ch.forEach((l,i)=>S.push({t0:at(l)-.32,a:1,b:1.06,f(t){full(CC[i]);c.save();c.translate(960,520);c.rotate(T*.08);for(let k=0;k<16;k++){c.rotate(TAU/16);fill(D('M0,0L-120,-1500H120Z'),'rgba(255,255,255,.07)')}c.restore();decimo(960,lerp(1300,700,back(t/.4)),.95,sin(t*6)*.05);txt(CT[i],960,370,170,'#fff',{k:back((t-.08)/.35)});txt(`${i+1} / 8`,960,210,70,'#ffd91c',{k:back(t/.3)})}}))
S.sort((a,b)=>a.t0-b.t0);S.forEach((s,i)=>s.t1=S[i+1]?.t0??TL.n/30)
// subtítulos: grupos de 2 palabras, la activa en amarillo
const CAP=[];L.forEach((l,i)=>{if(ch.includes(i))return;for(let k=0;k<l.length;){let n=1;if(k+1<l.length&&!/[.:?!,»]$/.test(l[k][0]))n=2;CAP.push({w:l.slice(k,k+n),t0:l[k][1],t1:l[k+n]?l[k+n][1]:l[k+n-1][2]+.15});k+=n}})
function draw(t){T=t;const s=S.findLast(s=>s.t0<=t)||S[0],d=t-s.t0,u=cl(d/(s.t1-s.t0));c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.lineJoin=c.lineCap='round'
  const z=lerp(s.a,s.b,u)*(1+.05*exp(-d*14)*(s.t0>0));c.save();c.translate(CX,CY);c.scale(z,z);c.translate(-CX,-CY);s.f(d,u,s.t0);c.restore();if(window.HUD)HUD()
  const v=c.createRadialGradient(CX,CY,CY*(VT?.62:1.15),CX,CY,CY*(VT?1.25:2.3));v.addColorStop(0,'rgba(20,5,30,0)');v.addColorStop(1,'rgba(20,5,30,.38)');c.fillStyle=v;c.fillRect(0,0,OW,OH)
  if(s.t0>0&&d<.07){c.fillStyle=`rgba(255,255,255,${.35*(1-d/.07)})`;c.fillRect(0,0,OW,OH)}
  const q=CAP.find(q=>q.t0<=t&&t<q.t1);if(!q)return
  c.font='italic 900 84px Inter';c.textBaseline='middle';c.textAlign='left';const ws=q.w.map(w=>w[0].replace(/[.,:«»]/g,'').toUpperCase()),sp=26,wd=ws.map(w=>c.measureText(w).width),tot=wd.reduce((a,b)=>a+b)+sp*(ws.length-1),k=lerp(.86,1,ez((t-q.t0)/.09))
  c.save();c.translate(CX,VT?1440:945);c.scale(k,k);let x=-tot/2;ws.forEach((w,i)=>{c.strokeStyle='#120a14';c.lineWidth=22;c.strokeText(w,x,0);c.fillStyle=t>=q.w[i][1]&&(i===ws.length-1||t<q.w[i+1][1])?'#ffe03a':'#fff';c.fillText(w,x,0);x+=wd[i]+sp});c.restore()}
window.initFilm=async()=>{const f=new FontFace('Lilita','url(/lilita.woff2)');document.fonts.add(await f.load());await document.fonts.load('italic 900 84px Inter');c=new OffscreenCanvas(OW,OH).getContext('2d',{willReadFrequently:true});return{draw,c}}
