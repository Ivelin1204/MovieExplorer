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

const HOLD_MS = 450; // touch: how long to hold a card before the preview starts
const MOVE_TOLERANCE = 10; // px a finger may drift before it counts as scrolling

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Only one preview plays at a time across the whole grid.
let stopCurrent = null;

// Hover a card with the mouse, or hold it with a finger, and its trailer
// starts, muted.
//   idle     -> nothing
//   pressing -> touch only: finger down, waiting to see if it is a hold
//   waiting  -> bar fills, trailer key loading
//   loading  -> player mounted but invisible while YouTube shows its controls
//   playing  -> video visible
// With the mouse the preview stops when the pointer leaves. With touch it
// keeps playing after you let go, and stops when you scroll, touch anything
// else or hold another card. Tapping the playing card opens the movie.
export default function useTrailerPreview(movieId) {
  const [state, setState] = useState({ phase: 'idle', key: null });
  const active = useRef(false);
  const timer = useRef(null);
  const hold = useRef(null); // { x, y, timer }
  const suppressClick = useRef(false);
  const cleanupTouch = useRef(null);

  function stop() {
    active.current = false;
    clearTimeout(timer.current);
    cleanupTouch.current?.();
    cleanupTouch.current = null;
    if (stopCurrent === stop) stopCurrent = null;
    setState({ phase: 'idle', key: null });
  }

  useEffect(() => () => {
    clearTimeout(timer.current);
    clearTimeout(hold.current?.timer);
    cleanupTouch.current?.();
    if (stopCurrent === stop) stopCurrent = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function start(delay) {
    if (stopCurrent && stopCurrent !== stop) stopCurrent();
    stopCurrent = stop;
    active.current = true;
    if (keys.get(movieId) === null) {
      setState({ phase: 'idle', key: null }); // known: no trailer
      return;
    }
    setState({ phase: 'waiting', key: null });
    const keyPromise = lookup(movieId);
    timer.current = setTimeout(async () => {
      const key = await keyPromise;
      if (!active.current) return;
      setState(key ? { phase: 'loading', key } : { phase: 'idle', key: null });
    }, delay);
  }

  // ----- mouse -----
  function onPointerEnter(e) {
    if (e.pointerType !== 'mouse' || reducedMotion()) return;
    start(HOVER_DELAY_MS);
  }

  function onPointerLeave(e) {
    if (e.pointerType === 'mouse') stop();
  }

  // ----- touch -----
  function cancelHold() {
    if (!hold.current) return;
    clearTimeout(hold.current.timer);
    hold.current = null;
    setState((s) => (s.phase === 'pressing' ? { phase: 'idle', key: null } : s));
  }

  function startFromHold(card) {
    hold.current = null;
    suppressClick.current = true; // the finger lifting must not open the movie
    navigator.vibrate?.(12);
    start(0);

    // Stop when the page scrolls or the user touches anything else.
    const startY = window.scrollY;
    function onScroll() {
      if (Math.abs(window.scrollY - startY) > 60) stop();
    }
    function onOutside(e) {
      if (!card.contains(e.target)) stop();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', onOutside, true);
    cleanupTouch.current = () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', onOutside, true);
    };
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' || reducedMotion()) return;
    if (active.current) return; // already previewing: a tap will open the movie
    const card = e.currentTarget;
    setState({ phase: 'pressing', key: null });
    hold.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => startFromHold(card), HOLD_MS),
    };
  }

  function onPointerMove(e) {
    const h = hold.current;
    if (!h) return;
    if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > MOVE_TOLERANCE) cancelHold();
  }

  function onPointerUp() {
    cancelHold(); // released before the hold time: a normal tap
  }

  function onClick(e) {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.preventDefault();
    }
  }

  function onContextMenu(e) {
    // Long-pressing a link opens the browser's menu; the hold is ours.
    if (hold.current || active.current) e.preventDefault();
  }

  function onReady() {
    if (active.current) setState((s) => (s.phase === 'loading' ? { ...s, phase: 'playing' } : s));
  }

  return {
    ...state,
    onReady,
    onFail: stop,
    handlers: {
      onPointerEnter,
      onPointerLeave,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: cancelHold,
      onClick,
      onContextMenu,
    },
  };
}
