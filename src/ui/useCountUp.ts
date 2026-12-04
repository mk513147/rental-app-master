/* A number that glides to its new value (ease-out, ~0.7 s) instead of jumping. Instant
 * with reduced motion. Used for the big totals. */
import { useEffect, useRef, useState } from "react";

const DURATION_MS = 700;

export function useCountUp(target: number): number {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  const shownRef = useRef(target);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || shownRef.current === target) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    from.current = shownRef.current;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = Math.round(from.current + (target - from.current) * eased);
      shownRef.current = value;
      setShown(value);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return shown;
}
