import React from 'react';
import { ArrowRight } from 'lucide-react';

type T = (zh: string, en: string) => string;

/** Homepage strip for the Waikato Hex Map (/play/waikato/): twice the height of the sheep strip, words on a solid colour, the map on the right. */
export function HomeMap({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  return <div className="sb-container"><a className="hl-map" data-testid="home-map" href="/play/waikato/">
    <span className="hl-map-text">
      <strong>{/* The map's name: not through t(), which would add the English place name to it. */ lang === 'zh' ? '怀卡托大地图' : 'Waikato Hex Map'}<ArrowRight className="hl-map-arrow" aria-hidden="true" /></strong>
      <span className="hl-map-sub">{t('30 个城镇，人口、收入、产业一眼看懂', '30 towns: people, incomes and jobs at a glance')}</span>
    </span>
    <span className="hl-map-go">{t('打开地图', 'Open the map')}<ArrowRight aria-hidden="true" /></span>
    <img src="/play/waikato/home.webp" width="1400" height="500" alt={t('六边形地图上的 Hamilton、Cambridge 和周边城镇', 'Hamilton, Cambridge and nearby towns on a hex map')} />
  </a></div>;
}
