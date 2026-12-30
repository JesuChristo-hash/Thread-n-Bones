/**
 * What the title is painted with. World space: x to the right, y down, the middle of the stage at 0,0; `half_` is
 * half the view.
 */
const HEAD = `#version 300 es
precision highp float;
uniform vec2 res, half_; uniform float time, gold;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec2 world(){return vec2(gl_FragCoord.x/res.x-.5,.5-gl_FragCoord.y/res.y)*2.*half_;}
`;
export const TITLE_SHADERS = {
  full: `#version 300 es
in vec2 a; void main(){gl_Position=vec4(a,0,1);}`,

  // The crypt, the ribs, and the one who stands in front of them
  scene: HEAD + `
uniform sampler2D back, lord, hand; uniform vec2 hl, hr; uniform vec4 rBack, rLord; uniform float showL, showR; uniform sampler2D lord2, hooks, arm; uniform float showA; uniform vec2 swing; uniform sampler2D cuffs; uniform float light, eyes, push; uniform vec2 lamp; uniform float lampOn;
out vec4 o;
vec2 at(vec4 r, vec2 p){return (p-r.xy)/r.zw+.5;}
uniform vec2 bendL[5], bendR[5], bendH[5];
// for every finger, left of the screen to right: the knuckle it turns on, the joint half way down, the tip
const vec2 K[10]=vec2[10](vec2(490.,772.),vec2(543.,760.),vec2(615.,725.),vec2(690.,702.),vec2(717.,680.),vec2(1280.,692.),vec2(1307.,712.),vec2(1387.,730.),vec2(1455.,760.),vec2(1511.,777.));
const vec2 J[10]=vec2[10](vec2(482.,862.),vec2(556.,857.),vec2(647.,810.),vec2(745.,765.),vec2(777.,722.),vec2(1222.,742.),vec2(1256.,780.),vec2(1351.,810.),vec2(1442.,860.),vec2(1515.,865.));
const vec2 E[10]=vec2[10](vec2(523.,961.),vec2(605.,982.),vec2(681.,960.),vec2(772.,895.),vec2(827.,778.),vec2(1175.,799.),vec2(1237.,905.),vec2(1332.,957.),vec2(1413.,972.),vec2(1472.,965.));
float seg(vec2 q,vec2 a,vec2 b){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.));}
// which finger a point of the picture belongs to; -1 is the palm
int finger(vec2 q,int s){ int n=-1; float best=1e9; for(int i=s;i<s+5;i++){ vec2 d=E[i]-K[i]; float t=dot(q-K[i],d)/dot(d,d); float r=min(seg(q,K[i],J[i]),seg(q,J[i],E[i])); if(r<best){best=r;n=t<0.?-1:i;} } return n; }
vec4 raw(sampler2D s, vec2 uv, float lod){return textureLod(s,clamp(uv,.001,.999),lod)*step(abs(uv.x-.5),.5)*step(abs(uv.y-.5),.5);}
// the red threads painted into him turn to gold with the rest; bone, fur and rust are never that red
vec4 tex(sampler2D s, vec2 uv, float lod){ vec4 t=raw(s,uv,lod); if(gold<=0.) return t;
  float red=(t.r-max(t.g,t.b))/max(t.r,.02); float k=smoothstep(.24,.42,red)*smoothstep(.05,.14,t.r)*gold;
  t.rgb=mix(t.rgb,t.r*mix(vec3(1.30,.86,.25),vec3(1.22,.98,.52),smoothstep(.45,.85,t.r)),k); return t; }
// The raised arm is a piece of its own that turns on its elbow: from the stage to where it lies in its picture
const vec2 ELBOW=vec2(133.,633.);
vec2 unswung(vec2 uv){ vec2 d=uv*vec2(2000.,1125.)-ELBOW; return ELBOW+vec2(d.x*swing.x+d.y*swing.y,d.y*swing.x-d.x*swing.y); }
// The same figure twice: arms down, and with the right sleeve raised. Only his right side differs, so only that side is blended.
vec4 him(vec2 uv, float lod){ vec4 a=tex(lord,uv,lod); float k=showR*smoothstep(.49,.41,uv.x); if(k>0.) a=mix(a,tex(lord2,uv*vec2(2.,1.),lod),k);
  if(showA<=0.||uv.x>.40) return a; vec4 g=tex(arm,unswung(uv)/vec2(440.,720.),lod); g.a*=showA; float w=g.a+a.a*(1.-g.a); return vec4((g.rgb*g.a+a.rgb*a.a*(1.-g.a))/max(w,1e-4),w); }
const vec2 HP[5]=vec2[5](vec2(50.,316.),vec2(102.,218.),vec2(183.,148.),vec2(306.,148.),vec2(396.,315.));
const vec2 HT[5]=vec2[5](vec2(76.,430.),vec2(121.,356.),vec2(208.,273.),vec2(346.,212.),vec2(458.,340.));
int hook(vec2 q){ int n=0; float best=1e9; for(int i=0;i<5;i++){ float r=seg(q,HP[i],HT[i]); if(r<best){best=r;n=i;} } return n; }
void main(){
  vec2 p=world(); vec2 face=rLord.xy+vec2(0.,-.08)*rLord.zw;
  float fogA=fbm(p*.0042+vec2(time*.018,time*.006)), fogB=fbm(p*.0075+vec2(-time*.03,2.+time*.01));
  // crypt, thrown out of focus and cooled
  // beside the stage the wall goes dark before its picture ends
  vec3 b=raw(back,at(rBack,p),.9).rgb*(1.-smoothstep(640.,max(641.,rBack.z*.5+rBack.x*sign(p.x)),abs(p.x))); float lum=dot(b,vec3(.3,.59,.11)); float warm=smoothstep(.03,.25,b.r-b.b);
  vec3 cold=mix(vec3(.50,.66,.74),vec3(.95,.72,.44),gold)*lum*.92;
  vec3 c=mix(cold,b*vec3(1.5,.86,.5)*(.85+.3*vn(vec2(time*5.,floor(p.x*.02)))),warm*.85);
  // light falling in from above, behind his head
  vec2 q=p-vec2(face.x+10.,face.y-420.); float ang=atan(q.x,q.y); float ray=fbm(vec2(ang*9.+3.,time*.05))*.8+fbm(vec2(ang*23.,time*.08+7.))*.4;
  float cone=exp(-pow(ang/.62,2.))*exp(-length(q)/900.);
  vec3 sky=mix(vec3(.47,.60,.66),vec3(1.,.74,.36),gold);
  c+=sky*cone*(.18+ray*.55)*.40;
  c+=sky*.34*exp(-dot(p-face,p-face)/(rLord.z*rLord.z*.055))*(.7+.6*fogA);
  c=mix(c,sky*.25,smoothstep(.42,.95,fogA)*.55*smoothstep(-260.,260.,p.y));
  // him
  vec2 uv=at(rLord,p); vec2 px=1./rLord.zw; vec4 l=him(uv,0.);
  float up=him(uv+vec2(0,-9.)*px,2.5).a, sL=him(uv+vec2(-9.,-3.)*px,2.5).a, sR=him(uv+vec2(9.,-3.)*px,2.5).a;
  float near=showR*smoothstep(.27,.21,uv.x)*smoothstep(.50,.36,uv.y);
  float rim=clamp((1.-up)*.9+(1.-min(sL,sR))*.6,0.,1.); rim*=rim*smoothstep(.35,.8,him(uv,3.2).a);
  if(showA>0.){ vec2 hq=unswung(uv); float hd=1e9; for(int i=0;i<5;i++) hd=min(hd,seg(hq,HP[i],HT[i])); rim*=mix(1.,smoothstep(24.,60.,hd),showA); }
  float tone=dot(l.rgb,vec3(.33));
  vec3 body=pow(max(l.rgb,0.),vec3(1.1))*vec3(.80,.78,.74)*mix(1.,mix(.45,1.02,near),smoothstep(.05,.42,length((p-face)/rLord.zw)));
  body+=l.rgb*vec3(.9,.16,.1)*exp(-dot(p-face,p-face)/9000.)*eyes*(1.-gold);
  body+=sky*rim*(.30+.5*tone*4.)*smoothstep(330.,-120.,p.y-face.y-90.);
  body+=vec3(1.,.72,.42)*tone*.9*lampOn*exp(-dot(p-lamp,p-lamp)/9000.);
  body*=1.-.72*showR*smoothstep(.30,.22,uv.x)*smoothstep(.40,.50,uv.y);
  float low=smoothstep(.62,1.02,uv.y+fogB*.16-.08);
  c=mix(c,body,l.a*mix(smoothstep(0.,.09,uv.x),1.,showR*smoothstep(.62,.46,uv.y))*smoothstep(1.,.91,uv.x)*(1.-low*.85)*(1.-smoothstep(.84,.98,uv.y)));
  // the hooked ends of the raised hand, each on its own joint
  vec2 aq=unswung(uv); if(showA>0.&&aq.x<520.&&aq.y<484.){ vec2 q=aq; const vec2 HS=vec2(520.,480.); vec4 h=vec4(0.); vec2 from=q;
    for(int f=0;f<5;f++){ vec2 d=q-HP[f]; float a=-bendH[f].y, c0=cos(a), s0=sin(a); vec2 src=HP[f]+vec2(d.x*c0-d.y*s0,d.x*s0+d.y*c0)*(1.+bendH[f].x); if(hook(src)!=f) continue; vec4 g=tex(hooks,src/HS,0.); if(g.a>h.a){h=g;from=src;} }
    float hu=tex(hooks,(from+vec2(0.,-9.))/HS,1.5).a, ht=dot(h.rgb,vec3(.33)); vec3 hb=pow(max(h.rgb,0.),vec3(1.1))*vec3(.82,.80,.76)*1.04+sky*(1.-hu)*.22+vec3(1.,.72,.42)*ht*.9*lampOn*exp(-dot(p-lamp,p-lamp)/9000.);
    c=mix(c,hb,h.a*showA); }
  // mist round his robe
  c=mix(c,sky*(.13+.12*fogB),smoothstep(60.,360.,p.y+fogB*150.-75.)*.72);
  // his hands, nearer than the rest of him, and their shadow
  for(int i=0;i<2;i++){ vec2 off=i==0?hl:hr; vec2 hv=at(rLord,p-off); float side=i==0?step(hv.x,.5):step(.5,hv.x);
    // the end of the sleeve goes with the hand, in one piece, and never past the edge of the cloak
    vec4 cl=tex(cuffs,hv,0.); cl.a*=side*(i==0?showL:1.)*mix(smoothstep(.55,.95,him(uv,3.).a),1.,smoothstep(.155,.180,min(hv.x,1.-hv.x))*smoothstep(.80,.66,hv.y)); vec3 cb=pow(max(cl.rgb,0.),vec3(1.1))*vec3(.80,.78,.74)*.62+cl.rgb*vec3(1.,.72,.42)*.9*lampOn*exp(-dot(p-lamp,p-lamp)/9000.); c=mix(c,cb,cl.a);
    float sh=tex(hand,at(rLord,p-off-vec2(0.,16.)),4.5).a*side*(i==0?showL:1.); c*=1.-.6*sh;
    vec4 h=vec4(0.); vec2 from=hv;
    if(side>.5&&hv.x>0.&&hv.x<1.&&hv.y>.45&&hv.y<1.06){
      vec2 q=hv*vec2(2000.,1125.); int s=i*5;
      if(finger(q,s)<0) h=tex(hand,hv,0.);
      for(int f=s;f<s+5;f++){ vec2 b=i==0?bendL[f]:bendR[f-5]; vec2 d=q-K[f]; float L=length(E[f]-K[f]), w=smoothstep(0.,.75,length(d)/L); float a=-b.y*w,c0=cos(a),s0=sin(a);
        vec2 src=K[f]+vec2(d.x*c0-d.y*s0,d.x*s0+d.y*c0)*(1.+b.x*w); if(finger(src,s)!=f) continue; vec4 g=tex(hand,src/vec2(2000.,1125.),0.); if(g.a>h.a){h=g;from=src/vec2(2000.,1125.);} }
    } float ht=dot(h.rgb,vec3(.33)); float hu=tex(hand,from+vec2(0.,-7.)/rLord.zw,2.).a;
    vec3 hb=pow(max(h.rgb,0.),vec3(1.12))*vec3(.92,.89,.84)*mix(1.,.62,smoothstep(.55,1.,hv.y)); hb+=sky*(1.-hu)*.24; hb+=vec3(1.,.72,.42)*ht*.8*lampOn*exp(-dot(p-lamp,p-lamp)/9000.);
    c=mix(c,hb,h.a*(i==0?showL:1.)); }
  c*=light;
  // eyes burn whether or not there is any light
  vec3 fire=mix(vec3(1.,.10,.05),vec3(1.,.68,.2),gold); float fl=.86+.14*sin(time*7.3)*sin(time*3.1);
  for(int i=0;i<2;i++){vec2 e=rLord.xy+(vec2(i==0?.4810:.5190,.4165)-.5)*rLord.zw; vec2 d=(p-e)/rLord.z; float k=dot(d,d);
    c+=fire*eyes*fl*(1.3*exp(-k/.0000085)+.42*exp(-k/.00011)+.10*exp(-k/.0016)); c+=vec3(1.,.8,.6)*eyes*fl*exp(-k/.0000022);
    e=rLord.xy+(vec2(i==0?.4270:.5730,.3000)-.5)*rLord.zw; d=(p-e)/rLord.z; k=dot(d,d); c+=fire*eyes*fl*(.20*exp(-k/.00002)+.10*exp(-k/.0003));}
  o=vec4(c,1);
}`,

  // Heaps of skulls right under the lens
  front: HEAD + `
uniform sampler2D front; uniform vec4 rFront; uniform float light, dim; uniform vec2 lamp; uniform float lampOn; uniform vec2 wick[6]; out vec4 o;
void main(){vec2 p=world(),uv=(p-rFront.xy)/rFront.zw+.5; vec4 f=textureLod(front,clamp(uv,.001,.999),.6)*step(abs(uv.x-.5),.5)*step(uv.y,1.);
  if(uv.y<0.)f=vec4(0); float veil=1.-dim*smoothstep(80.,-260.,p.x); vec3 c=f.rgb*f.rgb*vec3(.60,.68,.72)*1.15*light*veil; c+=f.rgb*vec3(1.6,1.,.55)*lampOn*light*exp(-dot(p-lamp,p-lamp)/8000.);
  c*=smoothstep(1.02,.55,uv.y)*.85+.15; float mist=fbm(p*.006+vec2(time*.04,0.)); c+=vec3(.05,.065,.07)*mist*light;
  vec3 add=vec3(0.); vec3 fire=mix(vec3(1.,.50,.16),vec3(1.,.70,.26),gold);
  for(int i=0;i<6;i++){ vec2 w=rFront.xy+(wick[i]-.5)*rFront.zw; float k=float(i), fl=.82+.18*sin(time*(6.+k)+k*9.)*sin(time*2.3+k*4.);
    vec2 d=p-w; float g=exp(-dot(d,d)/7000.); c+=f.rgb*fire*g*1.5*fl*light*veil;
    d.x+=sin(time*(3.1+k*.4)+k*5.)*.09*d.y; float up=-d.y/(19.*(.85+.25*fl)); float wd=3.6*sqrt(max(0.,up))*(1.-up)*1.9; float body=smoothstep(wd+.9,wd-1.4,abs(d.x))*step(0.,up)*step(up,1.);
    add+=(fire*1.5*body+vec3(1.,.85,.6)*body*smoothstep(wd*.75,0.,abs(d.x))*.9+fire*(.30*exp(-dot(d+vec2(0.,8.),d+vec2(0.,8.))/260.)+.10*exp(-dot(d,d)/3800.))*fl)*light*mix(1.,veil,.7); }
  o=vec4(c*f.a+add,f.a);}`,

  thread: {
    v: `#version 300 es
in vec2 pos; in vec4 inf; uniform vec2 half_; out vec4 v; void main(){v=inf;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
    // inf: across (-1..1), length along, brightness, opacity
    f: HEAD + `in vec4 v; out vec4 o;
void main(){float r=abs(v.x); if(v.z<-5.){ float k=(1.-r*r); o=vec4(0.,0.,0.,k*k*v.w); return; } float body=smoothstep(1.,.82,r); r=min(1.,r*1.38); float n=sqrt(max(0.,1.-r*r)), ink=smoothstep(1.,.80,r); float ply=.66+.34*sin(v.y*1.15+v.x*2.6);
  vec3 dye=mix(vec3(.30,.030,.032),vec3(.62,.34,.08),gold); vec3 c=dye*(.22+.78*n)*ply*max(.10,.62+v.z); c+=mix(vec3(.42,.085,.075),vec3(.8,.62,.3),gold)*pow(n,6.)*max(0.,.10+v.z*.62); c*=ink;
  float a=body*v.w; o=vec4(c*a,a);}`,
  },

  // Carved letters: rg slope of the surface, b how pale the bone is, a the shape
  word: {
    v: `#version 300 es
in vec4 pt; uniform vec2 half_; out vec2 uv, w; void main(){uv=pt.zw;w=pt.xy;gl_Position=vec4(pt.x/half_.x,-pt.y/half_.y,0,1);}`,
    f: HEAD + `in vec2 uv, w; uniform sampler2D map, bone_s, gold_s; uniform vec2 grain; uniform float light, show, sweep; uniform vec2 lamp, face; uniform float lampOn; out vec4 o;
void main(){
  vec4 t=texture(map,uv,-.8); vec2 px=1./vec2(textureSize(map,0));
  float sh=textureLod(map,uv-vec2(0.,16.)*px,3.6).a*.8; 
  vec3 n=vec3(t.rg*2.-1.,0.); n.xy*=1.28; n.z=sqrt(max(.04,1.-dot(n.xy,n.xy))); n=normalize(n); float al=t.b;
  // the two painted surfaces, a different patch of them for each word, and the cracks cut into the light as well
  vec2 sv=uv*vec2(textureSize(map,0))/760.+grain, e=vec2(1.6/1024.,0.); vec3 L3=vec3(.3,.59,.11);
  vec3 sb=texture(bone_s,sv).rgb, sg=texture(gold_s,sv).rgb, bone=mix(pow(mix(vec3(dot(sb,L3)),sb,.42),vec3(2.1))*vec3(1.16,1.10,1.0),pow(sg,vec3(1.75))*vec3(1.55,1.34,.92),gold);
  float l0=dot(mix(sb,sg,gold),L3), lx=dot(mix(texture(bone_s,sv+e.xy).rgb,texture(gold_s,sv+e.xy).rgb,gold),L3), ly=dot(mix(texture(bone_s,sv+e.yx).rgb,texture(gold_s,sv+e.yx).rgb,gold),L3);
  n=normalize(n+vec3(l0-lx,l0-ly,0.)*1.5); bone*=al*(.75+.5*al);
  vec3 moon=normalize(vec3(-.35,-.8,.5)); float d=max(0.,dot(n,moon)); 
  vec3 c=bone*(vec3(.055,.06,.07)+mix(vec3(1.02,1.03,1.0),vec3(1.2,1.02,.8),gold)*pow(d,1.25)*1.95);
  vec3 up=normalize(vec3(.25,.85,.32)); c+=mix(vec3(.62,.03,.02),vec3(.42,.16,.02),gold)*max(0.,dot(n,up))*al*.95;
  vec3 hv=normalize(moon+vec3(0,0,1)); c+=mix(vec3(.85),vec3(1.,.85,.5),gold)*pow(max(0.,dot(n,hv)),mix(26.,48.,gold))*al*mix(.5,1.2,gold);
  vec3 lv=vec3(lamp-w,95.); float ld=length(lv); lv/=ld; float la=lampOn/(1.+ld*ld/8000.); c+=bone*vec3(1.25,.74,.36)*max(0.,dot(n,lv))*la*1.25; c+=vec3(1.,.72,.4)*pow(max(0.,dot(n,normalize(lv+vec3(0,0,1)))),30.)*la*.6;
  float s=exp(-pow((w.x-sweep)/90.,2.)); c+=vec3(1.,.95,.85)*s*pow(max(0.,dot(n,normalize(vec3(.5,-.5,.7)))),5.)*al*.9;
  c*=light; float a=max(t.a,sh*(1.-t.a)); o=vec4(c*t.a,a)*show;
}`,
  },

  mote: {
    v: `#version 300 es
in vec4 s; uniform vec2 half_, res; uniform float time, light; out float k, hot;
void main(){float sp=mix(.012,.05,s.z); float life=fract(s.y+time*sp); hot=step(.72,s.w); float y=mix(1.1,-1.1,life); float dir=hot>.5?1.:-1.;
  vec2 p=vec2((s.x*2.-1.)*1.1+sin(time*.3*(1.+s.z)+s.w*40.)*.05,-y*dir); k=sin(life*3.1416)*light*(hot>.5?.6+.4*sin(time*6.+s.x*50.):.26);
  gl_Position=vec4(p,0,1); gl_PointSize=(hot>.5?2.+3.*s.z:2.+9.*s.z*s.z)*res.y/760.;}`,
    f: HEAD + `in float k, hot; out vec4 o; void main(){float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d)*k; vec3 c=hot>.5?mix(vec3(1.,.30,.10),vec3(1.,.75,.3),gold):vec3(.55,.62,.64)*.6; o=vec4(c*a,0.);}`,
  },

  blur: HEAD + `uniform sampler2D src; uniform vec2 dir; uniform float cut; out vec4 o;
void main(){vec2 uv=gl_FragCoord.xy/res; vec3 s=vec3(0); float w[5]=float[](.227,.195,.122,.054,.016);
  for(int i=-4;i<5;i++){vec3 c=texture(src,uv+dir*float(i)).rgb; if(cut>0.){float m=max(c.r,max(c.g,c.b)); c*=smoothstep(cut,1.,m);} s+=c*w[abs(i)];} o=vec4(s,1);}`,

  finish: HEAD + `uniform sampler2D src, glowA, glowB; uniform float fade; out vec4 o;
void main(){vec2 uv=gl_FragCoord.xy/res, d=(uv-.5)*half_/vec2(640.,360.); vec2 ca=d*dot(d,d)*.0045;
  vec3 c=vec3(texture(src,uv+ca).r,texture(src,uv).g,texture(src,uv-ca).b); c+=texture(glowA,uv).rgb*.42+texture(glowB,uv).rgb*.62;
  vec2 v=d*vec2(1.05,1.); c*=1.-smoothstep(.16,.92,dot(v,v)*2.1)*.86;
  c=1.-exp(-c*1.42); c=mix(c,c*c*(3.-2.*c),.55); c+=vec3(.006,.010,.012)*(1.-c);
  c+=(h21(gl_FragCoord.xy+fract(time)*61.)-.5)*.028; o=vec4(c*fade,1);}`,
};
