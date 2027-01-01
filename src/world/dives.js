// What rushes past the camera on the way into each project. Drawn over the picture, with
// premultiplied colour, so it can both glow and darken.
//   k      strength (0-1)      T  seconds since the dive began
//   which  0 Cosima: stars   1 ASA: route lines   2 F1: speed lines   3 Game Jam: hospital lights
//          4 hartype: requests down a tunnel
export const diveShader = `varying vec2 v;uniform float k,T,ar,which;uniform vec2 at;uniform vec3 col;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
vec4 stars(vec2 c){float r=length(c),an=atan(c.y,c.x)/6.2832+.5;vec3 o=vec3(0.);
 for(int l=0;l<4;l++){float L=float(l),n=70.+L*34.,id=floor(an*n),q=h(vec2(id,L)),z=fract(q*7.3+T*(.75+.5*q)),far=z*z*2.6,len=.05+far*.42*k;
  float w=abs(fract(an*n)-.5)/n*6.2832*r,line=smoothstep(.0035+.004*z,.0,w)*smoothstep(far-len,far,r)*step(r,far);
  o+=line*step(.45,h(vec2(id,L+9.)))*mix(vec3(1.),mix(vec3(1.,.78,.5),vec3(.72,.62,1.),q),.6)*smoothstep(0.,.25,z);}
 return vec4(o*1.5,0.);}
vec4 routes(vec2 c){float r=length(c)+1e-3,an=atan(c.y,c.x)/6.2832,s=an*4.+log(r)*1.3-T*1.6,e=abs(fract(s)-.5),d=step(.42,fract(log(r)*5.-T*7.));
 float line=smoothstep(.075,.05,e)*d,edge=smoothstep(.14,.115,e)-smoothstep(.115,.09,e),f=smoothstep(.12,.6,r);
 return vec4((mix(col,vec3(1.),.65)*line+col*edge*.7)*f,0.);}
vec4 speed(vec2 c){vec3 o=vec3(0.);for(int l=0;l<3;l++){float L=float(l),n=26.+L*17.,y=c.y*n,id=floor(y),q=h(vec2(id,L)),x=fract(c.x*(.22+.12*q)+T*(2.2+3.*q)+q*9.);
  o+=smoothstep(.45,1.,x)*step(x,.985)*smoothstep(.5,.2,abs(fract(y)-.5)/(.25+.6*q))*step(.62,h(vec2(id,L+4.)))*mix(vec3(1.,.16,.13),vec3(1.,.93,.9),step(.55,q));}
 return vec4(o*smoothstep(.05,.55,abs(c.y)),0.);}
vec4 ward(vec2 c){float y=abs(c.y)+.03,d=.34/y,lane=abs(c.x)*d,z=fract(d*.55+T*2.4),on=smoothstep(.12,.2,z)*smoothstep(.62,.54,z)*smoothstep(.5,.4,lane)*smoothstep(5.,1.2,d)*smoothstep(.42,.8,d);
 float up=step(0.,c.y);vec3 o=vec3(.62,.86,.76)*on*mix(.12,.8,up)+col*exp(-lane*2.2)*.16*smoothstep(5.,1.,d);
 float dip=max(exp(-pow((T-.24)*13.,2.)),.8*exp(-pow((T-.66)*13.,2.)));return vec4(o*(1.-.8*dip),.45+.4*dip);}
vec4 requests(vec2 c){vec2 a=abs(c);float r=max(a.x,a.y)+1e-3,s=a.x>a.y?c.y/a.x:c.x/a.y,wall=a.x>a.y?step(0.,c.x):2.+step(0.,c.y),n=s*4.+4.,lane=floor(n)+wall*9.,q=h(vec2(lane,3.)),z=.55/r+T*(2.4+1.6*q),id=floor(z),p=h(vec2(id,lane)),x=fract(z);
 float bar=smoothstep(.1,.16,x)*smoothstep(.35+.55*p,.29+.55*p,x)*smoothstep(.42,.34,abs(fract(n)-.5))*step(.35,p),hit=step(.88,p);
 return vec4(mix(col*.4,mix(col,vec3(1.),.6)*1.5,hit)*bar*smoothstep(.1,.55,r),0.);}
void main(){vec2 c=(v*2.-1.)*vec2(ar,1.)-at;vec4 o=which<.5?stars(c):which<1.5?routes(c):which<2.5?speed(c):which<3.5?ward(c):requests(c);gl_FragColor=o*k;}`;

// The jolt between pages: bands slip sideways, the colours split and a little static shows
export const glitchShader = `varying vec2 v;uniform sampler2D tex;uniform float g,n,t,ar;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
void main(){float f=floor(t*22.),b=h(vec2(floor(v.y*11.),f)),s=(b-.5)*step(.52,h(vec2(floor(v.y*11.),f+7.)))*.11*g+(h(vec2(floor(v.y*150.),f))-.5)*.008*g,q=.013*g;
 vec2 u=vec2(clamp(v.x+s,0.,1.),v.y);vec4 a=texture2D(tex,u+vec2(q,0.)),m=texture2D(tex,u),c=texture2D(tex,u-vec2(q,0.));vec4 o=vec4(a.r,m.g,c.b,max(m.a,max(a.a,c.a)));
 float w=h(floor(v*vec2(170.*ar,170.))+f),y=n*g*(.1+.24*step(.7,b));gl_FragColor=mix(o,vec4(vec3(w),1.),y);}`;
