import React from 'react';
import { ArrowRight } from 'lucide-react';

type T = (zh: string, en: string) => string;

/** Homepage link to the 今天去哪儿 ticket machine (/play/today/): first strip below the hero (Frank 2026-12-27). Card styles come from .hl-map. */
export function HomeToday({ t }: { t: T }) {
  return <div className="sb-container hl-today-row"><a className="hl-map hl-today" data-testid="home-today" href="/play/today/">
    <svg className="hl-today-shop" viewBox="0 0 82 60" aria-hidden="true">
      <path fill="#b43f2e" d="M0 0h82v60H0z" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} fill={i % 2 ? '#f5efe2' : '#1f4d3f'} d={`M${i * 13.67} 0h13.67v17a6.83 5 0 0 1-13.67 0z`} />)}
      <path fill="#14120f" d="M14 30h54v4H14z" />
      <g className="hl-today-paper"><path fill="#fcfbf7" d="M20 32h42v24l-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3z" /><path fill="none" stroke="#1d1b19" strokeWidth="2.5" d="M26 40h30M26 46h20" /></g>
    </svg>
    <strong>{t('今天去哪儿', 'Where today?')}</strong>
    <span className="hl-map-sub">{t('按一下，吐一张小票', 'Press for a ticket')}</span>
    <ArrowRight className="hl-map-arrow" aria-hidden="true" />
  </a></div>;
}
