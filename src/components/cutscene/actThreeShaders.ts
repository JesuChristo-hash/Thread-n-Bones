/** What the Storm-Wracked Chapel is painted with. `flash` is how bright the lightning is just now, `amb` what is left without it. */
import { SHADER_FULL, SHADER_HEAD, SHADER_POCKS } from './sceneKit';

const HEAD = SHADER_HEAD + `const vec3 COLD=vec3(.80,.87,1.); float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
`;
const QUAD = `#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; out vec2 uv, at; void main(){uv=inf;at=pos;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`;

export const ACT_THREE_SHADERS = {
  full: SHADER_FULL,
  quad: QUAD,

  // The painted clouds, black until something lights them from inside
  sky: HEAD + `
in vec2 uv, at; uniform sampler2D map; uniform float flash, amb, turn; uniform vec2 bolt; out vec4 o;
void main(){
  vec2 q=uv+(vec2(fbm(uv*vec2(5.,3.)+time*.16),fbm(uv*vec2(5.,3.)+9.-time*.13))-.47)*vec2(.030,.022); q.x+=turn;
  float l=lum(texture(map,q).rgb); vec2 d=(at-bolt)/vec2(430.,300.); float near=exp(-dot(d,d));
  float inside=fbm(at*vec2(.0052,.0085)+vec2(time*.22,3.)); 
  float lit=pow(l,1.5)*(amb*1.3+flash*(.42+1.25*near))+flash*near*inside*inside*.42+l*l*amb*.6;
  vec3 c=mix(vec3(.62,.70,1.),vec3(.93,.96,1.),clamp(lit*1.1,0.,1.))*lit; o=vec4(c,1.);
}`,

  // Everything painted that stands before the sky
  plate: HEAD + `
in vec2 uv, at; uniform sampler2D map; uniform highp float foot; uniform float flash, amb, fog, soft, front, red, sharp; uniform vec2 light; out vec4 o;
void main(){
  if(at.y>foot) discard;
  vec4 t=texture(map,uv,soft); if(t.a<.004) discard; float s=lum(t.rgb/max(t.a,.01)); vec2 px=1./vec2(textureSize(map,0));
  vec2 L=light-at; float far=length(L); L/=max(far,1.);
  // the light is behind: it comes round the edges that face it, and what gets past them lies on wet stone
  float open=1.-textureLod(map,uv+L*px*sharp,2.4).a, wide=1.-textureLod(map,uv+L*px*sharp*3.,4.2).a;
  float body=pow(s,1.75)*front, rim=1.-textureLod(map,uv,3.2).a, edge=open*(.30+1.1*s)+wide*.30*s+rim*rim*(.55+.9*s);
  float e=body*(flash*.80+amb*.42)+edge*(flash*1.05+amb*.62);
  vec3 c=COLD*e; c+=vec3(.36,.012,.010)*red*(pow(s,1.5)*.55+wide*(.15+s))*exp(-far*far/80000.);
  c=mix(c,vec3(.44,.52,.68)*(amb*.40+flash*.34),fog); o=vec4(c*t.a,t.a);
}`,

  // Black flood under heavy rain
  water: HEAD + `
uniform sampler2D mirror; uniform float hy, high, step_, flash, amb; out vec4 o;` + SHADER_POCKS + `
void main(){
  vec2 p=world(); float below=p.y-hy; if(below<0.) discard; float D=high/max(below,.4); vec2 w=vec2(p.x*D,(D+step_)*330.);
  float near=smoothstep(5.,.6,D); vec2 n=vec2(0.);
  { vec2 q=w*vec2(.013,.030); float t=time*1.5; float a=fbm(q+vec2(t,t*.4)), b=fbm(q+vec2(.06+t,t*.4)), c=fbm(q+vec2(t,.06+t*.4)); n+=vec2(b-a,c-a)*1.05; }
  // the wind drives it to the left in ranks
  n.y+=.13*sin(w.y*.16+w.x*.045+time*7.+4.*vn(w*.014))*near; n.x+=.07*sin(w.x*.05+time*6.+5.*vn(w*.011));
  n+=pocks(w,17.,2.3)*near*.62;
  float far=clamp(1./(.30+D*.40),0.,1.6); vec2 m=(p+vec2(n.x*105.,n.y*150.)*far)/half_; vec2 uv=vec2(m.x,-m.y)*.5+.5;
  vec3 seen=texture(mirror,uv).rgb*.6+texture(mirror,uv+vec2(0.,.007)).rgb*.2+texture(mirror,uv-vec2(0.,.007)).rgb*.2;
  vec3 c=seen*mix(.40,.92,smoothstep(.5,4.,D)); float spark=clamp(-n.y*1.5+abs(n.x)*.4,0.,1.);
  c+=COLD*pow(spark*1.9,2.)*(flash*.34+amb*.10)*near; c*=smoothstep(.36,.75,D)*.6+.4;
  // spray where the rain comes down hardest
  c+=COLD*(flash*.10+amb*.05)*fbm(vec2(w.x*.004+time*1.2,w.y*.02))*smoothstep(1.2,9.,D);
  o=vec4(c,1.);
}`,

  // Sheets of rain that the wind drags across
  veil: HEAD + `
uniform float flash, amb, thick, slant; out vec4 o;
void main(){ vec2 p=world(); p.x+=slant*p.y; float a=0.; for(int i=0;i<2;i++){ float k=1.+float(i)*.8; float s=fbm(vec2(p.x*.0042*k+time*(1.15+.5*float(i))+float(i)*7.,p.y*.0010-time*.7)); float g=fbm(vec2(p.x*.085*k+time*9.,p.y*.0065-time*7.)); a+=smoothstep(.42,.85,s)*(.45+.85*g)/k; }
  a*=thick; vec3 c=COLD*a*(flash*.50+amb*.62); o=vec4(c,a*.16); }`,

  // Light that falls through the holes of a wall into wet air
  rays: HEAD + `
uniform sampler2D map; uniform vec4 box; uniform vec2 light; uniform float flash; out vec4 o;
void main(){ vec2 p=world(), d=(light-p)/26.; float s=0., w=1., all=0.; vec2 q=p+d*h21(gl_FragCoord.xy+fract(time)*37.);
  for(int i=0;i<26;i++){ vec2 uv=(q-box.xy)/box.zw; vec2 r=(q-light)/vec2(120.,170.); s+=(1.-textureLod(map,uv,2.).a)*exp(-dot(r,r)*1.2)*w; all+=w; w*=.985; q+=d; }
  s=s/all; o=vec4(COLD*s*s*flash*1.15*exp(-length(p-light)/480.),0.); }`,

  // Rain, lightning, sparks. k.x: across it, k.y: how bright
  streak: {
    v: `#version 300 es
in vec4 pos; uniform vec2 half_; out vec2 k; void main(){k=pos.zw;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 k; uniform vec4 tint; out vec4 o; void main(){ float a=exp(-k.x*k.x*tint.w)*(1.-k.x*k.x)*k.y; o=vec4(tint.rgb*a,0.); }`,
  },

  // What the lightning leaves in the window. `g` is in the painting's own measure (1500 wide).
  glass: `
uniform sampler2D title; uniform float made, glow, flash, amb; 
vec2 cell(vec2 i){ return vec2(h21(i*1.7+3.1),h21(i.yx*2.3+8.7)); }
// distance to the nearest lead, and which pane this is
vec3 panes(vec2 g){ vec2 p=mat2(.88,.47,-.47,.88)*g/29.; vec2 b=floor(p), f=p-b; float d1=9.; vec2 r1=vec2(0.), id=b; 
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 n=vec2(i,j), r=n+.5+(cell(b+n)-.5)*.94-f; float d=dot(r,r); if(d<d1){d1=d;r1=r;id=b+n;} }
  float e=9.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 n=vec2(i,j), r=n+.5+(cell(b+n)-.5)*.94-f; if(dot(r-r1,r-r1)>.001) e=min(e,dot(.5*(r1+r),normalize(r-r1))); }
  return vec3(e*29.,id); }
vec4 glassAt(vec2 g){
  float from=length((g-vec2(750.,232.))*vec2(1.,.92)), jag=52.*(fbm(g*.030)-.5), front=made*470., behind=front-from-jag;
  if(behind<0.) return vec4(0.);
  vec3 v=panes(g+vec2(fbm(g*.05)-.5,fbm(g*.05+7.)-.5)*7.); float h=h21(v.yz+4.4), lead=smoothstep(1.9,.9,v.x), hot=exp(-behind/46.)*(1.-smoothstep(.96,1.,made)*.0);
  float half_w=mix(104.,133.,clamp((g.y-330.)/270.,-.3,1.)); vec2 q=vec2(.5+(g.x-750.)/(2.*half_w),(g.y-262.)/290.);
  float in_=step(abs(q.x-.5),.5)*step(abs(q.y-.5),.5); vec2 c2=clamp(q,vec2(0.),vec2(1.)); float word=texture(title,c2).r*in_;
  float halo=(textureLod(title,c2,3.6).r*.6+textureLod(title,c2,5.).r*.8)*in_*smoothstep(.5,.42,abs(q.x-.5))*smoothstep(.5,.44,abs(q.y-.5)); float rim=smoothstep(.02,.35,textureLod(title,c2,2.3).r*in_)*(1.-word);
  // old, uneven glass with the rain running down it
  float run=fbm(vec2(g.x*.16+2.*fbm(g*.03),g.y*.022-time*1.5)); float old=.55+.7*fbm(g*.07+h*20.);
  vec3 stain=mix(mix(vec3(.30,.33,.42),vec3(.42,.46,.53),step(.45,h)),vec3(.33,.29,.39),step(.80,h));
  vec3 c=stain*(flash*.62*(.35+h)+amb*.55*(.3+h))*old*(.72+.6*run); 
  c*=1.-.55*rim; c=mix(c,vec3(.004,.004,.006),max(lead*(1.-word),0.)*.94);
  float on=glow*smoothstep(0.,60.,behind-130.); float coal=.66+.55*fbm(g*.055+vec2(time*.3,-time*.7));
  vec3 fire=vec3(.52,.016,.012)*coal*(.88+.25*run)*(1.-lead*.38)+vec3(.55,.10,.04)*max(0.,glow-1.)*1.2;
  c=mix(c,fire*min(on,1.),word*clamp(on*1.5,0.,1.)); c+=word*on*flash*vec3(.16,.008,.006);
  c+=halo*(1.-word)*(1.-lead*.6)*vec3(.17,.006,.005)*min(on,1.4);
  c+=mix(vec3(.55,.62,1.),vec3(1.),hot)*(lead*2.2+.35)*hot*(made<1.?1.:exp(-(behind)/30.));
  return vec4(c,mix(.93,1.,lead));
}`,

  finish: HEAD + `uniform float fade; out vec4 o;
void main(){ vec2 p=world(), d=p/half_; float v=1.-.62*smoothstep(.42,1.75,dot(d,d));
  float g=1.+(h21(gl_FragCoord.xy+fract(time)*61.)-.5)*.075; o=vec4(vec3(v*g*fade*.5),1.); }`,
};
const { glass } = ACT_THREE_SHADERS;
export const GLASS_SHADER = HEAD + glass + `
in vec2 uv, at; out vec4 o; void main(){ vec4 c=glassAt(uv); o=vec4(c.rgb*c.a,c.a); }`;
/** A piece of it in the air: where it was in the window, which way it is turned, how near it is */
export const SHARD_SHADER = {
  v: `#version 300 es
in vec4 pos; in vec4 inf; uniform vec2 half_; out vec2 uv; out vec2 how; void main(){uv=pos.zw;how=inf.xy;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
  f: HEAD + glass + `
in vec2 uv, how; out vec4 o; void main(){ vec4 c=glassAt(uv); float glint=pow(max(0.,how.x),9.); c.rgb=c.rgb*(.30+.60*abs(how.x))+COLD*glint*(flash*.75+amb*.5); float a=how.y; o=vec4(c.rgb*a,a*.96); }`,
};
