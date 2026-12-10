import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// One Lenis instance for the whole page. It smooths mouse-wheel scrolling by
// easing the page to its new position instead of jumping in steps. It still
// moves the real window scroll, so scroll events, position: fixed and native
// horizontal scrollers keep working.
let lenis = null;

const REDUCED = '(prefers-reduced-motion: reduce)';

function reducedMotion() {
  return window.matchMedia(REDUCED).matches;
}

export function startSmoothScroll() {
  const mq = window.matchMedia(REDUCED);

  function apply() {
    if (mq.matches) {
      lenis?.destroy();
      lenis = null;
    } else if (!lenis) {
      lenis = new Lenis({ autoRaf: true, lerp: 0.1 });
    }
  }

  apply();
  mq.addEventListener('change', apply);
  return () => {
    mq.removeEventListener('change', apply);
    lenis?.destroy();
    lenis = null;
  };
}

// Scroll to a number (px from the top) or an element. `offset` is added to the
// element's position, e.g. a negative value to clear the fixed header.
export function scrollToTarget(target, { offset = 0, immediate = false } = {}) {
  if (lenis) {
    lenis.scrollTo(target, { offset, immediate, force: true });
    return;
  }
  const top = typeof target === 'number'
    ? target
    : target.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: immediate || reducedMotion() ? 'auto' : 'smooth' });
}
