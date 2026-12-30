/**
 * What the Weeping Ossuary is painted with. `D` is distance: 1 is where a thing is drawn at the size it has in the
 * water's own measure. The water is flat, `high` below the eye, and meets the picture's horizon at `hy`.
 */
import { TITLE_SHADERS } from '../title/titleShaders';
import { SHADER_FULL, SHADER_HEAD, SHADER_POCKS } from './sceneKit';

const HEAD = SHADER_HEAD;

/**
 * The bones of what goes by: the painted pair of ribs over and over, one behind the other, swept back as it swims.
 * `s` runs back along it, `y` across it from the spine, `g` is how wide it is there, `soft` how blurred by water.
 */
const BONES = `
uniform sampler2D bone;
vec4 bones(float s, float y, float g, float apart, float soft){
  vec4 c=vec4(0.); float k0=floor(s/apart); if(abs(y)>g*1.04) return c;
  for(int j=0;j<5;j++){ float k=k0-float(j); if(k<1.) break; float lean=.5*sin(k*2.3)*.10, b=s-k*apart+abs(y)*lean; 
    vec2 uv=vec2(.501+.49*y/g,.035+b/(1.25*g)); if(uv.y>1.) continue; vec4 t=textureLod(bone,uv,soft); t*=smoothstep(1.,.80,uv.y)*(.75+.5*fract(k*.37)); c+=t*(1.-c.a); }
  return c;
}`;

export const ACT_TWO_SHADERS = {
  full: SHADER_FULL,

  // The hall and the ribs: flat pictures standing in the water, or upside down in it
  plate: {
    v: `#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; uniform float mirrored, foot; out vec2 uv, at; void main(){uv=inf;at=pos;float y=mix(pos.y,2.*foot-pos.y,mirrored);gl_Position=vec4(pos.x/half_.x,-y/half_.y,0,1);}`,
    f: HEAD + `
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
}`,
  },

  // The water. Height is never drawn, only its slopes, by where they throw what the water shows.
  water: HEAD + `
uniform sampler2D mirror, title; uniform float hy, high, step_, shore, glow, lit, broke, beam, head, bodyAt; uniform vec4 word; uniform vec4 drops[6]; uniform float gust; out vec4 o;` + BONES + SHADER_POCKS + `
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
  // light rain comes in through the hole, and the wind with it combs the water
  { float dim=smoothstep(4.2,1.2,D); vec2 r=pocks(w,74.,1.05)*dim; n+=r*.30; n.x+=gust*.10*sin(w.x*.031+w.y*.017-time*5.2+3.*vn(w*.006))*dim; }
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
}`,

  thread: {
    v: TITLE_SHADERS.thread.v,
    f: TITLE_SHADERS.thread.f.replace('o=vec4(c*a,a);', 'c=1.-exp(-c*1.35); c=mix(c,c*c*(3.-2.*c),.55); o=vec4(c*a,a);'),
  },

  // Dust in the shaft, falling water, bubbles. k: how bright; below 0 it is a streak
  mote: {
    v: `#version 300 es
in vec4 pos; uniform vec2 half_, res; out float k; void main(){k=pos.w;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);gl_PointSize=pos.z*res.y/360./2.;}`,
    f: HEAD + `in float k; out vec4 o; void main(){vec2 d=(gl_PointCoord-.5)*2.; float a; if(k<0.){ d.x*=5.5; a=smoothstep(1.,.2,length(d))*-k; } else a=smoothstep(1.,0.,length(d))*k; o=vec4(vec3(.62,.76,.78)*a,a*.35);}`,
  },

  // The water comes up over the eye, and what is under it
  under: HEAD + `uniform float line, sunk, pass; out vec4 o;` + BONES + `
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
}`,

  finish: HEAD + `uniform float fade; out vec4 o;
void main(){ vec2 p=world(), d=p/vec2(640.,360.); float v=1.-.78*smoothstep(.36,1.6,dot(d*vec2(.90,.96),d*vec2(.90,.96)));
  float g=1.+(h21(gl_FragCoord.xy+fract(time)*61.)-.5)*.075; o=vec4(vec3(v*g*fade*.5),1.); }`,
};
