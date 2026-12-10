import { useEffect, useRef, useState } from 'react';
import { getTrailerKey } from '../api';

// Short pause before anything loads, so sweeping the mouse across the grid
// does not start a player in every card it passes.
const HOVER_DELAY_MS = 450;

// Trailer keys already looked up (null = this movie has none). Shared by all
// cards so hovering the same movie twice costs nothing.
const keys = new Map();
const pending = new Map();

function lookup(id) {
  if (keys.has(id)) return Promise.resolve(keys.get(id));
  if (!pending.has(id)) {
    pending.set(
      id,
      getTrailerKey(id)
        .then((data) => data.key || null)
        .catch(() => null) // older server without the endpoint, or offline
        .then((key) => {
          keys.set(id, key);
          pending.delete(id);
          return key;
        })
    );
  }
  return pending.get(id);
}

function canPreview(e) {
  return (
    e.pointerType === 'mouse' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// Hover a card with the mouse and its trailer starts, muted.
//   idle    -> nothing
//   waiting -> bar fills, trailer key loading
//   loading -> player mounted but invisible while YouTube shows its controls
//   playing -> video visible
export default function useTrailerPreview(movieId) {
  const [state, setState] = useState({ phase: 'idle', key: null });
  const hovering = useRef(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function onPointerEnter(e) {
    if (!canPreview(e)) return;
    hovering.current = true;
    if (keys.get(movieId) === null) return; // known: no trailer
    setState({ phase: 'waiting', key: null });
    const keyPromise = lookup(movieId);
    timer.current = setTimeout(async () => {
      const key = await keyPromise;
      if (!hovering.current) return;
      setState(key ? { phase: 'loading', key } : { phase: 'idle', key: null });
    }, HOVER_DELAY_MS);
  }

  function onPointerLeave() {
    hovering.current = false;
    clearTimeout(timer.current);
    setState({ phase: 'idle', key: null });
  }

  function onReady() {
    if (hovering.current) setState((s) => (s.phase === 'loading' ? { ...s, phase: 'playing' } : s));
  }

  return { ...state, onReady, handlers: { onPointerEnter, onPointerLeave } };
}
