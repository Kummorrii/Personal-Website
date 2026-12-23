// The picture on the hidden channel: a wishing screen that pulls one of the projects
const W = 960;
const H = 660;
const GOLD = '#ffd84a';
export const PULL_TIME = 1.5;

const star = (c, x, y, r, turn = 0) => {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5;
    c.lineTo(x + Math.cos(a) * (i % 2 ? r * 0.45 : r), y + Math.sin(a) * (i % 2 ? r * 0.45 : r));
  }
  c.closePath();
  c.fill();
};
const text = (c, words, x, y, size, color) => {
  c.font = `900 ${size}px Anybody, Impact, sans-serif`;
  const fit = Math.min(1, (W - 200) / c.measureText(words).width);
  c.font = `900 ${size * fit}px Anybody, Impact, sans-serif`;
  c.fillStyle = color;
  c.fillText(words, x, y);
};

// time: seconds on this screen. since: seconds since the pull began, or null before one.
export function drawChannel(c, { time, since, picture, name, color }) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#120b3a');
  sky.addColorStop(1, '#4a2aa0');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff';
  for (let i = 0; i < 60; i++) {
    c.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(time * 1.3 + i));
    c.fillRect((i * 397) % W, (i * 211) % H, 5, 5);
  }
  c.globalAlpha = 1;

  if (since === null) {
    c.fillStyle = GOLD;
    star(c, W / 2, 250 + Math.sin(time * 2) * 10, 130, Math.sin(time * 0.9) * 0.25);
    text(c, 'Hidden channel', W / 2, 470, 104, '#fff');
    text(c, 'Pull for a project', W / 2, 565, 52, GOLD);
    return;
  }
  if (since < PULL_TIME) {
    // A gold shooting star crosses the sky and swells to fill the screen
    const k = since / PULL_TIME;
    const x = W * (-0.1 + 0.6 * Math.min(1, k * 1.5));
    const y = H * (0.05 + 0.45 * Math.min(1, k * 1.5));
    const tail = c.createLinearGradient(x - 420, y - 300, x, y);
    tail.addColorStop(0, '#ffd84a00');
    tail.addColorStop(1, '#fff3c4');
    c.strokeStyle = tail;
    c.lineWidth = 34;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 420, y - 300);
    c.lineTo(x, y);
    c.stroke();
    c.fillStyle = '#fff3c4';
    star(c, x, y, 60 + 1500 * Math.max(0, (k - 0.66) / 0.34) ** 3, k * 4);
    return;
  }
  const k = Math.min(1, (since - PULL_TIME) / 0.45);
  const pop = 1 - (1 - k) ** 3;
  if (picture) {
    const { image, crop } = picture;
    const [w, h] = [image.width * crop[2], image.height * crop[3]];
    const s = Math.max(W / w, 480 / h) * (1.25 - 0.25 * pop);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, 480);
    c.clip();
    c.drawImage(image, image.width * crop[0], image.height * crop[1], w, h, (W - w * s) / 2, (480 - h * s) / 2, w * s, h * s);
    c.restore();
  }
  c.fillStyle = '#17141f';
  c.fillRect(0, 440, W, H - 440);
  c.fillStyle = color;
  c.fillRect(0, 432, W * pop, 12);
  text(c, name, W / 2, 522, 120, '#fff');
  c.fillStyle = GOLD;
  for (let i = 0; i < 5; i++) {
    const p = Math.max(0, Math.min(1, (since - PULL_TIME - 0.25 - i * 0.1) * 6));
    if (p) star(c, W / 2 + (i - 2) * 74, 612, 30 * p);
  }
  c.fillStyle = `rgba(255, 243, 196, ${1 - pop})`;
  c.fillRect(0, 0, W, H);
}
