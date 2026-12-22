import React, { useMemo, useState } from 'react';
import { DirectoryTable } from './DirectoryTable';
import { INTERACTIVE_MIN_ROWS, applyTable, defaultMetric, eqiColumn, filterColumns, metricColumns, nameFirst, nextSort, ratingParts, sortableColumns } from './table-model.mjs';

/**
 * Renders the small Markdown subset used by long-form Tron Talk articles:
 * ## / ### headings, paragraphs, **bold**, [links](url), - and 1. lists, tables and ---.
 * Content is our own, but text is still rendered as React text (no innerHTML).
 */

type Block =
  | { kind: 'h'; level: 2 | 3; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'hr' };

const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
const isTableRule = (line: string) => /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line.trim());

export function parseLongRead(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { i++; continue; }
    if (/^#\s/.test(trimmed)) { i++; continue; } // the page renders its own title
    const heading = /^(#{2,3})\s+(.*)$/.exec(trimmed);
    if (heading) { blocks.push({ kind: 'h', level: heading[1].length as 2 | 3, text: heading[2] }); i++; continue; }
    if (/^-{3,}$/.test(trimmed)) { blocks.push({ kind: 'hr' }); i++; continue; }
    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableRule(lines[i + 1])) {
      const head = cells(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(cells(lines[i])); i++; }
      blocks.push({ kind: 'table', head, rows });
      continue;
    }
    const bullet = /^[-*]\s+/;
    const numbered = /^\d+\.\s+/;
    if (bullet.test(trimmed) || numbered.test(trimmed)) {
      const kind = bullet.test(trimmed) ? 'ul' : 'ol';
      const re = kind === 'ul' ? bullet : numbered;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i].trim())) { items.push(lines[i].trim().replace(re, '')); i++; }
      blocks.push({ kind, items });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|[-*]\s|\d+\.\s|\||-{3,}$)/.test(lines[i].trim())) { para.push(lines[i].trim()); i++; }
    if (!para.length) { para.push(trimmed); i++; }
    blocks.push({ kind: 'p', text: para.join('') });
  }
  return blocks;
}

/** Inline **bold** and [text](url). */
export function Inline({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(<strong key={key++}>{m[1]}</strong>);
    else {
      const href = m[3];
      const external = /^https?:/.test(href);
      out.push(<a key={key++} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{m[2]}</a>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export type TableLabels = {
  table: string; search: string; all: string; note: string; shown: (n: number, total: number) => string;
  sortBy: (name: string) => string; empty: string;
  show: string; details: string;
  // Directory tables (with an address column) only:
  quick?: import('./DirectoryTable').QuickFilter[]; quickLabel?: string; reset?: string;
  viewLabel?: string; viewTable?: string; viewCards?: string;
};

/** Tables this wide read badly on a phone, so small screens get a compact three-column table instead. */
export const COMPACT_MIN_COLUMNS = 6;

function DataTable({ head: rawHead, rows: rawRows, labels }: { head: string[]; rows: string[][]; labels: TableLabels }) {
  const { head, rows } = useMemo(() => nameFirst(rawHead, rawRows), [rawHead, rawRows]);
  const interactive = rows.length >= INTERACTIVE_MIN_ROWS;
  const compact = interactive || head.length >= COMPACT_MIN_COLUMNS;
  const sortable = useMemo(() => sortableColumns(head, rows), [head, rows]);
  const filters = useMemo(() => filterColumns(head, rows), [head, rows]);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [sort, setSort] = useState<{ sortCol: number | null; sortDir: string }>({ sortCol: null, sortDir: 'desc' });
  const shown = interactive ? applyTable(rows, { query, filters: picked, ...sort }) : rows;
  const plainHead = head.map(cell => cell.replace(/\*\*/g, ''));
  // Short label columns (type, area, zone) show under the name on phones.
  const tagCols = filters.map(options => !!options);
  const metrics = useMemo(() => metricColumns(head, rows), [head, rows]);
  const [metric, setMetric] = useState(() => defaultMetric(head, rows));
  const eqi = eqiColumn(head);
  // An address column reads under the name on wide screens, so the table needs no sideways scroll.
  const addr = plainHead.indexOf('地址');
  const [open, setOpen] = useState<string | null>(null);
  const tagText = (row: string[]) => row.map((cell, j) => j > 0 && tagCols[j] && cell ? (/^(有|无|Yes|No)$/.test(cell) ? plainHead[j] + '：' + cell : cell) : '').filter(Boolean);
  const sortHead = (j: number) => {
    const on = sort.sortCol === j;
    return interactive && sortable[j]
      ? <button type="button" className="hl-th-sort" onClick={() => setSort(nextSort(sort, j))} aria-label={labels.sortBy(plainHead[j])}><Inline text={head[j]} /><span aria-hidden="true">{on ? (sort.sortDir === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span></button>
      : <Inline text={head[j]} />;
  };
  const ariaSort = (j: number) => sort.sortCol === j ? (sort.sortDir === 'asc' ? 'ascending' : 'descending') : undefined;
  const table = <div className={'hl-longread-table' + (compact ? ' hl-has-compact' : '')} role="region" aria-label={labels.table} tabIndex={0}>
    <table><thead><tr>{head.map((_, j) => j === addr ? null : <th key={j} scope="col" aria-sort={ariaSort(j)}>{sortHead(j)}</th>)}</tr></thead>
      <tbody>{shown.map((row, r) => <tr key={row[0] + r}>{row.map((cell, j) => j === addr ? null : <td key={j}><Inline text={cell} />{j === 0 && addr > 0 && row[addr] && <small className="hl-cell-sub">{row[addr]}</small>}</td>)}</tr>)}</tbody></table>
    {interactive && !shown.length && <p className="hl-table-empty">{labels.empty}</p>}
  </div>;
  // Phones: school | one chosen measure | EQI, so a column of numbers can be compared at a glance.
  const showEqi = eqi > 0 && eqi !== metric;
  // Word columns (ERO wording, attendance) need room to read; "读/写/数" ratings go one per line.
  const wordy = !sortable[metric];
  const rated = wordy && rows.some(row => ratingParts(head[metric], row[metric]));
  const metricCell = (row: string[]) => {
    const parts = ratingParts(head[metric], row[metric]);
    return parts ? <dl className="hl-compact-rating">{parts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <Inline text={row[metric]} />;
  };
  const compactView = compact && <div className="hl-compact">
    {metrics.length > 1 && <label className="hl-compact-pick"><span>{labels.show}</span>
      <select value={metric} onChange={e => setMetric(Number(e.target.value))}>{metrics.map(col => <option key={col} value={col}>{plainHead[col]}</option>)}</select></label>}
    <table><thead><tr><th scope="col" aria-sort={ariaSort(0)}>{sortHead(0)}</th><th scope="col" className={wordy ? 'hl-compact-words' : undefined} aria-sort={ariaSort(metric)}>{rated ? plainHead[metric].replace(/\s*\S+$/, '') || plainHead[metric] : sortHead(metric)}</th>{showEqi && <th scope="col" aria-sort={ariaSort(eqi)}>{sortHead(eqi)}</th>}</tr></thead>
      <tbody>{shown.map((row, r) => {
        const key = row[0] + r;
        const isOpen = open === key;
        return <React.Fragment key={key}>
          <tr className={isOpen ? 'hl-compact-open' : undefined}>
            <td><button type="button" className="hl-compact-name" aria-expanded={isOpen} aria-label={labels.details + '：' + row[0]} onClick={() => setOpen(isOpen ? null : key)}>
              <strong><Inline text={row[0]} /></strong>{tagText(row).length > 0 && <small>{tagText(row).map((tag, i) => <React.Fragment key={i}>{i > 0 && ' · '}<span>{tag}</span></React.Fragment>)}</small>}</button></td>
            <td className={wordy ? 'hl-compact-words' : 'hl-compact-num'}>{metricCell(row)}</td>
            {showEqi && <td className="hl-compact-num">{row[eqi]}</td>}
          </tr>
          {isOpen && <tr className="hl-compact-detail"><td colSpan={showEqi ? 3 : 2}><dl>{row.map((cell, j) => j > 0 && !tagCols[j] ? <div key={j}><dt>{plainHead[j]}</dt><dd><Inline text={cell} /></dd></div> : null)}</dl></td></tr>}
        </React.Fragment>;
      })}</tbody></table>
    {interactive && !shown.length && <p className="hl-table-empty">{labels.empty}</p>}
  </div>;
  if (!interactive) return compact ? <div className="hl-datatable">{table}{compactView}</div> : table;
  return <div className="hl-datatable">
    <div className="hl-table-tools" role="group" aria-label={labels.table}>
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={labels.search} aria-label={labels.search} />
      {filters.map((options, col) => options && <select key={col} value={picked[col] || ''} aria-label={plainHead[col]} onChange={e => setPicked({ ...picked, [col]: e.target.value })}>
        <option value="">{plainHead[col]}：{labels.all}</option>
        {options.map(value => <option key={value} value={value}>{plainHead[col]}：{value}</option>)}
      </select>)}
    </div>
    <p className="hl-table-note">{labels.note}<span aria-live="polite"> {labels.shown(shown.length, rows.length)}</span></p>
    {table}
    {compactView}
  </div>;
}

// Season guides: a list where every item is "[title](/path/)：what it covers" becomes a row of cards.
// The app and the static page show the same list as plain links.
const CARD_ITEM = /^\[([^\]]+)\]\((\/[^)\s]+)\)：(.+)$/;
export type CardMedia = (href: string) => React.ReactNode;
function LinkCards({ items, media }: { items: string[]; media: CardMedia }) {
  return <div className="hl-spot-grid hl-guide-grid" data-accent="living" data-classic="">{items.map(item => {
    const [, title, href, text] = CARD_ITEM.exec(item)!;
    return <a key={href} className="hl-spot hl-guide-card" href={href}>
      <div className="hl-spot-media">{media(href)}</div>
      <div className="hl-spot-body"><h3>{title}</h3><p className="hl-spot-copy">{text}</p></div>
    </a>;
  })}</div>;
}

export function LongRead({ source, labels, cardMedia }: { source: string; labels: TableLabels; cardMedia?: CardMedia }) {
  const blocks = parseLongRead(source);
  return <div className={'hl-longread' + (cardMedia ? ' hl-longread-guide' : '')}>{blocks.map((block, index) => {
    switch (block.kind) {
      case 'h': return block.level === 2 ? <h2 key={index}><Inline text={block.text} /></h2> : <h3 key={index}><Inline text={block.text} /></h3>;
      case 'p': return <p key={index}><Inline text={block.text} /></p>;
      case 'ul': return cardMedia && block.items.every(item => CARD_ITEM.test(item)) ? <LinkCards key={index} items={block.items} media={cardMedia} /> : <ul key={index}>{block.items.map((item, j) => <li key={j}><Inline text={item} /></li>)}</ul>;
      case 'ol': return <ol key={index}>{block.items.map((item, j) => <li key={j}><Inline text={item} /></li>)}</ol>;
      case 'hr': return <hr key={index} />;
      case 'table': return block.head.some(h => h.replace(/\*\*/g, '') === '地址') && block.rows.length >= INTERACTIVE_MIN_ROWS
        ? <DirectoryTable key={index} head={block.head} rows={block.rows} labels={labels} />
        : <DataTable key={index} head={block.head} rows={block.rows} labels={labels} />;
    }
  })}</div>;
}
