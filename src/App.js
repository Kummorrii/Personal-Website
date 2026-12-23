import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FaVolumeHigh, FaVolumeXmark } from 'react-icons/fa6';
import './App.css';
import { createSound } from './audio/sound';
import BigTitle from './components/BigTitle';
import CutIn from './components/CutIn';
import Guide from './components/Guide';
import Info from './components/Info';
import Secret from './components/Secret';
import Nameplate, { plateClass } from './components/Nameplate';
import SongPlayer from './components/SongPlayer';
import Vinyl from './components/Vinyl';
import { PULL_TIME } from './world/channel';
import { HOLLOWS, ROOM, neighbour, pageFromHash, pages, parentOf, profile, songs } from './content';

const INK = '#17141F';
const kindOf = (page) => pages[page].kind;
const hasTv = (page) => kindOf(page) === 'tv' && !pages[page].profile;
const isTvKind = (kind) => kind === 'room' || kind === 'tv';
// Room for the 60% Daily player on phones: text ends above it (matches --strip in App.css), and
// the city only moves up a little, since the player stands beside it
const STRIP = 228;
const cityStrip = () => (window.innerHeight < 700 ? 118 : 64);
const TURNS = 5; // Turns of a TV's knob to reach the hidden channel
const SEEN = 'glenn-seen';
const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// The opening shot is for a first visit to the home page. Add ?intro to the address to see it again.
const wantsIntro = () => {
  if (prefersStill() || pageFromHash(window.location.hash) !== 0) return false;
  if (new URLSearchParams(window.location.search).has('intro')) return true;
  try {
    return !localStorage.getItem(SEEN);
  } catch {
    return true;
  }
};
const LOAD_LIMIT = 5000; // Don't keep anyone waiting for the intro

const Arrow = ({ to, direction, onClick }) =>
  to >= 0 && (
    <button type="button" className={`arrow ${direction}`} aria-label={pages[to].name || 'Home'} onClick={onClick}>
      <svg width="26" height="46" viewBox="0 0 26 46" fill="currentColor" aria-hidden="true">
        <path d={direction === 'prev' ? 'M16 0h10L13 23l13 23H16L0 26v-6z' : 'M10 0H0l13 23L0 46h10l16-20v-6z'} />
      </svg>
    </button>
  );

export default function App() {
  const [view, setView] = useState(() => ({ page: pageFromHash(window.location.hash), from: null }));
  const [diving, setDiving] = useState(false);
  const [cut, setCut] = useState(null); // The project whose name is slamming across the screen
  const [flat, setFlat] = useState(false); // No 3D available: show a plain version instead
  const [soundOn, setSoundOn] = useState(false);
  const [awake, setAwake] = useState(false); // Waits for a click, like all sound in browsers
  // The opening shot: 'loading', then 'playing', then 'entering' as the page slides in, then null
  const [boot, setBoot] = useState(() => (wantsIntro() ? 'loading' : null));
  const [secret, setSecret] = useState(null); // The hidden channel: { pulled, pulling }
  const { page, from } = view;
  const p = pages[page];
  const kind = p.kind;

  const pageRef = useRef(page);
  const world = useRef(null);
  const busy = useRef(false);
  const queued = useRef(null);
  const sound = useRef(null);
  const wokeAt = useRef(0);
  const host = useRef(null);
  const tag = useRef(null);
  const plates = useRef([]);
  const moveFocus = useRef(false);
  const robot = useRef(null);

  // ---------- Sound ----------
  useEffect(() => {
    const player = createSound();
    sound.current = player;
    player.connect(() => {
      wokeAt.current = Date.now();
      setAwake(true);
    });
    setSoundOn(player.remembered());
    return () => player.dispose();
  }, []);

  const play = useCallback((name) => sound.current?.play(name), []);
  const tick = useCallback(() => play('tick'), [play]);
  const react = useCallback((mood) => world.current?.react(mood), []);
  const toggleSound = () => {
    // A returning visitor's first click wakes the sound, so don't let that same click turn it off
    if (soundOn && Date.now() - wokeAt.current < 400) return;
    setSoundOn(!soundOn);
    setAwake(!soundOn);
    setSong(false);
    setNote('');
    sound.current?.toggle(!soundOn);
  };

  // 60% Daily takes over from the site's own music while its player is open
  const [song, setSong] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => {
    sound.current?.hold(song);
  }, [song]);
  const songFailed = useCallback(() => {
    setNote('YouTube is blocked here');
    setSong(false);
  }, []);
  const strip = song ? (kind === 'city' ? cityStrip() : STRIP) : 0;
  const stripRef = useRef(strip);

  // ---------- The opening shot ----------
  const bootRef = useRef(boot);
  bootRef.current = boot;
  useEffect(() => {
    if (!boot) return undefined;
    if (boot === 'entering') {
      try {
        localStorage.setItem(SEEN, '1');
      } catch {
        /* it will play again next time */
      }
    }
    const skip = () => world.current?.skipIntro();
    const limit = { loading: LOAD_LIMIT, playing: 9000, entering: 1500 }[boot];
    const timer = setTimeout(() => {
      if (boot === 'playing') skip();
      setBoot(null);
    }, limit);
    if (boot === 'playing') {
      window.addEventListener('pointerdown', skip);
      window.addEventListener('keydown', skip);
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [boot]);

  // ---------- The hidden channel ----------
  const turns = useRef(0);
  const hidden = useRef(null);
  const pullTimer = useRef(0);
  const showSecret = useCallback((next) => {
    clearTimeout(pullTimer.current);
    hidden.current = next;
    setSecret(next);
  }, []);
  const pull = useCallback(() => {
    const now = hidden.current;
    if (!now || now.pulling) return;
    const others = HOLLOWS.filter((i) => i !== now.pulled);
    const pulled = others[Math.floor(Math.random() * others.length)];
    play('warp');
    world.current?.channel({ pull: pulled });
    showSecret({ pulled, pulling: true });
    pullTimer.current = setTimeout(() => {
      play('secret');
      showSecret({ pulled, pulling: false });
    }, PULL_TIME * 1000);
  }, [play, showSecret]);
  const turnKnob = useCallback(() => {
    if (hidden.current) {
      pull();
      return;
    }
    turns.current += 1;
    const left = TURNS - turns.current;
    play(left ? 'knob' : 'secret');
    world.current?.turn(left > 0 && left < TURNS - 1 ? `${left} more` : '');
    if (left) return;
    turns.current = 0;
    world.current?.channel({ pull: null });
    showSecret({ pulled: null, pulling: false });
  }, [play, pull, showSecret]);
  const leaveSecret = useCallback(() => {
    turns.current = 0;
    if (!hidden.current) return;
    world.current?.channel(null);
    showSecret(null);
  }, [showSecret]);
  useEffect(() => () => clearTimeout(pullTimer.current), []);

  // ---------- Getting around ----------
  const arrive = useCallback(
    (next, { quiet, landed } = {}) => {
      const previous = pageRef.current;
      const was = kindOf(previous);
      const now = kindOf(next);
      if (!landed) {
        if (isTvKind(was) !== isTvKind(now)) play('wipe');
        else if (now === 'city') play('surface');
        else if (now === 'room') play('back');
        else if (now === 'tv') play('tv');
        else play('warp');
      }
      sound.current?.scene(now);
      leaveSecret();
      pageRef.current = next;
      moveFocus.current = true;
      setView({ page: next, from: previous });
      if (!quiet) window.history.pushState(null, '', next ? `#${pages[next].id}` : window.location.pathname + window.location.search);
    },
    [leaveSecret, play],
  );

  const go = useCallback(
    (next, options = {}) => {
      if (next < 0) return;
      if (busy.current) {
        queued.current = next;
        return;
      }
      if (next === pageRef.current) return;
      if (world.current && !prefersStill() && kindOf(pageRef.current) === 'city' && kindOf(next) === 'hollow') {
        busy.current = true;
        setDiving(true);
        setCut(next);
        sound.current?.dive();
        world.current.dive(next, () => {
          busy.current = false;
          setDiving(false);
          setCut(null);
          arrive(next, { ...options, landed: true });
          const after = queued.current;
          queued.current = null;
          if (after !== null) go(after);
        });
        return;
      }
      arrive(next, options);
    },
    [arrive],
  );

  useEffect(() => {
    const onKey = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') {
        if (hidden.current) leaveSecret();
        else go(parentOf(pageRef.current));
      }
      if (event.key === 'ArrowUp' && !event.repeat && !hidden.current && hasTv(pageRef.current)) turnKnob();
      if (event.key === 'ArrowRight') go(neighbour(pageRef.current, 1));
      if (event.key === 'ArrowLeft') go(neighbour(pageRef.current, -1));
    };
    const onHistory = () => go(pageFromHash(window.location.hash), { quiet: true });
    const onLink = (event) => {
      const link = event.target.closest?.('a[href]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (href.startsWith('#')) {
        event.preventDefault();
        go(pageFromHash(href));
      } else {
        play('select');
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onHistory);
    document.addEventListener('click', onLink);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onHistory);
      document.removeEventListener('click', onLink);
    };
  }, [go, leaveSecret, play, turnKnob]);

  // ---------- The 3D world ----------
  useEffect(() => {
    let live = true;
    const giveUp = () => {
      if (!live) return;
      world.current?.dispose();
      world.current = null;
      busy.current = false;
      setDiving(false);
      setCut(null);
      setBoot(null);
      setFlat(true);
    };
    import('./world/createWorld')
      .then(({ createWorld }) => {
        if (!live) return;
        world.current = createWorld({
          host: host.current,
          tag: tag.current,
          robot: robot.current,
          plates: plates.current,
          page: pageRef.current,
          still: prefersStill(),
          onPick: go,
          onHover: (thing) => play(thing === 'tv' ? 'fuzz' : 'tick'),
          onTurn: turnKnob,
          beat: () => sound.current?.beat() ?? null,
          intro: bootRef.current === 'loading',
          onIntro: (moment) => setBoot(moment === 'start' ? 'playing' : 'entering'),
          onFail: giveUp,
        });
        world.current.setStrip(stripRef.current);
      })
      .catch(giveUp);
    return () => {
      live = false;
      world.current?.dispose();
      world.current = null;
    };
  }, [go, play, turnKnob]);

  useLayoutEffect(() => {
    stripRef.current = strip;
    world.current?.setStrip(strip);
  }, [strip]);

  useLayoutEffect(() => {
    sound.current?.scene(kindOf(page));
    world.current?.setPage(page);
    document.title = `${pages[page].name ? `${pages[page].name} | ` : ''}${profile.name}`;
    if (moveFocus.current) document.querySelector('.app h1')?.focus({ preventScroll: true });
  }, [page]);

  // ---------- Screen ----------
  const tv = isTvKind(kind);
  const slideIn = tv && from !== null && isTvKind(kindOf(from));
  const lightText = tv && p.text !== INK;
  const colors = tv && {
    '--fg': p.text,
    '--title': p.titleColor,
    '--bbg': lightText ? p.titleColor : INK,
    '--bfg': lightText ? INK : '#fff',
  };
  const hoverPlate = (i) => {
    world.current?.hover(i);
    tick();
  };

  return (
    <div
      className={`app ${diving ? 'diving' : ''} ${flat ? 'flat' : ''} ${song ? 'music' : ''} ${boot === 'entering' ? 'entering' : boot ? 'booting' : ''}`}
      data-k={kind}
      style={colors || undefined}
    >
      {slideIn && <div className="bg" key={`bg${from}`} style={{ '--b': pages[from].color }} />}
      {tv && <div className={slideIn ? 'bg in' : 'bg'} key={`bg${page}`} style={{ '--b': p.color }} />}
      {tv && <BigTitle key={page}>{p.title}</BigTitle>}
      <div className="world" ref={host} aria-hidden="true" />
      {flat && p.art && <div className="flat-art" style={{ backgroundImage: `url("${p.art}")` }} />}

      <header className="top">
        {kind === 'city' ? (
          <div className="id">
            <h1 className="disp" tabIndex={-1}>
              {profile.name}
            </h1>
            <p>{profile.intro}</p>
          </div>
        ) : (
          <div className="crumb">
            <button
              type="button"
              className="back"
              aria-label={kind === 'tv' ? 'Back to all TVs' : 'Back to home'}
              onClick={() => go(parentOf(page))}
            >
              <svg width="30" height="24" viewBox="0 0 30 24" fill="none" stroke="currentColor" strokeWidth="4.5" aria-hidden="true">
                <path d="M12 2 4 9l8 7M5 9h13a6 6 0 0 1 0 13h-6" />
              </svg>
            </button>
            <span className="pill where">{kind === 'hollow' ? 'Projects' : kind === 'room' ? 'Home' : 'About me'}</span>
          </div>
        )}
        <div className="corner">
          <button
            type="button"
            className={`pill sound ${soundOn ? 'on' : ''}`}
            aria-label="Sound"
            aria-pressed={soundOn}
            onClick={toggleSound}
          >
            {soundOn ? <FaVolumeHigh aria-hidden="true" /> : <FaVolumeXmark aria-hidden="true" />}
            <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
          </button>
          <nav className="pill links" aria-label="Contact">
            {profile.links.map(([label, href]) => (
              <a
                key={label}
                href={href}
                onPointerEnter={tick}
                {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <div className="plates" role="group" aria-label="Projects" key={flat ? 'flat' : 'world'}>
          {HOLLOWS.map((i, n) => (
            <button
              key={i}
              type="button"
              className={plateClass(i)}
              ref={(el) => {
                plates.current[n] = el;
              }}
              onClick={() => go(i)}
              onPointerEnter={() => hoverPlate(n)}
              onPointerLeave={() => world.current?.hover(-1)}
              onFocus={() => world.current?.hover(n)}
              onBlur={() => world.current?.hover(-1)}
            >
              {flat && <span className="orb" style={{ backgroundImage: `url("${pages[i].art}")` }} />}
              <Nameplate page={i} />
              <i>{pages[i].what}</i>
            </button>
          ))}
        </div>
        {secret ? (
          <Secret
            {...secret}
            onPull={pull}
            onOpen={go}
            onLeave={() => {
              play('tv');
              leaveSecret();
            }}
          />
        ) : (
          <Info key={page} page={page} late={from !== null && !isTvKind(kindOf(from))} onPick={go} onHover={tick} />
        )}
      </main>
      {song ? (
        <SongPlayer songs={songs} quiet={diving} onClose={() => setSong(false)} onFail={songFailed} />
      ) : (
        <Vinyl
          playing={soundOn && awake}
          note={note}
          onToggle={toggleSound}
          onSong={() => {
            setNote('');
            setSong(true);
          }}
        />
      )}

      {!flat && <Guide page={page} awake={!boot && !diving} spot={robot} react={react} play={play} />}
      {cut !== null && <CutIn page={cut} />}

      <Arrow to={neighbour(page, -1)} direction="prev" onClick={() => go(neighbour(page, -1))} />
      <Arrow to={neighbour(page, 1)} direction="next" onClick={() => go(neighbour(page, 1))} />

      <nav className="dock" aria-label="Pages">
        {[...HOLLOWS, ROOM].map((i) => (
          <button
            key={i}
            type="button"
            className={i === ROOM ? 'abt' : undefined}
            style={i === ROOM ? undefined : { '--im': `url("${pages[i].art}")` }}
            aria-current={i === page || (i === ROOM && kind === 'tv') ? 'page' : undefined}
            onClick={() => go(i)}
            onPointerEnter={tick}
          >
            <span>{pages[i].name}</span>
          </button>
        ))}
      </nav>
      <div className="tag" ref={tag} aria-hidden="true" />
      {boot === 'loading' && <div className="cover" />}
    </div>
  );
}
