import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Hero from '../components/Hero';
import GenreRail from '../components/GenreRail';
import MovieGrid, { MovieGridSkeleton } from '../components/MovieGrid';
import useSlowHint from '../hooks/useSlowHint';
import { scrollToTarget } from '../utils/smoothScroll';
import { searchMovies, discoverByGenre, getGenres, getNowPlaying } from '../api';

function mergeUnique(prev, next) {
  const seen = new Set(prev.map((m) => m.id));
  return [...prev, ...next.filter((m) => !seen.has(m.id))];
}

// One paged list of movies: first page, "load more", loading and error state.
function usePagedMovies(fetchPage, key) {
  const [state, setState] = useState({ movies: [], page: 0, totalPages: 1, total: 0, status: 'idle' });
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!fetchPage) {
      setState({ movies: [], page: 0, totalPages: 1, total: 0, status: 'idle' });
      return undefined;
    }
    let ignore = false;
    setState((s) => ({ ...s, movies: [], status: 'loading' }));
    fetchPage(1)
      .then((data) => {
        if (ignore) return;
        setState({
          movies: mergeUnique([], data.results),
          page: data.page,
          totalPages: data.totalPages,
          total: data.totalResults ?? data.results.length,
          status: 'done',
        });
      })
      .catch(() => {
        if (!ignore) setState((s) => ({ ...s, status: 'error' }));
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const data = await fetchPage(state.page + 1);
      setState((s) => ({
        ...s,
        movies: mergeUnique(s.movies, data.results),
        page: data.page,
        totalPages: data.totalPages,
      }));
    } catch {
      // Keep what we have; the button stays so the visitor can try again.
    } finally {
      setLoadingMore(false);
    }
  }

  const status = fetchPage && state.status === 'idle' ? 'loading' : state.status;

  return {
    ...state,
    status,
    loadingMore,
    hasMore: status === 'done' && state.page < state.totalPages,
    loadMore,
    retry: () => setAttempt((a) => a + 1),
  };
}

function LoadMore({ list }) {
  if (!list.hasMore) return null;
  return (
    <button type="button" className="btn btn--ghost load-more" onClick={list.loadMore} disabled={list.loadingMore}>
      {list.loadingMore ? 'Loading more…' : 'Show more movies'}
    </button>
  );
}

function SlowHint({ active }) {
  const slow = useSlowHint(active);
  if (!slow) return null;
  return (
    <p className="notice" role="status">
      The movie server is waking up. The first load can take up to a minute.
    </p>
  );
}

function ErrorState({ onRetry }) {
  return (
    <div className="empty-state">
      <h3>Couldn’t reach the movie server</h3>
      <p>Check your connection, then try again.</p>
      <button type="button" className="btn btn--ghost" onClick={onRetry}>Try again</button>
    </div>
  );
}

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const genre = searchParams.get('genre') || '';
  const browsing = Boolean(query || genre);

  const [genres, setGenres] = useState([]);
  useEffect(() => {
    getGenres()
      .then((data) => setGenres(data.genres || []))
      .catch(() => setGenres([]));
  }, []);

  const fetchNowPlaying = useCallback((page) => getNowPlaying(page), []);
  const nowPlaying = usePagedMovies(fetchNowPlaying, 'now-playing');

  const fetchResults = query
    ? (page) => searchMovies(query, page)
    : genre
      ? (page) => discoverByGenre(genre, page)
      : null;
  const results = usePagedMovies(fetchResults, query ? `q:${query}` : genre ? `g:${genre}` : '');

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    scrollToTarget(0);
  }, [query, genre]);

  function selectGenre(id) {
    setSearchParams(id ? { genre: id } : {});
  }

  const genreName = genres.find((g) => String(g.id) === genre)?.name;

  return (
    <div className="home">
      {!browsing && <Hero movies={nowPlaying.movies} status={nowPlaying.status} />}

      <div className={`page${browsing ? ' page--browsing' : ''}`}>
        <GenreRail genres={genres} value={query ? null : genre} onChange={selectGenre} />

        {browsing ? (
          <section className="results" aria-busy={results.status === 'loading'}>
            <header className="section-head">
              <h2>{query ? <>Results for “{query}”</> : genreName || 'Genre'}</h2>
              {results.status === 'done' && results.total > 0 && (
                <p className="section-head__count">
                  {query ? `${results.total.toLocaleString('en')} movies` : 'Most popular first'}
                </p>
              )}
            </header>

            <SlowHint active={results.status === 'loading'} />
            {results.status === 'loading' && <MovieGridSkeleton />}
            {results.status === 'error' && <ErrorState onRetry={results.retry} />}
            {results.status === 'done' && results.movies.length === 0 && (
              <div className="empty-state">
                <h3>No movies match “{query}”</h3>
                <p>Try a shorter title or check the spelling.</p>
              </div>
            )}
            <MovieGrid movies={results.movies} />
            <LoadMore list={results} />
          </section>
        ) : (
          <section className="now-playing" aria-busy={nowPlaying.status === 'loading'}>
            <header className="section-head">
              <h2>In cinemas now</h2>
            </header>
            <SlowHint active={nowPlaying.status === 'loading'} />
            {nowPlaying.status === 'loading' && <MovieGridSkeleton />}
            {nowPlaying.status === 'error' && <ErrorState onRetry={nowPlaying.retry} />}
            <MovieGrid movies={nowPlaying.movies} />
            <LoadMore list={nowPlaying} />
          </section>
        )}
      </div>
    </div>
  );
}
