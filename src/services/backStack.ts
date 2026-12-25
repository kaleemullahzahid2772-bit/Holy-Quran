/**
 * Makes the phone's Back button close the top window (or return to the home
 * screen) instead of leaving the app. One history entry stands in for
 * everything that is open.
 */
import { useEffect, useRef } from 'react';

const stack: { close: () => void }[] = [];
let guard = false;
let ignoreNext = false;
let timer = 0;

function sync() {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (ignoreNext) return; // our own history.back() is still on its way
    if (stack.length && !guard) {
      window.history.pushState({ quranGuard: true }, '');
      guard = true;
    } else if (!stack.length && guard) {
      guard = false;
      ignoreNext = true;
      window.history.back();
    }
  }, 60);
}

window.addEventListener('popstate', () => {
  if (ignoreNext) {
    ignoreNext = false;
  } else {
    guard = false;
    stack[stack.length - 1]?.close();
  }
  sync();
});

export function useBackToClose(open: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    const entry = { close: () => latest.current() };
    stack.push(entry);
    sync();
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      sync();
    };
  }, [open]);
}

let locks = 0;

/** For pop-up windows: Back closes it, and the page behind does not scroll. */
export function useModal(open: boolean, close: () => void) {
  useBackToClose(open, close);
  useEffect(() => {
    if (!open) return;
    if (locks++ === 0) document.body.style.overflow = 'hidden';
    return () => {
      if (--locks === 0) document.body.style.overflow = '';
    };
  }, [open]);
}
