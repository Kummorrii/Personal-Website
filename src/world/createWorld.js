import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HOLLOWS, ROOM, TVS, pages, tvPhotos } from '../content';
import { drawChannel } from './channel';
import { diveShader, glitchShader } from './dives';
import { createGuide } from './guide';
import { createIntro } from './intro';

const small = () => window.innerWidth <= 820;
const roomTextTop = () => document.querySelector('.copy.home')?.offsetTop ?? window.innerHeight * 0.75;

// The whole 3D side of the site: the block city with its hollows, the view inside a hollow,
// and the TV room. React decides which page is open; this draws it and reports what was
// hovered or clicked.
//   setPage(page)    move to a page
//   setStrip(px)     make room for the 60% Daily player: a strip above the dock on phones, a corner elsewhere
//   react(mood)      make the robot guide 'talk', 'happy' or 'dizzy'. It stands where robot, its button, is
//   skipIntro()      cut the opening shot short
//   dive(page, done) fly the camera into a hollow, then call done()
//   hover(index)     light up a hollow, or -1 for none
//   turn(hint)       turn the open TV's knob and show a hint beside the pointer
//   channel(state)   show the hidden channel ({ pull: page or null }), or null for normal TV
// With intro set, it opens on a TV in a dark room; onIntro('start') then onIntro('arrive') report it.
// beat() gives the music's position in beats, or null when it isn't playing.
export function createWorld({ host, tag, robot, plates, page, still, onPick, onHover, onTurn, beat, intro: opening, onIntro, onFail }) {
  const canvas = document.createElement('canvas'),
    stop = new AbortController(),
    { signal } = stop;
  let gone = false,
    frame = 0,
    hov = -1,
    hh = -1,
    moved = false,
    trans = null,
    landed = false;
  const kind = (i = page) => pages[i].kind;
  const inTvs = (k) => k === 'room' || k === 'tv';
  // base: what is drawn behind the TVs. hole: how far the wipe to the TV room has opened (0-1).
  // dive: how far the camera is into a hollow (0-1). rush: speed left over after landing.
  let hole = 0,
    base = 'city',
    dive = 0,
    diveI = 0,
    rush = 0;
  // ---------- 3D scene ----------
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.05;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 0.4, 120);
  S.environment = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.03).texture;
  S.environmentIntensity = 0.55;
  const key = new T.DirectionalLight('#fff4dc', 3.1);
  key.position.set(-5, 11, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -3, near: 1, far: 32 });
  key.shadow.radius = 7;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  S.add(key);
  const rim = new T.DirectionalLight('#9fc4ff', 1.3);
  rim.position.set(9, 5, -4);
  S.add(rim);
  const floor = new T.Mesh(new T.PlaneGeometry(90, 40), new T.ShadowMaterial({ opacity: 0.42 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.material.depthWrite = false;
  S.add(floor);
  const plastic = (c, r = 0.42) => new T.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  const black = plastic('#0c0b0b', 0.3),
    dark = plastic('#1d1a19', 0.5),
    chrome = new T.MeshStandardMaterial({ color: '#d9d9d9', metalness: 1, roughness: 0.22 });
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    p && p.add(o);
    return o;
  };
  const vs = `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const fs = `precision highp float;varying vec2 v;uniform sampler2D tex;uniform vec4 crop;uniform float t,stat,ar,tar,lines,lit;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
vec3 g(vec2 u){vec2 q=u-.5;float ca=crop.z*tar/crop.w;q*=ca>ar?vec2(ar/ca,1.):vec2(1.,ca/ar);q*=.955+.025*sin(t*.23);q+=vec2(sin(t*.17),cos(t*.21))*.008;q+=.5;return texture2D(tex,vec2(crop.x+q.x*crop.z,1.-crop.y-crop.w+q.y*crop.w)).rgb;}
void main(){vec2 c=v*2.-1.;vec2 a=abs(c);float e=pow(pow(a.x,9.)+pow(a.y,9.),1./9.);float m=1.-smoothstep(.955,.985,e);
 vec2 u=v+c*dot(c,c)*.012;float j=(h(vec2(floor(u.y*90.),floor(t*24.)))-.5)*stat*.18;u.x+=j;
 float f=.0016+.007*stat;vec3 k=vec3(g(u+vec2(f,0.)).r,g(u).g,g(u-vec2(f,0.)).b);
 k=mix(k,vec3(h(floor(u*vec2(150.*ar,150.))+floor(t*30.))),clamp(stat*.95,0.,.95));
 k*=.86+.14*sin(u.y*lines*6.283);k*=1.+.05*smoothstep(.12,0.,abs(fract(u.y+t*.09)-.5));
 k*=1.22-.42*dot(c*.8,c*.8);k=k*lit+.012;gl_FragColor=vec4(mix(vec3(.018),k,m),1.);}`;
  const blank = new T.DataTexture(new Uint8Array([20, 18, 26, 255]), 1, 1);
  blank.needsUpdate = true;
  const loader = new T.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const img = (u, crop) => {
    const s = { tex: blank, crop, ar: 1 };
    loader.load(
      u,
      (x) => {
        x.colorSpace = T.NoColorSpace;
        x.anisotropy = 8;
        s.tex = x;
        s.ar = x.image.width / x.image.height;
      },
      undefined,
      () => {},
    );
    return s;
  };
  const tex2d = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const x = new T.CanvasTexture(c);
    x.anisotropy = 8;
    return x;
  };
  const scr = (bg, f, w = 960, h = 660) => {
    const x = tex2d(w, h, (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.textBaseline = 'middle';
      f(c, W, H);
    });
    x.colorSpace = T.NoColorSpace;
    return { tex: x, crop: [0, 0, 1, 1], ar: w / h };
  };
  const slides = [
    [img(tvPhotos.me[0], [0.02, 0, 0.96, 1])],
    tvPhotos.hackathon.map((u) => img(u, [0, 0, 1, 1])),
    [{ tex: blank, crop: [0, 0, 1, 1], ar: 1 }],
    [{ tex: blank, crop: [0, 0, 1, 1], ar: 1 }],
    [{ tex: blank, crop: [0, 0, 1, 1], ar: 1 }],
  ];
  const fill = (c, s, x, y, z, k) => {
    c.font = `900 ${z}px Anybody`;
    c.fillStyle = k;
    c.fillText(s, x, y);
  };
  (async () => {
    try {
      await document.fonts.load('900 76px Anybody');
    } catch {
      /* the fallback font is fine */
    }
    slides[2] = [
      scr('#1a1722', (c) => {
        c.fillStyle = '#e3231d';
        c.fillRect(0, 0, 960, 128);
        fill(c, 'What I use', 54, 74, 76, '#fff');
        [
          ['React', '#7fdcff'],
          ['Python', '#ffd84a'],
          ['Three.js', '#ff9dc4'],
          ['Godot', '#7fb8ff'],
          ['TypeScript', '#8fa8ff'],
          ['Figma', '#ff9a5e'],
          ['C', '#c9c4dc'],
          ['Linux', '#8ff0c0'],
        ].forEach(([n, k], i) => fill(c, n, 54 + (i % 2) * 450, 210 + (i >> 1) * 112, i === 4 ? 60 : 66, k));
      }),
    ];
    slides[3] = [
      ['Games', '#5b2bd6', '#c9ff4a'],
      ['Anime', '#ff4f7b', '#fff3c4'],
      ['Manga', '#f3efe4', '#17141f'],
      ['Linux', '#0b3b36', '#7fe8c0'],
    ].map(([n, b, k]) =>
      scr(b, (c, w, h) => {
        c.textAlign = 'center';
        for (let q = 0; q < 5; q++) fill(c, n, w / 2 + (q - 2) * 70, h * (0.1 + q * 0.2), 150, q === 2 ? k : k + '33');
        fill(c, n, w / 2, h * 0.5, 235, k);
      }),
    );
    slides[4] = [
      scr('#ffd23c', (c, w, h) => {
        c.fillStyle = '#fff';
        c.strokeStyle = '#17141f';
        c.lineWidth = 18;
        c.lineJoin = 'round';
        c.beginPath();
        c.rect(250, 250, 460, 300);
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(250, 255);
        c.lineTo(480, 430);
        c.lineTo(710, 255);
        c.stroke();
        c.textAlign = 'center';
        fill(c, 'Say hi', w / 2, 130, 150, '#17141f');
      }),
    ];
    if (gone) return;
    tvs.forEach((o) => show(o, 0));
  })();
  const tvs = [];
  function tv(i, { w, h, d, col, side, lines, ant, sticker }) {
    const G = new T.Group(),
      B = new T.Group();
    G.add(B);
    S.add(G);
    const m = plastic(col),
      r = Math.min(w, h) * 0.075,
      y = h / 2 + 0.07;
    mesh(new RoundedBoxGeometry(w, h, d * 0.5, 6, r), m, 0, y, 0, B);
    mesh(new RoundedBoxGeometry(w * 0.88, h * 0.86, d * 0.3, 5, r), m, 0, y, -d * 0.34, B);
    mesh(new RoundedBoxGeometry(w * 0.62, h * 0.6, d * 0.3, 5, r), dark, 0, y, -d * 0.56, B);
    const pw = side ? w * 0.2 : 0,
      ph = side ? 0 : h * 0.15,
      sw = w - pw - w * 0.13,
      sh = h - ph - w * 0.13,
      sx = -pw / 2,
      sy = y + ph / 2,
      z = d * 0.25;
    // Raised lip around the picture tube
    const rr = (a, b, q) => {
      const s = new T.Shape(),
        x = -a / 2,
        Y = -b / 2;
      s.moveTo(x + q, Y);
      s.lineTo(x + a - q, Y);
      s.quadraticCurveTo(x + a, Y, x + a, Y + q);
      s.lineTo(x + a, Y + b - q);
      s.quadraticCurveTo(x + a, Y + b, x + a - q, Y + b);
      s.lineTo(x + q, Y + b);
      s.quadraticCurveTo(x, Y + b, x, Y + b - q);
      s.lineTo(x, Y + q);
      s.quadraticCurveTo(x, Y, x + q, Y);
      return s;
    };
    const lip = rr(sw + w * 0.07, sh + w * 0.07, r * 1.5);
    lip.holes.push(rr(sw * 0.985, sh * 0.985, r * 1.3));
    mesh(
      new T.ExtrudeGeometry(lip, {
        depth: 0.05,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.035,
        bevelSegments: 4,
        curveSegments: 10,
      }),
      black,
      sx,
      sy,
      z - 0.01,
      B,
    );
    const sg = new T.PlaneGeometry(sw, sh, 36, 28),
      P = sg.attributes.position;
    for (let k = 0; k < P.count; k++) {
      const a = (P.getX(k) / sw) * 2,
        b = (P.getY(k) / sh) * 2;
      P.setZ(k, (1 - a * a) * (1 - b * b) * w * 0.022 + (2 - a * a - b * b) * w * 0.008);
    }
    sg.computeVertexNormals();
    const u = {
      tex: { value: blank },
      crop: { value: new T.Vector4(0, 0, 1, 1) },
      t: { value: i * 3 },
      stat: { value: 1 },
      ar: { value: sw / sh },
      tar: { value: 1 },
      lines: { value: lines },
      lit: { value: 1 },
    };
    const sc = new T.Mesh(sg, new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, toneMapped: false }));
    sc.position.set(sx, sy, z + 0.012);
    B.add(sc);
    const gl = new T.Mesh(
      sg,
      new T.MeshPhysicalMaterial({
        color: 0,
        roughness: 0.12,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        envMapIntensity: 0.45,
        specularIntensity: 0.45,
      }),
    );
    gl.position.copy(sc.position);
    gl.position.z += 0.006;
    B.add(gl);
    // Controls
    const knobs = [];
    const knob = (x, Y, q) => {
      const K = new T.Group();
      K.position.set(x, Y, z);
      B.add(K);
      knobs.push(K);
      const g = new T.CylinderGeometry(q * 0.86, q, 0.16, 28);
      g.rotateX(Math.PI / 2);
      mesh(g, black, 0, 0, 0.08, K);
      const e = new T.TorusGeometry(q * 1.04, 0.018, 8, 30);
      mesh(e, chrome, x, Y, z + 0.015, B);
      const l = mesh(new T.BoxGeometry(0.025, q * 0.8, 0.02), chrome, 0, q * 0.35, 0.165, K);
      l.castShadow = false;
    };
    const led = new T.MeshBasicMaterial({ color: '#ff3b20' });
    if (side) {
      const px = w / 2 - pw * 0.62;
      knob(px, y + h * 0.3, pw * 0.27);
      knob(px, y + h * 0.08, pw * 0.27);
      for (let k = 0; k < 7; k++)
        mesh(new RoundedBoxGeometry(pw * 0.6, 0.035, 0.03, 2, 0.012), black, px, y - h * 0.12 - k * h * 0.043, z + 0.005, B);
      mesh(new T.SphereGeometry(0.035, 12, 10), led, px, y + h * 0.42, z + 0.01, B);
    } else {
      const py = y - h / 2 + ph * 0.72;
      for (let k = 0; k < 16; k++)
        mesh(new RoundedBoxGeometry(0.035, ph * 0.5, 0.03, 2, 0.012), black, -w * 0.4 + k * w * 0.021, py, z + 0.005, B);
      for (let k = 0; k < 4; k++)
        mesh(new RoundedBoxGeometry(w * 0.045, ph * 0.26, 0.07, 3, 0.02), chrome, w * 0.06 + k * w * 0.062, py, z + 0.02, B);
      knob(w * 0.39, py, ph * 0.27);
      mesh(new T.SphereGeometry(0.035, 12, 10), led, w * 0.32, py, z + 0.01, B);
    }
    for (const a of [-1, 1]) mesh(new RoundedBoxGeometry(w * 0.13, 0.1, d * 0.4, 2, 0.03), black, a * w * 0.34, 0.04, 0, B);
    if (ant) {
      mesh(new T.SphereGeometry(0.17, 20, 12, 0, 7, 0, 1.6), black, 0, h + 0.06, -0.1, B);
      for (const a of [-1, 1]) {
        const o = mesh(new T.CylinderGeometry(0.012, 0.02, 1.5, 8), chrome, a * 0.4, h + 0.72, -0.1, B);
        o.rotation.z = -a * 0.52;
        mesh(new T.SphereGeometry(0.04, 12, 10), chrome, a * 0.775, h + 1.37, -0.1, B);
      }
    }
    if (sticker) {
      const o = new T.Mesh(
        new T.PlaneGeometry(sticker.w, sticker.w * sticker.r),
        new T.MeshStandardMaterial({ map: sticker.tex, transparent: true, roughness: 0.6 }),
      );
      o.position.set(sticker.x, sticker.y, z + 0.075 + (sticker.z || 0));
      o.rotation.z = sticker.a;
      B.add(o);
    }
    G.traverse((o) => (o.userData.tv = i));
    const o = {
      G,
      B,
      u,
      w,
      h,
      d,
      gl,
      screen: sc,
      knobs,
      spin: 0,
      si: 0,
      next: 5 + i,
      p: new T.Vector3(),
      q: new T.Vector3(),
      v: new T.Vector3(),
      ry: 0,
      tr: 0,
      vr: 0,
      s: 1,
      ts: 1,
      vs: 0,
      hov: 0,
      wait: still ? 0 : 0.15 + i * 0.13,
    };
    tvs.push(o);
    show(o, 0);
    return o;
  }
  function show(o, k) {
    o.si = k;
    o.cur = slides[tvs.indexOf(o)]?.[k];
  }
  const badge = tex2d(512, 300, (c, w, h) => {
    c.fillStyle = '#F5DC0A';
    c.beginPath();
    c.roundRect(6, 6, w - 12, h - 12, 34);
    c.fill();
    c.fillStyle = '#14110F';
    c.textAlign = 'center';
    c.font = '900 150px Impact,sans-serif';
    c.fillText('3rd', w / 2, 158);
    c.font = '700 46px Arial,sans-serif';
    c.fillText('Malfunction 2026', w / 2, 235);
  });
  badge.colorSpace = T.SRGBColorSpace;
  tv(0, { w: 4.4, h: 3.3, d: 2.6, col: '#1b1819', side: false, lines: 170 });
  tv(1, {
    w: 2.4,
    h: 1.6,
    d: 1.6,
    col: '#e8431a',
    side: true,
    lines: 105,
    sticker: { tex: badge, w: 0.52, r: 0.586, x: 0.88, y: 0.25, a: 0.09 },
  });
  tv(2, { w: 2.75, h: 2.3, d: 1.9, col: '#ece5d3', side: false, lines: 120 });
  tv(3, { w: 2.75, h: 1.7, d: 1.6, col: '#2b7f86', side: true, lines: 105, ant: true });
  tv(4, { w: 2.05, h: 1.8, d: 1.5, col: '#f4f1ea', side: false, lines: 100 });
  // Tape deck under the big set
  const deck = new T.Group();
  S.add(deck);
  mesh(new RoundedBoxGeometry(4.1, 0.62, 2.1, 5, 0.06), plastic('#2a2625', 0.35), 0, 0.36, 0, deck);
  mesh(new RoundedBoxGeometry(1.75, 0.24, 0.05, 3, 0.03), black, -0.75, 0.44, 1.05, deck);
  const lbl = tex2d(512, 64, (c, w, h) => {
    c.fillStyle = '#f4efe2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8431a';
    c.fillRect(0, 0, 40, h);
    c.fillStyle = '#14110F';
    c.font = '700 38px Arial';
    c.fillText('All about Glenn', 62, 46);
  });
  lbl.colorSpace = T.SRGBColorSpace;
  mesh(new T.BoxGeometry(1.5, 0.16, 0.3), new T.MeshStandardMaterial({ map: lbl, roughness: 0.7 }), -0.75, 0.44, 1, deck);
  const clk = tex2d(256, 80, (c, w, h) => {
    c.fillStyle = '#04100e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#4dffd0';
    c.font = '700 62px Consolas,monospace';
    c.textAlign = 'center';
    c.fillText('PLAY', w / 2, 61);
  });
  clk.colorSpace = T.SRGBColorSpace;
  const ck = new T.Mesh(new T.PlaneGeometry(0.75, 0.235), new T.MeshBasicMaterial({ map: clk }));
  ck.position.set(0.8, 0.44, 1.056);
  deck.add(ck);
  for (let k = 0; k < 3; k++) mesh(new RoundedBoxGeometry(0.14, 0.09, 0.05, 2, 0.02), chrome, 1.4 + k * 0.2, 0.44, 1.05, deck);
  for (const a of [-1, 1]) mesh(new T.CylinderGeometry(0.12, 0.12, 0.08, 16), black, a * 1.7, 0.04, 0.6, deck);
  const dk = { p: new T.Vector3(), q: new T.Vector3(), v: new T.Vector3() };
  // Cable
  const cable = mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        [
          [1, 0.05, -1],
          [-0.6, 0.05, 1.2],
          [-1.7, 0.05, 1.75],
          [-3.1, 0.05, 1.2],
          [-4.6, 0.05, 1.9],
          [-7, 0.05, 1.3],
          [-14, 0.05, 2.6],
        ].map((a) => new T.Vector3(...a)),
      ),
      120,
      0.045,
      8,
    ),
    black,
  );
  // ---------- Portal world (project select) ----------
  const HS = new T.Scene(),
    hc = new T.PerspectiveCamera(30, 1, 0.5, 200);
  const sky = tex2d(1024, 640, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#05040f');
    g.addColorStop(0.45, '#120c30');
    g.addColorStop(1, '#07051a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) {
      c.fillStyle = `rgba(210,205,255,${Math.random() * 0.6})`;
      const z = Math.random() < 0.1 ? 2 : 1;
      c.fillRect(Math.random() * w, Math.random() * h * 0.7, z, z);
    }
  });
  sky.colorSpace = T.SRGBColorSpace;
  HS.background = sky;
  const tc = document.createElement('canvas');
  tc.width = tc.height = 768;
  const tx = tc.getContext('2d');
  tx.scale(2, 2);
  const tt = new T.CanvasTexture(tc);
  const trk = (u) => {
    const a = u * Math.PI * 2;
    return [192 + 125 * Math.cos(a) + 26 * Math.cos(3 * a), 200 + 88 * Math.sin(a) + 34 * Math.sin(2 * a)];
  };
  function drawTrack(t) {
    tx.fillStyle = '#16070b';
    tx.fillRect(0, 0, 384, 384);
    const path = () => {
      tx.beginPath();
      for (let i = 0; i <= 90; i++) tx.lineTo(...trk(i / 90));
      tx.closePath();
    };
    tx.lineJoin = 'round';
    path();
    tx.strokeStyle = '#ff4a40';
    tx.lineWidth = 33;
    tx.stroke();
    path();
    tx.strokeStyle = '#2b1216';
    tx.lineWidth = 26;
    tx.stroke();
    path();
    tx.setLineDash([9, 13]);
    tx.strokeStyle = '#ffffff50';
    tx.lineWidth = 2;
    tx.stroke();
    tx.setLineDash([]);
    ['#38e0c6', '#7c97ff', '#ff9a2e', '#fff', '#ffd84a'].forEach((k, i) => {
      for (let j = 9; j >= 0; j--) {
        const [a, b] = trk((t * (0.17 - i * 0.0045) - i * 0.045 - j * 0.0045 + 9) % 1);
        tx.globalAlpha = j ? 0.32 * (1 - j / 10) : 1;
        tx.fillStyle = k;
        tx.beginPath();
        tx.arc(a, b + (i % 2 ? 5 : -5), j ? 5 : 7, 0, 7);
        tx.fill();
      }
      tx.globalAlpha = 1;
    });
    tt.needsUpdate = true;
  }
  drawTrack(3);
  const pi = [
      img(pages[1].art, [0.24, 0.2, 0.52, 0.62]),
      img(pages[2].art, [0.26, 0.02, 0.72, 0.8]),
      { tex: tt, crop: [0, 0, 1, 1], ar: 1 },
      img(pages[4].art, [0, 0, 0.74, 1]),
    ],
    inner = [0, 1, 2, 3].map((i) => () => pi[i]);
  const hue = ['#9d7bff', '#ff8a2b', '#ff3d3d', '#4ff0b5'];
  const hubL = {
    big: {
      w: 17.5,
      h: 10.4,
      tilt: 0.42,
      look: [0.55, 1.75, 0.1],
      p: [
        [-3.6, -0.2, 2.75],
        [1.7, -5.6, 2.15],
        [6.2, -2.6, 1.95],
        [2.5, 2.1, 1.6],
      ],
    },
    sml: {
      w: 8.1,
      h: 17.2,
      tilt: 0.62,
      look: [0, 1.2, -1.2],
      p: [
        [-1.35, -5.6, 2.15],
        [2.0, -3.0, 1.55],
        [-1.95, 1.0, 1.55],
        [1.75, 4.7, 1.65],
      ],
    },
  };
  const pv = [0, 1, 2, 3].map(() => new T.Vector4()),
    pc = hue.map((c) => {
      const k = new T.Color(c);
      k.convertLinearToSRGB();
      return new T.Vector3(k.r, k.g, k.b);
    }),
    ph = [0, 0, 0, 0];
  const hu = {
    P: { value: pv },
    C: { value: pc },
    Hv: { value: ph },
    t: { value: 0 },
    en: { value: 0 },
    bt: { value: new T.Vector2() }, // Kick on odd and even beats, 1 fading to 0
    m: { value: new T.Vector3(0, 0, 0) },
  };
  (() => {
    const g = new T.InstancedBufferGeometry(),
      b = new T.BoxGeometry(1, 1, 1);
    g.index = b.index;
    g.attributes.position = b.attributes.position;
    g.attributes.normal = b.attributes.normal;
    const a = [],
      nx = 74,
      nz = 66,
      c = 0.46;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) a.push((i - nx / 2) * c, (j - nz * 0.62) * c, Math.random());
    g.setAttribute('ip', new T.InstancedBufferAttribute(new Float32Array(a), 3));
    g.instanceCount = nx * nz;
    const m = new T.ShaderMaterial({
      uniforms: hu,
      toneMapped: false,
      vertexShader: `attribute vec3 ip;uniform vec4 P[4];uniform float t,en,Hv[4];uniform vec3 m;uniform vec2 bt;varying vec3 w,n;varying float hh;
 void main(){vec2 c=ip.xy;float R=ip.z,h=.12+R*.42;for(int i=0;i<4;i++){float r=P[i].w,d=distance(c,vec2(P[i].x,P[i].z))/r;float f=mix(1.,.13,smoothstep(-.62,-.12,(c.y-P[i].z)/r));h+=exp(-pow((d-1.22)*2.3,2.))*(.35+R*R*2.3)*r*.62*f*(1.+Hv[i]*.35*sin(t*5.+R*20.));h*=mix(1.,.45,smoothstep(.95,.5,d)*step(P[i].z,c.y));}
 float q=distance(c,m.xy);h+=m.z*exp(-q*q*.16)*(.55+.5*sin(q*2.6-t*5.));h+=.05*sin(t*1.1+R*30.);h*=1.+.42*mix(bt.x,bt.y,step(.5,fract(R*17.)));
 float o=length(c)*.045;h*=smoothstep(o,o+.35,en*1.6);
 vec3 p=vec3(c.x+position.x*.42,(position.y+.5)*max(h,.01),c.y+position.z*.42);w=p;n=normal;hh=(position.y+.5);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform vec4 P[4];uniform vec3 C[4],m;uniform float Hv[4],en;uniform vec2 bt;varying vec3 w,n;varying float hh;
 void main(){vec3 k=n.y>.5?vec3(.175,.150,.345):abs(n.x)>.5?vec3(.055,.042,.130):vec3(.082,.064,.180);k*=.45+.55*hh;for(int i=0;i<4;i++){vec3 d=w-P[i].xyz;float s=length(d)/P[i].w;float e=exp(-max(s-.82,0.)*3.1);float a=max(0.,dot(n,-normalize(d)))*.75+.32;k+=C[i]*e*a*(.72+.6*Hv[i]+.3*(bt.x+bt.y))*en;}
 k+=vec3(.16,.13,.3)*m.z*exp(-dot(w.xz-m.xy,w.xz-m.xy)*.22)*(n.y>.5?1.:.3);
 float f=smoothstep(8.,17.,length(w.xz*vec2(.85,1.)));gl_FragColor=vec4(mix(k,vec3(.032,.024,.09),f),1.);}`,
    });
    const o = new T.Mesh(g, m);
    o.frustumCulled = false;
    HS.add(o);
    return o;
  })();
  const portals = hue.map((_, i) => {
    const u = {
      tex: { value: blank },
      crop: { value: new T.Vector4(0, 0, 1, 1) },
      tar: { value: 1 },
      col: { value: pc[i] },
      t: hu.t,
      bt: hu.bt,
      hv: { value: 0 },
      spin: { value: i ? 0 : 1 },
      night: { value: i === 1 ? 1 : 0 },
      op: { value: 0 },
    };
    const o = new T.Mesh(
      new T.PlaneGeometry(3.2, 3.2),
      new T.ShaderMaterial({
        uniforms: u,
        toneMapped: false,
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        vertexShader: vs,
        fragmentShader: `varying vec2 v;uniform sampler2D tex;uniform vec4 crop;uniform vec3 col;uniform float tar,t,hv,spin,op,night;uniform vec2 bt;
 void main(){vec2 c=(v-.5)*3.2;float r=length(c),an=atan(c.y,c.x);r+=.006*sin(an*9.+t*3.)*(1.+2.*hv);
 vec2 q=c*.5*(.92-.12*hv)*(1.-.10*(1.-r*r));if(spin>.5){float a=-t*.16;q.y/=.62;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.y*=.62;q*=.86;}else q+=vec2(sin(t*.4),cos(t*.33))*.012;
 float ca=crop.z*tar/crop.w;q*=ca>1.?vec2(1./ca,1.):vec2(1.,ca);q=clamp(q+.5,.004,.996);
 vec3 k=texture2D(tex,vec2(crop.x+q.x*crop.z,1.-crop.y-crop.w+q.y*crop.w)).rgb;
 if(night>.5)k=pow(clamp(1.-k,0.,1.),vec3(1.15))*2.3*mix(vec3(1.),col,.72);
 k*=mix(.72,1.12,hv)*(1.-.55*smoothstep(.45,1.,r));k+=col*(.10+.5*pow(clamp(r,0.,1.),7.))+col*.28*smoothstep(.1,-1.,c.y);
 float e=abs(r-1.),fl=.88+.12*sin(an*3.-t*2.2);vec3 cb=mix(col,vec3(.55,.78,1.),smoothstep(.3,-1.,c.y)*.6);float bb=bt.x+bt.y;vec3 rim=mix(cb,vec3(1.),.62)*exp(-e*(34.-9.*bb))*1.5*fl+cb*exp(-e*6.)*(.78+.45*hv+.55*bb)*fl;
 float in_=1.-smoothstep(.985,1.,r);float ed=1.-smoothstep(1.15,1.6,r);gl_FragColor=vec4((k*in_+rim*ed)*op,in_*op);}`,
      }),
    );
    HS.add(o);
    return { o, u, s: 0, x: 0, y: 0, r: 0 };
  });
  const fuzz = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { a: { value: 0 }, t: hu.t, ar: { value: 1 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform float a,t,ar;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}void main(){vec2 u=floor(v*vec2(150.*ar,150.));float n=h(u+floor(t*30.));float b=step(h(vec2(floor(v.y*26.),floor(t*20.))),a*1.1);gl_FragColor=vec4(vec3(n)*(.86+.14*sin(v.y*900.)),clamp(a*a*1.4,0.,1.)*max(b,a));}`,
    }),
  );
  fuzz.frustumCulled = false;
  fuzz.renderOrder = 999;
  HS.add(fuzz);
  // Themed effects on the way into a project
  const du = {
    k: { value: 0 },
    T: { value: 0 },
    ar: { value: 1 },
    which: { value: 0 },
    at: { value: new T.Vector2() },
    col: { value: pc[0] },
  };
  const themed = new T.ShaderMaterial({
    uniforms: du,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: diveShader,
  });
  const themes = [new T.Mesh(new T.PlaneGeometry(2, 2), themed), new T.Mesh(new T.PlaneGeometry(2, 2), themed)];
  themes.forEach((o) => {
    o.frustumCulled = false;
    o.renderOrder = 998;
    o.visible = false;
  });
  HS.add(themes[0]);
  let diving = false; // From the start of a dive until its effect has faded
  function themeStep(dt) {
    if (trans) du.k.value = trans.hold > 0 ? 0 : Math.min(1, dive * 2.2);
    else if (diving) du.k.value *= Math.exp(-dt * 4.5);
    if (!trans && (du.k.value < 0.02 || kind() !== 'hollow')) diving = false;
    themes.forEach((o) => {
      o.visible = diving;
    });
    if (!diving || trans?.hold > 0) return;
    du.T.value += dt;
    du.ar.value = W / H;
    if (trans) du.at.value.set(((portals[diveI].x / W) * 2 - 1) * du.ar.value, 1 - (portals[diveI].y / H) * 2);
    else du.at.value.lerp(bu.sh.value, 1 - Math.exp(-dt * 8));
  }
  const hr = new T.Raycaster(),
    gp = new T.Plane(new T.Vector3(0, 1, 0), -0.4),
    gv = new T.Vector3(),
    mt = new T.Vector2(),
    qa = new T.Vector3(),
    hd = new T.Vector3();
  function hubHit(x, y) {
    // Nearest hollows first, so overlapping ones pick the front one
    return [3, 2, 0, 1].find((i) => Math.hypot(x - portals[i].x, y - portals[i].y) < portals[i].r) ?? -1;
  }
  let aside = 0, // How far the city has moved over for the player
    wide = [1, 1],
    settle = 0, // Extra distance, used up as the camera glides to a stop after the intro
    settling = true;
  function hubStep(dt) {
    const e = (r) => 1 - Math.exp(-dt * r),
      L = small() ? hubL.sml : hubL.big;
    hu.t.value += still ? 0 : dt;
    if (settling) hu.en.value = Math.min(1, hu.en.value + dt / 1.15);
    const f = Math.tan((15 * Math.PI) / 180) * 2;
    let D = Math.max(L.h / f, L.w / ((f * W) / H)),
      lx = L.look[0],
      ly = L.look[1],
      lz = L.look[2],
      ti = L.tilt;
    hc.aspect = W / H;
    aside += ((corner() ? Math.min(88, W * 0.06) : 0) - aside) * e(6);
    // wide draws more of the city around the usual view, for the TV screen in the intro
    hc.setViewOffset(W, H, -aside - ((wide[0] - 1) / 2) * W, -((wide[1] - 1) / 2) * F, wide[0] * W, wide[1] * F);
    settle *= settling ? Math.exp(-dt * 3) : 1;
    D *= 1 + settle;
    const tl = ti - par.y * 0.07;
    hc.position.set(lx + par.x * 2.2, ly + Math.sin(tl) * D, lz + Math.cos(tl) * D);
    hc.lookAt(lx, ly, lz);
    if (dive > 0) {
      const p = pv[diveI],
        k = dive * dive * (kind() === 'city' && !trans ? 3 - 2 * dive : 1),
        c = new T.Vector3(p.x, L.p[diveI][2] * 0.66, p.z),
        n = new T.Vector3(par.x * 0.2, Math.sin(tl), Math.cos(tl)).normalize(),
        d1 = L.p[diveI][2] * Math.min(1.5, (2.5 * H) / W),
        dd = Math.exp(Math.log(D) * (1 - k) + Math.log(d1) * k),
        w = (D - dd) / (D - d1);
      const l = new T.Vector3(lx, ly, lz).lerp(c, w);
      hc.position.copy(l).addScaledVector(n, dd);
      hc.lookAt(l);
    }
    hc.updateMatrixWorld();
    hr.setFromCamera(mt.set((mxy[0] / W) * 2 - 1, 1 - (mxy[1] / F) * 2), hc);
    const on = hr.ray.intersectPlane(gp, gv) && moved && !still;
    hu.m.value.z += ((on ? 0.95 : 0) - hu.m.value.z) * e(5);
    if (on) {
      hu.m.value.x += (gv.x - hu.m.value.x) * e(9);
      hu.m.value.y += (gv.z - hu.m.value.y) * e(9);
    }
    drawTrack(hu.t.value + 3);
    portals.forEach((p, i) => {
      const a = L.p[i],
        r = a[2];
      p.s += ((hu.en.value > 0.18 + i * 0.09 ? 1 : 0) - p.s) * e(7);
      ph[i] += ((hh === i ? 1 : 0) - ph[i]) * e(9);
      const cy = r * 0.66 + Math.sin(hu.t.value * 0.9 + i * 2) * 0.05;
      pv[i].set(a[0], cy, a[1], r * Math.max(0.05, p.s));
      p.o.position.set(a[0], cy, a[1]);
      p.o.quaternion.copy(hc.quaternion);
      p.o.scale.setScalar(r * p.s * (1 + ph[i] * 0.045 + (hu.bt.value.x + hu.bt.value.y) * 0.035) + 0.001);
      p.o.renderOrder = 10 + Math.round(a[1] * 10 + 100);
      p.u.hv.value = ph[i];
      p.u.op.value = Math.min(1, p.s * 1.3);
      const s = inner[i]();
      if (s) {
        p.u.tex.value = s.tex;
        p.u.crop.value.set(...s.crop);
        p.u.tar.value = s.ar;
      }
      hd.set(a[0], cy, a[1]).project(hc);
      p.x = (hd.x * 0.5 + 0.5) * W;
      p.y = (0.5 - hd.y * 0.5) * F;
      qa.set(r * p.s, 0, 0)
        .applyQuaternion(hc.quaternion)
        .add(p.o.position)
        .project(hc);
      p.r = Math.hypot((qa.x * 0.5 + 0.5) * W - p.x, (0.5 - qa.y * 0.5) * F - p.y);
      const b = plates[i];
      if (!b) return;
      const bw = Math.min(small() ? 0.4 * W : 1e9, Math.max(small() ? 108 : 150, p.r * 1.42));
      b.style.width = bw + 'px';
      b.style.transform = `translate(${p.x - bw / 2}px,${p.y - p.r - bw * 0.13}px) scale(${(0.6 + 0.4 * p.s) * (1 + ph[i] * 0.08)})`;
      b.style.opacity = dive > 0.02 ? Math.max(0, 1 - dive * 4) : Math.max(0, p.s * 1.6 - 0.6);
    });
    R.render(HS, hc);
  }
  // ---------- Inside a hollow ----------
  const IS = new T.Scene(),
    ic = new T.PerspectiveCamera(42, 1, 0.1, 60);
  const bu = {
    tex: { value: blank },
    crop: { value: new T.Vector4(0, 0, 1, 1) },
    tar: { value: 1 },
    ar: { value: 1 },
    col: { value: pc[0] },
    t: hu.t,
    spin: { value: 0 },
    night: { value: 0 },
    zoom: { value: 1 },
    sh: { value: new T.Vector2() },
    rush: { value: 0 },
  };
  const back = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: bu,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D tex;uniform vec4 crop;uniform vec3 col;uniform vec2 sh;uniform float tar,ar,t,spin,night,zoom,rush;
void main(){vec2 c=(v*2.-1.)*vec2(ar,1.);vec2 d=c-sh;float r=length(d);vec2 q=d*.5/zoom*(1.-.32*rush);
 if(spin>.5){float a=-t*.1;q.y/=.62;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.y*=.62;}else q+=vec2(sin(t*.3),cos(t*.24))*.012;
 float ca=crop.z*tar/crop.w;vec2 u=q/vec2(ca,1.)+.5,e=smoothstep(vec2(0.),vec2(.16),u)*smoothstep(vec2(0.),vec2(.16),1.-u);u=clamp(u,.003,.997);
 float f=.0015+.012*rush;vec2 dr=normalize(d+1e-4)*f;vec3 k;
 #define S(o) texture2D(tex,vec2(crop.x+clamp(u.x+o.x,.0,1.)*crop.z,1.-crop.y-crop.w+clamp(u.y+o.y,0.,1.)*crop.w))
 k=vec3(S(dr).r,S(vec2(0.)).g,S(-dr).b);if(night>.5)k=pow(clamp(1.-k,0.,1.),vec3(1.15))*2.3*mix(vec3(1.),col,.72);
 k*=e.x*e.y*(1.-.45*smoothstep(.7,1.7,r));
 vec3 g=mix(vec3(.030,.022,.075),col*.22,smoothstep(.5,2.3,r));k+=g+col*exp(-abs(r-1.62)*5.)*.13*(1.+4.*rush);k*=.955+.045*sin(v.y*900.);gl_FragColor=vec4(k,1.);}`,
    }),
  );
  back.frustumCulled = false;
  back.renderOrder = -1;
  IS.add(back);
  const cu = { C: bu.col, z: { value: 0 }, s: { value: new T.Vector2() } };
  (() => {
    const g = new T.InstancedBufferGeometry(),
      b = new T.BoxGeometry(1, 1, 1);
    g.index = b.index;
    g.attributes.position = b.attributes.position;
    g.attributes.normal = b.attributes.normal;
    const a = [],
      n = 170;
    for (let i = 0; i < n; i++) {
      const an = i * 2.399,
        rd = 4.6 + Math.random() * 6;
      a.push(Math.cos(an) * rd, Math.sin(an) * rd, Math.random() * 34, 0.25 + Math.random() * Math.random() * 1.5);
    }
    g.setAttribute('ip', new T.InstancedBufferAttribute(new Float32Array(a), 4));
    g.instanceCount = n;
    const o = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: cu,
        toneMapped: false,
        vertexShader: `attribute vec4 ip;uniform float z;uniform vec2 s;varying vec3 n,w;varying float f;
 void main(){float d=mod(ip.z+z,34.);float a=ip.x*3.+z*.07*sign(ip.y),b=.6+ip.y;mat3 A=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a)),B=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));n=A*B*normal;w=A*B*position*vec3(1.,1.+ip.w,1.)*ip.w+vec3(ip.xy+s,d-30.);f=smoothstep(0.,12.,d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: `uniform vec3 C;varying vec3 n,w;varying float f;void main(){vec3 L=normalize(vec3(0.,0.,-14.)-w);float l=max(dot(n,L),0.);vec3 k=vec3(.05,.042,.105)+vec3(.05,.045,.09)*max(n.y,0.)+C*l*.62;gl_FragColor=vec4(mix(C*.10+vec3(.03,.022,.075),k,f),1.);}`,
      }),
    );
    o.frustumCulled = false;
    IS.add(o);
  })();
  const IF = new T.Mesh(new T.PlaneGeometry(2, 2), fuzz.material);
  IF.frustumCulled = false;
  IF.renderOrder = 999;
  IS.add(IF);
  IS.add(themes[1]);
  const deep = [{ z: 1.25, spin: 1 }, { z: 1.45, night: 1 }, { z: 0.8 }, { z: 1.18 }];
  function inStep(dt) {
    const e = (r) => 1 - Math.exp(-dt * r);
    hu.t.value += still ? 0 : dt;
    rush += (0 - rush) * e(3.6);
    bu.rush.value = rush;
    cu.z.value += still ? 0 : dt * (0.55 + 30 * rush);
    const i = Math.max(0, kind() === 'hollow' ? HOLLOWS.indexOf(page) : diveI),
      s = inner[i](),
      d = deep[i],
      ar = W / H,
      m = small();
    bu.tex.value = s.tex;
    bu.crop.value.set(...s.crop);
    bu.tar.value = s.ar;
    bu.ar.value = ar;
    bu.col.value = pc[i];
    bu.spin.value = d.spin || 0;
    bu.night.value = d.night || 0;
    bu.zoom.value = d.z * (m ? 0.56 : 1) * (ar < 1.4 && !m ? 0.8 : 1);
    bu.sh.value.set((m ? 0 : -0.43 * ar) + par.x * -0.05, (m ? 0.42 : 0.04) + par.y * 0.05);
    cu.s.value.set(m ? 0 : -3, m ? 3.4 : 0.3);
    if (i === 2) drawTrack(hu.t.value + 3);
    ic.aspect = ar;
    ic.updateProjectionMatrix();
    ic.position.set(par.x * 1.1, -par.y * 0.7, 8);
    ic.lookAt(0, 0, -10);
    R.setViewport(0, F - H, W, H);
    R.render(IS, ic);
    R.setViewport(0, 0, W, F);
  }
  // The slanted wipe cuts a hole in the picture so the TV room shows through
  const PS = new T.Scene(),
    pu = { k: { value: 0 } };
  const pq = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: pu,
      depthTest: false,
      depthWrite: false,
      blending: T.NoBlending,
      toneMapped: false,
      transparent: true,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'varying vec2 v;uniform float k;void main(){float d=v.x+(v.y-.5)*.34-(1.24-1.5*k);if(d<0.)discard;gl_FragColor=d<.014?vec4(1.):vec4(0.);}',
    }),
  );
  pq.frustumCulled = false;
  PS.add(pq);
  // Changing page jolts the whole picture for a moment, like changing channel
  const GS = new T.Scene(),
    gu = { tex: { value: null }, g: { value: 0 }, n: { value: 0 }, t: hu.t, ar: { value: 1 } };
  const jolt = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: gu,
      depthTest: false,
      depthWrite: false,
      blending: T.NoBlending,
      toneMapped: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: glitchShader,
    }),
  );
  jolt.frustumCulled = false;
  GS.add(jolt);
  const drawn = new T.Vector2();
  let lastJolt = -9;
  function glitch() {
    if (still || film) return;
    // Skipping quickly through pages must not turn into a strobe
    gu.n.value = time - lastJolt > 0.6 ? 1 : 0;
    lastJolt = time;
    gu.g.value = 1;
  }
  function glitchStep(dt) {
    if (gu.g.value <= 0) return;
    gu.g.value = Math.max(0, gu.g.value - dt / 0.38);
    grab();
    gu.ar.value = W / F;
    R.render(GS, hc);
  }
  // Copies what has been drawn so far into a texture
  function grab() {
    R.getDrawingBufferSize(drawn);
    const old = gu.tex.value;
    if (!old || old.image.width !== drawn.x || old.image.height !== drawn.y) {
      old?.dispose();
      gu.tex.value = new T.FramebufferTexture(drawn.x, drawn.y);
      gu.tex.value.minFilter = gu.tex.value.magFilter = T.LinearFilter;
    }
    R.copyFramebufferToTexture(gu.tex.value);
    return gu.tex.value;
  }
  // ---------- Opening shot ----------
  let film = null,
    flare = 0; // The city lights up as the camera arrives
  function endFilm(skipped) {
    if (!film) return;
    film.end();
    film = null;
    wide = [1, 1];
    settling = true;
    if (skipped) settle = 0.15;
    // A shock wave rolls out through the city, and the TVs slide in from the side
    hu.m.value.set(0, 0, small() ? 1.4 : 2.4);
    vx = vxT - W * 0.45;
    flare = 1;
    onIntro('arrive');
  }
  // ---------- Hidden channel ----------
  let secret = null,
    hintUntil = 0;
  const secretSlide = scr('#120b3a', () => {});
  function secretStep() {
    const now = performance.now(); // The real clock, to stay in step with the text beside it
    const i = HOLLOWS.indexOf(secret.pull),
      s = pi[i],
      image = s?.tex.image;
    drawChannel(secretSlide.tex.image.getContext('2d'), {
      time: still ? 1 : (now - secret.start) / 1000,
      since: secret.pulledAt === null ? null : (now - secret.pulledAt) / 1000,
      picture: image?.getContext || image?.complete ? { image, crop: s.crop } : null,
      name: pages[secret.pull]?.name,
      color: hue[i],
    });
    secretSlide.tex.needsUpdate = true;
  }
  // ---------- Layout ----------
  const big = {
    deck: [1.55, 0, 0],
    p: [
      [1.55, 0.68, 0, -0.08],
      [0.85, 4.07, 0.1, 0.2],
      [5.05, 0, 0.35, -0.34],
      [5.0, 2.41, 0.2, -0.14],
      [-1.75, 0, 0.9, 0.36],
    ],
  };
  const sml = {
    deck: [0, -30, 0],
    p: [
      [-1.05, 0, 0, 0.07],
      [-1.95, 3.42, 0.1, 0.16],
      [2.15, 0, 0.5, -0.24],
      [2.2, 2.41, 0.3, -0.16],
      [0.5, 3.42, 0, -0.1],
    ],
  };
  let fl = 130,
    flT = 130,
    vx = 0,
    vxT = 0,
    U = 100,
    UT = 100,
    W = 1,
    H = 1,
    F = 1, // Full height of the picture
    strip = 0; // On phones the 60% Daily player needs room, so pages are laid out in H and the picture carries on behind it
  const corner = () => !small() && strip > 0;
  const dockH = () => (small() ? 78 : H <= 780 ? 84 : 96);
  function pose(jump) {
    const m = small(),
      L = m ? sml : big,
      sel = TVS.indexOf(page),
      k = trans ? 'hollow' : kind(),
      full = m ? Math.min(W / 7.3, H / 14) : Math.min(W / 14.2, H / 9.1);
    tvs.forEach((o, i) => {
      const a = L.p[i];
      if (sel < 0) {
        o.q.set(a[0], a[1], a[2]);
        o.tr = a[3];
        o.ts = 1;
      } else if (i === sel && pages[page].profile) {
        // This page has a photo instead of a TV
        o.q.set(m ? -13 : -19, 0, -1);
        o.tr = 1.2;
        o.ts = 1;
      } else if (i === sel) {
        const z = m ? Math.min(5.3 / o.w, 3.95 / o.h) : Math.min(5.6 / o.w, 4.3 / o.h);
        o.ts = z;
        o.q.set(m ? 0 : -2.95, 0, m ? 0 : 0.6);
        o.tr = m ? -0.1 : 0.17;
        if (corner()) {
          // Smaller, and to the right of the player
          const left = 262,
            fit = Math.min(0.86, (W * 0.52 - left) / (z * o.w * full));
          o.ts = z * fit;
          o.q.x = (left + (z * fit * o.w * full) / 2 - W / 2) / full;
        }
      } else {
        o.q.set((i < sel ? -1 : 1) * (m ? 13 : 19), a[1] * 0.6, -1);
        o.tr = i < sel ? 1.2 : -1.2;
        o.ts = 1;
      }
      if (jump) {
        o.p.copy(o.q);
        o.ry = o.tr;
        o.s = o.ts;
      }
    });
    const D = L.deck;
    dk.q.set(sel < 0 ? D[0] : 19, D[1], D[2]);
    if (jump) dk.p.copy(dk.q);
    // The TVs live at the side of the hub, then step up to full size in their own room
    if (k === 'room' || k === 'tv') {
      UT = full;
      vxT = 0;
      flT = m ? (k === 'tv' ? H - (strip > 200 ? 334 : 392) : H - roomTextTop() + 14) : dockH() + 26;
    } else {
      UT = m ? W / 20 : full * 0.41;
      const cx = m ? 0 : 1.75,
        X = m ? (strip ? W - UT * 3.6 - 10 : W * 0.46) : W - UT * 6.1 - 34;
      vxT = W / 2 + cx * UT - X + (k === 'hollow' ? (m ? 1 : -1) * W * 0.5 : 0);
      flT = dockH() + (m ? 6 - strip : 8);
    }
    if (jump) {
      fl = flT;
      U = UT;
      vx = vxT;
    }
  }
  function size() {
    W = window.innerWidth;
    F = window.innerHeight;
    H = F - (small() ? strip : 0);
    R.setSize(W, F, false);
    cam.aspect = W / H;
    pose(true);
  }
  window.addEventListener('resize', size, { signal });
  // ---------- Pointer ----------
  const ray = new T.Raycaster(),
    mp = new T.Vector2(9, 9),
    par = new T.Vector2();
  let mxy = [window.innerWidth / 2, window.innerHeight / 2];
  const pick = (e) => {
    mp.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / F) * 2);
    ray.setFromCamera(mp, cam);
    return (
      ray.intersectObjects(
        tvs.map((o) => o.G),
        true,
      )[0]?.object.userData.tv ?? -1
    );
  };
  const hit = (e) => {
    if (trans) return -1;
    const k = kind();
    if (k === 'city') {
      if (pick(e) >= 0) return ROOM;
      const n = hubHit(e.clientX, e.clientY);
      return n < 0 ? -1 : HOLLOWS[n];
    }
    if (k === 'room') {
      const n = pick(e);
      return n < 0 ? -1 : TVS[n];
    }
    return -1;
  };
  const onOpenTv = (e) => kind() === 'tv' && pick(e) === TVS.indexOf(page);
  const ALL = 9;
  let lastHit = -1;
  canvas.addEventListener(
    'pointermove',
    (e) => {
      mxy = [e.clientX, e.clientY];
      moved = true;
      const n = hit(e);
      hh = HOLLOWS.indexOf(n);
      hov = n === ROOM ? ALL : TVS.indexOf(n);
      if (n !== lastHit) {
        lastHit = n;
        if (n >= 0) onHover(hov >= 0 ? 'tv' : 'hollow');
        tvs.forEach((o, i) => {
          if (hov === i || hov === ALL) o.u.stat.value = Math.max(0.45, o.u.stat.value);
        });
        tag.textContent = hov < 0 ? '' : pages[n].name;
      }
      canvas.style.cursor = n >= 0 || onOpenTv(e) ? 'pointer' : '';
    },
    { signal },
  );
  document.addEventListener(
    'pointermove',
    (e) => {
      mxy = [e.clientX, e.clientY];
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      hov = -1;
      hh = -1;
      lastHit = -1;
      moved = false;
    },
    { signal },
  );
  canvas.addEventListener(
    'click',
    (e) => {
      const n = hit(e);
      if (n >= 0) onPick(n);
      else if (onOpenTv(e)) onTurn();
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      if (!gone) onFail();
    },
    { signal },
  );
  // ---------- Motion ----------
  const k1 = 95,
    c1 = 14;
  function spring(o, dt) {
    const a = o.q.clone().sub(o.p).multiplyScalar(k1).addScaledVector(o.v, -c1);
    o.v.addScaledVector(a, dt);
    o.p.addScaledVector(o.v, dt);
  }
  let time = 0;
  function step(dt) {
    time += dt;
    const e = (r) => 1 - Math.exp(-dt * r),
      kd = kind(),
      tvk = kd === 'room' || kd === 'tv';
    par.x += ((still ? 0 : mxy[0] / W - 0.5) - par.x) * e(4);
    par.y += ((still ? 0 : mxy[1] / H - 0.5) - par.y) * e(4);
    if (film) {
      par.set(0, 0);
      const done = film.step(dt, W, F);
      if (done) endFilm();
      return;
    }
    if (trans) {
      // Time almost stops while the project's name slams across the screen
      trans.hold -= dt;
      dive = Math.min(1, dive + (trans.hold > 0 ? dt * 0.12 : dt / 0.75));
      if (dive >= 1) {
        const a = trans;
        trans = null;
        landed = true;
        a.done();
      }
    } else if (dive > 0) dive = kind() === 'city' ? Math.max(0, dive - dt / 0.75) : 0;
    themeStep(dt);
    // A quick kick on every beat of the music, strongest on the first of the bar
    const b = still ? null : beat(),
      kick = b === null ? 0 : Math.min(1, (b % 1) * 14) * Math.exp(-(b % 1) * 4.6) * (Math.floor(b) % 4 ? 0.8 : 1.15),
      even = b !== null && Math.floor(b) % 2;
    flare *= Math.exp(-dt * 3.2);
    hu.bt.value.set(Math.max(flare, even ? 0 : kick), Math.max(flare, even ? kick : 0));
    const hT = tvk ? 1 : 0;
    hole += Math.sign(hT - hole) * Math.min(Math.abs(hT - hole), still ? 1 : dt / 0.6);
    const j = still ? 1 : e(tvk ? 7 : 6);
    fl += (flT - fl) * j;
    U += (UT - U) * j;
    vx += (vxT - vx) * j;
    const fa = fuzz.material.uniforms;
    fa.a.value *= Math.exp(-dt * 4.2);
    if (fa.a.value < 0.02) fa.a.value = 0;
    fa.ar.value = W / H;
    fuzz.visible = IF.visible = fa.a.value > 0;
    R.clear();
    if (hole < 1) {
      if (base === 'city') hubStep(dt);
      else inStep(dt);
      if (hole > 0) {
        const h = hole;
        pu.k.value = h * h * (3 - 2 * h);
        R.render(PS, hc);
      }
      R.clearDepth();
    }
    const g = tag;
    g.style.opacity = hov >= 0 || time < hintUntil ? 1 : 0;
    g.style.transform = `translate(${Math.min(mxy[0] + 16, W - g.offsetWidth - 12)}px,${mxy[1] - 46}px) skewX(-12deg)`;
    if (kd === 'hollow' && Math.abs(vx - vxT) < W * 0.05 && hole === 0) {
      guideStep(dt);
      glitchStep(dt);
      return;
    }
    if (tvk) hu.t.value += still ? 0 : dt;
    if (secret) secretStep();
    for (const o of tvs) {
      const i = tvs.indexOf(o);
      if (still) {
        o.p.copy(o.q);
        o.ry = o.tr;
        o.s = o.ts;
      } else
        for (let k = 0, n = Math.ceil(dt / 0.012); k < n; k++) {
          const d = dt / n;
          spring(o, d);
          o.vr += ((o.tr - o.ry) * k1 - o.vr * c1) * d;
          o.ry += o.vr * d;
          o.vs += ((o.ts - o.s) * k1 - o.vs * c1) * d;
          o.s += o.vs * d;
        }
      o.hov += ((hov === i || hov === ALL ? 1 : 0) - o.hov) * e(12);
      o.u.t.value += dt;
      o.u.stat.value *= Math.exp(-dt * 5.5);
      if (o.u.stat.value < 0.004) o.u.stat.value = 0;
      o.u.lit.value = 1 + 0.16 * o.hov;
      const n = slides[i].length;
      o.knobs.forEach((k, q) => {
        if (!q) k.rotation.z += (o.spin - k.rotation.z) * (still ? 1 : e(14));
      });
      if (secret && i === TVS.indexOf(page)) o.cur = secretSlide;
      else if (n > 1 && !still && time > o.next) {
        o.next = time + (i === 3 ? 2.4 : 5);
        show(o, (o.si + 1) % n);
        o.u.stat.value = 0.8;
      }
      if (o.cur) {
        o.u.tex.value = o.cur.tex;
        o.u.crop.value.set(...o.cur.crop);
        o.u.tar.value = o.cur.ar;
      }
      o.G.position.copy(o.p);
      o.G.position.z += o.hov * 0.45;
      o.G.position.y += o.hov * (hov === ALL ? 0.16 + 0.12 * Math.sin(time * 9 + i * 1.7) : 0.1);
      o.G.rotation.set(0, o.ry * (1 - o.hov * 0.6) + (kd === 'tv' ? par.x * 0.22 : 0), o.hov * -0.02);
      o.G.scale.setScalar(o.s);
    }
    if (still) dk.p.copy(dk.q);
    else for (let k = 0, n = Math.ceil(dt / 0.012); k < n; k++) spring(dk, dt / n);
    deck.position.copy(dk.p);
    cable.visible = !small() && tvk;
    cable.position.x = (dk.p.x - 1.55) * -1;
    const dist = H / (U * 2 * Math.tan((14 * Math.PI) / 180)),
      cy = 3.6;
    cam.position.set(par.x * 1.5, cy - par.y * 0.7, dist);
    cam.lookAt(0, cy - par.y * 0.25, 0);
    cam.setViewOffset(W, H, vx, H / 2 + cy * U - (H - fl), W, F);
    R.render(S, cam);
    guideStep(dt);
    glitchStep(dt);
  }
  const guide = robot && createGuide({ R, spot: robot, environment: S.environment, still });
  function guideStep(dt) {
    const { x, y } = hu.bt.value;
    guide?.step(dt, { W, F, pointer: mxy, kick: film ? 0 : Math.max(x, y), hidden: !!trans });
  }
  R.autoClear = false;
  host.append(canvas);
  function setPage(next) {
    if (next === page) return;
    endFilm(true);
    const prev = page,
      from = kind(),
      flown = landed;
    landed = false;
    page = next;
    hov = -1;
    hh = -1;
    lastHit = -1;
    canvas.style.cursor = '';
    const to = kind(),
      fz = fuzz.material.uniforms.a;
    if (to === 'city') {
      base = 'city';
      if (from === 'hollow') {
        diveI = HOLLOWS.indexOf(prev);
        dive = still ? 0 : 1;
        fz.value = still ? 0 : 0.35;
      } else dive = 0;
    }
    if (to === 'hollow') {
      base = 'hollow';
      dive = 0;
      if (flown) {
        rush = 1;
        fz.value = 0.3;
      } else if (from === 'hollow') {
        fz.value = 0; // The jolt covers it
        rush = still ? 0 : 0.5;
      } else rush = still ? 0 : 0.6;
    }
    if (still) hole = inTvs(to) ? 1 : 0;
    if (!flown) glitch();
    guide?.drop();
    hintUntil = 0;
    pose();
    if (to === 'tv') tvs[TVS.indexOf(page)].u.stat.value = 1;
  }
  function startDive(next, done) {
    endFilm(true);
    trans = { done, hold: 0.42 };
    diveI = HOLLOWS.indexOf(next);
    dive = 0.001;
    diving = true;
    du.T.value = 0;
    du.which.value = diveI;
    du.col.value = pc[diveI];
    hov = -1;
    pose();
  }
  if (opening && !still && kind() === 'city') {
    settle = 0.5;
    settling = false;
    film = createIntro({
      R,
      S,
      set: tvs[0],
      lights: [key, rim],
      pictures: pi,
      hues: pc,
      grab,
      drawCity(dt, x, y) {
        wide = [x, y];
        settling = film.rising();
        R.clear();
        hubStep(dt);
      },
    });
  }
  if (kind() === 'hollow') base = 'hollow';
  hole = inTvs(kind()) ? 1 : 0;
  size();
  hu.en.value = still ? 1 : 0;
  fuzz.material.uniforms.a.value = 0;
  if (still)
    portals.forEach((p) => {
      p.s = 1;
    });
  R.compile(HS, hc);
  R.compile(IS, ic);
  // If a device can't keep up, draw fewer pixels rather than fewer frames
  let last = performance.now(),
    slow = 0,
    ratio = R.getPixelRatio();
  function loop(n) {
    if (gone) return;
    const gap = n - last;
    last = n;
    if (gap < 200) {
      slow = slow * 0.97 + (gap > 26 ? 1 : 0) * 0.03;
      if (slow > 0.6 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.8);
        slow = 0;
        R.setPixelRatio(ratio);
        R.setSize(W, F, false);
      }
    }
    try {
      step(Math.min(0.05, Math.max(0.001, gap / 1000)));
    } catch (error) {
      onFail(error);
      return;
    }
    frame = requestAnimationFrame(loop);
  }
  if (film) onIntro('start');
  frame = requestAnimationFrame(loop);
  const world = {
    setPage,
    setStrip(height) {
      if (height === strip) return;
      strip = height;
      H = F - (small() ? strip : 0);
      cam.aspect = W / H;
      pose();
    },
    dive: startDive,
    react: (mood) => guide?.react(mood),
    skipIntro: () => endFilm(true),
    hover(i) {
      hh = i;
    },
    turn(hint) {
      const o = tvs[TVS.indexOf(page)];
      if (!o) return;
      o.spin -= Math.PI / 3;
      o.u.stat.value = Math.max(0.6, o.u.stat.value);
      tag.textContent = hint;
      hintUntil = hint ? time + 1.6 : 0;
    },
    channel(state) {
      const o = tvs[TVS.indexOf(page)],
        was = secret;
      secret = state && {
        start: was?.start ?? performance.now(),
        pulledAt: state.pull === null ? null : performance.now(),
        pull: state.pull,
      };
      if (!secret) tvs.forEach((x) => show(x, x.si));
      if (o && !still && (!was || !secret)) o.u.stat.value = 0.9;
    },
    dispose() {
      if (gone) return;
      gone = true;
      cancelAnimationFrame(frame);
      stop.abort();
      const seen = new Set();
      [S, HS, IS, PS, GS].forEach((s) =>
        s.traverse((o) => {
          o.geometry?.dispose();
          [o.material].flat().forEach((m) => {
            if (!m || seen.has(m)) return;
            seen.add(m);
            m.map?.dispose();
            m.dispose();
          });
        }),
      );
      slides
        .flat()
        .concat(pi, secretSlide)
        .forEach((s) => s.tex.dispose());
      gu.tex.value?.dispose();
      guide?.dispose();
      S.environment?.dispose();
      R.dispose();
      canvas.remove();
    },
  };
  if (process.env.NODE_ENV === 'development') window.__world = { ...world, step };
  return world;
}
