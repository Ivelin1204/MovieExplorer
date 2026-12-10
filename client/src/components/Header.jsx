import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CloseIcon, ReelIcon, SearchIcon, StarIcon } from './Icons';
import MarqueeBulbs from './MarqueeBulbs';
import useLiveSearch from '../hooks/useLiveSearch';
import useTypewriter from '../hooks/useTypewriter';
import { formatRating } from '../utils/format';

const IDEAS = ['Dune', 'Spider-Man', 'Inception', 'Interstellar', 'The Matrix', 'Oppenheimer', 'Gladiator'];

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function Header() {
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const formRef = useRef(null);
  const listId = useId();
  const currentQuery = pathname === '/' ? searchParams.get('q') || '' : '';
  const [value, setValue] = useState(currentQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [scrolled, setScrolled] = useState(false);
  const live = useLiveSearch(value);
  const [focused, setFocused] = useState(false);
  const [reduced] = useState(prefersReducedMotion);
  const showIdeas = !focused && !value && !reduced;
  const idea = useTypewriter(IDEAS, showIdeas);

  // Keep the field in step with the URL (back/forward, clicking the logo).
  useEffect(() => {
    setValue(currentQuery);
  }, [currentQuery]);

  // Close the suggestions whenever the page changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname, currentQuery]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [live.query, live.status]);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Press "/" anywhere to jump to search.
  useEffect(() => {
    function onKey(e) {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Clicking anywhere outside the search closes the suggestions.
  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(e) {
      if (!formRef.current?.contains(e.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function showAll() {
    const q = value.trim();
    if (!q) return;
    setOpen(false);
    navigate(`/?q=${encodeURIComponent(q)}`);
    inputRef.current?.blur();
  }

  function openMovie(movie) {
    setOpen(false);
    setValue('');
    inputRef.current?.blur();
    navigate(`/movie/${movie.id}`);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (open && activeIndex >= 0 && live.results[activeIndex]) openMovie(live.results[activeIndex]);
    else showAll();
  }

  function handleKeyDown(e) {
    const count = live.results.length;
    if (e.key === 'Escape') {
      if (open) setOpen(false);
      else e.currentTarget.blur();
    } else if (e.key === 'ArrowDown' && count) {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i + 1) % count);
    } else if (e.key === 'ArrowUp' && count) {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i <= 0 ? count - 1 : i - 1));
    }
  }

  function clear() {
    setValue('');
    setOpen(false);
    if (currentQuery) navigate('/');
    inputRef.current?.focus();
  }

  const showPanel = open && live.active;
  const optionId = (i) => `${listId}-option-${i}`;

  return (
    <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="logo" aria-label="Movie Explorer home">
          <ReelIcon className="logo__mark" />
          <span className="logo__word">Movie Explorer</span>
        </Link>

        <form ref={formRef} className={`search${showPanel ? ' is-open' : ''}`} role="search" onSubmit={handleSubmit}>
          <MarqueeBulbs lit={focused || Boolean(value)} />
          <SearchIcon className="search__icon" />
          <input
            ref={inputRef}
            type="search"
            className="search__input"
            placeholder={showIdeas ? '' : 'Search for a movie'}
            aria-label="Search for a movie"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-activedescendant={showPanel && activeIndex >= 0 ? optionId(activeIndex) : undefined}
            autoComplete="off"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              setFocused(true);
              setOpen(true);
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={handleKeyDown}
          />
          {showIdeas && (
            <span className="search__idea" aria-hidden="true">
              Try “<span className="search__idea-word">{idea}</span><span className="search__caret" />”
            </span>
          )}
          {value ? (
            <button type="button" className="search__clear" onClick={clear} aria-label="Clear search">
              <CloseIcon width={16} height={16} />
            </button>
          ) : (
            <kbd className="search__hint" aria-hidden="true">/</kbd>
          )}

          {showPanel && (
            <div className="search__panel" data-lenis-prevent>
              {live.status === 'loading' && live.results.length === 0 && (
                <p className="search__status" role="status">Searching…</p>
              )}
              {live.status === 'error' && (
                <p className="search__status" role="status">Couldn’t reach the movie server. Press Enter to try again.</p>
              )}
              {live.status === 'done' && live.results.length === 0 && (
                <p className="search__status" role="status">No movies match “{live.query}”.</p>
              )}

              {live.results.length > 0 && (
                <ul
                  id={listId}
                  role="listbox"
                  aria-label="Matching movies"
                  className={`search__results${live.status === 'loading' ? ' is-stale' : ''}`}
                >
                  {live.results.map((movie, i) => (
                    <li
                      key={movie.id}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === activeIndex}
                      className={`search__result${i === activeIndex ? ' is-active' : ''}`}
                      style={{ '--i': i }}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => openMovie(movie)}
                      onMouseEnter={() => setActiveIndex(i)}
                    >
                      <span className="search__thumb">
                        {movie.posterUrl && <img src={movie.posterUrl.replace('/w500/', '/w92/')} alt="" loading="lazy" />}
                      </span>
                      <span className="search__text">
                        <span className="search__title">{movie.title}</span>
                        <span className="search__meta">
                          {movie.year || 'Release date unknown'}
                          {movie.rating > 0 && (
                            <span className="search__rating">
                              <StarIcon width={12} height={12} />
                              {formatRating(movie.rating)}
                            </span>
                          )}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {live.results.length > 0 && (
                <button
                  type="button"
                  className="search__all"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={showAll}
                >
                  See all {live.total > live.results.length ? `${live.total.toLocaleString('en')} ` : ''}results for “{live.query}”
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </header>
  );
}
