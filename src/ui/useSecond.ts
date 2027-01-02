import { useEffect, useState } from 'react';

/** The time, new every second: for a clock someone is watching. `useNow` is for screens that only need the minute. */
export function useSecond(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
