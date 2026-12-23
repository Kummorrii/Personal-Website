import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Gamay ("small" in Cebuano), the little robot who shows visitors around. It is drawn wherever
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

  // Boots
  const feet = [-1, 1].map((side) => {
    const foot = new T.Group();
    foot.position.set(side * 0.24, 0, 0);
    add(foot, new T.CylinderGeometry(0.09, 0.09, 0.3, 14), steel, 0, 0.3, 0);
    add(foot, box(0.34, 0.24, 0.46, 0.1), ink, 0, 0.12, 0.06);
    robot.add(foot);
    return foot;
  });
  // A stubby jacket with a zip and a pocket
  add(body, box(0.86, 0.66, 0.62, 0.2), orange, 0, 0.7, 0);
  add(body, box(0.7, 0.16, 0.66, 0.07), ink, 0, 0.44, 0);
  add(body, box(0.045, 0.42, 0.05, 0.02), steel, 0, 0.72, 0.3);
  add(body, box(0.2, 0.13, 0.05, 0.03), yellow, 0.23, 0.76, 0.3);
  const arms = [-1, 1].map((side) => {
    const arm = new T.Group();
    arm.position.set(side * 0.47, 0.88, 0);
    add(arm, new T.CapsuleGeometry(0.1, 0.22, 6, 14), orange, 0, -0.16, 0);
    add(arm, new T.SphereGeometry(0.13, 18, 14), ink, 0, -0.36, 0);
    body.add(arm);
    return arm;
  });
  // An old monitor for a head, with a dial on one side
  head.position.y = 1.02;
  add(head, box(1.34, 1.02, 0.86, 0.2), cream, 0, 0.5, 0);
  add(head, box(0.96, 0.74, 0.3, 0.14), ink, 0, 0.5, -0.42);
  add(head, box(1.12, 0.8, 0.1, 0.16), ink, 0, 0.52, 0.41);
  const dial = add(head, new T.CylinderGeometry(0.2, 0.22, 0.14, 26), yellow, 0.72, 0.5, 0);
  dial.rotation.z = -Math.PI / 2;
  add(head, new T.CylinderGeometry(0.2, 0.22, 0.12, 26), ink, -0.71, 0.5, 0).rotation.z = Math.PI / 2;
  // One bent aerial
  const aerial = new T.Group();
  aerial.position.set(-0.3, 0.98, 0);
  const wire = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(-0.05, 0.16, 0),
    new T.Vector3(-0.2, 0.22, 0),
    new T.Vector3(-0.2, 0.36, 0),
  ]);
  add(aerial, new T.TubeGeometry(wire, 24, 0.028, 8), steel);
  add(aerial, new T.SphereGeometry(0.085, 18, 14), orange, -0.2, 0.4, 0);
  head.add(aerial);
  // A power cord for a tail
  const tail = new T.Group();
  tail.position.set(0.1, 0.5, -0.3);
  const cord = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(0.35, -0.12, -0.18),
    new T.Vector3(0.72, 0.02, -0.1),
    new T.Vector3(0.8, 0.34, -0.05),
  ]);
  add(tail, new T.TubeGeometry(cord, 32, 0.045, 8), ink);
  add(tail, box(0.2, 0.2, 0.14, 0.05), yellow, 0.81, 0.42, -0.05);
  [-1, 1].forEach((side) => add(tail, box(0.035, 0.14, 0.03, 0.01), steel, 0.81 + side * 0.05, 0.58, -0.05));
  body.add(tail);

  // The face is a little screen
  const face = document.createElement('canvas');
  face.width = 280;
  face.height = 200;
  const pen = face.getContext('2d');
  const picture = new T.CanvasTexture(face);
  picture.colorSpace = T.SRGBColorSpace;
  picture.anisotropy = 4;
  add(head, new T.PlaneGeometry(1.0, 0.7), new T.MeshBasicMaterial({ map: picture, toneMapped: false }), 0, 0.52, 0.466);
  let drawn = '';
  function draw(eyes, mouth) {
    if (drawn === eyes + mouth) return;
    drawn = eyes + mouth;
    pen.fillStyle = '#12101c';
    pen.fillRect(0, 0, 280, 200);
    pen.strokeStyle = pen.fillStyle = '#5cf5ff';
    pen.lineWidth = 15;
    pen.lineCap = pen.lineJoin = 'round';
    [82, 198].forEach((x) => {
      pen.beginPath();
      if (eyes === 'open') pen.roundRect(x - 17, 46, 34, 62, 17);
      if (eyes === 'shut') pen.roundRect(x - 24, 78, 48, 12, 6);
      if (eyes === 'open' || eyes === 'shut') pen.fill();
      if (eyes === 'happy') {
        pen.moveTo(x - 25, 94);
        pen.quadraticCurveTo(x, 40, x + 25, 94);
        pen.stroke();
      }
      if (eyes === 'dizzy') {
        pen.moveTo(x - 20, 58);
        pen.lineTo(x + 20, 98);
        pen.moveTo(x + 20, 58);
        pen.lineTo(x - 20, 98);
        pen.stroke();
      }
    });
    pen.lineWidth = 11;
    pen.beginPath();
    if (mouth === 'smile') {
      pen.moveTo(118, 134);
      pen.quadraticCurveTo(140, 156, 162, 134);
      pen.stroke();
    } else {
      pen.ellipse(140, 143, 19, mouth === 'wide' ? 19 : 9, 0, 0, 7);
      pen.fill();
    }
    // Scan lines
    pen.fillStyle = '#12101c55';
    for (let y = 0; y < 200; y += 8) pen.fillRect(0, y, 280, 3);
    picture.needsUpdate = true;
  }
  draw('open', 'smile');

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
  let lastX = null;
  let speed = 0;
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
      lastX = null;
    },
    step(dt, { W, F, pointer, kick, hidden }) {
      const r = spot.getBoundingClientRect();
      if (hidden || !r.width || !r.height) {
        lastX = null;
        return;
      }
      time += dt;
      const e = (rate) => 1 - Math.exp(-dt * rate);
      const cx = r.left + r.width / 2;
      speed += ((lastX === null ? 0 : (cx - lastX) / Math.max(dt, 0.001)) - speed) * e(10);
      lastX = cx;
      const walking = Math.abs(speed) > 12 && !still;

      fall -= GRAVITY * dt;
      y += fall * dt;
      if (y <= 0) {
        if (fall < -3) squash = Math.min(0.32, -fall * 0.03);
        y = 0;
        fall = walking ? 2.5 : 0;
      }
      squash *= Math.exp(-dt * 9);
      spin *= Math.exp(-dt * 5);
      moodFor = Math.max(0, moodFor - dt);
      if (!moodFor) mood = '';

      // Look towards the pointer, or the way it is walking
      const px = still ? 0 : (pointer[0] - cx) / W;
      const py = still ? 0 : (pointer[1] - r.top) / F;
      const aim = walking ? Math.sign(speed) * 0.95 : Math.max(-0.7, Math.min(0.7, px * 1.6));
      turn += (aim - turn) * e(7);
      nod += ((walking ? 0 : Math.max(-0.28, Math.min(0.2, py * 0.6))) - nod) * e(7);

      const breath = still ? 0 : Math.sin(time * 2.6) * 0.012;
      const s = 1 - squash - kick * 0.07 + breath + Math.min(0.12, Math.abs(fall) * 0.012);
      robot.position.y = y;
      robot.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      robot.rotation.set(0.1, turn * 0.55 + spin, walking ? -Math.sign(speed) * 0.07 : 0);
      head.rotation.set(nod, turn * 0.45, still ? 0 : Math.sin(time * 1.3) * 0.035 + (mood === 'dizzy' ? Math.sin(time * 9) * 0.16 : 0));
      const air = Math.min(1, y * 1.4);
      const wave = mood === 'talk' || mood === 'happy';
      arms[0].rotation.z = -0.25 - air * 1.5 + breath * 4;
      arms[1].rotation.z = 0.25 + air * 1.5 + (wave && !still ? 1.9 + Math.sin(time * 13) * 0.35 : wave ? 1.9 : 0);
      feet.forEach((foot, i) => {
        foot.rotation.x = air * (i ? 0.5 : -0.4);
      });
      aerial.rotation.z = still ? 0 : Math.sin(time * 5) * 0.05 + fall * 0.03 - speed * 0.0006;
      tail.rotation.y = still ? 0 : Math.sin(time * 2.1) * 0.22;
      dial.rotation.x = time * (kick ? 1.6 : 0.4);
      shadow.scale.setScalar(Math.max(0.35, 1 - y * 0.22));

      blink -= dt;
      if (blink < -0.13) blink = 1.8 + Math.random() * 3;
      const talking = mood === 'talk' && !still;
      draw(
        mood === 'dizzy' ? 'dizzy' : mood === 'happy' ? 'happy' : blink < 0 && !still ? 'shut' : 'open',
        mood === 'dizzy' ? 'wide' : talking ? (Math.floor(time * 9) % 2 ? 'wide' : 'small') : 'smile',
      );

      // Draw into a patch around the button, with headroom for jumps
      const unit = r.height / TALL;
      const w = r.width * 2;
      const h = r.height * 2.4;
      const base = r.height * 0.14;
      cam.aspect = w / h;
      const view = h / unit;
      const far = view / (2 * Math.tan((8 * Math.PI) / 180));
      const middle = (h / 2 - base) / unit;
      cam.position.set(0, middle, far);
      cam.lookAt(0, middle, 0);
      cam.updateProjectionMatrix();
      R.setViewport(cx - w / 2, F - r.bottom - base, w, h);
      R.clearDepth();
      R.render(scene, cam);
      R.setViewport(0, 0, W, F);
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
