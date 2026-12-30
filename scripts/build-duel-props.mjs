/**
 * The duel table's solid pieces (plinth, Runnel, hose, three jars), seen by the table's own camera and inked like the
 * painted figures. The camera never moves, so they are baked: for each piece one picture without blood or light and one
 * that holds only what blood or light changes, which the game uncovers by hand (`src/components/duel/table/`).
 *   node scripts/build-duel-props.mjs [plinth|runnel|jar|hose ...]      (no names: all)
 * Every picture lies on the stage where `propPlaces.json` says; the game reads its places from there and never its own.
 * Iron is slate until docs/duel-redesign/art/duel_iron.png exists. ANGLE=gl with a graphics card, else software (minutes).
 * World: x right, y away from us, z up; one unit is one stage pixel at y 516 (the numbers are in `tableGeometry.ts`).
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/assets/duel');
const { chromium } = createRequire(import.meta.url)('playwright');
const E = Math.asin(0.775);
const D = 2620;
/** Drawn at this many pixels to one of the stage, kept at `KEEP`: the ink's edges are smoothed on the way down */
const DRAW = 4;
const KEEP = 2;
const BOX = { plinth: [164, 338, 224, 176], runnel: [866, 190, 152, 372], jar: [946, 340, 262, 250], hose: [930, 206, 180, 260] };

const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const FS=`#version 300 es
precision highp float;layout(location=0) out vec4 O;layout(location=1) out vec4 N;
uniform vec2 uR;uniform vec2 uOff;uniform sampler2D uIron,uBrass,uCut;uniform float uTier,uFill,uLevel,uT,uLit,uSeal,uShow;uniform vec3 uTint;
const float D=${D.toFixed(1)},SE=.775,CE=${Math.cos(E).toFixed(5)};
const vec2 PC=vec2(-378.0,118.0);const float RX=307.0;const float V0=-44.0,V1=434.0;const vec2 JC=vec2(422.0,4.0);
float va(float s){return mix(-6.0,388.0,(s+5.)/(uT+5.));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.2)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.15+ns(p*9.+1.)*.07;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float ves(vec2 p){p=abs(p);float R=36.,d=24.;return p.x*0.+max(length(vec2(p.x,p.y+d))-R,-1e3);} // almond, 27 wide and 12 high
// 1 iron 2 brass 3 blood 4 wax 5 glass 6 eye 7 black wax 8 bed
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float cut(vec2 q){return texture(uCut,vec2(.5+q.x/180.,.5-q.y/180.)).r;}
vec2 plinth(vec3 p){vec3 q=p-vec3(PC,0);float r=length(q.xy);if(r>116.)return vec2(r-92.,0.);
 float an=atan(q.y,q.x);vec2 res=vec2(1e3,1.);
 float h=17.-3.*pow(max(r-79.,0.)/7.,2.);h-=1.6*ss(1.6,.6,abs(r-79.5));h=mix(h-4.,h,ss(62.5,65.,r));h=mix(h+3.,h,ss(27.,30.,r));
 h-=2.2*cut(q.xy)*ss(84.,81.,r);
 float vd=ves(q.xy/.74)*.74;float lid=17.5+7.*exp(-pow((vd-2.6)/3.,2.));h=mix(h,lid,ss(7.5,3.,vd));h=mix(h,0.,ss(.7,-.7,vd));
 h+=(fbm(q.xy*.12)-.5)*1.;
 float d=max(r-86.,(q.z-h)*.33);res=vec2(d,vd<5.6&&vd>-.2&&q.z>12.?2.:1.);
 float ey=max(length(q-vec3(0,0,3.))-17.,vd-1.);res=U(res,vec2(ey*.8,6.));
 float ca=mod(an+.7854,1.5708)-.7854;vec3 k=vec3(r*cos(ca)-80.,r*sin(ca),q.z);
 float cl=box(k-vec3(0,0,17.),vec3(9.-abs(k.y)*.22,9.,3.6),1.5);cl=min(cl,box(k-vec3(7.8,0,8.),vec3(2.4,9.,11.),1.3));cl=min(cl,length((k-vec3(0,0,20.6))*vec3(1,1,1.2))-2.9);
 float cb=mod(an,1.5708)-.7854;vec3 k2=vec3(r*cos(cb)-80.,r*sin(cb),q.z);cl=min(cl,box(k2-vec3(0,0,16.4),vec3(5.,4.6,2.8),1.2));res=U(res,vec2(cl*.85,2.));
 return res;}
const float TR=15.5,TZ=13.;
float tube(vec3 p){vec3 q=p-vec3(RX,0,TZ);float r=length(q.xz);float foot=V0+41.;return q.y<foot?length(vec3(q.x,q.y-foot,q.z))-TR:max(r-TR,q.y-V1+30.);}
vec2 runnel(vec3 p){float a=p.x-RX,y=p.y;float A=abs(a);vec2 o=max(vec2(A-48.,abs(y-(V0+V1)*.5)-(V1-V0)*.5-6.),0.);if(max(o.x,o.y)>24.)return vec2(length(o),0.);vec2 res;
 // the housing: slate and iron, a trough for the vial down its middle
 float hf=(V1-V0)*.5;float ym=y-(V0+V1)*.5;float ch=max(A-38.,abs(ym)-hf);ch=max(ch,(A+abs(ym)-38.-hf+9.)*.7071);
 float h=13.5-1.5*ss(33.,38.,A);h-=1.8*ss(1.5,.6,abs(A-33.));float tr=ss(TR+3.,TR+.6,A)*ss(hf-24.,hf-27.,abs(ym));float ty=y-V0-41.;float tq=ty<0.?length(vec2(a,ty)):A;tr=ss(TR+3.,TR+.6,tq)*ss(hf-24.,hf-27.,ym);h=mix(h,-7.,tr);
 float n=(y-va(-5.))/(va(1.)-va(0.));float ny=abs(n-floor(n+.5))*(va(1.)-va(0.));float w=uT>9.?1.3:1.7;h-=3.2*step(-.6,n)*step(n,uT+5.6)*ss(w,w*.5,ny)*step(TR+3.5,A)*step(A,31.);
 h+=(fbm(vec2(a,y)*.1)-.5)*1.2;res=vec2(max(ch,(p.z-h)*.36),1.);
 // grates at both ends, brass at the corners, brass rings that hold the glass
 float yb=abs(ym);float gr=box(vec3(a,yb-hf+11.,p.z-14.),vec3(18.,6.5,3.),1.5);gr=max(gr,-max(max(abs(mod(a+3.2,6.4)-3.2)-1.9,abs(yb-hf+11.)-4.2),12.5-p.z));res=U(res,vec2(gr*.8,1.));
 vec3 c=vec3(A-31.,yb-hf+7.,p.z-13.5);float co=max(box(c,vec3(8.,8.,2.6),1.),-(min(-c.x+1.,-c.y+1.))*.7);co=max(co,(A+yb-38.-hf+8.)*.7071);co=min(co,length((c-vec3(1.,1.,2.4)))-2.2);res=U(res,vec2(co*.8,2.));
 vec3 q=vec3(a,yb-hf+30.,p.z-TZ);float rq=length(q.xz);float fe=max(rq-20.,abs(q.y)-5.);fe=min(fe,max(rq-18.,abs(q.y+3.)-7.));if(ym<0.){float yf=y-V0-50.;fe=max(abs(rq-17.3)-1.7,abs(yf)-3.2);fe=max(fe,-p.z+2.);}res=U(res,vec2(fe*.9,2.));
 float cl=max(rq-17.6,min(abs(ym-hf*.42),abs(ym+hf*.42))-2.2);res=U(res,vec2(cl,1.));
 // brass needles at nought
 vec3 z0=vec3(A-25.,y-va(0.),p.z-14.5);float nd=max(box(z0,vec3(8.,3.8,2.),.8),(-z0.x-8.+abs(z0.y)*2.4)*.38);res=U(res,vec2(nd*.8,2.));
 // the clamp at four, with the wax of the first turn
 float yc=va(4.);vec3 k=p-vec3(RX,yc,TZ);float rk=length(k.xz);float open=uSeal<.5?3.4:uSeal>1.5?6.5:0.;if(uSeal>1.5){float w=.34*sign(a),cw=cos(w),sw=sin(w);k.xy=vec2(cw*k.x-sw*(k.y+3.),sw*k.x+cw*(k.y+3.));rk=length(k.xz);}float jw=max(abs(rk-19.)-3.2,abs(k.y)-5.5);jw=max(jw,-(abs(k.x)-6.5-open*2.));jw=min(jw,box(vec3(abs(k.x)-35.-open,k.y,p.z-15.),vec3(11.,6.4-ss(30.,46.,abs(k.x))*2.,4.),1.6));jw=min(jw,length(vec3(abs(k.x)-39.-open,k.y,(p.z-19.5)*1.2))-2.8);res=U(res,vec2(jw*.85,2.));
 if(uSeal>.5&&uSeal<1.5){float ba=max(abs(rk-18.)-1.7,max(abs(k.y)-2.4,A-13.));ba=max(ba,-k.z);res=U(res,vec2(ba,1.));vec3 qw=p-vec3(RX,yc,TZ+20.);float wa=length(qw*vec3(1.,1.,2.2))-9.6-1.6*ns(vec2(atan(qw.y,qw.x)*2.4+9.,2.));wa=max(wa*.44,-(max(length(qw.xy)-6.4,2.6-qw.z)));res=U(res,vec2(wa,4.));}
 return res;}
float prof(float z){if(uTier<1.5){float R=mix(30.,40.,ss(0.,20.,z));R=mix(R,11.,ss(78.,114.,z));R+=2.8*ss(128.,131.,z);return R;}
 if(uTier<2.5){float R=mix(38.,42.,ss(0.,12.,z));R=mix(R,14.,ss(112.,136.,z));R+=2.8*ss(150.,154.,z);return R;}
 float R=mix(40.,54.,ss(-4.,40.,z));R=mix(R,16.,ss(118.,160.,z));R+=2.8*ss(172.,176.,z);return R;}
float top(){return uTier<1.5?135.:uTier<2.5?158.:180.;}
float glass(vec3 q){float r=length(q.xy);return max((r-prof(q.z))*.62,max(6.-q.z,q.z-top()));}
float gls(vec3 p){return uShow<1.5||uShow>3.5?1e3:uShow<2.5?tube(p):glass(p-vec3(JC,0));}
float inner(vec3 p){if(uFill<=0.)return 1e3;vec3 s=p-vec3(JC,0);float zl=mix(12.,uTier<1.5?92.:uTier<2.5?122.:132.,uFill);float j=uFill<=0.?1e3:max(max((length(s.xy)-prof(s.z)+3.6)*.62,s.z-zl),9.-s.z);vec3 q=p-vec3(RX,0,TZ);float ft=V0+41.;float t=p.y<ft?length(vec3(q.x,p.y-ft,q.z))-TR+2.8:max(length(q.xz)-TR+2.8,p.y-va(uLevel));return uShow>2.5?j:t;}
vec2 bez(vec3 p,vec3 A,vec3 B,vec3 C){vec3 a=B-A,b=A-2.*B+C,c=a*2.,d=A-p;float kk=1./dot(b,b),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);float P=ky-kx*kx,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*P*P*P;vec2 R;
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)/2.;vec2 uv=sign(x)*pow(abs(x),vec2(1./3.));float t=clamp(uv.x+uv.y-kx,0.,1.);vec3 e=d+(c+b*t)*t;R=vec2(dot(e,e),t);}
 else{float z=sqrt(-P),v=acos(q/(P*z*2.))/3.,m=cos(v),n=sin(v)*1.7320508;vec2 t=clamp(vec2(m+m,-n-m)*z-kx,0.,1.);vec3 e=d+(c+b*t.x)*t.x,g=d+(c+b*t.y)*t.y;R=dot(e,e)<dot(g,g)?vec2(dot(e,e),t.x):vec2(dot(g,g),t.y);}return vec2(sqrt(R.x),R.y);}
vec3 hS(){return vec3(RX+61.,va(4.),15.);}vec3 hE(){return vec3(JC,top()+14.);}
vec2 hoseD(vec3 p){vec3 S=hS(),E=hE(),M=mix(S,E,.55)+vec3(14.,0,26.);vec2 a=bez(p,S,S+vec3(38.,-34.,2.),M),b=bez(p,M,M*2.-(S+vec3(38.,-34.,2.)),E);b=bez(p,M,vec3(E.xy+vec2(4.,14.),E.z+34.),E);return a.x<b.x?a:vec2(b.x,1.+b.y);}
vec2 pipe(vec3 p){vec3 S=hS(),E=hE();vec2 h=hoseD(p);float rb=6.4;vec2 res=vec2((h.x-rb)*.9,9.);
 vec3 q=p-vec3(RX+44.,va(4.),15.);float sp=box(q-vec3(-3.,0,-1.),vec3(3.,9.,8.),1.2);sp=min(sp,max(length(q.yz)-5.6,abs(q.x-6.)-7.));sp=min(sp,max(length(q.yz)-7.4,abs(q.x-15.)-2.6));sp=min(sp,max(length(q.xy-vec2(5.,0))-2.2,abs(q.z-9.)-7.));res=U(res,vec2(sp*.9,2.));
 float hd=box(q-vec3(5.,0,14.),vec3(3.,9.,2.4),1.6);res=U(res,vec2(hd,4.));
 vec3 e=p-E;float co=max(length(e.xy)-9.,abs(e.z+3.)-4.5);co=min(co,max(length(e.xy)-12.,abs(e.z+8.)-2.2));res=U(res,vec2(co*.9,2.));return res;}
vec2 jarfit(vec3 p){vec3 q=p-vec3(JC,0);float r=length(q.xy);if(r>102.)return vec2(r-76.,0.);float an=atan(q.y,q.x);float R0=uTier>2.5?47.:uTier>1.5?45.:37.;
 float d=tor(q-vec3(0,0,5.),R0,6.);d=min(d,max(abs(r-R0-1.)-8.,q.z-4.));vec2 res=vec2(d,2.);
 float T=top();{float ck=max(r-prof(T)-1.5,abs(q.z-T-1.)-8.);float wx=max(r-prof(T)-3.2-1.2*ns(q.xy*.3),abs(q.z-T-5.+3.*ns(q.xy*.22+7.)*ss(4.,12.,r))-4.6);
  if(uTier<1.5){res=U(res,vec2(ck*.8,10.));res=U(res,vec2(wx*.6,4.));}
  else{float R=prof(T)+3.;float kn=R+.7*cos(an*18.);float cp=max(r-kn,abs(q.z-T-2.)-6.5);cp=min(cp,max(r-R-2.,abs(q.z-T+5.)-2.));res=U(res,vec2(cp*.75,uTier<2.5?2.:1.));}
  if(uTier>1.5&&uTier<2.5){vec3 s=q-vec3(0,0,106.);float z1=prof(106.);float w=cap(s,vec3(-z1-2.,-6.,0),vec3(-z1-15.,-9.,0),2.6);vec3 f=s-vec3(-z1-18.,-9.6,0);w=min(w,box(f,vec3(2.2,5.,9.),1.8));res=U(res,vec2(w*.8,2.));}
  if(uTier>2.5)for(int i=0;i<2;i++){float g=i==0?1.:-1.;vec3 v=q-vec3(0,0,T-1.);float w=cap(v,vec3(g*14.,-3.,0),vec3(g*33.,-6.,0),3.4);w=min(w,length(v-vec3(g*33.,-6.,0))-5.4);w=min(w,cap(v,vec3(g*33.,-6.,0),vec3(g*33.,-6.,12.),2.));res=U(res,vec2(w*.8,2.));w=box(v-vec3(g*33.,-6.,13.),vec3(8.,2.6,2.2),1.4);res=U(res,vec2(w,4.));}}
 if(uTier<2.5){float z1=uTier<1.5?118.:22.,z2=uTier<1.5?118.:106.;float b=min(max(abs(r-prof(z1)-1.)-2.6,abs(q.z-z1)-4.),max(abs(r-prof(z2)-1.)-2.6,abs(q.z-z2)-4.));res=U(res,vec2(b*.8,2.));}
 else{float c=mod(an+.5236,1.0472)-.5236;float lat=r*sin(c);float cg=length(vec2(lat,(r-prof(q.z)-3.)*.7))-2.9;cg=max(cg*.7,max(q.z-T+22.,4.-q.z));res=U(res,vec2(cg,1.));float hb=max(abs(r-prof(66.)-4.)-2.8,abs(q.z-66.)-4.4);hb=min(hb,max(abs(r-prof(T-24.)-3.)-3.,abs(q.z-T+24.)-4.));res=U(res,vec2(hb*.8,1.));
  float l3=mod(an+2.6,2.0944)-1.0472;vec3 k=vec3(r*cos(l3),r*sin(l3),q.z);float cl=smin(cap(k,vec3(46,0,16),vec3(62,0,9),5.),cap(k,vec3(62,0,9),vec3(70,0,2),3.8),4.);res=U(res,vec2(cl,1.));}
 return res;}
vec2 mapS(vec3 p){if(uShow<1.5)return plinth(p);if(uShow<2.5)return runnel(p);if(uShow<3.5)return jarfit(p);return pipe(p);}
vec2 mapA(vec3 p){return U(mapS(p),vec2(gls(p),5.));}
vec3 nrm(vec3 p,bool g){vec2 e=vec2(.45,-.45);
 #define F(q) (g?gls(q):mapS(q).x)
 return normalize(e.xyy*F(p+e.xyy)+e.yyx*F(p+e.yyx)+e.yxy*F(p+e.yxy)+e.xxx*F(p+e.xxx));}
const vec3 L=normalize(vec3(-.62,.42,.74));
float shad(vec3 p,vec3 l){float s=1.,t=2.;for(int i=0;i<46;i++){vec2 e=mapA(p+l*t);float d=e.x;if(e.y>.5)s=min(s,9.*d/t);t+=e.y>.5?clamp(d,1.6,18.):clamp(d,4.,24.);if(s<.02||t>330.)break;}return clamp(s,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,w=1.;for(int i=1;i<6;i++){float h=float(i)*4.2;vec2 e=mapA(p+n*h);if(e.y>.5)o+=max(h-e.x,0.)*w;w*=.62;}return clamp(1.-o*.052,0.,1.);}
vec3 tri(sampler2D t,vec3 p,vec3 n,float s){vec3 w=pow(abs(n),vec3(3.));w/=w.x+w.y+w.z;return textureLod(t,p.yz*s,0.).rgb*w.x+textureLod(t,p.xz*s,0.).rgb*w.y+textureLod(t,p.xy*s,0.).rgb*w.z;}
vec3 env(vec3 r){float w=ss(.80,.93,dot(r,normalize(vec3(-.62,.30,.74))));float c=ss(.05,.75,r.z);return mix(vec3(.015,.017,.022),vec3(.13,.15,.17)*uTint,c)+vec3(1.,.86,.62)*w*.95;}
vec3 lit(vec3 p,vec3 n,vec3 rd,float m,out float shade){vec3 al;float sp=.25,gl=18.,rf=0.;
 if(m<1.5){vec3 t=tri(uIron,p,n,.0052);float g=dot(t,vec3(.4));al=mix(vec3(.020,.019,.021),vec3(.076,.070,.070),ss(.05,.55,g))*(.75+.5*fbm(p.xy*.05+p.z*.03));al=mix(al,vec3(.27,.13,.065),.22*ss(.55,.75,fbm(p.xy*.035+4.)));sp=.75;gl=30.;rf=.24;}
 else if(m<2.5){vec3 t=tri(uBrass,p,n,.0085);al=t*vec3(.78,.56,.33)*.50;al=mix(al,vec3(.12,.15,.10),.45*ss(.5,.7,fbm(p.xy*.09+p.z*.05+9.)));sp=.7;gl=34.;rf=.24;}
 else if(m<3.5){al=vec3(.40,.018,.016);sp=1.1;gl=90.;rf=.55;}
 else if(m<4.5){al=vec3(.37,.035,.03)*(.8+.4*ns(p.xy*.4));sp=.6;gl=40.;rf=.18;}
 else if(m<6.5){vec2 q=(p-vec3(PC,0)).xy/.74;float r=length(q);al=mix(vec3(.42,.34,.24),vec3(.34,.08,.05),.7*ss(.5,.75,fbm(vec2(atan(q.y,q.x)*5.,r*.12)))*ss(11.,20.,r));al*=.8;sp=1.2;gl=120.;rf=.3;}
 else if(m>9.5){al=mix(vec3(.26,.15,.075),vec3(.13,.07,.035),ss(.5,.72,ns(p.xy*.8+p.z*.7)));sp=.12;gl=8.;rf=.03;}
 else if(m>8.5){vec2 h=hoseD(p);float fc=max(dot(n,-rd),0.);vec3 T0=normalize(hE()-hS());float ang=atan(dot(n,normalize(cross(T0,vec3(0,0,1)))),n.z);float w1=abs(sin(h.y*44.+ang*1.5)),w2=abs(sin(h.y*44.-ang*1.5));float br=max(ss(.90,.98,w1),ss(.90,.98,w2));al=mix(vec3(.030,.026,.026),uFill>0.?vec3(.40,.020,.018):vec3(.075,.062,.058),ss(.15,.7,fc)*.95);al=mix(al,vec3(.17,.125,.08),br*.8);sp=.7;gl=50.;rf=.18;}
 else{al=vec3(.055,.045,.043);sp=.6;gl=30.;rf=.12;}
 float dl=max(dot(n,L),0.),s=shad(p+n*1.2,L),a=ao(p,n);float k=dl*s;shade=k*.8+a*.2;
 k=mix(k,floor(k*4.+.5)/4.,.45);
 vec3 c=al*(vec3(1.,.88,.70)*2.1*k+uTint*(.42+.34*n.z)*a+vec3(1.,.62,.32)*.16*max(dot(n,normalize(vec3(.3,-.8,.4))),0.)*a);
 if(uShow<1.5&&m<1.5&&length(p.xy-PC)<86.){vec2 q=p.xy-PC;float e=ss(.12,.6,cut(q));if(uLit>.5){float g=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,R=1.2*float(i)*.8;g+=cut(q+R*vec2(cos(a),sin(a)));}c=c*.55+vec3(.42,.012,.010)*g/12.*1.6;}else c*=.74-.52*e;}if(uLit>.5&&m>5.5&&m<6.5)c=mix(c,vec3(.42,.03,.025),.5);if(uLit>.5&&m>1.5&&m<2.5&&uShow<1.5)c=mix(c,vec3(1.,.13,.09)*(c.r*1.5+.05),.72);
 vec3 h=normalize(L-rd);c+=vec3(1.,.88,.68)*sp*pow(max(dot(n,h),0.),gl)*s;float fr=pow(1.-max(dot(n,-rd),0.),3.);c+=env(reflect(rd,n))*(rf*(.35+fr))*a;return c;}
void main(){vec2 fc=gl_FragCoord.xy+uOff;vec2 px=vec2(fc.x,uR.y-fc.y)*1280./uR.x;float sx=px.x-640.,sy=516.-px.y;
 vec3 F=vec3(0,CE,-SE),Up=vec3(0,SE,CE);vec3 ro=-F*D;vec3 rd=normalize(F*D+vec3(1,0,0)*sx+Up*sy);
 O=vec4(0);N=vec4(0,0,1,0);
 float tz=-ro.z/rd.z;vec3 g=ro+rd*tz; // the table
 float t=(230.-ro.z)/rd.z;float tm=(-12.-ro.z)/rd.z;vec2 m=vec2(1.,0.);bool hit=false;float tg=-1.;
 bool near=length(g.xy-PC-vec2(12.,-10.))<140.||(abs(g.x-RX-10.)<90.&&g.y>-120.&&g.y<510.)||(abs(g.x-JC.x-50.)<170.&&g.y>-130.&&g.y<470.);if(!near)return;
 for(int i=0;i<300;i++){vec3 p=ro+rd*t;m=mapS(p);if(tg<0.){float dg=gls(p);if(dg<.12)tg=t;else m.x=min(m.x,dg);}if(m.x<.07&&!(tg==t)){hit=true;break;}t+=max(m.x,.06);if(t>tm)break;}
 // the bodies let into the stone keep their own beds
 vec3 p=ro+rd*t;vec3 col=vec3(0);float al=0.,sh=1.;
 bool inBed=false;
 if(hit&&t<tz+.6||hit&&inBed){vec3 n=nrm(p,false);col=lit(p,n,rd,m.y,sh);al=1.;N=vec4(n,m.y*10.+1.);}
 else{float s=shad(g+vec3(0,0,1.),L);float a=ao(g,vec3(0,0,1));float bed=ss(6.,0.,length(g.xy-PC)-90.)*.0;al=clamp(1.04-(.25+.75*s)*(.15+.85*a)-.07,0.,.93);if(uShow>2.5){float dx=g.y>JC.y?max(g.x-JC.x,0.):length(g.xy-JC);al*=1.-ss(48.,118.,dx);}col=vec3(0.01,.008,.008);
  float jr=length(g.xy-JC);if(jr<34.&&uShow>2.5&&uShow<3.5)al=max(al,.9);N=vec4(0,0,1,0.);}
 if(tg>0.&&tg<t+.5){vec3 q=ro+rd*tg;bool tb=uShow<2.5;vec3 n=nrm(q,true);vec3 c=mix(tb?vec3(.030,.040,.040):vec3(.018,.024,.021),col*al*vec3(.45,.55,.48),tb?.15:.35);
  // what stands in the glass
  vec3 ri=normalize(rd+n*-.12);float ti=0.;bool b=false;for(int i=0;i<90;i++){vec3 s=q+ri*ti;float d=inner(s);if(d<.1){b=true;break;}ti+=max(d,.3);if(ti>(tb?34.:190.))break;}
  if(b){vec3 s=q+ri*ti;vec2 ee=vec2(.4,-.4);vec3 nb=normalize(ee.xyy*inner(s+ee.xyy)+ee.yyx*inner(s+ee.yyx)+ee.yxy*inner(s+ee.yxy)+ee.xxx*inner(s+ee.xxx));bool tp=tb?nb.y>.7:nb.z>.8;float ky=tb?.35+.65*ss(V0,V1,s.y):.45+.55*ss(0.,120.,s.z);c=tp?vec3(.19,.009,.009)*(.7+.5*ss(-40.,40.,s.y-JC.y)):vec3(.165,.005,.006)*(.22+1.15*pow(max(dot(nb,normalize(tb?vec3(-.35,-.1,.9):vec3(-.5,-.55,.4))),0.),1.3))*ky;if(uLit>1.5)c*=1.7;}
  if(!tb){vec3 e=q-vec3(JC,0);float az=atan(e.y,e.x);float zt=e.z/(uTier<1.5?13.:16.),z0=floor(zt+.5);float big=mod(z0,2.);float on=ss(1.1,.4,abs(zt-z0)*(uTier<1.5?13.:16.))*step(1.5,z0)*step(z0,uTier<1.5?6.5:7.5)*step(-.95,az)*step(az,big>.5?-.72:-.55);c+=vec3(.30,.27,.22)*on;}
  else if(uSeal>1.5){vec2 v=vec2((q.x-RX)*1.1,q.y-va(4.));float R=length(v),A=atan(v.y,v.x);float l=1e3;for(int i=0;i<9;i++){float a0=float(i)*.698+hash(vec2(float(i),3.))*.5+.35*sin(R*.32+float(i)*2.);float da=abs(mod(A-a0+3.1416,6.2832)-3.1416);l=min(l,da*R+step(18.+30.*hash(vec2(float(i),8.)),R)*9.);}l=min(l,abs(R-9.-3.*ns(vec2(A*3.,1.)))+step(.3,sin(A*2.+1.))*9.);c+=vec3(.85,.78,.72)*ss(1.1,.25,l)*.62;c*=1.-.75*ss(5.,3.,R+2.5*ns(vec2(A*4.,7.)));}
  float fr=pow(1.-max(dot(n,-rd),0.),2.6);c+=(tb?vec3(.16,.13,.11):vec3(.24,.30,.26))*uTint*fr*.75;vec3 e=env(reflect(rd,n));c+=e*(tb?.12+.2*fr:.16+.4*fr);
  float w1=ss(.9,1.,1.-abs(dot(n.xy,normalize(vec2(-.75,-.66)))-.86)*9.)*ss(20.,34.,q.z)*ss(uTier<1.5?66.:112.,uTier<1.5?54.:92.,q.z)*(tb?0.:1.);if(tb){float X=q.x-RX;c+=vec3(.62,.74,.70)*(ss(1.7,.3,abs(X+8.6))*.55+ss(1.1,.2,abs(X-10.4))*.20)*ss(V0+34.,V0+44.,q.y);c+=vec3(.20,.27,.25)*ss(TR-3.4,TR-.6,abs(X))*.8;
   float s=(q.y-va(0.))/(va(1.)-va(0.)),k=floor(s+.5);float len=abs(k)<.5?17.:mod(k,5.)<.5?13.:8.;float w=uT>9.?1.2:1.6;float on=ss(w,w*.4,abs(s-k)*(va(1.)-va(0.)))*step(X,TR-3.)*step(TR-3.-len,X)*step(-4.5,k)*step(k,uT-.5);c=mix(c,vec3(.80,.72,.56),on*.85);}c+=vec3(.75,.85,.78)*w1*.0;
  col=c;al=1.;sh=.7;N=vec4(n,55.);}
 O=vec4(col,al);N.w+=sh*.9;}`;
const P2=`#version 300 es
precision highp float;out vec4 o;uniform sampler2D uC,uN,uCut;uniform vec2 uR,uOff,uSize;uniform float uLit;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.2)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 fc=gl_FragCoord.xy+uOff;vec2 uv=gl_FragCoord.xy/uSize;float S=uR.x/1280.;vec4 c=texture(uC,uv);vec4 n=texture(uN,uv);float e=0.;float id=floor(n.w);float w=S*(.55+.75*ns(fc/S*.09));
 for(int i=0;i<8;i++){float a=float(i)*.7854;vec4 m=texture(uN,uv+vec2(cos(a),sin(a))*w/uSize);e=max(e,step(2.,abs(floor(m.w)-id)));e=max(e,smoothstep(.38,.95,1.-dot(m.xyz,n.xyz)));}
 vec3 k=pow(max(c.rgb,0.),vec3(1./2.05));k=mix(k,k*k*(3.-2.*k),.3);
 float sh=fract(n.w)/.9;vec2 q=fc/S;float h=sin((q.x*.72+q.y*.72+ns(q*.08)*5.)*2.35)*.5+.5;float dk=(1.-smoothstep(.10,.42,sh))*step(.5,id);k*=1.-.42*dk*smoothstep(.46,.72,h);
 float h2=sin((q.x*.8-q.y*.6+ns(q*.1+4.)*4.)*2.35)*.5+.5;k*=1.-.35*(1.-smoothstep(.02,.16,sh))*step(.5,id)*smoothstep(.5,.75,h2);
 k=mix(k,vec3(.022,.014,.012),e*.93*(1.-smoothstep(.28,.6,k.r-k.g)*step(k.g,.45)));if(uLit>.5&&id>10.5&&id<11.5){ // the light in the cuts lies over the ink
  vec2 p=vec2(fc.x,uR.y-fc.y)*1280./uR.x;vec3 rd=normalize(vec3(0,${Math.cos(E).toFixed(5)},-.775)*${D.toFixed(1)}+vec3(1,0,0)*(p.x-640.)+vec3(0,.775,${Math.cos(E).toFixed(5)})*(516.-p.y));vec3 ro=-vec3(0,${Math.cos(E).toFixed(5)},-.775)*${D.toFixed(1)};
  vec3 g=ro+rd*((14.-ro.z)/rd.z);vec2 q2=g.xy-vec2(-378.,118.);float r=length(q2);
  float l=texture(uCut,vec2(.5+q2.x/180.,.5-q2.y/180.)).r;l=smoothstep(.10,.55,l)*step(r,85.);k=mix(k,vec3(.93,.13,.10),l*.92);k+=vec3(.30,.10,.06)*smoothstep(.6,1.,l)*.6;}
 o=vec4(k,max(c.a,e*step(.5,max(id,1.))*step(.3,c.a)));}`;
const jobs = [];
const add = (piece, name, shared, full, body = {}) => jobs.push({ piece, name, box: BOX[piece], body: { ...shared, ...body }, full: { ...shared, ...full } });
add('plinth', 'plinth', { show: 1 }, { lit: 1 });
for (const target of [5, 10, 15])
  for (const [seal, clamp] of ['open', 'shut', 'burst'].entries())
    add('runnel', `runnel_${target}_${clamp}`, { show: 2, target, seal }, { fill: 1, level: target });
for (const tier of [1, 2, 3]) {
  add('jar', `jar_${tier}`, { show: 3, tier }, { fill: 1 });
  for (const target of [5, 10, 15]) add('hose', `hose_${target}_${tier}`, { show: 4, tier, target }, { fill: 1 });
}
const wanted = process.argv.slice(2);
const todo = jobs.filter((j) => !wanted.length || wanted.some((w) => j.piece === w || j.name === w));

const jpg = (f) => `data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(f, 'base64')}`;
const iron = join(root, 'docs/duel-redesign/art/duel_iron.png');
const art = {
  iron: jpg(existsSync(iron) ? iron : join(root, 'public/assets/text/slate.jpg')),
  brass: jpg(join(root, 'docs/duel-redesign/art/brass.jpg')),
  star: jpg(join(root, 'public/assets/text/plinth.png')),
};
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: [`--use-angle=${process.env.ANGLE || 'swiftshader'}`, '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log(String(e)));
  await page.evaluate(async ({ VS, FS, P2, art, DRAW, KEEP }) => {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true });
    g.getExtension('EXT_color_buffer_float');
    const make = (f) => {
      const P = g.createProgram();
      for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, f]]) {
        const x = g.createShader(t);
        g.shaderSource(x, s); g.compileShader(x);
        if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x));
        g.attachShader(P, x);
      }
      g.linkProgram(P);
      return P;
    };
    const A = make(FS), B = make(P2);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const load = async (src) => { const m = new Image(); m.src = src; await m.decode(); return m; };
    const texture = (unit, picture) => {
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, g.createTexture());
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, picture);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT);
    };
    texture(0, await load(art.iron));
    texture(1, await load(art.brass));
    // What is cut into the dish: the star's own picture, the inscriptions round it, the cracks. 180 units across.
    const cut = document.createElement('canvas');
    cut.width = cut.height = 1080;
    const x = cut.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1080); x.translate(540, 540); x.scale(6, 6);
    const star = document.createElement('canvas');
    star.width = star.height = 450;
    const sx = star.getContext('2d');
    sx.drawImage(await load(art.star), 0, 0, 450, 450);
    const px = sx.getImageData(0, 0, 450, 450);
    for (let i = 0; i < px.data.length; i += 4) { const v = Math.min(255, px.data[i] * 1.25) * px.data[i + 3] / 255; px.data[i] = px.data[i + 1] = px.data[i + 2] = v; px.data[i + 3] = 255; }
    sx.putImageData(px, 0, 0);
    x.globalCompositeOperation = 'lighten';
    x.drawImage(star, -66, -66, 132, 132);
    x.fillStyle = '#fff'; x.font = '700 8.6px "DejaVu Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const words = 'SANGVIS \u2022 EXCIDIVM \u2022 ALTAR \u2022 OBLATIO \u2022 MORTALIS \u2022 SACRIFICIVM \u2022 VOID \u2022 ';
    for (let i = 0; i < words.length; i++) { x.save(); x.rotate((i / words.length) * Math.PI * 2); x.fillText(words[i], 0, -73); x.restore(); }
    x.strokeStyle = '#d8d8d8'; x.lineWidth = 1; x.lineJoin = x.lineCap = 'round'; x.scale(1.72, 1.72); x.translate(-50, -50);
    for (const d of ['M8 24L14 27L13 33L21 36L24 43L31 45', 'M13 33L6 37', 'M21 36L24 30L22 25', 'M91 74L85 72L84 66L77 64L74 57', 'M84 66L90 63', 'M77 64L79 70L76 76', 'M26 92L29 86L27 80L33 76L32 70', 'M29 86L36 88', 'M76 9L72 14L75 19L70 23L71 29', 'M98 48L92 50L90 55', 'M2 55L8 57L10 62']) x.stroke(new Path2D(d));
    texture(4, cut);
    const at = (P, n) => g.getUniformLocation(P, n);
    const use = (P) => { g.useProgram(P); const l = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); };

    const draw = ([bx, by, bw, bh], u) => {
      const W = bw * DRAW, H = bh * DRAW, off = [bx * DRAW, (720 - by - bh) * DRAW];
      c.width = W; c.height = H;
      const fb = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      const made = [2, 3].map((unit, i) => {
        g.activeTexture(g.TEXTURE0 + unit);
        const t = g.createTexture();
        g.bindTexture(g.TEXTURE_2D, t);
        g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA16F, W, H);
        for (const f of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, f, g.NEAREST);
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0);
        return t;
      });
      g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
      use(A);
      g.uniform2f(at(A, 'uR'), 1280 * DRAW, 720 * DRAW); g.uniform2f(at(A, 'uOff'), ...off);
      g.uniform1i(at(A, 'uIron'), 0); g.uniform1i(at(A, 'uBrass'), 1); g.uniform1i(at(A, 'uCut'), 4);
      const all = { show: 1, tier: 1, fill: 0, level: -5, target: 5, lit: 0, seal: 0, ...u };
      for (const [n, v] of Object.entries({ uShow: all.show, uTier: all.tier, uFill: all.fill, uLevel: all.level, uT: all.target, uLit: all.lit, uSeal: all.seal })) g.uniform1f(at(A, n), v);
      g.uniform3f(at(A, 'uTint'), 0.8, 0.92, 1);
      g.viewport(0, 0, W, H);
      g.enable(g.SCISSOR_TEST);
      const probe = new Float32Array(4);
      for (let y = 0; y < H; y += 240) for (let xx = 0; xx < W; xx += 240) { g.scissor(xx, y, 240, 240); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(xx, y, 1, 1, g.RGBA, g.FLOAT, probe); }
      g.disable(g.SCISSOR_TEST);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      use(B);
      g.uniform1i(at(B, 'uC'), 2); g.uniform1i(at(B, 'uCut'), 4); g.uniform1f(at(B, 'uLit'), all.lit); g.uniform1i(at(B, 'uN'), 3);
      g.uniform2f(at(B, 'uR'), 1280 * DRAW, 720 * DRAW); g.uniform2f(at(B, 'uOff'), ...off); g.uniform2f(at(B, 'uSize'), W, H);
      g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.disable(g.BLEND); g.drawArrays(g.TRIANGLES, 0, 3);
      const px = new Uint8Array(W * H * 4);
      g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px);
      made.forEach((t) => g.deleteTexture(t)); g.deleteFramebuffer(fb);
      const up = new Uint8ClampedArray(px.length);
      for (let y = 0; y < H; y++) up.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      return new ImageData(up, W, H);
    };
    const save = (data) => {
      let from = document.createElement('canvas');
      from.width = data.width; from.height = data.height;
      from.getContext('2d').putImageData(data, 0, 0);
      const to = document.createElement('canvas');
      to.width = (data.width * KEEP) / DRAW; to.height = (data.height * KEEP) / DRAW;
      const t = to.getContext('2d');
      t.imageSmoothingQuality = 'high';
      t.drawImage(from, 0, 0, to.width, to.height);
      return to.toDataURL('image/webp', 0.86);
    };
    window.bake = (box, body, full) => {
      const a = draw(box, body), b = draw(box, full);
      for (let i = 0; i < a.data.length; i += 4) {
        const d = Math.max(...[0, 1, 2, 3].map((k) => Math.abs(a.data[i + k] - b.data[i + k])));
        b.data[i + 3] *= Math.min(1, Math.max(0, (d - 4) / 14));
      }
      return [save(a), save(b)];
    };
  }, { VS, FS, P2, art, DRAW, KEEP });

  for (const { name, box, body, full } of todo) {
    const t0 = Date.now();
    const [a, b] = await page.evaluate(([q, x, y]) => window.bake(q, x, y), [box, body, full]);
    for (const [f, d] of [[name, a], [`${name}_full`, b]]) writeFileSync(join(out, `${f}.webp`), Buffer.from(d.split(',')[1], 'base64'));
    console.log(name, `${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  writeFileSync(join(root, 'src/components/duel/table/propPlaces.json'), `${JSON.stringify(BOX)}\n`);
} finally {
  await browser.close();
}
