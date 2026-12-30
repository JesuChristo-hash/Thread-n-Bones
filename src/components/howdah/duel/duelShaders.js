// @ts-nocheck
// The painted beasts, their organs, the crew, the weather and the lens, as WebGL2 shaders.
export const SHADERS = {
lib: `uniform float T,see,blood,air,still,foe,fog,ash;uniform vec4 Tr[4];uniform vec4 L[7];uniform vec3 LC[7];
const vec2 SZ=vec2(2576.,1449.),AS=vec2(1650.,980.),HC=vec2(1370.,790.);
float el(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
float open(vec2 p){if(foe>.5){float m=0.,w=(fb(p*.017)-.5)*.75+(n(p*.055)-.5)*.22;for(int i=0;i<4;i++)if(Tr[i].z>1.)m=max(m,smoothstep(1.,.86,distance(p,Tr[i].xy)/Tr[i].z+w));return m;}float r=see*1750.;return smoothstep(r,r-420.,distance(p,HC)+130.*(fb(p*.006)-.5))*step(.001,see);}
vec3 lights(vec2 p){vec3 s=vec3(0.);for(int i=0;i<7;i++){float d=distance(p,L[i].xy);s+=LC[i]*L[i].z*exp(-d*d/(2.*L[i].w*L[i].w));}return s;}
vec3 mood(vec3 c,float k){float l=dot(c,vec3(.3,.55,.15));c=mix(c,l*vec3(.92,.93,.95)*(.55+.45*blood),k*(1.-blood)*.85);return mix(c,l*vec3(.55,.78,1.15),k*(1.-air)*.6);}
`,
bgf: `in vec2 v;out vec4 o;uniform sampler2D bg;uniform float scr;uniform vec4 F[4];
void main(){vec2 q=v*SZ+vec2(0.,foe*200.);if(foe>.5&&q.y>1420.)q.y=2840.-q.y;const float hor=1206.;vec2 gx=dFdx(q)/SZ,gy=dFdy(q)/SZ;
 float sx=mod((q.x+scr*.034834)/SZ.x,2.);sx=sx<1.?sx:2.-sx;vec3 c=textureGrad(bg,vec2(.035+.93*sx,q.y/SZ.y),gx,gy).rgb;
 float k=(q.y-hor)/(1345.-hor);
 if(k>0.){k=.55+.45*k;float X=(q.x-1288.)/k+scr,t=abs(mod(X/1450.,2.)-1.);vec3 g=textureGrad(bg,vec2(1288.+(t-.5)*1400.*k,q.y)/SZ,gx,gy).rgb;
  g*=.72+.6*fb(vec2(X*.0035,k*2.));c=mix(c,g,smoothstep(.56,.70,k));
  float s=.62*exp(-pow(el(q,vec2(1120.,1322.),vec2(760.,42.)),2.));for(int i=0;i<4;i++)s=max(s,.88*exp(-pow(el(q,F[i].xy+vec2(8.,-2.),vec2(118.,19.)),2.))*(1.-.75*F[i].z));c*=1.-s;}
 o=vec4(c,1.);}
`,
mov: `uniform float by,pit,hd,how,brv,lump;uniform vec4 Bg[2];uniform vec2 Jp[2];uniform float Ja[2];
vec2 rt(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
float wy(float y,float j){return smoothstep(j-60.,j+240.,y);}
vec2 pull(vec2 p){float z=1.-smoothstep(900.,1015.,p.y)*(1.-lump),a=z*wy(p.y,Jp[0].y)*smoothstep(1.,.2,abs(p.x-610.)/330.),b=z*wy(p.y,Jp[1].y)*smoothstep(1.,.1,abs(p.x-1530.)/400.);
 return p+a*(rt(p-Jp[0],Ja[0])-(p-Jp[0]))+b*(rt(p-Jp[1],Ja[1])-(p-Jp[1]));}
vec2 rest(vec2 p){{vec2 c=vec2(1545.,610.),h=vec2(640.,610.);float a=smoothstep(1.,0.,length((p-c)/vec2(300.,340.))),b=smoothstep(1.,0.,length((p-h)/vec2(250.,320.)));p+=a*(Bg[0].xy+(p-c)*Bg[0].z)+b*(Bg[1].xy+(p-h)*Bg[1].z);}float b=smoothstep(1.,.3,el(p,vec2(1150.,640.),vec2(560.,460.)));p.y+=b*brv*9.*smoothstep(560.,960.,p.y);p.y-=b*brv*4.*smoothstep(560.,400.,p.y);
 float k=smoothstep(372.,335.,p.y)*smoothstep(955.,985.,p.x)*smoothstep(1275.,1245.,p.x);vec2 h=vec2(1105.,350.);p=mix(p,h+rt(p-h,how),k);
 h=vec2(1760.,600.);p=mix(p,h+rt(p-h,hd),smoothstep(1690.,2060.,p.x));h=vec2(1080.,700.);return h+rt(p-h,pit)+vec2(0.,by);}
vec2 rig(vec2 p){vec2 h=vec2(1080.,700.);return h+rt(p-h,pit)+vec2(0.,by);}
vec4 clip(vec2 w){vec2 g=w/SZ*2.-1.;return vec4(g.x,-g.y,0.,1.);}
`,
fgf: `in vec2 v;out vec4 o;uniform float scr;uniform vec4 P[8],B[14];
void main(){vec2 q=v*SZ;vec3 c=vec3(0.);float a=0.;
 float f=fb(vec2((q.x+scr*.8)*.002+T*.05,q.y*.0047-T*.012));a=smoothstep(1000.,1400.,q.y)*smoothstep(.40,.85,f)*.62;c=vec3(.17,.165,.155)*a;
 for(int i=0;i<8;i++){float g=P[i].z;if(g>=1.)continue;vec2 u=(q-P[i].xy+vec2(0.,38.*g))/vec2(70.+150.*g,26.+62.*g);if(dot(u,u)>3.2)continue;float d=exp(-dot(u,u)*1.6)*(1.-g)*(1.-g)*min(1.,g*9.)*P[i].w*smoothstep(.2,.7,fb(q*.017+float(i)*9.-vec2(0.,g*1.5)));c=mix(c,vec3(.25,.225,.19),d*.62);a=mix(a,1.,d*.62);}
 if(q.x>1500.&&q.y>560.)for(int i=0;i<14;i++){float g=B[i].z;if(g>=1.)continue;vec2 u=(q-B[i].xy)/(vec2(20.,15.)+vec2(120.,84.)*sqrt(g));if(dot(u,u)>3.)continue;float s=fb((q-B[i].xy)*.016+float(i)*5.3+vec2(0.,g*1.2)),d=exp(-dot(u,u)*1.5)*(1.-g)*(1.-g*.5)*min(1.,g*14.)*B[i].w*smoothstep(.22,.78,s);d=min(.72,d*1.7);c=mix(c,vec3(.56,.52,.46),d);a=mix(a,1.,d);}
 float A=ash*ash*(.55+.45*ash),e=smoothstep(600.+A*1500.,-90.+A*900.,q.x+140.*fb(vec2(q.y*.0047,T*.35))-80.*fb(q*.0094+T*.5));{vec2 w=vec2(q.x*.0030-T*.42*still,q.y*.0040+T*.06);w+=.55*vec2(fb(w*1.7+3.),fb(w*1.9+9.));float n1=fb(w*1.6),n2=fb(w*4.6+vec2(-T*.5*still,0.)),n3=fb(w*13.),B=n1*.55+n2*.30+n3*.15,s=smoothstep(-40.+A*1500.,-420.+A*1080.,q.x+520.*(B-.5));vec3 sm=mix(vec3(.030,.022,.020),vec3(.155,.105,.080),smoothstep(.3,.75,B))+vec3(.95,.24,.045)*pow(smoothstep(.46,.80,n2*.6+n3*.4),2.)*.75;c=mix(c,sm,s*.94);a=mix(a,1.,s*.94);c+=vec3(.62,.16,.035)*e*e*(.10+.55*fb(vec2(q.x*.0094+T*.8,q.y*.0078+T*.25)))*(1.-.75*s);}
 for(int k=0;k<3;k++){float s=75.+float(k)*57.;vec2 a2=vec2(q.x+(T*(48.+float(k)*50.)+scr*(.35+.3*float(k)))*still,q.y+sin(T*.6+float(k))*18.-T*9.)/s,i=floor(a2);float r=h1(i+float(k)*17.);vec2 u=fract(a2)-.5-.32*vec2(h1(i+3.)-.5,h1(i+9.)-.5);
  c+=step(.9,r)*smoothstep(.045,.012,length(u*vec2(1.,1.5)))*mix(vec3(.34,.32,.29),vec3(1.4,.5,.12),smoothstep(1160.+ash*1500.,80.+ash*900.,q.x))*.7;}
 o=vec4(c,a);}
`,
skv: `layout(location=0) in vec2 a;out vec2 uv,sp;uniform int kind;uniform vec4 box;uniform vec2 C,P0,J[4],Q[4];uniform float S,own,A[4];
void main(){vec2 P=mix(box.xy,box.zw,a),p;uv=P/SZ;
 if(kind==0){sp=P;p=rest(pull(P));}
 else if(kind==1){sp=C+(P-P0)*S;p=rest(mix(sp,J[0]+rt(sp-J[0],own),wy(sp.y,J[0].y)));
  p=mix(p,Q[1]+rt(sp-J[1],A[1]),smoothstep(J[1].y-75.,J[1].y+75.,sp.y));p=mix(p,Q[2]+rt(sp-J[2],A[2]),smoothstep(J[2].y-55.,J[2].y+55.,sp.y));p=mix(p,Q[3]+rt(sp-J[3],A[3]),smoothstep(J[3].y-32.,J[3].y+32.,sp.y));}
 else if(kind==2){uv=a;sp=P;p=rest(C+rt(P-C,own*smoothstep(1985.,2085.,P.x+(P.y-900.)*.3)));}
 else if(kind==3){uv=a;sp=P;float l=max(0.,(P.y-515.)/500.);p=rest(C+rt(P-C,smoothstep(0.,.22,l)*(own+l*A[0]+l*l*A[1])));}
 else{uv=a;sp=P;p=rest(P);}
 gl_Position=clip(p);}
`,
skf: `in vec2 uv,sp;out vec4 o;uniform sampler2D tex,mask,inside;uniform vec4 Bg[2];uniform vec2 hp,res;uniform float mk,far,blk,cut,back,trim,face,brow,sneer,flare,glass,knee,fade,front,sc;
float w(vec2 p,vec2 c,vec2 r){return smoothstep(1.,0.,el(p,c,r));}
void main(){if(back>.5){float e=el(sp,vec2(2082.,896.),vec2(74.,48.)),a=smoothstep(1.,.78,e);o=vec4(mood(mix(vec3(.13,.035,.03),vec3(.035,.012,.012),smoothstep(-40.,60.,sp.x-2050.)),1.)*a,a);return;}vec2 u=uv;u.y-=blk*smoothstep(1.,.5,el(sp,vec2(2092.,700.),vec2(46.,27.)))*36./SZ.y;
 float crease=0.;if(face>.5&&sp.x>1960.){float b1=w(sp,vec2(2138.,662.),vec2(86.,52.)),b2=w(sp,vec2(2066.,652.),vec2(70.,46.)),lid=w(sp,vec2(2104.,742.),vec2(66.,30.)),sn=w(sp,vec2(2168.,752.),vec2(80.,64.)),no=w(sp,vec2(2200.,806.),vec2(64.,54.));
  vec2 d=b1*brow*vec2(-6.,25.)+b2*brow*vec2(4.,11.)-lid*max(brow,0.)*vec2(0.,9.)+sn*sneer*vec2(-9.,-17.);d+=no*flare*(sp-vec2(2200.,806.))*.24;u-=d/SZ;crease=max(brow,0.)*(b1+.6*b2+.5*lid)+1.1*sneer*sn;}
 vec4 c=texture(tex,u);if(crease>0.){vec3 lo=textureLod(tex,u,3.2).rgb;c.rgb=max(c.rgb+(c.rgb-lo)*crease*1.1-crease*.035,0.);}float a=c.a*(cut>0.?smoothstep(cut,cut+60.,sp.y):1.);{float q=max(0.,880.-sp.x),q2=max(0.,650.-sp.x);a*=1.-trim*step(sp.x,880.)*smoothstep(-20.,8.,sp.y-max(900.-.0042*q2*q2,1036.-.6*q-.006*q*q));}if(a<.004)discard;c*=a/c.a;vec3 h=c.rgb*vec3(.80,.775,.75);
 vec4 mm=texture(mask,sp/SZ);float op=open(sp),m=(glass>.5?smoothstep(knee+70.,knee-60.,sp.y):mm.r)*op*mk;vec3 dk=h*h*vec3(.34,.20,.12)+h*vec3(.105,.062,.042)+vec3(.010,.003,.002)*a;vec3 wall=c.rgb;if(face>.5&&m>.002){vec3 f=texture(inside,sp/SZ).rgb*a;
  if(sc>.01&&mm.b>.02){float q=sp.x-1200.,y=sp.y-(478.+5.2e-4*q*q),k=smoothstep(120.,60.,abs(y))*smoothstep(820.,900.,sp.x)*mm.b,l=dot(f,vec3(.3,.55,.15)),bone=k*smoothstep(.10,.24,l)*smoothstep(-.02,.05,f.g-f.r*.55);
   float n1=fb(sp*.012+3.),cr=smoothstep(.030,.008,abs(fb(sp*vec2(.030,.013)+11.)-.5));f=mix(f,l*vec3(.50,.31,.42),bone*min(sc,1.)*smoothstep(.36,.6,n1)*.85);
   float s2=clamp(sc-1.,0.,1.);f=mix(f,vec3(.10,.008,.008),bone*s2*cr*.95);f=mix(f,f*vec3(.80,.30,.24),bone*s2*smoothstep(.42,.62,n1)*.8);f=mix(f,l*vec3(.42,.41,.42),bone*clamp(sc-2.,0.,1.)*.85);}
  wall=f;dk=f*mix(.92,.80,mm.b);}
 h=mix(h,dk,m);float lip=op*(1.-op)*4.*face*mm.r;h=mix(h,h*vec3(.75,.30,.22)+vec3(.085,.022,.014)*a,lip*.75);
 if(front>.5){float k=m*(1.-mm.b);h*=k;a*=k;c.rgb*=k;wall*=k;if(a<.004)discard;}
 h+=mix(c.rgb,wall,m)*(glass>.5?.55:1.)*lights(sp)*mix(.03,face>.5?mix(.22,.42,mm.b):.58,m)*(.35+.65*blood)*(1.-far);if(far<.5){vec2 c=vec2(1545.,610.),q=vec2(640.,610.),R=vec2(300.,340.),Q=vec2(250.,320.);float sh=w(sp-Bg[0].xy*1.6,c,R)-w(sp+Bg[0].xy*1.6,c,R)+w(sp-Bg[1].xy*1.6,q,Q)-w(sp+Bg[1].xy*1.6,q,Q);h*=1.+clamp(sh*1.25,-.34,.34)*(1.-m);if(face>.5)h*=1.-.78*(1.-m)*smoothstep(1.,.35,el(sp,vec2(1665.,866.),vec2(105.,62.)));}
 {float d=distance(sp,L[6].xy);h+=c.rgb*vec3(1.5,.30,.12)*L[6].z*(.38*exp(-d*d/56000.)+.14*exp(-d*d/9000.))*(1.-m)*(1.-far)*(1.-.75*see);}
 h=mood(h,1.);h*=mix(1.,.62,smoothstep(980.,1360.,sp.y));
 h=mix(h,h*.34+vec3(.028,.027,.025)*a,far);if(glass>.5&&m>.002){float rim=1.-smoothstep(.45,.98,textureLod(tex,uv,4.2).a/max(.001,1.)),top=smoothstep(fade,fade+150.,sp.y);vec3 lo=textureLod(tex,uv,3.6).rgb;float g=mix(1.,(.40+.42*rim)*mix(.35,1.,top),m);
  g*=mix(.16,1.,smoothstep(.72,1.25,length((vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res*SZ-hp)/vec2(165.,215.))));
  h=h*g+max(0.,dot(c.rgb-lo,vec3(.33))-.02)*vec3(1.,.72,.5)*m*.55*top;a*=g;}
 if(foe>.5){float l=dot(h,vec3(.3,.55,.15)),k=1.-m;h=mix(h,mix(h,l*vec3(.94,.95,1.04),.62)*vec3(.78,.75,.75)+c.rgb*vec3(.10,.03,.02)*smoothstep(.45,.7,fb(sp*vec2(.013,.0042)+9.)),k);h=mix(h,vec3(.135,.128,.118)*a,fog*k);if(face>.5){float g=exp(-dot((sp-vec2(2092.,700.))/vec2(17.,12.),(sp-vec2(2092.,700.))/vec2(17.,12.)));h+=vec3(1.6,.75,.18)*g*a*(1.-blk);}}
 o=vec4(h,a);}
`,
rdv: `layout(location=0) in vec2 a;out vec2 q,sp;uniform vec2 P;void main(){q=a*190.;sp=P+q;gl_Position=clip(rig(sp));}
`,
rdf: `in vec2 q,sp;out vec4 o;uniform sampler2D mask;uniform vec3 col;uniform float pick;
void main(){float op=open(sp)*smoothstep(.2,.8,texture(mask,sp/SZ).r);op=max(op,smoothstep(780.,700.,sp.x)*open(sp));float d=dot(q,q);
 vec2 z=sp*.021;float ca=pow(1.-abs(n(z+vec2(T*.21,T*.13))-n(z*1.13-vec2(T*.17,-T*.19)+4.)),7.);
 o=vec4(col*(.90*exp(-d/11000.)*(.72+.62*ca)+1.9*exp(-d/1500.))*(1.+.6*pick)*mix(.30,1.,op),0.);}
`,
bdv: `layout(location=0) in vec4 a;out vec2 uv,sp;void main(){uv=a.zw;sp=a.xy;gl_Position=clip(rig(sp));}
`,
bdf: `in vec2 uv,sp;out vec4 o;uniform sampler2D cr,mask;uniform vec3 col;uniform vec2 P;uniform float shade,pick;
void main(){float op=open(sp)*smoothstep(.2,.8,texture(mask,sp/SZ).r);op=max(op,smoothstep(780.,700.,sp.x)*open(sp));
 vec2 uw=uv+still*vec2(.0030*sin(sp.y*.075+T*1.9),.0022*sin(sp.x*.08-T*1.6));float w=mix(textureLod(cr,uw,2.).a,textureLod(cr,uw,3.2).a,.45),d=distance(sp,P);if(shade>.5){o=vec4(0.,0.,0.,smoothstep(0.,1.,textureLod(cr,uv,4.).a)*.24*op);return;}
 vec4 t=texture(cr,uv);float f=smoothstep(.12,1.,w)*op,e=smoothstep(.98,.40,w)*exp(-d*d/4200.),g=smoothstep(.10,.42,t.r-t.b*1.5)*smoothstep(.45,.2,uv.x-.22);
 vec3 body=vec3(.045,.016,.014)+t.rgb*vec3(.10,.05,.04)+col*e*.55+vec3(1.,.50,.10)*g*.9;
 o=vec4(body*f*.70+(col*.75+.25)*(exp(-d*d/60.)+.20*exp(-d*d/420.))*op,f*.70*(1.-.4*g));}
`,
spv: `layout(location=0) in vec2 a;out vec2 uv,sp;uniform vec4 R;uniform vec2 C,K;uniform float A,Z,grow,ro;uniform vec2 rp;
void main(){vec2 e=(a*2.-1.)*(R.zw-R.xy)*.5*grow,q=e*Z*K;float c=cos(A),s=sin(A);sp=C+vec2(q.x*c-q.y*s,q.x*s+q.y*c);uv=((R.xy+R.zw)*.5+e)/AS;gl_Position=clip(rig(rp+rt(sp-rp,ro)));}
`,
spf: `in vec2 uv,sp;out vec4 o;uniform sampler2D s0,s1,s2,hide,mask;uniform float tuck,star,st,shade,wob,glow,ends,numb,full;uniform vec4 R;uniform vec3 tint;
void main(){vec2 u=uv+wob*still*vec2(sin(uv.y*52.+T*1.2),cos(uv.x*60.-T*.95))*.0006;
 vec2 b=step(R.xy/AS,uv)*step(uv,R.zw/AS);vec2 z=(uv*AS-R.xy)/(R.zw-R.xy);float in0=b.x*b.y*mix(1.,smoothstep(.0,.26,z.x)*smoothstep(1.,.74,z.x),ends),op=open(sp);vec4 mm=texture(mask,sp/SZ);op*=mix(1.,smoothstep(.55,.95,mm.r),tuck);
 if(shade>.5){float a=textureLod(s0,uv,4.6).a*in0*op*.78;o=vec4(0.,0.,0.,a);return;}
 vec4 t=mix(mix(texture(s0,u),texture(s1,u),clamp(st,0.,1.)),texture(s2,u),clamp(st-1.,0.,1.))*in0;float dead=clamp(st-2.,0.,1.);
 vec3 c=t.rgb,hd=texture(hide,sp/SZ).rgb;float l=dot(c,vec3(.3,.55,.15));
 c=mix(c,c*c*1.25+c*.12,.45)*vec3(1.,.9,.76);
 float rim=smoothstep(.30,.98,textureLod(s0,uv,3.4).a);c*=(.58+lights(sp)*.16+tint*glow*.62)*mix(.34,1.,rim);
 c=mix(c*.86,c*1.12+t.rgb*glow*vec3(.42,.12,.05),star);c=mix(c,l*vec3(.30,.29,.31),dead*.95);c=mix(c,l*vec3(.40,.37,.46),numb*.78);c+=t.rgb*full*vec3(1.5,.62,.10)*(.45+.55*fb(uv*AS*.022+vec2(0.,-T*.5)));
 vec3 lo=textureLod(hide,sp/SZ,4.5).rgb;float d=dot(hd-lo,vec3(.33));
 c=mix(c,hd*vec3(.62,.47,.30)*t.a,.12);c*=1.+clamp(d*1.1,-.2,.16);c+=max(0.,d-.03)*vec3(1.05,.86,.55)*t.a*.5;
 c*=mix(1.,mix(.42,1.,smoothstep(.1,.95,mm.g)),tuck);c=mood(c,1.);o=vec4(c,t.a)*op;}
`,
arv: `layout(location=0) in vec4 a;layout(location=1) in vec3 b;out vec3 k;out vec2 sp;uniform float tau,per,flow,shutv;uniform vec2 hk,hc;uniform vec4 Rd[4];
float wave(float r){float s=0.;for(int i=0;i<5;i++){float x=r-(tau+float(i)*per)*760.;s+=exp(-x*x/3600.);}return s*exp(-r/1500.);}
void main(){float w=wave(b.x)*flow*step(12.,b.z);vec2 q=a.xy;float g=0.;for(int i=0;i<4;i++){float d=distance(q,Rd[i].xy);g=max(g,Rd[i].z*exp(-d*d/2600.));}g*=step(12.,b.z);q+=(q-hc)*hk*smoothstep(520.,250.,distance(q,hc));sp=q+a.zw*b.y*(b.z*.5*(1.+.42*w)*mix(1.,.55-.33*exp(-pow((b.x-70.)/26.,2.)),shutv)+g*max(0.,36.-b.z*.5));k=vec3(b.x,b.y,w);gl_Position=clip(rig(sp));}
`,
lnv: `layout(location=0) in vec2 a;out vec2 q;uniform vec2 P;uniform float Z;void main(){q=a*1.32;gl_Position=clip(P+q*Z);}
`,
lnf: `in vec2 q;out vec4 o;uniform sampler2D view,inside;uniform vec2 sight;uniform float lid,lock,mine,hit,beat,set,rdy,wide,puls;
void main(){float r=length(q),a=atan(q.y,q.x);vec2 e=vec2(cos(a),sin(a));float w=(fb(e*2.3+3.)-.5)*.16+(n(e*9.)-.5)*.035,R=.965+w*.35,O=1.20+w*1.1;
 vec3 gold=mix(vec3(1.35,.56,.13),vec3(1.7,1.05,.42),wide);float halo=rdy*(.20+.24*puls+.16*wide)*pow(smoothstep(1.32,O-.03,r),2.);if(r>O){if(halo<.004)discard;o=vec4(gold*halo,0.);return;}vec2 p=q*(.84+.16*r*r);vec3 c=texture(view,vec2(p.x*.5+.5,.5-p.y*.5)).rgb;
 // what the eye does to the world: soft at the edge, a little amber, brighter where it looks
 c=c*vec3(1.08,1.0,.86);c=c*1.55/(1.+c*.45)+.006;c*=mix(1.,.42,smoothstep(.66,1.,r));
 vec2 d=p-sight;float g=length(d),z=mix(mix(.17,.085,set*set),.07,lock),cr=n(p*46.)*.45+.55,ring=smoothstep(.009,.003,abs(g-z)+.004*n(p*70.))*step(.24,abs(fract(atan(d.y,d.x)/6.2832*4.+.125)-.5)),tick=(smoothstep(.0055,.002,abs(d.x))*step(z*1.15,abs(d.y))*step(abs(d.y),z*2.)+smoothstep(.0055,.002,abs(d.y))*step(z*1.15,abs(d.x))*step(abs(d.x),z*2.));
 vec3 rc=mix(vec3(.80,.74,.58),vec3(1.5,.48,.16)*(1.+.7*beat),lock);c+=rc*(ring+tick*.8)*cr*(1.-lid)*mix(.72,1.1,mine)*step(r,.93);
 c*=1.+.22*exp(-g*g*9.)*mine;c=mix(c,vec3(.5,.03,.01)*(.4+fb(q*4.)),hit*smoothstep(.2,1.,r)*.8);
 {vec2 h=q-vec2(-.42,-.56);float s=smoothstep(.20,.0,abs(length(q-vec2(.10,.12))-.90))*smoothstep(.52,.0,length(h));c+=vec3(.50,.47,.40)*s*.20*(.6+.6*n(q*5.+T*.1*still));}
 // loaded and steady: the whole eye lights from its rim inward, and swells on her beat. Wider and paler when the foe reels
 c+=gold*rdy*(1.-lid)*(.50+.42*puls+.12*wide)*pow(smoothstep(.55,1.,r),2.)*(.80+.35*fb(e*3.+vec2(T*.35*still,0.)));
 // the lids, when the lookout is struck
 float y=q.y+.05*sin(q.x*5.),L=1.03-lid*1.05,lm=smoothstep(L-.03,L+.02,abs(y)+.10*q.x*q.x*(1.-lid));vec3 f=texture(inside,(vec2(1010.,640.)+q*vec2(250.,215.))/SZ).rgb;
 vec3 ld=f*vec3(.46,.40,.38)*(.55+.45*smoothstep(1.,.2,r));ld*=1.-.6*smoothstep(.05,.0,abs(abs(y)-L-.02));c=mix(c,ld,lm*step(.01,lid));
 // the socket: wet flesh from her own lining, lit from above
 vec3 t=texture(inside,(vec2(1290.,640.)+e*(150.+230.*r)+q*40.)/SZ).rgb;float b=(r-R)/(O-R),k=smoothstep(-.03,.03,r-R),bump=sin(clamp(b,0.,1.)*3.1416);
 vec3 s=(t*1.25+vec3(.03,.008,.006))*(.30+.95*bump*(.62-.38*q.y))+vec3(.55,.42,.34)*pow(max(0.,bump*(.5-.55*q.y+.3*(n(e*14.+r*6.)-.5))),11.)*1.1;s+=(t+.12)*gold*rdy*(.55+.6*puls)*(1.-.75*clamp(b,0.,1.));
 c=mix(c,s,k);c*=1.-.55*smoothstep(.10,.0,abs(r-R))*(1.-.4*k);float al=smoothstep(O,O-.05,r);o=vec4(c*al+gold*halo*(1.-al),al);}
`,
nvv: `layout(location=0) in vec4 a;out vec2 k;void main(){k=a.zw;gl_Position=clip(a.xy);}
`,
nvf: `in vec2 k;out vec4 o;uniform sampler2D art;uniform float live;
void main(){vec3 c=texture(art,vec2(k.x*2.2,k.y*.4+.5)).rgb;float l=dot(c,vec3(.33)),e=smoothstep(1.,.72,abs(k.y)),z=1.-k.y*k.y;c=mix(c*vec3(.75,.45,.38),vec3(l)*vec3(1.05,.86,.66),.6)*(.22+.95*z*(.65-.35*k.y));
 float x=fract(k.x*1.3-T*.55*still);c+=vec3(.95,.62,.25)*live*exp(-pow((x-.5)/.09,2.))*z*.55;o=vec4(c*e,e);}
`,
gbv: `layout(location=0) in vec2 a;out vec2 q;uniform vec2 P;uniform float Z,A,Y;void main(){q=a*1.6;vec2 e=q*vec2(Y,1.);float c=cos(A),s=sin(A);gl_Position=clip(P+vec2(e.x*c-e.y*s,e.x*s+e.y*c)*Z);}
`,
gbf: `in vec2 q;out vec4 o;uniform vec3 col;uniform float seed,op;
void main(){float r=length(q)+(fb(q*2.6+seed+T*2.*still)-.5)*.75,a=smoothstep(1.,.80,r);float z=sqrt(max(0.,1.-r*r));vec3 c=col*(.18+.75*z*(.6-.4*q.y))+vec3(1.,.9,.7)*pow(max(0.,z*.75-.4*q.y-.25*q.x),10.)*.7;o=vec4(c*a*op+col*.35*exp(-dot(q,q)*1.4)*(1.-a)*op,a*op);}
`,
arf: `in vec3 k;in vec2 sp;out vec4 o;uniform sampler2D art,hide,mask;uniform float flow,alive,shade;
void main(){float op=open(sp)*smoothstep(.2,.8,texture(mask,sp/SZ).r),e=smoothstep(1.,.80,abs(k.y))*smoothstep(0.,16.,k.x);if(shade>.5){o=vec4(0.,0.,0.,smoothstep(1.,.1,abs(k.y))*.5*op);return;}
 vec3 c=texture(art,vec2(k.x/420.,k.y*.40+.5)).rgb;c=c*c*1.3;c*=mix(vec3(.55,.5,.5),vec3(1.15,.95,.95),flow)*(.35+.65*(1.-k.y*k.y));c+=vec3(1.05,.20,.09)*k.z*(.35+.65*(1.-k.y*k.y))*blood*.75;
 float l=dot(c,vec3(.3,.55,.15));c=mix(l*vec3(.36,.33,.36),c,alive);
 vec3 hd=texture(hide,sp/SZ).rgb,lo=textureLod(hide,sp/SZ,4.5).rgb;float d=dot(hd-lo,vec3(.33));c=mix(c,hd*vec3(.62,.47,.30),.13);c+=max(0.,d-.02)*vec3(1.,.8,.5)*.8;
 c=mood(c,1.);o=vec4(c*e,e)*op;}
`,
};
