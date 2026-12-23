import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// The first thing a new visitor sees: a computer in a dark room lights up with the home page
// on it, and the camera moves straight in until that screen is their own. The city is the real
// one, and the page's buttons are the real ones too, scaled to sit on the monitor.
const ON = 0.5; // The screen lights up
const PUSH = 1.5; // The camera sets off
const LAND = 3; // The page fills the window
const FOV = 28;
const half = Math.tan((FOV * Math.PI) / 360);
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10);

const vertexShader = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const fragmentShader = `precision highp float;varying vec2 v;uniform sampler2D feed;uniform vec2 size,span;uniform float on,old;
void main(){vec2 u=(v-.5)*size/span+.5,d=fwidth(u)*.25;
 vec3 k=(texture2D(feed,u+d).rgb+texture2D(feed,u-d).rgb+texture2D(feed,u+vec2(d.x,-d.y)).rgb+texture2D(feed,u+vec2(-d.x,d.y)).rgb)*.25;
 // It opens from a bright line, a little too bright at first
 float wide=smoothstep(0.,.35,on),tall=smoothstep(.25,.8,on);vec2 a=abs(v-.5);
 float in_=step(a.x,wide*.5)*step(a.y,max(tall*.5,.003))*step(.001,on),hot=1.-smoothstep(.3,1.,on);
 k=k*(1.+hot*1.6)+vec3(.62,.72,1.)*hot*(.3+.7*exp(-a.y*14.));
 vec2 c=v*2.-1.;k*=1.-old*(.05-.05*sin(v.y*240.*6.283))-old*.16*dot(c,c)*.5;
 // Black glass, faintly lit by the room
 vec3 glass=vec3(.012,.011,.02)+.012*smoothstep(.5,1.4,v.x+v.y);
 gl_FragColor=vec4(mix(glass,k,in_),1.);}`;

export function createIntro({ R, environment, ui, W, H }) {
  const aspect = W / H;
  // The screen is one unit tall and wide enough for the whole page. On phones it is still a
  // computer, with the page in the middle and more of the city either side.
  const wide = Math.max(aspect, 1.6);
  const S = new T.Scene();
  const cam = new T.PerspectiveCamera(FOV, aspect, 0.05, 60);
  S.environment = environment;
  S.environmentIntensity = 0.035;
  S.background = new T.Color('#010103');
  const uniforms = {
    feed: { value: null },
    size: { value: new T.Vector2(wide, 1) },
    span: { value: new T.Vector2(1, 1) },
    on: { value: 0 },
    old: { value: 1 },
  };
  const mesh = (geometry, material, x, y, z) => {
    const o = new T.Mesh(geometry, material);
    o.position.set(x, y, z);
    S.add(o);
    return o;
  };
  const plastic = new T.MeshPhysicalMaterial({ color: '#23202c', roughness: 0.42, clearcoat: 0.4 });
  const dark = new T.MeshStandardMaterial({ color: '#17151f', roughness: 0.6 });

  mesh(new T.PlaneGeometry(wide, 1), new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, toneMapped: false }), 0, 0, 0);
  // The frame, with a deeper edge along the bottom
  const rim = 0.032;
  const chin = 0.085;
  const outline = (path, x, y, w, h, r) => {
    path.moveTo(x + r, y);
    path.lineTo(x + w - r, y);
    path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r);
    path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h);
    path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r);
    path.quadraticCurveTo(x, y, x + r, y);
    return path;
  };
  const frame = outline(new T.Shape(), -wide / 2 - rim, -0.5 - chin, wide + rim * 2, 1 + rim + chin, 0.045);
  frame.holes.push(outline(new T.Path(), -wide / 2, -0.5, wide, 1, 0.006));
  mesh(
    new T.ExtrudeGeometry(frame, { depth: 0.03, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 3, curveSegments: 10 }),
    plastic,
    0,
    0,
    -0.022,
  );
  mesh(new RoundedBoxGeometry(wide + rim, 1 + chin, 0.07, 3, 0.03), dark, 0, -chin / 2 + rim / 2, -0.065);
  // The stand, the desk and a keyboard
  const desk = -0.5 - chin - 0.17;
  mesh(new RoundedBoxGeometry(0.2, 0.34, 0.05, 3, 0.02), plastic, 0, desk + 0.16, -0.1);
  mesh(new RoundedBoxGeometry(0.62, 0.022, 0.34, 3, 0.01), plastic, 0, desk + 0.011, 0);
  const top = mesh(
    new T.PlaneGeometry(14, 5),
    new T.MeshStandardMaterial({ color: '#2b263b', roughness: 0.85 }),
    0,
    desk,
    0.4,
  );
  top.rotation.x = -Math.PI / 2;
  mesh(new T.PlaneGeometry(20, 12), new T.MeshStandardMaterial({ color: '#4a4466', roughness: 0.9 }), 0, 1, -1.5);
  mesh(new RoundedBoxGeometry(1.02, 0.025, 0.34, 3, 0.012), dark, 0, desk + 0.013, 0.52);
  const keys = new T.InstancedMesh(new RoundedBoxGeometry(0.055, 0.022, 0.052, 2, 0.008), plastic, 75);
  const spot = new T.Matrix4();
  for (let i = 0; i < 75; i++)
    keys.setMatrixAt(i, spot.makeTranslation(((i % 15) - 7) * 0.065, desk + 0.034, 0.4 + Math.floor(i / 15) * 0.061));
  S.add(keys);
  const lamp = new T.MeshBasicMaterial({ color: '#ff5a2a', toneMapped: false });
  mesh(new T.CircleGeometry(0.009, 20), lamp, 0, -0.5 - chin / 2, 0.016);

  // Everything in the room is lit by the screen
  const light = (color, reach, x, y, z) => {
    const l = new T.PointLight(color, 0, reach, 1.5);
    l.position.set(x, y, z);
    S.add(l);
    return l;
  };
  const glow = light('#cdbcff', 7, 0, 0.1, 0.75);
  const halo = light('#c79bff', 7, 0, 0.35, -0.75);

  const start = Math.max(1 / 0.56, wide / (aspect * 0.86)); // How much is in view, in screen heights
  let t = 0;
  let high = start;
  let size = [1, 1];
  const show = () => {
    ui.style.transform = `scale(${1 / high})`;
    ui.style.opacity = clamp((t - ON - 0.3) / 0.35);
  };
  show();

  return {
    // Moves on, and says how much wider than the window the city must be drawn to fill the screen
    plan(dt) {
      t += dt;
      high = start ** (1 - ease(clamp((t - PUSH) / (LAND - PUSH))));
      size = [Math.max(1, Math.min(wide, high * aspect * 1.1) / aspect), 1];
      return size;
    },
    // Puts what was just drawn on the monitor. True once the camera has arrived.
    draw(feed) {
      show();
      if (t >= LAND) return true;
      uniforms.feed.value = feed;
      uniforms.span.value.set(size[0] * aspect, size[1]);
      uniforms.on.value = clamp((t - ON) / 0.6);
      uniforms.old.value = clamp((high - 1) / (start - 1));
      lamp.color.set(t > ON ? '#6dffb0' : '#ff5a2a');
      const lit = uniforms.on.value + 0.9 * Math.exp(-(((t - ON - 0.25) * 6) ** 2));
      glow.intensity = lit * 1.1;
      halo.intensity = lit * 2.1;
      cam.position.set(0, 0, high / (2 * half));
      R.clear();
      R.render(S, cam);
      return false;
    },
    // The city builds itself as the screen comes on
    rising: () => t > ON + 0.1,
    end() {
      ui.style.transform = ui.style.opacity = '';
      S.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      keys.dispose();
    },
  };
}
