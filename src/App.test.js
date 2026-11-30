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
