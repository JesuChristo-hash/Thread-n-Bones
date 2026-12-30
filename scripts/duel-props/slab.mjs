/**
 * The slab itself, as a height field on the stage: whatever lies on the table has its own bed cut into it, under the same
 * light as the solid pieces. The stone is the act's picture; everything carved is a shape here.
 */
export const slab = ({ down, far, top, plinth, runnel, jar, commit, title, button, bones, deck, piles, coffin, lanes, well }) => {
  const v = (a) => `vec2(${a.map((n) => n.toFixed(2)).join(',')})`;
  return `#version 300 es
precision highp float;out vec4 o;
const float FAR=${far.toFixed(1)},DOWN=${down.toFixed(5)},FLAT=${Math.sqrt(1 - down * down).toFixed(5)};
const vec2 PILE0=${v([piles[0], deck.at[1]])},PILE1=${v([piles[1], deck.at[1]])},HALF=${v([deck.size[0] / 2 + well, deck.size[1] / 2 + well])},SLOT=${v([lanes.card[0] / 2 + 2.5, lanes.card[1] / 2 + 2.5])};
uniform vec2 uOrigin;uniform float uScale,uH,uAct;uniform sampler2D uStone;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.2)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.15+ns(p*9.+1.)*.07;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float k(float y){return 1.-(516.-y)*.00031;}
float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// cracks: the borders between large, uneven cells, kept only here and there
float cracks(vec2 p,float size){p+=22.*(vec2(fbm(p*.028),fbm(p*.028+9.))-.5)*2.;p/=size;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 c=g+vec2(hash(i+g+uAct*7.),hash(i+g+31.+uAct*7.))-f;float d=length(c);if(d<a){b=a;a=d;}else b=min(b,d);}return (b-a)*size;}
// Broken stone: here and there a wedge is knocked out of the rim, straight sided. Never a frayed line: that reads as cloth
float chips(float l){float size=54.,m=0.;float i0=floor(l/size);for(float i=-1.;i<2.;i++){float c=i0+i;vec2 q=vec2(c,uAct*13.);float at=(c+.2+.6*hash(q))*size,w=9.+24.*hash(q+3.),a=(l-at)/w;a=a<0.?-a*(1.+hash(q+7.)):a*(.8+hash(q+9.)*.6);float deep=(uAct>3.5?17.:uAct>1.5&&uAct<2.5?14.:11.)*pow(hash(q+5.),2.2);m=max(m,deep*min(1.25*(1.-a),1.));}return max(m,0.);}
// x: to the broken rim, y: to the line it was hewn to
vec2 edge(vec2 s){float x=476.*k(s.y)+44.-abs(s.x-640.),y=s.y-${top.toFixed(1)};float whole=min(min(x,y),(x+y)*.7071-7.);float a=x-chips(s.y+(s.x<640.?900.:0.))-.7*ns(vec2(s.y*.4,s.x<640.?2.:5.)),b=y-chips(s.x+2300.)-.7*ns(vec2(s.x*.4,9.));return vec2(min(min(a,b),(a+b)*.7071-7.-3.*hash(vec2(uAct,s.x<640.?1.:2.))),whole);}
// the piles' wells are cut in the solid world, so they lean and narrow exactly as the piles in them do
vec2 onTable(vec2 s){float u=516.-s.y;float y=u*FAR/(DOWN*FAR-u*FLAT);return vec2((s.x-640.)*(FAR+FLAT*y)/FAR,y);}
float well(vec2 s,vec2 at){return rb(onTable(s)-onTable(at),HALF,5.);}
float wells(vec2 s){return min(well(s,PILE0),well(s,PILE1));}
const vec4 BED=vec4(${[...coffin.half, coffin.shoulder].map((n) => n.toFixed(1)).join(',')});
float coffin(vec2 p){p.x=abs(p.x);float w=p.y>BED.w?mix(BED.x,BED.y,(p.y-BED.w)/(BED.z-BED.w)):mix(BED.y,BED.x,(p.y+BED.z)/(BED.w+BED.z));return max((p.x-w)*.93,abs(p.y)-BED.z);}
float graves(vec2 s){vec2 p=onTable(s);return min(coffin(p-onTable(${v(coffin.at[0])})),coffin(p-onTable(${v(coffin.at[1])})));}
// a card's slot, in the solid world too, so a card that lies on the table fits it. q: from the slot's middle; w: whose row
float slot(vec2 s,out vec2 q,out float w){vec2 p=onTable(s);float u=clamp(floor(p.x/${lanes.pitch.toFixed(1)}),-2.,1.)+.5;float A=onTable(vec2(640.,${lanes.foe.toFixed(1)})).y,B=onTable(vec2(640.,${lanes.own.toFixed(1)})).y;w=p.y>(A+B)*.5?1.:0.;q=vec2(p.x-u*${lanes.pitch.toFixed(1)},p.y-(w>.5?A:B));return rb(q,SLOT,3.);}
// the brass let into the stone round each slot, with a cap over every corner
float brass(vec2 q,float d){float strip=abs(d-2.3)-.75;vec2 a=abs(q)-SLOT;float c=max(max(-a.x-13.,-a.y-13.),max(d-4.1,-d+.5));c=max(c,-(a.x+a.y+15.));return min(strip,c);}
// what is cut into the bottom: a fine border, a ring, and a point toward whom the row strikes
float carving(vec2 q,float d,float w){float l=abs(d+8.)-.55;float r=length(q);l=min(l,abs(r-31.)-.7);l=min(l,abs(r-35.)-.35);vec2 v=vec2(abs(q.x),w>.5?-q.y:q.y);l=min(l,max(abs(v.x*.866+v.y*.5-13.)-.6,max(-v.y-13.6,v.x-23.)));l=min(l,max(abs(v.y+13.)-.6,v.x-22.6));l=min(l,max(v.x-.6,max(v.y-62.,35.-v.y)));l=min(l,max(v.x-.6,max(-v.y-62.,35.+v.y)));l=min(l,abs(length(v-vec2(0,-1.))-5.)-.6);l=min(l,length(vec2(v.x-44.,abs(v.y)-68.))-1.5);return l;}
float beds(vec2 s){vec2 q;float w;return min(slot(s,q,w),wells(s));}
float height(vec2 s){vec2 e2=edge(s);float e=e2.x;float h=13.*clamp(e/13.,0.,1.)+1.6*ss(12.,15.,e);h+=(ns(s*.11)-.5)*3.4*ss(15.,9.,e);
 h-=2.6*ss(2.,.5,abs(e2.y-19.));h-=1.2*ss(1.2,.3,abs(e2.y-24.));
 vec2 q;float w;float d=slot(s,q,w);h+=1.8*ss(6.4,4.2,d);h-=8.5*ss(1.,-3.2,d);h+=1.5*ss(.35,-.35,brass(q,d));h-=1.7*ss(.5,-.5,carving(q,d,w))*step(d,-4.);
 float w0=wells(s);h+=1.8*ss(6.4,4.2,w0);h-=13.*ss(1.,-3.4,w0);h+=1.5*ss(.35,-.35,abs(w0-2.3)-.75);d=min(d,w0);
 float c=graves(s);h+=1.*ss(3.6,1.6,abs(c-3.2));h-=9.*ss(1.4,-3.4,c);
 float pr=length((s-${v(plinth.at)})*vec2(1.,${(1 / down).toFixed(4)}));h-=2.*ss(1.8,.5,abs(pr-98.));h-=5.*ss(1.5,-1.5,pr-94.);
 float a=atan(s.y-${plinth.at[1].toFixed(1)},s.x-${plinth.at[0].toFixed(1)});
 float jr=length((s-${v(jar.at)})*vec2(1.,${(1 / down).toFixed(4)}));h-=1.8*ss(1.6,.5,abs(jr-66.));
 float cr=cracks(s,uAct>1.5&&uAct<2.5?150.:210.)+2.*(ns(s*.12)-.5);float keep=ss(.50,.62,ns(s*.007+uAct*11.));h-=3.2*keep*ss(2.,.3,cr)*(1.-.7*ss(2.,-2.,d));
 vec3 t=texture(uStone,(s-vec2(30.,60.))/vec2(1240.,1066.)).rgb;h+=dot(t,vec3(.333))*3.4+(fbm(s*.16)-.5)*1.5+(ns(s*1.3)-.5)*.25;
 return h;}
void main(){vec2 s=uOrigin+vec2(gl_FragCoord.x,uH-gl_FragCoord.y)/uScale;float e=edge(s).x;float in0=ss(-.6,.6,e);if(in0<=0.){o=vec4(0);return;}
 float h=height(s);float r=.75;vec2 g=vec2(height(s+vec2(r,0))-height(s-vec2(r,0)),height(s+vec2(0,r))-height(s-vec2(0,r)))/(2.*r);
 vec3 n=normalize(vec3(-g.x,g.y,1.35));vec3 L=normalize(vec3(-.62,.42,.74));
 float sh=1.;for(int i=1;i<16;i++){float t=float(i)*1.5;float d=height(s+vec2(-.62,-.42)/.75*t)-h-t*.95;sh=min(sh,1.-clamp(d*.55,0.,1.));}
 float av=0.;for(int i=0;i<10;i++){float a=float(i)*2.4,q=2.+float(i)*.85;av+=height(s+q*vec2(cos(a),sin(a)));}av=av/10.-h;
 float dim=max(ss(1.,-2.,beds(s)),1.15*ss(1.,-3.,graves(s)));vec3 t=texture(uStone,(s-vec2(30.,60.))/vec2(1240.,1066.)).rgb;
 vec3 al=pow(t,vec3(2.05));float lum=dot(al,vec3(.333));
 if(uAct<1.5)al=al*vec3(1.05,1.18,1.2);else if(uAct<2.5)al=mix(vec3(lum),al,.75)*vec3(.115,.098,.074);else if(uAct<3.5)al=al/(1.+al*7.)*vec3(.95,1.,1.22);else al=mix(vec3(lum),al,.8)*vec3(.62,.55,.52);
 al=max(al,vec3(.006));al*=.75+.5*fbm(s*.013+uAct);al*=mix(1.,.44,dim);vec2 sq;float sw;float sd=slot(s,sq,sw);float metal=max(ss(.35,-.35,brass(sq,sd)),ss(.35,-.35,abs(wells(s)-2.3)-.75));al=mix(al,vec3(.15,.092,.040)*(.35+.9*ns(s*.12+4.)),metal*.9);al*=1.-.55*ss(.5,-.5,carving(sq,sd,sw))*step(sd,-4.);
 float ao=clamp(1.-max(av,0.)*.20,.25,1.);float k0=max(dot(n,L),0.)*sh;k0=mix(k0,floor(k0*6.+.5)/6.,.3);
 vec3 lamp=uAct<3.5?vec3(1.,.80,.56):vec3(1.,.62,.38);float near=exp(-dot((s-vec2(610.,470.))/vec2(560.,330.),(s-vec2(610.,470.))/vec2(560.,330.)));
 vec3 cold=uAct<1.5?vec3(.40,.60,.62):uAct<2.5?vec3(.50,.58,.66):uAct<3.5?vec3(.46,.50,.86):vec3(.80,.32,.16);
 vec3 c=al*(lamp*(.9+1.7*near)*k0*1.5+cold*(.55+.45*n.y)*ao*.9);
 vec3 v=normalize(L+vec3(0,-.45,.89));c+=lamp*.05*pow(max(dot(n,v),0.),22.)*sh*(1.+4.*metal)*(uAct>2.5&&uAct<3.5?1.7:1.)*(.4+near);
 float worn=clamp(-av*.55,0.,1.)*sh;c+=(uAct<3.5?vec3(.30,.29,.25):vec3(.42,.20,.09))*worn*.34;
 if(uAct>3.5){float cr=cracks(s,210.)+2.*(ns(s*.12)-.5);float keep=ss(.50,.62,ns(s*.007+uAct*11.));c+=vec3(1.1,.20,.03)*keep*ss(2.4,.2,cr)*(.25+.75*ns(s*.03))*.42;}
 c=pow(max(c,0.),vec3(1./2.05));c=mix(c,c*c*(3.-2.*c),.25);
 float shade=1.-clamp(k0*1.3,0.,1.);float ht=sin((s.x*.72+s.y*.72+ns(s*.08)*5.)*2.2)*.5+.5;c*=1.-.28*ss(.55,1.,shade)*ss(.5,.8,ht);
 float slope=length(g);c=mix(c,vec3(.018,.013,.011),ss(1.3,3.,slope)*.62*(1.-.6*k0));c=mix(c,vec3(.018,.013,.011),ss(3.2,.8,e)*.85);
 o=vec4(c,in0);}`;
};
