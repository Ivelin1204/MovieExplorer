import { useEffect, useRef, useState } from 'react';

const SPACING = 11; // px between bulbs
const INSET = 2.5; // keeps the bulbs inside the SVG box

// A ring of small bulbs around the search field, like a cinema marquee. The
// bulbs are drawn as round dots along a pill-shaped outline. Two sets sit in
// between each other so they can light up in turn ("chasing" lights).
export default function MarqueeBulbs({ lit }) {
  const ref = useRef(null);
  const [box, setBox] = useState(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  let rect = null;
  if (box && box.width > 0) {
    const w = box.width - INSET * 2;
    const h = box.height - INSET * 2;
    const r = h / 2;
    const perimeter = 2 * (w - h) + Math.PI * h;
    // An even number of bulbs, so the two alternating sets match up all round.
    const count = Math.max(2, Math.round(perimeter / SPACING / 2) * 2);
    rect = { x: INSET, y: INSET, width: w, height: h, rx: r, pathLength: count };
  }

  return (
    <svg ref={ref} className={`marquee${lit ? ' is-lit' : ''}`} aria-hidden="true">
      {rect && (
        <>
          <rect className="marquee__set marquee__set--a" {...rect} />
          <rect className="marquee__set marquee__set--b" {...rect} />
        </>
      )}
    </svg>
  );
}
