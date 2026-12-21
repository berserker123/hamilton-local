import React, { useState } from 'react';
import { BilingualTitle } from './BilingualTitle';
import RENT from './data/rent-sa2.json';

type T = (zh: string, en: string) => string;
type Area = typeof RENT.areas[number];

// Median weekly rent by Stats NZ area (SA2 2019), all dwelling types, from MBIE's quarterly bond data.
// Areas with fewer than RENT.minBonds new bonds in the quarter are left out. Bedroom splits are too thin per area to show.
const LO = 250, HI = 850; // chart scale ($/week); every area's middle half falls inside it
const pct = (v: number) => Math.max(0, Math.min(100, (v - LO) / (HI - LO) * 100));
const TICKS = [300, 450, 600, 750];

function Row({ a, t }: { a: Area; t: T }) {
  return <li className="hl-rent-row">
    <div className="hl-rent-name"><strong>{a.name}</strong><small>{t(`${a.bonds} 份新租约`, `${a.bonds} new bonds`)}</small></div>
    <div className="hl-rent-track" role="img" aria-label={t(`中位数 ${a.median} 纽币，中间一半 ${a.lq} 至 ${a.uq} 纽币`, `Median $${a.median}, middle half $${a.lq} to $${a.uq}`)}>
      <span className="hl-rent-range" style={{ left: pct(a.lq) + '%', width: (pct(a.uq) - pct(a.lq)) + '%' }} />
      <span className="hl-rent-dot" style={{ left: pct(a.median) + '%' }} />
    </div>
    <div className="hl-rent-num"><b>${a.median}</b><small>${a.lq}–{a.uq}</small></div>
  </li>;
}

export function RentGuide({ t }: { t: T }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'high' | 'low' | 'name'>('high');
  const all = RENT.areas;
  const top = all.reduce((a, b) => b.median > a.median ? b : a);
  const low = all.reduce((a, b) => b.median < a.median ? b : a);
  const sorted = [...all].map(a => a.median).sort((a, b) => a - b);
  const mid = sorted[Math.floor(sorted.length / 2)];
  const shown = all.filter(a => !q || a.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'high' ? b.median - a.median : a.median - b.median);
  const SORTS: [typeof sort, string, string][] = [['high', '从高到低', 'Highest'], ['low', '从低到高', 'Lowest'], ['name', '按名称', 'A–Z']];

  return <section id="rent" className="hl-rent">
    <header className="hl-rent-head">
      <BilingualTitle as="h2" zh="各区租金参考" en="Rents by area" t={t} />
      <p>{t('汉密尔顿各区每周一般租多少。数字来自政府押金登记，是实际签约的租金，不是挂牌价。', 'What a week’s rent usually costs across Hamilton, from government bond records: agreed rents, not asking prices.')}</p>
      <span className="hl-rent-period">{t('2026 年 7–9 月 · 全部房型', 'Jul–Sep 2026 · all dwelling types')}</span>
    </header>

    <div className="hl-rent-stats">
      <div><small>{t('最高', 'Highest')}</small><b>${top.median}</b><span>{top.name}</span></div>
      <div><small>{t('居中', 'Middle')}</small><b>${mid}</b><span>{t(`${all.length} 个分区的中间值`, `middle of ${all.length} areas`)}</span></div>
      <div><small>{t('最低', 'Lowest')}</small><b>${low.median}</b><span>{low.name}</span></div>
    </div>

    <div className="hl-rent-tools">
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('搜索分区，如 Flagstaff', 'Search an area, e.g. Flagstaff')} aria-label={t('搜索分区', 'Search areas')} />
      <div className="hl-rent-sort" role="group" aria-label={t('排序', 'Sort')}>
        {SORTS.map(([id, zh, en]) => <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)}>{t(zh, en)}</button>)}
      </div>
    </div>

    <div className="hl-rent-chart">
      <div className="hl-rent-legend" aria-hidden="true">
        <span><i className="hl-rent-dot-key" />{t('中位数', 'Median')}</span>
        <span><i className="hl-rent-range-key" />{t('中间一半租金', 'Middle half')}</span>
        <span className="hl-rent-count">{t(`${shown.length} / ${all.length} 个分区`, `${shown.length} of ${all.length} areas`)}</span>
      </div>
      <div className="hl-rent-axis" aria-hidden="true">{TICKS.map(v => <span key={v} style={{ left: pct(v) + '%' }}>${v}</span>)}</div>
      {shown.length ? <ol className="hl-rent-list">{shown.map(a => <Row key={a.code} a={a} t={t} />)}</ol>
        : <p className="hl-rent-empty">{t('没有找到这个分区。分区用的是统计局的名字，可以只输入前几个字母。', 'No matching area. Areas use Stats NZ names; try the first few letters.')}</p>}
    </div>

    <details className="hl-rent-notes">
      <summary>{t('怎么看这些数字', 'How to read these figures')}</summary>
      <ul>
        <li>{t('包含独立屋、公寓、单间等全部房型。小户型多的区（例如大学旁的 Greensboro）中位数会偏低，不代表整套房便宜。', 'All dwelling types are included, so areas with many rooms and small units (such as Greensboro by the university) show lower medians.')}</li>
        <li>{t(`一个季度新登记少于 ${RENT.minBonds} 份租约的分区没有列出，数字太少不可靠。`, `Areas with fewer than ${RENT.minBonds} new bonds in the quarter are left out as too few to rely on.`)}</li>
        <li>{t('分区是统计局的划分，和平时说的区名不完全一样，例如 Flagstaff、Rototuna 都拆成了几块。', 'Areas are Stats NZ divisions and do not always match everyday suburb names; Flagstaff and Rototuna are split into several parts.')}</li>
      </ul>
    </details>

    <div className="hl-rent-foot">
      <a className="sb-action" href="https://www.tenancy.govt.nz/rent-bond-and-bills/market-rent/" target="_blank" rel="noopener noreferrer">{t('按几房查租金', 'Rents by bedrooms')}</a>
      <p>{t('数据来源：新西兰商业、创新与就业部（MBIE）Tenancy Services 押金数据，按 CC BY 3.0 NZ 许可使用；本站按分区整理，未改动数值。', 'Source: Ministry of Business, Innovation and Employment (MBIE), Tenancy Services rental bond data, used under CC BY 3.0 NZ. Arranged by area by Hamilton Local; figures unchanged.')} <a href={RENT.sourceUrl} target="_blank" rel="noopener noreferrer">{t('原始数据', 'Original data')}</a></p>
    </div>
  </section>;
}
