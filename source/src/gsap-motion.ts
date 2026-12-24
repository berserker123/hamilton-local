import type { RefObject } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);
export { gsap, useGSAP };

/** Every GSAP animation on the site is skipped when the visitor asks for reduced motion. */
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const running = new WeakMap<HTMLDetailsElement, gsap.core.Tween>();
function settle(card: HTMLDetailsElement) {
  running.get(card)?.kill();
  running.delete(card);
  card.classList.remove('is-closing');
  card.style.height = '';
}

/** Opens or closes a <details> card in about 0.2 seconds. The card must hide its overflow. */
export function slideDetails(card: HTMLDetailsElement, open: boolean) {
  const from = card.offsetHeight;
  settle(card);
  card.open = open;
  if (reducedMotion()) return;
  // Measure the end height in its final state, then animate from the height on screen now.
  const to = card.offsetHeight;
  if (to === from) return;
  card.open = true;
  card.classList.toggle('is-closing', !open);
  running.set(card, gsap.fromTo(card, { height: from }, {
    height: to, duration: .22, ease: 'power2.out',
    onComplete: () => { card.open = open; settle(card); },
  }));
}

/** Smooth open and close for the .v25g-check-card cards inside `scope`. */
export function useSmoothDetails(scope: RefObject<HTMLElement>) {
  useGSAP(() => {
    const root = scope.current;
    if (!root) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      const summary = target.closest('summary');
      const card = summary?.parentElement as HTMLDetailsElement | null | undefined;
      // The checklist tick box sits inside the summary and keeps its own click.
      if (event.defaultPrevented || !card?.matches('details.v25g-check-card') || target.closest('input, a, button')) return;
      event.preventDefault();
      slideDetails(card, !card.open || card.classList.contains('is-closing'));
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, { scope });
}
