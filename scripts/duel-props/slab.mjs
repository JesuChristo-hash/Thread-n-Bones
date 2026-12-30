/**
 * The slab itself, as a height field on the stage: whatever lies on the table has its own bed cut into it, under the same
 * light as the solid pieces. The stone is the act's picture; everything carved is a shape here.
 */
export const slab = ({ down, far, top, plinth, runnel, jar, commit, title, button, bones, deck, piles, coffin }) => {
  const v = (a) => `vec2(${a.map((n) => n.toFixed(2)).join(',')})`;
  return `#version 300 es
precision highp float;out vec4 o;
const float FAR=${far.toFixed(1)},DOWN=${down.toFixed(5)},FLAT=${Math.sqrt(1 - down * down).toFixed(5)};
const vec2 PILE0=${v([piles[0], deck.at[1]])},PILE1=${v([piles[1], deck.at[1]])},HALF=${v([deck.size[0] / 2 + 10, deck.size[1] / 2 + 11])};
uniform vec2 uOrigin;uniform float uScale,uH,uAct;uniform sampler2D uStone;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.2)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.15+ns(p*9.+1.)*.07;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float k(float y){return 1.-(516.-y)*.00031;}
float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// cracks: the borders between large, uneven cells, kept only here and there
float cracks(vec2 p,float size){p+=22.*(vec2(fbm(p*.028),fbm(p*.028+9.))-.5)*2.;p/=size;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 c=g+vec2(hash(i+g+uAct*7.),hash(i+g+31.+uAct*7.))-f;float d=length(c);if(d<a){b=a;a=d;}else b=min(b,d);}return (b-a)*size;}
float edge(vec2 s){float e=476.*k(s.y)+44.;float d=min(min(s.x-640.+e,640.+e-s.x),s.y-${top.toFixed(1)});float chip=uAct<1.5?3.4:uAct<2.5?5.5:uAct<3.5?2.8:6.;float l=s.x+s.y;return d-chip*(ns(vec2(l*.09,uAct*9.))*1.1+ns(vec2(l*.31,uAct*5.))*.6)-chip*2.6*ss(.80,.92,ns(vec2(l*.045+9.,uAct*3.)));}
float lanes(vec2 s,out float mid){float u=(s.x-640.)/k(s.y);float i=clamp(floor(u/126.),-2.,1.);float x=(u-(i+.5)*126.)*k(s.y);float w=58.*k(s.y);float a=rb(vec2(x,s.y-279.),vec2(w,72.5),5.),b=rb(vec2(x,s.y-440.),vec2(w,79.5),5.);mid=min(a,b);return mid;}
// the piles' wells are cut in the solid world, so they lean and narrow exactly as the piles in them do
vec2 onTable(vec2 s){float u=516.-s.y;float y=u*FAR/(DOWN*FAR-u*FLAT);return vec2((s.x-640.)*(FAR+FLAT*y)/FAR,y);}
float well(vec2 s,vec2 at){return rb(onTable(s)-onTable(at),HALF,5.);}
float wells(vec2 s){return min(well(s,PILE0),well(s,PILE1));}
const vec4 BED=vec4(${[...coffin.half, coffin.shoulder].map((n) => n.toFixed(1)).join(',')});
float coffin(vec2 p){p.x=abs(p.x);float w=p.y>BED.w?mix(BED.x,BED.y,(p.y-BED.w)/(BED.z-BED.w)):mix(BED.y,BED.x,(p.y+BED.z)/(BED.w+BED.z));return max((p.x-w)*.93,abs(p.y)-BED.z);}
float graves(vec2 s){vec2 p=onTable(s);return min(coffin(p-onTable(${v(coffin.at[0])})),coffin(p-onTable(${v(coffin.at[1])})));}
float beds(vec2 s){float m;float d=lanes(s,m);
 return min(d,wells(s));}
float height(vec2 s){float e=edge(s);float h=11.*(1.-pow(1.-clamp(e/9.,0.,1.),2.));
 float g=abs(e-15.);h-=3.*ss(2.2,.6,g);h-=1.4*ss(1.2,.3,abs(e-20.));
 float d=beds(s);h+=1.3*ss(4.5,2.,abs(d-4.));h-=6.*ss(1.6,-1.8,d);
 float w0=wells(s);h-=7.*ss(1.,-4.,w0);h-=1.5*ss(1.4,.4,abs(w0-8.));
 float c=graves(s);h+=1.*ss(3.6,1.6,abs(c-3.2));h-=9.*ss(1.4,-3.4,c);
 float pr=length((s-${v(plinth.at)})*vec2(1.,${(1 / down).toFixed(4)}));h-=2.*ss(1.8,.5,abs(pr-98.));h-=5.*ss(1.5,-1.5,pr-94.);
 float a=atan(s.y-${plinth.at[1].toFixed(1)},s.x-${plinth.at[0].toFixed(1)});
 float jr=length((s-${v(jar.at)})*vec2(1.,${(1 / down).toFixed(4)}));h-=1.8*ss(1.6,.5,abs(jr-66.));
 float cr=cracks(s,uAct>1.5&&uAct<2.5?150.:210.)+2.*(ns(s*.12)-.5);float keep=ss(.50,.62,ns(s*.007+uAct*11.));h-=3.2*keep*ss(2.,.3,cr)*(1.-.7*ss(2.,-2.,d));
 vec3 t=texture(uStone,(s-vec2(30.,60.))/vec2(1240.,1066.)).rgb;h+=dot(t,vec3(.333))*3.4+(fbm(s*.16)-.5)*1.5+(ns(s*1.3)-.5)*.25;
 return h;}
void main(){vec2 s=uOrigin+vec2(gl_FragCoord.x,uH-gl_FragCoord.y)/uScale;float e=edge(s);float in0=ss(-.6,.6,e);if(in0<=0.){o=vec4(0);return;}
 float h=height(s);float r=.75;vec2 g=vec2(height(s+vec2(r,0))-height(s-vec2(r,0)),height(s+vec2(0,r))-height(s-vec2(0,r)))/(2.*r);
 vec3 n=normalize(vec3(-g.x,g.y,1.35));vec3 L=normalize(vec3(-.62,.42,.74));
 float sh=1.;for(int i=1;i<16;i++){float t=float(i)*1.5;float d=height(s+vec2(-.62,-.42)/.75*t)-h-t*.95;sh=min(sh,1.-clamp(d*.55,0.,1.));}
 float av=0.;for(int i=0;i<10;i++){float a=float(i)*2.4,q=2.+float(i)*.85;av+=height(s+q*vec2(cos(a),sin(a)));}av=av/10.-h;
 float dim=max(ss(1.,-2.,beds(s)),1.15*ss(1.,-3.,graves(s)));vec3 t=texture(uStone,(s-vec2(30.,60.))/vec2(1240.,1066.)).rgb;
 vec3 al=pow(t,vec3(2.05));float lum=dot(al,vec3(.333));
 if(uAct<1.5)al=al*vec3(1.05,1.18,1.2);else if(uAct<2.5)al=mix(vec3(lum),al,.75)*vec3(.115,.098,.074);else if(uAct<3.5)al=al/(1.+al*7.)*vec3(.95,1.,1.22);else al=mix(vec3(lum),al,.8)*vec3(.62,.55,.52);
 al=max(al,vec3(.006));al*=.75+.5*fbm(s*.013+uAct);al*=mix(1.,.40,dim);
 float ao=clamp(1.-max(av,0.)*.20,.25,1.);float k0=max(dot(n,L),0.)*sh;k0=mix(k0,floor(k0*6.+.5)/6.,.3);
 vec3 lamp=uAct<3.5?vec3(1.,.80,.56):vec3(1.,.62,.38);float near=exp(-dot((s-vec2(610.,470.))/vec2(560.,330.),(s-vec2(610.,470.))/vec2(560.,330.)));
 vec3 cold=uAct<1.5?vec3(.40,.60,.62):uAct<2.5?vec3(.50,.58,.66):uAct<3.5?vec3(.46,.50,.86):vec3(.80,.32,.16);
 vec3 c=al*(lamp*(.9+1.7*near)*k0*1.5+cold*(.55+.45*n.y)*ao*.9);
 vec3 v=normalize(L+vec3(0,-.45,.89));c+=lamp*.05*pow(max(dot(n,v),0.),22.)*sh*(uAct>2.5&&uAct<3.5?1.7:1.)*(.4+near);
 float worn=clamp(-av*.55,0.,1.)*sh;c+=(uAct<3.5?vec3(.30,.29,.25):vec3(.42,.20,.09))*worn*.34;
 if(uAct>3.5){float cr=cracks(s,210.)+2.*(ns(s*.12)-.5);float keep=ss(.50,.62,ns(s*.007+uAct*11.));c+=vec3(1.1,.20,.03)*keep*ss(2.4,.2,cr)*(.25+.75*ns(s*.03))*.42;}
 c=pow(max(c,0.),vec3(1./2.05));c=mix(c,c*c*(3.-2.*c),.25);
 float shade=1.-clamp(k0*1.3,0.,1.);float ht=sin((s.x*.72+s.y*.72+ns(s*.08)*5.)*2.2)*.5+.5;c*=1.-.28*ss(.55,1.,shade)*ss(.5,.8,ht);
 float slope=length(g);c=mix(c,vec3(.018,.013,.011),ss(1.3,3.,slope)*.62*(1.-.6*k0));c=mix(c,vec3(.018,.013,.011),ss(3.2,.8,e)*.85);
 o=vec4(c,in0);}`;
};
