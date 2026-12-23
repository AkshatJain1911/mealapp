import { useEffect } from 'react';

const NIGHT = '#0b0b0a';

/**
 * Makes the browser's bar and the space behind the page dark while a dark screen is shown. An effect, not
 * a CSS `body:has(.night)`: Next keeps a left page in the document, hidden, and it would still match.
 */
export function useNightPage() {
  useEffect(() => {
    const chrome = (c: string) => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c);
    chrome(NIGHT);
    document.body.style.background = NIGHT;
    return () => {
      chrome('#efede7');
      document.body.style.background = '';
    };
  }, []);
}
