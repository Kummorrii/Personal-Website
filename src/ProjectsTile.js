import React from 'react';
import { FaArrowUpRightFromSquare } from 'react-icons/fa6';

function ProjectsTile({ projects, onOpen }) {
  return (
    <div
      className="glass-card tile tile--projects"
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="tile__head">
        <div>
          <span className="expandable-card__eyebrow">Projects &amp; Competitions</span>
          <h3 className="expandable-card__title">Systems, products, &amp; creative builds.</h3>
        </div>
        <span className="tile__open-icon" aria-hidden="true">
          <FaArrowUpRightFromSquare />
        </span>
      </div>

      <ul className="project-preview">
        {projects.map((project) => (
          <li className="project-preview__row" key={project.id}>
            <span className="project-preview__title">{project.title}</span>
            <span className="project-preview__role">{project.role}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ProjectsTile;
