// Örgü dünya: kaydırma kamerayı yürütür. Uzaktan eve, çatı penceresine, oda oda aşağı, sonra sabah bahçesi.
import * as T from './three.js';
import {ISLER} from './isler.js';
import {HARF,ISIM} from './olcu.js';

const {sin,cos,min,max,abs,PI,floor,round,hypot,exp,random}=Math;
const kis=(v,a=0,b=1)=>min(b,max(a,v)), ara=(a,b,t)=>a+(b-a)*t, yum=t=>t*t*(3-2*t), dilim=(v,a,b)=>yum(kis((v-a)/(b-a)));
const tuval=document.getElementById('dunya'), W0=innerWidth;
const TEL=W0<700, C=W0/innerHeight<.8?2:3, R=ISLER.length/C|0;          // telefonda oda oda, geniste kat kat

/* ---------- görseller: fetch ile, tek tek sayarak ---------- */
const D=n=>'gorsel/d/'+n+'.webp';
const DOSYA={doku:'gorsel/doku.webp',cim:'gorsel/cim.webp',harf:'gorsel/harf.webp',tabela:'gorsel/tabela.webp',sevinc:'gorsel/tabela-sevincli.webp'};
for(const n of 'ay gunes bulut1 bulut2 bulut3 agac1 agac2 agac3 agac4 cali lamba saksi koltuk pencere raf abajur lale1 lale2 lale3 papatya mantar kelebek cimen bebek kol cati kapak duman'.split(' '))DOSYA[n]=D(n);
for(let i=0;i<9;i++)DOSYA['isim'+i]=D('isim'+i);
for(const o of ISLER)DOSYA['o-'+o[0]]='gorsel/o-'+o[0]+'.webp';
const R_={};
async function resim(k,u,kalan=3){                   // zayıf internette birkaç kez daha dener
  try{const y=await fetch(u); if(!y.ok)throw Error(u);
    const i=new Image(); i.src=URL.createObjectURL(await y.blob()); await i.decode(); R_[k]=i;
  }catch(e){if(!kalan)throw e;await new Promise(r=>setTimeout(r,900/kalan));return resim(k,u,kalan-1)}
}

/* ---------- çizim yardımcıları ---------- */
let cizici,sahne,kam;
const dokular={};
function doku(k,tekrar){
  if(dokular[k])return dokular[k];
  const t=new T.Texture(R_[k]); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; t.needsUpdate=true;
  if(tekrar)t.wrapS=t.wrapT=T.RepeatWrapping;
  return dokular[k]=t;
}
const tuvalDoku=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const renk=h=>new T.Color(h);
const DIS=[];                                        // dışarıdaki her şey: gece/sabah boyanır
function malz(o,dis){const m=new T.MeshBasicMaterial({vertexColors:true,...o});m.userData.ana=m.color.clone();if(dis)DIS.push(m);return m}
const isik=(m,k)=>m.color.copy(m.userData.ana).multiplyScalar(k);

// kare kare geometri kuran küçük yapıcı
class Yapi{
  p=[];u=[];c=[];i=[];
  kare(a,b,c,d,uv,gol,n=1){                          // a sol-alt, b sağ-alt, c sağ-üst, d sol-üst
    const bas=this.p.length/3,v=[0,0,0];
    for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
      const s=x/n,t=y/n;
      for(let k=0;k<3;k++)v[k]=ara(ara(a[k],b[k],s),ara(d[k],c[k],s),t);
      this.p.push(...v);this.u.push(...uv(s,t,v));const g=gol(s,t,v);typeof g==='number'?this.c.push(g,g,g):this.c.push(...g);
      if(x<n&&y<n){const q=bas+y*(n+1)+x;this.i.push(q,q+1,q+n+2,q,q+n+2,q+n+1)}
    }
    return this;
  }
  kutu(x0,y0,z0,x1,y1,z1,o=1.6,on=1){                // örgü kaplı kutu, yönüne göre gölgeli
    const xy=(s,t,v)=>[v[0]/o,v[1]/o],zy=(s,t,v)=>[v[2]/o,v[1]/o],xz=(s,t,v)=>[v[0]/o,v[2]/o],g=k=>()=>k*on;
    this.kare([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],xy,g(1));
    this.kare([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],zy,g(.62));
    this.kare([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],zy,g(.62));
    this.kare([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],xz,g(.86));
    this.kare([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],xz,g(.4));
    return this;
  }
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}
}
// kesik örgü parça: arka arkaya dizili kopyalar ona pofuduk bir kalınlık verir
function parca(ad,boy,{kalin=.12,kat=5,alt=true,dis=true,tex,oran,en,kirp=0,ton=1}={}){
  const im=R_[ad],q=oran||im.width/im.height; if(en)boy=en/q; const w=boy*q/2,y0=alt?0:-boy/2,y=new Yapi;
  for(let k=kat-1;k>=0;k--){const z=-k*kalin/(kat-1||1),g=k?ara(.72,.42,k/kat):1;y.kare([-w,y0+boy*kirp,z],[w,y0+boy*kirp,z],[w,y0+boy,z],[-w,y0+boy,z],(s,t)=>[s,ara(kirp,1,t)],()=>g)}
  const m=malz({map:tex||doku(ad),color:new T.Color(ton,ton,ton),alphaTest:.5,alphaToCoverage:true,side:T.DoubleSide},dis);
  const o=new T.Mesh(y.geo(),m);o.userData={boy,en:w*2,m};return o;
}
// yay: dürtünce sallanan her şeyin arkasında bu var
const YAYLAR=[];
class Yay{constructor(x=0,k=90,c=9){this.x=this.h=x;this.v=0;this.k=k;this.c=c;YAYLAR.push(this)}
  adim(dt){this.v+=((this.h-this.x)*this.k-this.v*this.c)*dt;this.x+=this.v*dt}}
const HER=[];                                        // her karede çalışacaklar (t,dt)
const TIK=[];                                        // ışınla seçilebilenler
const dokun=(m,f)=>{m.userData.dokun=f;TIK.push(m);return m};
const ip=(x,y0,y1,z,dis=true)=>{const g=new Yapi().kutu(-.018,y0,-.018,.018,y1,.018,.3).geo(),m=new T.Mesh(g,malz({map:doku('doku',1),color:'#f3e3c3'},dis));m.position.set(x,0,z);return m};

/* ---------- örgü yazı ---------- */
function harfler(yazi){                              // Türkçe harfleri nokta ve çengelle tamamlar
  return [...yazi].map(c=>{
    const a={'Ç':'C','Ş':'S','Ğ':'G','Ü':'U','Ö':'O','İ':'I'}[c]||c;
    if(c===' ')return{w:34};
    if(c==="'")return{w:22,ek:[[2,0,22,28]]};
    if(c===',')return{w:28,ek:[[2,68,24,24],[0,82,15,20]]};
    if(c==='.')return{w:28,ek:[[1,64,26,26]]};
    const k=HARF[a];if(!k)return{w:30};
    const w=k[2],o=w/2,ek={'Ç':[[o-9,84,22,24]],'Ş':[[o-9,84,22,24]],'Ü':[[o-27,-25,23,23],[o+4,-25,23,23]],'Ö':[[o-27,-25,23,23],[o+4,-25,23,23]],'İ':[[o-13,-27,26,26]],'Ğ':[[o-26,-26,18,18],[o-10,-18,20,16],[o+8,-26,18,18]]}[c];
    return{w,k,ek};
  });
}
const genis=h=>h.reduce((s,q)=>s+q.w+4,-4);
function yazCiz(x,yazi,sx,sy,boy,ipl){               // boy: büyük harf yüksekliği; ipl verilirse o renge boyar
  const h=harfler(yazi),o=boy/88,im=R_.harf;let c=x,tmp;
  if(ipl){tmp=document.createElement('canvas');tmp.width=x.canvas.width;tmp.height=x.canvas.height;c=tmp.getContext('2d')}
  let p=sx;const N=HARF['.'];
  c.save();c.shadowColor='#1c0007b0';c.shadowBlur=boy*.09;c.shadowOffsetY=boy*.07;
  h.forEach((q,i)=>{const d=(i%3-1)*boy*.012;
    if(q.k)c.drawImage(im,...q.k,p,sy+d-(q.k[3]-88)*o*.5,q.k[2]*o,q.k[3]*o);
    for(const e of q.ek||[])c.drawImage(im,...N,p+e[0]*o,sy+d+e[1]*o,e[2]*o,e[3]*o);
    p+=(q.w+4)*o});
  c.restore();
  if(ipl){c.globalCompositeOperation='multiply';c.fillStyle=ipl;c.fillRect(0,0,tmp.width,tmp.height);c.globalCompositeOperation='destination-in';const m=document.createElement('canvas');m.width=tmp.width;m.height=tmp.height;const mc=m.getContext('2d');yazCiz(mc,yazi,sx,sy,boy);c.drawImage(m,0,0);x.drawImage(tmp,0,0)}
}
function satirla(kelimeler,olc,enc,n){               // n satıra en dengeli bölme
  let iyi=null;
  (function dene(i,s){
    if(s.length>n)return;
    if(i===kelimeler.length){const g=max(...s.map(q=>olc(q.join(' '))));if(!iyi||g<iyi.g)iyi={g,s:s.map(q=>q.join(' '))};return}
    if(s.length)dene(i+1,[...s.slice(0,-1),[...s.at(-1),kelimeler[i]]]);
    dene(i+1,[...s,[kelimeler[i]]]);
  })(0,[]);
  return iyi;
}
function zemin(x,w,h,ipl,olcek=1){                   // örgü zemin + dikiş
  x.fillStyle=x.createPattern(R_.doku,'repeat');x.save();const k=.62*olcek;x.scale(k,k);x.fillRect(0,0,w/k,h/k);x.restore();
  x.globalCompositeOperation='multiply';x.fillStyle=ipl;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';
}
function dikis(x,w,h,b,ipl){x.strokeStyle='#1c000766';x.lineWidth=b*.34;x.lineCap='round';x.setLineDash([b*1.15,b*.95]);for(const[c,d]of[['#1c000766',b*.12],[ipl,0]]){x.strokeStyle=c;x.beginPath();x.roundRect(b,b+d,w-2*b,h-2*b,b*.8);x.stroke()}x.setLineDash([])}
const caps=s=>s.replace(/widget/gi,'WIDGET').toLocaleUpperCase('tr').replace(/WİDGET/g,'WIDGET');
function levha(baslik,metin,ipl,w=1024,h=400){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  zemin(x,w,h,ipl);dikis(x,w,h,20,'#f3e3c3');
  const ic=w-108,F=52;x.font=`650 ${F}px Archivo`;
  const mo=s=>x.measureText(s).width,ms=metin?satirla(metin.split(' '),mo,ic,mo(metin)<ic?1:2):{s:[]};let f=F;if(metin&&ms.g>ic+30)f=F*(ic+30)/ms.g;
  const mh=ms.s.length*f*1.2,bos=h-88-mh;let en={b:0};
  for(const n of[1,2]){const q=satirla(caps(baslik).split(' '),s=>genis(harfler(s)),0,n);const b=min(ic/(q.g/88),(bos-14-(n-1)*8)/(n*1.36),104);if(b>en.b)en={b,s:q.s}}
  const sa=en.b*1.36,top=en.s.length*sa;let y=(h-top-mh-14)/2+en.b*.3;
  for(const s of en.s){yazCiz(x,s,(w-genis(harfler(s))*en.b/88)/2,y,en.b);y+=sa}
  x.font=`650 ${f}px Archivo`;x.fillStyle='#fdf5e2';x.textAlign='center';x.shadowColor='#1c0007';x.shadowBlur=6;x.shadowOffsetY=3;y+=f*.52+14;
  for(const s of ms.s){x.fillText(s,w/2,y);y+=f*1.2}
  return c;
}

/* ---------- ölçüler ---------- */
const OW=2.9,OH=2.25,OD=1.75,PX=3.2,LH=1.13,KH=3.8;  // oda eni, boyu, derinliği; adım; levha; kat
const EN=C*PX+.35,TH=R*KH,CW=EN*1.09,CH=CW*572/1438,CZ=.22;
const odaX=i=>(i%C-(C-1)/2)*PX, katY=r=>TH-r*KH, tabanY=r=>katY(r)-.06-OH;
const FOV=38,TAN=Math.tan(FOV/2*PI/180);
const V=(x,y,z)=>new T.Vector3(x,y,z);
let en=innerWidth,boyu=innerHeight,oran=en/boyu;
const uzEn=w=>w/(2*TAN*oran),uzBoy=h=>h/(2*TAN);

/* ---------- kamera yolu ---------- */
let YOL=[],SON=0,pozBas,pozSon,ODA=[],EV0;
function yolKur(){
  const pc=V(0,TH+CH*.374,CZ);
  const zb=max(uzEn(TEL?EN*1.7:EN*2.15),uzBoy(CH*2.9));
  pozBas={p:V(0,TH+CH*(TEL?1.02:.98),zb+CZ),q:V(0,TH+CH*(TEL?1.02:.98),0)};
  const zs=max(uzBoy((TH+CH)*(TEL?1.5:1.27)),uzEn(EN*1.5));
  pozSon={p:V(TEL?0:2,TH*.2+2,zs),q:V(TEL?0:zs*.105,TEL?TH*.37:TH*.55,0)};
  YOL=[{u:0,...pozBas},{u:.12,...pozBas}];let u=1.75;
  YOL.push({u,p:pc.clone().add(V(.5,.05,max(uzEn(TEL?4.6:8.4),uzBoy(CH*1.02)))),q:pc.clone().add(V(0,TEL?.1:.15,0))});u+=.32;YOL.push({...YOL.at(-1),u});
  ODA=[];
  if(TEL)for(let r=0;r<R;r++)for(let k=0;k<C;k++){
    const c=r%2?C-1-k:k,i=r*C+c,x=odaX(i),y=tabanY(r)+.62,z=max(uzEn(PX*1.09),uzBoy(4.3));u+=k?.62:.78;
    YOL.push({u,p:V(x+(k?.55:-.55)*(r%2?-1:1),y+.25,z),q:V(x,y,-.3)});ODA[i]=u;
  }else for(let r=0;r<R;r++){
    const y=tabanY(r)+.6;u+=r?.95:1;
    YOL.push({u,p:V(r%2?.95:-.95,y+.5,max(uzEn(EN+.7),uzBoy(5))),q:V(0,y,-.3)});
    for(let c=0;c<C;c++)ODA[r*C+c]=u+(r%2?C-1-c:c)*.07;
  }
  const son=YOL.at(-1);
  EV0=u+.35;YOL.push({u:EV0,p:son.p.clone().add(V(0,-.35,0)),q:son.q.clone()});
  u=EV0+1.75;YOL.push({u,...pozSon});SON=u+.15;YOL.push({u:SON,...pozSon});
}
const _p=V(0,0,0),_q=V(0,0,0);
function yolda(u,p,q){
  let i=1;while(i<YOL.length-1&&YOL[i].u<u)i++;const a=YOL[i-1],b=YOL[i],t=yum(kis((u-a.u)/(b.u-a.u||1)));
  p.lerpVectors(a.p,b.p,t);q.lerpVectors(a.q,b.q,t);
}
// bir duruşta, d uzaklıkta ekranın (sx,sy) noktası (-1..1)
function ekran(poz,d,sx,sy){
  const k=new T.PerspectiveCamera(FOV,oran,.1,500);k.position.copy(poz.p);k.lookAt(poz.q);k.updateMatrixWorld();
  return V(sx*d*TAN*oran,sy*d*TAN,-d).applyMatrix4(k.matrixWorld);
}
const gorEn=d=>2*d*TAN*oran;

/* ---------- parçalar ---------- */
let gok,gokM,yumak,ipTup,kelebek,hedefOda=-1,secili=-1,imlec={x:0,y:0,var:0,z:0};
const ODALAR=[],GEC={on:[],son:[]};

function gokKur(){
  const y=new Yapi().kare([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],(s,t)=>[s,t],()=>1,6);
  gokM=malz({map:doku('doku',1).clone(),fog:false,depthWrite:false});gokM.map.needsUpdate=true;
  gok=new T.Mesh(y.geo(),gokM);gok.renderOrder=-10;gok.frustumCulled=false;sahne.add(gok);
}
const GECE=[renk('#5a0a20'),renk('#a02a42')],SABAH=[renk('#b9493f'),renk('#f0bf6a')],_a=renk('#000'),_b=renk('#000');
function gokBoya(s){
  _a.lerpColors(GECE[0],SABAH[0],s);_b.lerpColors(GECE[1],SABAH[1],s);
  const c=gok.geometry.attributes.color,u=gok.geometry.attributes.uv;
  for(let i=0;i<c.count;i++){const t=(gok.geometry.attributes.position.getY(i)+1)/2,k=kis(t*1.15-.05);c.setXYZ(i,ara(_b.r,_a.r,k),ara(_b.g,_a.g,k),ara(_b.b,_a.b,k))}
  c.needsUpdate=true;
  sahne.fog.color.lerpColors(_b,_a,.35).multiplyScalar(.8);
}

function odaKur(i){
  const [ad,link,,,baslik,metin,duvar,kapak,har]=ISLER[i],r=i/C|0,g=new T.Group;g.position.set(odaX(i),tabanY(r),0);
  const w=OW/2-.014,isikli=(x,y,z)=>{const d=(x*x*.7+(y-1.7)**2+(z+.7)**2);return .5+.72/(1+d*.62)};
  const kenar=b=>1-.42*exp(-b/.2);
  const y=new Yapi,uz=.62,wuv=(s,t,v)=>[(v[0]+v[2])*uz,v[1]*uz],fuv=(s,t,v)=>[v[0]*uz,v[2]*uz];
  const OH=2.25-.014,e0=.012;y.kare([-w,e0,-OD],[w,e0,-OD],[w,OH,-OD],[-w,OH,-OD],wuv,(s,t,v)=>isikli(...v)*kenar(s*OW)*kenar((1-s)*OW)*kenar(t*OH)*kenar((1-t)*OH),10);
  y.kare([-w,e0,.01],[-w,e0,-OD],[-w,OH,-OD],[-w,OH,.01],wuv,(s,t,v)=>.86*isikli(...v)*kenar((1-s)*OD)*kenar(t*OH)*kenar((1-t)*OH),8);
  y.kare([w,e0,-OD],[w,e0,.01],[w,OH,.01],[w,OH,-OD],wuv,(s,t,v)=>.8*isikli(...v)*kenar(s*OD)*kenar(t*OH)*kenar((1-t)*OH),8);
  y.kare([-w,OH,-OD],[w,OH,-OD],[w,OH,.01],[-w,OH,.01],fuv,(s,t,v)=>.6*isikli(...v),4);
  const duv=malz({map:doku('doku',1),color:duvar});g.add(new T.Mesh(y.geo(),duv));
  const yz=new Yapi().kare([-w,e0,.01],[w,e0,.01],[w,e0,-OD],[-w,e0,-OD],fuv,(s,t,v)=>{const e=hypot(v[0]/.95,(v[2]+.72)/.4);return isikli(...v)*kenar((1-t)*OD)*kenar(s*OW)*kenar((1-s)*OW)*(1-.5*exp(-e*e))},14);
  const zem=malz({map:doku('doku',1),color:'#a9713f'});g.add(new T.Mesh(yz.geo(),zem));
  const ms=[duv,zem],ek=(ad,b,x,yy,z,o)=>{const p=parca(ad,b,{dis:false,...o});p.position.set(x,yy,z);g.add(p);ms.push(p.userData.m);return p};
  // eşyalar: odaya göre değişen döşeme
  const s=i%4;
  if(s===0){ek('pencere',.95,-.86,.92,-OD+.1);ek('saksi',.85,1.05,0,-1.25)}
  if(s===1){ek('raf',1.5,-1.05,0,-1.4);ek('abajur',1.3,1.08,0,-1.2)}
  if(s===2){ek('koltuk',.95,.92,0,-1.3);ek('pencere',.85,-.9,.98,-OD+.1)}
  if(s===3){ek('abajur',1.35,-1.1,0,-1.25);ek('raf',1.35,1.05,0,-1.42)}
  const im=R_['o-'+ad],q=im.width/im.height,b=min(1.62,1.95/q),nes=ek('o-'+ad,b,0,0,-.62,{kalin:.16,kat:6});
  const lam=new T.Group;lam.position.set(.0,OH,-.95);const lp=parca('lamba',.62,{dis:false,alt:false});lp.position.y=-.31;lam.add(lp);ms.push(lp.userData.m);g.add(lam);
  // kapaklar
  const kg=y=>{const Y=[[.5,1,OH-.905,OH],[.25,.5,OH-1.36,OH-.905],[.25,.5,.44,OH-1.36],[0,.25,0,.44]],k=.09;
    for(const[v0,v1,y0,y1]of Y){y.kare([0,y0,k],[w,y0,k],[w,y1,k],[0,y1,k],(s,t)=>[s,ara(v0,v1,t)],()=>1);y.kare([w,y0,0],[0,y0,0],[0,y1,0],[w,y1,0],(s,t)=>[s,ara(v0,v1,t)],()=>.72)}
    const e=(a,b,c,d)=>y.kare(a,b,c,d,(s,t)=>[.03,t],()=>.55);e([w,0,k],[w,0,0],[w,OH,0],[w,OH,k]);e([0,0,0],[0,0,k],[0,OH,k],[0,OH,0]);return y.geo()};
  const km=malz({map:doku('kapak'),color:kapak}),geo=kg(new Yapi),sol=new T.Group,sag=new T.Group;
  sol.position.set(-w,0,.02);sag.position.set(w,0,.02);sol.add(new T.Mesh(geo,km));const sm=new T.Mesh(geo,km);sm.position.x=-w;sag.add(sm);g.add(sol,sag);
  // levha
  const lg=new T.Group;lg.position.set(0,-.1-LH/2,.1);
  const lm=malz({map:tuvalDoku(levha(baslik,metin,'#7a1029'))}),ly=new Yapi().kare([-w,-LH/2,.09],[w,-LH/2,.09],[w,LH/2,.09],[-w,LH/2,.09],(s,t)=>[s,t],()=>1);
  lg.add(new T.Mesh(ly.geo(),lm));lg.add(new T.Mesh(new Yapi().kutu(-w,-LH/2,0,w,LH/2,.088).geo(),malz({map:doku('doku',1),color:'#5d0c20'})));g.add(lg);
  // tıklama kutusu
  const kutu=new T.Mesh(new T.PlaneGeometry(PX-.1,OH+LH+.15),new T.MeshBasicMaterial({visible:false}));kutu.position.set(0,(OH-LH)/2,.3);kutu.userData.oda=i;TIK.push(kutu);g.add(kutu);
  sahne.add(g);
  const o={i,g,ms,nes,lam,sol,sag,lg,link,har,u:0,ac:new Yay(0,46,6.2),pop:new Yay(0,120,9),one:new Yay(0,150,15),sal:new Yay(0,38,1.6),durt:new Yay(0,190,8),acik:false};
  ODALAR[i]=o;
}
// eşyanın kendi hareketi: t saniye, sonuç {y,rz,ry,sx,sy}
const KA=TEL?1.85:1.66;
const HAR={
  kes:t=>{const v=t%2.4,k=v<.5?abs(sin(v*PI*4)):0;return{rz:-.1*k,y:.05*k,sy:1-.05*k}},
  sal:t=>({rz:.07*sin(t*1.9)}),
  zipla:t=>{const v=(t*.9)%1.6,k=v<1?sin(v*PI):0;return{y:.24*k,rz:.07*sin(t*2.8)*k,sy:v>1?1-.07*sin((v-1)/.6*PI):1+.04*k}},
  yelpaze:t=>({ry:.5*sin(t*1.1),rz:.05*sin(t*1.7)}),
  nefes:t=>({y:.05+.05*sin(t*1.6),ry:.28*sin(t*.9)}),
  patla:t=>{const v=t%3;return v<.35?{rz:.06*sin(v*50)*(1-v/.35),sx:1.05,sy:.95,parla:1-v/.35}:{}},
  suzul:t=>({y:.12+.09*sin(t*1.5),rz:.05*sin(t*1.1)}),
  ez:t=>{const k=sin(t*2.6);return{sx:1+.09*k,sy:1-.12*k}},
  dans:t=>({rz:.035*sin(t*5.2),y:.06*abs(sin(t*5.2)),parla:.25+.25*sin(t*7)}),
  filiz:t=>({sy:1+.05*sin(t*2),sx:1-.03*sin(t*2),rz:.03*sin(t*1.3)})
};
function odaAdim(o,t,dt){
  const a=o.ac.x,k=kis(o.pop.x,0,1.3),L=.3+.7*kis(a)+.16*o.one.x;
  o.sol.rotation.y=-a*KA;o.sag.rotation.y=a*KA;o.sol.scale.x=o.sag.scale.x=1-.42*kis(a);
  const h=o.acik?HAR[o.har](t+o.i*.7):{},d=o.durt.x;
  o.nes.scale.set(max(.001,k*(h.sx||1)*(1+d*.25)),max(.001,k*(h.sy||1)*(1-d*.35)),k||.001);
  o.nes.position.y=(h.y||0)+max(0,-d)*.5;o.nes.rotation.set(0,h.ry||0,h.rz||0);
  o.nes.position.z=-.62+o.one.x*.28;
  o.lam.rotation.z=o.sal.x*.4;o.lam.rotation.x=o.sal.x*.15;
  o.lg.position.z=.1+o.one.x*.16;o.lg.rotation.x=-o.one.x*.1;o.lg.scale.setScalar(1+o.one.x*.03);
  const p=L*(1+(h.parla||0)*.22);if(abs(p-(o.L||0))>.002){o.L=p;for(const m of o.ms)isik(m,p)}
}

function evKur(){
  // ön cephe: direkler, kat kuşakları, ip yolu
  const y=new Yapi,s=EN/2,on=.02;
  for(let c=0;c<=C;c++){const x=(c-C/2)*PX,g=c&&c<C?.15:.175;y.kutu(x-g,0,-OD,x+g,TH,on)}
  for(let r=0;r<R;r++){const b=tabanY(r),alt=r<R-1?katY(r+1)-.06:0;y.kutu(-s,alt,-OD,s,b,on)}
  y.kutu(-s,TH-.06,-OD,s,TH+.02,on);y.kutu(-s,0,-OD-.08,s,TH,-OD-.01);
  sahne.add(new T.Mesh(y.geo(),malz({map:doku('doku',1),color:'#efd5a2'},1)));
  const r=new Yapi;for(let k=0;k<R;k++){const b=tabanY(k)-.1-LH-.36;r.kutu(-s-.06,b,on,s+.06,b+.09,.42,.8)}   // yumağın yolu
  for(let k=0;k<R;k++){const b=tabanY(k);r.kutu(-s,b-.09,on,s,b-.005,.13,.8)}
  sahne.add(new T.Mesh(r.geo(),malz({map:doku('doku',1),color:'#7a1029'},1)));
  // çatı
  const cg=new T.Group;cg.position.set(0,TH+.1,CZ);
  const c=parca('cati',CH,{kalin:.24,kat:7});cg.add(c);
  const kir=new Yapi().kutu(-CW/2,-.24,-.5,CW/2,.12,.13,.9);cg.add(new T.Mesh(kir.geo(),malz({map:doku('doku',1),color:'#7a1029'},1)));
  const ym=new Yapi,uv=(s,t)=>[s*CW*.35,t*1.2],w=CW*.485,tp=CH*.95;
  ym.kare([-w,.12,-.2],[0,tp,-.2],[0,tp,-2.3],[-w,.12,-2.3],uv,()=>.7);ym.kare([0,tp,-.2],[w,.12,-.2],[w,.12,-2.3],[0,tp,-2.3],uv,()=>.7);
  cg.add(new T.Mesh(ym.geo(),malz({map:doku('doku',1),color:'#6f7734',side:T.DoubleSide},1)));
  // tavan arası + bebek
  const py=CH*.374,pr=166/1438*CW,ic=new Yapi().kare([-pr*1.25,py-pr*1.3,-.8],[pr*1.25,py-pr*1.3,-.8],[pr*1.25,py+pr*1.08,-.8],[-pr*1.25,py+pr*1.08,-.8],(s,t)=>[s*3,t*3],(s,t)=>1.15-1.3*hypot(s-.5,t-.55),8);
  cg.add(new T.Mesh(ic.geo(),malz({map:doku('doku',1),color:'#a5522c'})));
  const lam=new T.Group;lam.position.set(-pr*.62,py+pr*1.2,-.62);const lp=parca('lamba',pr*.95,{dis:false,alt:false});lp.position.y=-pr*.45;lam.add(lp);cg.add(lam);
  const bs=pr*2.72,bg=new T.Group,ofs=(x,y)=>[(x/1080-.45)*bs,(.31-y/1080)*bs];  // yüz pencerenin ortasında
  bg.position.set(0,py+pr*.12,-.31);
  const gv=parca('bebek',bs,{alt:false,dis:false,kalin:.1,kirp:.23});gv.position.set((.5-.45)*bs,(.31-.5)*bs,0);bg.add(gv);
  const kg=new T.Group,[ox,oy]=ofs(692,545);kg.position.set(ox,oy,.0);const kl=parca('kol',bs,{alt:false,dis:false,kalin:.1});kl.position.set((.5-.45)*bs-ox,(.31-.5)*bs-oy,.02);kg.add(kl);bg.add(kg);
  cg.add(bg);sahne.add(cg);
  const zip=new Yay(0,120,7),don=new Yay(0,60,7),se=new Yay(0,70,6);
  const selam=()=>{zip.v+=3.4;se.v+=9};
  const hit=new T.Mesh(new T.PlaneGeometry(pr*2.2,pr*2.2),new T.MeshBasicMaterial({visible:false}));hit.position.set(0,py,.3);dokun(hit,selam);cg.add(hit);
  HER.push(t=>{don.h=imlec.x*.12;const w=sin(t*5.2)*.5+.5,ara_=dilim(sin(t*.7),-.2,.3);
    kg.rotation.y=-.66;kg.rotation.z=-.05+(w-.5)*.42*ara_+se.x*.12;bg.rotation.z=don.x*-.5+sin(t*1.3)*.018;bg.rotation.y=don.x*1.6;bg.position.y=py+pr*.12+zip.x*.18+sin(t*1.6)*.012;bg.position.x=don.x*.5;lam.rotation.z=sin(t*1.2)*.08+se.x*.05});
  // baca dumanı
  const bx=(1098/1438-.5)*CW,by=CH*(1-168/572);
  for(let k=0;k<5;k++){const d=parca('duman',.92,{alt:false,kat:3,kalin:.1});cg.add(d);const f=k/5;
    HER.push(t=>{const v=(t*.13+f)%1,b=dilim(v,0,.22)*(1-dilim(v,.72,1));d.position.set(bx+v*1.5+sin(v*7+f*9)*.16,by+.1+v*2.7,-.12-v*.2);d.scale.setScalar(max(.001,b*(.5+v*.95)));d.rotation.z=v*2.6+f*6});
    dokun(d,()=>zip.v+=2)}
}

function yumakKur(){
  // gerçek 3D yumak: öbek öbek, üst üste sarılmış ipler; dönerken ışık sabit kalsın diye tek ışıklı malzeme bu
  const YR=.17,pos=[],nor=[],col=[],ix=[],S=26,K=5,e=.021;
  for(let k=0;k<11;k++){const ax=V(sin(k*2.4+.4),cos(k*1.9)*.9,sin(k*3.7+1)).normalize(),a=V(0,1,0).cross(ax);if(a.length()<.1)a.set(1,0,0);a.normalize();const b=ax.clone().cross(a);
    for(let q=-2;q<=2;q++){const kay=q*.037,R0=YR*.86+k*.0032,rr=Math.sqrt(R0*R0-kay*kay),bas=pos.length/3,ton=.8+.2*((k*7+q*3+20)%5)/4;
      for(let i=0;i<=S;i++){const th=i/S*2*PI,y=a.clone().multiplyScalar(cos(th)).addScaledVector(b,sin(th)),c=y.clone().multiplyScalar(rr).addScaledVector(ax,kay),n=c.clone().normalize();
        for(let j=0;j<=K;j++){const f=j/K*2*PI,m=n.clone().multiplyScalar(cos(f)).addScaledVector(ax,sin(f));pos.push(c.x+m.x*e,c.y+m.y*e,c.z+m.z*e);nor.push(m.x,m.y,m.z);const l=ton*(.45+.55*kis(cos(f)*.9+.2));col.push(l,l,l);
          if(i<S&&j<K){const w=bas+i*(K+1)+j;ix.push(w,w+K+1,w+1,w+1,w+K+1,w+K+2)}}}}}
  const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(ix);
  yumak=new T.Group;const ic=new T.Mesh(geo,new T.MeshLambertMaterial({color:'#f3b32f',vertexColors:true,side:T.DoubleSide}));yumak.add(ic);
  const gun=new T.DirectionalLight('#fff3d8',3.1);gun.position.set(-3,6,5);sahne.add(gun,new T.AmbientLight('#ffd9a0',1.15));
  const cek=new T.Mesh(new T.SphereGeometry(YR*.84,14,10),new T.MeshBasicMaterial({color:'#6b4308'}));yumak.add(cek);sahne.add(yumak);
  // yol: çatıdan aşağı, her katın altından bir o yana bir bu yana, sonunda bahçeye
  const N=[],Z=.24,s=EN/2+.32,led=r=>tabanY(r)-.1-LH-.36+.09+YR,anah=[];
  const ek=(x,y,z=Z)=>{N.push(V(x,y,z))};
  const tpY=TH+.1+CH+YR*.6;ek(0,tpY);const u0=1.55;
  const sol=-CW/2-.1;ek(sol*.5,ara(tpY,TH+.3,.5));ek(sol,TH+.42);anah.push([N.length-1,YOL[3].u+.12]);
  let yon=-1;
  for(let r=0;r<R;r++){const y=led(r),i=r*C,uu=[...Array(C)].map((_,c)=>ODA[i+c]),b=min(...uu),e=max(...uu),son=r===R-1;
    ek(yon*s,y+.5);ek(yon*(s-.08),y+.06);ek(yon*(s-.5),y);anah.push([N.length-1,TEL?b-.06:b-.18]);
    ek(-yon*(s-.5),y);anah.push([N.length-1,TEL?e+.2:e+.42]);ek(-yon*(s-.08),y);ek(-yon*(s+.12),y-.35);yon=-yon}
  ek(yon*(s+.3),YR+.02,.6);ek(yon*(s-.8),YR+.02,2.4);ek(0,YR+.02,3.6);anah.push([N.length-1,EV0+.9]);
  const eg=new T.CatmullRomCurve3(N,false,'centripetal'),L=N.length-1;
  const TS=TEL?620:900,tb=new T.TubeGeometry(eg,TS,.024,5);const cc=new Float32Array(tb.attributes.position.count*3);
  for(let i=0;i<cc.length/3;i++){const l=.72+.28*(tb.attributes.normal.getY(i)*.6+tb.attributes.normal.getZ(i)*.6)+.12*sin(i*.9);cc[i*3]=cc[i*3+1]=cc[i*3+2]=l}
  tb.setAttribute('color',new T.BufferAttribute(cc,3));
  ipTup=new T.Mesh(tb,malz({color:'#eab03a'}));sahne.add(ipTup);
  const uz=eg.getLengths(L*20),top=uz.at(-1),boyda=i=>uz[i*20]/top;
  const A=[[u0,0],...anah.map(([i,u])=>[u,boyda(i)])];
  let onceki=0;const pp=V(0,0,0),tt=V(0,0,0),ek_=V(0,0,0),dq=new T.Quaternion,durt=new Yay(0,140,7);
  dokun(cek,()=>durt.v+=5);
  HER.push(()=>{const u=duz.u;let i=1;while(i<A.length-1&&A[i][0]<u)i++;const a=A[i-1],b=A[i],s=ara(a[1],b[1],kis((u-a[0])/(b[0]-a[0])));
    eg.getPointAt(s,pp);eg.getTangentAt(s,tt);const yol=(s-onceki)*top;onceki=s;
    ek_.set(tt.y,-tt.x,0).normalize();if(ek_.lengthSq()<.5)ek_.set(0,0,1);
    dq.setFromAxisAngle(V(0,0,1),-Math.sign(tt.x||1)*yol/YR);ic.quaternion.premultiply(dq);
    yumak.position.copy(pp);yumak.position.y+=max(0,durt.x);yumak.scale.setScalar(ara(1.25,.8,s));
    tb.setDrawRange(0,floor(s*TS)*5*6)});
}

// tepe: yan yatırılmış yün küre
function tepe(x,y,z,rx,ry,rz,c,kr=3){
  const nu=max(2,round(PI*(ry+rz)/kr/1.55)),nv=PI*rx/kr;
  const g=new T.SphereGeometry(1,48,32),n=g.attributes.position,k=[],uv=g.attributes.uv;
  for(let i=0;i<n.count;i++){const X=n.getX(i),Y=n.getY(i),Z=n.getZ(i);n.setXYZ(i,Y,X,Z);const l=.42+.5*kis(X*.75+Z*.5)+.12*kis(Z);k.push(l,l,l);uv.setXY(i,uv.getY(i)*nv,uv.getX(i)*nu)}
  g.setAttribute('color',new T.Float32BufferAttribute(k,3));
  const m=new T.Mesh(g,malz({map:doku('cim',1),color:new T.Color(c).multiplyScalar(1.3),side:T.DoubleSide},1));m.position.set(x,y,z);m.scale.set(rx,ry,rz);
  m.userData.ust=(X,Z)=>{const a=1-((X-x)/rx)**2-((Z-z)/rz)**2;return y+ry*Math.sqrt(max(0,a))};return m;
}
function bitki(ad,b,x,y,z,ust,yerel=0){              // rüzgarda sallanan, dürtünce eğilen, istenirse yerden biten
  const p=parca(ad,b,{kalin:b*.07});p.position.set(x,y,z);ust.add(p);const s=new Yay(0,60,3.4),f=random()*9,bit=yerel?new Yay(0,90,8):null;
  dokun(p,()=>{s.v+=(random()<.5?-1:1)*4});
  HER.push(t=>{if(!ust.visible)return;p.rotation.z=sin(t*.9+f)*.01+s.x*.16;if(bit){bit.h=duz.u>yerel?1:0;const k=max(.001,bit.x);p.scale.set(ara(.6,1,kis(k))*k,k,k)}});return p;
}
function bulut(ad,b,x,y,z,ust,ipB=9,kl=.13){
  const g=new T.Group,p=parca(ad,b,{alt:false,kalin:b*kl,kat:16});g.add(p);
  if(ipB){g.add(ip(-p.userData.en*.24,b*.2,ipB,-.06),ip(p.userData.en*.2,b*.2,ipB,-.06))}
  g.position.set(x,y,z);ust.add(g);const s=new Yay(0,40,2.2),f=random()*9;dokun(p,()=>{s.v+=5});
  HER.push(t=>{if(!ust.visible)return;g.position.y=y+sin(t*.5+f)*b*.018+s.x*.14*b;g.rotation.z=sin(t*.4+f)*.01+s.x*.06;g.rotation.y=sin(t*.35+f)*.05});return g;
}

function acilisKur(){
  const g=GEC.on=new T.Group;sahne.add(g);const B=pozBas,Z0=B.p.z;
  // ad
  const d=Z0*(TEL?.5:.46),satir=[[0,1,2,3,4,5,6,7,8]],hedefEn=gorEn(d)*(TEL?min(.84,430/en):.56);
  const k=hedefEn/1300;const adG=new T.Group;adG.position.copy(ekran(B,d,0,TEL?.56:.6));g.add(adG);let alt=0;
  satir.forEach((s,si)=>{const x0=ISIM[s[0]][0],x1=ISIM[s.at(-1)][0]+ISIM[s.at(-1)][2],yy=0;
    s.forEach(i=>{const[x,y,w,h]=ISIM[i],m=new T.Group,p=parca('isim'+i,h*k,{alt:false,kalin:52*k,kat:18,ton:1.13});p.position.y=-h*k/2;m.add(p);
      const px=(x+w/2-(x0+x1)/2)*k,py=yy+(124-y)*k;m.add(ip(0,-20*k,Z0*.6,-28*k));
      m.position.set(px,py,0);adG.add(m);alt=min(alt,py-h*k);
      const sw=new Yay(0,34,3.4),yy_=new Yay(0,70,4.2),dn=new Yay(0,40,3.2),dus=new Yay(-.1,60,5);dus.h=-.1;setTimeout(()=>{dus.h=0;sw.v+=i%2?.8:-.8},250+i*85);
      dokun(p,q=>{sw.v+=(q?.x>0?-1:1)*3;yy_.v+=3;dn.v+=6});m.userData.sw=sw;
      HER.push(t=>{if(!g.visible)return;const a=dilim(duz.u,.15,1.35),yan=Math.sign(px||.1);
        m.position.set(px+a*a*yan*(1.2+abs(px)*.9),py-dus.x*Z0*.4+yy_.x*.06*k*100+a*a*d*.13,a*(i%3)*.5);
        m.rotation.z=sin(t*.8+i*.8)*.006+sw.x*.09-a*yan*.25;m.rotation.y=sin(t*.6+i)*.02+dn.x*.12+(imlec.sx||0)*.05+a*yan*-.7;m.rotation.x=-(imlec.sy||0)*.03})})});
  // cümle: isme asılı levha
  const LW=gorEn(d)*(TEL?min(.72,330/en):.36),c=document.createElement('canvas');c.width=TEL?1024:1500;c.height=TEL?312:264;{
    const x=c.getContext('2d'),f=TEL?56:54;zemin(x,c.width,c.height,'#666d32',1.1);dikis(x,c.width,c.height,20,'#f3e3c3');
    x.font=`700 ${f}px Archivo`;x.fillStyle='#fdf5e2';x.textAlign='center';x.shadowColor='#1a1c08';x.shadowBlur=6;x.shadowOffsetY=3;
    const s=satirla("Claude'u ve yapay zekâ araçlarını kendi işimde nasıl kullandığımı düz Türkçeyle gösteriyorum.".split(' '),q=>x.measureText(q).width,0,TEL?3:2).s;
    s.forEach((q,i)=>x.fillText(q,c.width/2,c.height/2+(i-(s.length-1)/2)*f*1.28+f*.34))}
  const LHh=LW*c.height/c.width,lv=new T.Group,lt=tuvalDoku(c),ly=new Yapi().kare([-LW/2,-LHh,.05],[LW/2,-LHh,.05],[LW/2,0,.05],[-LW/2,0,.05],(s,t)=>[s,t],()=>1);
  const on=new T.Mesh(ly.geo(),malz({map:lt}));lv.add(on,new T.Mesh(new Yapi().kutu(-LW/2,-LHh,-.12,LW/2,0,.045,.8).geo(),malz({map:doku('doku',1),color:'#4a5022'})));
  const ib=62*k;lv.add(ip(-LW*.36,-.1*k,ib,-.05),ip(LW*.36,-.1*k,ib,-.05));lv.position.set(0,alt-24*k,-.05);adG.add(lv);const ls=new Yay(0,30,3.2);dokun(on,()=>ls.v+=4);
  HER.push(t=>{if(!g.visible)return;const a=dilim(duz.u,.12,.95);lv.rotation.z=sin(t*.7)*.003+ls.x*.05;lv.rotation.x=(imlec.sy||0)*-.02+a*1.1;lv.position.y=alt-24*k-a*d*.45});
  // ay ve bulutlar, farklı derinliklerde: aralarından geçiyoruz
  const e=(f,x,y)=>ekran(B,Z0*f,x,y);
  let p=e(1.25,TEL?.8:.74,TEL?.2:.42);const ay=bulut('ay',gorEn(Z0)*(TEL?.15:.1),p.x,p.y,p.z,g,TEL?20:14);
  for(const[ad,f,b,x,y]of TEL?[['bulut1',.8,.34,-.95,-.02],['bulut2',1.3,.3,-.5,.2],['bulut3',.62,.24,1.02,-.24],['bulut1',.4,.4,-1.2,-.5],['bulut2',.3,.5,1.5,-.62]]
    :[['bulut1',.8,.17,-.8,.32],['bulut2',1.35,.2,-.42,.12],['bulut3',.7,.1,.93,.02],['bulut1',.36,.24,-1.05,-.2],['bulut2',.34,.3,1.08,-.16],['bulut3',1.5,.08,.4,.22]]){p=e(f,x,y);bulut(ad,gorEn(Z0*f)*b*.62,p.x,p.y,p.z,g,f<.5?0:20,f<.5?.05:.12)}
  // öndeki tepeler: evin altını saklar, ağaçlı
  const T1=(f,x,y,rx,ry,c)=>{const q=e(f,x,y),X=gorEn(Z0*f)*rx,m=tepe(q.x,q.y-X*ry,q.z,X,X*ry,X*.42,c,gorEn(Z0*f)/(TEL?4.6:7.5));g.add(m);return m};
  const h1=T1(.72,-.72,TEL?-.6:-.52,TEL?1.0:.62,.62,'#6d7535'),h2=T1(.62,.8,TEL?-.66:-.6,TEL?.95:.6,.6,'#838a3e'),h3=T1(.44,-.1,TEL?-.84:-.82,TEL?1.1:.75,.5,'#59612b');
  const dik=(h,ad,f,b)=>{const x=h.position.x+h.scale.x*f[0],z=h.position.z+h.scale.z*f[1];bitki(ad,gorEn(Z0*.6)*b,x,h.userData.ust(x,z)-.05,z,g)};
  const o=TEL?1.7:1;
  dik(h1,'agac1',[-.12,.1],.15*o);dik(h1,'agac3',[.08,-.1],.16*o);dik(h1,'agac2',[.27,.2],.1*o);dik(h1,'agac4',[-.36,.2],.12*o);
  dik(h2,'agac4',[.05,.1],.12*o);dik(h2,'agac1',[-.2,.15],.13*o);dik(h2,'agac3',[.25,0],.17*o);dik(h2,'cali',[-.38,.35],.055*o);
  for(const[ad,x,b]of[['lale1',-.42,.06],['papatya',-.33,.055],['lale3',-.24,.065],['mantar',-.1,.045],['cimen',.13,.04],['lale1',.2,.065],['papatya',.3,.06],['lale3',.39,.058],['cimen',-.5,.045],['mantar',.48,.05]])dik(h3,ad,[x*(TEL?.95:1),.3],b*.72*o);
}
function kaydirKur(){                                // açılıştaki küçük tabela
  const g=new T.Group,w=gorEn(pozBas.p.z*.4)*(TEL?min(.28,130/en):.1),h=w*.36,p=ekran(pozBas,pozBas.p.z*.4,TEL?0:.015,TEL?-.87:-.9);
  g.add(new T.Mesh(new Yapi().kare([-w/2,0,w*.03],[w/2,0,w*.03],[w/2,h,w*.03],[-w/2,h,w*.03],(s,t)=>[s,t],()=>1).geo(),malz({map:tuvalDoku(levha('Kaydır','','#7a1029',560,202))})),
    new T.Mesh(new Yapi().kutu(-w/2,0,-w*.03,w/2,h,w*.028,.8).geo(),malz({map:doku('doku',1),color:'#5d0c20'})),new T.Mesh(new Yapi().kutu(-w*.03,-h*2,-w*.03,w*.03,0,0,.5).geo(),malz({map:doku('doku',1),color:'#8d5632'})));
  g.position.copy(p);GEC.on.add(g);const s=new Yay(0,60,4);dokun(g.children[0],()=>{s.v+=5;scrollTo({top:scr*1.9/SON,behavior:'smooth'})});
  HER.push(t=>{if(!GEC.on.visible)return;const v=t%6,k=v<.9?abs(sin(v/.9*PI*2))*(1-v/.9):0;g.position.y=p.y+(k*.12-dilim(duz.u,.05,.5)*2.6)*h;g.rotation.z=s.x*.08});
}
function manzaraKur(){
  // evin arkasındaki dağlar (hep var), yer, sabah bahçesi
  for(const[x,z,rx,ry,c]of[[-EN*2.1,-16,EN*1.75,TH*.86,'#5d6530'],[EN*2,-19,EN*1.8,TH*.8,'#737b38'],[0,-34,EN*3.2,TH*.74,'#4d5428'],[-EN*4.6,-30,EN*2.4,TH*.9,'#6b3a33'],[EN*4.7,-32,EN*2.4,TH*.95,'#6b3a33']]){
    const m=tepe(x,-1,z,rx,ry,9,c);sahne.add(m);
    if(z>-20)for(const[ad,f,b]of[['agac1',-.3,2.6],['agac3',-.05,3],['agac2',.22,2.3],['agac4',.42,2.5]]){const X=x+rx*f,Z=z+2.5;bitki(ad,b,X,m.userData.ust(X,Z)-.1,Z,sahne)}}
  const s=GEC.son=new T.Group;sahne.add(s);const S=pozSon,ZS=S.p.z,ab=EV0;
  const yer=new T.PlaneGeometry(220,150,50,34),n=yer.attributes.position,k=[],uv=yer.attributes.uv,yk=(x,z)=>{const u=dilim(hypot(x/EN,(z-1)/6),.7,2.2);return u*(.9*sin(x*.21+1)*cos(z*.16)+.5*sin(z*.33+x*.1))};
  for(let i=0;i<n.count;i++){const x=n.getX(i),z=-n.getY(i),y=yk(x,z);n.setXYZ(i,x,y,z);const l=.78+.16*sin(x*.21+z*.2)+.1*y;k.push(l,l,l);uv.setXY(i,x/4.6,-z/4.6)}
  yer.setAttribute('color',new T.Float32BufferAttribute(k,3));s.add(new T.Mesh(yer,malz({map:doku('cim',1),color:new T.Color('#7f8740').multiplyScalar(1.3)},1)));
  // evin çevresi
  for(const[ad,x,z,b]of[['agac2',-1.0,1,5],['agac1',-1.5,-3,7],['agac4',1.05,.5,4.6],['agac3',1.45,-2,7.5],['cali',.82,2.4,1.8],['cali',-.78,2.6,1.7],['agac4',-2.2,2,5.2],['agac2',2.2,1.5,5.6],['agac1',2.9,-3,8],['agac3',-2.8,-3,8]])bitki(ad,b,x*EN,yk(x*EN,z),z,s,ab+.1);
  const cc=['lale1','lale2','lale3','papatya','mantar','cimen'];
  for(let i=0;i<(TEL?16:26);i++){const x=(i/(TEL?15:25)*2-1)*EN*(TEL?.95:1.5),z=3.4+(i*7%5)*.9;if(!TEL&&abs(x)<EN*.62)continue;bitki(cc[i%6],(1.05+(i*3%4)*.22)*(TEL?.75:1),x,yk(x,z),z,s,ab+.35+(i*5%9)*.05)}
  // güneş, tepenin ardından doğar
  const gp=ekran(S,ZS+24,TEL?.66:-.6,TEL?.56:.6),gb=gorEn(ZS+24)*(TEL?.24:.15),gn=parca('gunes',gb,{alt:false,kalin:gb*.14,kat:7});gn.position.copy(gp);s.add(gn);const gs=new Yay(0,50,3);dokun(gn,()=>gs.v+=8);
  gn.userData.m.fog=false;
  HER.push(t=>{const a=dilim(duz.u,EV0+.3,SON-.25);gn.position.y=gp.y-(1-a)*gb*3.2;gn.rotation.z=sin(t*.5)*.12+gs.x*.3;gn.scale.setScalar(1+gs.x*.03+.02*sin(t*1.7))});
  for(const[ad,f,x,y,b]of[['bulut1',1.25,TEL?-.6:.28,TEL?.72:.74,TEL?.3:.13],['bulut2',1.1,TEL?.3:-.24,TEL?.9:.83,TEL?.3:.14],['bulut3',1.3,TEL?-.9:.8,TEL?.4:.52,TEL?.14:.07]]){const p=ekran(S,ZS*f,x,y);bulut(ad,gorEn(ZS*f)*b*.62,p.x,p.y,p.z,s,40)}
  // önde robot: tabelası Instagram
  const d=TEL?16:13,w=gorEn(d)*(TEL?min(.82,420/en):.36),rp=ekran(S,d,TEL?0:.56,TEL?-.93:-.86),t1=tabela('tabela'),t2=tabela('sevinc');
  const rb=parca('tabela',1,{en:w,kalin:w*.05,tex:t1,oran:1000/567}),rg=new T.Group;rg.add(rb);rg.position.copy(rp);rg.lookAt(S.p.x,rp.y,S.p.z);s.add(rg);
  const X=gorEn(d),tm=tepe(rp.x,rp.y-X*(TEL?.42:.3)+w*.03,rp.z-w*.05,X*(TEL?.95:.52),X*(TEL?.42:.3),X*.2,'#6d7535',X/6);s.add(tm);
  if(!TEL){const q=ekran(S,d+3,-.78,-.8),Y=gorEn(d+3);const l=tepe(q.x,q.y-Y*.3,q.z,Y*.5,Y*.3,Y*.18,'#838a3e',Y/6);s.add(l);for(const[ad,f,b]of[['lale1',-.1,1.7],['papatya',.05,1.6],['lale3',.18,1.8],['mantar',.33,1.1],['cimen',-.25,1],['lale2',.45,1.4]]){const x=q.x+Y*.5*f,z=q.z+.4+f*1.6;bitki(ad,b*(oran<1?.55:1),x,l.userData.ust(x,z)-.05,z,s,ab+.7+f*.3)}}
  // her çiçek kendi derinliğinde durur: katlar iç içe geçmesin
  for(const[ad,f,b,z]of TEL?[['lale1',-.42,1.5,.1],['papatya',-.27,1.75,.17],['lale3',.28,1.75,.17],['lale2',.42,1.5,.1]]:[['lale3',-.49,2,.1],['papatya',-.32,2.4,.17],['lale1',.33,2.5,.17],['lale2',.49,2,.1]]){const v=V(w*f,0,-w*z).applyQuaternion(rg.quaternion).add(rp);bitki(ad,b*w/5.6,v.x,rp.y+w*(TEL?.2:.1),v.z,s,ab+1+abs(f)*.4).rotation.y=rg.rotation.y}
  const cik=new Yay(0,42,6),sev=new Yay(0,150,13),ry=rp.y;rb.userData.link='https://www.instagram.com/tech.ai.stuff/';rb.userData.ustunde=v=>{sev.h=v;rb.userData.m.map=v?t2:t1};TIK.push(rb);
  // yanında küçük GitHub levhası
  const gc=levha('GitHub','Kodlar burada','#666d32',760,360),gw=w*(TEL?.46:.4),gm=new T.Mesh(new Yapi().kare([-gw/2,0,.06],[gw/2,0,.06],[gw/2,gw*.474,.06],[-gw/2,gw*.474,.06],(s,t)=>[s,t],()=>1).geo(),malz({map:tuvalDoku(gc)})),gg=new T.Group;
  const git=TEL?ekran(S,d+2.2,-.62,-.42):(oran<1?ekran(S,d-1,-.12,-.93):ekran(S,d+1.2,.02,-.93));gg.position.copy(git);gg.add(gm,new T.Mesh(new Yapi().kutu(-gw/2,0,-.06,gw/2,gw*.474,.055,.8).geo(),malz({map:doku('doku',1),color:'#4a5022'},1)),new T.Mesh(new Yapi().kutu(-.07,-2.6,-.05,.07,0,.02,.5).geo(),malz({map:doku('doku',1),color:'#8d5632'},1)));s.add(gg);
  gm.userData.link='https://github.com/samasarvii';const gy=new Yay(0,150,13);gm.userData.ustunde=v=>gy.h=v;TIK.push(gm);const gcik=new Yay(0,50,6);
  HER.push(t=>{cik.h=duz.u>EV0+.95?1:0;gcik.h=duz.u>EV0+1.15?1:0;rg.position.y=ry-(1-cik.x)*w*.75+sev.x*w*.03;rb.rotation.z=sin(t*1.4)*.015+sev.x*sin(t*9)*.02;rb.scale.setScalar(1+sev.x*.04);
    gg.position.y=git.y-(1-gcik.x)*4.5;gg.rotation.z=.04+sin(t*1.1)*.012;gg.scale.setScalar(1+gy.x*.06)});
}
function tabela(k){
  const c=document.createElement('canvas');c.width=1000;c.height=567;const x=c.getContext('2d');x.drawImage(R_[k],0,0,1000,567);
  const s='@TECH.AI.STUFF',h=harfler(s),b=min(92,880/genis(h)*88);yazCiz(x,s,(1000-genis(h)*b/88)/2,567*.782-b/2,b,'#8a1230');return tuvalDoku(c);
}
function kelebekKur(){                               // imleci (ya da son dokunduğun yeri) izler
  const im=R_.kelebek,b=1,w=b*im.width/im.height/2,m=malz({map:doku('kelebek'),alphaTest:.5,alphaToCoverage:true,side:T.DoubleSide});
  const k=(a,c,u0,u1)=>new T.Mesh(new Yapi().kare([a,-b/2,0],[c,-b/2,0],[c,b/2,0],[a,b/2,0],(s,t)=>[ara(u0,u1,s),t],()=>1).geo(),m);
  const g=kelebek=new T.Group,sl=k(-w,0,0,.5),sg=k(0,w,.5,1);g.add(sl,sg);sahne.add(g);const h=V(0,0,0),v=V(0,0,0),yer=V(0,0,0),q=V(0,0,0);let ilk=1;
  HER.push((t,dt)=>{const d=kam.position.distanceTo(bak)*.55,hx=imlec.var&&!TEL?imlec.x*.86+.08:(sin(t*.12)>0?1:-1)*(TEL?.8:.8)+.04*sin(t*.5),hy=imlec.var&&!TEL?imlec.y*.8+.12:.2+.12*sin(t*.3);
    h.set((hx+sin(t*1.1)*.02)*d*TAN*oran,(hy+sin(t*1.4)*.02)*d*TAN,-d);                               // kamera uzayında uçar
    if(ilk){yer.copy(h);ilk=0}q.copy(h).sub(yer);yer.addScaledVector(q,1-exp(-dt*2.2));v.lerp(q,.1);
    g.position.copy(yer).applyMatrix4(kam.matrixWorld);g.quaternion.copy(kam.quaternion);g.rotateZ(kis(-v.x/d*1.6,-.7,.7));g.rotateX(-.35);
    g.scale.setScalar(d*(TEL?.036:.042));const a=.25+.95*abs(sin(t*(4+min(9,v.length()*4/d))));sl.rotation.y=a;sg.rotation.y=-a});
}

/* ---------- akış ---------- */
const duz={u:0,h:0};let bak=V(0,0,0),poz=V(0,0,0),dal=null,sonT=0,scr=1,calis=false;
const scrU=()=>kis(scrollY/scr)*SON;
function boyutla(){
  en=innerWidth;boyu=tuval.clientHeight||innerHeight;oran=en/boyu;cizici.setSize(en,boyu,false);kam.aspect=oran;kam.updateProjectionMatrix();
  document.getElementById('yol').style.height=(SON*.92+1)*100+'vh';scr=document.documentElement.scrollHeight-innerHeight;
}
function kare(ms){
  requestAnimationFrame(kare);if(!calis)return;
  const t=ms/1000,dt=min(.05,t-sonT||.016);sonT=t;
  duz.h=scrU();duz.u+=(duz.h-duz.u)*(1-exp(-dt*7));if(abs(duz.h-duz.u)<.0004)duz.u=duz.h;
  const u=duz.u,N=dt>.02?3:2;for(const y of YAYLAR)for(let i=0;i<N;i++)y.adim(dt/N);
  yolda(u,_p,_q);
  imlec.sx=ara(imlec.sx||0,imlec.x,1-exp(-dt*3));imlec.sy=ara(imlec.sy||0,imlec.y,1-exp(-dt*3));
  const uz=_p.distanceTo(_q);_p.x+=imlec.sx*uz*(TEL?.012:.032);_p.y+=imlec.sy*uz*(TEL?.008:.018);
  if(dal){dal.t=min(1,dal.t+dt/.62);const k=dal.t**2.2;_p.lerp(dal.p,k);_q.lerp(dal.q,yum(dal.t))}
  poz.copy(_p);bak.copy(_q);kam.position.copy(poz);kam.up.set(sin((duz.h-u)*.02),1,0).normalize();kam.lookAt(bak);kam.updateMatrixWorld();
  const D=uz*24;gok.position.copy(kam.position).addScaledVector(kam.getWorldDirection(_a2),D*.9);gok.quaternion.copy(kam.quaternion);gok.scale.set(D*TAN*oran*1.02,D*TAN*1.02,1);
  kam.far=D*1.2;kam.near=max(.05,uz*.02);kam.updateProjectionMatrix();
  const tk=6.4;gokM.map.repeat.set(tk*oran*.62,tk*.62);gokM.map.offset.set(poz.x*.022,poz.y*.03-uz*.004);
  sahne.fog.near=uz*1.25;sahne.fog.far=uz*4.6+30;
  const sb=dilim(u,EV0-.6,SON-.5);if(sb!==kare.sb){kare.sb=sb;gokBoya(sb);_b2.setRGB(ara(.94,1.02,sb),ara(.86,1,sb),ara(.86,.95,sb));for(const m of DIS)m.color.copy(m.userData.ana).multiply(_b2)}
  GEC.on.visible=u<1.9;GEC.son.visible=u>EV0-(TEL?2.2:1.7);
  // odalar sırayla açılır, geri çıkınca kapanır
  let yakin=-1,ym=9;
  for(const o of ODALAR){const a=u>ODA[o.i]-(TEL?.4:.5);if(a!==o.acik){o.acik=a;o.ac.h=a?1:0;o.sal.v+=a?6:-3;if(a)setTimeout(()=>{if(o.acik){o.pop.h=1;o.sal.v+=2}},260);else o.pop.h=0}
    const m=abs(u-ODA[o.i]);if(m<ym){ym=m;yakin=o.i}
    o.one.h=o.i===secili||(TEL&&secili<0&&o.i===yakin&&m<.3)?1:0;odaAdim(o,t,dt)}
  if(TEL)for(const o of ODALAR)if(secili<0)o.one.h=o.i===yakin&&ym<.3?1:0;
  for(const f of HER)f(t,dt);
  cizici.render(sahne,kam);
  // cihaz zorlanıyorsa çözünürlüğü biraz düşür
  yavas=yavas*.97+dt*.03;if(++sayac>90&&yavas>.029&&cizici.getPixelRatio()>1){sayac=0;yavas=.016;cizici.setPixelRatio(max(1,cizici.getPixelRatio()*.75));cizici.setSize(en,boyu,false)}
}
let yavas=.016,sayac=0;
const _a2=V(0,0,0),_b2=renk('#fff');

/* ---------- dokunma ---------- */
const isin=new T.Raycaster,nokta=new T.Vector2;let ustu=null;
function sec(e){
  nokta.set(e.clientX/en*2-1,-(e.clientY/boyu)*2+1);isin.setFromCamera(nokta,kam);
  const a=isin.intersectObjects(TIK.filter(m=>{for(let p=m;p;p=p.parent)if(!p.visible)return false;return true}),false);
  for(const h of a){const d=h.object.userData;
    if(d.oda===undefined&&!d.link&&h.object.material.alphaTest&&h.uv&&!dolu(h))continue;
    if(d.oda!==undefined&&!ODALAR[d.oda].acik)continue;return h}
  return null;
}
const alfa={};                                       // kesik parçanın boş köşesine tıklanmasın
function dolu(h){const im=h.object.material.map.image;let a=alfa[im.src];if(!a){const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,48,48);a=alfa[im.src]=x.getImageData(0,0,48,48).data}
  return a[((min(47,(1-h.uv.y)*48|0))*48+min(47,h.uv.x*48|0))*4+3]>90}
function git(url){location.href=url}
function gir(i){                                     // odanın içine dal, sonra sayfası açılsın
  const o=ODALAR[i],x=odaX(i),y=tabanY(i/C|0)+.85;o.durt.v-=5;dal={t:0,p:V(x,y,.55),q:V(x,y-.05,-1.5)};document.body.classList.add('dal');setTimeout(()=>git(o.link),560);
  setTimeout(()=>{dal=null;document.body.classList.remove('dal')},4200);                               // gidemezse geri dön
}
function dinle(){
  let bekle=0;
  addEventListener('pointermove',e=>{imlec.x=e.clientX/en*2-1;imlec.y=-(e.clientY/boyu)*2+1;if(e.pointerType!=='mouse')return;imlec.var=1;
    if(bekle)return;bekle=1;requestAnimationFrame(()=>{bekle=0;const h=sec(e),d=h?.object.userData;secili=d?.oda??-1;
      if(ustu&&ustu!==h?.object){ustu.userData.ustunde?.(0);ustu=null}
      if(h&&ustu!==h.object){ustu=h.object;d.ustunde?.(1);if(d.dokun&&h.object.geometry.type!=='PlaneGeometry')d.dokun(h.point.clone().sub(kam.position))}
      tuval.style.cursor=d&&(d.oda!==undefined||d.link||d.dokun)?'pointer':''})},{passive:true});
  document.addEventListener('pointerleave',()=>{imlec.x=imlec.y=0;imlec.var=0;secili=-1});
  tuval.addEventListener('click',e=>{imlec.x=e.clientX/en*2-1;imlec.y=-(e.clientY/boyu)*2+1;imlec.var=1;if(dal)return;const h=sec(e);if(!h)return;const d=h.object.userData;
    if(d.oda!==undefined)gir(d.oda);else if(d.link)git(d.link);else d.dokun(h.point.clone().sub(kam.position))});
  if(TEL)addEventListener('pointerup',()=>setTimeout(()=>{imlec.x=imlec.y=0},900));
  addEventListener('resize',()=>{if(innerWidth!==en&&(innerWidth<700!==TEL||(innerWidth/innerHeight<.8?2:3)!==C))return location.reload();if(innerWidth!==en||abs((tuval.clientHeight||innerHeight)-boyu)>1)boyutla()});
  document.addEventListener('visibilitychange',()=>{calis=!document.hidden;sonT=performance.now()/1000});
  addEventListener('pageshow',e=>{if(e.persisted){dal=null;document.body.classList.remove('dal')}});
  // klavye: görünmez liste gerçek link; odaklanınca kamera o odaya gider
  document.querySelectorAll('#ev a').forEach((a,i)=>{a.addEventListener('focus',()=>{if(!a.matches(':focus-visible'))return;secili=i;scrollTo({top:ODA[i]/SON*scr})});a.addEventListener('blur',()=>secili=-1)});
  document.querySelectorAll('footer a').forEach(a=>a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))scrollTo({top:scr})}));
}

export async function baslat(say){
  cizici=new T.WebGLRenderer({canvas:tuval,antialias:true,powerPreference:'high-performance'});   // yoksa hata verir, düz ev kalır
  const K=Object.entries(DOSYA);let n=0;
  await Promise.all([document.fonts.load('650 40px Archivo','ğİş'),...K.map(([k,u])=>resim(k,u).then(()=>say(++n/K.length)))]);
  cizici.setPixelRatio(min(devicePixelRatio||1,2));cizici.toneMapping=T.NoToneMapping;
  sahne=new T.Scene;sahne.fog=new T.Fog('#5a0a20',10,60);kam=new T.PerspectiveCamera(FOV,oran,.1,400);
  boyu=tuval.clientHeight||innerHeight;oran=en/boyu;
  yolKur();gokKur();evKur();for(let i=0;i<ISLER.length;i++)odaKur(i);yumakKur();acilisKur();kaydirKur();manzaraKur();kelebekKur();
  boyutla();dinle();
  duz.u=duz.h=scrU();
  // her şeyi bir kez çiz ki kaydırırken takılmasın
  GEC.on.visible=GEC.son.visible=true;kam.position.copy(pozSon.p);kam.lookAt(pozSon.q);sahne.traverse(o=>{if(o.isMesh)o.userData.fc=o.frustumCulled,o.frustumCulled=false});cizici.render(sahne,kam);sahne.traverse(o=>{if(o.isMesh)o.frustumCulled=o.userData.fc});
  calis=true;requestAnimationFrame(kare);
  Object.assign(window,{__ev:{duz,YOL,ODA,cizici,get SON(){return SON},get scr(){return scr}}});
}
