/** The shaders of the road (the map screen). World: x right, y up, z down the road. Stage: as in the cutscenes. */
import { TITLE_SHADERS } from '../title/titleShaders';
import { SHADER_FULL, SHADER_HEAD, SHADER_POCKS } from '../cutscene/sceneKit';

const HEAD = SHADER_HEAD + `
uniform vec4 cam; uniform vec2 tilt; uniform float foc;            // cam: x, height, z, how far apart the rows are drawn
uniform vec4 turn; uniform vec4 fogc, moonc, lamp; uniform vec2 thick; uniform float flash, lampOn;  // thick: how far one sees, and how strongly the horizon shines
float hor(){ return -foc*tilt.x/tilt.y; }
`;
const L = 'vec3(.3,.59,.11)';

export const ROAD_SHADERS = {
  land: {
    v: SHADER_FULL,
    f: HEAD + SHADER_POCKS + `
uniform sampler2D slab, sky, far; uniform vec4 skyAt, farAt; uniform float wet, burn, spin, hasFar, shown; out vec4 o;
vec3 ground(vec2 w){ vec2 u=w*.082; vec3 a=texture(slab,u).rgb, b=texture(slab,vec2(-u.y,u.x)*.37+.31).rgb; return a*(.45+2.1*dot(b,${L}))*1.25; }
vec3 heaven(vec2 q){ // q: from the horizon, up is negative
  vec2 uv=vec2(q.x/skyAt.z+.5+skyAt.x,q.y/skyAt.w+skyAt.y);
  if(spin!=0.){ vec2 e=vec2(.5,.5), d=uv-e; float r=length(d), a=spin*(.35+.65/(1.+r*5.)); uv=e+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a)); }
  uv=1.-abs(mod(uv,2.)-1.); vec3 c=texture(sky,uv).rgb; if(spin!=0.) c=mix(c,c*c*1.9,.6);
  return c; }
void main(){
  vec2 p=world(); float h=hor();
  vec3 d=vec3(p.x/foc,-p.y/foc*tilt.y-tilt.x,-p.y/foc*tilt.x+tilt.y); vec3 c;
  float haze=exp(-max(0.,h-p.y)/50.);
  if(d.y>-.0012){
    vec2 q=vec2(p.x+cam.x*5.,p.y-h); c=heaven(q)*moonc.a*(1.+2.6*flash);
    if(hasFar>.5){ vec2 uv=vec2((p.x+cam.x*9.)/farAt.z+.5,q.y/farAt.w+farAt.y); vec4 f=texture(far,uv); f*=step(abs(uv.x-.5),.5)*step(abs(uv.y-.5),.5); float edge=smoothstep(.5,.40,abs(uv.x-.5)); c=mix(c,f.rgb/max(f.a,.01)*farAt.x*(1.+2.*flash)+fogc.rgb*.10,f.a*edge); }
    float drift=fbm(vec2(p.x*.0042+time*.03,q.y*.012+time*.01));
    c=mix(c,fogc.rgb*(.55+.75*drift)*(1.+1.4*flash),haze*haze*.92);
  } else {
    float t=cam.y/-d.y; vec2 w=vec2(cam.x+d.x*t,(cam.z+d.z*t)); float dist=t*length(d); vec2 b=vec2(turn.x*w.x-turn.y*(w.y-turn.z),turn.y*w.x+turn.x*(w.y-turn.z)+turn.z), g=vec2(b.x/lamp.w,b.y/cam.w);
    float e=.05+dist*.004; vec3 a=ground(g); float s=dot(a,${L}), sx=dot(ground(g+vec2(e,0.)),${L}), sz=dot(ground(g+vec2(0.,e)),${L});
    vec3 n=normalize(vec3((s-sx)*5.5,1.,(s-sz)*5.5)); vec3 at=vec3(w.x,0.,w.y), eye=normalize(vec3(cam.x,cam.y,cam.z)-at);
    float road=exp(-g.x*g.x*.012);
    // the sky's light comes over the horizon, towards us
    vec3 ml=normalize(vec3(.12,.42,1.)); float md=max(0.,dot(n,ml)); c=a*moonc.rgb*(.20+.88*md)*(1.+3.*flash)*(.35+.65*road);
    vec3 mh=normalize(ml+eye); c+=moonc.rgb*pow(max(0.,dot(n,mh)),38.)*(.10+.30*s)*thick.y*(1.+2.*flash);
    if(wet>0.){ // standing water, with the sky in it
      float hollow=fbm(w*vec2(.23,.30)+3.7), pool=smoothstep(.53,.60,hollow+(.33-s)*.22)*wet; vec2 r=pocks(w*46.,38.,1.6)*.05*wet; vec3 wn=normalize(vec3(r.x,1.,r.y)); 
      vec2 up=vec2(p.x+cam.x*5.+r.x*170.,-(p.y-h)*1.15-14.+r.y*120.); vec3 m=mix(heaven(up)*moonc.a,fogc.rgb*.9,exp(-(p.y-h)/110.)*.8); float fr=.22+.78*pow(1.-max(0.,eye.y),3.);
      c=mix(c,c*.25+m*fr*1.5*(1.+2.6*flash)+moonc.rgb*pow(max(0.,dot(wn,mh)),90.)*.8,pool); c*=1.-.45*wet*(1.-pool)*.5; c+=moonc.rgb*abs(r.x+r.y)*pool*.35;
      vec3 ll=vec3(lamp.x,1.3,lamp.z)-at; vec3 lh=normalize(normalize(ll)+eye); c+=vec3(1.,.55,.24)*pow(max(0.,dot(wn,lh)),60.)*pool*lampOn*1.2; }
    // the pawn's own light
    vec3 l=vec3(lamp.x,lamp.y+1.5,lamp.z)-at; float ld=length(l); l/=ld; float la=lampOn/(1.+ld*ld*.115); c+=a*vec3(1.75,.98,.50)*max(0.,dot(n,l))*la*2.5;
    if(burn>0.){ float v=smoothstep(.10,.32,a.r-a.b*1.05), beat=.55+.75*vn(g*.8+vec2(0.,time*.45)); c+=vec3(1.,.20,.035)*v*beat*(.30+.7*vn(g*.22+time*.09))*burn; }
    float far_=1.-exp(-pow(dist/thick.x/1.2,1.7)); float drift=fbm(w*.12+vec2(time*.05,0.)); c=mix(c,fogc.rgb*(.55+.75*drift)*(1.+1.4*flash),far_*.96);
  }
  o=vec4(c*shown,1.);
}`,
  },

  /** Anything that stands: a painted picture, lit by the pawn from its side, edged by the sky behind it */
  stand: {
    v: `#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; out vec2 uv; void main(){uv=inf;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 uv; uniform sampler2D map; uniform vec4 glow, base; uniform vec2 from, fade; uniform float lit, amb, rim, mist, alpha; out vec4 o;
void main(){ vec4 t=texture(map,uv,-.5); if(t.a<.004) discard; vec2 px=5./vec2(textureSize(map,0)); vec3 c=t.rgb/t.a; float s=dot(c,${L});
  float al=textureLod(map,uv-vec2(px.x,0.)*1.5,2.).a, ar=textureLod(map,uv+vec2(px.x,0.)*1.5,2.).a, au=textureLod(map,uv-vec2(0.,px.y)*1.5,2.).a, ad=textureLod(map,uv+vec2(0.,px.y)*1.5,2.).a;
  vec2 n=vec2(al-ar,au-ad); float side=clamp(.62+.75*dot(n,vec2(-from.x,-from.y)),0.,1.5);
  vec3 k=c*moonc.rgb*amb*(1.+2.6*flash)+c*vec3(1.55,1.02,.62)*lit*side; k+=moonc.rgb*clamp(1.-au,0.,1.)*rim*(.35+s*1.4)*(1.+4.*flash);
  k+=c*glow.rgb*glow.a+glow.rgb*glow.a*.30*(clamp(1.-min(au,min(al,ar)),0.,1.)); k=mix(k,base.rgb*s,base.a);
  k=mix(k,fogc.rgb*(1.+1.4*flash),mist); float a=t.a*alpha*(1.-fade.x*smoothstep(1.-fade.y,1.,uv.y)); o=vec4(k*a,a); }`,
  },
  shade: {
    v: `#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; out vec2 uv; void main(){uv=inf;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 uv; uniform sampler2D map; uniform float alpha; out vec4 o; void main(){ float a=textureLod(map,uv,3.2).a*alpha*(.35+.65*uv.y); o=vec4(0.,0.,0.,a); }`,
  },
  /** A soft pool: the dark where something stands (x<0) or the light under a place that is open */
  pool: {
    v: `#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; out vec2 uv; void main(){uv=inf*2.-1.;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 uv; uniform vec4 glow; uniform float ring; out vec4 o; void main(){ float r=length(uv), a=pow(max(0.,1.-r),1.6); if(ring>0.) a=a*.55+exp(-pow((r-.62)/.10,2.))*.55*(.7+.5*vn(uv*7.+time*.8)); a*=glow.a; o=ring>0.?vec4(glow.rgb*a,0.):vec4(0.,0.,0.,a); }`,
  },
  /** A bank of mist lying across the road */
  bank: {
    v: `#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; out vec2 uv; void main(){uv=inf;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 uv; uniform float seed, alpha; uniform vec2 wide; out vec4 o; void main(){ float x=uv.x*wide.x+seed*13.; float n=fbm(vec2(x*.34+time*.11*(.6+fract(seed*.37)),uv.y*1.7-time*.05+seed)); float a=smoothstep(.34,.86,n+(1.-abs(uv.y*2.-1.25))*.20)*smoothstep(0.,.30,uv.y)*smoothstep(1.,.62,uv.y); a*=alpha; o=vec4(fogc.rgb*(1.1+.5*n)*(1.+1.4*flash)*a,a); }`,
  },

  /** The menu's own thread, with its dye let in from outside: red where one may go, bare hemp where not yet */
  thread: {
    v: TITLE_SHADERS.thread.v,
    f: TITLE_SHADERS.thread.f
      .replace('in vec4 v;', 'in vec4 v; uniform vec4 dye, shine;')
      .replace(/vec3 dye=mix\([^;]*;/, '')
      .replace(/dye\*\(/, 'dye.rgb*(')
      .replace(/c\+=mix\(vec3\(\.42,\.085,\.075\),vec3\(\.8,\.62,\.3\),gold\)/, 'c+=shine.rgb'),
  },
  fall: {
    v: `#version 300 es
in vec4 pos; uniform vec2 half_; out vec2 k; void main(){k=pos.zw;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 k; uniform vec4 glow; out vec4 o; void main(){float a=(1.-k.x*k.x)*k.y;o=vec4(glow.rgb*a,a*glow.a);}`,
  },
  last: {
    v: SHADER_FULL,
    f: HEAD + `uniform float shut; out vec4 o; void main(){ vec2 p=world()/half_; float v=smoothstep(.55,1.45,length(p*vec2(.92,1.)))*.72+smoothstep(.55,1.,p.y)*.20; float a=1.-(1.-v)*(1.-shut); o=vec4(vec3((h21(gl_FragCoord.xy+fract(time)*91.)-.5)*.022*(1.-shut)),a); }`,
  },
};
