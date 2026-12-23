import { useLayoutEffect, useRef } from 'react';

// The huge headline behind the TVs, sized to fill the screen's width
export default function BigTitle({ children }) {
  const box = useRef(null);
  const text = useRef(null);

  useLayoutEffect(() => {
    let live = true;
    const fit = () => {
      if (!live) return;
      const small = window.innerWidth <= 820;
      box.current.style.fontSize = '100px';
      const width = text.current.offsetWidth || 1;
      const size = Math.min((100 * (window.innerWidth - (small ? 28 : 76))) / width, window.innerHeight * (small ? 0.16 : 0.33));
      box.current.style.fontSize = `${size}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
      window.removeEventListener('resize', fit);
    };
  }, [children]);

  return (
    <h1 className="big-title disp" ref={box} tabIndex={-1}>
      <span ref={text}>{children}</span>
    </h1>
  );
}
