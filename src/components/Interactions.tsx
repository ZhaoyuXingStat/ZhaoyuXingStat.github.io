import { useEffect, useRef, type ReactNode } from 'react';

export function PointerGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    const glow = glowRef.current;
    if (!glow) return;
    let frame = 0;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    const tick = () => {
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;
      glow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      frame = window.requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      glow.dataset.active = 'true';
      document.documentElement.style.setProperty('--page-pointer-x', `${event.clientX}px`);
      document.documentElement.style.setProperty('--page-pointer-y', `${event.clientY}px`);
    };
    const onLeave = () => { glow.dataset.active = 'false'; };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return <div ref={glowRef} className="pointer-aura" aria-hidden="true" />;
}

export function TiltCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    let frame = 0;
    const update = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        element.style.setProperty('--card-x', `${x * 100}%`);
        element.style.setProperty('--card-y', `${y * 100}%`);
        element.style.setProperty('--card-rx', `${(0.5 - y) * 7}deg`);
        element.style.setProperty('--card-ry', `${(x - 0.5) * 9}deg`);
        element.style.setProperty('--card-sx', `${(x - 0.5) * -18}px`);
        element.style.setProperty('--card-sy', `${(y - 0.5) * -18}px`);
      });
    };
    const reset = () => {
      window.cancelAnimationFrame(frame);
      element.style.setProperty('--card-rx', '0deg');
      element.style.setProperty('--card-ry', '0deg');
      element.style.setProperty('--card-sx', '0px');
      element.style.setProperty('--card-sy', '8px');
    };
    element.addEventListener('pointermove', update, { passive: true });
    element.addEventListener('pointerleave', reset);
    return () => {
      window.cancelAnimationFrame(frame);
      element.removeEventListener('pointermove', update);
      element.removeEventListener('pointerleave', reset);
    };
  }, []);

  return <div ref={ref} className={`tilt-card ${className}`}>{children}</div>;
}

export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      element.dataset.visible = 'true';
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.dataset.visible = 'true';
        observer.disconnect();
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={`reveal ${className}`} style={{ '--reveal-delay': `${delay}ms` } as React.CSSProperties}>{children}</div>;
}
