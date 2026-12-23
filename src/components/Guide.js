import { useCallback, useEffect, useRef, useState } from 'react';
import { guide, pages } from '../content';

const STAY = 6500;
const STROLL = 11000;
const SPOTS = [24, 38, 31, 44]; // Where it wanders to in the city, in % of the window's width

// Gamay, the little robot. The 3D scene draws it on top of this button; this handles what it
// says and where it stands.
export default function Guide({ page, awake, spot, react, play }) {
  const [line, setLine] = useState(null);
  const [stop, setStop] = useState(0);
  const met = useRef(new Set());
  const next = useRef(0);
  const pokes = useRef([]);
  const timer = useRef(0);
  const { id, kind, profile } = pages[page];

  const say = useCallback(
    (what, mood) => {
      clearTimeout(timer.current);
      setLine(what);
      react(mood);
      timer.current = setTimeout(() => setLine(null), what.to ? STAY * 1.5 : STAY);
    },
    [react],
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

  // Stroll about the city, but stand still while talking
  useEffect(() => {
    if (kind !== 'city' || line || !awake) return undefined;
    const walk = setTimeout(() => setStop((s) => (s + 1) % SPOTS.length), STROLL);
    return () => clearTimeout(walk);
  }, [awake, kind, line, stop]);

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

  return (
    <aside className={profile ? 'guide right' : 'guide'} style={{ '--x': `${SPOTS[stop]}%` }} aria-label={`${guide.name}, the guide`}>
      <button type="button" ref={spot} aria-label={`Talk to ${guide.name}`} onClick={poke} />
      <div className="bubble" role="status">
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
