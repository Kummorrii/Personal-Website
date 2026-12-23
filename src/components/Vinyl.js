import { useEffect, useState } from 'react';
import { theme } from '../content';

const SHOW_FOR = 5000;

// The record in the corner. Click it to start or stop the music; a card slides out to say
// what is playing, then tucks itself away again. On phones the sound button in the top bar is the
// record, and only the card shows.
export default function Vinyl({ playing, onToggle }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(playing);
    if (!playing) return undefined;
    const timer = setTimeout(() => setOpen(false), SHOW_FOR);
    return () => clearTimeout(timer);
  }, [playing]);

  return (
    <section className={`vinyl ${playing ? 'playing' : ''} ${open ? 'open' : ''}`} aria-label="Music">
      <button type="button" className="disc" aria-label="Music" aria-pressed={playing} onClick={onToggle}>
        <span style={{ '--cover': `url("${theme.cover}")` }} />
      </button>
      <div className="song">
        <span role="status">{playing && 'Playing now:'}</span>
        <b>{theme.name}</b>
        <span>{theme.by}</span>
      </div>
    </section>
  );
}
