import { FaReact } from 'react-icons/fa6';
import { SiGodotengine, SiPython, SiScikitlearn, SiThreedotjs, SiTypescript } from 'react-icons/si';
import { pages } from '../content';

const ICONS = {
  React: FaReact,
  'Three.js': SiThreedotjs,
  TypeScript: SiTypescript,
  Python: SiPython,
  'scikit-learn': SiScikitlearn,
  Godot: SiGodotengine,
};

// "Who I am", laid out like a game's character screen: a cut-out photo, the facts, and the
// skills as discs that open the project each one was used in
export default function Agent({ profile, links, onPick, onHover }) {
  const { photo, facts, skills } = profile;
  return (
    <>
      <div className="figure" aria-hidden="true">
        <div className="slab">
          <div className="ticker disp">
            <span>{`${profile.ticker} `.repeat(4)}</span>
            <span>{`${profile.ticker} `.repeat(4)}</span>
          </div>
        </div>
        <svg viewBox={photo.view} preserveAspectRatio="xMidYMax meet">
          <clipPath id="cut">
            <path d={photo.outline} />
          </clipPath>
          <path className="edge" d={photo.outline} />
          <image href={photo.src} width={photo.width} height={photo.height} clipPath="url(#cut)" />
        </svg>
      </div>
      <section className="txt copy proj agent">
        <p className="lead" style={{ '--i': 1 }}>
          {profile.lead}
        </p>
        <dl style={{ '--i': 2 }}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="discs" style={{ '--i': 3 }} aria-label="Skills, and where I used them">
          {skills.map(([skill, id]) => {
            const Icon = ICONS[skill];
            const to = pages.findIndex((p) => p.id === id);
            return (
              <li key={skill} style={{ '--k': pages[to].accent }}>
                <button type="button" onClick={() => onPick(to)} onPointerEnter={onHover}>
                  <span>
                    <Icon aria-hidden="true" />
                  </span>
                  <b>{skill}</b>
                  <small>{pages[to].name}</small>
                </button>
              </li>
            );
          })}
        </ul>
        {links}
      </section>
    </>
  );
}
