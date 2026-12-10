import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Trailer from '../components/Trailer';
import Trivia from '../components/Trivia';
import { ArrowLeftIcon, PlayIcon, StarIcon } from '../components/Icons';
import useSlowHint from '../hooks/useSlowHint';
import { scrollToTarget } from '../utils/smoothScroll';
import { getMovieDetails } from '../api';
import { formatCount, formatDate, formatRating, formatRuntime } from '../utils/format';

function BackButton() {
  const navigate = useNavigate();
  function goBack() {
    if (window.history.state && window.history.state.idx > 0) navigate(-1);
    else navigate('/');
  }
  return (
    <button type="button" onClick={goBack} className="back-button">
      <ArrowLeftIcon width={18} height={18} />
      Back
    </button>
  );
}

function DetailSkeleton() {
  const slow = useSlowHint(true);
  return (
    <div className="detail" aria-busy="true">
      <div className="detail__backdrop detail__backdrop--empty" />
      <div className="page detail__body">
        <div className="detail__top">
          <div className="detail__poster skeleton" />
          <div className="detail__info">
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line skeleton--short" />
            {slow && (
              <p className="notice" role="status">
                The movie server is waking up. The first load can take up to a minute.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MovieDetail() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const trailerRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    setStatus('loading');
    setPlaying(false);
    getMovieDetails(id)
      .then((data) => {
        if (ignore) return;
        setMovie(data);
        setStatus('done');
        document.title = `${data.title}${data.year ? ` (${data.year})` : ''} · Movie Explorer`;
      })
      .catch(() => {
        if (!ignore) setStatus('error');
      });
    return () => {
      ignore = true;
      document.title = 'Movie Explorer';
    };
  }, [id, attempt]);

  if (status === 'loading') return <DetailSkeleton />;

  if (status === 'error') {
    return (
      <div className="page page--browsing">
        <BackButton />
        <div className="empty-state">
          <h3>Couldn’t load this movie</h3>
          <p>The movie server didn’t respond. Check your connection, then try again.</p>
          <button type="button" className="btn btn--ghost" onClick={() => setAttempt((a) => a + 1)}>Try again</button>
        </div>
      </div>
    );
  }

  function watchTrailer() {
    setPlaying(true);
    const el = trailerRef.current;
    if (!el) return;
    const header = 72;
    const room = window.innerHeight - header - el.offsetHeight;
    scrollToTarget(el, { offset: -header - Math.max(16, room / 2) });
  }

  const runtime = formatRuntime(movie.runtime);
  const released = formatDate(movie.releaseDate);
  const backdrop = movie.backdropUrl || movie.posterUrl;

  return (
    <article className="detail">
      <div className={`detail__backdrop${movie.backdropUrl ? '' : ' detail__backdrop--poster'}`} aria-hidden="true">
        {backdrop && <img src={backdrop} alt="" />}
      </div>

      <div className="page detail__body">
        <BackButton />

        <div className="detail__top">
          {movie.posterUrl ? (
            <img className="detail__poster" src={movie.posterUrl} alt={`${movie.title} poster`} />
          ) : (
            <div className="detail__poster poster-fallback"><span>{movie.title}</span></div>
          )}

          <div className="detail__info">
            <h1 className="detail__title">{movie.title}</h1>
            {movie.tagline && <p className="detail__tagline">{movie.tagline}</p>}

            {movie.rating > 0 && (
            <div className="detail__score">
              <span className="detail__rating">
                <StarIcon width={22} height={22} />
                <strong>{formatRating(movie.rating)}</strong>
                <span className="detail__rating-scale">/10</span>
              </span>
              <span className="detail__votes">{formatCount(movie.voteCount)} votes on TMDB</span>
            </div>
            )}

            {movie.genres.length > 0 && (
              <ul className="tags" aria-label="Genres">
                {movie.genres.map((g) => <li key={g} className="tag">{g}</li>)}
              </ul>
            )}

            {movie.overview && <p className="detail__overview">{movie.overview}</p>}

            <dl className="facts">
              {movie.director && (
                <div><dt>Director</dt><dd>{movie.director}</dd></div>
              )}
              {released && (
                <div><dt>Released</dt><dd>{released}</dd></div>
              )}
              {runtime && (
                <div><dt>Runtime</dt><dd>{runtime}</dd></div>
              )}
            </dl>

            {movie.trailerYoutubeKey && (
              <button type="button" className="btn btn--primary" onClick={watchTrailer}>
                <PlayIcon width={18} height={18} />
                Watch trailer
              </button>
            )}
          </div>
        </div>

        <section className="detail__section" ref={trailerRef} aria-labelledby="trailer-title">
          <h2 id="trailer-title">Trailer</h2>
          <Trailer
            youtubeKey={movie.trailerYoutubeKey}
            title={movie.title}
            playing={playing}
            onPlay={() => setPlaying(true)}
          />
        </section>

        {movie.cast.length > 0 && (
          <section className="detail__section" aria-labelledby="cast-title">
            <h2 id="cast-title">Cast</h2>
            <ul className="cast" data-lenis-prevent-horizontal>
              {movie.cast.map((actor) => (
                <li className="cast__person" key={actor.id}>
                  {actor.profileUrl ? (
                    <img src={actor.profileUrl} alt="" loading="lazy" />
                  ) : (
                    <div className="cast__initials" aria-hidden="true">
                      {actor.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                    </div>
                  )}
                  <p className="cast__name">{actor.name}</p>
                  {actor.character && <p className="cast__character">{actor.character}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <Trivia movie={movie} />
      </div>
    </article>
  );
}
