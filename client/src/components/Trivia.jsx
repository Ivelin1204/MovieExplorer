import { useMemo, useState } from 'react';
import { generateTrivia } from '../utils/trivia';

function verdict(score, total) {
  const ratio = score / total;
  if (ratio === 1) return 'A perfect score. You know this one inside out.';
  if (ratio >= 0.5) return 'Not bad at all. Rewatch it and go for a perfect score.';
  return 'Tough round. Read the details above and try again.';
}

export default function Trivia({ movie }) {
  const [round, setRound] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => generateTrivia(movie), [movie, round]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState([]);

  if (questions.length === 0) return null;

  const finished = current >= questions.length;
  const score = answers.filter((a, i) => a === questions[i]?.correctAnswer).length;
  const q = questions[current];
  const selected = answers[current];

  function choose(option) {
    if (selected !== undefined) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[current] = option;
      return next;
    });
  }

  function restart() {
    setRound((r) => r + 1);
    setCurrent(0);
    setAnswers([]);
  }

  return (
    <section className="trivia" aria-labelledby="trivia-title">
      <div className="trivia__head">
        <h2 id="trivia-title">Test your knowledge</h2>
        <ol className="trivia__progress" aria-label="Your answers so far">
          {questions.map((question, i) => {
            const a = answers[i];
            let state = 'pending';
            if (a !== undefined) state = a === question.correctAnswer ? 'right' : 'wrong';
            else if (i === current) state = 'current';
            return (
              <li key={i} className={`trivia__step trivia__step--${state}`}>
                <span className="visually-hidden">
                  Question {i + 1}: {state === 'right' ? 'correct' : state === 'wrong' ? 'wrong' : 'not answered'}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {finished ? (
        <div className="trivia__result" aria-live="polite">
          <p className="trivia__score">
            <strong>{score}</strong>
            <span>of {questions.length} right</span>
          </p>
          <p>{verdict(score, questions.length)}</p>
          <button type="button" className="btn btn--primary" onClick={restart}>Play again</button>
        </div>
      ) : (
        <div className="trivia__card" key={`${round}-${current}`}>
          <p className="trivia__count">Question {current + 1} of {questions.length}</p>
          <p className="trivia__question">{q.question}</p>
          <div className="trivia__options">
            {q.options.map((option) => {
              let state = '';
              if (selected !== undefined) {
                if (option === q.correctAnswer) state = ' is-correct';
                else if (option === selected) state = ' is-wrong';
                else state = ' is-muted';
              }
              return (
                <button
                  key={option}
                  type="button"
                  className={`trivia__option${state}`}
                  disabled={selected !== undefined}
                  onClick={() => choose(option)}
                >
                  {option}
                </button>
              );
            })}
          </div>
          <div className="trivia__footer" aria-live="polite">
            {selected !== undefined && (
              <>
                <p className={selected === q.correctAnswer ? 'trivia__feedback is-correct' : 'trivia__feedback is-wrong'}>
                  {selected === q.correctAnswer ? 'Correct.' : `Not quite. It’s ${q.correctAnswer}.`}
                </p>
                <button type="button" className="btn btn--primary" onClick={() => setCurrent((c) => c + 1)} autoFocus>
                  {current + 1 === questions.length ? 'See your score' : 'Next question'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
