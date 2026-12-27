import React, { useState } from 'react';
import { BilingualTitle } from './BilingualTitle';
import { href } from './site-routes.mjs';
import { talkHref } from './river-talk.mjs';
import RENT from './data/rent-suburbs.json';

type T = (zh: string, en: string) => string;
type Kind = 'house2' | 'house3' | 'house4' | 'flat2' | 'room';
type Area = { name: string; rent: Partial<Record<Kind, number>> };

const AREAS = RENT.areas as Area[];
const KINDS: [Kind, string, string][] = [
  ['house3', '三房独立屋', '3-bed house'], ['house4', '四房独立屋', '4-bed house'], ['house2', '两房独立屋', '2-bed house'],
  ['flat2', '两房 Flat', '2-bed flat'], ['room', '合租单间', 'Room'],
];

/** Compare a weekly rent with a suburb median. Null when either number is missing or the rent is not a plausible weekly amount. */
export function compareRent(rent: string, median: number | undefined) {
  const value = /^\d{2,4}(\.\d{1,2})?$/.test(rent.trim()) ? Number(rent) : NaN;
  if (!median || !(value >= 50)) return null;
  return { value, diff: Math.round(value - median), pct: Math.round(Math.abs(value - median) / median * 100) };
}

// Facts only: how far from the median. Never say a rent is fair or what a home should cost;
// Tenancy Services says this data must not be used on its own to set the rent of a property.
export function RentCheck({ t, initial = {} }: { t: T; initial?: { area?: string; kind?: Kind; rent?: string } }) {
  const [area, setArea] = useState(initial.area || '');
  const [kind, setKind] = useState<Kind>(initial.kind || 'house3');
  const [rent, setRent] = useState(initial.rent || '');
  const [, kindZh, kindEn] = KINDS.find(k => k[0] === kind)!;
  const median = AREAS.find(a => a.name === area)?.rent[kind];
  const result = compareRent(rent, median);
  const listed = AREAS.filter(a => a.rent[kind]).sort((a, b) => b.rent[kind]! - a.rent[kind]!);
  const typed = compareRent(rent, 1)?.value;
  const max = Math.max(listed[0].rent[kind]!, 1) * 1.15;

  return <section id="tool-rent" className="v25g-tools hl-rent">
    <div className="v25-directory-heading v25g-heading">
      <BilingualTitle as="h2" zh="租金查一查" en="Rent check" t={t} />
      <p className="v25g-intro">{t('选区和房型，填上每周租金，看看比本区中位数高还是低。', 'Pick a suburb and home type, enter the weekly rent, and see how it compares with the median.')}</p>
    </div>

    <div className="hl-rent-card">
      <div className="hl-rent-form">
        <div className="hl-rent-field">
          <label htmlFor="rent-area">{t('哪个区', 'Suburb')}</label>
          <select id="rent-area" value={area} onChange={e => setArea(e.target.value)}>
            <option value="">{t('请选择', 'Choose a suburb')}</option>
            {AREAS.map(a => <option key={a.name} value={a.name}>{a.name}</option>)}
          </select>
        </div>
        <fieldset className="hl-rent-field">
          <legend>{t('什么房型', 'Home type')}</legend>
          <div className="hl-rent-types">{KINDS.map(([id, zh, en]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>{t(zh, en)}</button>)}</div>
        </fieldset>
        <div className="hl-rent-field">
          <label htmlFor="rent-week">{t('每周租金', 'Weekly rent')}</label>
          <div className="hl-rent-money"><span aria-hidden="true">$</span><input id="rent-week" type="text" inputMode="decimal" autoComplete="off" maxLength={7} placeholder={t('例如 600', 'e.g. 600')} value={rent} onChange={e => setRent(e.target.value.replace(/[^\d.]/g, ''))} /><span>{t('纽币 / 周', 'a week')}</span></div>
        </div>
      </div>

      <div className="hl-rent-result" role="status">
        {!area ? <p>{t('先选一个区，这里会显示它的中位周租。', 'Choose a suburb to see its median weekly rent.')}</p>
          : !median ? <p>{t(`${area} 的${kindZh}登记太少，没有可靠的中位数。换个房型，或看看下面其他区。`, `Too few ${kindEn} bonds in ${area} for a reliable median. Try another type, or compare the suburbs below.`)}</p>
          : result ? <>
            <p>{t(`比 ${area} ${kindZh}的中位数`, `Against the ${area} median for a ${kindEn.toLowerCase()}`)}</p>
            <div className="hl-rent-big">{result.diff === 0 ? t('正好一样', 'The same') : <>{t(result.diff > 0 ? '高 ' : '低 ', '')}${Math.abs(result.diff)}{t('', result.diff > 0 ? ' higher' : ' lower')} <small>{t('/ 周', 'a week')}</small></>}</div>
            <p>{t(`中位数是 $${median}`, `The median is $${median}`)}{result.diff !== 0 && t(`，相差 ${result.pct}%`, `, a ${result.pct}% difference`)}</p>
          </> : <>
            <p>{t(`${area} ${kindZh}的中位周租`, `${area} median, ${kindEn.toLowerCase()}`)}</p>
            <div className="hl-rent-big">${median} <small>{t('/ 周', 'a week')}</small></div>
            <p>{t('填上你的周租，就能看到差多少。', 'Enter your rent to see the difference.')}</p>
          </>}
      </div>
    </div>

    <div className="hl-rent-chart">
      <h3>{t(`${kindZh}：各区中位周租`, `${kindEn}: median weekly rent by suburb`)}</h3>
      <p>{typed ? t(`竖线是你填的 $${typed}。点一个区可以换过去比。`, `The line marks your $${typed}. Tap a suburb to compare with it.`) : t('点一个区可以换过去比。', 'Tap a suburb to compare with it.')}</p>
      <ol className="hl-rent-list">{listed.map(a => <li key={a.name}><button type="button" aria-pressed={a.name === area} onClick={() => setArea(a.name)}>
        <span>{a.name}</span>
        <span className="hl-rent-track" aria-hidden="true"><i style={{ width: a.rent[kind]! / max * 100 + '%' }} />{typed && typed <= max ? <em style={{ left: typed / max * 100 + '%' }} /> : null}</span>
        <b>${a.rent[kind]}</b>
      </button></li>)}</ol>
    </div>

    <ul className="hl-rent-notes">
      <li>{t('中位数的意思是一半租约比它贵，一半比它便宜。房子新旧、大小、带不带家具都会影响租金，这里只供参考，不能单独用来定某套房的租金。', 'Half of tenancies cost more than the median and half cost less. Age, size and furnishings all matter, so use this as a guide only, not to set the rent of a home.')}</li>
      <li>{t('数据是 2026 年 5 月至 10 月的在册租房押金，含以前签的租约，和现在的标价会有差别，来自 ', 'Active rental bonds, May to October 2026, including existing tenancies, so asking rents may differ. From ')}<a href={RENT.sourceUrl} target="_blank" rel="noopener noreferrer">Tenancy Services</a>{t('（MBIE）。租约太少的区和房型没有列出，一房数据官方提示可能不准，也没有收录。', ' (MBIE). Suburbs and types with too few bonds are left out, as are one-bedroom homes, which the source warns may be inaccurate.')}</li>
      <li><a href={talkHref('hamilton-rent-by-suburb')}>{t('各区租金怎么看，签约前注意什么', 'More on rents by suburb and what to check before signing')}</a>{t('；', '; ')}<a href={href('tools', 'lookup')}>{t('输入地址查学区', 'look up school zones by address')}</a></li>
    </ul>
  </section>;
}
