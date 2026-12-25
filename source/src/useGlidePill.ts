import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from './gsap-motion';

type Box = { l: number; r: number; y: number; h: number };
const boxOf = (el: HTMLElement): Box => ({ l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth, y: el.offsetTop, h: el.offsetHeight });
const same = (a: Box, b: Box) => a.l === b.l && a.r === b.r && a.y === b.y && a.h === b.h;

/**
 * One filled pill per row of buttons that slides to the pressed one. The edge facing the move goes first and the
 * other catches up, so the pill stretches on the way (idea: DesignBookmark "Tab pill", MIT; rewritten for this site).
 * Without JS the pressed button keeps its own fill. The row may unmount and come back; the pill then just appears.
 */
export function useGlidePill() {
  const row = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const now = useRef<Box>({ l: 0, r: 0, y: 0, h: 0 });
  const goal = useRef<{ row: HTMLElement; button: HTMLElement; box: Box } | null>(null);

  const place = useRef((slide: boolean) => {
    const el = row.current, p = pill.current;
    const button = el?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!el || !p) { gsap.killTweensOf(now.current); goal.current = null; return; }
    // No pressed button: hand the look back to the plain styles.
    el.classList.toggle('hl-glide', !!button);
    if (!button) { gsap.killTweensOf(now.current); goal.current = null; return; }
    const box = boxOf(button), before = goal.current, state = now.current;
    if (before?.row === el && before.button === button && same(before.box, box)) return;
    goal.current = { row: el, button, box };
    const paint = () => { p.style.transform = `translate(${state.l}px, ${state.y}px)`; p.style.width = Math.max(0, state.r - state.l) + 'px'; p.style.height = state.h + 'px'; };
    gsap.killTweensOf(state);
    if (!slide || reducedMotion() || before?.row !== el || before.button === button) { Object.assign(state, box); paint(); return; }
    const right = box.l > state.l;
    const lead = { duration: .24, ease: 'power3.out', onUpdate: paint }, trail = { duration: .44, ease: 'power3.out', onUpdate: paint };
    gsap.to(state, { l: box.l, ...(right ? trail : lead) });
    gsap.to(state, { r: box.r, y: box.y, h: box.h, ...(right ? lead : trail) });
    // Phones: bring a half-hidden button to the middle of its row.
    if (el.scrollWidth > el.clientWidth) el.scrollTo({ left: box.l - (el.clientWidth - button.offsetWidth) / 2, behavior: 'smooth' });
  });

  // Every render: the pressed button, the labels or the row itself may have changed.
  useLayoutEffect(() => place.current(true));
  // Fonts loading or a rotated phone move the buttons: follow without sliding.
  useEffect(() => {
    const follow = () => place.current(false);
    window.addEventListener('resize', follow);
    let live = true;
    document.fonts?.ready.then(() => { if (live) follow(); });
    const state = now.current;
    return () => { live = false; window.removeEventListener('resize', follow); gsap.killTweensOf(state); goal.current = null; };
  }, []);
  return { row, pill };
}
