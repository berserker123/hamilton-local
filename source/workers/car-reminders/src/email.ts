// 中文邮件模板。口吻是 Hamilton Local，不写个人名字。
import type { DueItem } from './logic';

export const REGO_RENEW_URL = 'https://transact.nzta.govt.nz/transactions/RenewVehicleLicence/entry';

export type Mail = { subject: string; text: string; html: string };

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function shell(bodyHtml: string, footerHtml: string): string {
  return `<!doctype html><html lang="zh-CN"><body style="margin:0;background:#f5f3ee;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#222">
<div style="max-width:560px;margin:0 auto;padding:24px 20px">
<p style="font-size:14px;color:#666;margin:0 0 16px">Hamilton Local · 车务提醒</p>
<div style="background:#fff;border-radius:12px;padding:24px;line-height:1.7;font-size:16px">${bodyHtml}</div>
<p style="font-size:13px;color:#888;line-height:1.6;margin-top:16px">${footerHtml}</p>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#1f5f4a;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px">${esc(label)}</a></p>`;

export function confirmMail(confirmUrl: string): Mail {
  const subject = '请确认：开通 WOF / Rego 中文到期提醒';
  const text = `你好！\n\n有人用这个邮箱在 Hamilton Local 登记了 WOF / Rego 到期提醒。如果是你，请点下面的链接确认，确认后才会开始提醒：\n\n${confirmUrl}\n\n如果不是你，不用理会这封邮件，我们不会再发。\n\nHamilton Local`;
  const html = shell(
    `<p>你好！</p><p>有人用这个邮箱在 Hamilton Local 登记了 WOF / Rego 到期提醒。如果是你，请点下面的按钮确认，确认后才会开始提醒。</p>${button(confirmUrl, '确认开通提醒')}<p style="font-size:14px;color:#666">如果不是你，不用理会这封邮件，我们不会再发。</p>`,
    '我们只保存你的邮箱和到期月份，不收车牌、姓名和地址。',
  );
  return { subject, text, html };
}

const kindName = (k: DueItem['kind']) => (k === 'wof' ? 'WOF' : 'Rego');
const monthText = (due: string) => `${Number(due.slice(5))} 月`;

function line(item: DueItem): string {
  const car = item.label ? `「${item.label}」` : '你的车';
  const when = item.stage === 0 ? '这个月到期' : item.stage === 1 ? '下个月到期' : `${item.stage} 个月后到期`;
  return `${car}的 ${kindName(item.kind)} ${when}（${monthText(item.due)}）`;
}

export function reminderMail(items: DueItem[], manageUrl: string): Mail {
  const thisMonth = items.some(i => i.stage === 0);
  const kinds = [...new Set(items.map(i => kindName(i.kind)))].join(' 和 ');
  const subject = `【车务提醒】${kinds}${thisMonth ? '这个月' : '下个月'}到期`;
  const hasRego = items.some(i => i.kind === 'rego');
  const hasWof = items.some(i => i.kind === 'wof');
  const tips: string[] = [];
  if (hasWof) tips.push('WOF：提前约好修车行或检测站，过期上路可能被罚款。具体到期日看挡风玻璃上的 WOF 标签。');
  if (hasRego) tips.push(`Rego：可以在 NZTA 官网直接续费：${REGO_RENEW_URL}`);
  const text = `你好！\n\n${items.map(i => '· ' + line(i)).join('\n')}\n\n${tips.join('\n')}\n\n办好以后，记得把下次的到期月份改一下，我们就会按新的月份提醒你：\n${manageUrl}\n\n不想再收到提醒？用同一个链接可以退订，退订后你的记录会被删除。\n\nHamilton Local`;
  const html = shell(
    `<p>你好！</p><ul style="padding-left:20px">${items.map(i => `<li>${esc(line(i))}</li>`).join('')}</ul>`
      + (hasWof ? '<p>WOF：提前约好修车行或检测站，过期上路可能被罚款。具体到期日看挡风玻璃上的 WOF 标签。</p>' : '')
      + (hasRego ? `<p>Rego：可以在 <a href="${REGO_RENEW_URL}">NZTA 官网</a>直接续费。</p>` : '')
      + `<p>办好以后，记得把下次的到期月份改一下，我们就会按新的月份提醒你。</p>${button(manageUrl, '改到期月份')}`,
    `不想再收到提醒？<a href="${esc(manageUrl)}" style="color:#888">点这里退订</a>，退订后你的记录会被删除。这是提醒服务，不是官方通知，请以 NZTA 和检测站的信息为准。`,
  );
  return { subject, text, html };
}
