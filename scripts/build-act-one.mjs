/**
 * The pictures of Act I's cutscene (public/assets/cutscenes/act1/), never made by hand.
 *   node scripts/build-act-one.mjs "<folder of masters>"   cuts the painted hill into sky and ground and hangs the doors
 *   node scripts/build-act-one.mjs                         only the stills, taken from the living scene itself
 * Run it again after any change to src/components/cutscene/ or to the title's threads (title/titleRig, titleShaders).
 * Needs a Chromium that Playwright can find, and a graphics card: the scene refuses to be drawn without one.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/assets/cutscenes/act1');
const { chromium } = createRequire(import.meta.url)('playwright');
const HOST = 'http://cutscene.invalid/';
/** The masters by name: the hill, the gate with an open doorway, the door with the lock, the door without */
const MASTERS = [
  'Gemini_Generated_Image_a0f4bd56fdbc00ba.jpeg',
  'Gemini_Generated_Image_3351f47607711fb6.png',
  'Gemini_Generated_Image_08f11d0de70131f0.png',
  'Gemini_Generated_Image_91b62a000700ff11.png',
];
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const save = (name, data) => {
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  if (!data.startsWith('data:image/webp') || bytes.length < 20000) throw new Error(`${name} came out blank`);
  writeFileSync(join(out, `${name}.webp`), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)} KB`);
};

/** Runs in the page. Heights are read off the hill at 1600 wide: G is the ground's own line, T one above all that stands on it. */
const cut = async([h,g,dl,dr])=>{
const L=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});const C=(w,h)=>{const k=document.createElement('canvas');k.width=w;k.height=h;return[k,k.getContext('2d',{willReadFrequently:true})]};
const H=await L(h),W=2688,HH=1512,q=W/1600;const[a,x]=C(W,HH);x.drawImage(H,0,0,W,HH);const src=x.getImageData(0,0,W,HH),d=src.data;
const lum=(i)=>d[i]*.3+d[i+1]*.59+d[i+2]*.11;const ss=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
// the ground's own line, and a line above every stone that stands on it (1600 units)
const G=[[0,660],[100,622],[200,582],[300,540],[400,486],[480,440],[560,388],[640,326],[700,288],[740,262],[770,240],[822,240],[832,254],[870,268],[920,304],[980,338],[1040,372],[1060,380],[1140,430],[1200,476],[1300,530],[1400,585],[1500,625],[1600,665]];
const T=[[0,640],[180,560],[230,512],[340,470],[395,420],[465,378],[495,345],[555,320],[590,300],[615,275],[665,255],[705,236],[760,226],[840,220],[862,222],[890,240],[935,255],[960,275],[1010,322],[1045,328],[1095,350],[1140,385],[1170,405],[1200,432],[1290,480],[1370,530],[1440,570],[1600,640]];
const at=(P,X)=>{let i=1;while(i<P.length-1&&P[i][0]<X)i++;const[a,b]=[P[i-1],P[i]];return a[1]+(b[1]-a[1])*(X-a[0])/(b[0]-a[0])};
const M=new Float32Array(W*HH);
for(let i=0;i<W;i++){const X=i/q,g0=at(G,X),t0=at(T,X);for(let j=0;j<HH;j++){const Y=j/q,o=j*W+i,l=lum(o*4);let m=0;
  if(Y>=g0)m=1;else if(Y>t0)m=Math.max(X<560||X>1090?ss(30,15,l):ss(46,26,l),ss(g0-5,g0,Y));
  // the tree: ink on a pale sky, inside its own round crown
  const ex=(X-797)/222,ey=(Y-112)/150,e=ex*ex+ey*ey;const trunk=Math.abs(X-797)<34&&Y>120&&Y<250;
  const cloud=X<597||(X<650&&Y<54)||(X>966&&Y<101)||X>1002;if(m<1&&!cloud&&(e<1.25||trunk)){const k=ss(52,26,l)*(trunk?1:ss(1.25,1.05,e));m=Math.max(m,k)}M[o]=m}}
// loose dark specks of cloud are not twigs: keep what hangs together with the tree or the hill
const M0=M.slice();const seen=new Uint8Array(W*HH),st=[];for(let i=0;i<W;i++){st.push((HH-1)*W+i);seen[(HH-1)*W+i]=1}
while(st.length){const o=st.pop(),X=o%W,Y=(o/W)|0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const nx=X+dx,ny=Y+dy;if(nx<0||ny<0||nx>=W||ny>=HH)continue;const n=ny*W+nx;if(!seen[n]&&M[n]>.3){seen[n]=1;st.push(n)}}}
let lost=0;for(let o=0;o<M.length;o++)if(!seen[o]&&M[o]>0){let near=0;const X=o%W,Y=(o/W)|0;for(let dy=-2;dy<=2&&!near;dy++)for(let dx=-2;dx<=2;dx++){const n=(Y+dy)*W+X+dx;if(n>=0&&n<M.length&&seen[n]){near=1;break}}if(!near){lost++;M[o]=0}}
console.log('specks dropped',lost);
const[gc,gx]=C(W,HH);const gd=gx.createImageData(W,HH);for(let o=0;o<M.length;o++){const k=o*4;gd.data[k]=d[k];gd.data[k+1]=d[k+1];gd.data[k+2]=d[k+2];gd.data[k+3]=M[o]*255;
  // an ink edge keeps no sky in it
  if(M[o]<1&&M[o]>0){const c=Math.min(1,24/Math.max(1,lum(k)));gd.data[k]*=c;gd.data[k+1]*=c;gd.data[k+2]*=c}}gx.putImageData(gd,0,0);
// the sky with everything in front of it painted out, from wide to narrow
let w=W/2,hh=HH/2;const[sc,sx]=C(w,hh);sx.drawImage(a,0,0,w,hh);const sd=sx.getImageData(0,0,w,hh);const N=w*hh;let lv=[{w,h:hh,c:new Float32Array(N*3),a:new Float32Array(N)}];
for(let j=0;j<hh;j++)for(let i=0;i<w;i++){let mm=0;for(let y=-2;y<=3;y++)for(let X=-2;X<=3;X++){const jj=j*2+y,ii=i*2+X;if(jj>=0&&ii>=0&&jj<HH&&ii<W)mm=Math.max(mm,M0[jj*W+ii])}const o=j*w+i,k=mm>.06?0:1;lv[0].a[o]=k;for(let c=0;c<3;c++)lv[0].c[o*3+c]=sd.data[o*4+c]*k}
while(lv.at(-1).w>4){const p=lv.at(-1),nw=Math.ceil(p.w/2),nh=Math.ceil(p.h/2),n={w:nw,h:nh,c:new Float32Array(nw*nh*3),a:new Float32Array(nw*nh)};for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++){const o=j*p.w+i,k=(j>>1)*nw+(i>>1);n.a[k]+=p.a[o]/4;for(let c=0;c<3;c++)n.c[k*3+c]+=p.c[o*3+c]/4}lv.push(n)}
const smp=(n,x,y,c)=>{x=Math.max(0,Math.min(n.w-1.001,x));y=Math.max(0,Math.min(n.h-1.001,y));const i=x|0,j=y|0,f=x-i,g=y-j,v=(I,J)=>n.c[(Math.min(J,n.h-1)*n.w+Math.min(I,n.w-1))*3+c];return(v(i,j)*(1-f)+v(i+1,j)*f)*(1-g)+(v(i,j+1)*(1-f)+v(i+1,j+1)*f)*g};
for(let l=lv.length-1;l>=0;l--){const n=lv[l],up=lv[l+1];for(let j=0;j<n.h;j++)for(let i=0;i<n.w;i++){const o=j*n.w+i,k=Math.min(1,n.a[o]);for(let c=0;c<3;c++){const own=k>0?n.c[o*3+c]/n.a[o]:0;n.c[o*3+c]=up?own*k+smp(up,(i+.5)/2-.5,(j+.5)/2-.5,c)*(1-k):own}}}
// watercolour grain over what was painted in, so it does not look airbrushed
for(let o=0;o<N;o++){const k=1-lv[0].a[o],g=1+(Math.random()-.5)*.10*k;for(let c=0;c<3;c++)sd.data[o*4+c]=lv[0].c[o*3+c]*g;sd.data[o*4+3]=255}sx.putImageData(sd,0,0);
const Gt=await L(g);const[tc,tx]=C(2688,1512);tx.drawImage(Gt,0,0,2688,1512);
// the doors, whole: only their hinges are moved, to the height of the ones on the pillars (measures on a 700-wide picture)
const doors=[];for(const[src,hx0,hx1,from]of[[dl,18,94,[860,960]],[dr,606,684,[860,960]]]){const D=await L(src);const q=810/700,[c,y]=C(810,1440);y.imageSmoothingQuality='high';y.drawImage(D,0,0,810,1440);
  const[o,oy]=C(810,1440);oy.drawImage(c,0,0);const R=(x,a,b)=>[x*q,a*q,(b-0)*q];
  const cut=(yc)=>[hx0*q,(yc-50)*q,(hx1-hx0)*q,100*q];
  const olds=[322,1005],news=[269,831];
  // plain frame where a hinge was
  for(const yo of olds){const[x,Y,w,h]=cut(yo);y.clearRect(x,Y-3,w,h+6);y.drawImage(o,x,(yo<600?380:865)*q-3,w,h+6,x,Y-3,w,h+6)}
  news.forEach((yn,i)=>{const[x,Y,w,h]=cut(olds[i]);const[t,ty]=C(Math.ceil(w),Math.ceil(h));ty.drawImage(o,x,Y,w,h,0,0,w,h);
    // the hinge alone, without the bit of frame round it
    const inner=hx0<300;ty.globalCompositeOperation='destination-in';ty.fillStyle='#000';ty.beginPath();const b=(X0,Y0,X1,Y1)=>ty.rect((X0-hx0)*q,(Y0-(olds[i]-50))*q,(X1-X0)*q,(Y1-Y0)*q);const yc=olds[i]-1;
    if(inner){b(20,yc-29,90,yc+24);b(26,yc-48,52,yc+50)}else{b(610,yc-29,682,yc+24);b(650,yc-48,677,yc+50)}ty.fill('nonzero');y.drawImage(t,x,(yn-50)*q)});
  doors.push(c)}
return{sky:sc.toDataURL('image/webp',.86),ground:gc.toDataURL('image/webp',.84),gate:tc.toDataURL('image/webp',.84),left:doors[0].toDataURL('image/webp',.86),right:doors[1].toDataURL('image/webp',.86)}
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const masters = process.argv[2];
  if (masters) {
    const page = await browser.newPage();
    const pictures = MASTERS.map((f) => `data:${TYPES[extname(f)]};base64,${readFileSync(join(masters, f)).toString('base64')}`);
    for (const [name, data] of Object.entries(await page.evaluate(cut, pictures))) save(name, data);
    await page.close();
  }

  const bundle = await build({
    stdin: {
      contents: `import { createActOne } from './src/components/cutscene/actOneScene'; import * as art from './src/components/cutscene/actOneArt'; Object.assign(window, { createActOne, art });`,
      resolveDir: root,
      loader: 'ts',
    },
    bundle: true,
    format: 'iife',
    write: false,
    logLevel: 'error',
    define: { 'import.meta.env.BASE_URL': JSON.stringify(HOST) },
  });
  const page = await browser.newPage();
  await page.route(`${HOST}**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') {
      const face = `@font-face{font-family:Cinzel;src:url(/assets/fonts/Thread-Bone-Serif.ttf)}`;
      return route.fulfill({ contentType: 'text/html', body: `<style>${face}</style><canvas width="2150" height="900"></canvas>` });
    }
    return route.fulfill({ contentType: TYPES[extname(path)], body: readFileSync(join(root, 'public', path)) });
  });
  await page.goto(HOST);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const stills = await page.evaluate(async () => {
    const { createActOne, art } = window;
    await document.fonts.load('40px Cinzel');
    const canvas = document.querySelector('canvas');
    const scene = await createActOne({ canvas, art: art.ACT_ONE_ART, title: art.ACT_ONE_TITLE, halfWidth: 860 });
    return art.ACT_ONE_STILLS.map((still) => {
      scene.show(still.moment);
      return canvas.toDataURL('image/webp', 0.86);
    });
  });
  stills.forEach((data, i) => save(`still_${i + 1}`, data));
} finally {
  await browser.close();
}
