import { useState } from 'react';
import { PlayIcon } from './Icons';

export default function Trailer({ youtubeKey, title, playing, onPlay }) {
  const [thumb, setThumb] = useState('maxresdefault');

  if (!youtubeKey) {
    return (
      <div className="trailer trailer--missing">
        <p>There’s no trailer for this movie yet.</p>
      </div>
    );
  }

  if (playing) {
    return (
      <div className="trailer">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0`}
          title={`${title} trailer`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <button type="button" className="trailer trailer--poster" onClick={onPlay} aria-label={`Play the ${title} trailer`}>
      <img
        src={`https://i.ytimg.com/vi/${youtubeKey}/${thumb}.jpg`}
        alt=""
        loading="lazy"
        onError={(e) => {
          if (thumb !== 'hqdefault') setThumb('hqdefault');
          else e.currentTarget.style.visibility = 'hidden';
        }}
        onLoad={(e) => {
          // YouTube serves a 120px grey placeholder when there is no HD thumbnail.
          if (e.currentTarget.naturalWidth <= 120 && thumb !== 'hqdefault') setThumb('hqdefault');
        }}
      />
      <span className="trailer__play">
        <PlayIcon width={28} height={28} />
      </span>
    </button>
  );
}
