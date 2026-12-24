import { useEffect, useState } from 'react';

/** Whether a CSS media query currently matches, kept live as it changes. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

/** The single-column phone layout — the same breakpoint the CSS uses. */
export const PHONE_QUERY = '(max-width: 767.98px)';
