// Everything the site says lives here. Edit this file to change text, links or projects.
const img = (name) => `${process.env.PUBLIC_URL}/img/${name}`;
const GITHUB = 'https://github.com/';
const MAIL = 'mailto:glennmichaelorlanes@gmail.com';
const INK = '#17141F';

export const profile = {
  name: 'Glenn Orlanes',
  intro: 'I’m an IT student in Cebu. I build web apps, games, and machine learning tools.',
  links: [
    ['GitHub', `${GITHUB}Kummorrii`],
    ['Email', MAIL],
  ],
};

// kind: "city" is the home screen, "hollow" is a project,
// "room" shows all the TVs and "tv" is one of them up close.
export const pages = [
  { id: 'home', kind: 'city' },
  {
    id: 'cosima',
    kind: 'hollow',
    name: 'Cosima',
    what: '3D star map',
    accent: '#B79BFF',
    art: img('cosima.webp'),
    lead: 'Fly through a 3D map of the Milky Way.',
    points: [
      'Search any star, galaxy, or nebula and the camera takes you there',
      '60,000 stars drawn on the GPU with custom shaders',
      'About 40,000 real stars at their true positions',
    ],
    tools: ['React', 'TypeScript', 'Three.js', 'GLSL'],
    note: 'Solo project, 2026',
    links: [
      ['Open live site', 'https://project-cosima.vercel.app'],
      ['View code', `${GITHUB}Kummorrii/Project-Cosima`],
    ],
  },
  {
    id: 'asa',
    kind: 'hollow',
    name: 'ASA',
    what: 'Trip planner',
    accent: '#FF8A2B',
    art: img('asa.webp'),
    lead: '“Asa ta padulong?” A Cebu trip planner that takes you the longest way.',
    points: ['Live map search and routing', 'Traffic that keeps changing and sends you elsewhere', 'CAPTCHA challenges to slow you down'],
    tools: ['React', 'JavaScript', 'Live maps'],
    note: '3rd place, Malfunction 2026. I led the team and development.',
    links: [
      ['Open live site', 'https://asa-phi-five.vercel.app/'],
      ['View code', `${GITHUB}Kummorrii/asa-g`],
    ],
  },
  {
    id: 'f1',
    kind: 'hollow',
    name: 'F1 Predictor',
    what: 'Race odds',
    accent: '#FF5A54',
    art: img('f1.svg'),
    lead: 'Predicts Formula 1 results from real race data.',
    points: [
      'Checked against races the model had never seen',
      'Simulates each race 5,000 times to work out the odds',
      'Retrains itself every week, no manual work',
    ],
    tools: ['Python', 'scikit-learn', 'FastF1', 'Streamlit'],
    note: 'Solo project, 2026',
    links: [['View code', `${GITHUB}Kummorrii/f1-race-predictor`]],
  },
  {
    id: 'game-jam',
    kind: 'hollow',
    name: 'Game Jam',
    what: 'Story game',
    accent: '#5CF0BA',
    art: img('game-jam.webp'),
    lead: 'Survive the night shift as a hospital nurse.',
    points: [
      'I built the late-game cutscenes and scene lighting',
      'Added the story text and level monologues',
      'Set up the music and dialogue sounds',
    ],
    tools: ['Godot 4', 'GDScript'],
    note: 'Team project, 2026',
    links: [['View code', `${GITHUB}Miksz29/game`]],
  },
  {
    id: 'about',
    kind: 'room',
    name: 'About me',
    title: 'About me',
    color: '#F5DC0A',
    text: INK,
    titleColor: INK,
    lead: 'Pick a TV to find out more.',
  },
  {
    id: 'me',
    kind: 'tv',
    name: 'Who I am',
    title: 'Hi, I’m Glenn',
    color: '#FF9DB8',
    text: INK,
    titleColor: INK,
    art: img('glenn.webp'),
    lead: 'Second-year BSIT student at Cebu Institute of Technology - University.',
    points: [
      'Passionate about anything tech: devices, programming, cybersecurity',
      'I make web apps, games, and machine learning tools',
      'Massive gamer',
    ],
    links: [
      ['See my projects', '#home'],
      ['Email me', MAIL],
    ],
  },
  {
    id: 'hackathon',
    kind: 'tv',
    name: 'Hackathon',
    title: '3rd place',
    color: '#F26A1B',
    text: INK,
    titleColor: INK,
    art: img('hackathon-1.webp'),
    lead: 'My team placed third at the Malfunction 2026 hackathon.',
    points: [
      'A one-day build event hosted by iDE.A',
      'I led team The Lorax and the development',
      'We built ASA, a trip planner that gets you lost',
    ],
    links: [
      ['See ASA', '#asa'],
      ['Hackathon site', 'https://malfunction.ide-a.org/'],
    ],
  },
  {
    id: 'toolkit',
    kind: 'tv',
    name: 'My toolkit',
    title: 'My toolkit',
    color: '#E9E5DA',
    text: INK,
    titleColor: '#D8201C',
    lead: 'What I build with.',
    points: [
      'Web: React, JavaScript, TypeScript, Three.js, HTML, CSS',
      'Data and backend: Python, C, Spring',
      'Games and tools: Godot, Figma, Git, Linux',
    ],
    links: [
      ['See my projects', '#home'],
      ['GitHub', `${GITHUB}Kummorrii`],
    ],
  },
  {
    id: 'off-the-clock',
    kind: 'tv',
    name: 'Off the clock',
    title: 'Off the clock',
    color: '#0D5650',
    text: '#EAFBF4',
    titleColor: '#7FE8C0',
    lead: 'When I’m not coding, I’m probably gaming.',
    points: [
      'Gacha games, mostly Wuthering Waves and Zenless Zone Zero',
      'Anime, manga, and manhwa',
      'Ricing Linux until it looks just right',
    ],
    links: [['See the game I worked on', '#game-jam']],
  },
  {
    id: 'contact',
    kind: 'tv',
    name: 'Say hi',
    title: 'Say hi',
    color: '#8FB4FF',
    text: INK,
    titleColor: INK,
    lead: 'Got a project, a team, or a game to talk about?',
    points: ['glennmichaelorlanes@gmail.com'],
    links: [
      ['Email me', MAIL],
      ['GitHub', `${GITHUB}Kummorrii`],
      ['Instagram', 'https://www.instagram.com/roscaelifer__'],
      ['Facebook', 'https://www.facebook.com/me.is.glennorlanes'],
    ],
  },
];

export const HOLLOWS = [1, 2, 3, 4];
export const ROOM = 5;
export const TVS = [6, 7, 8, 9, 10];
export const tvPhotos = {
  me: [img('glenn.webp')],
  hackathon: [1, 2, 3, 4].map((n) => img(`hackathon-${n}.webp`)),
};

export const pageFromHash = (hash) =>
  Math.max(
    0,
    pages.findIndex((p) => p.id === hash.replace('#', '')),
  );
export const parentOf = (page) => (pages[page].kind === 'tv' ? ROOM : 0);

// Which page the side arrows lead to, or -1 for no arrow
export function neighbour(page, direction) {
  const { kind } = pages[page];
  if (kind === 'city') return direction > 0 ? ROOM : -1;
  if (kind === 'room') return direction < 0 ? 0 : -1;
  const group = kind === 'hollow' ? HOLLOWS : TVS;
  return group[(group.indexOf(page) + direction + group.length) % group.length];
}

// The site's own music
export const theme = { name: 'Block City', by: 'Made for this site', cover: img('cover.svg') };

// A song to play on request: official uploads on the artist's own YouTube channel ("Sān-Z - Topic")
export const songs = [
  { name: '60% Daily: Freedom', artist: 'Sān-Z, ZZZ OST', video: 'b65t8gwbZcQ' },
  { name: '60% Daily', artist: 'Sān-Z, ZZZ OST', video: 'fg9RT-sCwJA' },
];
