import { useEffect, useState } from 'react';

// The API runs on a free host that sleeps when idle, so the first request
// can take a while. After `delay` ms of loading we tell the visitor why.
export default function useSlowHint(active, delay = 5000) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) {
      setSlow(false);
      return undefined;
    }
    const t = setTimeout(() => setSlow(true), delay);
    return () => clearTimeout(t);
  }, [active, delay]);

  return slow;
}
