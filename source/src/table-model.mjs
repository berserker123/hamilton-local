// Filtering and sorting for long-read data tables. Shared by LongRead.tsx and tests.
// Rules (Frank 2026-12-01): default order is the article's own order; readers may
// sort numeric columns and the name column themselves; no rank numbers are shown.

export const INTERACTIVE_MIN_ROWS = 8;
const MAX_FILTER_OPTIONS = 8;
// ERO wording is description, not a score: never offered as a filter.
const NO_FILTER = /ERO|阅读|写作|数学/;

/** "67.0%" -> 67, "1,368" -> 1368, "—" -> null. */
export function cellNumber(cell) {
  const text = String(cell).replace(/[%,\s*]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  return Number(text);
}

export function isNumericColumn(rows, col) {
  const values = rows.map(row => row[col]).filter(cell => cell && cell !== '—');
  if (!values.length) return false;
  return values.filter(cell => cellNumber(cell) !== null).length / values.length >= 0.6;
}

/** Column 0 (the name) and numeric columns can be sorted. Text columns such as ERO wording cannot. */
export function sortableColumns(head, rows) {
  return head.map((_, col) => col === 0 || isNumericColumn(rows, col));
}

/** Short text columns (2 to 8 distinct values) become dropdown filters. */
export function filterColumns(head, rows) {
  return head.map((_, col) => {
    if (col === 0 || isNumericColumn(rows, col) || NO_FILTER.test(head[col])) return null;
    const values = [...new Set(rows.map(row => row[col]).filter(Boolean))];
    if (values.length < 2 || values.length > MAX_FILTER_OPTIONS) return null;
    return values;
  });
}

const plain = cell => String(cell).replace(/\*\*/g, '').replace(/\s*\*$/, '').trim();

export function applyTable(rows, { query = '', filters = {}, sortCol = null, sortDir = 'desc' } = {}) {
  const q = query.trim().toLowerCase();
  let out = rows.filter(row =>
    (!q || plain(row[0]).toLowerCase().includes(q)) &&
    Object.entries(filters).every(([col, value]) => !value || row[Number(col)] === value));
  if (sortCol !== null) {
    const dir = sortDir === 'asc' ? 1 : -1;
    out = [...out].sort((a, b) => {
      if (sortCol === 0) return dir * plain(a[0]).localeCompare(plain(b[0]), 'en');
      const x = cellNumber(a[sortCol]);
      const y = cellNumber(b[sortCol]);
      if (x === null && y === null) return 0;
      if (x === null) return 1; // blanks always last
      if (y === null) return -1;
      return dir * (x - y);
    });
  }
  return out;
}

/** Header click cycles: high to low, low to high, back to the article's order. Names start A to Z. */
export function nextSort(current, col) {
  const first = col === 0 ? 'asc' : 'desc';
  const second = col === 0 ? 'desc' : 'asc';
  if (current.sortCol !== col) return { sortCol: col, sortDir: first };
  if (current.sortDir === first) return { sortCol: col, sortDir: second };
  return { sortCol: null, sortDir: 'desc' };
}

/** Columns a phone reader can pick to compare (not the name, not tag-like filter columns). */
export function metricColumns(head, rows) {
  const filters = filterColumns(head, rows);
  return head.map((_, col) => col > 0 && !filters[col]).map((ok, col) => (ok ? col : -1)).filter(col => col > 0);
}

/** The column a phone shows first: this year's Level 3 rate, else UE, else ERO wording, else the first metric. */
export function defaultMetric(head, rows) {
  const cols = metricColumns(head, rows);
  const find = re => cols.find(col => re.test(head[col]));
  return find(/三级\s*2025|2025.*三级/) ?? find(/UE/) ?? find(/ERO|阅读/) ?? cols[0] ?? 0;
}

/** The name column leads (search, phones and the sticky column rely on it), so a leading 排名 column moves to second. */
export function nameFirst(head, rows) {
  if (!/^排名$/.test(String(head[0]).replace(/\*\*/g, '').trim()) || head.length < 2) return { head, rows };
  const swap = ([rank, name, ...rest]) => [name, rank, ...rest];
  return { head: swap(head), rows: rows.map(swap) };
}

/**
 * "ERO 读/写/数" + "大多数/略过半/大多数" -> [["读","大多数"],["写","略过半"],["数","大多数"]], so a phone can
 * show one short line each. Null when the cell does not match its heading (e.g. "—"). "1/3" stays whole.
 */
export function ratingParts(headCell, cell) {
  const labels = String(headCell).replace(/\*\*/g, '').trim().split(/\s+/).pop().split('/');
  const parts = String(cell).split(/\/(?!\d)/).map(part => part.trim());
  return labels.length > 1 && parts.length === labels.length && parts.every(Boolean) ? labels.map((label, i) => [label, parts[i]]) : null;
}

export const eqiColumn = head => head.findIndex(cell => /^EQI$/.test(String(cell).trim()));
