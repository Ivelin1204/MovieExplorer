import MovieCard from './MovieCard';

export function MovieGridSkeleton({ count = 12 }) {
  return (
    <div className="movie-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="movie-card movie-card--skeleton" key={i}>
          <div className="movie-card__poster skeleton" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line skeleton--short" />
        </div>
      ))}
    </div>
  );
}

export default function MovieGrid({ movies }) {
  if (!movies || movies.length === 0) return null;

  return (
    <div className="movie-grid">
      {movies.map((movie, i) => (
        <MovieCard key={movie.id} movie={movie} index={i} />
      ))}
    </div>
  );
}
