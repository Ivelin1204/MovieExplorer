import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CloseIcon, ReelIcon, SearchIcon } from './Icons';

export default function Header() {
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const currentQuery = pathname === '/' ? searchParams.get('q') || '' : '';
  const [value, setValue] = useState(currentQuery);
  const [scrolled, setScrolled] = useState(false);

  // Keep the field in step with the URL (back/forward, clicking the logo).
  useEffect(() => {
    setValue(currentQuery);
  }, [currentQuery]);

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

  function handleSubmit(e) {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    navigate(`/?q=${encodeURIComponent(q)}`);
    inputRef.current?.blur();
  }

  function clear() {
    setValue('');
    if (currentQuery) navigate('/');
    inputRef.current?.focus();
  }

  return (
    <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="logo" aria-label="Movie Explorer home">
          <ReelIcon className="logo__mark" />
          <span className="logo__word">Movie Explorer</span>
        </Link>

        <form className="search" role="search" onSubmit={handleSubmit}>
          <SearchIcon className="search__icon" />
          <input
            ref={inputRef}
            type="search"
            className="search__input"
            placeholder="Search for a movie"
            aria-label="Search for a movie"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') e.currentTarget.blur();
            }}
          />
          {value ? (
            <button type="button" className="search__clear" onClick={clear} aria-label="Clear search">
              <CloseIcon width={16} height={16} />
            </button>
          ) : (
            <kbd className="search__hint" aria-hidden="true">/</kbd>
          )}
        </form>
      </div>
    </header>
  );
}
