/** What the End of the World is painted with. Fire is laid in few, hard tones, like the ink it stands beside. */
import { TITLE_SHADERS } from '../title/titleShaders';
import { SHADER_FULL, SHADER_HEAD } from './sceneKit';

const HEAD = SHADER_HEAD + `float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
const vec3 FIRE=vec3(1.,.34,.08), COAL=vec3(.78,.085,.02);
`;
const QUAD = `#version 300 es
in vec2 pos; in vec2 inf; uniform vec2 half_; out vec2 uv, at; void main(){uv=inf;at=pos;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`;
const FLAME = `
// one tongue of fire: q.x across, q.y from its foot (0) to its tip (1)
vec4 tongue(vec2 q,float seed,float wide){
  float n=fbm(vec2(q.x*wide+seed,q.y*1.5-time*1.7)); q.x+=(n-.47)*1.15*q.y;
  float lick=fbm(vec2(q.x*wide*2.6+seed*3.1,q.y*2.1-time*2.7)), b=1.-abs(q.x)*(1.25+.9*q.y)-q.y*.92+(lick-.48)*(1.2+1.5*q.y); b-=max(0.,.16+.14*lick-q.y)*(4.5+7.*abs(q.x))+smoothstep(.72,1.,q.y)*1.6;
  float a=smoothstep(.05,.09,b), m=smoothstep(.30,.35,b), k=smoothstep(.66,.72,b);
  return vec4(mix(mix(vec3(.40,.035,.012),vec3(.86,.21,.035),m),vec3(1.,.60,.20),k)*a,a);
}`;

export const ACT_FOUR_SHADERS = {
  full: SHADER_FULL,
  quad: QUAD,

  // The whirlpool: the painting wound round the hole, forever running into it. Two turns of it take over from each other.
  sky: HEAD + `
uniform sampler2D map; uniform vec2 eye; uniform float hole, pw, turn, heat, gain; out vec4 o; const float RH=.0685;
void main(){
  vec2 d=world()-eye; float r=max(length(d),.01), a=atan(d.y,d.x), q=RH*pow(r/hole,pw), out_=max(q-RH,0.); vec3 c[2]; float l[2];
  for(int i=0;i<2;i++){ float ph=fract(time*.115+float(i)*.5), w=ph-.5; float Q=RH+(q-RH)*exp(w*.62), A=a+turn+w*1.5*exp(-out_*7.); Q=Q>.494?.988-Q:Q;
    c[i]=textureLod(map,.5+Q*vec2(cos(A),sin(A)),.35).rgb; l[i]=lum(c[i]); }
  float ph=fract(time*.115), w0=1.-abs(2.*ph-1.); vec3 s=mix(c[1],c[0],smoothstep(.36,.64,w0+(l[0]-l[1])*.35));
  float near=exp(-(r/hole-1.)*.30), red=clamp((s.r-s.b*1.25)*2.6,0.,1.), flick=.55+.9*fbm(vec2(a*2.+turn*2.+out_*9.,out_*14.+time*.8));
  s=mix(s,s*s*1.9,.62); vec3 e=s*vec3(1.,.90,.86)*(.30+1.10*near)*gain; e+=FIRE*red*red*near*flick*heat*.75; e+=COAL*pow(near,3.)*.16*heat*flick;
  o=vec4(e*smoothstep(hole*.90,hole*1.05,r),1.);
}`,

  // A burning horizon: a wall of it, far off, and the glow it throws on the smoke
  blaze: HEAD + FLAME + `
uniform float base, high, gain, glow; out vec4 o;
void main(){ vec2 p=world(); float y=(base-p.y)/high; if(y<-.4) discard; vec4 c=vec4(0.);
  for(int i=0;i<2;i++){ float f=float(i), w=high*(.80-.26*f), x=p.x/w+f*.37, id=floor(x), h=.55+.75*h21(vec2(id,3.+f)); vec4 t=tongue(vec2((fract(x)-.5)*2.1,(y+.10*f)/(h*(1.-.28*f))),id*7.3+f*31.,1.7); t*=(i==0?.62:1.); c=t+c*(1.-t.a); }
  float s=exp(-max(y,0.)*1.05)*glow*(.62+.6*fbm(vec2(p.x*.004,p.y*.006+time*.35))); o=vec4(c.rgb*gain+vec3(.50,.085,.022)*s*(1.-c.a),c.a*gain); }`,

  flame: HEAD + FLAME + `
in vec2 uv, at; uniform float seed, gain; out vec4 o; void main(){ vec2 q=vec2(uv.x*2.-1.,1.-uv.y); vec4 c=vec4(0.);
  for(int i=0;i<3;i++){ float f=float(i), x=(f-1.)*.36, h=i==1?.98:.50+.22*h21(vec2(seed,f)); vec4 t=tongue(vec2((q.x-x)*1.75,q.y/h),seed+f*17.3,1.5); c=i==1?c+t*(1.-c.a):t+c*(1.-t.a); }
  o=c*gain; }`,

  // What burns down there, and the light it throws up between the halves
  rift: HEAD + `
uniform float top, wide, heat, beam, hole; uniform vec2 eye; out vec4 o;
void main(){ vec2 p=world(); float y=p.y-top; vec3 c=vec3(0.); float x=p.x-10.;
  float under=smoothstep(-26.,24.,y)*exp(-abs(x)/(wide*2.+46.)); float n=fbm(vec2(x*.018,y*.012+time*.7)); 
  c+=mix(COAL,vec3(1.,.52,.14),clamp(n*1.3-.1+under*.25,0.,1.))*under*heat*(.5+1.1*n);
  float w=wide*1.1+18.+max(-y,0.)*.17, up=exp(-(x*x)/(w*w))*exp(-max(-y,0.)/330.)*smoothstep(46.,-10.,y); float ray=.35+1.0*fbm(vec2(x/w*3.2+3.,-time*.5));
  c+=vec3(1.,.30,.07)*up*ray*beam*smoothstep(hole*.95,hole*1.6,length(p-eye)); o=vec4(c,under*min(heat,1.)); }`,

  // Everything painted: soot by itself, fire on whatever faces the fire, and embers that still eat at it
  plate: HEAD + `
in vec2 uv, at; uniform sampler2D map; uniform float soft, amb, fire, range, haze, dim, coals, seed, bare, sharp; uniform vec2 light, dir; out vec4 o;
void main(){
  vec4 t=texture(map,uv,soft); if(t.a<.004) discard; vec3 m=t.rgb/max(t.a,.01); float s=lum(m); vec2 size=vec2(textureSize(map,0)), px=1./size;
  vec2 L=light-at; float far=length(L); L/=max(far,1.); L=vec2(L.x*dir.x+L.y*dir.y,L.y*dir.x-L.x*dir.y);
  float open=1.-textureLod(map,uv+L*px*sharp,2.2).a, wide=1.-textureLod(map,uv+L*px*sharp*3.,4.).a, fall=exp(-far/range);
  vec3 c=m*mix(vec3(.92,.70,.64),vec3(1.),bare)*amb*(.55+.85*s);
  c+=FIRE*fire*(fall*(pow(s,1.4)*1.05+open*(.18+1.35*s))+(open*.42+wide*.26)*s*(.35+fall));
  if(coals>0.){ vec2 g=uv*size; float where=smoothstep(.47,.70,fbm(g*.0065+seed+time*.06)), beat=.45+.75*vn(g*.045+time*1.5);
    // they sit in the painting's own cracks, and glow on what is beside them
    float round_=lum(textureLod(map,uv,3.2).rgb), ink=smoothstep(.13,.02,s)*smoothstep(.045,.13,round_), beside=smoothstep(.30,.05,round_); float n=fbm(g*.05+seed), v=smoothstep(.10,.0,abs(n-.5));
    c+=(FIRE*ink*v*1.25+COAL*(ink*.45+(1.-ink)*s*beside*1.1))*where*beat*coals; }
  c=mix(c,vec3(.20,.040,.022),haze); o=vec4(c*dim*t.a,t.a);
}`,

  /** The menu's own thread, redder: everything behind it is red already */
  thread: TITLE_SHADERS.thread.f.replace('o=vec4(c*a,a);', 'c=(1.-exp(-c*2.4))*vec3(1.12,.72,.78); o=vec4(c*a,a);'),

  // Embers, sparks, blows. k.x: across it, k.y: how bright
  streak: {
    v: `#version 300 es
in vec4 pos; uniform vec2 half_; out vec2 k; void main(){k=pos.zw;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 k; uniform vec4 tint; out vec4 o; void main(){ float e=1.-k.x*k.x; float a=e*k.y; vec3 c=mix(tint.rgb,vec3(1.,.80,.48),clamp(a*a*.55,0.,1.)); o=vec4(c*a,a*tint.w); }`,
  },
  // Small broken stone
  chip: {
    v: `#version 300 es
in vec4 pos; uniform vec2 half_; out vec2 k; void main(){k=pos.zw;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 k; out vec4 o; void main(){ o=vec4(vec3(.30,.27,.26)*k.x+FIRE*k.y,1.); }`,
  },

  // The ring. `how`: how far its letter burns, how dark it is, whether this is only its thickness
  stone: {
    v: `#version 300 es
in vec4 pos; in vec4 inf; uniform vec2 half_; out vec2 uv; out vec4 how; void main(){uv=pos.zw;how=inf;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    f: HEAD + `
in vec2 uv; in vec4 how; uniform sampler2D map, title; uniform float flash; out vec4 o;
void main(){ vec4 t=texture(map,uv); if(t.a<.01) discard; vec3 m=t.rgb/max(t.a,.01); float s=lum(m), burn=how.x, dim=how.y;
  if(how.z>.5){ o=vec4(vec3(.052,.040,.038)*(.5+s)*dim*t.a,t.a); return; }
  float word=texture(title,uv).r, soft=textureLod(title,uv,2.6).r, halo=textureLod(title,uv,4.4).r*.8+textureLod(title,uv,5.4).r*.7; float g=fbm(uv*46.+how.w);
  vec3 c=m*vec3(.84,.68,.62)*(.34+1.05*s)*.86; c*=.72+.5*g; c*=1.-.5*smoothstep(.0,.6,soft)*(1.-word);
  float coal=.62+.62*fbm(uv*58.+vec2(time*.22,-time*.6)), on=clamp(burn*1.6-g*.6,0.,1.);
  vec3 hot=vec3(.50,.015,.011)*coal*(.92+.3*flash)*(.62+.38*smoothstep(1.,.45,soft))+vec3(.72,.15,.045)*pow(max(coal-.84,0.)*3.2,2.)*.6+vec3(.7,.22,.07)*max(0.,burn-1.);
  c=mix(c,mix(vec3(.018,.012,.012),hot,on),word); c+=halo*(1.-word)*vec3(.27,.014,.010)*min(burn,1.3)*(.6+s)*1.15;
  c+=FIRE*flash*s*.16; o=vec4(c*dim*t.a,t.a); }`,
  },

  // Him. The painting is lit, never changed; what the light does not reach is not there.
  face: HEAD + `
in vec2 uv, at; uniform sampler2D map; uniform vec2 eye; uniform float hole, lit, eyes, far; out vec4 o;
void main(){ vec4 t=texture(map,uv); float s=lum(t.rgb), flick=.80+.42*fbm(vec2(time*2.1,uv.y*1.5));
  vec2 q=(uv-vec2(.5,.55))/vec2(.47,.56); float edge=1.-smoothstep(.45,1.,length(q)), low=smoothstep(.0,1.,uv.y);
  // the light comes up out of the fire under him, middle first
  float come=smoothstep(0.,.35,lit*1.45-length((uv-vec2(.5,.62))*vec2(1.5,1.))*.95-.16*fbm(uv*7.)); 
  vec3 c=t.rgb*(vec3(1.,.50,.33)*(.34+.62*low)*flick+vec3(.10,.10,.13)*(1.-low))*(.45+.8*s)*come*edge*far;
  float e=0.; for(int i=0;i<2;i++){ vec2 a=i==0?vec2(.436,.524):vec2(.576,.524); vec2 w=(uv-a)*vec2(.75,1.); w+=(vec2(fbm(uv*90.+time*.7),fbm(uv*90.+9.-time*.7))-.47)*.011; float d=length(w); e+=smoothstep(.0105,.0045,d)*(.55+.9*fbm(uv*150.+time*1.3))+exp(-d*46.)*.26; }
  c+=vec3(.95,.11,.030)*e*eyes*flick; float in_=1.-smoothstep(hole*.88,hole*1.0,length(at-eye)); o=vec4(c*in_,0.); }`,

  // Soot in the air
  smoke: HEAD + `
uniform vec2 eye; uniform float thick, pull; out vec4 o;
void main(){ vec2 p=world(), d=p-eye; float r=length(d), a=atan(d.y,d.x); vec2 up=vec2(p.x*.0030+time*.03,p.y*.0042+time*.22), in_=vec2(a*.95+log(r+40.)*1.4+time*.16,log(r+40.)*1.7+time*.42);
  float n=mix(fbm(up+fbm(up*2.1)*.7),fbm(vec2(cos(a+log(r+40.)*1.3+time*.35),sin(a+log(r+40.)*1.3+time*.35))*1.7+log(r+40.)*.9+time*.42),pull); float k=smoothstep(.46,.86,n)*thick; o=vec4(vec3(.050,.022,.016)*k,k); }`,

  finish: HEAD + `uniform float fade, warm; out vec4 o;
void main(){ vec2 p=world(), d=p/half_; float v=1.-.58*smoothstep(.45,1.8,dot(d,d));
  float g=1.+(h21(gl_FragCoord.xy+fract(time)*61.)-.5)*.075; o=vec4(vec3(1.+warm*.55,1.+warm*.20,1.)*v*g*fade*.5,1.); }`,
};
