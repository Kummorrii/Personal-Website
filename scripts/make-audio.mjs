// Composes and renders all of the site's music and sound effects from scratch.
// Everything is original and synthesized here; no samples or third-party audio.
// Run: node scripts/make-audio.mjs [city] [hollow] [room] [sfx]   (needs ffmpeg on the PATH)
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const SR = 44100;
const BPM = 86; // Lo-fi pace, and exactly half of 172, so the drum & bass version lines up
const BARS = 16;
const STEP = 60 / BPM / 4;
const N = Math.round(BARS * 16 * STEP * SR);
const OUT = 'public/audio';
const TAU = Math.PI * 2;

let seed = 67;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// ---------- Building blocks ----------
class SVF {
  constructor() {
    this.a = 0;
    this.b = 0;
  }
  run(x, f, q) {
    const g = Math.tan((Math.PI * Math.min(f, SR * 0.45)) / SR),
      k = 1 / q,
      a1 = 1 / (1 + g * (g + k));
    const v3 = x - this.b,
      v1 = a1 * this.a + g * a1 * v3,
      v2 = this.b + g * v1;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    this.lp = v2;
    this.bp = v1 * k;
    this.hp = x - k * v1 - v2;
    return this;
  }
}
const saw = (p, dt) => {
  // Band-limited sawtooth
  p -= Math.floor(p);
  let v = 2 * p - 1;
  if (p < dt) {
    const t = p / dt;
    v -= t + t - t * t - 1;
  } else if (p > 1 - dt) {
    const t = (p - 1) / dt;
    v -= t * t + t + t + 1;
  }
  return v;
};
const env = (t, a, len, r) => Math.min(1, t / a) * (t > len ? Math.max(0, 1 - (t - len) / r) : 1);

// A stereo loop: anything that rings past the end wraps round to the start
class Track {
  constructor(n = N) {
    this.n = n;
    this.L = new Float32Array(n);
    this.R = new Float32Array(n);
  }
  put(time, dur, fn, gain = 1, pan = 0) {
    const s = Math.round(time * SR),
      len = Math.ceil(dur * SR),
      l = gain * Math.cos(((pan + 1) * Math.PI) / 4) * 1.414,
      r = gain * Math.sin(((pan + 1) * Math.PI) / 4) * 1.414;
    for (let i = 0; i < len; i++) {
      const v = fn(i / SR, i),
        j = (((s + i) % this.n) + this.n) % this.n;
      if (typeof v === 'number') {
        this.L[j] += v * l;
        this.R[j] += v * r;
      } else {
        this.L[j] += v[0] * l;
        this.R[j] += v[1] * r;
      }
    }
  }
  add(o, g = 1, duck) {
    for (let i = 0; i < this.n; i++) {
      const d = duck ? duck[i] : 1;
      this.L[i] += o.L[i] * g * d;
      this.R[i] += o.R[i] * g * d;
    }
    return this;
  }
  echo(time, fb, tone = 2600) {
    // Ping-pong delay, run twice round the loop so it is seamless
    const d = Math.round(time * SR),
      o = new Track(this.n),
      fl = new SVF(),
      fr = new SVF();
    for (let i = 0; i < this.n * 2; i++) {
      const j = i % this.n,
        k = (j - d + this.n) % this.n;
      o.L[j] = fl.run(this.L[k] * 0.7 + this.R[k] * 0.3 + o.R[k] * fb, tone, 0.7).lp;
      o.R[j] = fr.run(o.L[k] * fb + this.R[k] * 0.25, tone, 0.7).lp;
    }
    return o;
  }
  reverb(size = 0.84, damp = 0.35) {
    const o = new Track(this.n);
    [
      [this.L, o.L, 0],
      [this.R, o.R, 23],
    ].forEach(([src, dst, sp]) => {
      const cs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((x) => ({ b: new Float32Array(x + sp), i: 0, s: 0 })),
        as = [556, 441, 341, 225].map((x) => ({ b: new Float32Array(x + sp), i: 0 }));
      let hp = 0;
      for (let i = 0; i < this.n * 2; i++) {
        const j = i % this.n;
        hp += (src[j] - hp) * 0.03;
        const x = (src[j] - hp) * 0.06;
        let y = 0;
        for (const c of cs) {
          const v = c.b[c.i];
          y += v;
          c.s = v * (1 - damp) + c.s * damp;
          c.b[c.i] = x + c.s * size;
          if (++c.i === c.b.length) c.i = 0;
        }
        for (const a of as) {
          const v = a.b[a.i];
          a.b[a.i] = y + v * 0.5;
          y = v - y;
          if (++a.i === a.b.length) a.i = 0;
        }
        dst[j] = y;
      }
    });
    return o;
  }
  filter(f, q = 0.7, type = 'lp') {
    const a = new SVF(),
      b = new SVF();
    for (let i = 0; i < this.n * 2; i++) {
      const j = i % this.n;
      const c = typeof f === 'function' ? f(j / SR) : f;
      const l = a.run(this.L[j], c, q)[type],
        r = b.run(this.R[j], c, q)[type];
      if (i >= this.n) {
        this.L[j] = l;
        this.R[j] = r;
      }
    }
    return this;
  }
  drive(g) {
    for (let i = 0; i < this.n; i++) {
      this.L[i] = Math.tanh(this.L[i] * g) / Math.tanh(g);
      this.R[i] = Math.tanh(this.R[i] * g) / Math.tanh(g);
    }
    return this;
  }
}

// ---------- Instruments ----------
const drum = {
  kick: (len = 0.34, top = 170) => {
    let p = 0;
    return (t) => {
      p += (47 + top * Math.exp(-t * 38)) / SR;
      return (
        Math.sin(p * TAU) * Math.exp(-t * (3.2 / len)) * Math.min(1, t * 900) * clamp01((len * 1.5 - t) * 60) +
        noise() * Math.exp(-t * 260) * 0.25
      );
    };
  },
  snare: (len = 0.16, tone = 196) => {
    const f = new SVF();
    let p = 0;
    return (t) => {
      p += (tone + 90 * Math.exp(-t * 60)) / SR;
      return Math.sin(p * TAU) * Math.exp(-t * 24) * 0.55 + f.run(noise(), 2900, 0.6).bp * Math.exp((-t / len) * 2.4) * 1.5;
    };
  },
  clap: () => {
    const f = new SVF();
    return (t) => f.run(noise(), 1500, 1.1).bp * 2.2 * (t < 0.03 ? Math.exp(-(t % 0.0105) * 260) : Math.exp(-(t - 0.03) * 19));
  },
  hat: (d = 45) => {
    const f = new SVF();
    return (t) => f.run(noise(), 8800, 0.8).hp * Math.exp(-t * d);
  },
  rim: () => (t) => (Math.sin(t * TAU * 1720) + Math.sin(t * TAU * 910)) * Math.exp(-t * 95) * 0.6,
  shaker: () => {
    const f = new SVF();
    return (t) => f.run(noise(), 6200, 1.4).bp * Math.min(1, t * 45) * Math.exp(-Math.max(0, t - 0.02) * 48);
  },
};
const sub = (m, len, from) => {
  let p = 0;
  const f0 = hz(m),
    f1 = from ? hz(from) : f0;
  return (t) => {
    p += (f0 + (f1 - f0) * Math.exp(-t * 22) + 50 * Math.exp(-t * 90)) / SR;
    const s = Math.sin(p * TAU);
    return Math.tanh(s * 1.9) * 0.75 * env(t, 0.004, len, 0.09) * Math.exp(-t * 0.9);
  };
};
const rhodes = (m, len) => {
  const f = hz(m);
  return (t) => {
    const e = env(t, 0.004, len, 0.35) * Math.exp(-t * 1.25);
    const s =
      Math.sin(TAU * f * t + 1.25 * Math.exp(-t * 3.2) * Math.sin(TAU * f * t)) + 0.14 * Math.exp(-t * 14) * Math.sin(TAU * f * 7 * t);
    const w = 0.22 * Math.sin(TAU * 4.3 * t);
    return [s * e * (1 - w), s * e * (1 + w)];
  };
};
// Plucked string. The all-pass filter adds the fraction of a sample that keeps high notes in tune
const pluck = (m, damp = 0.5, mute = 0.996) => {
  const n = SR / hz(m) - damp,
    len = Math.floor(n - 0.3),
    ap = n - len,
    c = (1 - ap) / (1 + ap),
    b = new Float32Array(len),
    f = new SVF();
  let i = 0,
    prev = 0,
    ax = 0,
    ay = 0,
    lp = 0;
  for (let k = 0; k < len; k++) {
    lp += (noise() - lp) * 0.55;
    b[k] = lp;
  }
  return (t) => {
    const v = b[i],
      x = (v * (1 - damp) + prev * damp) * mute,
      y = c * x + ax - c * ay;
    prev = v;
    ax = x;
    ay = y;
    b[i] = y;
    if (++i === len) i = 0;
    const o = f.run(v, 1500, 0.9);
    return (o.bp * 0.9 + o.lp * 0.7) * Math.min(1, t * 500);
  };
};
const bell = (m) => {
  const f = hz(m);
  return (t) =>
    (Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 7) * Math.sin(TAU * f * 3.5 * t)) + 0.25 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 6)) *
    Math.exp(-t * 4.2) *
    Math.min(1, t * 700);
};
const pad = (m, len, cut) => {
  const f = hz(m),
    d = [-0.09, -0.04, 0.05, 0.1].map((x) => f * 2 ** (x / 12)),
    p = d.map(() => rnd()),
    a = new SVF(),
    b = new SVF();
  return (t) => {
    d.forEach((x, i) => {
      p[i] += x / SR;
    });
    const e = env(t, 0.35, len, 0.6),
      c = cut * (0.75 + 0.25 * Math.sin(t * 1.1 + m));
    return [
      a.run(saw(p[0], d[0] / SR) + saw(p[2], d[2] / SR), c, 0.7).lp * e * 0.5,
      b.run(saw(p[1], d[1] / SR) + saw(p[3], d[3] / SR), c, 0.7).lp * e * 0.5,
    ];
  };
};
// A sung-style "ah / oh" chop made with formant filters
const VOWEL = { a: [760, 1180, 2700], o: [450, 820, 2600], e: [480, 1850, 2600], i: [310, 2250, 3000] };
const chop = (m, len, v1 = 'a', v2 = 'o') => {
  const F = [0, 1, 2].map(() => new SVF());
  let p = 0;
  return (t) => {
    const k = clamp01(t / len),
      f = hz(m) * (1 - 0.06 * Math.exp(-t * 40)) * (1 + 0.006 * Math.sin(t * 36));
    p += f / SR;
    const s = saw(p, f / SR) + noise() * 0.06;
    return (
      (F[0].run(s, VOWEL[v1][0] * (1 - k) + VOWEL[v2][0] * k, 7).bp +
        F[1].run(s, VOWEL[v1][1] * (1 - k) + VOWEL[v2][1] * k, 9).bp * 0.7 +
        F[2].run(s, 2700, 8).bp * 0.3) *
      env(t, 0.012, len, 0.05)
    );
  };
};
const reese = (m, len) => {
  const f = hz(m),
    d = [0.988, 1, 1.013],
    p = [0, 0.3, 0.6],
    a = new SVF(),
    b = new SVF();
  let s = 0;
  return (t) => {
    d.forEach((x, i) => {
      p[i] += (f * 2 * x) / SR;
    });
    s += f / SR;
    const w = saw(p[0], (f * 2) / SR) + saw(p[1], (f * 2) / SR),
      v = saw(p[2], (f * 2) / SR) + saw(p[1], (f * 2) / SR),
      c = 380 + 330 * Math.sin(t * 2.6) + 500 * Math.exp(-t * 7),
      e = env(t, 0.006, len, 0.05),
      q = Math.sin(s * TAU) * 0.8;
    return [(q + Math.tanh(a.run(w, c, 1.6).lp * 1.3) * 0.42) * e, (q + Math.tanh(b.run(v, c * 1.07, 1.6).lp * 1.3) * 0.42) * e];
  };
};

// Slap bass: round notes, plus a bright "pop" for the octave jumps
const slap = (m, len, pop) => {
  const f = hz(m),
    a = new SVF(),
    s = pluck(m + 12, 0.35, 0.985);
  let p = 0;
  return (t, i) => {
    p += f / SR;
    const w = saw(p, f / SR) * 0.6 + Math.sin(TAU * p) * 0.8;
    return (
      (Math.tanh(a.run(w, 220 + (pop ? 2600 : 1300) * Math.exp(-t * (pop ? 26 : 18)), 1.5).lp * 1.6) * 0.72 +
        s(t, i) * (pop ? 0.7 : 0.25)) *
      env(t, 0.003, len, 0.04) *
      Math.exp(-t * 1.6)
    );
  };
};
// Wah guitar scratch
const wah = (m, up) => {
  const g = pluck(m, 0.4, 0.965),
    f = new SVF();
  return (t, i) =>
    f.run(g(t, i) + noise() * 0.25 * Math.exp(-t * 90), up ? 600 + 9000 * Math.min(t, 0.18) : 2200 - 7000 * Math.min(t, 0.18), 3.5).bp * 2;
};
const brass = (m, len) => {
  const f = hz(m),
    a = new SVF();
  let p = 0,
    q = 0.3;
  return (t) => {
    p += (f * 0.996) / SR;
    q += (f * 1.004) / SR;
    return (
      a.run(saw(p, f / SR) + saw(q, f / SR), 500 + 3200 * Math.min(1, t * 22) * Math.exp(-t * 7), 0.9).lp * env(t, 0.012, len, 0.05) * 0.5
    );
  };
};

// ---------- The tune ----------
const CH = {
  Db: [37, [53, 56, 60, 63]],
  Eb: [39, [55, 58, 60, 65]],
  Cm: [36, [55, 58, 62, 63]],
  Fm: [41, [56, 60, 63, 67]],
  C7: [36, [52, 56, 58, 61]],
  Bb: [34, [56, 60, 61, 65]],
};
const SONG = ['Db', 'Eb', 'Cm', 'Fm', 'Db', 'C7', 'Fm', 'Bb', 'Db', 'Eb', 'Cm', 'Fm', 'Db', 'C7', 'Bb', 'C7'].map((k) => CH[k]);
const at = (bar, step, swing = 0) => (bar * 16 + step + (step % 2 >= 1 ? swing : 0)) * STEP;
const hum = (x = 0.004) => (rnd() - 0.5) * x;
// The hook, shared by all three versions: [bar in phrase, step, note, length in steps]
const HOOK = [
  [0, 0, 72, 3],
  [0, 3, 75, 3],
  [0, 6, 77, 4],
  [0, 11, 75, 2],
  [0, 14, 72, 2],
  [1, 2, 70, 4],
  [1, 8, 72, 3],
  [1, 11, 67, 4],
  [2, 0, 70, 3],
  [2, 3, 72, 3],
  [2, 6, 75, 5],
  [2, 12, 74, 2],
  [2, 14, 70, 2],
  [3, 2, 68, 4],
  [3, 8, 67, 6],
];
const duckFrom = (hits, depth, rel) => {
  const d = new Float32Array(N).fill(1);
  hits.forEach((t) => {
    const s = Math.round(t * SR);
    for (let i = 0; i < rel * SR; i++) {
      const j = (s + i) % N,
        k = 1 - depth * (1 - i / (rel * SR)) ** 2;
      d[j] = Math.min(d[j], k);
    }
  });
  return d;
};

function hollow() {
  // Inside a project: the same tune at double speed
  const dr = new Track(),
    ba = new Track(),
    mu = new Track(),
    le = new Track(),
    vo = new Track(),
    kicks = [],
    h = 0.5;
  SONG.forEach(([root, notes], b) => {
    for (let half = 0; half < 2; half++) {
      const o = half * 8,
        fill = b % 4 === 3 && half;
      (fill ? [0, 5, 10, 13] : [0, 10]).forEach((s) => {
        kicks.push(at(b, o + s * h));
        dr.put(at(b, o + s * h), 0.4, drum.kick(0.2, 210), 0.78);
      });
      (fill ? [4, 7, 12, 14, 15] : [4, 12]).forEach((s) => dr.put(at(b, o + s * h), 0.3, drum.snare(0.15, 215), s % 4 ? 0.3 : 0.62));
      [7, 9, 15].forEach((s) => rnd() < 0.8 && dr.put(at(b, o + s * h), 0.2, drum.snare(0.07, 240), 0.13));
      for (let s = 0; s < 16; s++)
        dr.put(at(b, o + s * h) + hum(0.003), 0.1, drum.hat(s % 4 === 2 ? 26 : 75), s % 2 ? 0.045 : 0.105, s % 2 ? -0.3 : 0.25);
    }
    [
      [0, 5.5, 0],
      [6, 3.5, 0],
      [10, 2.6, 12],
      [13, 2.7, 7],
    ].forEach(([s, l, x]) => ba.put(at(b, s), l * STEP + 0.06, reese(root + (x === 12 ? 12 : x === 7 ? -5 : 0), l * STEP), 0.28));
    [0, 3, 6, 11, 14].forEach((s) => notes.forEach((n, i) => mu.put(at(b, s), 0.5, pad(n + 12, 0.02, 2600), 0.1, (i - 1.5) * 0.4)));
    notes.forEach((n, i) => mu.put(at(b, 0), 16 * STEP + 0.7, pad(n, 16 * STEP - 0.1, 1000), 0.06, (i - 1.5) * 0.4));
    if (b >= 8)
      for (let s = 0; s < 32; s++)
        if (s % 3 !== 2) le.put(at(b, s * h), 0.5, bell(notes[(s * 3 + b) % 4] + 12 + (s % 8 > 5 ? 12 : 0)), 0.055, Math.sin(s) * 0.6);
  });
  HOOK.forEach(([b, s, m, l]) =>
    [0, 4, 8, 12].forEach((o) => {
      if (o % 8 === 0) le.put(at(b + o, s), 1, bell(m), 0.15, 0.1);
      else vo.put(at(b + o, s), l * STEP + 0.1, chop(m - 12, l * STEP * 0.7, 'e', 'a'), 0.22, 0);
    }),
  );
  const d = duckFrom(kicks, 0.5, 0.15),
    m = new Track();
  return m
    .add(dr.drive(1.35))
    .add(ba, 0.9, duckFrom(kicks, 0.65, 0.1))
    .add(mu, 1, d)
    .add(le, 1, d)
    .add(vo, 0.9, d)
    .add(le.echo(STEP * 1.5, 0.4), 0.45)
    .add(vo.echo(STEP * 3, 0.45, 2200), 0.55)
    .add(mu.reverb(0.84), 0.5, d)
    .add(le.reverb(0.86), 0.6)
    .add(dr.reverb(0.65, 0.5), 0.16);
}

// Laid-back lo-fi funk: swung drums, slap bass, electric piano and guitar. The city gets the
// bright version, with bells and a sung hook; the TV room hears it through an old speaker.
function funk(bright) {
  const dr = new Track(),
    ba = new Track(),
    ke = new Track(),
    gt = new Track(),
    cr = new Track(),
    sw = 0.3,
    kicks = [];
  SONG.forEach(([root, notes], b) => {
    const p = b % 4;
    (p % 2 ? [0, 7, 10] : [0, 10]).forEach((s) => {
      kicks.push(at(b, s, sw));
      dr.put(at(b, s, sw), 0.45, drum.kick(0.24, 110), 0.72);
    });
    [4, 12].forEach((s) => {
      dr.put(at(b, s) + 0.012, 0.3, drum.snare(0.13, 205), 0.42);
      dr.put(at(b, s) + 0.008, 0.1, drum.rim(), 0.12, 0.2);
      dr.put(at(b, s) + 0.01, 0.35, drum.clap(), 0.16, -0.1);
    });
    if (p === 3) dr.put(at(b, 15, sw), 0.2, drum.snare(0.08, 220), 0.14);
    for (let s = 0; s < 16; s += 2) dr.put(at(b, s) + hum(0.008), 0.1, drum.hat(s === 14 ? 20 : 60), s % 4 ? 0.12 : 0.075, 0.2);
    for (let s = 1; s < 16; s += 2) dr.put(at(b, s, sw) + hum(0.008), 0.1, drum.shaker(), 0.07, -0.35);
    // Walking funk bass
    [
      [0, 2.6, 0],
      [3, 0.8, 12],
      [5, 0.6, 0],
      [6, 1.6, 7],
      [8, 1.2, 0],
      [10, 1.6, 0],
      [13, 0.9, 10],
      [14, 1.6, 12],
    ].forEach(([s, l, x]) => ba.put(at(b, s, sw), l * STEP + 0.1, slap(root + x, l * STEP, x >= 10), x >= 10 ? 0.4 : 0.52));
    notes.forEach((n, i) => {
      ke.put(at(b, 0) + i * 0.011, 3.1, rhodes(n, STEP * 6.5), 0.13, (i - 1.5) * 0.25);
      ke.put(at(b, p % 2 ? 9 : 7, sw) + i * 0.007, 2.6, rhodes(n + (i === 0 ? 12 : 0), STEP * (p % 2 ? 5 : 7)), 0.1, (i - 1.5) * 0.25);
    });
    [
      [2, 0.35],
      [5, 0.25],
      [6, 0.35],
      [11, 0.3],
      [13, 0.22],
      [14, 0.35],
    ].forEach(([s, g]) =>
      notes.slice(1).forEach((n, i) => gt.put(at(b, s, sw) + i * 0.005, 0.24, wah(n + 12, s % 4 === 2), g * 0.55, 0.5)),
    );
  });
  HOOK.forEach(([b, s, m, l]) => [0, 8].forEach((o) => gt.put(at(b + o, s, sw) + hum(0.01), 1.3, pluck(m - 12, 0.42, 0.9975), 0.62, -0.3)));
  [
    [4, 2, 68],
    [4, 6, 72],
    [4, 9, 75],
    [5, 0, 73],
    [5, 6, 70],
    [6, 3, 72],
    [6, 6, 75],
    [6, 10, 79],
    [7, 0, 77],
    [7, 7, 73],
    [7, 10, 72],
  ].forEach(([b, s, m]) => [0, 8].forEach((o) => gt.put(at(b + o, s, sw), 1.4, pluck(m - 12, 0.42, 0.9975), 0.55, -0.3)));
  // Horn stabs and a vocal answer at the end of every four bars
  SONG.forEach(([, notes], b) => {
    if (b % 4 === 3)
      [
        [10, 1.2],
        [13, 0.7],
        [14, 1.5],
      ].forEach(([s, l]) => notes.forEach((n, i) => ke.put(at(b, s, sw), 0.5, brass(n + 12, l * STEP), 0.12, (i - 1.5) * 0.3)));
    if (b % 4 === 1)
      [
        [12, 'e', 'a'],
        [14, 'a', 'o'],
      ].forEach(([s, v1, v2]) => ke.put(at(b, s, sw), 0.4, chop(notes[2], STEP * 1.5, v1, v2), 0.26));
  });
  for (let i = 0; i < 520; i++) {
    const g = rnd() ** 4;
    cr.put((rnd() * N) / SR, 0.004, (t) => noise() * Math.exp(-t * 1400), 0.05 + g * 0.13, noise() * 0.7);
  }
  {
    const f = new SVF();
    cr.put(0, N / SR, () => f.run(noise(), 3200, 0.5).bp * 0.0045);
  }
  const sky = new Track(),
    vo = new Track();
  if (bright) {
    SONG.forEach(([, notes], b) => {
      notes.forEach((n, i) => sky.put(at(b, 0), 16 * STEP + 0.7, pad(n, 16 * STEP - 0.1, b >= 8 ? 1300 : 900), 0.06, (i - 1.5) * 0.4));
      [3, 8, 14].forEach((s, i) => sky.put(at(b, s, sw), 1.1, bell(notes[(i * 2 + b) % 4] + 12), 0.075, (i - 1) * 0.6));
    });
    HOOK.forEach(([b, s, m, l]) =>
      [4, 12].forEach((o) =>
        vo.put(at(b + o, s, sw), l * STEP + 0.1, chop(m - 12, l * STEP * 0.85, l > 3 ? 'a' : 'o', l > 3 ? 'o' : 'a'), 0.15, 0.2),
      ),
    );
  }
  const keys = new Track()
    .add(ke)
    .add(gt, 0.9)
    .add(sky)
    .add(vo)
    .add(vo.echo(STEP * 3, 0.35, 1900), 0.4)
    .add(sky.reverb(0.88), 0.7)
    .add(ke.echo(STEP * 3, 0.25, 1500), 0.2)
    .add(gt.echo(STEP * 3, 0.35, 2000), 0.3)
    .add(ke.reverb(0.78), 0.45)
    .add(gt.reverb(0.8), 0.55);
  if (!bright) keys.filter((t) => 4600 + 500 * Math.sin((t * TAU * 6) / (N / SR)), 0.7);
  const d = duckFrom(kicks, 0.35, 0.2);
  return new Track()
    .add(dr.drive(1.3).filter(bright ? 13000 : 9500, 0.6))
    .add(ba, 0.85)
    .add(keys, 1.1, d)
    .add(cr, bright ? 0.35 : 0.8)
    .add(dr.reverb(0.6, 0.6), 0.12);
}

// ---------- Sound effects ----------
const tone =
  (f, d, fm = 0) =>
  (t) =>
    Math.sin(TAU * f * t + fm * Math.exp(-t * 60) * Math.sin(TAU * f * 2.7 * t)) * Math.exp(-t * d) * Math.min(1, t * 2500);
// Small and soft: taps and quiet bells for the little things, and a pocket-sized funk band for
// moving between pages. Everything has a pitch: noise sweeps sound like sand.
const tap = (x, t, g = 1, f = 1500) => {
  x.put(t, 0.05, tone(f, 95, 0.5), 0.2 * g);
  x.put(t, 0.04, tone(f * 0.42, 110), 0.25 * g);
};
// A thump under the big moments
const thump = (x, t, g = 1, low = 46) => {
  let p = 0;
  x.put(
    t,
    0.32,
    (u) => {
      p += (low + 130 * Math.exp(-u * 38)) / SR;
      return Math.sin(TAU * p) * Math.exp(-u * 11) * Math.min(1, u * 900);
    },
    0.62 * g,
  );
};
// A synth gliding from one note to another, m0 to m1
const zip = (m0, m1, len, bright = 5) => {
  const f = new SVF();
  let p = 0;
  return (t) => {
    const k = clamp01(t / len),
      freq = hz(m0 + (m1 - m0) * k * k * (3 - 2 * k));
    p += freq / SR;
    const v = saw(p, freq / SR) * 0.5 + Math.sin(TAU * p) * 0.6;
    return f.run(v, Math.min(5200, freq * bright), 1.3).lp * Math.sin(Math.PI * k) ** 0.6;
  };
};
// A record scratch, made from a pitched voice pushed back and forth
const scratch = (x, t, g = 1, pan = 0) => {
  zipAt(x, t, 53, 74, 0.075, 0.34 * g, pan);
  zipAt(x, t + 0.07, 76, 58, 0.085, 0.3 * g, pan);
};
const zipAt = (x, t, m0, m1, len, g, pan = 0, bright = 5) => x.put(t, len, zip(m0, m1, len, bright), g, pan);
// A round arcade blip
const blip = (x, t, m, g = 1, pan = 0) =>
  x.put(
    t,
    0.2,
    (u) => {
      const f = hz(m),
        a = Math.exp(-u * 19) * Math.min(1, u * 1500);
      return (Math.sin(TAU * f * u) + 0.32 * Math.sin(TAU * f * 3 * u) * Math.exp(-u * 30) + 0.2 * Math.sin(TAU * f * 2 * u)) * a;
    },
    0.15 * g,
    pan,
  );
// A short funk chord whose filter snaps shut
const stab = (x, t, notes, len, g = 1) =>
  notes.forEach((m, i) =>
    [-0.06, 0.06].forEach((off) => {
      const f = new SVF(),
        freq = hz(m + off);
      let p = i * 0.37 + off;
      x.put(
        t,
        len + 0.12,
        (u) => {
          p += freq / SR;
          return f.run(saw(p, freq / SR), 500 + 3600 * Math.exp(-u * 13), 1).lp * env(u, 0.003, len * 0.4, len * 0.6 + 0.1);
        },
        0.085 * g,
        off * 8,
      );
    }),
  );
// A plucked bass note with a little growl
const bass = (x, t, m, len, g = 1) => {
  const f = new SVF(),
    freq = hz(m);
  let p = 0;
  x.put(
    t,
    len + 0.08,
    (u) => {
      p += freq / SR;
      return f.run(saw(p, freq / SR) * 0.6 + Math.sin(TAU * p) * 0.7, 240 + 2100 * Math.exp(-u * 24), 1.6).lp * env(u, 0.002, len, 0.07);
    },
    0.42 * g,
  );
};
// name: [seconds, recipe, volume]
const SFX = {
  tick: [0.08, (x) => tap(x, 0, 0.7, 1900)],
  fuzz: [0.08, (x) => tap(x, 0, 0.7, 1300)],
  knob: [
    0.16,
    (x) => {
      tap(x, 0, 1.2, 1100);
      tap(x, 0.055, 0.9, 1500);
    },
  ],
  select: [
    0.5,
    (x) => {
      tap(x, 0);
      x.put(0.01, 0.4, tone(hz(77), 13), 0.16, -0.15);
      x.put(0.075, 0.42, tone(hz(84), 11), 0.16, 0.15);
    },
  ],
  back: [
    0.45,
    (x) => {
      tap(x, 0, 1, 1200);
      x.put(0.01, 0.36, tone(hz(77), 14), 0.15, 0.15);
      x.put(0.075, 0.36, tone(hz(72), 12), 0.16, -0.15);
    },
  ],
  dive: [
    2.4,
    (x) => {
      // Scratch and hit as the name slams in, a climbing run as the camera falls, then it lands at 1.15s
      scratch(x, 0, 0.9, -0.3);
      thump(x, 0.12);
      bass(x, 0.12, 41, 0.13);
      stab(x, 0.12, [60, 63, 68, 72], 0.16);
      [65, 68, 70, 72, 75, 77, 80, 84].forEach((m, i) =>
        blip(x, 0.46 + i * 0.082 - i * i * 0.0014, m, 0.5 + i * 0.075, i % 2 ? 0.35 : -0.35),
      );
      zipAt(x, 0.5, 41, 65, 0.6, 0.12, 0, 4);
      thump(x, 1.15, 1.15, 40);
      bass(x, 1.15, 29, 0.34, 1.1);
      stab(x, 1.15, [56, 60, 63, 67], 0.34, 1.1);
      x.put(1.17, 1.1, bell(84), 0.07, 0.35);
      x.put(1.26, 1.1, bell(79), 0.05, -0.35);
    },
    0.74,
  ],
  surface: [
    0.7,
    (x) => {
      // The run again, tumbling back down
      [80, 75, 72, 68].forEach((m, i) => blip(x, i * 0.06, m, 0.95 - i * 0.08, 0.4 - i * 0.26));
      thump(x, 0.25, 0.7);
      bass(x, 0.25, 41, 0.12, 0.8);
      stab(x, 0.25, [60, 63, 67], 0.14, 0.7);
    },
    0.64,
  ],
  warp: [
    0.55,
    (x) => {
      // From one project to the next
      scratch(x, 0, 0.75);
      thump(x, 0.13, 0.7);
      bass(x, 0.13, 41, 0.09, 0.8);
      blip(x, 0.13, 77, 0.8, -0.2);
      blip(x, 0.2, 84, 0.8, 0.2);
    },
    0.64,
  ],
  wipe: [
    0.85,
    (x) => {
      // In and out of the TV room: a two-hit bass lick, then the chord
      scratch(x, 0, 0.8, 0.2);
      thump(x, 0.14, 0.85);
      bass(x, 0.14, 41, 0.08);
      bass(x, 0.26, 44, 0.06, 0.85);
      thump(x, 0.35, 0.8);
      bass(x, 0.35, 46, 0.16);
      stab(x, 0.35, [61, 65, 68, 72], 0.2);
      blip(x, 0.35, 80, 0.6, 0.3);
      blip(x, 0.43, 84, 0.6, -0.3);
    },
    0.54,
  ],
  tv: [
    0.55,
    (x) => {
      tap(x, 0, 1.2, 1100);
      tap(x, 0.06, 0.8, 1600);
      x.put(0.07, 0.45, bell(72), 0.09);
    },
  ],
  on: [
    1.3,
    (x) => {
      // The needle finds the groove
      tap(x, 0, 1.1, 700);
      [0.09, 0.16, 0.21, 0.31, 0.44].forEach((t, i) => x.put(t, 0.006, (u) => noise() * Math.exp(-u * 1200), 0.16, i % 2 ? 0.4 : -0.4));
      [65, 72, 79].forEach((m, i) => x.put(0.2 + i * 0.09, 1, bell(m), 0.1, (i - 1) * 0.4));
    },
  ],
  secret: [
    1.7,
    (x) => {
      [65, 68, 72, 77, 80, 84].forEach((m, i) => x.put(i * 0.085, 1.2, bell(m), 0.1, Math.sin(i * 2) * 0.5));
    },
  ],
};

// ---------- Export ----------
const only = process.argv.slice(2),
  wanted = (name) => !only.length || only.includes(name);
mkdirSync(OUT, { recursive: true });
function encode(name, L, R, args) {
  const b = Buffer.alloc(L.length * 8);
  for (let i = 0; i < L.length; i++) {
    b.writeFloatLE(L[i], i * 8);
    b.writeFloatLE(R[i], i * 8 + 4);
  }
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', SR, '-ac', 2, '-i', '-', ...args, `${OUT}/${name}.mp3`], {
    input: b,
    maxBuffer: 1e9,
  });
  if (r.status !== 0) throw new Error(String(r.stderr));
}
const level = (x, target, limit) => {
  // Match loudness by RMS, then soft-limit the peaks
  let s = 0;
  for (let i = 0; i < x.n; i++) s += x.L[i] ** 2 + x.R[i] ** 2;
  const g = target / Math.sqrt(s / x.n / 2),
    lim = (v) => {
      const a = Math.abs(v);
      return a < limit ? v : Math.sign(v) * (limit + (0.9 - limit) * Math.tanh((a - limit) / (0.9 - limit)));
    };
  for (let i = 0; i < x.n; i++) {
    x.L[i] = lim(x.L[i] * g);
    x.R[i] = lim(x.R[i] * g);
  }
  return x;
};
const PAD = Math.round(0.25 * SR); // Extra audio on both sides so MP3 padding can't cause a gap in the loop
for (const [name, make] of [
  ['city', () => funk(true)],
  ['hollow', hollow],
  ['room', () => funk(false)],
]) {
  if (!wanted(name)) continue;
  seed = 67;
  const x = level(make(), 0.14, 0.6),
    n = N + PAD * 2,
    L = new Float32Array(n),
    R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = (i - PAD + N) % N;
    L[i] = x.L[j];
    R[i] = x.R[j];
  }
  encode(name, L, R, ['-c:a', 'libmp3lame', '-b:a', '128k']);
}
if (wanted('sfx')) {
  seed = 67;
  const map = {},
    gap = 0.12,
    total = Object.values(SFX).reduce((s, [d]) => s + d + gap, gap),
    sheet = new Track(Math.ceil(total * SR));
  let t0 = gap;
  for (const [name, [dur, make, volume = 1]] of Object.entries(SFX)) {
    const x = new Track(Math.ceil((dur + 0.05) * SR));
    make({ put: (t, d, f, g, p) => x.put(t, Math.min(d, dur - t), f, g * volume, p) });
    const fade = 0.02 * SR,
      len = Math.round(dur * SR),
      s = Math.round(t0 * SR);
    for (let i = 0; i < len; i++) {
      const k = Math.min(1, (len - i) / fade);
      sheet.L[s + i] = Math.tanh(x.L[i]) * k * 0.9;
      sheet.R[s + i] = Math.tanh(x.R[i]) * k * 0.9;
    }
    map[name] = [+t0.toFixed(3), dur];
    t0 += dur + gap;
  }
  encode('sfx', sheet.L, sheet.R, ['-c:a', 'libmp3lame', '-b:a', '128k']);
  writeFileSync('src/audio/manifest.json', `${JSON.stringify({ loop: N / SR, pad: PAD / SR, sfx: map }, null, 2)}\n`);
}
