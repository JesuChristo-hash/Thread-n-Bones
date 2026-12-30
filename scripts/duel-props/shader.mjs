/**
 * The solid pieces of the duel table as signed distances, one program to a piece. World: x right, y away from us, z up,
 * one unit one stage pixel at y 516. `uPiece`-dependent code is chosen with #if, so each program stays small.
 */
export const PIECES = { plinth: 1, runnel: 2, jar: 3, hose: 4, plate: 5, commit: 6, bones: 7, deck: 8, eye: 9, lid: 10 };

export const VERTEX = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;

export const solid = (piece, { down, far, coffin }) => `#version 300 es
precision highp float;
#define PIECE ${PIECES[piece]}
layout(location=0) out vec4 O; layout(location=1) out vec4 N;
uniform vec2 uR,uOff,uAt,uSize,uBox; uniform vec3 uFrom,uTo;
uniform sampler2D uIron,uBrass,uCut,uBone,uBack,uText,uLetter;
uniform float uTier,uFill,uT,uLit,uSeal,uDown,uFront,uBlink,uCount,uTop,uLong,uR0,uFullZ;
const float D=${far.toFixed(1)},SE=${down.toFixed(5)},CE=${Math.sqrt(1 - down * down).toFixed(5)};
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.2)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.15+ns(p*9.+1.)*.07;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float ring(float r,float z,float R,float w,float h){return max(abs(r-R)-w,abs(z)-h);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// matter: 1 iron 2 brass 4 wax 6 the eye's hole 7 dark 9 hose 10 cork 11 bone 12 card edges 13 card back 14 wood 15 cord
#if PIECE==1
float cut(vec2 q){return texture(uCut,vec2(.5+q.x/180.,.5-q.y/180.)).r;}
// the almond the eye looks out of: 27 long and 14 high each way from its middle
float lids(vec2 p){p=abs(p);return length(vec2(p.x,p.y+19.))-33.;}
float gap(vec2 p){float b=max(uBlink,.02);p.y+=(1.-b)*5.*(1.-p.x*p.x/729.);return max(lids(p*vec2(1.,1./b))*mix(.12,1.,b),lids(p));}
float sunk(){return uDown*9.;}
vec2 scene(vec3 p){vec3 q=p;float r=length(q.xy);if(r>124.)return vec2(r-98.,0.);
 float an=atan(q.y,q.x);vec2 res;
 // the seat: a heavy ring that stays where it is
 float h=19.-4.*pow(max(r-86.,0.)/7.,2.)-3.*ss(82.,79.,r);h-=2.2*ss(1.5,.4,abs(r-85.6));
 float nt=abs(mod(an+.0982,.19635)-.0982)*r;h-=2.4*ss(1.5,.8,nt)*ss(86.6,88.,r);
 h+=(fbm(q.xy*.12)-.5)*1.2;
 res=vec2(max(max(r-93.,78.4-r),(q.z-h)*.4),1.);
 // the dish that is pressed into it
 float z=q.z+sunk();
 float b=15.;b=mix(b,b-2.2,ss(62.8,64.2,r)*ss(76.,74.6,r));b=mix(b-2.8,b,ss(28.,60.,r));b+=1.6*ss(1.8,.7,abs(r-61.6));
 b-=2.9*cut(q.xy)*ss(76.,74.,r);
 float vd=lids(q.xy);
 float mound=15.+8.5*exp(-pow(max(vd-4.,0.)/6.5,2.))*ss(-1.,4.,vd);mound-=1.7*ss(1.3,.3,abs(vd-8.6-1.2*sin(q.x*.12)));mound-=1.1*ss(1.1,.3,abs(vd-13.));
 b=mix(b,mound,ss(19.,13.,vd));if(uBlink<.99){float dome=14.+7.*(1.-dot(q.xy,q.xy*vec2(.8,2.2))/729.)-1.1*ss(1.2,.3,abs(length(vec2(q.x*.8,q.y-9.))-15.));b=mix(b,dome,ss(.6,-1.2,vd));}float gp=gap(q.xy);b=mix(b,-2.,ss(.8,-.8,gp));
 b+=(fbm(q.xy*.16+7.)-.5)*1.1;
 float d=max(r-76.6,(z-b)*.32);res=U(res,vec2(d,vd<14.&&gp>-.4&&z>9.?2.:1.));
 res=U(res,vec2(max(gp-.6,abs(z-4.)-1.5)*.7,6.));
 res=U(res,vec2(max(r-80.,abs(z+3.)-3.),7.));
 // clasps on the quarters, studs between
 float ca=mod(an+.7854,1.5708)-.7854;vec3 k=vec3(r*cos(ca)-88.,r*sin(ca),q.z);
 float cl=box(k-vec3(0,0,18.),vec3(9.5-abs(k.y)*.24,10.,4.4),1.4);cl=min(cl,box(k-vec3(8.6,0,8.),vec3(2.6,10.,12.),1.3));cl=max(cl,-(max(abs(k.y)-6.6,abs(k.x)-6.)+max(21.4-k.z,0.)*3.+0.));cl=min(cl,length((k-vec3(0,0,21.))*vec3(1,1,1.1))-3.7);
 float cb=mod(an,1.5708)-.7854;vec3 k2=vec3(r*cos(cb)-86.,r*sin(cb),q.z);cl=min(cl,box(k2-vec3(0,0,18.),vec3(5.4,5.,3.4),1.2));cl=min(cl,length(k2-vec3(0,0,20.6))-2.4);
 return U(res,vec2(cl*.8,2.));}
#endif
#if PIECE==2
const float TR=16.5,TZ=13.;
float va(float s){return mix(38.,uLong-46.,(s+5.)/(uT+5.));}
float foot(){return 41.;}
float tube(vec3 p){vec3 q=p-vec3(0,0,TZ);return p.y<foot()?length(vec3(q.x,p.y-foot(),q.z))-TR:max(length(q.xz)-TR,p.y-uLong+30.);}
vec2 scene(vec3 p){float a=p.x,y=p.y,A=abs(a),hf=uLong*.5,ym=y-hf,yb=abs(ym);
 vec2 o=max(vec2(A-50.,yb-hf-6.),0.);if(max(o.x,o.y)>26.)return vec2(length(o),0.);
 vec2 res;float ch=max(A-40.,yb-hf);ch=max(ch,(A+yb-40.-hf+9.)*.7071);
 float h=15.-2.6*ss(33.5,40.,A);h-=2.6*ss(1.5,.5,abs(A-33.));
 float ty=y-foot();float tq=ty<0.?length(vec2(a,ty)):A;float tr=ss(TR+4.,TR+1.2,tq)*ss(hf-24.,hf-27.,ym);h+=1.8*ss(2.6,0.,abs(tq-TR-5.))*ss(hf-24.,hf-27.,ym);h=mix(h,-7.,tr);
 float n=(y-va(-5.))/(va(1.)-va(0.));float ny=abs(n-floor(n+.5))*(va(1.)-va(0.));float w=uT>9.?1.3:1.7;
 h-=3.6*step(-.6,n)*step(n,uT+5.6)*ss(w,w*.5,ny)*step(TR+6.5,A)*step(A,31.);
 h+=(fbm(vec2(a,y)*.1)-.5)*1.5;res=vec2(max(ch,(p.z-h)*.36),1.);
 // rivets down both sides
 float ry=mod(y-hf,32.)-16.;float rv=length(vec3(A-36.6,ry,(p.z-13.5)*1.1))-2.1;res=U(res,vec2(max(rv,yb-hf+26.)*.8,2.));
 // a grate at each end, brass at the corners, rings that hold the glass
 float gr=box(vec3(a,yb-hf+11.,p.z-15.),vec3(19.,7.,4.),1.5);gr=max(gr,-max(max(abs(mod(a+3.2,6.4)-3.2)-1.9,abs(yb-hf+11.)-4.4),11.5-p.z));res=U(res,vec2(gr*.8,2.));
 vec3 c=vec3(A-32.,yb-hf+7.,p.z-14.5);float co=max(box(c,vec3(9.,9.,3.2),1.),-(min(-c.x+1.,-c.y+1.))*.7);co=max(co,(A+yb-40.-hf+8.)*.7071);co=min(co,length((c-vec3(1.,1.,3.)))-2.6);res=U(res,vec2(co*.8,2.));
 vec3 q=vec3(a,yb-hf+30.,p.z-TZ);float rq=length(q.xz);float fe=max(rq-21.,abs(q.y)-5.);fe=min(fe,max(rq-19.2,abs(q.y+3.)-8.));fe=min(fe,length(vec2(rq-20.6,abs(q.y)-4.))-1.5);
 if(ym<0.){float yf=y-50.;fe=max(abs(rq-18.4)-1.8,abs(yf)-3.4);fe=min(fe,length(vec2(rq-19.6,abs(yf)-2.6))-1.2);fe=max(fe,-p.z+2.);}res=U(res,vec2(fe*.85,2.));
 // brass needles at nought
 vec3 z0=vec3(A-26.5,y-va(0.),p.z-16.);float nd=max(box(z0,vec3(7.5,4.2,2.2),.8),(-z0.x-7.5+abs(z0.y)*2.)*.42);res=U(res,vec2(nd*.8,2.));
 // the clamp at four, with the wax of the first turn
 float yc=va(4.);vec3 k=p-vec3(0,yc,TZ);float rk=length(k.xz);float open=uSeal<.5?3.4:uSeal>1.5?6.5:0.;
 if(uSeal>1.5){float w=.34*sign(a),cw=cos(w),sw=sin(w);k.xy=vec2(cw*k.x-sw*(k.y+3.),sw*k.x+cw*(k.y+3.));rk=length(k.xz);}
 float jw=max(abs(rk-20.)-3.4,abs(k.y)-6.);jw=min(jw,max(abs(rk-21.6)-3.4,abs(k.y)-2.2));jw=max(jw,-(abs(k.x)-6.5-open*2.));
 jw=min(jw,box(vec3(abs(k.x)-36.-open,k.y,p.z-16.),vec3(11.,7.-ss(30.,46.,abs(k.x))*2.,4.6),1.4));jw=min(jw,length(vec3(abs(k.x)-39.5-open,k.y,(p.z-21.2)*1.2))-3.3);res=U(res,vec2(jw*.85,2.));
 if(uSeal>.5&&uSeal<1.5){float ba=max(abs(rk-19.)-1.8,max(abs(k.y)-2.6,A-13.));ba=max(ba,-k.z);res=U(res,vec2(ba,1.));
  vec3 qw=p-vec3(0,yc,TZ+21.);float wa=length(qw*vec3(1.,1.,2.2))-10.2-1.7*ns(vec2(atan(qw.y,qw.x)*2.4+9.,2.));wa=max(wa*.44,-(max(length(qw.xy)-6.8,2.6-qw.z)));wa=min(wa,box(qw-vec3(0,0,2.8),vec3(1.1,4.6,1.1),.4));wa=min(wa,box(vec3(qw.x,abs(qw.y)-4.2,qw.z-2.8),vec3(3.,.9,1.1),.4));res=U(res,vec2(wa*.9,4.));}
 return res;}
#endif
#if PIECE==3
float prof(float z){float R;if(uTier<1.5){R=mix(33.,42.,ss(0.,22.,z));R=mix(R,12.,ss(82.,120.,z));}
 else if(uTier<2.5){R=mix(38.,43.,ss(0.,14.,z));R=mix(R,15.,ss(116.,146.,z));}
 else{R=mix(43.,56.,ss(-4.,42.,z));R=mix(R,18.,ss(116.,160.,z));}
 return R+2.8*ss(uTop-8.,uTop-4.,z);}
float tube(vec3 q){float r=length(q.xy);return max((r-prof(q.z))*.62,max(6.-q.z,q.z-uTop));}
float around(float an,float n,float at){float s=6.28318/n;return mod(an-at+s*.5,s)-s*.5;}
vec2 scene(vec3 p){vec3 q=p;float r=length(q.xy);if(r>108.)return vec2(r-82.,0.);float an=atan(q.y,q.x),T=uTop;vec2 res;
 float R=prof(T)+3.;
 if(uTier<1.5){ // a squat bottle on a brass saucer, its cork drowned in wax
  float d=tor(q-vec3(0,0,6.),46.,3.4);d=min(d,max(r-46.,abs(q.z-2.5)-2.));d=min(d,tor(q-vec3(0,0,8.),37.,3.6));res=vec2(d,2.);
  float ck=max(r-prof(T)-1.,abs(q.z-T-2.)-9.);res=U(res,vec2(ck*.8,10.));
  float run=11.*pow(ns(vec2(an*2.6+3.,1.)),2.);float wx=max(r-prof(q.z)-2.6-1.4*ns(q.xy*.25),max(q.z-T-5.-2.*ns(q.xy*.2),T-9.-run*1.6-q.z));res=U(res,vec2(wx*.5,4.));
  float tw=tor(q-vec3(0,0,T-24.),prof(T-24.)+1.2,1.7);tw=min(tw,tor(q-vec3(0,0,T-20.8),prof(T-20.8)+1.2,1.7));tw=min(tw,length(q-vec3(-9.,-13.,T-22.))-3.4);res=U(res,vec2(tw*.8,15.));
 }else if(uTier<2.5){ // tall, in two brass bands joined by straps, on a stepped foot, with a screw to bleed it
  float d=max(r-54.,abs(q.z-2.5)-2.5);d=min(d,max(r-49.5,abs(q.z-6.)-3.));d=min(d,tor(q-vec3(0,0,11.),43.,3.8));res=vec2(d,2.);
  for(int i=0;i<2;i++){float z=i==0?27.:104.;float b=ring(r,q.z-z,prof(z)+1.4,2.8,5.);b=min(b,length(vec2(r-prof(z)-4.,abs(q.z-z)-4.4))-1.3);res=U(res,vec2(b*.85,2.));
   float c=around(an,6.,.5236);res=U(res,vec2(length(vec3(r*cos(c)-prof(z)-4.4,r*sin(c),q.z-z))-2.5,2.));}
  float c=around(an,3.,-1.5708+1.0472);float st=max(max(abs(r*sin(c))-3.4,abs(r-prof(q.z)-1.6)-1.9),abs(q.z-65.)-40.);res=U(res,vec2(st*.8,2.));
  float kn=R+1.+.8*cos(an*18.);float cp=max(r-kn,abs(q.z-T-2.)-7.);cp=min(cp,max(r-R-3.,abs(q.z-T+6.)-2.));cp=min(cp,tor(q-vec3(0,0,T+9.),R-4.,2.2));res=U(res,vec2(cp*.75,2.));
  vec3 s=q-vec3(0,0,104.);float z1=prof(104.);float w=cap(s,vec3(-z1-2.,-8.,0),vec3(-z1-17.,-12.,0),3.);w=min(w,tor((s-vec3(-z1-9.,-9.8,0.)).yzx,3.6,1.2));vec3 f=s-vec3(-z1-21.,-12.8,0);w=min(w,max(length(vec2(f.y,abs(f.z)-6.))-5.4,abs(f.x)-2.));w=min(w,box(f,vec3(2.,3.,7.),1.));res=U(res,vec2(w*.8,2.));
 }else{ // a carboy in an iron cage, on claws, under two valves
  float d=tor(q-vec3(0,0,9.),51.,4.6);d=min(d,max(abs(r-51.)-3.,abs(q.z-6.)-5.));res=vec2(d,1.);
  float c=around(an,6.,.5236);float cg=length(vec2(r*sin(c),(r-prof(q.z)-3.)*.7))-3.1;cg=max(cg*.7,max(q.z-T+20.,4.-q.z));res=U(res,vec2(cg,1.));
  for(int i=0;i<3;i++){float z=i==0?24.:i==1?74.:T-24.;float b=ring(r,q.z-z,prof(z)+4.2,2.8,i==1?5.4:4.2);res=U(res,vec2(b*.8,i==1?2.:1.));
   res=U(res,vec2(length(vec3(r*cos(c)-prof(z)-7.,r*sin(c),q.z-z))-3.1,i==1?1.:2.));}
  float l3=around(an,3.,-1.5708);vec3 k=vec3(r*cos(l3),r*sin(l3),q.z);float cl=smin(cap(k,vec3(50,0,20),vec3(66,0,12),5.4),cap(k,vec3(66,0,12),vec3(75,0,3),4.2),4.);
  for(int i=0;i<2;i++){float g=i==0?1.:-1.;cl=min(cl,cap(k,vec3(65,g*2.,9),vec3(72,g*8.,2),2.6));}res=U(res,vec2(cl*.9,1.));
  float cp=max(r-R-1.,abs(q.z-T-2.)-7.);cp=min(cp,max(length(vec2(abs(q.x)*.5+abs(q.y)*.866,abs(q.x)))-R-4.,abs(q.z-T+5.)-2.6));res=U(res,vec2(cp*.7,1.));{float cr=around(an,8.,0.);float w=tor(q-vec3(0,0,T+9.),R-3.4,1.8);w=min(w,length(vec3(r*cos(cr)-R+9.,r*sin(cr),q.z-T-9.2))-2.2);w=min(w,max(max(r-9.,abs(q.z-T-10.)-2.4),-1e3));vec3 y=q-vec3(0,0,T+12.);w=min(w,max(length(vec2(length(y.xz)-7.4,y.y))-1.9,-y.z-1.));res=U(res,vec2(w*.8,2.));}
  for(int i=0;i<2;i++){float g=i==0?1.:-1.;vec3 v=q-vec3(0,0,T);float w=cap(v,vec3(g*16.,-3.,0),vec3(g*36.,-8.,0),3.6);w=min(w,length(v-vec3(g*36.,-8.,0))-6.);w=min(w,cap(v,vec3(g*36.,-8.,0),vec3(g*36.,-8.,12.),2.2));res=U(res,vec2(w*.8,2.));
   vec3 y=v-vec3(g*36.,-8.,13.);float wh=tor(y,8.6,1.9);wh=min(wh,max(min(abs(y.x),abs(y.y))-1.3,max(length(y.xy)-8.6,abs(y.z)-1.2)));res=U(res,vec2(wh*.85,4.));}
 }
 return res;}
float body(vec3 s){if(uFill<=0.)return 1e3;return max(max((length(s.xy)-prof(s.z)+3.6)*.62,s.z-uFullZ),9.-s.z);}
#endif
#if PIECE==2
float body(vec3 p){if(uFill<=0.)return 1e3;vec3 q=p-vec3(0,0,TZ);float f=foot();return p.y<f?length(vec3(q.x,p.y-f,q.z))-TR+2.4:max(length(q.xz)-TR+2.4,p.y-va(uT));}
#endif
#if PIECE==4
vec2 bez(vec3 p,vec3 A,vec3 B,vec3 C){vec3 a=B-A,b=A-2.*B+C,c=a*2.,d=A-p;float kk=1./dot(b,b),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);float P=ky-kx*kx,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*P*P*P;vec2 R;
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)/2.;vec2 uv=sign(x)*pow(abs(x),vec2(1./3.));float t=clamp(uv.x+uv.y-kx,0.,1.);vec3 e=d+(c+b*t)*t;R=vec2(dot(e,e),t);}
 else{float z=sqrt(-P),v=acos(q/(P*z*2.))/3.,m=cos(v),n=sin(v)*1.7320508;vec2 t=clamp(vec2(m+m,-n-m)*z-kx,0.,1.);vec3 e=d+(c+b*t.x)*t.x,g=d+(c+b*t.y)*t.y;R=dot(e,e)<dot(g,g)?vec2(dot(e,e),t.x):vec2(dot(g,g),t.y);}return vec2(sqrt(R.x),R.y);}
vec2 hoseD(vec3 p){vec3 S=uFrom,E=uTo,M=mix(S,E,.55)+vec3(16.,0,30.);vec2 a=bez(p,S,S+vec3(40.,-26.,4.),M),b=bez(p,M,vec3(E.xy+vec2(4.,14.),E.z+38.),E);return a.x<b.x?a:vec2(b.x,1.+b.y);}
vec2 scene(vec3 p){vec3 S=uFrom,E=uTo;vec2 h=hoseD(p);vec2 res=vec2((h.x-7.2)*.9,9.);
 vec3 q=p-S+vec3(17.,0,0);float sp=box(q-vec3(-3.,0,-1.),vec3(3.,10.,9.),1.2);sp=min(sp,max(length(q.yz)-6.,abs(q.x-6.)-7.));sp=min(sp,max(length(q.yz)-8.6,abs(q.x-15.)-3.));sp=min(sp,tor((q-vec3(18.6,0,0)).yzx,7.4,1.5));sp=min(sp,max(length(q.xy-vec2(5.,0))-2.6,abs(q.z-9.)-8.));res=U(res,vec2(sp*.85,2.));
 vec3 v=q-vec3(5.,0,18.);float hd=tor(v,7.4,1.9);hd=min(hd,max(min(abs(v.x),abs(v.y))-1.3,max(length(v.xy)-7.4,abs(v.z)-1.3)));hd=min(hd,length(v-vec3(0,0,.6))-2.7);res=U(res,vec2(hd*.85,4.));
 vec3 e=p-E;float r=length(e.xy);float co=max(r-9.6,abs(e.z+3.)-5.);co=min(co,max(r-12.5,abs(e.z+8.)-2.4));co=min(co,tor(e-vec3(0,0,1.6),9.,1.5));res=U(res,vec2(co*.85,2.));return res;}
#endif
#if PIECE==5
// a coffin plate: a raised rim round a sunken field, a square nail at each end
vec2 scene(vec3 p){vec2 b=uSize*.5;vec2 a=abs(p.xy);float c=min(b.y*.42,9.);float o=max(max(a.x-b.x,a.y-b.y),(a.x+a.y-b.x-b.y+c)*.7071);
 o+=.7*(ns(p.xy*.35)-.5)+.8*(ns(p.xy*.11+4.)-.5);
 float h=6.4*ss(1.2,-2.4,o)+1.;h=mix(h,4.2,ss(-3.6,-5.4,o));h-=.9*ss(1.1,.3,abs(o+8.))*step(13.,b.y);h+=(fbm(p.xy*.13+3.)-.5)*.9;
 vec2 res=vec2(max(o-1.2,(p.z-h)*.45),1.);
 float cr=min(b.y*.3,4.6);vec3 q=vec3(a.x-b.x+(b.y>20.?7.:10.),p.y,p.z-6.);float n=box(q,vec3(cr*.72,cr*.72,3.2),1.);n=max(n,(abs(q.x)+abs(q.y)+q.z*1.4-cr-2.6)*.6);res=U(res,vec2(n,2.));return res;}
#endif
#if PIECE==6
vec2 word(vec2 p){vec2 u=vec2(.5+p.x/uSize.x,.5-p.y/uSize.y);if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)return vec2(0.);return texture(uText,u).rg;}
vec2 scene(vec3 p){vec2 b=uSize*.5+vec2(9.,8.);vec2 a=abs(p.xy);float c=8.;float o=max(max(a.x-b.x,a.y-b.y),(a.x+a.y-b.x-b.y+c)*.7071);if(o>30.)return vec2(o-10.,0.);
 o+=.8*(ns(p.xy*.3)-.5)+1.*(ns(p.xy*.09+4.)-.5);
 float h=9.*ss(1.4,-2.6,o)+1.;h=mix(h,3.,ss(-4.,-6.4,o));h+=(fbm(p.xy*.13+3.)-.5);
 vec2 res=vec2(max(o-1.4,(p.z-h)*.45),1.);
 vec2 w=word(p.xy);float t=3.+w.g*7.*ss(.18,.5,w.r);if(w.r>.1)res=U(res,vec2((p.z-t)*.3+(w.r<.22?1.2:0.),11.));
 vec3 q=vec3(a-b+5.,p.z-9.);res=U(res,vec2(length(q)-2.6,2.));return res;}
#endif
#if PIECE==7
// a long wooden dish: a hollow with three finger bones, and an empty field for their number
float bone(vec3 p,vec2 c,float an,float z,float l){float s=sin(an),o=cos(an);vec2 q=mat2(o,-s,s,o)*(p.xy-c);vec3 v=vec3(q,p.z-z);float d=cap(v,vec3(-l,0,0),vec3(l,0,0),1.9+.5*cos(v.x*.32));
 for(int i=0;i<2;i++){float g=i==0?1.:-1.;d=smin(d,length(v-vec3(g*l,1.9,0))-2.9,1.6);d=smin(d,length(v-vec3(g*l,-1.9,0))-2.9,1.6);}return d;}
vec2 scene(vec3 p){vec2 b=uSize*.5;float R=b.y;float o=length(vec2(max(abs(p.x)-b.x+R,0.),p.y))-R;if(o>30.)return vec2(o-10.,0.);o+=.9*(ns(p.xy*.12)-.5);
 vec2 c=vec2(-b.x+R+1.,0.);float hol=length(p.xy-c)-R+7.;vec2 f=p.xy-vec2(R*.72,0.);float fr=R-9.;float fld=length(vec2(max(abs(f.x)-b.x+R*1.72,0.),f.y))-fr;
 float h=11.*ss(1.,-4.,o)+1.;h=mix(h,2.+.018*dot(p.xy-c,p.xy-c),ss(1.4,-3.,hol));h=mix(h,5.,ss(1.2,-1.8,fld));h-=.8*ns(vec2(p.x*.05,p.y*.9));
 vec2 res=vec2(max(o-1.,(p.z-h)*.42),14.);
 res=U(res,vec2(max(length(vec2(o+1.2,p.z-8.5))-1.6,-1e3),2.));
 float d=bone(p,c+vec2(0,-2.),.55,6.5,10.);d=min(d,bone(p,c+vec2(1.,1.),2.3,9.6,10.));d=min(d,bone(p,c+vec2(-1.,3.),1.45,12.6,9.));res=U(res,vec2(d*.8,11.));return res;}
#endif
#if PIECE==8
// a pile of cards: each a little askew, the top one with its letter in bone
float high(){return 2.8*uCount+.6;}
vec2 at(vec3 p){float i=clamp(floor(p.z/2.8),0.,uCount-1.);float top=step(uCount-1.5,i);float w=(1.-top);vec2 o=(vec2(hash(vec2(i,3.)),hash(vec2(i,8.)))-.5)*vec2(3.4,3.)*w;float a=((hash(vec2(i,5.))-.5)*.05)*w-.012;float s=sin(a),c=cos(a);return mat2(c,-s,s,c)*(p.xy-o);}
vec2 letter(vec2 q){float hh=uSize.y*.5;vec2 u=vec2(.5+q.x/(hh*uFrom.x),.5-q.y/hh);if(min(u.x,u.y)<.01||max(u.x,u.y)>.99)return vec2(0.);return texture(uText,u).rg;}
vec2 scene(vec3 p){vec2 b=uSize*.5;vec2 bb=max(abs(p.xy)-b-3.,0.);float far=length(vec3(bb,max(p.z-high()-8.,0.)));if(far>14.)return vec2(far-4.,0.);
 vec2 q=at(p);float rag=.9*(ns(vec2(q.x+q.y,floor(p.z/2.8)*3.)*.24)-.5);float e=box(vec3(q,0.),vec3(b+rag,9.),2.2);
 float ly=abs(fract(p.z/2.8)-.5);e+=ly>.36?.55:0.;
 vec2 res=vec2(max(e*.6,(p.z-high())*.8),p.z>high()-.5&&e<-.6?13.:12.);
 vec2 w=letter(q);float t=high()+w.g*4.*ss(.2,.5,w.r);if(w.r>.12)res=U(res,vec2(max((p.z-t)*.35,.6*(high()-1.-p.z))+(w.r<.25?1.:0.),11.));return res;}
#endif
#if PIECE==10
const vec4 BED=vec4(${[...coffin.half, coffin.shoulder].map((n) => n.toFixed(1)).join(',')});
float coffin(vec2 p){p.x=abs(p.x);float w=p.y>BED.w?mix(BED.x,BED.y,(p.y-BED.w)/(BED.z-BED.w)):mix(BED.y,BED.x,(p.y+BED.z)/(BED.w+BED.z));return max((p.x-w)*.93,abs(p.y)-BED.z);}
// a coffin's lid, nailed down: three boards, a raised cross
vec2 scene(vec3 p){float o=coffin(p.xy);if(o>30.)return vec2(o-10.,0.);o+=1.+.9*(ns(p.xy*.2)-.5);
 float h=6.*ss(1.2,-2.2,o)+1.;h-=1.6*ss(1.1,.2,abs(abs(p.x)-10.5));h-=.9*ns(vec2(p.x*.9,p.y*.05));
 vec2 res=vec2(max(o-1.,(p.z-h)*.45),14.);
 float cr=min(box(p-vec3(0,-4.,7.),vec3(3.6,34.,2.6),1.),box(p-vec3(0,14.,7.),vec3(16.,3.6,2.6),1.));res=U(res,vec2(cr*.8,1.));
 for(int i=0;i<2;i++){float y=i==0?40.:-42.;res=U(res,vec2(length(vec3(abs(p.x)-13.,p.y-y,(p.z-6.6)*1.2))-2.4,2.));}res=U(res,vec2(length(vec3(abs(p.x)-26.,p.y-22.,(p.z-6.6)*1.2))-2.4,2.));return res;}
#endif
#if PIECE==9
vec2 scene(vec3 p){return vec2(1e3,0.);}
#endif
#if PIECE==2||PIECE==3
#define GLASS
float gls(vec3 p){return tube(p);}
#else
float gls(vec3 p){return 1e3;}
#endif
#if PIECE==3
const float TR=1.;float va(float s){return s;}
#endif
vec3 nrm(vec3 p,bool g){vec2 e=vec2(.4,-.4);
 #define F(q) (g?gls(q):scene(q).x)
 return normalize(e.xyy*F(p+e.xyy)+e.yyx*F(p+e.yyx)+e.yxy*F(p+e.yxy)+e.xxx*F(p+e.xxx));}
const vec3 L=normalize(vec3(-.62,.42,.74));
float slack(vec3 p,vec3 n){return clamp(scene(p+n*.6).x/.6,.25,1.);}
float K=1.;
float shad(vec3 p){float s=1.,t=1.6;for(int i=0;i<54;i++){float d=scene(p+L*t).x;float g=gls(p+L*t);s=min(s,10.*d/(t*K));if(g<.5)s=min(s,.62);t+=clamp(min(d,max(g,3.)),1.2,16.);if(s<.02||t>300.)break;}return clamp(s,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,w=1.;for(int i=1;i<6;i++){float h=float(i)*3.4;o+=max(h-min(scene(p+n*h).x/K,gls(p+n*h)+3.),0.)*w;w*=.64;}return clamp(1.-o*.062,0.,1.);}
vec3 tri(sampler2D t,vec3 p,vec3 n,float s){vec3 w=pow(abs(n),vec3(3.));w/=w.x+w.y+w.z;return textureLod(t,p.yz*s,0.).rgb*w.x+textureLod(t,p.xz*s,0.).rgb*w.y+textureLod(t,p.xy*s,0.).rgb*w.z;}
// the room as metal and glass see it: a tall window up to the left, a low ember behind us, cold night above
vec3 env(vec3 r){vec3 w=normalize(vec3(-.62,.30,.74)),u=normalize(cross(w,vec3(0,0,1))),v=cross(u,w);float f=dot(r,w);vec2 q=vec2(dot(r,u),dot(r,v))/max(f,.01);float win=f>0.?ss(.34,.26,abs(q.x))*ss(.62,.5,abs(q.y))*(1.-.7*ss(.05,.02,abs(q.x)))*(1.-.6*ss(.05,.02,abs(q.y-.08))):0.;
 vec3 c=mix(vec3(.012,.013,.018),vec3(.10,.12,.15),ss(-.1,.85,r.z));c+=vec3(.42,.16,.06)*.5*ss(.35,.95,dot(r,normalize(vec3(.45,-.75,.35))));c+=vec3(.10,.14,.19)*ss(.55,.95,dot(r,normalize(vec3(.75,.5,.25))));return c+vec3(1.,.87,.66)*1.15*win*(.55+.45*ss(-.5,.5,q.y+q.x));}
vec3 lit(vec3 p,inout vec3 n,vec3 rd,float m,out float shade,out float wear){
 vec3 al,tint=vec3(1);float sp=.25,gl=18.,rf=0.,wide=.2,dirt=.6;wear=0.;K=slack(p,n);float a=ao(p,n);
 if(m<1.5||(m>6.5&&m<7.5)){vec3 t=tri(uIron,p+uAt.xyx,n,.0052);float g=dot(t,vec3(.4));vec2 q=p.xy+p.z*.4;vec2 bm=vec2(ns(q*.34+.7)-ns(q*.34),ns(q*.34+vec2(3.7,.7))-ns(q*.34+vec2(3.7,0.)))+.16*vec2(ns(q*1.1+.7)-ns(q*1.1),ns(q*1.1+vec2(5.,.7))-ns(q*1.1+vec2(5.,0.)));n=normalize(n+vec3(bm*.17,0.));
  al=mix(vec3(.021,.022,.026),vec3(.042,.042,.046),ss(.05,.7,g))*(.7+.6*fbm(p.xy*.05+p.z*.03));al=mix(al,vec3(.13,.050,.022),.5*ss(.56,.78,fbm(p.xy*.045+4.))*(1.2-a*.5));sp=.55;gl=34.;wide=.30;rf=.55;if((PIECE==5||PIECE==6)&&n.z>.9){al*=.22;sp=.12;wide=.05;rf=.07;}tint=vec3(.86,.93,1.);wear=1.;if(m>6.5){al*=.1;sp=0.;rf=0.;wear=0.;}}
 else if(m<2.5){vec3 t=mix(tri(uBrass,p+uAt.xyx,n,.0085),vec3(.55),.72);al=t*vec3(.90,.55,.24)*.40;float pat=ss(.45,.72,fbm(p.xy*.09+p.z*.05+9.));al=mix(al,vec3(.10,.115,.075),.45*pat);al*=mix(.35,1.,ss(.35,.95,a));sp=1.25*(1.-.6*pat);gl=54.;wide=.42;rf=1.05*(1.-.5*pat);tint=vec3(1.,.70,.34);wear=1.;}
 else if(m<4.5){al=vec3(.36,.022,.020)*(.75+.5*ns(p.xy*.4));sp=.9;gl=46.;rf=.35;wide=.25;tint=vec3(1.,.75,.7);}
 else if(m<9.5&&m>8.5){
#if PIECE==4
  vec2 h=hoseD(p);float fc=max(dot(n,-rd),0.);vec3 T0=normalize(uTo-uFrom);float ang=atan(dot(n,normalize(cross(T0,vec3(0,0,1)))),n.z);float w1=abs(sin(h.y*34.+ang*1.5)),w2=abs(sin(h.y*34.-ang*1.5));float br=max(ss(.90,.985,w1),ss(.90,.985,w2));
  vec3 in0=uFill>0.?mix(vec3(.15,.005,.005),vec3(.018,.001,.0015),ss(.25,.9,fc)):mix(vec3(.05,.045,.042),vec3(.018,.016,.016),ss(.3,.95,fc));al=mix(in0,vec3(.24,.16,.085)*(.7+.6*ns(vec2(h.y*90.,ang*3.))),br*.85);n=normalize(n+vec3(0,0,.35)*br);sp=1.3;gl=70.;rf=.5*(1.-br);wide=.2;
#endif
 }
 else if(m<10.5){al=mix(vec3(.30,.17,.08),vec3(.12,.06,.03),ss(.5,.72,ns(p.xy*.8+p.z*.7)));sp=.1;rf=.02;}
 else if(m<11.5){vec3 t=tri(uBone,p+uAt.xyx,n,.0062);al=t*vec3(.86,.78,.62)*.62;al*=mix(vec3(.30,.20,.13),vec3(1.),ss(.45,.95,a));sp=.5;gl=26.;rf=.10;wide=.25;wear=.6;}
 else if(m<12.5){float i=floor(p.z/2.8);al=mix(vec3(.30,.21,.12),vec3(.50,.38,.24),hash(vec2(i,2.)))*(.7+.5*ns(vec2(p.x+p.y,i*7.)*.5));al*=ss(.02,.2,.5-abs(fract(p.z/2.8)-.5));al*=mix(.45,1.,ss(0.,uCount*2.8,p.z));sp=.05;}
#if PIECE==8
 else if(m<13.5){vec2 q=at(p);vec2 u=vec2(.5+q.x/uSize.x,.5-q.y/uSize.y);al=pow(textureLod(uBack,clamp(u,.006,.994),0.).rgb,vec3(2.05))*.44;sp=.12;gl=14.;wide=.2;rf=.03;}
#endif
 else if(m<14.5){float gr=ns(vec2(p.x*.05+2.,p.y*.75))*.6+ns(vec2(p.x*.12,p.y*2.1))*.4;al=mix(vec3(.030,.015,.009),vec3(.10,.054,.028),gr);al*=mix(.4,1.,ss(.4,.95,a));sp=.4;gl=22.;rf=.12;wide=.3;wear=.7;tint=vec3(1.,.8,.55);}
 else{al=vec3(.30,.20,.11)*(.5+.8*ns(vec2(atan(p.y,p.x)*40.,p.z*3.)));sp=.1;}
 float dl=max(dot(n,L),0.),s=shad(p+n*1.1);float k=dl*s;shade=k*.8+a*.2;k=mix(k,floor(k*5.+.5)/5.,.35);
 vec3 c=al*(vec3(1.,.88,.70)*2.5*k+vec3(.62,.76,.95)*(.30+.34*n.z)*a*a+vec3(1.,.5,.24)*.30*max(dot(n,normalize(vec3(.35,-.8,.35))),0.)*a);
#if PIECE==1
 float r=length(p.xy);if(m<1.5&&r<76.){float e=ss(.12,.6,cut(p.xy));if(uLit>.5){float g=0.;for(int i=0;i<16;i++){float b=float(i)*2.4,R=float(i)*1.05;g+=cut(p.xy+R*vec2(cos(b),sin(b)));}c=c*.6+vec3(.20,.006,.004)*g/16.*1.6;}else c*=.86-.62*e;}
 if(uLit>.5&&m>1.5&&m<2.5)c+=vec3(.42,.018,.010)*(r<60.?ss(44.,12.,r)*.55:.5)*(.4+.6*max(-n.x*sign(p.x)-n.y*sign(p.y),0.)+.3*c.r);
#endif
#if PIECE==6
 if(uLit>.5){if(m>10.5)c=vec3(.40,.016,.010)*(.45+1.1*k+.35*a)*(.6+dot(al,vec3(1.)));else c+=vec3(.20,.006,.004)*ss(.0,.5,word(p.xy+vec2(0,0)).r+textureLod(uText,vec2(.5+p.x/uSize.x,.5-p.y/uSize.y),0.).b*1.3)*.7;}
#endif
 vec3 h=normalize(L-rd);float nh=max(dot(n,h),0.);c+=vec3(1.,.88,.68)*tint*(sp*pow(nh,gl)+wide*.35*pow(nh,8.)*(.2+al*4.))*s;
 float fr=pow(1.-max(dot(n,-rd),0.),3.);c+=env(reflect(rd,n))*tint*(rf*(.22+.78*fr))*a*mix(.55,1.,s);
 return c;}
void main(){vec2 fc=gl_FragCoord.xy+uOff;vec2 px=vec2(fc.x,uR.y-fc.y)*1280./uR.x;
 O=vec4(0);N=vec4(0,0,1,0);
#if PIECE==9
 // the ball by itself, looking straight at us, 48 across
 vec2 e=(px-uAt)/24.;float rr=length(e);if(rr>1.02)return;vec3 n=vec3(e.x,-e.y,sqrt(max(1.-rr*rr,0.)));float an=atan(e.y,e.x);
 vec3 al=vec3(.62,.52,.36)*(.85+.3*ns(e*9.));float ve=ss(.62,.9,ns(vec2(an*5.+ns(e*7.)*2.2,rr*3.)))*ss(.42,.85,rr);al=mix(al,vec3(.40,.035,.02),ve*.85);al*=mix(1.,.45,ss(.7,1.,rr));
 float ir=.47;if(rr<ir){float t=rr/ir;float f=.6+.5*ns(vec2(an*11.,t*2.))+.25*ns(vec2(an*26.,3.));vec3 A=uLit>.5?mix(vec3(1.,.20,.07),vec3(.34,.008,.006),ss(.25,.95,t)):mix(vec3(.95,.50,.09),vec3(.24,.085,.012),ss(.25,.95,t));al=A*f*1.15;al*=ss(1.02,.86,t);float sl=length(vec2(e.x*3.4,e.y*.84))/(ir*.80);al*=ss(.62,.74,sl);al=mix(al,al*1.7,ss(.35,.9,t)*ss(.2,-.8,-e.y)*.6);}
 vec3 Lv=normalize(vec3(-.55,.55,.72));float k=max(dot(n,Lv),0.);vec3 c=al*(.28+1.25*k);c+=vec3(1.,.93,.8)*(1.3*ss(.115,.07,length(e-vec2(-.17,-.19)))+.35*ss(.06,.03,length(e-vec2(.13,.17))));
 O=vec4(c,ss(1.01,.98,rr));N=vec4(n,1.9);
#else
 float sx=px.x-640.,sy=516.-px.y;vec3 F=vec3(0,CE,-SE),Up=vec3(0,SE,CE);vec3 ro=-F*D-vec3(uAt,0.);vec3 rd=normalize(F*D+vec3(1,0,0)*sx+Up*sy);
 float tz=-ro.z/rd.z;vec3 g=ro+rd*tz;float t=(236.-ro.z)/rd.z,tm=(-12.-ro.z)/rd.z,tg=-1.;vec2 m=vec2(1.,0.);bool hit=false;
 for(int i=0;i<360;i++){vec3 p=ro+rd*t;m=scene(p);if(tg<0.){float dg=gls(p);if(dg<.10)tg=t;else m.x=min(m.x,dg);}if(m.x<.05&&!(tg==t)){hit=true;break;}t+=max(m.x,.05);if(t>tm)break;}
 vec3 p=ro+rd*t;K=1.;vec3 col=vec3(0);float al=0.,sh=1.,wr=0.;bool solidHit=hit&&t<tz+(PIECE==1?30.:.6);
 if(solidHit&&m.y>5.5&&m.y<6.5){ // through here the eye is seen: only the lids' shadow is kept
  float s=shad(p+vec3(0,0,2.)),a=ao(p,vec3(0,0,1));O=vec4(0,0,0,clamp(1.-(.30+.75*s)*(.45+.6*a),0.,.92));N=vec4(0,0,1,61.9);return;}
 if(solidHit){vec3 n=nrm(p,false),n0=n;col=lit(p,n,rd,m.y,sh,wr);al=1.;N=vec4(n0,m.y*10.+1.);}
 else{float s=shad(g+vec3(0,0,.8)),a=ao(g,vec3(0,0,1));al=clamp(1.03-(.18+.82*s)*(.12+.88*a),0.,.95);col=vec3(.008,.006,.006);
#if PIECE==4
  al*=ss(100.,60.,length(g.xy-uTo.xy))*.0+.55;
  al*=clamp(1.03-(.18+.82*s),0.,1.);
#endif
  vec2 rim=min(gl_FragCoord.xy,uBox-gl_FragCoord.xy)*1280./uR.x;al*=ss(1.,PIECE==3?34.:12.,min(rim.x,rim.y));if(uFront>.5)al=0.;}
#ifdef GLASS
 bool vial=PIECE==2;
 if(tg>0.&&tg<t+.5){vec3 q=ro+rd*tg;vec3 n=nrm(q,true);vec3 marks=vec3(0);
  float fr=pow(1.-max(dot(n,-rd),0.),2.4);vec3 rf=env(reflect(rd,n))*(vial?.34+.5*fr:.42+.6*fr);
  if(vial){float X=q.x;rf+=vec3(.78,.88,.86)*(ss(1.9,.4,abs(X+8.8))*.42*(.75+.5*ns(vec2(q.y*.05,1.)))+ss(1.,.2,abs(X-11.))*.16)*ss(30.,44.,q.y);
   float s=(q.y-va(0.))/(va(1.)-va(0.)),k=floor(s+.5);float len=abs(k)<.5?18.:mod(k,5.)<.5?14.:8.;float w=uT>9.?1.1:1.5;marks=vec3(.92,.84,.66)*ss(w,w*.4,abs(s-k)*(va(1.)-va(0.)))*step(X,TR-3.)*step(TR-3.-len,X)*step(-4.5,k)*step(k,uT-.5)*.8;
   if(uSeal>1.5){vec2 v=vec2(q.x*1.1,q.y-va(4.));float R=length(v),A=atan(v.y,v.x);float l=1e3;for(int i=0;i<13;i++){float a0=float(i)*.4833+hash(vec2(float(i),3.))*.36+.16*(ns(vec2(R*.22,float(i)*7.))-.5)*ss(4.,20.,R)*4.;float da=abs(mod(A-a0+3.1416,6.2832)-3.1416);l=min(l,da*R*(1.+.0*R)+step(12.+38.*hash(vec2(float(i),8.)),R)*9.);}l=min(l,abs(R*cos(mod(A,.9666)-.4833)-7.)+step(.2,sin(A*2.+1.))*9.);l=min(l,abs(R*cos(mod(A+.3,.9666)-.4833)-15.)+step(-.1,sin(A*3.+2.))*9.);marks+=vec3(.80,.78,.72)*ss(.9,.2,l)*.62*ss(46.,14.,R);}
  }else{float az=atan(q.y,q.x);float st=uTier<1.5?12.:15.;float zt=q.z/st,z0=floor(zt+.5);float big=mod(z0,2.);marks=vec3(.90,.86,.72)*.55*ss(1.,.35,abs(zt-z0)*st)*step(1.5,z0)*step(z0,uTier<1.5?6.5:7.5)*step(-1.05,az)*step(az,big>.5?-.80:-.62);}
  if(uFront>.5){vec3 c=rf+marks;float a=clamp(max(c.r,max(c.g,c.b))*1.5,0.,.96);col=c/max(a,.02);al=a;sh=1.;N=vec4(n,55.);}
  else{
   vec3 c=mix(vial?vec3(.012,.016,.018):vec3(.012,.016,.015),col*al*vec3(.45,.55,.50),vial?.22:.34);
   c+=(vial?vec3(.07,.09,.09):vec3(.10,.135,.125))*pow(1.-max(dot(n,-rd),0.),1.7);
   // blood: black where it is deep, red only where light still gets through
   vec3 ri=normalize(rd-n*.10);float ti=0.;bool b=false;for(int i=0;i<90;i++){float d=body(q+ri*ti);if(d<.08){b=true;break;}ti+=max(d,.25);if(ti>(vial?36.:200.))break;}
   if(b){vec3 s=q+ri*ti;float deep=0.;for(int i=0;i<40;i++){deep+=vial?.9:2.4;if(body(s+ri*deep)>.02)break;}
    vec2 ee=vec2(.4,-.4);vec3 nb=normalize(ee.xyy*body(s+ee.xyy)+ee.yyx*body(s+ee.yyx)+ee.yxy*body(s+ee.yxy)+ee.xxx*body(s+ee.xxx));float R=vial?14.:44.;
    float thin=exp(-deep/(R*.42));float ld=max(dot(nb,normalize(vial?vec3(-.75,.1,.62):vec3(-.72,-.35,.55))),0.);float back=max(dot(nb,normalize(vec3(.85,-.25,.2))),0.);
    float clot=fbm(vial?vec2(s.x*.10,s.y*.05):vec2(atan(s.y,s.x)*3.,s.z*.05));
    vec3 k=vec3(.0125,.0010,.0014);k+=vec3(.070,.0018,.0022)*pow(ld,2.6)*(.35+1.1*clot);k+=vec3(.32,.010,.007)*thin*thin*(vial?.8:1.1);k+=vec3(.16,.005,.003)*pow(back,3.)*.8;k*=.62+.7*clot;if(uLit>1.5)k*=1.9;c=k;}
   col=c;al=1.;sh=.8;N=vec4(n,55.);}
  }
#endif
 O=vec4(col,al);N.w+=sh*.9;
#endif
}`;

/** The second pass: ink where a form ends, bare metal where it turns outward, hatching in the shade */
export const ink = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D uC,uN,uCut;uniform vec2 uR,uOff,uSize2,uAt;uniform float uLit,uPlinth,uDown;uniform vec3 uCam;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.2)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 fc=gl_FragCoord.xy+uOff;vec2 uv=gl_FragCoord.xy/uSize2;float S=uR.x/1280.;vec4 c=texture(uC,uv);vec4 n=texture(uN,uv);float e=0.,cv=0.,turn=0.;float id=floor(n.w);float w=S*(.5+.7*ns(fc/S*.09));
 for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a));vec4 m=texture(uN,uv+d*w/uSize2);float other=step(2.,abs(floor(m.w)-id));e=max(e,other);float b=1.-dot(m.xyz,n.xyz);turn=max(turn,b*(1.-other));cv+=(1.-other)*dot(m.xyz-n.xyz,vec3(d.x,d.y*uCam.x,d.y*uCam.y));}
 float mat=floor(id/10.);float metal=step(.5,mat)*step(mat,2.5)+step(10.5,mat)*step(mat,11.5)*.6+step(13.5,mat)*step(mat,14.5)*.7;
 float concave=smoothstep(.30,.9,turn)*smoothstep(.2,-.4,cv);e=max(e,concave);
 vec3 k=pow(max(c.rgb,0.),vec3(1./2.05));k=mix(k,k*k*(3.-2.*k),.3);
 float sh=fract(n.w)/.9;vec2 q=fc/S;float h=sin((q.x*.72+q.y*.72+ns(q*.08)*5.)*2.35)*.5+.5;float dk=(1.-smoothstep(.08,.36,sh))*step(.5,id)*(1.-step(54.,id)*step(id,56.));k*=1.-.34*dk*smoothstep(.46,.72,h);
 float edge=smoothstep(.35,1.7,cv)*metal*(1.-e)*(.35+.65*smoothstep(.05,.6,sh))*(.55+.9*ns(q*.5));vec3 bare=mat<1.5?vec3(.74,.76,.78):mat<2.5?vec3(1.,.83,.50):vec3(.95,.86,.68);k=mix(k,bare,edge*.55);
 k=mix(k,vec3(.022,.014,.012),e*.9*(1.-smoothstep(.28,.6,k.r-k.g)*step(k.g,.45)*step(.5,uLit)));
 if(uPlinth>.5&&uLit>.5&&id>10.5&&id<11.5){ // the light in the cuts lies over the ink
  vec2 p=vec2(fc.x,uR.y-fc.y)*1280./uR.x;vec3 F=vec3(0,uCam.y,-uCam.x),U=vec3(0,uCam.x,uCam.y);vec3 rd=normalize(F*uCam.z+vec3(1,0,0)*(p.x-640.)+U*(516.-p.y)),ro=-F*uCam.z;vec3 g=ro+rd*((12.-9.*uDown-ro.z)/rd.z);vec2 a=g.xy-uAt;float r=length(a);
  float l=texture(uCut,vec2(.5+a.x/180.,.5-a.y/180.)).r;l=smoothstep(.45,.95,l)*step(r,75.);k=mix(k,vec3(.66,.045,.030),l*.88);k+=vec3(.34,.13,.05)*smoothstep(.8,1.,l)*.5;}
 o=vec4(k,id>60.&&id<62.?c.a:max(c.a,e*step(.5,max(id,1.))*step(.3,c.a)));}`;
