import manifest from './manifest.json';

// Sound effects, plus the site's own soundtrack as a backup for when YouTube is unavailable
// (see NowPlaying). Nothing downloads or plays until the visitor turns sound on.
// The three tracks are the same song at the same tempo, so they can swap places mid-bar.
const TRACKS = { city: 'city', hollow: 'hollow', room: 'room', tv: 'room' };
const MUSIC_VOLUME = 0.42;
const EFFECTS_VOLUME = 0.55;
const STORAGE_KEY = 'glenn-sound';
const file = (name) => `${process.env.PUBLIC_URL}/audio/${name}.mp3`;

const remembered = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
};

export function createSound() {
  let on = false;
  let ctx;
  let effects;
  let shift = 0; // Some browsers keep the MP3's silent lead-in, so measure it
  let music;
  let muffle;
  let output;
  let track = 'city';
  let startedAt = 0;
  let lastTick = 0;
  let disposed = false;
  let needMusic = false; // Only when the YouTube music can't play
  let onWake;
  const players = {};

  const load = async (name) => {
    const response = await fetch(file(name));
    if (!response.ok) throw new Error(`Could not load ${name} audio`);
    return ctx.decodeAudioData(await response.arrayBuffer());
  };

  function fade(param, value, time) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + time);
  }

  function mix(time = 0.9) {
    Object.entries(players).forEach(([name, player]) => {
      if (player.gain) fade(player.gain.gain, name === track ? 1 : 0, time);
    });
  }

  async function addTrack(name) {
    if (players[name]) return;
    players[name] = {};
    try {
      const buffer = await load(name);
      if (disposed) return;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = manifest.pad;
      source.loopEnd = manifest.pad + manifest.loop;
      gain.gain.value = 0;
      source.connect(gain).connect(muffle);
      if (!startedAt) startedAt = ctx.currentTime;
      source.start(0, manifest.pad + ((ctx.currentTime - startedAt) % manifest.loop));
      players[name].gain = gain;
      mix(1.2);
    } catch {
      delete players[name]; // Try again next time this track is needed
    }
  }

  const addMusic = async () => {
    if (!needMusic) return;
    await addTrack(track);
    ['city', 'hollow', 'room'].forEach((name) => on && !disposed && needMusic && addTrack(name));
  };

  async function addEffects() {
    try {
      const buffer = await load('sfx');
      const data = buffer.getChannelData(0);
      const first = data.findIndex((v) => Math.abs(v) > 0.02) / buffer.sampleRate;
      shift = Math.max(0, Math.min(0.08, first - manifest.sfx.tick[0]));
      effects = buffer;
    } catch {
      effects = null;
    }
  }

  function setUp() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    output = ctx.createGain();
    output.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 8;
    music = ctx.createGain();
    music.gain.value = needMusic ? MUSIC_VOLUME : 0;
    muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 18000;
    muffle.connect(music).connect(output);
    output.connect(limiter).connect(ctx.destination);
  }

  async function start() {
    if (!ctx) {
      if (!(window.AudioContext || window.webkitAudioContext)) return;
      setUp();
      const ready = addEffects();
      addMusic();
      ctx.resume();
      fade(output.gain, 1, 0.3);
      await ready;
    } else {
      ctx.resume();
      fade(output.gain, 1, 0.3);
      addMusic();
    }
  }

  function play(name) {
    if (!on || !effects || ctx.state !== 'running') return;
    if (name === 'tick' || name === 'fuzz') {
      if (ctx.currentTime - lastTick < 0.06) return;
      lastTick = ctx.currentTime;
    }
    const [offset, length] = manifest.sfx[name];
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = EFFECTS_VOLUME * (name === 'tick' ? 0.6 : 1);
    source.buffer = effects;
    source.connect(gain).connect(output);
    source.start(0, offset + shift, length);
  }

  // Browsers only allow sound after a click or key press, so a returning visitor's
  // music waits for their first one
  const wake = () => {
    stopWaiting();
    if (!on) return;
    start();
    onWake?.();
  };
  const stopWaiting = () => ['pointerup', 'keydown'].forEach((type) => window.removeEventListener(type, wake));

  // Go quiet when the tab is in the background
  const onVisibility = () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (on) ctx.resume();
  };

  return {
    remembered,
    connect(callback) {
      onWake = callback;
      disposed = false;
      document.addEventListener('visibilitychange', onVisibility);
      if (remembered()) {
        on = true;
        ['pointerup', 'keydown'].forEach((type) => window.addEventListener(type, wake));
      }
    },
    async toggle(next) {
      stopWaiting();
      on = next;
      try {
        window.localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
      } catch {
        // Private browsing: the choice just isn't remembered
      }
      if (on) {
        await start();
        play('on');
      } else if (ctx) {
        fade(output.gain, 0, 0.2);
        window.setTimeout(() => !on && ctx && ctx.suspend(), 260);
      }
    },
    play,
    scene(kind) {
      track = TRACKS[kind];
      if (!ctx || !on || !needMusic) return;
      addTrack(track);
      mix();
    },
    backup(next) {
      needMusic = next;
      if (!ctx) return;
      fade(music.gain, needMusic ? MUSIC_VOLUME : 0, needMusic ? 1.2 : 0.2);
      if (on) addMusic();
    },
    // Muffle the music while falling into a hollow, then open it up on landing
    dive() {
      play('dive');
      if (!ctx || !on) return;
      const now = ctx.currentTime;
      muffle.frequency.cancelScheduledValues(now);
      muffle.frequency.setValueAtTime(9000, now);
      muffle.frequency.exponentialRampToValueAtTime(260, now + 0.55);
      muffle.frequency.setValueAtTime(260, now + 0.6);
      muffle.frequency.exponentialRampToValueAtTime(18000, now + 0.95);
    },
    dispose() {
      disposed = true;
      on = false;
      stopWaiting();
      document.removeEventListener('visibilitychange', onVisibility);
      if (ctx) ctx.close();
      ctx = null;
      effects = null;
      startedAt = 0;
      Object.keys(players).forEach((name) => delete players[name]);
    },
  };
}
