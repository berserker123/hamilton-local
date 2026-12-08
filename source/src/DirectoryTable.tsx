import React, { useMemo, useState } from 'react';
import { applyTable, cellNumber, filterColumns, isNumericColumn, nextSort, sortableColumns } from './table-model.mjs';
import { Inline, type TableLabels } from './LongRead';

/**
 * A directory table (one row per place, with an address column), e.g. the ECE guide's 167 centres.
 * Wide screens: one table with the address under the name. Phones: cards. Readers can switch on wide screens too.
 */

export type QuickFilter = { label: string; col: string; is?: string; not?: string; has?: boolean };

const CHIP: Record<string, string> = { 有: 'yes', 可能有: 'maybe', 社区: 'community', 私立: 'private' };
const mapsHref = (addr: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr + ', Hamilton');

function Chip({ value }: { value: string }) {
  if (!value) return <span className="hl-dir-none">—</span>;
  const tone = CHIP[value];
  return tone ? <span className={'hl-chip hl-chip-' + tone}>{(tone === 'yes' || tone === 'maybe') && <i aria-hidden="true" />}{value}</span> : <>{value}</>;
}

function Num({ value }: { value: string }) {
  return cellNumber(value) === null ? <span className="hl-chip hl-chip-off">{value || '—'}</span> : <span className="hl-dir-num">{value}</span>;
}

export function DirectoryTable({ head, rows, labels }: { head: string[]; rows: string[][]; labels: TableLabels }) {
  const plainHead = head.map(cell => cell.replace(/\*\*/g, ''));
  const addr = plainHead.indexOf('地址');
  const cols = head.map((_, j) => j).filter(j => j !== addr);
  const sortable = useMemo(() => sortableColumns(head, rows), [head, rows]);
  const filters = useMemo(() => filterColumns(head, rows), [head, rows]);
  const numeric = useMemo(() => head.map((_, j) => j > 0 && isNumericColumn(rows, j)), [head, rows]);
  // Columns whose values read as chips (who runs it, Chinese-speaking teacher); other filter columns are plain words.
  const chipCol = head.map((_, j) => !!filters[j] && rows.some(row => CHIP[row[j]]));
  const barCol = numeric.indexOf(true);
  const barMax = barCol > 0 ? Math.max(...rows.map(row => cellNumber(row[barCol]) ?? 0)) : 0;

  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [quickOn, setQuickOn] = useState<boolean[]>([]);
  const [sort, setSort] = useState<{ sortCol: number | null; sortDir: string }>({ sortCol: null, sortDir: 'desc' });
  const [view, setView] = useState<'table' | 'cards'>('table');

  const quick = labels.quick || [];
  const quickPass = (row: string[]) => quick.every((q, i) => {
    if (!quickOn[i]) return true;
    const cell = row[plainHead.indexOf(q.col)] || '';
    if (q.has) return !!cell;
    if (q.is !== undefined) return cell === q.is;
    if (q.not !== undefined) return !!cell && cell !== q.not;
    return true;
  });
  const shown = applyTable(rows, { query, filters: picked, ...sort }).filter(quickPass);
  const busy = !!query || Object.values(picked).some(Boolean) || quickOn.some(Boolean) || sort.sortCol !== null;
  const reset = () => { setQuery(''); setPicked({}); setQuickOn([]); setSort({ sortCol: null, sortDir: 'desc' }); };

  const sortHead = (j: number) => {
    if (!sortable[j]) return <Inline text={head[j]} />;
    const on = sort.sortCol === j;
    return <button type="button" className={'hl-th-sort' + (on ? ' is-on' : '')} onClick={() => setSort(nextSort(sort, j))} aria-label={labels.sortBy(plainHead[j])}>
      <Inline text={head[j]} /><span aria-hidden="true">{on ? (sort.sortDir === 'asc' ? '↑' : '↓') : '↕'}</span></button>;
  };
  const ariaSort = (j: number) => sort.sortCol === j ? (sort.sortDir === 'asc' ? 'ascending' : 'descending') : undefined;
  const address = (row: string[]) => addr > 0 && row[addr]
    ? <a className="hl-dir-addr" href={mapsHref(row[addr])} target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" width="12" height="12"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>{row[addr]}</a>
    : null;
  const cell = (row: string[], j: number) => {
    if (j === 0) return <><span className="hl-dir-name"><Inline text={row[0]} /></span>{address(row)}</>;
    if (chipCol[j]) return <Chip value={row[j]} />;
    if (numeric[j]) {
      const n = cellNumber(row[j]);
      return <><Num value={row[j]} />{j === barCol && n !== null && barMax > 0 && <span className="hl-dir-bar" aria-hidden="true"><span style={{ width: Math.round(n / barMax * 100) + '%' }} /></span>}</>;
    }
    return <Inline text={row[j]} />;
  };

  const tags = (row: string[]) => cols.filter(j => j > 0 && filters[j] && !chipCol[j] && row[j]);
  const owner = cols.find(j => chipCol[j] && rows.some(row => CHIP[row[j]] === 'community'));
  const extraChips = cols.filter(j => chipCol[j] && j !== owner);
  const stats = cols.filter(j => numeric[j]);

  return <div className={'hl-dir' + (view === 'cards' ? ' is-cards' : '')}>
    <div className="hl-dir-head">
      <span className="hl-dir-count" aria-live="polite">{labels.shown(shown.length, rows.length)}</span>
      <div className="hl-dir-view" role="group" aria-label={labels.viewLabel || ''}>
        <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>{labels.viewTable || 'Table'}</button>
        <button type="button" aria-pressed={view === 'cards'} onClick={() => setView('cards')}>{labels.viewCards || 'Cards'}</button>
      </div>
    </div>
    <div className="hl-dir-tools" role="group" aria-label={labels.table}>
      <div className="hl-dir-fields">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={labels.search} aria-label={labels.search} />
        {filters.map((options, col) => options && <select key={col} value={picked[col] || ''} aria-label={plainHead[col]} onChange={e => setPicked({ ...picked, [col]: e.target.value })}>
          <option value="">{plainHead[col]}：{labels.all}</option>
          {options.map(value => <option key={value} value={value}>{plainHead[col]}：{value}</option>)}
        </select>)}
      </div>
      {(quick.length > 0 || busy) && <div className="hl-dir-quick">
        {quick.length > 0 && <span className="hl-dir-quick-label">{labels.quickLabel}</span>}
        {quick.map((q, i) => <button key={q.label} type="button" aria-pressed={!!quickOn[i]} onClick={() => { const next = [...quickOn]; next[i] = !next[i]; setQuickOn(next); }}>{q.label}</button>)}
        <button type="button" className="hl-dir-reset" onClick={reset} disabled={!busy}>{labels.reset || 'Reset'}</button>
      </div>}
    </div>
    <p className="hl-table-note">{labels.note}</p>

    <div className="hl-dir-table" role="region" aria-label={labels.table} tabIndex={0}>
      <table>
        <thead><tr>{cols.map(j => <th key={j} scope="col" aria-sort={ariaSort(j)} className={numeric[j] ? 'is-num' : undefined}>{sortHead(j)}</th>)}</tr></thead>
        <tbody>{shown.map((row, r) => <tr key={row[0] + r}>{cols.map(j => <td key={j} className={numeric[j] ? 'is-num' : undefined}>{cell(row, j)}</td>)}</tr>)}</tbody>
      </table>
    </div>

    <ul className="hl-dir-cards">{shown.map((row, r) => <li key={row[0] + r} className="hl-dir-card">
      <div className="hl-dir-card-top">
        <div><strong className="hl-dir-name"><Inline text={row[0]} /></strong>{address(row)}</div>
        {owner !== undefined && row[owner] && <Chip value={row[owner]} />}
      </div>
      <div className="hl-dir-tags">
        {tags(row).map(j => <span key={j} className="hl-dir-tag">{row[j]}</span>)}
        {extraChips.map(j => row[j] ? <span key={j} className="hl-dir-tag-chip">{plainHead[j]} <Chip value={row[j]} /></span> : null)}
      </div>
      {stats.length > 0 && <dl className="hl-dir-stats">{stats.map(j => <div key={j}><dt>{plainHead[j]}</dt><dd><Num value={row[j]} /></dd></div>)}</dl>}
    </li>)}</ul>

    {!shown.length && <p className="hl-table-empty">{labels.empty}</p>}
  </div>;
}
