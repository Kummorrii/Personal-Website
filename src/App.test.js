import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { guide, neighbour, pageFromHash, pages } from './content';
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
  localStorage.setItem('glenn-seen', '1');
  still = false;
  window.matchMedia = () => ({ matches: still });
  world = {
    setPage: jest.fn(),
    setStrip: jest.fn(),
    dive: jest.fn(),
    hover: jest.fn(),
    skipIntro: jest.fn(),
    react: jest.fn(),
    turn: jest.fn(),
    channel: jest.fn(),
    dispose: jest.fn(),
  };
  sound = {
    remembered: () => false,
    connect: jest.fn(),
    toggle: jest.fn(),
    play: jest.fn(),
    scene: jest.fn(),
    dive: jest.fn(),
    hold: jest.fn(),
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

const record = () => screen.getByRole('button', { name: 'Music' });

test('the record starts and stops the music, and its card hides itself', async () => {
  await start();
  jest.useFakeTimers();
  const vinyl = document.querySelector('.vinyl');
  expect(vinyl).not.toHaveClass('playing');
  fireEvent.click(record());
  expect(sound.toggle).toHaveBeenLastCalledWith(true);
  expect(vinyl).toHaveClass('playing', 'open');
  expect(screen.getByText('Playing now:')).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(8000));
  expect(vinyl).toHaveClass('playing');
  expect(vinyl).not.toHaveClass('open');
  fireEvent.click(record());
  expect(sound.toggle).toHaveBeenLastCalledWith(false);
  expect(vinyl).not.toHaveClass('playing');
  jest.useRealTimers();
});

test('60% Daily opens in its own credited player and pauses the site music', async () => {
  await start();
  const youtube = (data) =>
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://www.youtube-nocookie.com',
          source: document.querySelector('iframe').contentWindow,
          data: JSON.stringify(data),
        }),
      );
    });
  fireEvent.click(record());
  expect(document.querySelector('iframe')).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('Play 60% Daily'));
  expect(document.querySelector('iframe').src).toContain('/embed/b65t8gwbZcQ');
  expect(sound.hold).toHaveBeenLastCalledWith(true);
  youtube({ event: 'infoDelivery', info: { playerState: 1, videoData: { video_id: 'fg9RT-sCwJA' } } });
  expect(screen.getByRole('link', { name: 'Sān-Z, ZZZ OST' }).href).toContain('fg9RT-sCwJA');
  fireEvent.click(screen.getByRole('button', { name: 'Menu: back to site music' }));
  expect(document.querySelector('iframe')).not.toBeInTheDocument();
  expect(sound.hold).toHaveBeenLastCalledWith(false);

  fireEvent.click(screen.getByText('Play 60% Daily'));
  youtube({ event: 'onError', info: 150 });
  expect(document.querySelector('iframe')).not.toBeInTheDocument();
  expect(screen.getByText('YouTube is blocked here')).toBeInTheDocument();
  expect(sound.hold).toHaveBeenLastCalledWith(false);
});

test('every page has a working address and arrows that lead somewhere', () => {
  pages.forEach((p, i) => {
    expect(pageFromHash(`#${p.id}`)).toBe(i);
    [-1, 1].forEach((d) => expect(neighbour(i, d)).toBeLessThan(pages.length));
  });
  expect(pageFromHash('#nope')).toBe(0);
});

test('the opening shot plays for a first visit to the home page only', async () => {
  const options = () => createWorld.mock.calls[createWorld.mock.calls.length - 1][0];
  const app = () => document.querySelector('.app');
  localStorage.clear();
  const { unmount } = await start();
  expect(options().intro).toBe(true);
  expect(app()).toHaveClass('booting');
  act(() => options().onIntro('start'));
  expect(document.querySelector('.cover')).not.toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'Enter' });
  expect(world.skipIntro).toHaveBeenCalled();
  act(() => options().onIntro('arrive'));
  expect(app()).toHaveClass('entering');
  expect(app()).not.toHaveClass('booting');
  unmount();

  const second = await start();
  expect(options().intro).toBe(false);
  expect(app()).not.toHaveClass('booting');
  second.unmount();

  localStorage.clear();
  await start('#cosima');
  expect(options().intro).toBe(false);
});

test('five turns of a TV knob find the hidden channel, which pulls a project', async () => {
  await start('#toolkit');
  const turn = () => act(() => createWorld.mock.calls[createWorld.mock.calls.length - 1][0].onTurn());
  for (let i = 0; i < 4; i++) turn();
  expect(screen.queryByText('You found the hidden channel.')).not.toBeInTheDocument();
  turn();
  expect(screen.getByText('You found the hidden channel.')).toBeInTheDocument();
  expect(world.channel).toHaveBeenLastCalledWith({ pull: null });

  jest.useFakeTimers();
  fireEvent.click(screen.getByRole('button', { name: 'Pull' }));
  act(() => jest.advanceTimersByTime(1600));
  jest.useRealTimers();
  const { pull } = world.channel.mock.calls[world.channel.mock.calls.length - 1][0];
  fireEvent.click(screen.getByRole('button', { name: `Open ${pages[pull].name}` }));
  expect(window.location.hash).toBe(`#${pages[pull].id}`);
  expect(world.channel).toHaveBeenLastCalledWith(null);
  expect(screen.queryByText(/You pulled/)).not.toBeInTheDocument();
});

test('a dive opens with the project name slamming across', async () => {
  await start();
  fireEvent.click(dock('Cosima'));
  expect(document.querySelector('.cut-in')).toHaveTextContent('Cosima');
  act(() => world.dive.mock.calls[0][1]());
  expect(document.querySelector('.cut-in')).not.toBeInTheDocument();
});

test('the robot guide says hello once, then answers taps', async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask'] });
  window.history.replaceState(null, '', '/');
  render(<App />);
  const bubble = document.querySelector('.bubble');
  act(() => jest.advanceTimersByTime(1500));
  expect(bubble).toHaveTextContent('Tap a glowing circle');
  act(() => jest.advanceTimersByTime(7000));
  expect(bubble).toBeEmptyDOMElement();
  fireEvent.click(screen.getByRole('button', { name: 'Talk to Gamay' }));
  expect(screen.getByRole('link', { name: 'Go to Cosima' })).toHaveAttribute('href', '#cosima');
  jest.useRealTimers();
});

test('Who I am lists the facts, and each skill opens the project it was used in', async () => {
  await start('#me');
  expect(screen.getByText('Cebu Institute of Technology - University')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Python/ }));
  expect(window.location.hash).toBe('#f1');
});

test('the guide has something to say on every page', () => {
  pages.forEach(({ id }) => expect(guide.lines[id].length).toBeGreaterThan(1));
});
