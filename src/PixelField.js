import React, { useEffect, useRef } from 'react';

const CELL_SIZE = 4;
const CELL_GAP = 6;
const SHADES = [
  'rgba(162, 207, 204, 0.15)',
  'rgba(157, 185, 210, 0.16)',
  'rgba(223, 204, 194, 0.12)',
  'rgba(222, 174, 181, 0.14)',
  'rgba(248, 229, 198, 0.18)',
  'rgba(167, 198, 180, 0.14)',
];
const GLOW_SHADES = [
  'rgba(72, 231, 196, 0.28)',
  'rgba(110, 165, 255, 0.26)',
  'rgba(255, 118, 154, 0.25)',
  'rgba(203, 239, 124, 0.24)',
];

function PixelField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!context) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let cells = [];
    let timer;

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const step = CELL_SIZE + CELL_GAP;
      const now = Date.now();
      context.clearRect(0, 0, width, height);

      cells.forEach((cell) => {
        if (!reducedMotion && cell.nextChange <= now) {
          cell.shade = Math.floor(Math.random() * SHADES.length);
          cell.nextChange = now + 140 + Math.random() * 760;
          if (cell.glow) cell.glowOn = Math.random() > 0.3;
        }

        context.shadowBlur = cell.glow && cell.glowOn ? 12 : 0;
        context.shadowColor = cell.glow && cell.glowOn ? GLOW_SHADES[cell.glowShade] : 'transparent';
        context.fillStyle = cell.glow && cell.glowOn ? GLOW_SHADES[cell.glowShade] : SHADES[cell.shade];
        context.fillRect(cell.x * step, cell.y * step, CELL_SIZE, CELL_SIZE);
      });
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';

      if (!reducedMotion) timer = window.setTimeout(draw, 100);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = window.innerWidth;
      const height = window.innerHeight;
      const step = CELL_SIZE + CELL_GAP;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      window.clearTimeout(timer);
      cells = [];

      for (let y = 0; y <= Math.ceil(height / step); y += 1) {
        for (let x = 0; x <= Math.ceil(width / step); x += 1) {
          cells.push({
            x,
            y,
            shade: Math.floor(Math.random() * SHADES.length),
            nextChange: Date.now() + Math.random() * 900,
            glow: Math.random() < 0.003,
            glowShade: Math.floor(Math.random() * GLOW_SHADES.length),
            glowOn: true,
          });
        }
      }

      draw();
    };

    resize();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      window.clearTimeout(timer);
    };
  }, []);

  return <canvas ref={canvasRef} className="pixel-field" aria-hidden="true" />;
}

export default PixelField;