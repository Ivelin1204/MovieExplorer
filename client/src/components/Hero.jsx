import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StarIcon } from './Icons';
import { formatRating } from '../utils/format';

const SLIDE_MS = 8000;
const MAX_SLIDES = 5;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function Hero({ movies, status }) {
  const slides = useMemo(
    () => (movies || []).filter((m) => m.backdropUrl || m.posterUrl).slice(0, MAX_SLIDES),
    [movies]
  );
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced] = useState(prefersReducedMotion);
  const autoplay = slides.length > 1 && !paused && !reduced;

  useEffect(() => {
    if (!autoplay) return undefined;
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [autoplay, index, slides.length]);

  useEffect(() => {
    function onVisibility() {
      setPaused(document.hidden);
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (status === 'error' || (status === 'done' && slides.length === 0)) return null;

  if (slides.length === 0) {
    return (
      <section className="hero hero--loading" aria-busy="true" aria-label="Loading featured movies">
        <div className="hero__content">
          <div className="skeleton skeleton--title" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line skeleton--short" />
        </div>
      </section>
    );
  }

  const movie = slides[index] || slides[0];

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Featured movies in cinemas now"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <div className="hero__stage" aria-hidden="true">
        {slides.map((m, i) => (
          <img
            key={m.id}
            className={`hero__bg${m.backdropUrl ? '' : ' hero__bg--poster'}${i === index ? ' is-active' : ''}`}
            src={m.backdropUrl || m.posterUrl}
            alt=""
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
        <div className="hero__shade" />
      </div>

      <div className="hero__content" key={movie.id} aria-live={autoplay ? 'off' : 'polite'}>
        <p className="hero__kicker">In cinemas now</p>
        <h1 className="hero__title">{movie.title}</h1>
        <div className="hero__facts">
          {movie.rating > 0 && (
            <span className="rating">
              <StarIcon width={16} height={16} />
              {formatRating(movie.rating)}
            </span>
          )}
          {movie.year && <span>{movie.year}</span>}
        </div>
        {movie.overview && <p className="hero__overview">{movie.overview}</p>}
        <Link to={`/movie/${movie.id}`} className="btn btn--primary">
          See details and trailer
        </Link>
      </div>

      {slides.length > 1 && (
        <div className="hero__picker" role="tablist" aria-label="Choose a featured movie">
          {slides.map((m, i) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={m.title}
              className={`hero__thumb${i === index ? ' is-active' : ''}`}
              onClick={() => setIndex(i)}
            >
              {m.posterUrl ? <img src={m.posterUrl} alt="" loading="lazy" /> : <span>{m.title}</span>}
              <span
                className="hero__progress"
                style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: autoplay ? 'running' : 'paused' }}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
