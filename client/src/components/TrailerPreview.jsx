import { useEffect, useRef } from 'react';
import { VolumeOffIcon } from './Icons';

const YT_ORIGIN = 'https://www.youtube-nocookie.com';
const START_AT = 4; // skip studio logos at the very start
// After playback starts, YouTube shows its title, pause button and arrows for
// about three seconds even with controls=0. Keep the video hidden until then.
const CHROME_MS = 3000;
// If the player never reports back, show it anyway after this long.
const FALLBACK_MS = 5500;

// Muted, looping YouTube trailer that fills a poster. It talks to the player
// through the IFrame API's postMessage protocol (no extra script) to know when
// the video is really playing, and loops by seeking back instead of using a
// playlist, which would add previous/next arrows.
export default function TrailerPreview({ youtubeKey, visible, onReady, onFail }) {
  const frameRef = useRef(null);
  const readyCalled = useRef(false);
  // The parent passes a new function on every render; keep the latest one
  // without restarting the player listeners.
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;

  useEffect(() => {
    const frame = frameRef.current;
    let revealTimer = null;
    let fallbackTimer = null;
    let listenTimer = null;
    let heardFromPlayer = false;

    function send(message) {
      frame?.contentWindow?.postMessage(JSON.stringify(message), YT_ORIGIN);
    }

    function reveal() {
      if (readyCalled.current) return;
      readyCalled.current = true;
      onReadyRef.current();
    }

    function onMessage(e) {
      if (e.source !== frame?.contentWindow || e.origin !== YT_ORIGIN) return;
      let data;
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      heardFromPlayer = true;
      const state = data?.event === 'onStateChange' ? data.info : data?.info?.playerState;
      if (state === 1 && !revealTimer) {
        revealTimer = setTimeout(reveal, CHROME_MS); // playing
      } else if (state === 0) {
        send({ event: 'command', func: 'seekTo', args: [START_AT, true] }); // ended: loop
        send({ event: 'command', func: 'playVideo', args: [] });
      }
    }

    function onLoad() {
      // Ask the player to report its state; repeat a few times in case it was not ready yet.
      let tries = 0;
      listenTimer = setInterval(() => {
        send({ event: 'listening', id: youtubeKey, channel: 'widget' });
        tries += 1;
        if (tries > 10 || revealTimer) clearInterval(listenTimer);
      }, 250);
      fallbackTimer = setTimeout(() => {
        if (revealTimer) return; // playing; reveal is on its way
        // The player answered but never started: autoplay was blocked (some
        // phones do this). Keep the poster instead of showing a paused video.
        if (heardFromPlayer) onFailRef.current?.();
        // No answer at all: the API channel failed, the video likely plays.
        else reveal();
      }, FALLBACK_MS);
    }

    window.addEventListener('message', onMessage);
    frame?.addEventListener('load', onLoad);
    return () => {
      window.removeEventListener('message', onMessage);
      frame?.removeEventListener('load', onLoad);
      clearTimeout(revealTimer);
      clearTimeout(fallbackTimer);
      clearInterval(listenTimer);
    };
  }, [youtubeKey]);

  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    controls: '0',
    playsinline: '1',
    rel: '0',
    iv_load_policy: '3',
    disablekb: '1',
    fs: '0',
    start: String(START_AT),
    enablejsapi: '1',
    origin: window.location.origin,
  });

  return (
    <div className={`movie-card__preview${visible ? ' is-ready' : ''}`} aria-hidden="true">
      <iframe
        ref={frameRef}
        src={`${YT_ORIGIN}/embed/${youtubeKey}?${params}`}
        title="Trailer preview"
        tabIndex={-1}
        allow="autoplay; encrypted-media"
      />
      <span className="movie-card__muted">
        <VolumeOffIcon width={14} height={14} />
      </span>
    </div>
  );
}
