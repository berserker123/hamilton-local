import { useEffect, useLayoutEffect, useRef } from 'react';

/** Where the pill last sat, so it still glides if a page change remounts the row. */
let last: { x: number; w: number; scroll: number } | null = null;

/**
 * 本地生活 tab row (Frank 2026-12-19): the filled pill glides to the chosen tab, the row scrolls that tab to the
 * middle, and the side with more tabs fades out. Without JS or motion the tab simply shows as filled.
 */
export function useSlidingTabs(enabled: boolean, selected: string, labels: string) {
  const row = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = row.current, p = pill.current;
    const tab = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!enabled || !el || !p || !tab) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const put = (x: number, w: number) => { p.style.transform = `translateX(${x}px)`; p.style.width = w + 'px'; };
    const centre = () => Math.max(0, tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2);
    const jump = () => { p.style.transition = 'none'; put(tab.offsetLeft, tab.offsetWidth); void p.offsetWidth; p.style.transition = ''; };
    if (last && !still) {
      p.style.transition = 'none'; put(last.x, last.w); void p.offsetWidth; p.style.transition = '';
      if (!el.scrollLeft) el.scrollLeft = last.scroll;
      put(tab.offsetLeft, tab.offsetWidth);
      el.scrollTo({ left: centre(), behavior: 'smooth' });
    } else {
      jump(); el.scrollLeft = centre();
    }
    el.classList.add('hl-tabs-slide');
    last = { x: tab.offsetLeft, w: tab.offsetWidth, scroll: el.scrollLeft };
    // Fonts loading or rotating the phone move the tabs: follow without animating.
    const ro = new ResizeObserver(() => {
      if (last && last.x === tab.offsetLeft && last.w === tab.offsetWidth) return;
      jump(); last = { x: tab.offsetLeft, w: tab.offsetWidth, scroll: el.scrollLeft };
    });
    ro.observe(el); el.querySelectorAll('[role="tab"]').forEach(item => ro.observe(item));
    return () => ro.disconnect();
  }, [enabled, selected, labels]);
  useEffect(() => {
    const el = row.current;
    if (!enabled || !el) return;
    const edges = () => {
      el.toggleAttribute('data-more-left', el.scrollLeft > 4);
      el.toggleAttribute('data-more-right', el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
      if (last) last.scroll = el.scrollLeft;
    };
    edges();
    el.addEventListener('scroll', edges, { passive: true });
    const ro = new ResizeObserver(edges); ro.observe(el);
    return () => { el.removeEventListener('scroll', edges); ro.disconnect(); };
  }, [enabled, labels]);
  return { row, pill };
}
