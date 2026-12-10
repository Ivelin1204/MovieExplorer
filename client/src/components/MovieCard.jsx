import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StarIcon, VolumeOffIcon } from './Icons';
import useTrailerPreview from '../hooks/useTrailerPreview';
import { formatRating } from '../utils/format';

function TrailerPreview({ youtubeKey }) {
  const [ready, setReady] = useState(false);
  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    controls: '0',
    playsinline: '1',
    loop: '1',
    playlist: youtubeKey,
    rel: '0',
    modestbranding: '1',
    iv_load_policy: '3',
    disablekb: '1',
    start: '4',
  });

  return (
    <div className={`movie-card__preview${ready ? ' is-ready' : ''}`} aria-hidden="true">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?${params}`}
        title="Trailer preview"
        tabIndex={-1}
        allow="autoplay; encrypted-media"
        // The player paints black for a moment before the video starts.
        onLoad={() => setTimeout(() => setReady(true), 700)}
      />
      <span className="movie-card__muted">
        <VolumeOffIcon width={14} height={14} />
      </span>
    </div>
  );
}

export default function MovieCard({ movie, index = 0 }) {
  const preview = useTrailerPreview(movie.id);

  return (
    <Link
      to={`/movie/${movie.id}`}
      className={`movie-card movie-card--${preview.phase}`}
      style={{ '--i': index % 20 }}
      {...preview.handlers}
    >
      <div className="movie-card__poster">
        {movie.posterUrl ? (
          <img src={movie.posterUrl} alt="" loading="lazy" />
        ) : (
          <div className="poster-fallback">
            <span>{movie.title}</span>
          </div>
        )}
        {preview.phase === 'playing' && <TrailerPreview youtubeKey={preview.key} />}
        {movie.rating > 0 && (
          <span className="movie-card__rating">
            <StarIcon width={12} height={12} />
            {formatRating(movie.rating)}
          </span>
        )}
        <span className="movie-card__wait" aria-hidden="true" />
      </div>
      <h3 className="movie-card__title">{movie.title}</h3>
      <p className="movie-card__year">{movie.year || 'Release date unknown'}</p>
    </Link>
  );
}
