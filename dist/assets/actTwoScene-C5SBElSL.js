import{B as e,F as t,G as n,H as r,I as i,K as a,L as o,R as s,U as c,W as l,_ as u,d,f,g as p,h as ee,p as m,u as te,v as h,z as g}from"./index-C_uuH-gu.js";import{t as _}from"./titleShaders-BaSXOobR.js";import{a as ne,c as v,d as y,f as re,i as b,l as ie,n as x,o as ae,p as S,r as oe,s as se,t as C,u as ce}from"./sceneKit-CKtD1Gmo.js";var w=oe,T=`
uniform sampler2D bone;
vec4 bones(float s, float y, float g, float apart, float soft){
  vec4 c=vec4(0.); float k0=floor(s/apart); if(abs(y)>g*1.04) return c;
  for(int j=0;j<5;j++){ float k=k0-float(j); if(k<1.) break; float lean=.5*sin(k*2.3)*.10, b=s-k*apart+abs(y)*lean; 
    vec2 uv=vec2(.501+.49*y/g,.035+b/(1.25*g)); if(uv.y>1.) continue; vec4 t=textureLod(bone,uv,soft); t*=smoothstep(1.,.80,uv.y)*(.75+.5*fract(k*.37)); c+=t*(1.-c.a); }
  return c;
}`,le={full:x,plate:{v:`#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; uniform float mirrored, foot; out vec2 uv, at; void main(){uv=inf;at=pos;float y=mix(pos.y,2.*foot-pos.y,mirrored);gl_Position=vec4(pos.x/half_.x,-y/half_.y,0,1);}`,f:w+`
in vec2 uv, at; uniform sampler2D map; uniform highp float foot; uniform float isHall, shade, fog, red, soft, beam; out vec4 o;
void main(){
  if(at.y>foot+1.4*sin(at.x*.09+time*1.7)) discard;
  vec4 t=texture(map,uv,soft); if(t.a<.004) discard; vec3 c=t.rgb;
  if(isHall>.5){
    // the shaft breathes as something passes over the hole far above, and the dark comes in from the sides
    vec2 q=(uv-vec2(.5,0.))*vec2(1.,.6); float cone=exp(-pow(q.x/(.075+.10*uv.y),2.));
    float sh=.55+.45*vn(vec2(uv.x*26.+time*.10,time*.16))+.35*vn(vec2(uv.x*61.-time*.13,4.));
    c*=mix(.62,1.12,exp(-pow((uv.x-.5)/.26,2.)))*(.86+.14*beam); c+=vec3(.30,.42,.44)*cone*sh*beam*smoothstep(.95,.05,uv.y)*.42;
    c+=vec3(.05,.075,.08)*smoothstep(.55,1.,uv.y)*fbm(uv*vec2(9.,5.)+vec2(time*.05,0.))*t.a;
    float rim=smoothstep(0.,.13,uv.x)*smoothstep(1.,.87,uv.x); o=vec4(c*shade*rim,t.a*rim); return;
  }
  vec2 px=1./vec2(textureSize(map,0)); 
  float ab=textureLod(map,uv-px*vec2(0.,9.),2.6).a, l=textureLod(map,uv-px*vec2(9.,0.),2.6).a, r=textureLod(map,uv+px*vec2(9.,0.),2.6).a;
  // the light is behind them: it comes round the edge that faces it, and what is left of it lies on the wet bone
  float inner=at.x<0.?1.-r:1.-l, edge=clamp((1.-ab)*.55+inner*.9,0.,1.);
  float g=dot(c,vec3(.3,.59,.11)); vec3 e=mix(c,vec3(g)*vec3(.86,1.02,1.08),.45); e=e*e*1.5+e*.25;
  e*=shade*(.72+.4*fbm(at*.006)); e+=vec3(.42,.56,.60)*edge*edge*(.30+.9*g)*shade*t.a*.85;
  // and red from the water, once it is lit
  e+=vec3(.42,.012,.010)*red*exp(-max(0.,foot-at.y)/95.)*(.25+1.5*g)*inner;
  e*=1.-.55*smoothstep(46.,0.,foot-at.y); e=mix(e,vec3(.030,.046,.052)*t.a,fog);
  o=vec4(e,t.a);
}`},water:w+`
uniform sampler2D mirror, title; uniform float hy, high, step_, shore, glow, lit, broke, beam, head, bodyAt; uniform vec4 word; uniform vec4 drops[6]; out vec4 o;`+T+`
const float DEEP=985.;
// what goes by underneath: x along it back from its head, y across it
vec2 along(vec2 w){ float s=head-w.x; float mid=bodyAt+60.*sin(w.x*.0031-time*1.05); return vec2(s,(w.y-mid)); }
float girth(float s){ return s<0.?0.:400.*pow(clamp(s/760.,0.,1.),.60)*(.95+.05*sin(s*.009)); }
float swell(vec2 w){ vec2 q=along(w); float g=girth(q.x+130.)+60.; return smoothstep(-190.,240.,q.x)*exp(-q.y*q.y/(g*g*1.1)); }
void main(){
  vec2 p=world(); float below=p.y-hy; if(p.y<shore-1.5+1.2*sin(p.x*.06+time)) discard;
  float D=high/max(below,.5); vec2 w=vec2(p.x*D,(D+step_)*DEEP);
  // the back of it lifts the water as it comes: look again from the lifted height
  float up=swell(w)*34.; D=(high-up)/max(below,.5); w=vec2(p.x*D,(D+step_)*DEEP);
  float e=3.+2.*D; vec2 n=vec2(0.);
  { // it is never quite still
    vec2 q=w*vec2(.010,.0052); float t=time*.55; float a=fbm(q+vec2(t*.5,t)), b=fbm(q+vec2(.05+t*.5,t)), c=fbm(q+vec2(t*.5,.05+t)); n+=vec2(b-a,c-a)*.34*(.6+1.1*smoothstep(0.,1.,up/34.));
  }
  float crest=0.;
  for(int i=0;i<6;i++){ vec4 d=drops[i]; if(d.z<0.||d.w<=0.) continue; vec2 q=w-d.xy; q.y*=.62; float r=length(q)+.001, front=d.z*(250.-22.*d.z), k=(r-front)/(26.+34.*d.z);
    float a=d.w*exp(-d.z*1.05)*exp(-k*k*.55)*smoothstep(0.,.10,d.z)/(1.+r*.0022); float s=sin(k*4.4)*a; n+=q/r*s*.30; crest+=max(0.,s)*a; 
    // the eye of it, still heaving
    float m=exp(-r*r/900.)*exp(-d.z*3.2)*d.w; n+=q/r*sin(d.z*24.)*m*.5; }
  { vec2 g=vec2(swell(w+vec2(14.,0.))-swell(w-vec2(14.,0.)),swell(w+vec2(0.,14.))-swell(w-vec2(0.,14.))); n+=g*1.9;
    // the ripples that run ahead of it and off its flanks
    vec2 q=along(w); float s=exp(-pow((q.x+60.)/210.,2.))*exp(-pow(q.y/520.,2.)); n.x+=s*.20*sin(q.x*.075+time*5.); float f=abs(q.y)-girth(q.x)*1.05; n.y+=.13*sin(f*.06-time*6.)*exp(-f*f/16000.)*smoothstep(0.,300.,q.x); }
  float far=clamp(1./(.35+D*.55),0.,1.4); vec2 thrown=vec2(n.x*120.,n.y*250.)*far;
  // what it mirrors
  vec2 m=(p+thrown)/half_; vec2 uv=vec2(m.x,-m.y)*.5+.5; vec3 seen=texture(mirror,uv).rgb*.55+texture(mirror,uv+vec2(0.,.004)).rgb*.25+texture(mirror,uv-vec2(0.,.006)).rgb*.20;
  float look=mix(.26,.84,smoothstep(.45,3.2,D)); vec3 c=seen*look*vec3(.80,.94,.98);
  // what is in it: a little of the shaft goes down
  float day=exp(-pow(w.x/(330.+60.*D),2.))*beam; vec3 murk=vec3(.0065,.0125,.0145)+vec3(.022,.052,.056)*day*(.7+.6*fbm(w*vec2(.006,.003)+time*.1))*smoothstep(.4,1.3,D);
  vec2 deep=along(w+n*150.); float g=girth(deep.x), v=deep.y/max(g,1.); float body=smoothstep(1.16,.70,abs(v)+.16*(fbm(w*.007+time*.2)-.5))*smoothstep(-10.,90.,deep.x);
  murk*=1.+2.2*smoothstep(-520.,-20.,deep.x)*(1.-body)*exp(-v*v*.12); // the water is pushed bright ahead of it
  if(body>0.){ vec4 b=bones(deep.x-40.,deep.y,max(g,1.)*.96,185.,1.5+D); float l=dot(b.rgb,vec3(.3,.59,.11)); l=l*l*1.5+l*.10;
    vec3 back=vec3(.0012,.0022,.0026)+vec3(.022,.040,.042)*smoothstep(.55,1.,abs(v))*(.3+.7*vn(deep*.02)); back+=vec3(.20,.29,.28)*l*(.30+.70*exp(-pow(w.x/560.,2.)))*(.55+.45*smoothstep(1.,.2,abs(v)))*(.6+.55*fbm(w*.006+time*.12))*smoothstep(20.,360.,deep.x);
    murk=mix(murk,back,body); }
  c=c*(1.-.88*body)+murk;
  // the title lies on it like a reflection of nothing, and is red
  if(glow>0.){
    vec2 q=p+vec2(n.x*95.,n.y*85.)*far; float row=floor(q.y*.42); q.x+=broke*(vn(vec2(row*.77,time*3.1))-.5)*150.+broke*sin(q.y*.35+time*7.)*10.;
    vec2 t=(q-word.xy)/word.zw+.5; if(t.x>-.1&&t.x<1.1&&t.y>-.4&&t.y<1.4){
      vec2 s=clamp(t,vec2(0.),vec2(1.)); float inside=step(abs(t.x-.5),.5)*step(abs(t.y-.5),.5); float k=texture(title,s).r*inside, halo=(textureLod(title,s,3.8).r*.6+textureLod(title,s,5.3).r*.7)*smoothstep(.75,.45,abs(t.y-.5))*smoothstep(.58,.5,abs(t.x-.5));
      float on=glow*smoothstep(lit,lit-.16,abs(t.x-.5)*2.), gone=1.-smoothstep(-160.,170.,along(w).x)*.98; on*=gone;
      float slit=.80+.20*sin(q.y*1.9+time*2.); slit*=1.-broke*.55*step(.5,vn(vec2(row*1.3,time*2.)));
      float coal=.72+.42*fbm(q*.03+vec2(time*.3,-time*.4));
      c=mix(c,c*.35,k*on); c+=on*(k*coal*slit*vec3(.50,.016,.014)+halo*(1.-k)*vec3(.105,.004,.004));
    }
  }
  // cold light on every slope that faces it
  float spark=max(0.,-n.y*1.4+abs(n.x)*.25); c+=vec3(.30,.42,.44)*pow(clamp(spark*2.6,0.,1.),2.2)*(.10+.5*day)*(1.-.4*body); c+=vec3(.20,.28,.30)*crest*.16;
  c*=smoothstep(.16,.55,D)*.5+.5; 
  float a=smoothstep(-1.5,5.,p.y-shore); o=vec4(c*a,a);
}`,thread:{v:_.thread.v,f:_.thread.f.replace(`o=vec4(c*a,a);`,`c=1.-exp(-c*1.35); c=mix(c,c*c*(3.-2.*c),.55); o=vec4(c*a,a);`)},mote:{v:`#version 300 es
in vec4 pos; uniform vec2 half_, res; out float k; void main(){k=pos.w;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);gl_PointSize=pos.z*res.y/360./2.;}`,f:w+`in float k; out vec4 o; void main(){vec2 d=(gl_PointCoord-.5)*2.; float a; if(k<0.){ d.x*=5.5; a=smoothstep(1.,.2,length(d))*-k; } else a=smoothstep(1.,0.,length(d))*k; o=vec4(vec3(.62,.76,.78)*a,a*.35);}`},under:w+`uniform float line, sunk, pass; out vec4 o;`+T+`
void main(){
  vec2 p=world(); float wave=line+sin(p.x*.0075+time*4.)*16.+sin(p.x*.021-time*6.3)*6.+(fbm(vec2(p.x*.012,time*1.6))-.5)*34.; float d=p.y-wave;
  if(d<-16.) discard;
  float lip=exp(-d*d/22.), film=smoothstep(-16.,0.,d); vec2 q=p+vec2(sin(p.y*.02+time*3.)*9.,cos(p.x*.017+time*2.3)*7.);
  // the light is a lid that goes away upwards
  float lid=exp(-pow((q.y+520.+sunk*330.)/430.,2.)*1.6)*exp(-pow(q.x/760.,2.)); float rays=.45+.75*fbm(vec2(q.x*.012+q.y*.0016,time*.35));
  vec3 c=vec3(.006,.014,.016)+vec3(.12,.27,.28)*lid*rays*(1.-sunk*.55);
  // it goes by so near that only its flank can be seen, rib after rib, and what lies between them is dark
  float back=-(q.x+760.-pass*2700.); float spine=-560.+70.*sin(back*.0021+1.)+22.*sin(time*1.4+back*.004); float y=q.y-spine; float hide=smoothstep(960.,760.,y)*smoothstep(0.,420.,back);
  vec4 b=back>0.?bones(back,y,960.,300.,1.6+sunk*1.4):vec4(0.); float l=dot(b.rgb,vec3(.3,.59,.11)); l=l*l*1.9+l*.4;
  float lie=exp(-pow(q.x/560.,2.))*(.34+.95*rays*exp(-max(q.y+360.,0.)/300.));
  c=mix(c,vec3(.0014,.0028,.0032),max(hide,b.a)*.94); c+=vec3(.40,.60,.58)*l*lie*(1.-.5*sunk)*smoothstep(0.,500.,back);
  c+=vec3(.20,.29,.30)*lip*(.35+.5*fbm(vec2(p.x*.02,time*2.))); float a=film; o=vec4(c*a,a);
}`,finish:w+`uniform float fade; out vec4 o;
void main(){ vec2 p=world(), d=p/vec2(640.,360.); float v=1.-.78*smoothstep(.36,1.6,dot(d*vec2(.90,.96),d*vec2(.90,.96)));
  float g=1.+(h21(gl_FragCoord.xy+fract(time)*61.)-.5)*.075; o=vec4(vec3(v*g*fade*.5),1.); }`},ue=360,E=1/120,de=1280/1400,D=33,O=270,k=[[0,0,1400,788],[120,-3,1277,738],[263,53,1138,674],[367,112,1039,464],[442,166,957,615],[501,216,898,583]],A=[.8,1.09,1.41,1.62,1.86,2.23],fe=10,pe=850/862,me=985,j={y:88,w:790,h:176},M=.93;function N(e){let n=S(.1,3.9,e)*.72+S(.6,4.4,e)*.28,l=y(e,r,i+.1),u=0;for(let[n,r]of[...c,...t].entries())e>r&&(u+=(n<4?2.4:3.6)*Math.exp(-(e-r)*9)*Math.sin((e-r)*58));let d=S(o,a+.6,e)*(1-y(e,s,i))*.9;u+=d*(Math.sin(e*41)*.6+Math.sin(e*67)*.4);let f=Math.sin(e*1.15)*2.2;return{t:e,hy:v(v(D,-112,S(.9,4.1,e)),-30,l*l)+f*.5+u*.6,high:v(v(O,200,S(.3,4,e))+f,5,l*l*(2-l)),gone:n*M+.05*y(e,3.9,r)+.03*l,x:Math.sin(e*.62+.4)*5*S(0,1.5,e),shake:u}}var P=(e,t,n,r)=>{let i=Math.max(.02,r-e.gone);return[(t*r-e.x)/i,e.hy+((n-D)*r-(O-e.high))/i]},F=(e,t)=>e.hy+e.high/Math.max(.02,t-e.gone),I=(e,t)=>[(e-700)*de,t/1400*1280-ue],he=[{rib:5,tie:[548,330],ax:[-.55,.83],far:2.1},{rib:4,tie:[512,308],ax:[-.72,.69],far:1.86},{rib:5,tie:[842,322],ax:[.62,.78],far:2.12},{rib:4,tie:[902,330],ax:[.62,.78],far:1.84}],ge=[1,0,2,3];async function L({canvas:_,art:x,title:oe,halfWidth:w=640}){let T=ie(_),D=w,O=le,L={plate:new C(T,O.plate.v,O.plate.f),water:new C(T,O.full,O.water),thread:new C(T,O.thread.v,O.thread.f),mote:new C(T,O.mote.v,O.mote.f),under:new C(T,O.full,O.under),finish:new C(T,O.full,O.finish)},[R,...z]=await Promise.all([x.hall,...x.ribs].map(se)),B=re(T),V={hall:B(R),ribs:z.map(B),title:B(ae(oe))},_e=T.createBuffer();T.bindBuffer(T.ARRAY_BUFFER,_e),T.bufferData(T.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),T.STATIC_DRAW);let ve=T.createBuffer(),H=T.createTexture(),ye=T.createFramebuffer(),U=[0,0],be=()=>{let e=[Math.max(2,_.width>>1),Math.max(2,_.height>>1)];if(e[0]!==U[0]||e[1]!==U[1]){U=e,T.bindTexture(T.TEXTURE_2D,H),T.texImage2D(T.TEXTURE_2D,0,T.RGBA8,U[0],U[1],0,T.RGBA,T.UNSIGNED_BYTE,null);for(let[e,t]of[[T.TEXTURE_MIN_FILTER,T.LINEAR],[T.TEXTURE_MAG_FILTER,T.LINEAR],[T.TEXTURE_WRAP_S,T.CLAMP_TO_EDGE],[T.TEXTURE_WRAP_T,T.CLAMP_TO_EDGE]])T.texParameteri(T.TEXTURE_2D,e,t);T.bindFramebuffer(T.FRAMEBUFFER,ye),T.framebufferTexture2D(T.FRAMEBUFFER,T.COLOR_ATTACHMENT0,T.TEXTURE_2D,H,0),T.bindFramebuffer(T.FRAMEBUFFER,null)}},xe=z.map(e=>ce(e,e.width)),W=he.map(e=>{let t=k[e.rib],n=xe[e.rib],r=n.w/(t[2]-t[0]),i=(e.tie[0]-t[0])*r,a=(e.tie[1]-t[1])*r,o=[-e.ax[1],e.ax[0]],s=e=>n.a[Math.round(a+o[1]*e)*n.w+Math.round(i+o[0]*e)]>127,c=0,l=0;for(let e=0;e<60*r;e++){let t=[e,-e].find(s);if(t!==void 0){for(c=l=t;s(c-1);)c--;for(;s(l+1);)l++;break}}let u=(c+l)/2,d=[(i+o[0]*u)/r+t[0],(a+o[1]*u)/r+t[1]],p=N(5).gone,ee=I(...d)[0]*A[e.rib]*(e.far-p)/(A[e.rib]-p);return{...e,tie:d,x:ee*.97,rope:f(15)}}),Se=(e,t)=>P(e,...I(...t.tie),A[t.rib]),G=e=>ge.indexOf(e),Ce=(e,t,n)=>{let r=c[G(n)]-.55,i=Math.max(0,e.t-r),a=420*i*i*.9+60*i,o=Math.max(.02,t.far-e.gone);return[(t.x+5*Math.sin(e.t*.7+n*2)+a-e.x)/o,e.hy+e.high/o]},K=0,we=e=>{let n=N(e);W.forEach((r,i)=>{let a=r.rope,o=Se(n,r),s=t[G(i)],l=c[G(i)],d=e<s?Ce(n,r,i):null;if(a.live||p(a,o,d??o),d){let t=Math.hypot(d[0]-o[0],d[1]-o[1]),n=S(l-.4,l,e);e-E<l&&e>=l&&(a.hit=8),n>=1&&(a.hit=Math.max(a.hit,1.6*y(e,l,s))),a.hit*=Math.exp(-.03333333333333333);let r=n>0?e=>{for(let t=1;t<a.n-1;t++){let r=t/(a.n-1);e[t*4]+=(v(o[0],d[0],r)-e[t*4])*.2*n,e[t*4+1]+=(v(o[1],d[1],r)-e[t*4+1])*.2*n}}:null;u(a,o,d,t*v(1.004+.006*b(i+3),1.0006,n),E,{hold:r,weight:v(.8,.2,n),drag:3.4}),a.b=d}else{let t=(a.n-1)*4;if(e-s<E){a.hit=0;for(let e=1;e<a.n;e++){let t=e/(a.n-1);a.p[e*4+2]=a.p[e*4]+(a.p[e*4]-o[0])*.03*t,a.p[e*4+3]=a.p[e*4+1]+(a.p[e*4+1]-o[1])*.034*t+(1.6+1.2*Math.sin(e*1.7+i))*t}a.b=[a.p[t],a.p[t+1]]}let n=a.b?Math.hypot(a.b[0]-o[0],a.b[1]-o[1]):200;u(a,o,null,n*v(.92,.62,b(i+8)),E,{weight:1,drag:1.3})}})},Te=e=>{if(e<K){K=0;for(let e of W)e.rope.live=!1,e.rope.hit=0}for(;K+E<=e;)K+=E,we(K)},Ee=0,q=[_.width,_.height],J=e=>(T.useProgram(e.p),e.set({res:q,half_:[D,ue],time:Ee}),e),Y=(e,t)=>Object.entries(t).forEach(([t,n],r)=>{T.activeTexture(T.TEXTURE0+r),T.bindTexture(T.TEXTURE_2D,n),T.uniform1i(e.at(t),r)}),X=()=>{T.bindBuffer(T.ARRAY_BUFFER,_e),T.enableVertexAttribArray(0),T.disableVertexAttribArray(1),T.vertexAttribPointer(0,2,T.FLOAT,!1,0,0),T.drawArrays(T.TRIANGLES,0,3)},Z=(e,t,n,r)=>{T.bindBuffer(T.ARRAY_BUFFER,ve),T.bufferData(T.ARRAY_BUFFER,e,T.DYNAMIC_DRAW);let i=t+n;T.enableVertexAttribArray(0),T.vertexAttribPointer(0,t,T.FLOAT,!1,i*4,0),n?(T.enableVertexAttribArray(1),T.vertexAttribPointer(1,n,T.FLOAT,!1,i*4,t*4)):T.disableVertexAttribArray(1),T.drawArrays(r,0,e.length/i)},Q=e=>.92+.08*Math.sin(e*.9)-.55*S(o+.3,s,e),De=e=>S(l[0],l[1]+.3,e)*(1-S(a,s,e)),Oe=(e,t,n,r,i,a)=>{let[o,s]=P(e,...n[0],r),[c,l]=P(e,...n[1],r),u=F(e,r),d=J(L.plate);Y(d,{map:t}),d.set({isHall:0,foot:u,shade:1,fog:0,red:0,soft:-.5,beam:Q(e.t),mirrored:+!!a,...i}),Z(new Float32Array([[o,s,0,0],[c,s,1,0],[o,l,0,1],[c,l,1,1]].flat()),2,2,T.TRIANGLE_STRIP)},ke=(e,t)=>{let n=1305.6,r=n*R.height/R.width,i=60-r*pe;Oe(e,V.hall,[[-1305.6/2,i],[n/2,i+r]],fe,{isHall:1,shade:v(.75,1,S(0,3,e.t))},t)},Ae=(e,t,n)=>{let r=A[t]-e.gone;if(r<.09)return;let[i,a,o,s]=k[t],c=S(.95,.3,r);Oe(e,V.ribs[t],[I(i,a),I(o,s)],A[t],{shade:v(v(.92,.5,c),.05,S(.4,.12,r)),fog:.42*S(1.1,2.3,r),red:De(e.t)*(t>3?1:.4),soft:v(-.6,3.5,S(.5,.12,r))},n)},je=()=>{m.n&&(J(L.thread).set({gold:0}),Z(m.data.slice(0,m.n),2,4,T.TRIANGLES),m.n=0)},Me=(e,t,n)=>{let r=t=>2.3/Math.max(.3,A[t.rib]-e.gone)*.92;W.forEach((i,a)=>{if(i.rib!==t||!i.rope.live||A[t]-e.gone<.2)return;let o=r(i),s=ee(i.rope,e.t).map(e=>[e[0],e[1],.4+i.rope.hit*.03,1,1]);if(n){let t=F(e,i.far);h(s.map(e=>[e[0],2*t-e[1],.3,1,1]),o*1.2,.3);return}h(s,o*1.8,-9,.4,2,3),h(s,o,.4);let c=xe[t],l=k[t],u=c.w/(l[2]-l[0]),f=(n,r)=>P(e,...I(n/u+l[0],r/u+l[1]),A[t]),p=u/de*((A[t]-e.gone)/A[t]),m=[(i.tie[0]-l[0])*u,(i.tie[1]-l[1])*u];te({m:c,c:m,ax:i.ax,to:f,per:p,wd:o,turns:4,seed:a*3+1,lit:.36});let g=Se(e,i);d(g,o*.85,Math.atan2(i.ax[0],-i.ax[1])+Math.PI,1,e.t,a*1.7,2.5)}),je()},$=t=>{let n=[],r=t.t;for(let e=0;e<70;e++){let i=(b(e+7)+r*(.018+.03*b(e+40)))%1,a=v(1.5,7,b(e+90)),[o,s]=P(t,(b(e+20)-.5)*270+14*Math.sin(r*.6+e),v(-330,30,i),a+1);s<F(t,a+1)-4&&n.push(o,s,2.2+3.5*b(e+3),.34*Math.sin(i*Math.PI)*Q(r))}for(let[i,a]of e.entries()){let e=a.far+M,o=Math.max(.05,e-t.gone),s=(a.x-t.x)/o,c=t.hy+t.high/o,l=a.at-r;if(l>0&&l<.62){let e=c-(.3844-(.62-l)*(.62-l))*1450/o;n.push(s,e,(13+12*(.62-l))*a.size/o+5,-.75)}let u=r-a.at;if(u>0&&u<.5)for(let e=0;e<9;e++){let t=b(i*9+e),r=(150+210*b(e+i*5+2))*a.size*u-760*u*u;r>0&&n.push(s+(t-.5)*190*a.size*u/o,c-r/o,(2+2.4*b(e+60))*a.size/Math.sqrt(o),.7)}}if(r>9.45)for(let e=0;e<60;e++){let t=r-(i-.05+.7*b(e+300)*b(e+301));if(t<0)continue;let a=(b(e+310)-.5)*900+16*Math.sin(t*9+e),o=380-b(e+320)*260-t*(300+420*b(e+330))+180*t*t;n.push(a,o,3+9*b(e+340)*b(e+341),.42*Math.exp(-t*1.7))}n.length&&(J(L.mote),Z(new Float32Array(n),4,0,T.POINTS))},Ne=t=>{let n=t.t,c=J(L.water);Y(c,{mirror:H,title:V.title,bone:V.ribs[1]});let u=new Float32Array(24);e.forEach((e,t)=>u.set([e.x,(e.far+M)*me,n-e.at,e.size],t*4)),T.uniform4fv(c.at(`drops`),u);let d=1-S(l[0]+.1,l[1]+.05,n);for(let t of e.slice(3))n>t.at&&(d+=.34*t.size*Math.exp(-(n-t.at)*3.4)*S(0,.12,n-t.at));d+=.22*S(o+.3,a,n)**2+.5*y(n,a,s),c.set({hy:t.hy,high:t.high,step_:t.gone,shore:F(t,fe),glow:n<l[0]?0:v(.98,.84+.05*Math.sin(n*2.9),y(n,l[1],l[1]+1)),lit:v(0,1.25,y(n,l[0],l[1])),broke:d,beam:Q(n),head:v(-1050,900,y(n,o,s))+700*Math.max(0,n-s),bodyAt:1.76*me,word:[-t.x*.8,j.y+(t.hy+112)*.6+Math.sin(n*1.3)*1.5+130*S(r,i,n),j.w,j.h]}),X()},Pe=e=>{Ee=e+3;let t=N(e);if(be(),T.enable(T.BLEND),T.blendFunc(T.ONE,T.ONE_MINUS_SRC_ALPHA),T.clearColor(0,0,0,1),e<9.85){T.bindFramebuffer(T.FRAMEBUFFER,ye),q=U,T.viewport(0,0,U[0],U[1]),T.clear(T.COLOR_BUFFER_BIT),ke(t,!0);for(let e=5;e>=0;e--)Ae(t,e,!0),Me(t,e,!0);T.bindFramebuffer(T.FRAMEBUFFER,null),q=[_.width,_.height],T.viewport(0,0,_.width,_.height),T.clear(T.COLOR_BUFFER_BIT),ke(t,!1),Ne(t);for(let e=5;e>=0;e--)Ae(t,e,!1),Me(t,e,!1),e===5&&$(t)}else T.viewport(0,0,_.width,_.height),T.clear(T.COLOR_BUFFER_BIT);if(e>9.2){let n=J(L.under);Y(n,{bone:V.ribs[1]}),n.set({line:v(430,-460,S(i-.22,i+.16,e)),sunk:y(e,i,g),pass:y(e,i-.1,g+.1)}),X(),$(t)}T.blendFunc(T.DST_COLOR,T.SRC_COLOR),J(L.finish).set({fade:S(0,1.1,e)*(1-S(g-.55,g,e))}),X()};return{show(e){let t=ne(e,0,n);Te(t),Pe(t)},setHalfWidth(e){D=e},destroy(){T.getExtension(`WEBGL_lose_context`)?.loseContext()}}}export{L as createActTwo};