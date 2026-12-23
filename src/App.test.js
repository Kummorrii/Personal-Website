import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { neighbour, pageFromHash, pages } from './content';
import { createWorld } from './world/createWorld';
import { createSound } from './audio/sound';

jest.mock('./world/createWorld', () => ({ createWorld: jest.fn() }));
jest.mock('./audio/sound', () => ({ createSound: jest.fn() }));

let world;
let sound;
let still;

const start = async (hash = '') => {
  window.history.replaceState(null, '', `/${hash}`);
  const view = render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  await waitFor(() => expect(createWorld).toHaveBeenCalled());
  await act(async () => {});
  return view;
};
const dock = (name) => screen.getAllByRole('button', { name }).find((el) => el.closest('.dock'));

beforeEach(() => {
  still = false;
  window.matchMedia = () => ({ matches: still });
  world = { setPage: jest.fn(), setStrip: jest.fn(), dive: jest.fn(), hover: jest.fn(), dispose: jest.fn() };
  sound = {
    remembered: () => false,
    connect: jest.fn(),
    toggle: jest.fn(),
    play: jest.fn(),
    scene: jest.fn(),
    dive: jest.fn(),
    backup: jest.fn(),
    dispose: jest.fn(),
  };
  createWorld.mockReset().mockReturnValue(world);
  createSound.mockReset().mockReturnValue(sound);
});

test('shows who Glenn is, every project and how to reach him straight away', async () => {
  await start();
  expect(screen.getByRole('heading', { name: 'Glenn Orlanes' })).toBeInTheDocument();
  expect(screen.getByText(/IT student in Cebu/)).toBeInTheDocument();
  ['Cosima 3D star map', 'ASA Trip planner', 'F1 Predictor Race odds', 'Game Jam Story game'].forEach((name) => {
    expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });
  expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Kummorrii');
  expect(screen.getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:glennmichaelorlanes@gmail.com');
});

test('flies into a hollow before showing the project', async () => {
  await start();
  fireEvent.click(screen.getByRole('button', { name: 'Cosima 3D star map' }));
  expect(world.dive).toHaveBeenCalledWith(1, expect.any(Function));
  expect(sound.dive).toHaveBeenCalled();
  expect(window.location.hash).toBe('');

  act(() => world.dive.mock.calls[0][1]());
  expect(window.location.hash).toBe('#cosima');
  expect(screen.getByRole('heading', { name: 'Cosima' })).toHaveFocus();
  expect(screen.getByRole('link', { name: 'Open live site' })).toHaveAttribute('href', 'https://project-cosima.vercel.app');
});

test('remembers a click made during the flight', async () => {
  await start();
  fireEvent.click(dock('Cosima'));
  fireEvent.click(dock('About me'));
  act(() => world.dive.mock.calls[0][1]());
  expect(window.location.hash).toBe('#about');
});

test('skips the flight when the visitor prefers reduced motion', async () => {
  still = true;
  await start();
  fireEvent.click(dock('ASA'));
  expect(world.dive).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'ASA' })).toBeInTheDocument();
});

test('opens links to a single page, and Esc and the arrow keys move around', async () => {
  await start('#hackathon');
  expect(screen.getByRole('heading', { name: '3rd place' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(window.location.hash).toBe('#toolkit');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(window.location.hash).toBe('#about');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(window.location.hash).toBe('');
});

test('links between pages stay inside the site', async () => {
  await start('#hackathon');
  fireEvent.click(screen.getByRole('link', { name: 'See ASA' }));
  expect(screen.getByRole('heading', { name: 'ASA' })).toBeInTheDocument();
});

test('still shows everything when 3D is not available', async () => {
  createWorld.mockImplementation(() => {
    throw new Error('No WebGL');
  });
  const { container } = await start();
  await waitFor(() => expect(container.querySelector('.app')).toHaveClass('flat'));
  fireEvent.click(screen.getByRole('button', { name: /F1 Predictor Race odds/ }));
  expect(screen.getByRole('heading', { name: 'F1 Predictor' })).toBeInTheDocument();
});

test('sound stays off until the visitor asks for it', async () => {
  await start();
  const button = screen.getByRole('button', { name: 'Sound' });
  expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(sound.toggle).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(sound.toggle).toHaveBeenCalledWith(true);
});

test('streams 60% Daily with credit once sound is on, and stops when it is off', async () => {
  await start();
  const youtube = (info) =>
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://www.youtube-nocookie.com',
          source: document.querySelector('iframe').contentWindow,
          data: JSON.stringify({ event: 'infoDelivery', info }),
        }),
      );
    });
  expect(document.querySelector('iframe')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Sound' }));
  expect(document.querySelector('iframe').src).toContain('/embed/b65t8gwbZcQ');
  expect(document.querySelector('iframe').src).toContain('loop=1');

  youtube({ playerState: 1, videoData: { video_id: 'fg9RT-sCwJA' } });
  expect(screen.getByText('Playing now')).toBeInTheDocument();
  expect(screen.getByText('60% Daily')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Sān-Z, Zenless Zone Zero' }).href).toContain('fg9RT-sCwJA');
  expect(sound.backup).not.toHaveBeenCalledWith(true);

  fireEvent.click(screen.getByRole('button', { name: 'Sound' }));
  expect(document.querySelector('iframe')).not.toBeInTheDocument();
});

test('plays the original soundtrack when YouTube cannot be reached', async () => {
  await start();
  jest.useFakeTimers();
  fireEvent.click(screen.getByRole('button', { name: 'Sound' }));
  act(() => jest.advanceTimersByTime(10000));
  jest.useRealTimers();
  expect(document.querySelector('iframe')).not.toBeInTheDocument();
  expect(screen.getByText('Site soundtrack')).toBeInTheDocument();
  expect(sound.backup).toHaveBeenLastCalledWith(true);
});

test('every page has a working address and arrows that lead somewhere', () => {
  pages.forEach((p, i) => {
    expect(pageFromHash(`#${p.id}`)).toBe(i);
    [-1, 1].forEach((d) => expect(neighbour(i, d)).toBeLessThan(pages.length));
  });
  expect(pageFromHash('#nope')).toBe(0);
});
