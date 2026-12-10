import { useEffect, useRef, useState } from 'react';
import { VolumeIcon, VolumeOffIcon } from './Icons';

const YT_ORIGIN = 'https://www.youtube-nocookie.com';
const START_AT = 4; // skip studio logos at the very start
// Whenever playback starts (or restarts after buffering), YouTube shows its
// title, a big pause button and arrows for about three seconds, even with
// controls=0. The video stays hidden behind the poster until that has gone.
const CHROME_MS = 3200;
// If the player never reports back, show it anyway after this long.
const FALLBACK_MS = 5500;
const VOLUME = 70;

// Sound stays on for the next previews once you turn it on.
let soundOn = false;

// Muted, looping YouTube trailer that fills a poster. It talks to the player
// through the IFrame API's postMessage protocol (no extra script): to know
// when the video is really playing, to loop by seeking back (a one-video
// playlist would add previous/next arrows) and to switch the sound.
export default function TrailerPreview({ youtubeKey, onReady, onFail }) {
  const frameRef = useRef(null);
  const [shown, setShown] = useState(false);
  const [muted, setMuted] = useState(true);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;
  const wantSound = useRef(soundOn);

  function send(func, args = []) {
    frameRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      YT_ORIGIN
    );
  }

  useEffect(() => {
    const frame = frameRef.current;
    let revealTimer = null;
    let fallbackTimer = null;
    let listenTimer = null;
    let heardFromPlayer = false;
    let everShown = false;
    let isShown = false;

    function show() {
      revealTimer = null;
      isShown = true;
      setShown(true);
      if (!everShown) {
        everShown = true;
        onReadyRef.current();
      }
    }

    function hide() {
      clearTimeout(revealTimer);
      revealTimer = null;
      if (isShown) {
        isShown = false;
        setShown(false);
      }
    }

    function onState(state) {
      if (state === 1) {
        clearTimeout(fallbackTimer);
        if (!isShown && !revealTimer) revealTimer = setTimeout(show, CHROME_MS);
        if (wantSound.current) {
          send('unMute');
          send('setVolume', [VOLUME]);
        }
      } else if (state === 0) {
        hide(); // ended: loop back without showing YouTube's end screen
        send('seekTo', [START_AT, true]);
        send('playVideo');
      } else if (state === 2 && wantSound.current) {
        // The browser paused it when the sound came on: go back to muted.
        wantSound.current = false;
        soundOn = false;
        send('mute');
        send('playVideo');
      } else if (state === 2 || state === 3) {
        hide(); // paused or buffering: YouTube's controls come back
      }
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
      if (data?.event === 'onStateChange') onState(data.info);
      else if (data?.event === 'infoDelivery' && data.info) {
        if (typeof data.info.playerState === 'number') onState(data.info.playerState);
        if (typeof data.info.muted === 'boolean') setMuted(data.info.muted);
      }
    }

    function onLoad() {
      // Ask the player to report back; repeat a few times in case it was not ready yet.
      let tries = 0;
      listenTimer = setInterval(() => {
        frame?.contentWindow?.postMessage(
          JSON.stringify({ event: 'listening', id: youtubeKey, channel: 'widget' }),
          YT_ORIGIN
        );
        tries += 1;
        if (tries > 10 || revealTimer || isShown) clearInterval(listenTimer);
      }, 250);
      fallbackTimer = setTimeout(() => {
        if (revealTimer || isShown) return;
        // The player answered but never started: autoplay was blocked (some
        // phones do this). Keep the poster instead of showing a paused video.
        if (heardFromPlayer) onFailRef.current?.();
        // No answer at all: the API channel failed, the video likely plays.
        else show();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeKey]);

  function toggleSound(e) {
    // The button sits inside the card link: don't open the movie.
    e.preventDefault();
    e.stopPropagation();
    const on = muted;
    wantSound.current = on;
    soundOn = on;
    if (on) {
      send('unMute');
      send('setVolume', [VOLUME]);
    } else {
      send('mute');
    }
    setMuted(!on);
  }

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
    <div className={`movie-card__preview${shown ? ' is-ready' : ''}`}>
      <iframe
        ref={frameRef}
        src={`${YT_ORIGIN}/embed/${youtubeKey}?${params}`}
        title="Trailer preview"
        tabIndex={-1}
        aria-hidden="true"
        allow="autoplay; encrypted-media"
      />
      <button
        type="button"
        className={`movie-card__sound${muted ? '' : ' is-on'}`}
        onClick={toggleSound}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label={muted ? 'Turn trailer sound on' : 'Turn trailer sound off'}
        aria-pressed={!muted}
        tabIndex={-1}
      >
        {muted ? <VolumeOffIcon width={15} height={15} /> : <VolumeIcon width={15} height={15} />}
      </button>
    </div>
  );
}
