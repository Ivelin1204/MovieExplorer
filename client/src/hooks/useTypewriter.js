import { useEffect, useState } from 'react';

// Types each word out, pauses, deletes it, then moves to the next one.
export default function useTypewriter(words, running) {
  const [text, setText] = useState('');

  useEffect(() => {
    if (!running || words.length === 0) return undefined;
    let word = 0;
    let chars = 0;
    let deleting = false;
    let timer;

    function tick() {
      const current = words[word];
      if (!deleting) {
        chars += 1;
        setText(current.slice(0, chars));
        if (chars === current.length) {
          deleting = true;
          timer = setTimeout(tick, 1600);
          return;
        }
        timer = setTimeout(tick, 85);
      } else {
        chars -= 1;
        setText(current.slice(0, chars));
        if (chars === 0) {
          deleting = false;
          word = (word + 1) % words.length;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 40);
      }
    }

    timer = setTimeout(tick, 500);
    return () => clearTimeout(timer);
  }, [words, running]);

  return text;
}
