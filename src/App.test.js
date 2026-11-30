import { render, screen } from '@testing-library/react';
import App from './App';

test('renders learn react link', () => {
  render(<App />);
  const linkElement = screen.getByText(/learn react/i);
  expect(linkElement).toBeInTheDocument();
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import App from './App';
import ProjectsModal from './ProjectsModal';

jest.mock('./ParticleField', () => () => null);

test('fades the centered hero in, moves it home, then reveals the page', () => {
  jest.useFakeTimers();
  const rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function getRect() {
    const translateX = Number.parseFloat(this.style.getPropertyValue('--intro-x')) || 0;
    const translateY = Number.parseFloat(this.style.getPropertyValue('--intro-y')) || 0;
    return {
      left: 100 + translateX,
      top: 100 + translateY,
      width: 600,
      height: 200,
    };
  });

  try {
    const { container } = render(
      <StrictMode>
        <App />
      </StrictMode>
    );
    const app = container.querySelector('.app');
    const hero = container.querySelector('#hero');

    expect(app).toHaveClass('app--intro-opening');
    expect(hero.style.getPropertyValue('--intro-x')).toBe('112px');
    expect(hero.style.getPropertyValue('--intro-y')).toBe('184px');
    act(() => jest.advanceTimersByTime(350));
    expect(app).toHaveClass('app--intro-centered');
    act(() => jest.advanceTimersByTime(1100));
    expect(app).toHaveClass('app--intro-moving');
    act(() => jest.advanceTimersByTime(930));
    expect(app).toHaveClass('app--intro-revealing');
    act(() => jest.advanceTimersByTime(2470));
    expect(app).toHaveClass('app--intro-ready');
  } finally {
    rectSpy.mockRestore();
    jest.useRealTimers();
  }
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import ProjectsModal from './ProjectsModal';

test('opens the competitions tab and shows the hackathon entry', () => {
  jest.useFakeTimers();

  try {
    render(
      <ProjectsModal
        projects={[]}
        competitionProject={{
          id: 'asa-g',
          title: 'ASA — “Asa ta padulong?”',
          role: 'Developer · 2026',
          team: 'Team project · 3rd place, Malfunction 2026',
          description: 'A Cebu-inspired trip-planning app.',
          bullets: ['Interactive trip planning'],
          tags: ['React'],
          href: 'https://github.com/Kummorrii/asa-g',
          liveHref: 'https://asa-phi-five.vercel.app/',
        }}
        onClose={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Competitions' }));

    expect(
      screen.getByAltText('The ASA team at Malfunction 2026 after receiving third place')
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /show photo/i })).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: 'Show photo 3 of 4' }));
    expect(screen.getByAltText('The team giving thumbs up at Malfunction 2026')).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(4000));
    expect(screen.getByAltText('The team celebrating Malfunction 2026 with OK hand signs')).toBeInTheDocument();
    expect(screen.getByText(/3rd Place/)).toBeInTheDocument();
    expect(screen.getByText('Our hackathon project')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view on github/i })).toHaveAttribute(
      'href',
      'https://github.com/Kummorrii/asa-g'
    );
    expect(
      Array.from(document.querySelectorAll('.competition-gallery, .competition-entry__details, .competition-project'))
        .map((element) => element.className)
    ).toEqual(['competition-gallery', 'competition-entry__details', 'competition-project']);
  } finally {
    jest.useRealTimers();
  }
});
