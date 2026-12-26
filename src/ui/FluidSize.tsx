import React, { useLayoutEffect, useRef, useState } from 'react';

/** A box as wide as what is in it, easing to the new width on the system's spring when that changes. */
export const FluidWidth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const inner = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => setSize(el.offsetWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <span className="inline-flex justify-center" style={{ width: size, transition: 'width var(--spring-duration) var(--spring)' }}>
      <span ref={inner} className="shrink-0 whitespace-nowrap">{children}</span>
    </span>
  );
};
