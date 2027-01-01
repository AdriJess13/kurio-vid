// Cristiano dibujado y piezas comunes de sus dos videos
import {X,at,con,capa,rect,oval,P,linea,txt,placa,lg,luz,sin,cos,exp,max,PI,TAU,chispas,floor,clamp,ease,lerp,pop,hash} from './base.js'
import {NO,ORO,ROJ,VER,BLA,PI1,PI2,POSE,mez,jug} from './figuras.js'
export const cartel=(s,x,y,z,c,u,r=0)=>{if(u>0)placa(s,x,y,z,c,pop(u),{r})}
export const corre=t=>mez(POSE.corre1,POSE.corre2,.5+.5*sin(t*13))
const CR={piel:'#d39a72',cr:1,pelo:'cr',pc:'#231712',ceja:1.3,nariz:1,num:7,n:BLA}
export const POR={...CR,c:'#c8202f',v:'#1d7a43',p:'#1d7a43',m:'#c8202f'},MAD={...CR,c:BLA,v:'#8a7ad0',p:BLA,m:BLA,n:'#2b3250'}
export const UTD={...CR,c:'#d8283c',v:'#17181f',p:BLA,m:'#17181f'},JUV={...CR,c:BLA,r:'#17181f',v:'#17181f',p:BLA,m:BLA,num:0},NAS={...CR,c:'#ffd028',v:'#2b57b8',p:'#2b57b8',m:'#ffd028',n:'#2b57b8'}
export const AZU={piel:PI1,pelo:'corto',pc:'#3a2a1d',c:'#2b57b8',v:BLA,p:BLA,m:'#2b57b8',num:0,n:BLA},POR1={...AZU,c:'#e88a1c',p:'#17181f',m:'#17181f',guantes:1,manga:1}
// cifra que sube hasta n
export const cifra=(n,x,y,z,c,u,d=.9)=>{if(u>0)placa(String(floor(n*ease(u/d))),x,y,z,c,pop(u))}
// barra de los 992: partes ya contadas, [valor,color,avance]
export const barra=(ps,y=475)=>{rect(90,y,900,46,'#0a0a18e6',23);let x=96;X.save();X.beginPath();X.roundRect(96,y+6,888,34,17);X.clip();ps.forEach(([v,c,u])=>{const w=888*v/992*ease(u);if(w>0){rect(x,y,w,46,c);rect(x+w-3,y,3,46,'#0a0a18')}x+=w});X.restore()}
export const chilena={t:0,bi:[-1.1,-1.5],bd:[1.2,1.7],pi:[.75,-.55],pd:[1.5,1.62],c:.25,f:0,m:1}
export const libre={t:-.02,bi:[-.5,-.2],bd:[.5,.2],pi:[-.42,-.42],pd:[.42,.42],c:0,f:1,m:0}
// su celebracion: salta, gira en el aire y cae con las piernas abiertas y los brazos abajo
export const siuu=(u,o,y=1440)=>{const k=clamp(u/.55),cae=max(0,u-.55),g=k<1?cos(k*TAU):1;jug(540,y-130*sin(k*PI)+(k<1?0:16*sin(cae*30)*exp(-cae*9)),1.4,k<.75?{...POSE.siu,bi:[-2.7,-2.5],bd:[2.7,2.5],pi:[-.2,-.5],pd:[.2,.5]}:mez({...POSE.siu,bi:[-2.7,-2.5],bd:[2.7,2.5]},POSE.siu,(k-.75)*4),{...o,num:g>.2?o.num??7:0,esp:g<0,cara:'grito'});if(cae>0)chispas(540,y+380,cae*1.3,ORO,20,420)}
