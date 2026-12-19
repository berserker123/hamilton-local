// 邮件模板（中文 / English）。口吻是 Hamilton Local，不写个人名字。
// 语言跟着用户登记时的网页语言（subscribers.lang）。
import type { DueItem } from './logic';

export const REGO_RENEW_URL = 'https://transact.nzta.govt.nz/transactions/RenewVehicleLicence/entry';

export type Lang = 'zh' | 'en';
export type Mail = { subject: string; text: string; html: string };

export const normLang = (v: unknown): Lang => (v === 'en' ? 'en' : 'zh');

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function shell(lang: Lang, bodyHtml: string, footerHtml: string): string {
  return `<!doctype html><html lang="${lang === 'en' ? 'en-NZ' : 'zh-CN'}"><body style="margin:0;background:#f5f3ee;font-family:-apple-system,'PingFang SC','Microsoft YaHei','Segoe UI',sans-serif;color:#222">
<div style="max-width:560px;margin:0 auto;padding:24px 20px">
<p style="font-size:14px;color:#666;margin:0 0 16px">${lang === 'en' ? 'Hamilton Local · WOF &amp; rego reminders' : 'Hamilton Local · 车务提醒'}</p>
<div style="background:#fff;border-radius:12px;padding:24px;line-height:1.7;font-size:16px">${bodyHtml}</div>
<p style="font-size:13px;color:#888;line-height:1.6;margin-top:16px">${footerHtml}</p>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#1f5f4a;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px">${esc(label)}</a></p>`;

export function confirmMail(confirmUrl: string, lang: Lang = 'zh'): Mail {
  if (lang === 'en') {
    return {
      subject: 'Please confirm your WOF & rego reminders',
      text: `Hi,\n\nSomeone used this email address to sign up for WOF and rego reminders from Hamilton Local. If that was you, confirm with the link below. Reminders start only after you confirm:\n\n${confirmUrl}\n\nIf it wasn't you, just ignore this email and we won't write again.\n\nHamilton Local`,
      html: shell('en', `<p>Hi,</p><p>Someone used this email address to sign up for WOF and rego reminders from Hamilton Local. If that was you, please confirm. Reminders start only after you do.</p>${button(confirmUrl, 'Confirm reminders')}<p style="font-size:14px;color:#666">If it wasn't you, just ignore this email and we won't write again.</p>`,
        'We keep only your email address and the months your WOF and rego are due. No plate number, name or address.'),
    };
  }
  return {
    subject: '请确认：开通 WOF / Rego 到期提醒',
    text: `你好！\n\n有人用这个邮箱在 Hamilton Local 登记了 WOF / Rego 到期提醒。如果是你，请点下面的链接确认，确认后才会开始提醒：\n\n${confirmUrl}\n\n如果不是你，不用理会这封邮件，我们不会再发。\n\nHamilton Local`,
    html: shell('zh', `<p>你好！</p><p>有人用这个邮箱在 Hamilton Local 登记了 WOF / Rego 到期提醒。如果是你，请点下面的按钮确认，确认后才会开始提醒。</p>${button(confirmUrl, '确认开通提醒')}<p style="font-size:14px;color:#666">如果不是你，不用理会这封邮件，我们不会再发。</p>`,
      '我们只保存你的邮箱和到期月份，不收车牌、姓名和地址。'),
  };
}

export function manageLinkMail(url: string, lang: Lang = 'zh'): Mail {
  if (lang === 'en') {
    return {
      subject: 'Your WOF & rego reminders are already on',
      text: `Hi,\n\nThis email address already has WOF and rego reminders from Hamilton Local. To change the months, add or remove vehicles, or unsubscribe, use this link:\n\n${url}\n\nIf this wasn't you, just ignore this email.\n\nHamilton Local`,
      html: shell('en', `<p>Hi,</p><p>This email address already has WOF and rego reminders from Hamilton Local. To change the months, add or remove vehicles, or unsubscribe, use this link:</p>${button(url, 'Edit my reminders')}<p style="font-size:14px;color:#666">If this wasn't you, just ignore this email.</p>`, ''),
    };
  }
  return {
    subject: '你的 WOF / Rego 提醒已经开通',
    text: `你好！\n\n这个邮箱已经开通了 Hamilton Local 的 WOF / Rego 到期提醒。要修改到期月份、增减车辆或退订，请用这个链接：\n\n${url}\n\n如果不是你本人操作，不用理会这封邮件。\n\nHamilton Local`,
    html: shell('zh', `<p>你好！</p><p>这个邮箱已经开通了 Hamilton Local 的 WOF / Rego 到期提醒。要修改到期月份、增减车辆或退订，请用这个链接：</p>${button(url, '修改我的提醒')}<p style="font-size:14px;color:#666">如果不是你本人操作，不用理会这封邮件。</p>`, ''),
  };
}

const kindName = (k: DueItem['kind']) => (k === 'wof' ? 'WOF' : 'Rego');
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function line(item: DueItem, lang: Lang): string {
  const m = Number(item.due.slice(5));
  if (lang === 'en') {
    const car = item.label ? `“${item.label}”` : 'Your vehicle';
    const when = item.stage === 0 ? 'is due this month' : item.stage === 1 ? 'is due next month' : `is due in ${item.stage} months`;
    return `${car}: ${kindName(item.kind)} ${when} (${MONTHS_EN[m - 1]})`;
  }
  const car = item.label ? `「${item.label}」` : '你的车';
  const when = item.stage === 0 ? '这个月到期' : item.stage === 1 ? '下个月到期' : `${item.stage} 个月后到期`;
  return `${car}的 ${kindName(item.kind)} ${when}（${m} 月）`;
}

export function reminderMail(items: DueItem[], manageUrl: string, lang: Lang = 'zh'): Mail {
  const thisMonth = items.some(i => i.stage === 0);
  const kinds = [...new Set(items.map(i => kindName(i.kind)))];
  const hasRego = items.some(i => i.kind === 'rego');
  const hasWof = items.some(i => i.kind === 'wof');
  const lines = items.map(i => line(i, lang));

  if (lang === 'en') {
    const subject = `Reminder: ${kinds.join(' and ')} due ${thisMonth ? 'this month' : 'next month'}`;
    const wofTip = 'WOF: book a garage or testing station early. Driving without a current WOF can mean a fine. The exact date is on the WOF label on your windscreen.';
    const text = `Hi,\n\n${lines.map(l => '· ' + l).join('\n')}\n\n${[hasWof ? wofTip : '', hasRego ? `Rego: renew online with NZTA: ${REGO_RENEW_URL}` : ''].filter(Boolean).join('\n')}\n\nOnce it's done, update the month for next time and we'll remind you then:\n${manageUrl}\n\nDon't want these any more? Use the same link to unsubscribe, which deletes your details.\n\nHamilton Local`;
    const html = shell('en',
      `<p>Hi,</p><ul style="padding-left:20px">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
        + (hasWof ? `<p>${wofTip}</p>` : '')
        + (hasRego ? `<p>Rego: <a href="${REGO_RENEW_URL}">renew online with NZTA</a>.</p>` : '')
        + `<p>Once it's done, update the month for next time and we'll remind you then.</p>${button(manageUrl, 'Update due month')}`,
      `Don't want these any more? <a href="${esc(manageUrl)}" style="color:#888">Unsubscribe here</a>, which deletes your details. This is a reminder service, not an official notice. NZTA and your inspector have the final word.`);
    return { subject, text, html };
  }

  const subject = `【车务提醒】${kinds.join(' 和 ')}${thisMonth ? '这个月' : '下个月'}到期`;
  const tips: string[] = [];
  if (hasWof) tips.push('WOF：提前约好修车行或检测站，过期上路可能被罚款。具体到期日看挡风玻璃上的 WOF 标签。');
  if (hasRego) tips.push(`Rego：可以在 NZTA 官网直接续费：${REGO_RENEW_URL}`);
  const text = `你好！\n\n${lines.map(l => '· ' + l).join('\n')}\n\n${tips.join('\n')}\n\n办好以后，记得把下次的到期月份改一下，我们就会按新的月份提醒你：\n${manageUrl}\n\n不想再收到提醒？用同一个链接可以退订，退订后你的记录会被删除。\n\nHamilton Local`;
  const html = shell('zh',
    `<p>你好！</p><ul style="padding-left:20px">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
      + (hasWof ? '<p>WOF：提前约好修车行或检测站，过期上路可能被罚款。具体到期日看挡风玻璃上的 WOF 标签。</p>' : '')
      + (hasRego ? `<p>Rego：可以在 <a href="${REGO_RENEW_URL}">NZTA 官网</a>直接续费。</p>` : '')
      + `<p>办好以后，记得把下次的到期月份改一下，我们就会按新的月份提醒你。</p>${button(manageUrl, '改到期月份')}`,
    `不想再收到提醒？<a href="${esc(manageUrl)}" style="color:#888">点这里退订</a>，退订后你的记录会被删除。这是提醒服务，不是官方通知，请以 NZTA 和检测站的信息为准。`);
  return { subject, text, html };
}
