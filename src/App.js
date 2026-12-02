import React, { useEffect, useRef, useState } from 'react';
import './App.css';
import PixelField from './PixelField';
import { FaFacebook, FaInstagram, FaGithub } from 'react-icons/fa';
import {
  FaArrowLeft,
  FaArrowRight,
  FaComputer,
  FaFolderOpen,
  FaHouse,
  FaMagnifyingGlass,
  FaRotate,
  FaTrashCan,
  FaVolumeHigh,
} from 'react-icons/fa6';
import { stack, stackCategories } from './TechStack';

const bio =
  "Hi, I am Glenn Michael L. Orlanes, Second-year BSIT Student studying in Cebu Institute of Technology - University. I have a huge passion for anything tech related such as devices, programming, cybersecurity and more. I am also a massive gamer.";
const interests = [
  'Gaming',
  'Programming',
  'Manhwas/Manga',
  'Anime',
  'Linux Ricing',
  'Project Creation',
];

const competitionImages = [
  {
    src: `${process.env.PUBLIC_URL}/projects/malfunction-team.png`,
    alt: 'The ASA team at Malfunction 2026 after receiving third place',
  },
  {
    src: `${process.env.PUBLIC_URL}/projects/916912026_2956523474721349_4845926324576007386_n.jpg`,
    alt: 'Malfunction 2026 team bags and Steam gift certificates',
  },
  {
    src: `${process.env.PUBLIC_URL}/projects/918723983_1721538909530316_8110921284081029289_n.jpg`,
    alt: 'The team giving thumbs up at Malfunction 2026',
  },
  {
    src: `${process.env.PUBLIC_URL}/projects/925237900_1292767213035841_3422880795060092411_n.jpg`,
    alt: 'The team celebrating Malfunction 2026 with OK hand signs',
  },
];

const projects = [
  {
    id: 'project-cosima',
    title: 'Project Cosima',
    role: 'Creator · 2026',
    team: 'Solo project',
    description:
      'An interactive 3D map of the Milky Way. Fly to any star, galaxy, or nebula, see it up close, and read about it.',
    bullets: [
      'Renders a procedural 60,000-star galaxy with custom GLSL shaders, so rotation, twinkling, and flares run on the GPU.',
      'Places about 40,000 real stars from the HYG catalog at their true 3D positions around the Sun.',
      'Resolves any object name through SIMBAD, then flies the camera there along a smooth arc.',
      'Shows a detail panel on arrival with a real sky image, distance, coordinates, and a Wikipedia summary.',
      'Adds a focus mode with a stylized 3D model matched to the object type, plus NASA’s Astronomy Picture of the Day.',
      'Keeps the NASA API key on the server with small Vercel serverless functions.',
    ],
    tags: ['React', 'TypeScript', 'Three.js', 'GLSL', 'Vite', 'Vercel'],
    href: 'https://github.com/Kummorrii/Project-Cosima',
    liveHref: 'https://project-cosima.vercel.app',
  },
  {
    id: 'game-jam',
    title: 'Game Jam Project',
    role: 'Game Developer · 2026',
    team: 'Team project · Game jam',
    description:
      'A story-driven Godot game set over a night shift in a hospital, where you play a nurse working through quests, dialogue, and levels.',
    bullets: [
      'Built the cutscenes between levels 8 → 9 and 9 → 10, plus scene lighting.',
      'Added the black-screen story text that plays before the main game starts.',
      'Implemented level-start monologues driven by the JSON dialogue system.',
      'Set up menu music, global gameplay music, and dialogue sounds.',
      'Worked alongside teammates on quests, NPCs, and polish through pull requests.',
    ],
    tags: ['Godot 4', 'GDScript', 'Game Jam', 'Teamwork'],
    href: 'https://github.com/Miksz29/game',
  },
  {
    id: 'f1-race-predictor',
    title: 'F1 Race Predictor',
    role: 'ML Engineer · 2026',
    team: 'Solo project',
    description:
      'A self-updating machine learning system that predicts Formula 1 race outcomes from real historical data, then turns those predictions into probabilities with a large-scale simulation.',
    bullets: [
      'Pulls real historical race results via the FastF1 timing library to build the training set.',
      'Engineers per-driver and per-team form features using only past races, avoiding data leakage.',
      'Trains a Random Forest model to predict finishing position, validated against unseen recent races.',
      'Runs a 5,000-race Monte Carlo simulation to produce win, podium, and points probabilities.',
      'Ships an interactive Streamlit + Altair dashboard to explore the predictions.',
      'Refreshes data, retrains, and re-predicts weekly through GitHub Actions with no manual work.',
    ],
    tags: ['Python', 'scikit-learn', 'FastF1', 'Streamlit', 'GitHub Actions'],
    href: 'https://github.com/Kummorrii/f1-race-predictor',
  },
];

const competitionProject = {
  id: 'asa-g',
  title: 'ASA — “Asa ta padulong?”',
  role: 'Project Leader / Lead Developer',
  team: 'The Lorax',
  description:
    'A Cebu-inspired trip-planning app that intentionally makes journeys more complicated, combining map planning, simulated travel, changing traffic, and humorous Bisaya-English interactions.',
  bullets: [
    'Builds interactive trip planning with live map search and routing.',
    'Adds simulated travel, changing traffic conditions, and route redirection.',
    'Uses humorous messages and interactive CAPTCHA challenges to make each journey delightfully inconvenient.',
  ],
  tags: ['React', 'JavaScript', 'Maps', 'Team project', 'Hackathon'],
  href: 'https://github.com/Kummorrii/asa-g',
  liveHref: 'https://asa-phi-five.vercel.app/',
};

const socialLinks = [
  { id: 'instagram', label: 'Instagram', handle: '@roscaelifer__', href: 'https://www.instagram.com/roscaelifer__', icon: <FaInstagram /> },
  { id: 'facebook', label: 'Facebook', handle: 'me.is.glennorlanes', href: 'https://www.facebook.com/me.is.glennorlanes', icon: <FaFacebook /> },
  { id: 'github', label: 'GitHub', handle: '@Kummorrii', href: 'https://github.com/Kummorrii', icon: <FaGithub /> },
];

const browserPages = [
  { id: 'profile', label: 'Profile', path: 'glenn.local/wiki/Glenn_Michael_Orlanes' },
  { id: 'projects', label: 'Projects & Stack', path: 'glenn.local/wiki/Projects_and_stack' },
  { id: 'competitions', label: 'Competitions', path: 'glenn.local/wiki/Competitions' },
  { id: 'socials', label: 'Socials', path: 'glenn.local/wiki/Social_profiles' },
];

function DesktopHomeScreen({ onLaunch }) {
  return (
    <main className="xp-desktop" aria-label="Computer desktop">
      <img
        className="xp-wallpaper"
        src={`${process.env.PUBLIC_URL}/desktop-wallpaper.svg`}
        alt=""
        aria-hidden="true"
      />

      <div className="xp-desktop-icons">
        <div className="xp-desktop-shortcut xp-desktop-shortcut--system" aria-hidden="true">
          <span className="xp-system-icon xp-system-icon--computer"><FaComputer /></span>
          <span>My Computer</span>
        </div>
        <div className="xp-desktop-shortcut xp-desktop-shortcut--system" aria-hidden="true">
          <span className="xp-system-icon xp-system-icon--folder"><FaFolderOpen /></span>
          <span>My Documents</span>
        </div>
        <div className="xp-desktop-shortcut xp-desktop-shortcut--system" aria-hidden="true">
          <span className="xp-system-icon xp-system-icon--recycle"><FaTrashCan /></span>
          <span>Recycle Bin</span>
        </div>

        <button
          className="xp-desktop-shortcut xp-desktop-shortcut--portfolio"
          type="button"
          aria-label="Open Portfolio"
          onClick={onLaunch}
        >
          <img src={`${process.env.PUBLIC_URL}/portfolio-icon.svg`} alt="" />
          <span>Portfolio</span>
        </button>
      </div>

      <div className="xp-taskbar">
        <button className="xp-start-button" type="button" onClick={onLaunch}>
          <span className="xp-start-mark" aria-hidden="true">⊞</span>
          Start
        </button>
        <div className="xp-quick-launch" aria-hidden="true">
          <i className="xp-quick-icon xp-quick-icon--browser" />
          <i className="xp-quick-icon xp-quick-icon--mail" />
          <i className="xp-quick-icon xp-quick-icon--media" />
        </div>
        <button className="xp-task-button" type="button" onClick={onLaunch}>
          <img src={`${process.env.PUBLIC_URL}/portfolio-icon.svg`} alt="" />
          Portfolio
        </button>
        <div className="xp-tray">
          <FaVolumeHigh aria-hidden="true" />
          <span className="xp-clock">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>
    </main>
  );
}

function App() {
  const [hasLaunched, setHasLaunched] = useState(false);
  const [introPhase, setIntroPhase] = useState('off');
  const [activePage, setActivePage] = useState('profile');
  const [pageHistory, setPageHistory] = useState(['profile']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [pageReloadKey, setPageReloadKey] = useState(0);
  const [signalTransition, setSignalTransition] = useState(0);
  const previousPageRef = useRef(activePage);
  const currentPage = browserPages.find((page) => page.id === activePage) || browserPages[0];

  const navigateTo = (pageId) => {
    setActivePage(pageId);
    setPageHistory((history) => [...history.slice(0, historyIndex + 1), pageId]);
    setHistoryIndex((index) => index + 1);
  };

  const goBack = () => {
    if (historyIndex === 0) return;
    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);
    setActivePage(pageHistory[nextIndex]);
  };

  const goForward = () => {
    if (historyIndex >= pageHistory.length - 1) return;
    const nextIndex = historyIndex + 1;
    setHistoryIndex(nextIndex);
    setActivePage(pageHistory[nextIndex]);
  };

  const handleTabKeyDown = (event, pageIndex) => {
    let nextIndex = pageIndex;
    if (event.key === 'ArrowRight') nextIndex = (pageIndex + 1) % browserPages.length;
    else if (event.key === 'ArrowLeft') nextIndex = (pageIndex - 1 + browserPages.length) % browserPages.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = browserPages.length - 1;
    else return;

    event.preventDefault();
    const nextPage = browserPages[nextIndex];
    navigateTo(nextPage.id);
    document.getElementById(`browser-tab-${nextPage.id}`)?.focus();
  };

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setIntroPhase('ready');
      return undefined;
    }

    const glitchTimer = window.setTimeout(() => setIntroPhase('glitching'), 500);
    const powerTimer = window.setTimeout(() => setIntroPhase('powering'), 1550);
    const readyTimer = window.setTimeout(() => setIntroPhase('ready'), 2850);

    return () => {
      window.clearTimeout(glitchTimer);
      window.clearTimeout(powerTimer);
      window.clearTimeout(readyTimer);
    };
  }, []);

  useEffect(() => {
    if (!hasLaunched) return undefined;
    const panel = document.getElementById('browser-page-content');
    if (!panel) return undefined;

    const sections = panel.querySelectorAll('.wiki-reveal');
    if (!('IntersectionObserver' in window)) {
      sections.forEach((section) => section.classList.add('wiki-reveal--visible'));
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('wiki-reveal--visible');
          observer.unobserve(entry.target);
        }
      });
    }, { root: panel, threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [activePage, pageReloadKey, hasLaunched]);

  useEffect(() => {
    if (previousPageRef.current === activePage) return undefined;
    previousPageRef.current = activePage;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    if (Math.random() >= 0.04) {
      setSignalTransition(0);
      return undefined;
    }

    setSignalTransition((transition) => transition + 1);
    const timer = window.setTimeout(() => setSignalTransition(0), 760);
    return () => window.clearTimeout(timer);
  }, [activePage]);

  return (
    <div className={`app app--intro app--intro-${introPhase}`} aria-busy={introPhase !== 'ready'}>
      <div className="bg-static" aria-hidden="true" />
      <PixelField />

      <span className="corner-text corner-text--left">Glenn Michael Orlanes</span>
      <a
        className="corner-text corner-text--right"
        href="mailto:glennmichaelorlanes@gmail.com"
        aria-label="Send email to Glenn"
      >
        glennmichaelorlanes@gmail.com
      </a>

      <div className="tv-set">
        <div className="tv-shell">
          <div className="tv-bezel">
            <div className="tv-screen">
              {!hasLaunched ? (
                <DesktopHomeScreen onLaunch={() => setHasLaunched(true)} />
              ) : (
                <>
              <div className="browser-window browser-window--launch">
                <div className="browser-titlebar">
                  <span className="browser-app-icon"><FaMagnifyingGlass aria-hidden="true" /></span>
                  <span className="browser-window-title">Glennipedia — Windows Internet Explorer</span>
                  <div className="browser-window-actions" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>

                <div className="browser-tabbar" role="tablist" aria-label="Portfolio pages">
                  {browserPages.map((page) => (
                    <button
                      key={page.id}
                      className={`browser-tab${activePage === page.id ? ' browser-tab--active' : ''}`}
                      id={`browser-tab-${page.id}`}
                      type="button"
                      role="tab"
                      aria-selected={activePage === page.id}
                      aria-controls="browser-page-content"
                      onClick={() => navigateTo(page.id)}
                      onKeyDown={(event) => handleTabKeyDown(event, browserPages.indexOf(page))}
                    >
                      <span className={`browser-tab-icon browser-tab-icon--${page.id}`} />
                      {page.label}
                      <span className="browser-tab-close" aria-hidden="true">×</span>
                    </button>
                  ))}
                  <span className="browser-new-tab" aria-hidden="true">+</span>
                </div>

                <div className="browser-toolbar">
                  <button className="browser-nav-button" type="button" aria-label="Back" disabled={historyIndex === 0} onClick={goBack}>
                    <FaArrowLeft aria-hidden="true" />
                  </button>
                  <button className="browser-nav-button" type="button" aria-label="Forward" disabled={historyIndex >= pageHistory.length - 1} onClick={goForward}>
                    <FaArrowRight aria-hidden="true" />
                  </button>
                  <button className="browser-nav-button browser-refresh" type="button" aria-label="Refresh current page" onClick={() => setPageReloadKey((key) => key + 1)}>
                    <FaRotate aria-hidden="true" />
                  </button>
                  <button className="browser-home-button" type="button" aria-label="Go to profile" onClick={() => navigateTo('profile')}>
                    <FaHouse aria-hidden="true" />
                  </button>
                  <div className="browser-address-wrap">
                    <span className="browser-address-lock" aria-hidden="true">&#9679;</span>
                    <span className="browser-address">http://{currentPage.path}</span>
                  </div>
                  <span className="browser-tools-dots" aria-hidden="true">•••</span>
                </div>

                <main
                  className={`browser-page browser-page--${activePage}`}
                  id="browser-page-content"
                  role="tabpanel"
                  aria-labelledby={`browser-tab-${activePage}`}
                  key={`${activePage}-${pageReloadKey}`}
                >
                  {activePage === 'profile' && (
                    <article className="wiki-article">
                      <header className="wiki-heading wiki-reveal">
                        <h1>Glenn Michael Orlanes</h1>
                        <p className="wiki-subtitle">Student, software developer, and technology enthusiast</p>
                      </header>

                      <div className="wiki-layout">
                        <aside className="wiki-infobox wiki-reveal" aria-label="Profile summary">
                          <h2>Glenn Michael Orlanes</h2>
                          <img src={`${process.env.PUBLIC_URL}/profile.jpg`} alt="Glenn Michael Orlanes" />
                          <table>
                            <tbody>
                              <tr><th>Occupation</th><td>Student · Developer</td></tr>
                              <tr><th>Education</th><td>Cebu Institute of Technology - University</td></tr>
                              <tr><th>Interests</th><td>Programming, gaming, and creative projects</td></tr>
                            </tbody>
                          </table>
                        </aside>

                        <div className="wiki-body">
                          <section className="wiki-section wiki-reveal" id="overview">
                            <h2>Overview</h2>
                            <p>{bio}</p>
                            <p>
                              This site collects selected work, technologies, competition experience, and social profiles in one place.
                            </p>
                          </section>

                          <section className="wiki-section wiki-reveal" id="interests">
                            <h2>Interests</h2>
                            <ul className="wiki-inline-list">
                              {interests.map((interest) => <li key={interest}>{interest}</li>)}
                            </ul>
                          </section>

                          <nav className="wiki-page-links wiki-reveal" aria-label="Related pages">
                            <span>Related pages:</span>
                            {browserPages.slice(1).map((page) => (
                              <a href={`#${page.id}`} key={page.id} onClick={(event) => { event.preventDefault(); navigateTo(page.id); }}>
                                {page.label}
                              </a>
                            ))}
                          </nav>
                        </div>
                      </div>
                    </article>
                  )}

                  {activePage === 'projects' && (
                    <article className="wiki-article">
                      <header className="wiki-heading wiki-reveal">
                        <h1>Projects and technology stack</h1>
                        <p className="wiki-subtitle">Selected software, game development, and machine learning work</p>
                      </header>

                      <div className="wiki-layout">
                        <nav className="wiki-toc wiki-reveal" aria-label="Contents">
                          <h2>Contents</h2>
                          <a href="#selected-projects">1. Selected projects</a>
                          {projects.map((project, index) => <a href={`#${project.id}`} key={project.id}>1.{index + 1}. {project.title}</a>)}
                          <a href="#technology-stack">2. Technology stack</a>
                        </nav>

                        <div className="wiki-body">
                          <section className="wiki-section wiki-reveal" id="selected-projects">
                            <h2>Selected projects</h2>
                            {projects.map((project, index) => (
                              <article className="wiki-project wiki-reveal" id={project.id} key={project.id}>
                                <h3>{index + 1}. {project.title}</h3>
                                <table className="wiki-table">
                                  <tbody>
                                    <tr><th>Role</th><td>{project.role}</td></tr>
                                    <tr><th>Team</th><td>{project.team}</td></tr>
                                    <tr><th>Technologies</th><td>{project.tags.join(' · ')}</td></tr>
                                  </tbody>
                                </table>
                                <p>{project.description}</p>
                                <ul>
                                  {project.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                                </ul>
                                <p className="wiki-reference-links">
                                  <a href={project.href} target="_blank" rel="noopener noreferrer">Source repository</a>
                                  {project.liveHref && <a href={project.liveHref} target="_blank" rel="noopener noreferrer">Live project</a>}
                                </p>
                              </article>
                            ))}
                          </section>

                          <section className="wiki-section wiki-reveal" id="technology-stack">
                            <h2>Technology stack</h2>
                            <p>Languages, frameworks, and tools used across personal and team projects.</p>
                            {stackCategories.map((category) => (
                              <section className="wiki-stack-category" key={category.label}>
                                <h3>{category.label}</h3>
                                <ul className="wiki-tech-list">
                                  {category.items.map((itemName) => {
                                    const technology = stack.find((item) => item.name === itemName);
                                    return <li key={itemName}><span aria-hidden="true">{technology?.icon}</span>{itemName}</li>;
                                  })}
                                </ul>
                              </section>
                            ))}
                          </section>
                        </div>
                      </div>
                    </article>
                  )}

                  {activePage === 'competitions' && (
                    <article className="wiki-article">
                      <header className="wiki-heading wiki-reveal">
                        <h1>Competitions</h1>
                        <p className="wiki-subtitle">Hackathons and collaborative build events</p>
                      </header>

                      <div className="wiki-layout">
                        <aside className="wiki-infobox wiki-infobox--competition wiki-reveal">
                          <h2>Malfunction 2026</h2>
                          <img src={competitionImages[0].src} alt={competitionImages[0].alt} />
                          <table>
                            <tbody>
                              <tr><th>Event</th><td>Malfunction 2026</td></tr>
                              <tr><th>Project</th><td>{competitionProject.title}</td></tr>
                              <tr><th>Team</th><td>{competitionProject.team}</td></tr>
                              <tr><th>Result</th><td>3rd place</td></tr>
                              <tr><th>Role</th><td>{competitionProject.role}</td></tr>
                            </tbody>
                          </table>
                        </aside>

                        <div className="wiki-body">
                          <section className="wiki-section wiki-reveal">
                            <h2>Malfunction 2026 Hackathon</h2>
                            <p>
                              A day of building with a team at iDE.A’s Malfunction hackathon. The team placed third with ASA, a Cebu-inspired trip-planning app.
                            </p>
                            <p>{competitionProject.description}</p>
                            <ul>
                              {competitionProject.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                            </ul>
                            <p className="wiki-reference-links">
                              <a href={competitionProject.href} target="_blank" rel="noopener noreferrer">ASA source repository</a>
                              <a href={competitionProject.liveHref} target="_blank" rel="noopener noreferrer">Open ASA</a>
                              <a href="https://malfunction.ide-a.org/" target="_blank" rel="noopener noreferrer">Malfunction website</a>
                            </p>
                          </section>

                          <section className="wiki-section wiki-reveal">
                            <h2>Event photographs</h2>
                            <div className="wiki-photo-grid">
                              {competitionImages.map((image) => (
                                <figure key={image.src}>
                                  <img src={image.src} alt={image.alt} loading="lazy" />
                                  <figcaption>{image.alt}</figcaption>
                                </figure>
                              ))}
                            </div>
                          </section>
                        </div>
                      </div>
                    </article>
                  )}

                  {activePage === 'socials' && (
                    <article className="wiki-article">
                      <header className="wiki-heading wiki-reveal">
                        <h1>Social profiles</h1>
                        <p className="wiki-subtitle">Public profiles and contact information</p>
                      </header>

                      <div className="wiki-layout">
                        <nav className="wiki-toc wiki-reveal" aria-label="Contents">
                          <h2>Contents</h2>
                          <a href="#social-accounts">1. Social accounts</a>
                          <a href="#contact">2. Contact</a>
                        </nav>

                        <div className="wiki-body">
                          <section className="wiki-section wiki-reveal" id="social-accounts">
                            <h2>Social accounts</h2>
                            <table className="wiki-table wiki-social-table">
                              <thead><tr><th>Platform</th><th>Username</th><th>Profile</th></tr></thead>
                              <tbody>
                                {socialLinks.map(({ id, label, handle, href, icon }) => (
                                  <tr key={id}>
                                    <th><span className="wiki-social-icon" aria-hidden="true">{icon}</span>{label}</th>
                                    <td>{handle}</td>
                                    <td><a href={href} target="_blank" rel="noopener noreferrer">Visit {label}</a></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </section>

                          <section className="wiki-section wiki-reveal" id="contact">
                            <h2>Contact</h2>
                            <p>Email: <a href="mailto:glennmichaelorlanes@gmail.com">glennmichaelorlanes@gmail.com</a></p>
                          </section>
                        </div>
                      </div>
                    </article>
                  )}
                </main>

                <div className="browser-statusbar">
                  <span>Done</span>
                  <span>{currentPage.label} · Glennipedia, the personal portfolio</span>
                  <span className="browser-zoom">100%</span>
                </div>
              </div>
              {signalTransition > 0 && (
                <div
                  key={signalTransition}
                  className="rgb-transition"
                  aria-hidden="true"
                >
                  <span className="rgb-transition__bars" />
                  <span className="rgb-transition__scan" />
                </div>
              )}
                </>
              )}
              <div className="tv-vhs" aria-hidden="true">
                <span className="tv-vhs__tracking" />
              </div>
            </div>
          </div>

          <div className="tv-controls" aria-hidden="true">
            <span className="tv-brand">GLENN <small>PERSONAL MEDIA · 2011</small></span>
            <span className="tv-speaker-grill" />
            <span className="tv-control-cluster">
              <i className="tv-power-light" />
              <i className="tv-control-knob" />
              <i className="tv-control-knob" />
            </span>
          </div>
        </div>
        <div className="tv-stand" aria-hidden="true" />
      </div>

      <span className="corner-text corner-text--footer">
        &copy; {new Date().getFullYear()} Glenn Michael Orlanes
      </span>

    </div>
  );
}

export default App;
