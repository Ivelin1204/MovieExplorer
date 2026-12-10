import { Link } from 'react-router-dom';
import { ReelIcon } from './Icons';
import { scrollToTarget } from '../utils/smoothScroll';

// TMDB genre ids are fixed, so these links work without loading the genre list.
const POPULAR_GENRES = [
  { id: 28, name: 'Action' },
  { id: 35, name: 'Comedy' },
  { id: 18, name: 'Drama' },
  { id: 27, name: 'Horror' },
  { id: 878, name: 'Science Fiction' },
  { id: 16, name: 'Animation' },
];

function focusSearch() {
  scrollToTarget(0);
  document.querySelector('.search__input')?.focus({ preventScroll: true });
}

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Link to="/" className="logo" aria-label="Movie Explorer home">
            <ReelIcon className="logo__mark" width={36} height={36} />
            <span className="logo__word">Movie Explorer</span>
          </Link>
          <p>Find a movie, read about it, watch the trailer and test what you know.</p>
          <button type="button" className="btn btn--ghost" onClick={focusSearch}>
            Search for a movie
          </button>
        </div>

        <nav className="site-footer__col" aria-labelledby="footer-genres">
          <h2 id="footer-genres">Popular genres</h2>
          <ul>
            {POPULAR_GENRES.map((g) => (
              <li key={g.id}>
                <Link to={`/?genre=${g.id}`}>{g.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="site-footer__col" aria-labelledby="footer-explore">
          <h2 id="footer-explore">Explore</h2>
          <ul>
            <li><Link to="/">In cinemas now</Link></li>
            <li>
              <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">The Movie Database</a>
            </li>
            <li>
              <a href="https://github.com/Ivelin1204/MovieExplorer" target="_blank" rel="noreferrer">Source on GitHub</a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="site-footer__bottom">
        <p>© {year} Movie Explorer</p>
        <p>
          Movie data and images from{' '}
          <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>.
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </div>
    </footer>
  );
}
