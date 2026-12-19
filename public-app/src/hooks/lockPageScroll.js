// Lock the viewport, not body: overflow on body creates a new scroll
// container and makes sticky navigation disappear when the page is scrolled.
let locks = 0;
let restore = null;

export function lockPageScroll() {
  if (locks++ === 0) {
    const root = document.documentElement;
    const previousOverflow = root.style.overflowY;
    const previousGutter = root.style.scrollbarGutter;
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable';
    root.style.overflowY = 'hidden';
    restore = () => {
      root.style.overflowY = previousOverflow;
      root.style.scrollbarGutter = previousGutter;
    };
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0) {
      restore?.();
      restore = null;
    }
  };
}
