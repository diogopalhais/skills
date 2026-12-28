#version 300 es
precision highp float;
uniform vec2 R; uniform float ZOOM; out vec4 O;
// The soft style. The look is fixed here: a soft, almost black body, one coloured matte light on its
// edge, and one flat white mark. An icon supplies only its shapes, at SHAPE below.
// soft.mjs replaces the three marker lines (COLOURS, SETTINGS, SHAPE).
vec3 hx(int h){return pow(vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.,vec3(2.2));}

// --- Helpers for shape files. All return a distance: negative inside, positive outside. ---
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// joins two shapes; k is the width of the soft joint
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
// flat (2D)
float seg2(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float box2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
float oval2(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
// a triangle that points right, with r from the centre to the middle of a side, times 1.73
float tri(vec2 p,float r){const float k=1.7320508;p=vec2(-p.y,p.x);p.x=abs(p.x)-r;p.y=p.y+r/k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.;p.x-=clamp(p.x,-2.*r,0.);return -length(p)*sign(p.y);}
// solid (3D)
float seg3(vec3 p,vec3 a,vec3 b){vec3 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float egg(vec3 p,vec3 r){return (length(p/r)-1.)*min(r.x,min(r.y,r.z));}
// a ball of r1 at a and a ball of r2 at b, joined by a straight side
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a,pa=p-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il=1./l2,y=dot(pa,ba),z=y-l2;vec3 v=pa*l2-ba*y;float x2=dot(v,v),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il-r1;return (sqrt(x2*a2*il)+y*rr)*il-r1;}
// turns a flat distance d into a cushion: z is p.z, e is the radius of its edge
float puff(float d,float z,float e){return length(vec2(max(d+e,0.),z))-e;}

//COLOURS
//SETTINGS
//SHAPE

vec3 nor(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(body(p+e.xyy)-body(p-e.xyy),body(p+e.yxy)-body(p-e.yxy),body(p+e.yyx)-body(p-e.yyx)));}
float fillA(float d){float w=2.2/R.y;return smoothstep(w,-w,d);}
// paper: soft clouds and a few long fibres
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float paper(vec2 p){
  float c=noise(p*5.)*.5+noise(p*13.)*.3+noise(p*41.)*.2-.5, l=0.;
  for(int i=0;i<3;i++){ vec2 q=rot(.5+float(i)*1.15)*p+.12*vec2(noise(p*3.+float(i)*7.),noise(p*3.+9.)); l+=smoothstep(.80,.97,noise(q*vec2(5.,95.)+float(i)*31.)); }
  return c*.07+l*.022;
}
void main(){
  vec2 sc=(gl_FragCoord.xy/R)*2.-1., uv=sc*ZOOM; vec3 ink,far,near,deep,mid,pale,white; colours(ink,far,near,deep,mid,pale,white);
  float t=0.,h=0.; bool hit=false; for(int i=0;i<200;i++){h=body(vec3(uv,1.4-t)); if(h<.0005){hit=true;break;} t+=h*.8; if(t>2.6)break;}
  vec3 col; vec3 p=vec3(uv,1.4-t);
  float f=sc.y*.62-sc.x*.32+.1*sin(sc.x*2.6+sc.y*1.4);
  if(JAPAN){ col=mix(mix(mid,deep,.55),mid,smoothstep(-1.,.35,f)); col=mix(col,pale,.28*smoothstep(.1,1.3,f)); if(PAPER) col*=1.+1.25*paper(sc); }
  else { col=mix(mix(deep,mid,.45),mid,smoothstep(-.9,.4,f)); col=mix(col,mix(mid,pale,.42),smoothstep(.0,1.2,f)); }
  col*=1.-.2*exp(-max(body(vec3(uv,0.)),0.)*6.);
  if(hit){
    vec3 n=nor(p); float g=1.-max(n.z,0.),side=smoothstep(-.35,1.,dot(normalize(n.xy+1e-4),normalize(vec2(-.8,.62))));
    float soft=g*(1.-.24*smoothstep(.6,1.,g)); // the light fades again at the very edge, as on cloth or clay
    vec3 tint=mix(far,near,JAPAN?.12:.2);
    col=ink*1.1+tint*.011*(.5+.5*dot(n,normalize(vec3(-.5,.7,.5))));
    col+=tint*pow(soft,mix(1.75,1.25,smoothstep(-.1,.7,p.y)))*side*.86;
  }
  float m=mark(uv);
  if(MARK_SHADOW) col*=1.-.4*exp(-max(mark(uv+vec2(0.,.03)),0.)*16.)*step(0.,m);
  col=mix(col,white,fillA(m/ZOOM));
  col=col/(1.+max(max(col.r,max(col.g,col.b))-1.,0.));
  float gn=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; // fine grain, also prevents bands
  O=vec4(pow(max(col,0.),vec3(1./2.2))+gn/(hit&&m>0.?70.:110.),1.);
}
