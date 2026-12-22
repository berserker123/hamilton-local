import React from 'react';
import { ArrowRight } from 'lucide-react';

type T = (zh: string, en: string) => string;

/** Homepage link to the Waikato Hex Map (/play/waikato/): one slim line led by hexagons cut from the map itself. */
export function HomeMap({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  return <div className="sb-container"><a className="hl-map" data-testid="home-map" href="/play/waikato/">
    <span className="hl-map-hexes" aria-hidden="true"><i /><i /><i /></span>
    <strong>{/* The map's name: not through t(), which would add the English place name to it. */ lang === 'zh' ? '怀卡托大地图' : 'Waikato Hex Map'}</strong>
    <span className="hl-map-sub">{t('30 个城镇的人口、收入和产业', '30 towns: people, incomes and jobs')}</span>
    <ArrowRight className="hl-map-arrow" aria-hidden="true" />
  </a></div>;
}
