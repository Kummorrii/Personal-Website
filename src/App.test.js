import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import App from './App';

jest.mock('./PixelField', () => () => null);

const setReducedMotion = (matches) => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: jest.fn(() => ({
      matches,
      addListener: jest.fn(),
      removeListener: jest.fn(),
    })),
  });
};

const launchPortfolio = () => fireEvent.click(screen.getByRole('button', { name: 'Open Portfolio' }));

test('powers on to the desktop before Portfolio opens the browser', () => {
  setReducedMotion(false);
  jest.useFakeTimers();

  try {
    const { container } = render(
      <StrictMode>
        <App />
      </StrictMode>
    );
    const app = container.querySelector('.app');
    expect(app).toHaveClass('app--intro-off');
    expect(app).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.tv-screen .xp-desktop')).toBeInTheDocument();
    expect(container.querySelector('.browser-window')).not.toBeInTheDocument();

    act(() => jest.advanceTimersByTime(500));
    expect(app).toHaveClass('app--intro-glitching');
    act(() => jest.advanceTimersByTime(1050));
    expect(app).toHaveClass('app--intro-powering');
    act(() => jest.advanceTimersByTime(1300));
    expect(app).toHaveClass('app--intro-ready');
    expect(app).toHaveAttribute('aria-busy', 'false');

    launchPortfolio();
    expect(container.querySelector('.tv-screen .browser-window')).toBeInTheDocument();
    expect(container.querySelector('.tv-screen .xp-desktop')).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

test('navigates among the four article pages with browser history', () => {
  setReducedMotion(true);
  render(<App />);
  launchPortfolio();

  expect(screen.getByRole('heading', { name: 'Glenn Michael Orlanes', level: 1 })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: /projects & stack/i }));
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Project Cosima');
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Technology stack');

  fireEvent.click(screen.getByRole('tab', { name: 'Competitions' }));
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Malfunction 2026 Hackathon');
  expect(screen.getByRole('tabpanel')).toHaveTextContent('The Lorax');
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Project Leader / Lead Developer');
  expect(screen.getAllByAltText('The ASA team at Malfunction 2026 after receiving third place')).toHaveLength(2);

  fireEvent.click(screen.getByRole('tab', { name: 'Socials' }));
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Social profiles');
  expect(screen.getByRole('link', { name: 'Visit GitHub' })).toHaveAttribute('href', 'https://github.com/Kummorrii');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('tab', { name: 'Competitions' })).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Forward' }));
  expect(screen.getByRole('tab', { name: 'Socials' })).toHaveAttribute('aria-selected', 'true');
});

test('switches tabs with the keyboard', () => {
  setReducedMotion(true);
  render(<App />);
  launchPortfolio();

  const profileTab = screen.getByRole('tab', { name: 'Profile' });
  profileTab.focus();
  fireEvent.keyDown(profileTab, { key: 'ArrowRight' });

  expect(screen.getByRole('tab', { name: /projects & stack/i })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tabpanel')).toHaveTextContent('F1 Race Predictor');
});

test('shows and clears the RGB signal transition when changing pages', () => {
  setReducedMotion(false);
  jest.useFakeTimers();
  const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.02);

  try {
    render(<App />);
    act(() => jest.advanceTimersByTime(2850));
    launchPortfolio();
    fireEvent.click(screen.getByRole('tab', { name: 'Socials' }));

    expect(screen.getByRole('tabpanel')).toHaveTextContent('Social profiles');
    expect(document.querySelector('.rgb-transition')).toHaveAttribute('aria-hidden', 'true');

    act(() => jest.advanceTimersByTime(760));
    expect(document.querySelector('.rgb-transition')).not.toBeInTheDocument();
  } finally {
    randomSpy.mockRestore();
    jest.useRealTimers();
  }
});

test('sometimes changes pages without showing the RGB transition', () => {
  setReducedMotion(false);
  jest.useFakeTimers();
  const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.05);

  try {
    render(<App />);
    act(() => jest.advanceTimersByTime(2850));
    launchPortfolio();
    fireEvent.click(screen.getByRole('tab', { name: 'Socials' }));

    expect(screen.getByRole('tabpanel')).toHaveTextContent('Social profiles');
    expect(document.querySelector('.rgb-transition')).not.toBeInTheDocument();
  } finally {
    randomSpy.mockRestore();
    jest.useRealTimers();
  }
});