import React, { useState } from 'react';
import { Rss } from 'lucide-react';
import CONFIG from './data/subscribe.json';
import { href } from './site-routes.mjs';
import { SubscribeConfig, SubscribeResult, submitSubscription } from './subscribe-model';

type T = (zh: string, en: string) => string;

/** A topic form (e.g. family-benefits reminders): its own title and plan, and the Monday email only if ticked. */
export type SubscribeTopic = { id: string; titleZh: string; titleEn: string; planZh: string; planEn: string };

export function Subscribe({ t, variant = 'full', config = CONFIG as SubscribeConfig, submit = submitSubscription, topic, instance }: {
  t: T; variant?: 'full' | 'compact'; config?: SubscribeConfig; submit?: typeof submitSubscription;
  topic?: SubscribeTopic; /** Keeps element ids unique when one page shows two forms. */ instance?: string;
}) {
  const [email, setEmail] = useState('');
  const [weekly, setWeekly] = useState(false);
  const [state, setState] = useState<SubscribeResult | 'idle' | 'sending'>('idle');
  const id = 'subscribe-' + (instance || variant);
  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    setState(topic ? await submit(config, email, [topic.id], undefined, { includeBase: weekly }) : await submit(config, email, []));
  }
  const message: Record<string, [string, string]> = {
    soon: ['订阅即将开放', 'Subscriptions opening soon'],
    ok: ['请查收确认邮件', 'Check your inbox to confirm'],
    error: ['提交失败，请稍后再试。', 'Something went wrong. Please try again later.'],
    invalid: ['请输入有效的邮箱地址。', 'Please enter a valid email address.'],
  };
  const msg = message[state];
  const isError = state === 'error' || state === 'invalid';
  const title = topic ? t(topic.titleZh, topic.titleEn) : t('订阅 Hamilton Local', 'Subscribe to Hamilton Local');
  return <section className={'hl-sub hl-sub--' + variant + (variant === 'full' ? ' sb-container' : '')} aria-labelledby={id + '-title'} data-testid="subscribe">
    <form className="hl-sub-card" onSubmit={onSubmit} noValidate aria-describedby={id + '-note'}>
      <div className="hl-sub-head">
        {variant === 'full' ? <h2 id={id + '-title'} className="hl-sub-title">{title}</h2> : <h3 id={id + '-title'} className="hl-sub-title">{title}</h3>}
        <a className="hl-sub-rss" href="/feed.xml"><Rss aria-hidden="true" /><span>{t('RSS 订阅', 'RSS feed')}</span></a>
      </div>
      <p className="hl-sub-plan">{topic ? t(topic.planZh, topic.planEn) : t('每周一：本周活动 · 每周五：屯里二三事', "Mondays: this week's events · Fridays: Tron Talk")}</p>
      <div className="hl-sub-row">
        <label className="hl-sub-label" htmlFor={id + '-email'}>{t('邮箱', 'Email')}</label>
        <input id={id + '-email'} className="hl-sub-input" type="email" name="email" required autoComplete="email" inputMode="email"
          value={email} onChange={e => setEmail(e.target.value)} aria-invalid={state === 'invalid'} aria-describedby={id + '-status'} placeholder="name@example.com" />
        <button type="submit" className="hl-sub-btn" disabled={state === 'sending'}>{t('订阅', 'Subscribe')}</button>
      </div>
      {topic && <label className="hl-sub-check" htmlFor={id + '-weekly'}><input id={id + '-weekly'} type="checkbox" checked={weekly} onChange={e => setWeekly(e.target.checked)} /><span>{t('也想收每周一的本周活动', "Also send me Monday's events email")}</span></label>}
      <p id={id + '-status'} className={'hl-sub-status' + (isError ? ' is-error' : '')} role={isError ? 'alert' : 'status'} aria-live="polite">{msg ? t(msg[0], msg[1]) : ''}</p>
      <p id={id + '-note'} className="hl-sub-note">{t('我们只用你的邮箱发送 Hamilton Local 内容，随时可退订。', 'We only use your email to send Hamilton Local content. Unsubscribe any time.')} <a href={href('privacy')}>{t('隐私政策', 'Privacy')}</a></p>
    </form>
  </section>;
}
