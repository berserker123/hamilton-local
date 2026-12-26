// 车务提醒页面的数据和接口。apiBase 为空时什么都不发送（后端还没部署）。
import CONFIG from './data/car-reminders.json';

export type CarConfig = { apiBase: string; leadMonths: number[] };
export type CarRow = { label: string; wofMonth: string; wofYear: string; regoMonth: string; regoYear: string };
export type CarResult = 'ok' | 'soon' | 'invalid' | 'no_month' | 'busy' | 'error';
type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<any> }>;

export const CAR_CONFIG = CONFIG as CarConfig;
export const MAX_CARS = 5;
export const emptyRow = (): CarRow => ({ label: '', wofMonth: '', wofYear: '', regoMonth: '', regoYear: '' });

export function yearOptions(now = new Date()): number[] {
  const y = now.getFullYear();
  return [y, y + 1, y + 2, y + 3, y + 4];
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export const rowsReady = (rows: CarRow[]) => rows.length > 0 && rows.every(r => r.wofMonth || r.regoMonth);

const num = (s: string) => (s ? Number(s) : null);
export function toPayload(rows: CarRow[]) {
  return rows.map(r => ({ label: r.label.trim() || undefined, wofMonth: num(r.wofMonth), wofYear: r.wofMonth ? num(r.wofYear) : null, regoMonth: num(r.regoMonth), regoYear: r.regoMonth ? num(r.regoYear) : null }));
}

export function fromServer(list: Array<Record<string, number | string | null>>): CarRow[] {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
  const rows = list.map(v => ({ label: s(v.label), wofMonth: s(v.wof_month), wofYear: s(v.wof_year), regoMonth: s(v.rego_month), regoYear: s(v.rego_year) }));
  return rows.length ? rows : [emptyRow()];
}

/** 提前几个月发，写成一句话，页面和说明共用。 */
export function leadText(leads: number[]): [string, string] {
  const zh = leads.map(n => (n === 0 ? '到期当月' : n === 1 ? '到期前一个月' : `到期前 ${n} 个月`)).join('和');
  const en = leads.map(n => (n === 0 ? 'in the month it is due' : n === 1 ? 'a month before' : `${n} months before`)).join(' and ');
  return [`${zh}的 1 号各发一封邮件`, `an email ${en}, on the 1st`];
}

async function post(config: CarConfig, path: string, body: unknown, fetchImpl: FetchLike) {
  return fetchImpl(config.apiBase + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export async function subscribeCars(config: CarConfig, email: string, rows: CarRow[], honeypot = '', fetchImpl: FetchLike = fetch as unknown as FetchLike, lang: 'zh' | 'en' = 'zh'): Promise<CarResult> {
  if (!validEmail(email)) return 'invalid';
  if (!rowsReady(rows)) return 'no_month';
  if (!config.apiBase) return 'soon';
  try {
    const res = await post(config, '/subscribe', { email: email.trim(), vehicles: toPayload(rows), website: honeypot, lang }, fetchImpl);
    if (res.status === 429) return 'busy';
    return res.ok ? 'ok' : 'error';
  } catch { return 'error'; }
}

export async function loadManage(config: CarConfig, token: string, fetchImpl: FetchLike = fetch as unknown as FetchLike): Promise<{ email: string; rows: CarRow[] } | null> {
  if (!config.apiBase || !/^[0-9a-f]{48}$/.test(token)) return null;
  try {
    const res = await fetchImpl(config.apiBase + '/manage?t=' + token);
    if (!res.ok) return null;
    const data = await res.json();
    return { email: String(data.email || ''), rows: fromServer(data.vehicles || []) };
  } catch { return null; }
}

export async function saveManage(config: CarConfig, token: string, rows: CarRow[], fetchImpl: FetchLike = fetch as unknown as FetchLike): Promise<CarResult> {
  if (!rowsReady(rows)) return 'no_month';
  if (!config.apiBase) return 'soon';
  try { return (await post(config, '/manage', { t: token, vehicles: toPayload(rows) }, fetchImpl)).ok ? 'ok' : 'error'; } catch { return 'error'; }
}

export async function unsubscribeCars(config: CarConfig, token: string, fetchImpl: FetchLike = fetch as unknown as FetchLike): Promise<CarResult> {
  if (!config.apiBase) return 'soon';
  try { return (await post(config, '/unsubscribe', { t: token }, fetchImpl)).ok ? 'ok' : 'error'; } catch { return 'error'; }
}
