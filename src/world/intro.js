import * as T from 'three';

// The first thing a new visitor sees: a TV in a dark room switches on, rolls through the
// projects like an old set hunting for a signal, and settles on a live view of the city.
// The camera then flies through the glass, and the picture becomes the page.
const ON = 0.45; // The tube lights up
const ROLL = 0.95; // The pictures start to roll
const PUSH = 1.8; // The camera sets off
const LAND = 3; // It is through the screen
const FOV = 28;
const half = Math.tan((FOV * Math.PI) / 360);
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);

const vertexShader = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const fragmentShader =
  `precision highp float;varying vec2 v;uniform sampler2D feed,p0,p1,p2,p3;uniform vec4 c0,c1,c2,c3;uniform vec4 tar;uniform vec3 h0,h1,h2,h3;
uniform vec2 res,size,view,span;uniform float t,on,roll,pure,rush,ar;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
vec3 pic(sampler2D s,vec4 c,float a,vec3 hue,vec2 u){float ca=c.z*a/c.w;vec2 q=(u-.5)*(ca>ar?vec2(ar/ca,1.):vec2(1.,ca/ar))+.5;
 vec3 k=texture2D(s,vec2(c.x+q.x*c.z,1.-c.y-c.w+q.y*c.w)).rgb;return mix(k,vec3(dot(k,vec2(.5,.4).xyx))*hue,.4)*1.35;}
vec3 live(vec2 m){vec2 u=(m-.5)*size/span+.5;return texture2D(feed,clamp(u,.001,.999)).rgb;}
vec3 shown(vec2 u,vec2 m){float y=u.y+roll,i=floor(y);vec2 q=vec2(u.x,fract(y));vec3 k=i<.5?pic(p0,c0,tar.x,h0,q):i<1.5?pic(p1,c1,tar.y,h1,q):i<2.5?pic(p2,c2,tar.z,h2,q):i<3.5?pic(p3,c3,tar.w,h3,q):live(vec2(m.x,q.y));
 float bar=roll<3.999?smoothstep(.0,.035,q.y)*smoothstep(1.,.965,q.y):1.;return k*bar;}
void main(){vec2 c=v*2.-1.;vec2 a=abs(c);float e=pow(pow(a.x,9.)+pow(a.y,9.),1./9.),edge=mix(1.-smoothstep(.955,.985,e),1.,pure);
 // Once through the glass, read straight from the window so the hand-over is exact
 vec2 flat_=(gl_FragCoord.xy/res-.5)*view/size+.5,m=mix(v+c*dot(c,c)*.012*(1.-pure),flat_,pure);
 float wide=ease_(clamp(on*2.4,0.,1.)),tall=ease_(clamp((on-.42)/.58,0.,1.));vec2 u=m;u.y=(m.y-.5)/max(tall,.004)+.5;
 float moving=1.-smoothstep(3.6,4.,roll);u.x+=(h(vec2(floor(v.y*70.),floor(t*24.)))-.5)*.02*moving;
 float f=.0018*(1.-pure)+.004*moving+.02*rush;vec2 d=(m-.5)*f;
 vec3 k=tall>.99?vec3(shown(u+d,m+d).r,shown(u,m).g,shown(u-d,m-d).b):shown(clamp(u,.0,1.),m);
 float old=1.-pure;k*=1.-old*(.17-.17*sin(v.y*170.*6.283));k*=1.+old*(.2-.4*dot(c*.8,c*.8));
 k+=old*.05*h(floor(v*vec2(260.,150.))+floor(t*24.));
 float in_=step(abs(m.y-.5),tall*.5+.004)*step(abs(m.x-.5),wide*.5);
 float hot=1.-ease_(clamp((on-.35)/.65,0.,1.));vec3 beam=vec3(.75,.9,1.)*exp(-abs(m.y-.5)*mix(26.,90.,1.-tall))*smoothstep(wide*.5+.03,wide*.5-.1,abs(m.x-.5))*step(.001,on);
 k=k*in_+beam*hot*1.5+vec3(.55,.7,.9)*hot*in_*.35*step(.001,tall);
 gl_FragColor=vec4(mix(vec3(.012),k,edge),1.);}`.replace(/ease_\(/g, 'smoothstep(0.,1.,');

export function createIntro({ R, S, set, lights, pictures, hues, drawCity, grab }) {
  const cam = new T.PerspectiveCamera(FOV, 1, 0.05, 80);
  const { width: sw, height: sh } = set.screen.geometry.parameters;
  const centre = set.screen.position.clone();
  const uniforms = {
    feed: { value: null },
    tar: { value: new T.Vector4(1, 1, 1, 1) },
    res: { value: new T.Vector2() },
    size: { value: new T.Vector2(sw, sh) },
    view: { value: new T.Vector2() },
    span: { value: new T.Vector2() },
    ar: { value: sw / sh },
  };
  ['t', 'on', 'roll', 'pure', 'rush'].forEach((name) => {
    uniforms[name] = { value: 0 };
  });
  pictures.forEach((_, i) => {
    uniforms[`p${i}`] = { value: null };
    uniforms[`c${i}`] = { value: new T.Vector4(0, 0, 1, 1) };
    uniforms[`h${i}`] = { value: hues[i] };
  });
  const picture = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, toneMapped: false });
  const usual = set.screen.material;

  // A dark room, lit only by the TV itself
  const room = new T.Group();
  const glow = new T.PointLight('#a9c8ff', 0, 14, 1.6);
  glow.position.set(centre.x, centre.y + 0.2, centre.z + 1.7);
  const ground = new T.Mesh(new T.PlaneGeometry(40, 30), new T.MeshStandardMaterial({ color: '#2a2540', roughness: 0.62, metalness: 0.1 }));
  ground.rotation.x = -Math.PI / 2;
  const spill = new T.PointLight('#8f7bff', 0, 12, 1.4);
  spill.position.set(0, 1.4, 4.4);
  // A halo on the wall behind it, so the set stands out as a silhouette
  const wall = new T.Mesh(new T.PlaneGeometry(40, 22), new T.MeshStandardMaterial({ color: '#4a4466', roughness: 0.85 }));
  wall.position.set(0, 9, -4.6);
  const halo = new T.PointLight('#8f7bff', 0, 16, 1.3);
  halo.position.set(0, centre.y + 0.5, -2.6);
  room.add(glow, spill, ground, wall, halo);
  S.add(room);
  const before = { env: S.environmentIntensity, lights: lights.map((l) => l.intensity) };
  const away = S.children.filter((o) => o.isMesh || o.isGroup).filter((o) => o !== room && o !== set.G && o.visible);
  away.forEach((o) => {
    o.visible = false;
  });
  S.environmentIntensity = 0.05;
  lights[0].intensity = 0;
  lights[1].intensity = 0.9;
  set.screen.material = picture;
  set.gl.visible = false; // It would mirror the lights
  set.G.position.set(0, 0, 0);
  set.G.rotation.set(0, 0, 0);
  set.G.scale.setScalar(1);

  let t = 0;
  const from = new T.Vector3();
  const look = new T.Vector3();
  const black = new T.Color('#000');
  const was = new T.Color();
  const size = new T.Vector2();
  const violet = new T.Color('#8f7bff');
  const tint = new T.Color();

  return {
    // Draws one frame; true once the camera is through the screen
    step(dt, W, F) {
      t += dt;
      const aspect = W / F;
      const x = clamp((t - PUSH) / (LAND - PUSH));
      const k = x ** 2.3;
      const pane = Math.min(sh, sw / aspect) * 0.84; // Height of the window when it lands on the glass
      const start = Math.max(6, 5.4 / aspect);
      const high = Math.exp(Math.log(start) * (1 - k) + Math.log(pane) * k);
      const dist = high / (2 * half);
      const swing = (1 - ease(clamp(t / LAND))) * (1 - k);
      from.set(centre.x - swing * dist * 0.3, centre.y + swing * dist * 0.09, centre.z + dist);
      look.set(centre.x, centre.y - 0.12 * (1 - k), centre.z);

      uniforms.t.value = t;
      uniforms.on.value = clamp((t - ON) / 0.5);
      uniforms.roll.value = 4 * (1 - (1 - clamp((t - ROLL) / (PUSH - ROLL + 0.05))) ** 2.6);
      uniforms.pure.value = ease(clamp((x - 0.72) / 0.28));
      uniforms.rush.value = Math.sin(Math.PI * clamp((x - 0.45) / 0.55)) ** 2;
      pictures.forEach((p, i) => {
        uniforms[`p${i}`].value = p.tex;
        uniforms[`c${i}`].value.set(...p.crop);
        uniforms.tar.value.setComponent(i, p.ar);
      });
      uniforms.view.value.set(pane * aspect, pane);

      // The city, drawn wide enough to fill whatever part of the screen is in sight
      const spanX = Math.max(pane * aspect, Math.min(sw, high * aspect * 1.25));
      const spanY = Math.max(pane, Math.min(sh, high * 1.25));
      const [zx, zy] = k >= 1 ? [1, 1] : [spanX / (pane * aspect), spanY / pane];
      uniforms.span.value.set(zx * pane * aspect, zy * pane);
      drawCity(dt, zx, zy, t);
      uniforms.feed.value = grab();
      if (x >= 1) return true;

      R.getDrawingBufferSize(size);
      uniforms.res.value.copy(size);
      const lit = uniforms.on.value;
      const flash = Math.exp(-(((t - ON - 0.3) * 6) ** 2));
      const passing = hues[Math.min(3, Math.floor(uniforms.roll.value))];
      tint.setRGB(passing.x, passing.y, passing.z).lerp(violet, clamp(uniforms.roll.value - 3));
      glow.color.lerp(tint, 0.2);
      spill.color.copy(glow.color);
      halo.color.copy(glow.color);
      glow.intensity = lit * 9 + flash * 12;
      spill.intensity = lit * 16 + flash * 14;
      halo.intensity = lit * 26 + flash * 30;
      cam.aspect = aspect;
      cam.position.copy(from);
      cam.lookAt(look);
      cam.updateProjectionMatrix();
      R.getClearColor(was);
      const alpha = R.getClearAlpha();
      R.setClearColor(black, 1);
      R.clear();
      R.render(S, cam);
      R.setClearColor(was, alpha);
      return false;
    },
    // When the city should start to rise, so it is still building as the camera arrives
    rising: () => t > PUSH - 0.35,
    end() {
      S.remove(room);
      [ground, wall].forEach((o) => {
        o.geometry.dispose();
        o.material.dispose();
      });
      picture.dispose();
      away.forEach((o) => {
        o.visible = true;
      });
      S.environmentIntensity = before.env;
      lights.forEach((l, i) => {
        l.intensity = before.lights[i];
      });
      set.screen.material = usual;
      set.gl.visible = true;
    },
  };
}
