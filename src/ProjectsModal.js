import React, { useEffect, useState } from 'react';
import { FaGithub, FaTimes } from 'react-icons/fa';
import { FaArrowUpRightFromSquare } from 'react-icons/fa6';

function ProjectCard({ project }) {
  return (
    <article key={project.id} className="project-card-full">
      <h3 className="project-card-full__title">{project.title}</h3>
      <p className="project-card-full__role">{project.role}</p>
      <p className="project-card-full__team">{project.team}</p>
      <p className="project-card-full__description">{project.description}</p>
      <ul className="project-card-full__bullets">
        {project.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
      </ul>
      <div className="project-card-full__tags">
        {project.tags.map((tag) => <span className="tag-chip" key={tag}>{tag}</span>)}
      </div>
      <div className="project-card-full__links">
        <a className="project-card-full__link" href={project.href} target="_blank" rel="noopener noreferrer">
          <FaGithub /> View on GitHub
        </a>
        {project.liveHref && (
          <a className="project-card-full__link" href={project.liveHref} target="_blank" rel="noopener noreferrer">
            <FaArrowUpRightFromSquare /> Open live site
          </a>
        )}
      </div>
    </article>
  );
}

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

function ProjectsModal({ projects, competitionProject, onClose }) {
  const [activeTab, setActiveTab] = useState('projects');
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  useEffect(() => {
    if (activeTab !== 'competitions') return undefined;

    const intervalId = window.setInterval(() => {
      setActiveImage((currentImage) => (currentImage + 1) % competitionImages.length);
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [activeTab]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal glass-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Projects and competitions"
      >
        <div className="modal__header">
          <div>
            <span className="expandable-card__eyebrow">Projects &amp; Competitions</span>
            <p className="modal__hint">Press Esc or use the close button to exit</p>
          </div>
          <button className="modal__close" onClick={onClose} aria-label="Close">
            <FaTimes />
          </button>
        </div>

        <div className="modal__body">
          <div className="modal__tabs" role="tablist" aria-label="Portfolio sections">
            <button
              className={`modal__tab${activeTab === 'projects' ? ' modal__tab--active' : ''}`}
              id="projects-tab"
              type="button"
              role="tab"
              aria-selected={activeTab === 'projects'}
              aria-controls="projects-panel"
              onClick={() => setActiveTab('projects')}
            >
              Projects
            </button>
            <button
              className={`modal__tab${activeTab === 'competitions' ? ' modal__tab--active' : ''}`}
              id="competitions-tab"
              type="button"
              role="tab"
              aria-selected={activeTab === 'competitions'}
              aria-controls="competitions-panel"
              onClick={() => setActiveTab('competitions')}
            >
              Competitions
            </button>
          </div>

          {activeTab === 'projects' ? (
            <section id="projects-panel" role="tabpanel" aria-labelledby="projects-tab">
              <h2 className="modal__title">Selected projects &amp; implementation work.</h2>
              <p className="modal__subtitle">
                Interactive web, game development, and machine learning, with more on the way as new projects ship.
              </p>
              <div className="modal__grid">
                {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
              </div>
            </section>
          ) : (
            <section id="competitions-panel" role="tabpanel" aria-labelledby="competitions-tab">
              <h2 className="modal__title">My first hackathon, with a third-place finish.</h2>
              <p className="modal__subtitle">
                A day of building delightfully unhelpful ideas with my team at iDE.A’s Malfunction hackathon.
              </p>
              <article className="competition-entry">
                <div
                  className="competition-gallery"
                  role="group"
                  aria-roledescription="carousel"
                  aria-label="Malfunction 2026 photos"
                >
                  <div className="competition-gallery__backdrop" aria-hidden="true">
                    <img src={competitionImages[activeImage].src} alt="" />
                  </div>
                  <img
                    key={activeImage}
                    className="competition-entry__image"
                    src={competitionImages[activeImage].src}
                    alt={competitionImages[activeImage].alt}
                  />
                  <div className="competition-gallery__dots" role="group" aria-label="Choose a photo">
                    {competitionImages.map((image, index) => (
                      <button
                        key={image.src}
                        className={`competition-gallery__dot${activeImage === index ? ' competition-gallery__dot--active' : ''}`}
                        type="button"
                        aria-label={`Show photo ${index + 1} of ${competitionImages.length}`}
                        aria-pressed={activeImage === index}
                        onClick={() => setActiveImage(index)}
                      />
                    ))}
                  </div>
                </div>
                <div className="competition-entry__details">
                  <div>
                    <h3 className="competition-entry__title">
                      𝗠𝗮𝗹𝗳𝘂𝗻𝗰𝘁𝗶𝗼𝗻 𝟮𝟬𝟮𝟲 𝗛𝗮𝗰𝗸𝗮𝘁𝗵𝗼𝗻: 𝗖𝗼𝗱𝗲 𝗖𝗵𝗮𝗼𝘀
                    </h3>
                    <p className="project-card-full__role">3rd Place · Team competition · 2026</p>
                  </div>
                  <a
                    className="project-card-full__link"
                    href="https://malfunction.ide-a.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FaArrowUpRightFromSquare /> Visit hackathon website
                  </a>
                </div>
              </article>
              <div className="competition-project">
                <h3 className="competition-project__heading">Our hackathon project</h3>
                <div className="modal__grid">
                  <ProjectCard project={competitionProject} />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProjectsModal;
