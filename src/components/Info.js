import { TVS, pages } from '../content';
import Agent from './Agent';
import Nameplate, { plateClass } from './Nameplate';

function Actions({ links }) {
  return (
    <div className="act" style={{ '--i': 4 }}>
      {links.map(([label, href], i) => (
        <a
          key={label}
          className={i ? 'btn alt' : 'btn'}
          href={href}
          {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
        >
          {label}
        </a>
      ))}
    </div>
  );
}

const Points = ({ items }) => (
  <ul className="points" style={{ '--i': 2 }}>
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

// The text for whichever page is open
export default function Info({ page, late, onPick, onHover }) {
  const p = pages[page];

  if (p.kind === 'hollow') {
    return (
      <section className="txt panel" style={{ '--k': p.accent }}>
        <h1 className={plateClass(page)} tabIndex={-1}>
          <Nameplate page={page} />
        </h1>
        <p className="lead" style={{ '--i': 1 }}>
          {p.lead}
        </p>
        <Points items={p.points} />
        <ul className="chips" style={{ '--i': 3 }} aria-label="Built with">
          {p.tools.map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
        <p className="meta" style={{ '--i': 3 }}>
          {p.note}
        </p>
        <Actions links={p.links} />
      </section>
    );
  }

  if (p.kind === 'room') {
    return (
      <section className={`txt copy home ${late ? 'late' : ''}`}>
        <p className="lead">{p.lead}</p>
        <div className="chan" style={{ '--i': 1 }}>
          {TVS.map((i) => (
            <button key={i} type="button" onClick={() => onPick(i)} onPointerEnter={onHover}>
              {pages[i].name}
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (p.profile) return <Agent profile={p.profile} links={<Actions links={p.links} />} onPick={onPick} onHover={onHover} />;

  if (p.kind === 'tv') {
    return (
      <section className="txt copy proj">
        <p className="lead" style={{ '--i': 1 }}>
          {p.lead}
        </p>
        <Points items={p.points} />
        <Actions links={p.links} />
      </section>
    );
  }

  return null;
}
