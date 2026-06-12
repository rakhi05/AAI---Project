import { useEffect, useRef } from 'react';

interface ScrollRevealOptions {
  /** Fraction of element visible before triggering. Default: 0.12 */
  threshold?: number;
  /** Margin from root viewport edge. Negative bottom pushes trigger earlier. */
  rootMargin?: string;
  /** Disconnect observer after first reveal (performance). Default: true */
  once?: boolean;
}

/**
 * Apple-style scroll reveal — IntersectionObserver adds "is-revealed" to classList.
 * CSS in index.css drives the animation (opacity + transform) on GPU compositor.
 * Zero JS animation frames = 60fps+.
 *
 * Usage:
 *   const ref = useScrollReveal<HTMLDivElement>();
 *   <div ref={ref} className="reveal reveal-scale">...</div>
 */
export function useScrollReveal<T extends HTMLElement = HTMLElement>(
  options: ScrollRevealOptions = {}
) {
  const {
    threshold  = 0.12,
    rootMargin = '0px 0px -40px 0px',
    once       = true,
  } = options;

  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            entry.target.classList.remove('is-revealed');
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return ref;
}

/**
 * Stagger-reveal a container's children.
 * Observes the container element; when it enters view, adds "is-revealed"
 * to each child sequentially using CSS --reveal-delay custom properties.
 *
 * Usage:
 *   const containerRef = useStaggerReveal({ stagger: 100 });
 *   <div ref={containerRef}>
 *     {items.map(item => <div className="reveal">{item}</div>)}
 *   </div>
 */
export function useStaggerReveal(
  options: ScrollRevealOptions & { stagger?: number } = {}
) {
  const { stagger = 80, threshold = 0.08, rootMargin = '0px 0px -40px 0px', once = true } = options;
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Stamp CSS delay on each child so they animate in sequence
    Array.from(container.children).forEach((child, i) => {
      (child as HTMLElement).style.setProperty('--reveal-delay', `${i * stagger}ms`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            Array.from((entry.target as HTMLElement).children).forEach((child) => {
              child.classList.add('is-revealed');
            });
            if (once) observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [stagger, threshold, rootMargin, once]);

  return containerRef;
}

export default useScrollReveal;
