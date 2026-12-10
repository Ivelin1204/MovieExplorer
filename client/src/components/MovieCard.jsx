import { Link } from 'react-router-dom';
import { StarIcon } from './Icons';
import TrailerPreview from './TrailerPreview';
import useTrailerPreview from '../hooks/useTrailerPreview';
import { formatRating } from '../utils/format';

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
        {(preview.phase === 'loading' || preview.phase === 'playing') && (
          <TrailerPreview
            youtubeKey={preview.key}
            visible={preview.phase === 'playing'}
            onReady={preview.onReady}
            onFail={preview.onFail}
          />
        )}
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
