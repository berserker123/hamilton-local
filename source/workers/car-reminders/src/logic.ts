// 纯函数：校验、算该发哪些提醒。不碰数据库和网络，方便测试。

export type Kind = 'wof' | 'rego';
export type VehicleInput = { label?: string; wofMonth?: number | null; wofYear?: number | null; regoMonth?: number | null; regoYear?: number | null };
export type Vehicle = { id: number; label: string | null; wof_month: number | null; wof_year: number | null; rego_month: number | null; rego_year: number | null };
export type DueItem = { vehicleId: number; label: string | null; kind: Kind; due: string; stage: number };
export type YM = { year: number; month: number };

export const MAX_VEHICLES = 5;
export const MAX_LABEL = 20;

export function validEmail(email: unknown): email is string {
  return typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** 新西兰当地的年月日（Pacific/Auckland，自动处理夏令时）。 */
export function nzDate(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-NZ', { timeZone: 'Pacific/Auckland', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function addMonths({ year, month }: YM, n: number): YM {
  const i = year * 12 + (month - 1) + n;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
}

export const ym = ({ year, month }: YM) => `${year}-${String(month).padStart(2, '0')}`;

export function parseLeadMonths(raw: string | undefined): number[] {
  const list = String(raw ?? '1,0').split(',').map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n >= 0 && n <= 3);
  return list.length ? [...new Set(list)].sort((a, b) => b - a) : [1, 0];
}

function cleanLabel(label: unknown): string | null {
  if (typeof label !== 'string') return null;
  // 去掉控制字符和尖括号，邮件里不会被当成 HTML
  const s = label.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, MAX_LABEL);
  return s || null;
}

function month(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : NaN;
}

function year(v: unknown, today: YM): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  // 新车第一次 WOF 可以管 4 年，留一点余量
  return Number.isInteger(n) && n >= today.year - 1 && n <= today.year + 5 ? n : NaN;
}

export type Clean = { label: string | null; wof_month: number | null; wof_year: number | null; rego_month: number | null; rego_year: number | null };

/** 校验表单里的车辆列表。返回错误码或整理好的数据。 */
export function cleanVehicles(input: unknown, today: YM): { ok: true; vehicles: Clean[] } | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, error: 'no_vehicle' };
  if (input.length > MAX_VEHICLES) return { ok: false, error: 'too_many' };
  const vehicles: Clean[] = [];
  for (const raw of input as VehicleInput[]) {
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'bad_vehicle' };
    const v: Clean = {
      label: cleanLabel(raw.label),
      wof_month: month(raw.wofMonth), wof_year: year(raw.wofYear, today),
      rego_month: month(raw.regoMonth), rego_year: year(raw.regoYear, today),
    };
    if ([v.wof_month, v.wof_year, v.rego_month, v.rego_year].some(n => Number.isNaN(n))) return { ok: false, error: 'bad_date' };
    if (v.wof_month === null && v.rego_month === null) return { ok: false, error: 'no_month' };
    if (v.wof_month === null) v.wof_year = null;
    if (v.rego_month === null) v.rego_year = null;
    vehicles.push(v);
  }
  return { ok: true, vehicles };
}

/**
 * 今天（新西兰日期）该发、但还没发过的提醒。
 * stage = 提前几个月：1 表示到期前一个月，0 表示到期当月。
 * 每天都跑，所以某天漏跑了第二天会补上；sentKeys 保证同一封只发一次。
 * 没填年份的按每年同一个月提醒；填了年份的只提醒那一次，邮件里请用户查完车后改成下次的月份。
 */
export function dueReminders(vehicles: Vehicle[], today: YM, leads: number[], sentKeys: Set<string>): DueItem[] {
  const out: DueItem[] = [];
  for (const v of vehicles) {
    for (const kind of ['wof', 'rego'] as Kind[]) {
      const m = kind === 'wof' ? v.wof_month : v.rego_month;
      const y = kind === 'wof' ? v.wof_year : v.rego_year;
      if (!m) continue;
      for (const stage of leads) {
        const target = addMonths(today, stage);
        if (target.month !== m || (y && y !== target.year)) continue;
        const due = ym(target);
        if (sentKeys.has(sentKey(v.id, kind, due, stage))) continue;
        out.push({ vehicleId: v.id, label: v.label, kind, due, stage });
        break; // 同一辆车同一种只发最近的一封
      }
    }
  }
  return out;
}

export const sentKey = (vehicleId: number, kind: string, due: string, stage: number) => `${vehicleId}|${kind}|${due}|${stage}`;

export function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export const validToken = (t: unknown): t is string => typeof t === 'string' && /^[0-9a-f]{48}$/.test(t);
