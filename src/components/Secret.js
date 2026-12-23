import { useEffect, useRef } from 'react';
import { pages } from '../content';

// The hidden channel: turn a TV's knob five times to find it, then pull for a random project
export default function Secret({ pulled, pulling, onPull, onOpen, onLeave }) {
  const box = useRef(null);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  const project = !pulling && pulled !== null ? pages[pulled] : null;

  return (
    <section className="txt copy proj secret" aria-label="Hidden channel" tabIndex={-1} ref={box}>
      <div role="status" style={{ '--i': 1 }}>
        <p className="lead">{project ? `You pulled ${project.name}!` : pulling ? 'Pulling...' : 'You found the hidden channel.'}</p>
        <p className="meta">
          {project ? `Five stars. ${project.lead}` : pulling ? 'Here it comes.' : 'Pull for a random project. Every one is five stars.'}
        </p>
      </div>
      <div className="act" style={{ '--i': 2 }}>
        {project && (
          <button type="button" className="btn" onClick={() => onOpen(pulled)}>
            Open {project.name}
          </button>
        )}
        <button type="button" className={project ? 'btn alt' : 'btn'} aria-disabled={pulling} onClick={onPull}>
          {project ? 'Pull again' : 'Pull'}
        </button>
        <button type="button" className="btn alt" onClick={onLeave}>
          Change channel
        </button>
      </div>
    </section>
  );
}
