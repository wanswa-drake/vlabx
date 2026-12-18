import { useEffect, useState } from 'react';

export const EXAM_MS = 2 * 60 * 60 * 1000; // the practical paper lasts 2 hours

const pad = (n: number) => String(n).padStart(2, '0');

export function Countdown({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, EXAM_MS - (now - startedAt));
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return (
    <span className={'timer' + (left < 600000 ? ' low' : '')}>
      {left === 0 ? 'Time is up' : `Time left ${h}:${pad(m)}:${pad(s)}`}
    </span>
  );
}