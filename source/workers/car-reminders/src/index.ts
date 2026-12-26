// Cloudflare Worker：中文 WOF / Rego 到期提醒的后端。
// 网页（GitHub Pages）调用这里的接口；每天定时任务发提醒邮件（Resend）。
import { cleanVehicles, dueReminders, nzDate, parseLeadMonths, randomToken, sentKey, validEmail, validToken, ym, type DueItem, type Vehicle } from './logic';
import { confirmMail, manageLinkMail, normLang, reminderMail, type Lang, type Mail } from './email';

export interface Env {
  DB: D1Database;
  RESEND_API_KEY: string;
  SITE_URL: string;
  API_URL: string;
  FROM_EMAIL: string;
  REPLY_TO?: string;
  LEAD_MONTHS?: string;
  ALLOWED_ORIGINS?: string; // 逗号分隔，预览时可加 http://localhost:4173
  RATE_SALT?: string;       // 选填：IP 散列用的盐；不设就用 RESEND_API_KEY（同样是密钥）
}

const PAGE_PATH = '/tools/car/';
const CONFIRM_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_EMAILS_PER_RUN = 90; // Resend 免费版每天 100 封，留余量；没发完的第二天补
// 限流（2026-12-26）：防止有人用脚本填大量邮箱，把每天的发信额度用光，真正的提醒发不出去。
export const LIMITS = {
  perIpPerHour: 5,        // 同一个 IP 每小时最多提交 5 次登记
  confirmPerDay: 30,      // 每天（UTC）最多发 30 封确认信 / 修改链接信，给提醒留出至少 65 封
  dailyBudget: 95,        // 每天（UTC）所有邮件合计不超过 95 封（Resend 免费版 100 封）
};
const UNCONFIRMED_TTL_DAYS = 7;

const nowIso = () => new Date().toISOString();
const manageUrl = (env: Env, token: string, lang: Lang = 'zh') => `${env.SITE_URL}${PAGE_PATH}?m=${token}${lang === 'en' ? '&lang=en' : ''}`;

function cors(env: Env, req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  const allowed = [env.SITE_URL, ...(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)];
  return allowed.includes(origin)
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
    : {};
}

function json(env: Env, req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(env, req) } });
}

const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);

async function ipKey(env: Env, req: Request, day: string): Promise<string> {
  const ip = req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For')?.split(',')[0].trim() || 'unknown';
  const data = new TextEncoder().encode(`${env.RATE_SALT || env.RESEND_API_KEY}|${day}|${ip}`);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(hash.slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
}

/** 记一次提交，超过每小时上限返回 true。只存 IP 的散列值。 */
async function overIpLimit(env: Env, req: Request, now = new Date()): Promise<boolean> {
  const bucket = now.toISOString().slice(0, 13);
  const key = await ipKey(env, req, utcDay(now));
  const row = await env.DB.prepare(`INSERT INTO rate_hits (key, bucket, count) VALUES (?, ?, 1)
    ON CONFLICT(key, bucket) DO UPDATE SET count = count + 1 RETURNING count`).bind(key, bucket).first<{ count: number }>();
  return (row?.count ?? 1) > LIMITS.perIpPerHour;
}

async function sentToday(env: Env, now = new Date()): Promise<{ confirm: number; total: number }> {
  const { results } = await env.DB.prepare('SELECT kind, count FROM send_log WHERE day = ?').bind(utcDay(now)).all<{ kind: string; count: number }>();
  const confirm = results.find(r => r.kind === 'confirm')?.count ?? 0;
  return { confirm, total: results.reduce((n, r) => n + r.count, 0) };
}

async function logSend(env: Env, kind: 'confirm' | 'reminder', now = new Date()) {
  await env.DB.prepare(`INSERT INTO send_log (day, kind, count) VALUES (?, ?, 1)
    ON CONFLICT(day, kind) DO UPDATE SET count = count + 1`).bind(utcDay(now), kind).run();
}

async function confirmBudgetLeft(env: Env): Promise<boolean> {
  const s = await sentToday(env);
  return s.confirm < LIMITS.confirmPerDay && s.total < LIMITS.dailyBudget;
}

export async function sendMail(env: Env, to: string, mail: Mail, unsubscribeToken?: string): Promise<boolean> {
  const headers: Record<string, string> = {};
  if (unsubscribeToken) {
    headers['List-Unsubscribe'] = `<${env.API_URL}/unsubscribe?t=${unsubscribeToken}>`;
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.FROM_EMAIL, to: [to], subject: mail.subject, text: mail.text, html: mail.html, reply_to: env.REPLY_TO || undefined, headers }),
  });
  if (!res.ok) console.error('resend failed', res.status, await res.text().catch(() => ''));
  return res.ok;
}

async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('Content-Length') || 0) > 8192) return null;
  try { const b = await req.json(); return b && typeof b === 'object' ? b as Record<string, unknown> : null; } catch { return null; }
}

type Sub = { id: number; email: string; token: string; lang: string; confirmed_at: string | null; confirm_sent_at: string | null };

async function replaceVehicles(env: Env, subscriberId: number, vehicles: ReturnType<typeof cleanVehicles> & { ok: true }) {
  const stmts = [
    env.DB.prepare('DELETE FROM sent WHERE vehicle_id IN (SELECT id FROM vehicles WHERE subscriber_id = ?)').bind(subscriberId),
    env.DB.prepare('DELETE FROM vehicles WHERE subscriber_id = ?').bind(subscriberId),
    ...vehicles.vehicles.map(v => env.DB.prepare('INSERT INTO vehicles (subscriber_id, label, wof_month, wof_year, rego_month, rego_year) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(subscriberId, v.label, v.wof_month, v.wof_year, v.rego_month, v.rego_year)),
  ];
  await env.DB.batch(stmts);
}

async function deleteSubscriber(env: Env, id: number) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sent WHERE vehicle_id IN (SELECT id FROM vehicles WHERE subscriber_id = ?)').bind(id),
    env.DB.prepare('DELETE FROM vehicles WHERE subscriber_id = ?').bind(id),
    env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(id),
  ]);
}

async function handleSubscribe(env: Env, req: Request): Promise<Response> {
  const body = await readJson(req);
  if (!body) return json(env, req, { ok: false, error: 'bad_request' }, 400);
  if (await overIpLimit(env, req)) return json(env, req, { ok: false, error: 'rate_limited' }, 429);
  if (body.website) return json(env, req, { ok: true }); // 机器人填了隐藏栏，假装成功
  const email = String(body.email || '').trim().toLowerCase();
  const lang = normLang(body.lang);
  if (!validEmail(email)) return json(env, req, { ok: false, error: 'invalid_email' }, 400);
  const today = nzDate(new Date());
  const cleaned = cleanVehicles(body.vehicles, today);
  if (!cleaned.ok) return json(env, req, { ok: false, error: cleaned.error }, 400);

  const existing = await env.DB.prepare('SELECT * FROM subscribers WHERE email = ?').bind(email).first<Sub>();
  const recentlySent = existing?.confirm_sent_at && Date.now() - Date.parse(existing.confirm_sent_at) < CONFIRM_COOLDOWN_MS;
  // 今天的确认信额度用完了：不登记、不发信，请用户明天再来。
  if (!recentlySent && !(await confirmBudgetLeft(env))) return json(env, req, { ok: false, error: 'busy' }, 429);
  // 不论邮箱是否已登记，回复都一样，不透露谁订阅了。
  if (existing?.confirmed_at) {
    // 已开通的不直接覆盖（防止别人改你的月份），发一封带修改链接的邮件。
    if (!recentlySent) {
      const l = normLang(existing.lang);
      if (await sendMail(env, email, manageLinkMail(manageUrl(env, existing.token, l), l), existing.token)) await logSend(env, 'confirm');
      await env.DB.prepare('UPDATE subscribers SET confirm_sent_at = ? WHERE id = ?').bind(nowIso(), existing.id).run();
    }
    return json(env, req, { ok: true });
  }
  let sub = existing;
  if (!sub) {
    const token = randomToken();
    await env.DB.prepare('INSERT INTO subscribers (email, token, lang, created_at) VALUES (?, ?, ?, ?)').bind(email, token, lang, nowIso()).run();
    sub = (await env.DB.prepare('SELECT * FROM subscribers WHERE email = ?').bind(email).first<Sub>())!;
  } else if (sub.lang !== lang) {
    await env.DB.prepare('UPDATE subscribers SET lang = ? WHERE id = ?').bind(lang, sub.id).run();
  }
  await replaceVehicles(env, sub.id, cleaned);
  if (!recentlySent) {
    if (await sendMail(env, email, confirmMail(`${env.API_URL}/confirm?t=${sub.token}`, lang))) await logSend(env, 'confirm');
    await env.DB.prepare('UPDATE subscribers SET confirm_sent_at = ? WHERE id = ?').bind(nowIso(), sub.id).run();
  }
  return json(env, req, { ok: true });
}

async function bySubToken(env: Env, t: unknown): Promise<Sub | null> {
  if (!validToken(t)) return null;
  return env.DB.prepare('SELECT * FROM subscribers WHERE token = ?').bind(t).first<Sub>();
}

function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  return `${user.slice(0, 2)}${'*'.repeat(Math.max(1, user.length - 2))}@${domain}`;
}

async function handle(env: Env, req: Request): Promise<Response> {
  const url = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env, req) });

  if (url.pathname === '/subscribe' && req.method === 'POST') return handleSubscribe(env, req);

  if (url.pathname === '/confirm' && req.method === 'GET') {
    const sub = await bySubToken(env, url.searchParams.get('t'));
    if (!sub) return Response.redirect(`${env.SITE_URL}${PAGE_PATH}?car=expired`, 302);
    if (!sub.confirmed_at) await env.DB.prepare('UPDATE subscribers SET confirmed_at = ? WHERE id = ?').bind(nowIso(), sub.id).run();
    return Response.redirect(`${manageUrl(env, sub.token, normLang(sub.lang))}&car=confirmed`, 302);
  }

  if (url.pathname === '/manage' && req.method === 'GET') {
    const sub = await bySubToken(env, url.searchParams.get('t'));
    if (!sub) return json(env, req, { ok: false, error: 'not_found' }, 404);
    const { results } = await env.DB.prepare('SELECT label, wof_month, wof_year, rego_month, rego_year FROM vehicles WHERE subscriber_id = ? ORDER BY id').bind(sub.id).all();
    return json(env, req, { ok: true, email: maskEmail(sub.email), confirmed: !!sub.confirmed_at, vehicles: results });
  }

  if (url.pathname === '/manage' && req.method === 'POST') {
    const body = await readJson(req);
    const sub = await bySubToken(env, body?.t);
    if (!sub) return json(env, req, { ok: false, error: 'not_found' }, 404);
    const cleaned = cleanVehicles(body!.vehicles, nzDate(new Date()));
    if (!cleaned.ok) return json(env, req, { ok: false, error: cleaned.error }, 400);
    await replaceVehicles(env, sub.id, cleaned);
    // 能点开管理链接说明邮箱是本人的，顺便算作确认
    if (!sub.confirmed_at) await env.DB.prepare('UPDATE subscribers SET confirmed_at = ? WHERE id = ?').bind(nowIso(), sub.id).run();
    return json(env, req, { ok: true });
  }

  if (url.pathname === '/unsubscribe' && req.method === 'POST') {
    // 网页按钮发 JSON；邮箱客户端的一键退订把 t 放在网址里
    const body = req.headers.get('Content-Type')?.includes('application/json') ? await readJson(req) : null;
    const sub = await bySubToken(env, body?.t ?? url.searchParams.get('t'));
    if (sub) await deleteSubscriber(env, sub.id);
    return json(env, req, { ok: true });
  }

  return json(env, req, { ok: false, error: 'not_found' }, 404);
}

/** 每天跑：删掉 7 天没确认的登记，再发该发的提醒。 */
export async function runReminders(env: Env, now = new Date()): Promise<{ emails: number; items: number }> {
  const cutoff = new Date(now.getTime() - UNCONFIRMED_TTL_DAYS * 86400000).toISOString();
  const stale = await env.DB.prepare('SELECT id FROM subscribers WHERE confirmed_at IS NULL AND created_at < ?').bind(cutoff).all<{ id: number }>();
  for (const { id } of stale.results) await deleteSubscriber(env, id);
  // 限流记录只留两天，发信计数留 30 天
  await env.DB.prepare('DELETE FROM rate_hits WHERE bucket < ?').bind(new Date(now.getTime() - 2 * 86400000).toISOString().slice(0, 13)).run();
  await env.DB.prepare('DELETE FROM send_log WHERE day < ?').bind(utcDay(new Date(now.getTime() - 30 * 86400000))).run();
  // 今天已经发出的确认信也占 Resend 的每日额度
  const runLimit = Math.max(0, Math.min(MAX_EMAILS_PER_RUN, LIMITS.dailyBudget - (await sentToday(env, now)).total));

  const d = nzDate(now);
  const today = { year: d.year, month: d.month };
  const leads = parseLeadMonths(env.LEAD_MONTHS);
  const rows = (await env.DB.prepare(`SELECT v.id, v.label, v.wof_month, v.wof_year, v.rego_month, v.rego_year, s.id AS sid, s.email, s.token, s.lang
    FROM vehicles v JOIN subscribers s ON s.id = v.subscriber_id WHERE s.confirmed_at IS NOT NULL ORDER BY s.id, v.id`).all<Vehicle & { sid: number; email: string; token: string; lang: string }>()).results;
  const sentRows = (await env.DB.prepare('SELECT vehicle_id, kind, due, stage FROM sent WHERE due >= ?').bind(ym(today)).all<{ vehicle_id: number; kind: string; due: string; stage: number }>()).results;
  const sentKeys = new Set(sentRows.map(r => sentKey(r.vehicle_id, r.kind, r.due, r.stage)));

  const bySub = new Map<number, { email: string; token: string; lang: Lang; vehicles: Vehicle[] }>();
  for (const r of rows) {
    if (!bySub.has(r.sid)) bySub.set(r.sid, { email: r.email, token: r.token, lang: normLang(r.lang), vehicles: [] });
    bySub.get(r.sid)!.vehicles.push(r);
  }
  let emails = 0, items = 0;
  for (const sub of bySub.values()) {
    if (emails >= runLimit) break;
    const due: DueItem[] = dueReminders(sub.vehicles, today, leads, sentKeys);
    if (!due.length) continue;
    const ok = await sendMail(env, sub.email, reminderMail(due, manageUrl(env, sub.token, sub.lang), sub.lang), sub.token);
    if (!ok) continue; // 发失败不记，第二天再试
    emails++; items += due.length;
    await logSend(env, 'reminder', now);
    const at = now.toISOString();
    await env.DB.batch(due.map(i => env.DB.prepare('INSERT OR IGNORE INTO sent (vehicle_id, kind, due, stage, sent_at) VALUES (?, ?, ?, ?, ?)').bind(i.vehicleId, i.kind, i.due, i.stage, at)));
  }
  console.log(`car reminders: ${emails} emails, ${items} items`);
  return { emails, items };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try { return await handle(env, req); } catch (e) { console.error(e); return json(env, req, { ok: false, error: 'server_error' }, 500); }
  },
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runReminders(env));
  },
};
