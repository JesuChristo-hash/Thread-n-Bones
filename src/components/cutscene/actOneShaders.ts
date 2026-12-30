/**
 * What the walk to the Veiled Approach is painted with. Stage space: x to the right, y down, the middle at 0,0.
 * The pictures are measured in 1600x900 units. Everything is written straight in the picture's own colours.
 */
import { TITLE_SHADERS } from '../title/titleShaders';

const HEAD = `#version 300 es
precision highp float;
uniform vec2 res, half_; uniform float time;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec2 world(){return vec2(gl_FragCoord.x/res.x-.5,.5-gl_FragCoord.y/res.y)*2.*half_;}
const vec3 MIST=vec3(.60,.66,.72);
`;
const FULL = `#version 300 es
in vec2 a; void main(){gl_Position=vec4(a,0,1);}`;

export const ACT_ONE_SHADERS = {
  full: FULL,

  // Sky, then the hill with its tree. The ground comes on faster the nearer it lies, so the walk goes up it.
  hill: HEAD + `
uniform sampler2D sky, ground; uniform vec4 cam; uniform vec2 lampAt; uniform float lamp, smoke, gust, low; out vec4 o;
// cam: height of the tree's foot, scale there, how much nearer the bottom is, step
void main(){
  vec2 p=world(); float Y=(p.y-cam.x)/.8, v=250.+Y/cam.y, s=cam.y;
  for(int i=0;i<5;i++){ float g=smoothstep(230.,900.,v); s=cam.y*(1.+cam.z*g); v=250.+Y/s; }
  float u=803.+p.x/(.8*s);
  // the clouds pass, and their shadow passes over the hill
  float far=mix(1.,cam.y,.9); vec2 k=vec2(803.+p.x/(.8*far),250.+Y/far);
  vec2 drift=vec2(time*2.1-8.,0.)+(vec2(fbm(k*.006+time*.03),fbm(k*.006+9.-time*.025))-.47)*26.;
  vec3 c=texture(sky,(k+drift)/vec2(1600.,900.)).rgb;
  float cl=fbm(vec2(u*.0032-time*.10,v*.006+time*.012)); c*=.72+.62*cl;
  float br=exp(-dot((k-vec2(800.,150.))/vec2(230.,170.),(k-vec2(800.,150.))/vec2(230.,170.))); c+=MIST*br*(.05+.10*cl);
  // the tree leans on the wind: the trunk hardly, the twigs a little more
  float up=clamp((250.-v)/250.,0.,1.); float lean=up*up*(gust*3.4+sin(time*1.7+v*.02)*.9+sin(time*3.9+u*.05)*.55*up);
  vec4 g=texture(ground,vec2(u-lean,v)/vec2(1600.,900.)); float moon=.70+.62*fbm(vec2(u*.0028-time*.10,2.+v*.004));
  vec3 e=g.rgb*moon; float hot=0.;
  vec2 d=vec2(u,v)-lampAt; float r2=dot(d*vec2(1.,1.25),d*vec2(1.,1.25));
  e+=g.rgb*vec3(1.9,1.05,.42)*lamp*(1.7*exp(-r2/900.)+.55*exp(-r2/9000.));
  c=c*(1.-g.a)+e;
  // fog lies among the stones and thickens downhill
  float m=fbm(vec2(u*.0045+time*.035,v*.011-time*.01)), m2=fbm(vec2(u*.008-time*.05,v*.016+4.));
  float lie=smoothstep(330.,880.,v)*low; c=mix(c,MIST*(.20+.28*m2),clamp((m*1.6-.52)*lie+lie*.10,0.,.72));
  c=mix(c,MIST*.36,clamp((m2*1.5-.62),0.,1.)*.30*smoothstep(230.,330.,v)*smoothstep(560.,380.,v));
  // the lantern: iron, glass, flame
  vec2 q=vec2(u,v)-lampAt; float iron=max(step(abs(q.x),.9)*step(4.,q.y)*step(q.y,15.),step(abs(q.x),3.3-.6*step(q.y,-3.6))*step(-5.4,q.y)*step(q.y,4.2));
  float glass=step(abs(q.x),2.1)*step(-3.4,q.y)*step(q.y,3.2); c=mix(c,vec3(.02),iron); 
  c+=vec3(1.,.62,.24)*lamp*(glass*.75+.85*exp(-dot(q,q)/3.2)+.30*exp(-dot(q,q)/70.)+.10*exp(-dot(q,q)/900.));
  c+=vec3(1.,.9,.7)*lamp*exp(-dot(q*vec2(1.5,.8),q*vec2(1.5,.8))/1.6);
  if(smoke>0.&&smoke<1.){ float h=max(0.,-(q.y+5.)); float w=q.x-sin(h*.16-time*2.4)*h*.09-h*.12*gust; float body=exp(-w*w/(1.+h*.35))*step(.01,h)*smoothstep(60.*smoke+6.,20.*smoke,h); c+=vec3(.42,.45,.48)*body*.42*(1.-smoke); }
  o=vec4(c,1.);
}`,

  // Stone and iron: pictures cut out on nothing, laid in the room by their corners
  plate: {
    v: `#version 300 es
in vec3 pos; in vec2 inf; uniform vec2 half_; out vec2 uv; out vec2 at; void main(){uv=inf;at=pos.xy;gl_Position=vec4(pos.x/half_.x*pos.z,-pos.y/half_.y*pos.z,0.,pos.z);}`,
    f: HEAD + `
in vec2 uv, at; uniform sampler2D map, title; uniform float isGate, shade, sweep, warm, flat_, glow, lit_; out vec4 o;
void main(){
  vec4 t=texture(map,uv,-.5); if(t.a<.004) discard; vec3 c=t.rgb;
  if(flat_>0.){ o=vec4(vec3(.028,.026,.028)*t.a*flat_,t.a); return; }
  vec2 px=vec2(1./1600.,1./900.); float moon=.80+.38*fbm(at*.0035+vec2(time*.11,1.));
  if(isGate>.5){
    vec2 g=uv*vec2(1600.,900.);
    vec3 tone=mix(vec3(.80,.84,.92),vec3(.33,.37,.45),smoothstep(330.,520.,g.y)); tone*=mix(.55,1.,smoothstep(0.,330.,g.x)*smoothstep(1600.,1270.,g.x));
    vec3 e=c*tone*moon, fire=vec3(0.);
    // the title is cut into the beam: the upper lip throws its shadow in, the lower one takes the light
    vec2 q=(g-vec2(480.,236.))/vec2(664.,110.);
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
      vec2 s=vec2(1./1400.,1./232.); float m=texture(title,q).r, mu=textureLod(title,q-vec2(.4,3.4)*s,1.).r, md=textureLod(title,q+vec2(.4,3.0)*s,1.).r, deep=textureLod(title,q-vec2(1.,5.)*s,2.4).r;
      float lit=clamp(mu-md,-1.,1.); float grain=.75+.5*vn(g*.9);
      vec3 cutc=e*(.20*grain)*(1.-.62*deep*smoothstep(.2,-.6,lit))+e*vec3(.95,1.,1.08)*max(0.,lit)*1.05*m;
      e=mix(e,cutc,m); e*=1.-.30*(1.-m)*max(0.,-lit); e+=t.a*vec3(.34,.37,.40)*(1.-m)*max(0.,textureLod(title,q-vec2(0.,2.6)*s,.6).r-m)*.55;
      float sw=exp(-pow((g.x+g.y*.7-sweep)/64.,2.)); e+=t.rgb*vec3(.72,.80,.88)*sw*(.42*(1.-m)+1.5*max(0.,lit)*m)*t.a;
      // and it burns: red wakes in the cut, letter by letter as the fog leaves it, and lies on the stone round about
      float on=glow*smoothstep(lit_,lit_-.16,q.x), coal=.70+.45*fbm(g*.035+vec2(time*.35,-time*.5));
      float halo=textureLod(title,q,3.6).r*.55+textureLod(title,q,5.2).r*.75; halo*=smoothstep(0.,.12,q.y)*smoothstep(1.,.88,q.y);
      fire=on*(m*coal*vec3(.50,.016,.014)*(.62+.5*max(0.,lit)-.34*max(0.,-lit)+.45*on*on*smoothstep(.5,1.,deep)*grain)+halo*(1.-m)*vec3(.30,.010,.010)*(.30+2.2*t.rgb))*t.a;
    }
    // light comes round every edge that has sky behind it
    float ab=textureLod(map,uv-px*vec2(0.,7.),3.).a, l=textureLod(map,uv-px*vec2(7.,0.),3.).a, r=textureLod(map,uv+px*vec2(7.,0.),3.).a;
    float rim=clamp((1.-ab)*1.1+(1.-min(l,r))*.55,0.,1.); e+=MIST*t.a*rim*rim*mix(.44,.16,smoothstep(300.,640.,g.y))*moon;
    o=vec4(e*shade+fire,t.a); return;
  }
  vec3 e=c*vec3(.62,.66,.74)*moon*shade; float ab=textureLod(map,uv-vec2(0.,.012),2.5).a, l=textureLod(map,uv-vec2(.02,0.),2.5).a, r=textureLod(map,uv+vec2(.02,0.),2.5).a;
  e+=MIST*t.a*((1.-ab)*.30+(1.-min(l,r))*.20)*shade*smoothstep(1.1,.1,uv.y); e*=mix(1.,.55,smoothstep(.45,1.,uv.y));
  o=vec4(e,t.a);
}`,
  },

  // The menu's own thread, finished here the way the menu finishes its whole picture
  thread: {
    v: TITLE_SHADERS.thread.v,
    f: TITLE_SHADERS.thread.f.replace('o=vec4(c*a,a);', 'c=1.-exp(-c*1.42); c=mix(c,c*c*(3.-2.*c),.55); o=vec4(c*a,a);'),
  },

  // Fog under the lens: along the ground, over the beam until it slides off, and all round us in the gateway
  mist: HEAD + `
uniform vec4 beam; uniform float slide, round, near; out vec4 o;
void main(){
  vec2 p=world(); float n=fbm(p*.0042+vec2(time*.085,time*.012)), n2=fbm(p*.0085+vec2(-time*.10,3.+time*.02));
  float a=smoothstep(40.,380.,p.y+n2*150.-60.)*(n*1.25-.12)*near;
  if(slide<1.){ vec2 q=(p-beam.xy)/beam.zw; float off=slide*2.9-1.45, k=fbm(vec2(q.x*2.1-slide*3.6,q.y*1.3+time*.05)), f=smoothstep(off-.55,off+.35,q.x+k*.7-.35);
    float b=exp(-q.y*q.y*1.3)*f*smoothstep(1.75,1.05,abs(q.x))*(.72+.55*k); a=1.-(1.-clamp(a,0.,1.))*(1.-clamp(b,0.,1.)); }
  a=1.-(1.-clamp(a,0.,.9))*(1.-clamp(round*(.25+n*1.1),0.,1.));
  vec3 c=MIST*(.24+.34*n2); o=vec4(c*a,a);
}`,

  // Dust, rust and ash
  mote: {
    v: `#version 300 es
in vec4 pos; uniform vec2 half_, res; out float k; void main(){k=pos.w;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);gl_PointSize=abs(pos.z)*res.y/360./2.;}`,
    f: HEAD + `in float k; uniform float hard; out vec4 o; void main(){vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float a=mix(smoothstep(1.,0.,r)*.8,smoothstep(1.,.7,r+.35*vn(gl_PointCoord*4.+k*31.)),hard)*abs(k); vec3 c=mix(vec3(.46,.48,.50),k<0.?vec3(.20,.10,.075):vec3(.05,.05,.055),hard); o=vec4(c*a,a);}`,
  },

  ink: {
    v: `#version 300 es
in vec3 pos; uniform vec2 half_; out float k; void main(){k=pos.z;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in float k; out vec4 o; void main(){o=vec4(vec3(.012,.013,.016)*k,k);}`,
  },

  // What it is all seen through: dark at the edges, grain, the light being shut out behind us. Multiplied on.
  finish: HEAD + `uniform float fade, shut; out vec4 o;
void main(){ vec2 p=world(), d=p/vec2(640.,360.); float v=1.-.80*smoothstep(.32,1.55,dot(d*vec2(.92,1.),d*vec2(.92,1.)));
  float g=1.+(h21(gl_FragCoord.xy+fract(time)*61.)-.5)*.075; float s=1.-smoothstep(1.25-shut*1.35-.30,1.25-shut*1.35+.02,abs(d.x)+.02*sin(d.y*3.))*step(.001,shut);
  o=vec4(vec3(v*g*fade*s*.5),1.); }`,
};
