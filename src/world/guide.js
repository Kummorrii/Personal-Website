import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Gamay ("small" in Cebuano), a fan-made Bangboo who shows visitors around. Bangboo are from
// Zenless Zone Zero by HoYoverse; this one is an original design, not one from the game. It is drawn wherever
// its button sits on the page, so the page's layout decides where it stands.
const TALL = 2.45; // Its height, which fills the button
const GRAVITY = 17;

export function createGuide({ R, spot, environment, still }) {
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(16, 1, 1, 80);
  scene.environment = environment;
  scene.environmentIntensity = 0.7;
  const sun = new T.DirectionalLight('#fff4dc', 2.6);
  sun.position.set(-3, 6, 6);
  const back = new T.DirectionalLight('#a48bff', 2.4);
  back.position.set(4, 3, -5);
  scene.add(sun, back);

  const paint = (color, roughness = 0.38) => new T.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const cream = paint('#f7f1e3');
  const orange = paint('#ff6a1f');
  const ink = paint('#1c1924', 0.5);
  const yellow = paint('#f5dc0a');
  const steel = new T.MeshStandardMaterial({ color: '#d9d9df', metalness: 1, roughness: 0.25 });
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geometry, material);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 5, r);

  const robot = new T.Group();
  const body = new T.Group();
  const head = new T.Group();
  robot.add(body);
  body.add(head);
  scene.add(robot);

  // Stubby feet
  const feet = [-1, 1].map((side) => {
    const foot = new T.Group();
    foot.position.set(side * 0.27, 0, 0.02);
    add(foot, new T.SphereGeometry(0.2, 24, 18), ink, 0, 0.13, 0.05).scale.set(1, 0.68, 1.3);
    robot.add(foot);
    return foot;
  });
  // One round body that is mostly face
  const EGG = [0.76, 0.71, 0.66];
  const middle = 0.72;
  head.position.y = 0.12;
  add(head, new T.SphereGeometry(1, 56, 40), cream, 0, middle, 0).scale.set(...EGG);
  // An orange hoodie on the lower half, with a zip, a pocket and a round tail
  add(head, new T.SphereGeometry(1, 56, 20, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), orange, 0, middle, 0).scale.set(
    EGG[0] * 1.04,
    EGG[1] * 1.04,
    EGG[2] * 1.04,
  );
  const collar = add(head, new T.TorusGeometry(0.725, 0.06, 14, 56), ink, 0, middle - 0.27, 0);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1, EGG[2] / EGG[0], 1);
  add(head, box(0.2, 0.15, 0.07, 0.03), yellow, 0.27, 0.27, 0.51).rotation.set(0.5, 0.35, 0);
  add(head, box(0.045, 0.26, 0.06, 0.02), steel, 0, 0.29, 0.555).rotation.x = 0.55;
  add(head, new T.SphereGeometry(0.17, 20, 16), cream, 0, 0.42, -0.66);
  body.add(head);
  const arms = [-1, 1].map((side) => {
    const arm = new T.Group();
    arm.position.set(side * 0.7, 0.58, 0.06);
    add(arm, new T.CapsuleGeometry(0.095, 0.14, 6, 14), orange, 0, -0.1, 0);
    add(arm, new T.SphereGeometry(0.12, 18, 14), cream, 0, -0.25, 0);
    body.add(arm);
    return arm;
  });
  // Long bunny ears. The right one flops over halfway.
  const lobe = (parent, length, y) => {
    add(parent, new T.CapsuleGeometry(0.155, length, 10, 24), cream, 0, y, 0).scale.z = 0.62;
    add(parent, new T.CapsuleGeometry(0.085, length, 8, 20), orange, 0, y, 0.055).scale.z = 0.62;
  };
  const tip = new T.Group();
  const ears = [-1, 1].map((side) => {
    const ear = new T.Group();
    ear.position.set(side * 0.33, middle + 0.56, 0);
    if (side < 0) lobe(ear, 0.52, 0.34);
    else {
      lobe(ear, 0.2, 0.2);
      tip.position.set(0, 0.34, 0);
      lobe(tip, 0.24, 0.16);
      ear.add(tip);
    }
    // A metal ring where the ear joins
    const ring = add(ear, new T.TorusGeometry(0.15, 0.035, 10, 28), steel, 0, 0.07, 0);
    ring.rotation.x = Math.PI / 2;
    ring.scale.y = 0.72;
    head.add(ear);
    return ear;
  });

  // The face is a little screen, curved to fit the body
  const face = document.createElement('canvas');
  face.width = 320;
  face.height = 200;
  const pen = face.getContext('2d');
  const picture = new T.CanvasTexture(face);
  picture.colorSpace = T.SRGBColorSpace;
  picture.anisotropy = 4;
  const screen = add(
    head,
    new T.SphereGeometry(1, 40, 28, Math.PI / 2 - 0.88, 1.76, Math.PI * 0.29, Math.PI * 0.31),
    new T.MeshBasicMaterial({ map: picture, transparent: true, toneMapped: false }),
    0,
    middle,
    0,
  );
  screen.scale.set(EGG[0] * 1.02, EGG[1] * 1.02, EGG[2] * 1.02);
  let drawn = '';
  function draw(eyes) {
    if (drawn === eyes) return;
    drawn = eyes;
    pen.clearRect(0, 0, 320, 200);
    pen.fillStyle = '#12101c';
    pen.beginPath();
    pen.roundRect(4, 4, 312, 192, 92);
    pen.fill();
    pen.strokeStyle = pen.fillStyle = '#c4ff4d';
    pen.lineWidth = 17;
    pen.lineCap = pen.lineJoin = 'round';
    [94, 226].forEach((x) => {
      pen.beginPath();
      if (eyes === 'open' || eyes === 'talk') {
        const tall = eyes === 'open' ? 46 : 33;
        pen.ellipse(x, 100, 35, tall, 0, 0, 7);
        pen.fill();
        pen.fillStyle = '#12101c';
        pen.beginPath();
        pen.ellipse(x, 102, 17, tall - 20, 0, 0, 7);
        pen.fill();
        pen.fillStyle = '#c4ff4d';
        pen.beginPath();
        pen.arc(x + 7, 93, 6, 0, 7);
        pen.fill();
      }
      if (eyes === 'shut') {
        pen.roundRect(x - 34, 95, 68, 14, 7);
        pen.fill();
      }
      if (eyes === 'happy') {
        pen.moveTo(x - 32, 118);
        pen.quadraticCurveTo(x, 50, x + 32, 118);
        pen.stroke();
      }
      if (eyes === 'dizzy') {
        pen.moveTo(x - 25, 76);
        pen.lineTo(x + 25, 126);
        pen.moveTo(x + 25, 76);
        pen.lineTo(x - 25, 126);
        pen.stroke();
      }
    });
    picture.needsUpdate = true;
  }
  draw('open');

  // A soft shadow, so it stands on something
  const blob = document.createElement('canvas');
  blob.width = blob.height = 64;
  const ctx = blob.getContext('2d');
  const fade = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, '#000000b0');
  fade.addColorStop(1, '#00000000');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.9, 0.9),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(blob), transparent: true, depthWrite: false, toneMapped: false }),
  );
  shadow.rotation.x = -Math.PI / 2 + 0.35;
  shadow.position.y = 0.01;
  scene.add(shadow);

  let time = 0;
  let y = still ? 0 : 5; // It drops in
  let fall = 0;
  let squash = 0;
  let spin = 0;
  let turn = 0;
  let nod = 0;
  let last = null; // Where its feet were
  let speed = 0; // Across and down the screen, in pixels a second
  let climb = 0;
  let stride = 0;
  let walk = 0; // 1 while walking, eased
  let mood = '';
  let moodFor = 0;
  let blink = 2;

  return {
    // 'talk', 'happy' or 'dizzy'
    react(next) {
      mood = next;
      moodFor = next === 'dizzy' ? 2.6 : 1.7;
      if (still) return;
      if (next !== 'talk' && y < 0.05) {
        fall = next === 'dizzy' ? 6.5 : 5.2;
        spin = Math.PI * 2 * (next === 'dizzy' ? 2 : 1);
      } else if (y < 0.05) fall = 2.6;
    },
    // Falls in again, after a change of page
    drop() {
      if (still) return;
      y = 4.2;
      fall = 0;
      last = null;
    },
    step(dt, { W, H, pointer, kick, hidden }) {
      const r = spot.getBoundingClientRect();
      if (hidden || !r.width || !r.height) {
        last = null;
        return;
      }
      time += dt;
      const e = (rate) => 1 - Math.exp(-dt * rate);
      const cx = r.left + r.width / 2;
      const [mx, my] = last ? [cx - last[0], r.bottom - last[1]] : [0, 0];
      const carried = Math.hypot(mx, my) > 40; // Put somewhere else, not walking there
      speed += ((carried ? 0 : mx / Math.max(dt, 0.001)) - speed) * e(10);
      climb += ((carried ? 0 : my / Math.max(dt, 0.001)) - climb) * e(10);
      last = [cx, r.bottom];
      const pace = Math.hypot(speed, climb);
      const walking = pace > 10 && !still;
      walk += ((walking ? 1 : 0) - walk) * e(9);
      stride += (Math.min(pace, 160) / (r.height / TALL)) * dt * 5.2;

      fall -= GRAVITY * dt;
      y += fall * dt;
      if (y <= 0) {
        if (fall < -3) squash = Math.min(0.32, -fall * 0.03);
        y = 0;
        fall = 0;
      }
      squash *= Math.exp(-dt * 9);
      spin *= Math.exp(-dt * 5);
      moodFor = Math.max(0, moodFor - dt);
      if (!moodFor) mood = '';

      // Look towards the pointer, or the way it is walking
      const px = still ? 0 : (pointer[0] - cx) / W;
      const py = still ? 0 : (pointer[1] - r.top) / H;
      const aim = walking ? Math.sign(speed) * (1.2 - (climb / pace) * 0.5) : Math.max(-0.7, Math.min(0.7, px * 1.6));
      turn += (aim - turn) * e(7);
      nod += ((walking ? 0 : Math.max(-0.28, Math.min(0.2, py * 0.6))) - nod) * e(7);

      const breath = still ? 0 : Math.sin(time * 2.6) * 0.012;
      const s = 1 - squash - kick * 0.07 + breath + Math.min(0.12, Math.abs(fall) * 0.012);
      const step = Math.sin(stride) * walk;
      robot.position.y = y + Math.abs(step) * 0.09;
      robot.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      robot.rotation.set(0.1, turn * 0.55 + spin, step * 0.11);
      head.rotation.set(nod, turn * 0.45, still ? 0 : Math.sin(time * 1.3) * 0.035 + (mood === 'dizzy' ? Math.sin(time * 9) * 0.16 : 0));
      const air = Math.min(1, y * 1.4);
      arms[0].rotation.x = step * 0.8;
      arms[1].rotation.x = -step * 0.8;
      const wave = mood === 'talk' || mood === 'happy';
      arms[0].rotation.z = -0.25 - air * 1.5 + breath * 4;
      arms[1].rotation.z = 0.25 + air * 1.5 + (wave && !still ? 1.9 + Math.sin(time * 13) * 0.35 : wave ? 1.9 : 0);
      feet.forEach((foot, i) => {
        const lift = Math.sin(stride + (i ? Math.PI : 0)) * walk;
        foot.position.y = Math.max(0, lift) * 0.13;
        foot.position.z = 0.02 + Math.cos(stride + (i ? Math.PI : 0)) * walk * 0.17;
        foot.rotation.x = air * (i ? 0.5 : -0.4) - lift * 0.3;
      });
      // Ears lag behind every jump, step and turn
      const sway = still ? 0 : Math.sin(time * 2.3) * 0.045 - speed * 0.0007;
      const flap = Math.max(-0.5, Math.min(0.7, -fall * 0.07));
      ears[0].rotation.z = 0.13 + sway + flap * 0.6;
      ears[1].rotation.z = -0.2 + sway - flap * 0.6;
      ears[0].rotation.x = ears[1].rotation.x = -0.08 - squash * 1.2 - kick * 0.15;
      tip.rotation.z = -1.25 + flap + sway * 2 + (mood === 'happy' && !still ? 0.7 : 0);
      shadow.scale.setScalar(Math.max(0.35, 1 - y * 0.22));

      blink -= dt;
      if (blink < -0.13) blink = 1.8 + Math.random() * 3;
      const talking = mood === 'talk' && !still;
      const eyes = talking && Math.floor(time * 8) % 2 ? 'talk' : blink < 0 && !still ? 'shut' : 'open';
      draw(mood === 'dizzy' || mood === 'happy' ? mood : eyes);

      // Draw into a patch around the button, with headroom for jumps
      const unit = r.height / TALL;
      const w = r.width * 2;
      const h = r.height * 2.4;
      const base = r.height * 0.14;
      cam.aspect = w / h;
      const view = h / unit;
      const far = view / (2 * Math.tan((8 * Math.PI) / 180));
      const centre = (h / 2 - base) / unit;
      cam.position.set(0, centre, far);
      cam.lookAt(0, centre, 0);
      cam.updateProjectionMatrix();
      R.setViewport(cx - w / 2, H - r.bottom - base, w, h);
      R.clearDepth();
      R.render(scene, cam);
      R.setViewport(0, 0, W, H);
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
    },
  };
}
