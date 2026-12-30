/**
 * The pictures of the map (public/assets/road/), never made by hand.
 *   node scripts/build-road.mjs [folder of masters]
 * The masters are in `new title_art/chat copies/` (ignored by git). It makes:
 *   - the figures on the road, cut from two painted sheets of 6 by 4 (`NAMES`, in the sheets' order). They come from the stone-grey sheet,
 *     bar `PINK`. All are at one scale, 370 pixels to a full figure (`FULL` in roadScene.ts), and each stands on the middle of its picture;
 *   - `hand`, the Ossifex's hand coming down out of his sleeve: the bones of the holding arm from the wrist down, never more of that
 *     arm (it has an elbow too many), and a sleeve cut from the cloak he wears. Prints where its fingertips are, for `HAND` in roadScene.ts;
 *   - `lordarms`, the Ossifex as he waits at the end of Act IV, his sides and foot let go into smoke.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const SRC = resolve(process.argv[2] ?? join(root, 'new title_art/chat copies'));
const OUT = join(root, 'public/assets/road');
const NAMES = ['player', 'start', 'combat', 'elite_combat', 'campfire', 'bonelord', 'anvil', 'altar', 'flock', 'carving', 'totem', 'goobert', 'mycologist', 'cost', 'dungeon', 'cave', 'choice', 'items', 'unknown', 'f_weaver', 'f_zealot', 'f_begotten', 'f_lord'];
/** 2 lies on pink, 3 on grey stone */
const SHEETS = { 2: 'Gemini_Generated_Image_2cf1684889753199.jpeg', 3: 'Gemini_Generated_Image_d6cf2669a27f8032.jpeg' };
const PINK = new Set(['bonelord', 'choice', 'f_lord']);
/** Gaps in a figure where the sheet still shows through, by share of its width and height */
const HOLES = {flock:[[.57,.64],[.72,.62]],f_begotten:[[.5,.78],[.47,.7]],f_weaver:[[.13,.45],[.16,.6]]};

/** Cuts a sheet: its background is found from the border inwards, so the ink outline is where it stops */
const cutSheet = async ([u, s]) => {
  const i=new Image();i.src=u;await i.decode();
  const W=i.width,H=i.height;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(i,0,0);
  const im=g.getImageData(0,0,W,H),d=im.data;
  const bgOf=k=>{const R=d[k],G=d[k+1],B=d[k+2];
  if(s===2)return R-G>70&&B-G>25&&R>110;
  const m=Math.max(R,G,B),n=Math.min(R,G,B);
  return m>=26&&m<=86&&m-n<=15&&R<=G+7};
  const st=new Uint8Array(W*H);
  const q=[];
  const push=j=>{if(!st[j]&&bgOf(j*4)){st[j]=1;q.push(j)}};
  for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}
  if(s===2){for(let j=0;j<W*H;j++)push(j)}
  while(q.length){const j=q.pop(),x=j%W,y=j/W|0;
  if(x)push(j-1);
  if(x<W-1)push(j+1);
  if(y)push(j-W);
  if(y<H-1)push(j+W)}
  // pieces: what is left, grouped by the sheet's 6x4 cells through its own connected body
  const lab=new Int32Array(W*H);
  const comps=[];
  for(let j=0;j<W*H;j++)if(!st[j]&&!lab[j]){const id=comps.length+1;
  let n=0,sx=0,sy=0,x0=W,x1=0,y0=H,y1=0;
  const z=[j];
  lab[j]=id;
  while(z.length){const k=z.pop(),x=k%W,y=k/W|0;n++;sx+=x;sy+=y;
  if(x<x0)x0=x;
  if(x>x1)x1=x;
  if(y<y0)y0=y;
  if(y>y1)y1=y;
  for(const m of[k-1,k+1,k-W,k+W])if(m>=0&&m<W*H&&!st[m]&&!lab[m]){lab[m]=id;z.push(m)}}comps.push({id,n,x:sx/n,y:sy/n,x0,x1,y0,y1})}
  const big=comps.filter(c=>c.n>9000).sort((a,b)=>b.n-a.n);
  const out=[];
  const cells={};
  for(const c of big){const k=Math.floor(c.y/(H/4))*6+Math.floor(c.x/(W/6));(cells[k]??=[]).push(c)}
  for(let k=0;k<23;k++){const m=cells[k];
  if(!m){out.push([k,null]);continue}const a=m[0];
  let{x0,x1,y0,y1}=a;
  const keep=new Set([a.id]);
  for(const c of comps)if(c!==a&&c.n>(s===3?60:14)&&c.x>x0-30&&c.x<x1+30&&c.y>y0-(k===6||k===7?70:20)&&c.y<y1+4){keep.add(c.id)}
  for(const c of comps)if(keep.has(c.id)){x0=Math.min(x0,c.x0);x1=Math.max(x1,c.x1);y0=Math.min(y0,c.y0);y1=Math.max(y1,c.y1)}
  x0-=4;y0-=4;x1+=4;y1+=4;
  const w=x1-x0+1,h=y1-y0+1;
  const e=document.createElement('canvas');e.width=w;e.height=h;
  const G=e.getContext('2d');
  const o=G.createImageData(w,h);
  const al=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&keep.has(lab[y*W+x])?1:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x+x0,Y=y+y0;
  if(X<0||Y<0||X>=W||Y>=H)continue;
  let a=0,t=0;
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const f=(2-Math.abs(u))*(2-Math.abs(v));a+=f*al(X+u,Y+v);t+=f}a/=t;a=Math.max(0,Math.min(1,a*1.7-.7));
  if(!a)continue;
  const j=(Y*W+X)*4,l=(y*w+x)*4;
  let[R,Gr,B]=[d[j],d[j+1],d[j+2]];
  if(s===2){const ex=Math.max(0,Math.min(R-Gr,B-Gr+14));
  let nr=0;
  for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++)if(!al(X+u,Y+v))nr++;
  if(nr&&R-Gr>26&&B-Gr>4){R=Gr+(R-Gr)*.15;B=Gr}}
  o.data[l]=R;o.data[l+1]=Gr;o.data[l+2]=B;o.data[l+3]=a*255}
  G.putImageData(o,0,0);out.push([k,e.toDataURL('image/png'),w,h])}return{out,big:big.length}
};

/** One figure, tidied: specks of the sheet dropped, its holes opened, its base put in the middle */
const tidy = async ([u, h, n]) => {
  const i=new Image();i.src=u;await i.decode();
  const W=i.width,H=i.height,c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(i,0,0);
  const im=g.getImageData(0,0,W,H),d=im.data;
  // specks of the sheet's stone that came along: small loose bodies at the sides or under the base
  const lab=new Int32Array(W*H),cs=[];
  for(let j=0;j<W*H;j++)if(d[j*4+3]>20&&!lab[j]){const id=cs.length+1;
  let k=0,s=0,l=0;
  const z=[j];
  lab[j]=id;
  while(z.length){const q=z.pop();k++;l+=d[q*4]+d[q*4+1]+d[q*4+2];s+=Math.max(d[q*4],d[q*4+1],d[q*4+2])-Math.min(d[q*4],d[q*4+1],d[q*4+2]);
  for(const m of[q-1,q+1,q-W,q+W])if(m>=0&&m<W*H&&d[m*4+3]>20&&!lab[m]){lab[m]=id;z.push(m)}}cs.push({id,k,s:s/k,l:l/k/3})}
  const main=cs.reduce((a,b)=>a.k>b.k?a:b);
  const drop=new Set(cs.filter(c=>c!==main&&!(c.s>40||(n==='f_begotten'&&c.k>400))).map(c=>c.id));
  for(let j=0;j<W*H;j++)if(drop.has(lab[j]))d[j*4+3]=0;
  for(const[fx,fy]of h){const z=[Math.round(fy*H)*W+Math.round(fx*W)];
  const t=[...d.slice(z[0]*4,z[0]*4+3)];
  if(Math.max(...t)<24||Math.max(...t)-Math.min(...t)>16)continue;
  const seen=new Set(z);
  while(z.length){const q=z.pop();
  d[q*4+3]=0;
  for(const m of[q-1,q+1,q-W,q+W])if(!seen.has(m)&&Math.max(d[m*4],d[m*4+1],d[m*4+2])>25&&Math.abs(d[m*4]-t[0])<20&&Math.abs(d[m*4+2]-t[2])<20&&seen.size<4000){seen.add(m);z.push(m)}}}
  if(n==='unknown')for(let y=Math.floor(H*.88);y<H;y++)for(let x=0;x<W;x++)if(y>H*.905||x<W*.18)d[(y*W+x)*4+3]*=y>H*.905?0:1;
  g.putImageData(im,0,0);
  let x0=W,x1=0,y0=H,y1=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>20){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  // the base's middle must be the picture's middle, since it stands and topples about it
  let a=W,z=0;
  for(let y=y1-60;y<y1-12;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>120){a=Math.min(a,x);z=Math.max(z,x)}const m=(a+z)/2,hw=Math.ceil(Math.max(m-x0,x1-m))+5;
  const e=document.createElement('canvas');e.width=hw*2;e.height=y1-y0+10;e.getContext('2d').drawImage(c,Math.round(hw-m),5-y0);
  return[e.toDataURL('image/webp',.93),e.width,e.height]
};

const makeHand = async ([h, cl]) => {
  const load=async u=>{const i=new Image();i.src=u;await i.decode();
  return i};
  const H=await load(h);
  const Q=2.1; // out pixels to one stage pixel
  const hs=.333*Q, as=.33*Q*2.037/1.01; // from each picture's own pixels
  const W=760,HT=1700;
  const c=document.createElement('canvas');c.width=W;c.height=HT;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';
  // hand mask: bone and red wraps, grown over their ink line
  const hc=document.createElement('canvas');hc.width=H.width;hc.height=H.height;
  const hg=hc.getContext('2d',{willReadFrequently:true});
  const hx=d=>600+(d-1092)*1.01*1.077, hy=d=>112.5+d*1.01*1.077/2.2725;
  const poly=[[1290,470],[1318,440],[1322,335],[1326,240],[1346,204],[1350,150],[1385,112],[1432,103],[1480,96],[1560,120],[2100,200],[2100,2100],[900,2100],[900,900],[1190,700]];
  hg.beginPath();poly.forEach(([x,y],i)=>hg[i?'lineTo':'moveTo'](hx(x),hy(y)));
  hg.closePath();
  hg.clip();
  hg.drawImage(H,0,0);
  const hw=H.width,hh=H.height,im=hg.getImageData(0,0,hw,hh),d=im.data;
  let m=new Uint8Array(hw*hh);
  for(let j=0;j<hw*hh;j++){const[R,G,B,Al]=[d[j*4],d[j*4+1],d[j*4+2],d[j*4+3]];
  const l=.3*R+.59*G+.11*B;
  if(Al>200&&((l>92&&R-B>14||l>44&&R-B>13&&(j/hw|0)>hy(900))||(R>80&&R-G>45)))m[j]=1}
  // biggest connected body after growing by 6
  const grow=(m,n)=>{let a=m;
  for(const v of[1,hw]){const o=new Uint8Array(a.length);
  for(let j=0;j<a.length;j++)if(a[j])for(let k=-n;k<=n;k++){const q=j+k*v;
  if(q>=0&&q<o.length)o[q]=1}a=o}return a};
  const shrink=(m,n)=>{const i=m.map(v=>1-v);
  return grow(i,n).map(v=>1-v)};
  let g1=grow(m,6);
  const lab=new Int32Array(hw*hh);
  let best=0,bn=0,id=0;
  for(let j=0;j<hw*hh;j++)if(g1[j]&&!lab[j]){id++;
  let n=0;
  const z=[j];
  lab[j]=id;
  while(z.length){const k=z.pop();n++;
  for(const q of[k-1,k+1,k-hw,k+hw])if(q>=0&&q<g1.length&&g1[q]&&!lab[q]){lab[q]=id;z.push(q)}}if(n>bn){bn=n;best=id}}
  let f=new Uint8Array(hw*hh);
  for(let j=0;j<f.length;j++)f[j]=lab[j]===best?1:0;f=shrink(f,1);
  for(let y=1;y<hh-1;y++)for(let x=1;x<hw-1;x++){const j=y*hw+x;
  let s=0;
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)s+=f[j+u+v*hw];
  d[j*4+3]=Math.min(d[j*4+3],s/9*255)}hg.putImageData(im,0,0);
  // where the hand sits
  const HX=x=>(hx(x)-hx(1432))*hs+380,HY=y=>(hy(y)-hy(110))*hs+1010;
  // the sleeve: his own cloak where its folds hang straight, cut to a sleeve whose mouth faces the floor
  const ch=x=>{const v=Math.sin(x*127.1+3.7)*43758.5;
  return v-Math.floor(v)};
  const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return x*x*(3-2*x)};
  const wristX=HX(1432),wristY=HY(330);
  const cs=.70;
  const CX=x=>wristX+(x-405)*cs,CY=y=>wristY+(y-862)*cs; // cloth in the crop's units: 1240 to 840 of the picture's own
  // the mouth: strips of unlike length, longest at the sides, each torn to a point
  const strips=[];
  for(let x=60,n=0;x<752;n++){const w=16+34*ch(n);strips.push([x,Math.min(752,x+w),ch(n+40)]);x+=w}
  const hem=(x,back)=>{const u=(x-405)/345;
  const q=strips.find(r=>x>=r[0]&&x<=r[1])??[x,x+1,0];
  const t=(x-q[0])/(q[1]-q[0]);
  const peak=.3+.4*q[2];
  const tri=t<peak?t/peak:(1-t)/(1-peak);
  return 846+(back?-26:0)+(1-u*u)*(back?-6:22)+tri**1.35*(18+104*q[2]*(.45+.55*Math.abs(u)))+3*Math.sin(x*.9)};
  const side=(y,r)=>{const k=sm(200,860,y);
  const n=7*Math.sin(y*.017+(r?2:0))+2.4*Math.sin(y*.061+r*3)+(ch(Math.round(y/7)+(r?500:0))>.86?5:0);
  return r?mixv(664,752,k)+n:mixv(150,60,k)-n};function mixv(a,b,t){return a+(b-a)*t}
  const shape=(g,back)=>{g.beginPath();
  g.moveTo(CX(side(-900,0)),-10);
  for(let y=-600;y<860;y+=7)g.lineTo(CX(side(y,0)),CY(y));
  for(let x=60;x<=752;x+=2)g.lineTo(CX(x),CY(hem(x,back)));
  for(let y=860;y>-600;y-=7)g.lineTo(CX(side(y,1)),CY(y));
  g.lineTo(CX(side(-900,1)),-10);
  g.closePath()};
  const B=await load(cl);
  // the far lip of the mouth, in the dark
  g.save();
  g.translate(0,-4);shape(g,true);
  g.fillStyle='#060505';
  g.fill();
  g.restore();
  g.drawImage(hc,HX(1092)-hx(1092)*hs,HY(0)-hy(0)*hs,hw*hs,hh*hs);
  // the hand lies in the sleeve's shadow where it comes out
  {const q=g.getImageData(0,0,W,HT),z=q.data;
  for(let y=0;y<HT;y++){const f=.16+.84*sm(CY(850),CY(1040),y);
  for(let x=0;x<W;x++){const k=(y*W+x)*4;z[k]*=f;z[k+1]*=f;z[k+2]*=f}}g.putImageData(q,0,0)}
  const ac=document.createElement('canvas');ac.width=W;ac.height=HT;
  const ag=ac.getContext('2d');
  ag.imageSmoothingQuality='high';shape(ag,false);
  ag.save();
  ag.clip();
  ag.fillStyle='#040404';
  ag.fillRect(0,0,W,HT);
  const u=1240/840;
  ag.drawImage(B,0,450,840,675,CX(0),CY(0),1240*cs,675*u*cs);
  const v=ag.createLinearGradient(0,CY(60),0,CY(400));v.addColorStop(0,'rgba(4,4,4,1)');v.addColorStop(.35,'rgba(4,4,4,.86)');v.addColorStop(1,'rgba(4,4,4,0)');
  ag.fillStyle=v;
  ag.fillRect(0,0,W,CY(400));
  ag.restore();
  {const q=ag.getImageData(0,0,W,HT),z=q.data;
  for(let k=0;k<z.length;k+=4)for(let c=0;c<3;c++)z[k+c]=Math.min(255,z[k+c]*1.42);
  ag.putImageData(q,0,0)}
  ag.lineJoin='round';
  ag.lineWidth=5;
  ag.strokeStyle='#020202';shape(ag,false);
  ag.stroke();
  g.drawImage(ac,0,0);
  const out=g.getImageData(0,0,W,HT).data;
  let X0=W,X1=0,Y1=0;
  for(let y=0;y<HT;y++)for(let x=0;x<W;x++)if(out[(y*W+x)*4+3]>30){X0=Math.min(X0,x);X1=Math.max(X1,x);Y1=Math.max(Y1,y)}
  const e=document.createElement('canvas');e.width=X1-X0+9;e.height=Y1+5;e.getContext('2d').drawImage(c,-X0+4,0);
  const T=[[1315,1870],[1482,1980],[1692,1840]].map(([x,y])=>[+((HX(x)-X0+4)/e.width).toFixed(3),+((HY(y))/e.height).toFixed(3)]);
  return[e.toDataURL('image/webp',.92),{w:e.width,h:e.height,stage:e.width/Q,tips:T}]
};

const makeLord = async (u) => {
  const i=new Image();i.src=u;await i.decode();
  const W=1500,H=Math.round(1500*i.height/i.width),c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(i,0,0,W,H);
  const im=g.getImageData(0,0,W,H),d=im.data;
  const s=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return x*x*(3-2*x)};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4+3;
  const v=y/H,e=Math.min(x,W-1-x)/W;
  const n=.030*Math.sin(y*.041+Math.sin(y*.013)*3)+.018*Math.sin(y*.11);
  const m=.02*Math.sin(x*.05+Math.sin(x*.017)*2);
  d[k]*=(v<.4?1:s(0,.14*s(.4,.62,v)+.001,e+n*s(.4,.6,v)-.02*s(.4,.6,v)))*(1-s(.86,.995,v+m))}
  g.putImageData(im,0,0);
  return c.toDataURL('image/webp',.9)
};

const read = (file, type) => `data:image/${type};base64,${readFileSync(join(SRC, file)).toString('base64')}`;
const save = (name, data) => {
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  if (!data.startsWith('data:image/webp') || bytes.length < 2500) throw new Error(`${name} came out blank`);
  writeFileSync(join(OUT, `${name}.webp`), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)} KB`);
};

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const sheet of [2, 3]) {
    const { out } = await page.evaluate(cutSheet, [read(SHEETS[sheet], 'jpeg'), sheet]);
    for (const [k, cut] of out) {
      const name = NAMES[k];
      if (PINK.has(name) !== (sheet === 2)) continue;
      if (!cut) throw new Error(`${name} is missing from its sheet`);
      const [data] = await page.evaluate(tidy, [cut, HOLES[name] ?? [], name]);
      save(name, data);
    }
  }
  const [hand, places] = await page.evaluate(makeHand, [read('arm_right_hold.webp', 'webp'), read('ossifex_body.webp', 'webp')]);
  save('hand', hand);
  console.log(JSON.stringify(places));
  save('lordarms', await page.evaluate(makeLord, read('ossifex_title_hands.webp', 'webp')));
} finally {
  await browser.close();
}
