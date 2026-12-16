import { useLayoutEffect } from 'react';

/**
 * While a screen that uses it is open, the page's paper is plain: no grain and no cloud (`html.plain-paper`, global.css). A page
 * you write on reads best on a flat ground, as Notion's; every other screen keeps the paper's texture.
 */
export function usePlainPaper(): void {
  // Before paint: moving from one page straight to another takes the class off and on again in the same frame, unseen.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add('plain-paper');
    return () => root.classList.remove('plain-paper');
  }, []);
}
