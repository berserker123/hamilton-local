import React, { useMemo, useState } from 'react';
import { INTERACTIVE_MIN_ROWS, applyTable, filterColumns, nextSort, sortableColumns } from './table-model.mjs';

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
};

function DataTable({ head, rows, labels }: { head: string[]; rows: string[][]; labels: TableLabels }) {
  const interactive = rows.length >= INTERACTIVE_MIN_ROWS;
  const sortable = useMemo(() => sortableColumns(head, rows), [head, rows]);
  const filters = useMemo(() => filterColumns(head, rows), [head, rows]);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [sort, setSort] = useState<{ sortCol: number | null; sortDir: string }>({ sortCol: null, sortDir: 'desc' });
  const shown = interactive ? applyTable(rows, { query, filters: picked, ...sort }) : rows;
  const table = <div className="hl-longread-table" role="region" aria-label={labels.table} tabIndex={0}>
    <table><thead><tr>{head.map((cell, j) => {
      const on = sort.sortCol === j;
      const ariaSort = on ? (sort.sortDir === 'asc' ? 'ascending' : 'descending') : undefined;
      return <th key={j} scope="col" aria-sort={ariaSort}>{interactive && sortable[j]
        ? <button type="button" className="hl-th-sort" onClick={() => setSort(nextSort(sort, j))} aria-label={labels.sortBy(cell.replace(/\*\*/g, ''))}><Inline text={cell} /><span aria-hidden="true">{on ? (sort.sortDir === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span></button>
        : <Inline text={cell} />}</th>;
    })}</tr></thead>
      <tbody>{shown.map((row, r) => <tr key={row[0] + r}>{row.map((cell, j) => <td key={j}><Inline text={cell} /></td>)}</tr>)}</tbody></table>
    {interactive && !shown.length && <p className="hl-table-empty">{labels.empty}</p>}
  </div>;
  if (!interactive) return table;
  return <div className="hl-datatable">
    <div className="hl-table-tools" role="group" aria-label={labels.table}>
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={labels.search} aria-label={labels.search} />
      {filters.map((options, col) => options && <select key={col} value={picked[col] || ''} aria-label={head[col]} onChange={e => setPicked({ ...picked, [col]: e.target.value })}>
        <option value="">{head[col]}：{labels.all}</option>
        {options.map(value => <option key={value} value={value}>{head[col]}：{value}</option>)}
      </select>)}
    </div>
    <p className="hl-table-note">{labels.note}<span aria-live="polite"> {labels.shown(shown.length, rows.length)}</span></p>
    {table}
  </div>;
}

export function LongRead({ source, labels }: { source: string; labels: TableLabels }) {
  const blocks = parseLongRead(source);
  return <div className="hl-longread">{blocks.map((block, index) => {
    switch (block.kind) {
      case 'h': return block.level === 2 ? <h2 key={index}><Inline text={block.text} /></h2> : <h3 key={index}><Inline text={block.text} /></h3>;
      case 'p': return <p key={index}><Inline text={block.text} /></p>;
      case 'ul': return <ul key={index}>{block.items.map((item, j) => <li key={j}><Inline text={item} /></li>)}</ul>;
      case 'ol': return <ol key={index}>{block.items.map((item, j) => <li key={j}><Inline text={item} /></li>)}</ol>;
      case 'hr': return <hr key={index} />;
      case 'table': return <DataTable key={index} head={block.head} rows={block.rows} labels={labels} />;
    }
  })}</div>;
}
