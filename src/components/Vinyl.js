import { useEffect, useState } from 'react';
import { theme } from '../content';

const SHOW_FOR = 7000;

// The record in the corner. Click it to start or stop the music; a card slides out to say
// what is playing, then tucks itself away again.
export default function Vinyl({ playing, note, onToggle, onSong }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(playing);
    if (!playing) return undefined;
    const timer = setTimeout(() => setOpen(false), SHOW_FOR);
    return () => clearTimeout(timer);
  }, [playing, note]);

  return (
    <section className={`vinyl ${playing ? 'playing' : ''} ${open ? 'open' : ''}`} aria-label="Music">
      <button type="button" className="disc" aria-label="Music" aria-pressed={playing} onClick={onToggle}>
        <span style={{ '--cover': `url("${theme.cover}")` }} />
      </button>
      <div className="song">
        <span role="status">{playing && (note || 'Playing now:')}</span>
        <b>{theme.name}</b>
        <span>{theme.by}</span>
        <button type="button" onClick={onSong}>
          Play 60% Daily
        </button>
      </div>
    </section>
  );
}
