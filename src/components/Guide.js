import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { guide, pages } from '../content';

const STAY = 6000;
const PHONE = 820; // Same as the phone styles in App.css
const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Where Gamay may walk on each kind of page, in pixels: from and to are left edges, deep is how
// far up the floor it can wander, and speech bubbles stay left of edge
function ground({ kind, profile }) {
  const W = window.innerWidth;
  if (W <= PHONE) return { from: 14, to: W - 80, deep: 0, edge: W - 14, phone: true, still: kind === 'tv' };
  if (profile) return { from: W - 84, to: W - 84, deep: 0, edge: W, still: true };
  if (kind === 'city') return { from: 156, to: W * 0.6, deep: 46, edge: W * 0.52 };
  if (kind === 'room') return { from: Math.min(392, W * 0.4), to: W * 0.84, deep: 0, edge: W - 20 };
  if (kind === 'hollow') return { from: 156, to: W * 0.5 - 110, deep: 0, edge: W * 0.52 };
  return { from: 156, to: Math.max(170, W * 0.36), deep: 0, edge: W * 0.52 };
}

// Gamay, the little Bangboo. The 3D scene draws it on top of this button; this handles what it
// says and where it walks.
export default function Guide({ page, awake, spot, react, play }) {
  const [line, setLine] = useState(null);
  const [at, setAt] = useState({ x: 0, y: 0, ms: 0 });
  const place = useRef(null);
  const met = useRef(new Set());
  const next = useRef(0);
  const pokes = useRef([]);
  const timer = useRef(0);
  const { id, kind, profile } = pages[page];

  // Stop wherever it has got to
  const halt = useCallback(() => {
    const [x, y] = (window.getComputedStyle(place.current).translate || '').split(' ').map(parseFloat);
    setAt((was) => ({ x: Number.isFinite(x) ? x : was.x, y: Number.isFinite(y) ? y : 0, ms: 0 }));
  }, []);

  const say = useCallback(
    (what, mood) => {
      clearTimeout(timer.current);
      halt();
      setLine(what);
      react(mood);
      timer.current = setTimeout(() => setLine(null), what.to ? STAY * 1.4 : STAY);
    },
    [halt, react],
  );

  // One hello per page, then it only speaks when spoken to
  useEffect(() => {
    setLine(null);
    next.current = 0;
    clearTimeout(timer.current);
    if (!awake || met.current.has(id)) return undefined;
    timer.current = setTimeout(() => {
      met.current.add(id);
      next.current = 1;
      say(guide.lines[id][0], 'talk');
    }, 1300);
    return () => clearTimeout(timer.current);
  }, [awake, id, say]);

  // Each page has its own floor to stand on
  useLayoutEffect(() => {
    const stand = () => {
      const { from, to, phone } = ground({ kind, profile });
      setAt({ x: phone ? to : from, y: 0, ms: 0 });
    };
    stand();
    window.addEventListener('resize', stand);
    return () => window.removeEventListener('resize', stand);
  }, [id, kind, profile]);

  // Walk somewhere, look around for a moment, then walk on. It stands still to talk.
  useEffect(() => {
    if (line || !awake || prefersStill() || ground({ kind, profile }).still) return undefined;
    let wait;
    const walk = () => {
      const { from, to, deep, phone } = ground({ kind, profile });
      let ms = 0;
      setAt((was) => {
        // Always a proper walk, never a shuffle on the spot
        const width = to - from;
        const least = width * 0.3;
        let x = from + Math.random() * width;
        if (Math.abs(x - was.x) < least) x = was.x - from > width / 2 ? was.x - least : was.x + least;
        const y = -Math.random() * deep;
        ms = (Math.hypot(x - was.x, y - was.y) / (phone ? 48 : 78)) * 1000;
        return { x, y, ms };
      });
      wait = setTimeout(() => {
        if (Math.random() < 0.3) react('happy');
        wait = setTimeout(walk, 1200 + Math.random() * 2600);
      }, ms || 3000);
    };
    wait = setTimeout(walk, 900);
    return () => clearTimeout(wait);
  }, [awake, id, kind, line, profile, react]);

  const poke = () => {
    const now = Date.now();
    pokes.current = [...pokes.current.filter((t) => now - t < 2500), now];
    if (pokes.current.length > 5) {
      pokes.current = [];
      play('back');
      say(guide.dizzy, 'dizzy');
      return;
    }
    play('select');
    const { [id]: lines } = guide.lines;
    say(lines[next.current % lines.length], 'happy');
    next.current += 1;
  };

  // On phones the bubble sits beside Gamay, on whichever side has room. Elsewhere it floats above.
  const { edge, phone } = ground({ kind, profile });
  const beside = phone || profile;
  const left = beside ? at.x > window.innerWidth / 2 - 40 : at.x + 300 > edge && at.x > 340;
  const room = phone ? Math.min(236, (left ? at.x : window.innerWidth - at.x - 66) - 30) : undefined;
  const bubble = `bubble ${beside && !(room < 180) ? 'beside' : 'above'} ${left ? 'left' : ''}`;

  return (
    <aside
      ref={place}
      className="guide"
      style={{ '--x': `${at.x}px`, '--y': `${at.y}px`, '--ms': `${Math.round(at.ms)}ms`, '--far': 1 + at.y / 170 }}
      aria-label={`${guide.name}, the guide`}
    >
      <button type="button" ref={spot} aria-label={`Talk to ${guide.name}`} onClick={poke} />
      <div className={bubble} role="status" style={room >= 180 ? { '--room': `${Math.round(room)}px` } : undefined}>
        {line && (
          <div key={line.text}>
            <b className="disp">{guide.name}</b>
            <p>{line.text}</p>
            {line.to && (
              <a href={line.to} {...(line.to.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>
                {line.label}
              </a>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
