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
    id: 'hartype',
    kind: 'hollow',
    name: 'hartype',
    what: 'API mapper',
    accent: '#5CB8FF',
    art: img('hartype.svg'),
    lead: 'Turns a browser recording into a typed TypeScript client.',
    points: [
      'Finds the real API endpoints among all the images and scripts',
      'Writes the types and functions for you, in one file',
      'Compares two recordings to show what changed in the API',
    ],
    tools: ['Rust', 'TypeScript', 'clap', 'serde'],
    note: 'Solo project, 2027. Built with help from Claude while learning Rust.',
    links: [['View code', `${GITHUB}Kummorrii/hartype`]],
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
    // Laid out as a character screen (see components/Agent.js)
    profile: {
      lead: 'I make web apps, games, and machine learning tools.',
      ticker: 'Glenn Orlanes',
      // To swap the photo: change src and its size, then redraw outline around the person,
      // or use a rectangle such as 'M0 0H900V676H0Z' for the whole picture
      photo: {
        src: img('glenn.webp'),
        width: 900,
        height: 676,
        view: '50 125 720 551',
        outline:
          'M66 680L92 612L112 548L136 510L188 484L248 464L292 444L310 420L317 398L314 352L300 326L288 298L282 258L288 214L310 182L344 161L394 148L440 157L472 169L508 184L527 210L535 246L529 282L514 304L512 316L528 312L536 298L566 289L599 302L614 324L616 356L629 360L642 386L643 442L652 498L692 566L727 630L752 680Z',
      },
      facts: [
        ['School', 'Cebu Institute of Technology - University'],
        ['Course', 'BSIT, second year'],
        ['Team', 'The Lorax, 3rd place at Malfunction 2026'],
        ['Into', 'Gadgets, cybersecurity, and a lot of games'],
      ],
      // Each skill and the project it was used in
      skills: [
        ['Three.js', 'cosima'],
        ['TypeScript', 'cosima'],
        ['React', 'asa'],
        ['Python', 'f1'],
        ['scikit-learn', 'f1'],
        ['Godot', 'game-jam'],
      ],
    },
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

// Gamay, the Bangboo guide. It says the first line when a visitor reaches a page, and the rest when tapped.
export const guide = {
  name: 'Gamay',
  dizzy: { text: 'Ehn... naaah... Everything is spinning.' },
  lines: {
    home: [
      { text: 'Ehn-nah! I’m Gamay. Tap a glowing circle to dive into a project.' },
      { text: 'Not sure where to start? Cosima has a whole galaxy in it.', to: '#cosima', label: 'Go to Cosima' },
      { text: 'Those TVs are all about Glenn.', to: '#about', label: 'Meet Glenn' },
      { text: 'My name means “small” in Cebuano. I prefer “compact”.' },
      { text: 'I’m a fan-made Bangboo! The real ones live in Zenless Zone Zero, by HoYoverse.' },
    ],
    cosima: [
      { text: '60,000 stars in here. Please don’t ask me to count them.' },
      { text: 'Search for any star and the camera flies you there.', to: 'https://project-cosima.vercel.app', label: 'Try it live' },
    ],
    asa: [
      { text: 'This one gets you lost on purpose. It won 3rd place!' },
      { text: '“Asa ta padulong?” means “Where are we going?” Good question.' },
    ],
    f1: [
      { text: 'It runs every race 5,000 times. I get dizzy after one lap.' },
      { text: 'It trains itself every week. I should do that too.' },
    ],
    'game-jam': [
      { text: 'A night shift in that hospital? I’ll wait out here.' },
      { text: 'Glenn made the late-game cutscenes and the lighting.' },
    ],
    hartype: [
      { text: 'The browser made 27 requests. Only 2 endpoints mattered. This finds them!' },
      { text: 'It works offline and never writes down your passwords. I checked.' },
    ],
    about: [{ text: 'Pick a TV. The big one is Glenn.' }, { text: 'I tried living in one of these. Too much static.' }],
    me: [
      { text: 'That’s the boss! Tap a disc to see that skill in action.' },
      { text: 'Hiring? Say hi!', to: '#contact', label: 'Contact Glenn' },
    ],
    hackathon: [{ text: 'One day, one team, one app that gets you lost.' }, { text: 'Third place! I’ve told everyone.' }],
    toolkit: [{ text: 'So many tools. I only have two hands.' }, { text: 'Python, C, Three.js... I only speak Bangboo.' }],
    'off-the-clock': [{ text: 'Psst. Try turning that TV’s knob. Five times.' }, { text: 'Glenn pulls for everyone except me. Rude.' }],
    contact: [{ text: 'Go on, say hi! I’ll hold the envelope.' }, { text: 'Ehn-nah nah! That means “send it”.' }],
  },
};

export const HOLLOWS = [1, 2, 3, 4, 5];
export const ROOM = 6;
export const TVS = [7, 8, 9, 10, 11];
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
