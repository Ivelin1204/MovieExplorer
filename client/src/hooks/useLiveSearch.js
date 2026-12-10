import { useEffect, useRef, useState } from 'react';
import { searchMovies } from '../api';

const DELAY_MS = 250;
const MIN_CHARS = 2;
const MAX_RESULTS = 6;

// Searches as the visitor types: waits for a short pause, ignores answers that
// arrive after a newer query, and remembers earlier answers so going back
// (deleting a letter) is instant.
export default function useLiveSearch(rawQuery) {
  const query = rawQuery.trim();
  const [state, setState] = useState({ query: '', status: 'idle', results: [], total: 0 });
  const cache = useRef(new Map());
  const latest = useRef('');

  useEffect(() => {
    latest.current = query;

    if (query.length < MIN_CHARS) {
      setState({ query, status: 'idle', results: [], total: 0 });
      return undefined;
    }

    const cached = cache.current.get(query.toLowerCase());
    if (cached) {
      setState({ query, status: 'done', ...cached });
      return undefined;
    }

    setState((s) => ({ ...s, query, status: 'loading' }));
    const t = setTimeout(() => {
      searchMovies(query)
        .then((data) => {
          const entry = { results: data.results.slice(0, MAX_RESULTS), total: data.totalResults ?? data.results.length };
          cache.current.set(query.toLowerCase(), entry);
          if (latest.current === query) setState({ query, status: 'done', ...entry });
        })
        .catch(() => {
          if (latest.current === query) setState({ query, status: 'error', results: [], total: 0 });
        });
    }, DELAY_MS);

    return () => clearTimeout(t);
  }, [query]);

  return { ...state, active: query.length >= MIN_CHARS };
}
