import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, Bus, BriefcaseBusiness, CalendarDays, FileCheck, Footprints, HeartPulse, House, IdCard, Plane, PlaneLanding, ShoppingBasket, Sofa, Ticket, Trees, Utensils } from 'lucide-react';
import { gsap, reducedMotion } from './gsap-motion';

/**
 * Opening scene of the new student guide (Frank 2026-12-25): a road with five stops that is travelled by scrolling.
 * The markup below is the finished picture. journey.js (src/student-journey.ts), loaded on this page only, plays it.
 * If that file is late, blocked, or motion is turned off, the finished picture simply stays.
 */
type T = (zh: string, en: string) => string;

// Icons show what each stop covers; the notes are only read out by screen readers.
// One stop for each numbered section of the article, in the same order (checked in tests/student-journey.test.cjs).
export const STOPS = [
  { zh: '先记日期', en: 'Dates first', noteZh: '怀大 3 月 1 日开课', noteEn: 'Waikato starts 1 March', icons: [CalendarDays] },
  { zh: '出发前', en: 'Before you fly', noteZh: '签证、接机、租房', noteEn: 'Visa, pickup, rent', icons: [FileCheck, PlaneLanding, House] },
  { zh: '到了的第一周', en: 'First week', noteZh: '公交、买菜、家具', noteEn: 'Buses, food, furniture', icons: [Bus, ShoppingBasket, Sofa] },
  { zh: '第一个月', en: 'First month', noteZh: '打工、驾照、看病', noteEn: 'Work, licence, health', icons: [BriefcaseBusiness, IdCard, HeartPulse] },
  { zh: '出去走走', en: 'Out and about', noteZh: '吃饭、活动、好去处', noteEn: 'Food, events, places', icons: [Utensils, Ticket, Trees] },
];

type Layout = { w: number; h: number; start: number[]; stops: number[][]; upright: boolean; from: number; card: [number, number]; cards: number[][]; trees: number[][] };
const WIDE: Layout = {
  w: 1100, h: 440, upright: false, from: .19, start: [-240, 250], card: [196, 74],
  stops: [[110, 160], [330, 290], [550, 160], [770, 290], [990, 160]],
  cards: [[12, 58], [232, 318], [452, 58], [672, 318], [892, 58]],
  trees: [[205, 150, 1], [30, 330, 1.3], [440, 170, .9], [560, 300, 1.4], [660, 140, 1], [880, 170, 1.1], [905, 350, 1.4], [1060, 270, 1]],
};
const TALL: Layout = {
  w: 350, h: 478, upright: true, from: .015, start: [200, -6], card: [196, 60],
  stops: [[36, 44], [314, 136], [36, 228], [314, 320], [36, 412]],
  cards: [[62, 14], [92, 106], [62, 198], [92, 290], [62, 382]],
  trees: [[300, 62, .9], [40, 140, .8], [306, 236, .9], [44, 326, .8], [312, 420, 1]],
};

/** The road as one curve per leg, so journey.js can measure where each stop sits. */
export function legs({ start, stops, upright }: Layout) {
  return stops.map(([x, y], i) => {
    const [px, py] = i ? stops[i - 1] : start;
    const mx = (px + x) / 2, my = (py + y) / 2;
    return `M${px} ${py} C${upright ? `${px} ${my} ${x} ${my}` : `${mx} ${py} ${mx} ${y}`} ${x} ${y}`;
  });
}

type Play = (options: { gsap: typeof import('gsap').default; scene: HTMLElement; body: HTMLElement | null }) => () => void;
declare global { interface Window { hlJourney?: Play } }
let loading: Promise<Play> | undefined;
const loadPlayer = () => loading ??= new Promise<Play>((resolve, reject) => {
  if (window.hlJourney) return resolve(window.hlJourney);
  const script = document.createElement('script');
  script.src = './journey.js';
  script.onload = () => window.hlJourney ? resolve(window.hlJourney) : reject(new Error('journey.js'));
  script.onerror = () => { loading = undefined; script.remove(); reject(new Error('journey.js')); };
  document.head.append(script);
});

const NARROW = '(max-width: 900px)';
// Too short a screen (a phone on its side) or a page opened part-way down gets the finished picture.
const canPlay = () => !reducedMotion() && window.innerHeight >= 520 && window.scrollY < 60;

export function StudentJourney({ t }: { t: T }) {
  const scene = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  const [waiting, setWaiting] = useState(canPlay);
  const layout = narrow ? TALL : WIDE;
  const lang = t('zh', 'en');

  useEffect(() => {
    const media = window.matchMedia(NARROW);
    const change = () => setNarrow(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    const el = scene.current;
    if (!el || reducedMotion() || window.innerHeight < 520) { setWaiting(false); return; }
    let stop: (() => void) | undefined, over = false;
    const giveUp = () => { over = true; setWaiting(false); };
    const timer = window.setTimeout(giveUp, 3000);
    loadPlayer().then(play => {
      if (over) return;
      clearTimeout(timer);
      if (!canPlay()) return giveUp();
      stop = play({ gsap, scene: el, body: document.querySelector<HTMLElement>('.jr-body') });
      setWaiting(false);
    }, () => { if (!over) giveUp(); });
    return () => { over = true; clearTimeout(timer); stop?.(); };
  }, [narrow, lang]);

  function goTo(index: number) {
    const heading = document.querySelectorAll('.jr-body h2')[index];
    heading?.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  const road = legs(layout);
  const [cw, ch] = layout.card;
  return <div ref={scene} className={'jr' + (waiting ? ' jr-wait' : '')} data-from={layout.from} data-testid="student-journey"><div className="jr-stage">
    <div className="jr-sun" aria-hidden="true" />
    <svg className="jr-hills" viewBox="0 0 1400 300" preserveAspectRatio="none" aria-hidden="true">
      <path className="jr-hill jr-hill-far" d="M-200 300V150C-60 60 80 70 220 140S480 210 640 120 940 40 1100 130 1420 190 1600 90V300Z" />
      <path className="jr-hill jr-hill-near" d="M-200 300V220C0 130 180 170 340 220S700 280 880 210 1240 140 1600 230V300Z" />
    </svg>
    <p className="jr-title" key={lang} aria-hidden="true">
      <span className="jr-line"><span>{t('2 月来', 'Starting study')}</span></span>
      <span className="jr-line"><span>{lang === 'zh' ? '汉密尔顿' : 'in '}<mark>{t('读书', 'Hamilton')}</mark></span></span>
    </p>
    <svg className="jr-map" viewBox={`0 0 ${layout.w} ${layout.h}`} role="group" aria-label={t('这一页的五站', 'The five stops on this page')}>
      <path className="jr-track" d={road.join(' ')} aria-hidden="true" />
      {layout.trees.map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true"><g className="jr-tree"><path d="M-2 0h4v-12h-4Z" className="jr-trunk" /><path d="M0-46 13-10H-13Z" /></g></g>)}
      <g aria-hidden="true">{road.map(d => <path key={d} className="jr-road" d={d} />)}</g>
      {STOPS.map((stop, i) => {
        const [x, y] = layout.stops[i], [cx, cy] = layout.cards[i], title = t(stop.zh, stop.en), note = t(stop.noteZh, stop.noteEn);
        const words = <><text x={cx + 14} y={cy + ch / 2 - 5} className="jr-name"><tspan className="jr-no">{i + 1}</tspan><tspan dx="8">{title}</tspan></text>{stop.icons.map((Icon, k) => <Icon key={k} x={cx + 14 + k * 30} y={cy + ch / 2 + 2} width={20} height={20} />)}</>;
        return <g key={i} className="jr-stop" role="button" tabIndex={0} aria-label={`${i + 1} ${title}：${note}`} onClick={() => goTo(i)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); goTo(i); } }}>
          <circle className="jr-dot" cx={x} cy={y} r="9" />
          <g className="jr-off" aria-hidden="true"><rect x={cx} y={cy} width={cw} height={ch} rx="10" />{words}</g>
          <g className="jr-on" aria-hidden="true"><rect x={cx} y={cy} width={cw} height={ch} rx="10" />{words}</g>
        </g>;
      })}
      <g className="jr-rider" transform={`translate(${layout.stops[4].join(' ')})`} aria-hidden="true">
        <circle r="21" />
        <Plane className="jr-ride" data-ride="0" x={-12} y={-12} width={24} height={24} />
        <Bus className="jr-ride" data-ride="1" x={-12} y={-12} width={24} height={24} />
        <Footprints className="jr-ride" data-ride="2" x={-12} y={-12} width={24} height={24} />
      </g>
    </svg>
    <p className="jr-hint" aria-hidden="true"><ArrowDown /></p>
  </div></div>;
}
