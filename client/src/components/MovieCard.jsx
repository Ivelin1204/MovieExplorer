import { Link } from 'react-router-dom';
import { StarIcon } from './Icons';
import { formatRating } from '../utils/format';

export default function MovieCard({ movie, index = 0 }) {
  return (
    <Link to={`/movie/${movie.id}`} className="movie-card" style={{ '--i': index % 20 }}>
      <div className="movie-card__poster">
        {movie.posterUrl ? (
          <img src={movie.posterUrl} alt="" loading="lazy" />
        ) : (
          <div className="poster-fallback">
            <span>{movie.title}</span>
          </div>
        )}
        {movie.rating > 0 && (
          <span className="movie-card__rating">
            <StarIcon width={12} height={12} />
            {formatRating(movie.rating)}
          </span>
        )}
      </div>
      <h3 className="movie-card__title">{movie.title}</h3>
      <p className="movie-card__year">{movie.year || 'Release date unknown'}</p>
    </Link>
  );
}
