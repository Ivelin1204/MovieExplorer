import { useEffect, useRef, useState } from 'react';
import { ChevronIcon } from './Icons';

export default function GenreRail({ genres, value, onChange }) {
  const scrollerRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    function update() {
      setEdges({
        start: el.scrollLeft <= 2,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
      });
    }
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [genres.length]);

  // Bring the active chip into view when arriving with ?genre= in the URL.
  useEffect(() => {
    const el = scrollerRef.current;
    const active = el?.querySelector('.chip.is-active');
    if (!el || !active) return;
    const target = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [value, genres.length]);

  function scrollBy(dir) {
    const el = scrollerRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' });
  }

  if (genres.length === 0) return <div className="genre-rail genre-rail--empty" />;

  const items = [{ id: '', name: 'All' }, ...genres];

  return (
    <nav
      className={`genre-rail${edges.start ? '' : ' has-start'}${edges.end ? '' : ' has-end'}`}
      aria-label="Browse by genre"
    >
      <button type="button" className="genre-rail__arrow genre-rail__arrow--start" onClick={() => scrollBy(-1)} tabIndex={-1} aria-hidden="true">
        <ChevronIcon direction="left" />
      </button>
      <div className="genre-rail__scroller" ref={scrollerRef} data-lenis-prevent-horizontal>
        {items.map((genre, i) => {
          const active = value !== null && String(value || '') === String(genre.id);
          return (
            <button
              key={genre.id || 'all'}
              type="button"
              className={`chip${active ? ' is-active' : ''}`}
              aria-pressed={active}
              style={{ '--i': i }}
              onClick={() => onChange(String(genre.id))}
            >
              {genre.name}
            </button>
          );
        })}
      </div>
      <button type="button" className="genre-rail__arrow genre-rail__arrow--end" onClick={() => scrollBy(1)} tabIndex={-1} aria-hidden="true">
        <ChevronIcon />
      </button>
    </nav>
  );
}
