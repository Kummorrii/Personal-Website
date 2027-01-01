import { HOLLOWS, pages } from '../content';

const SHAPES = [
  'M22 8 L148 8 L156 0 L164 8 L292 8 L276 38 L286 38 L262 70 L8 70 L18 44 L6 44 Z',
  'M18 6 L236 6 L236 -6 L294 36 L236 78 L236 66 L4 66 Z',
  'M34 4 L294 4 L262 70 L4 70 Z M0 26 L16 26 L10 38 L-5 38 Z',
  'M8 8 L56 8 L56 2 L190 2 L190 8 L292 8 L292 62 L270 62 L270 78 L254 78 L254 62 L96 62 L96 72 L82 72 L82 62 L8 62 Z',
  'M26 4 L274 4 L274 26 L290 37 L274 48 L274 70 L26 70 L26 48 L10 37 L26 26 Z',
];

export const plateClass = (page) => `plate p${HOLLOWS.indexOf(page)}`;

// The logo-style name on each hollow
export default function Nameplate({ page }) {
  return (
    <>
      <svg viewBox="-8 -10 312 96" aria-hidden="true">
        <path d={SHAPES[HOLLOWS.indexOf(page)]} />
        {pages[page].id === 'f1' && (
          <g fill="#17141F">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <path key={k} d={`M${226 + k * 9 - (k % 2) * 4} ${k % 2 ? 13 : 4} h9 l-4.4 9 h-9z`} />
            ))}
          </g>
        )}
      </svg>
      <b>{pages[page].name}</b>
    </>
  );
}
