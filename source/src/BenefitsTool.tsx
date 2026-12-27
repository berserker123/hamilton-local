import React, { useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, RotateCcw, ShieldCheck } from 'lucide-react';
import { BilingualTitle } from './BilingualTitle';
import { Subscribe, SubscribeTopic } from './Subscribe';
import { slideDetails, useSmoothDetails } from './gsap-motion';
import { Answers, BENEFITS, BenefitId, CHECKED_ON, Question, QUESTIONS, STATUS_LABEL, evaluate, isComplete } from './benefits-model';

type T = (zh: string, en: string) => string;

const TOPIC: SubscribeTopic = {
  id: 'benefits',
  titleZh: '补贴规则变了，邮件提醒我',
  titleEn: 'Email me when benefit rules change',
  planZh: '补贴规则大多在每年 4 月 1 日调整。变了，我们发邮件告诉你哪里变了。',
  planEn: 'Most rules change on 1 April each year. When they do, we email you what changed.',
};

const EMPTY: Answers = { ages: [], care: [] };

function openCard(id: BenefitId) {
  const card = document.getElementById('benefit-' + id) as HTMLDetailsElement | null;
  if (!card) return;
  if (!card.open || card.classList.contains('is-closing')) slideDetails(card, true);
  card.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  card.querySelector('summary')?.focus({ preventScroll: true });
}

function QuestionField({ q, index, answers, setAnswers, t }: { q: Question; index: number; answers: Answers; setAnswers: (a: Answers) => void; t: T }) {
  const name = 'benefits-' + q.id;
  const checked = (value: string) => {
    if (q.id === 'ages') return answers.ages.includes(value as never);
    if (q.id === 'care') return answers.care.includes(value as never);
    if (q.id === 'working') return answers.working === undefined ? false : (answers.working ? 'yes' : 'no') === value;
    return answers[q.id] === value;
  };
  function change(value: string, on: boolean) {
    if (q.id === 'ages') {
      const v = value as Answers['ages'][number];
      setAnswers({ ...answers, ages: on ? [...answers.ages, v] : answers.ages.filter(x => x !== v) });
    } else if (q.id === 'care') {
      const v = value as Answers['care'][number];
      // 「都没有」和其他选项互斥。
      const rest = answers.care.filter(x => x !== v && (v === 'none' ? false : x !== 'none'));
      setAnswers({ ...answers, care: on ? [...rest, v] : rest });
    } else if (q.id === 'working') {
      setAnswers({ ...answers, working: value === 'yes' });
    } else {
      setAnswers({ ...answers, [q.id]: value });
    }
  }
  return <fieldset className="hl-ben-q">
    <legend><span className="hl-ben-qn">{index + 1}</span>{t(q.zh, q.en)}</legend>
    {q.id === 'income' && <p className="v25g-hint hl-ben-qhint">{t(q.hintZh, q.hintEn)}</p>}
    <div className="hl-ben-opts">{q.options.map(o => {
      const id = name + '-' + o.value;
      return <label key={o.value} className="hl-ben-opt" htmlFor={id}>
        <input id={id} type={q.multi ? 'checkbox' : 'radio'} name={name} value={o.value} checked={checked(o.value)} onChange={e => change(o.value, e.target.checked)} />
        <span>{t(o.zh, o.en)}</span>
      </label>;
    })}</div>
  </fieldset>;
}

export function BenefitsTool({ t }: { t: T }) {
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const root = useRef<HTMLElement>(null);
  useSmoothDetails(root);
  const complete = isComplete(answers);
  const results = complete ? evaluate(answers) : [];
  const answered = [answers.visa, answers.stay, answers.ages.length, answers.care.length, answers.working !== undefined, answers.income].filter(Boolean).length;
  const benefitName = (id: BenefitId) => { const b = BENEFITS.find(x => x.id === id)!; return t(b.zh, b.en); };

  return <section ref={root} id="tool-benefits" className="v25g-tools hl-ben">
    <div className="v25-directory-heading v25g-heading">
      <BilingualTitle as="h2" zh="我家能领哪些补贴" en="Family Benefits Navigator" t={t} />
      <p className="v25g-intro">{t('6 道题，看看你家可能符合哪些育儿和托儿补贴：20 小时免费早教、FamilyBoost、Best Start、托儿补贴和课后班补贴。', 'Six questions to see which childcare and family payments you may qualify for: 20 Hours ECE, FamilyBoost, Best Start, Childcare Subsidy and OSCAR.')}</p>
    </div>

    <div className="sb-card v25g-calculator hl-ben-quiz">
      <p className="hl-ben-privacy"><ShieldCheck aria-hidden="true" /><span>{t('答案只在你的浏览器里计算，不上传，也不保存。关掉页面就没了。', 'Your answers are worked out in your browser only. Nothing is sent or saved.')}</span></p>
      <form onSubmit={e => e.preventDefault()} aria-label={t('补贴自测问卷', 'Benefits questionnaire')}>
        {QUESTIONS.map((q, i) => <QuestionField key={q.id} q={q} index={i} answers={answers} setAnswers={setAnswers} t={t} />)}
      </form>
      <div className="hl-ben-actions">
        <span className="v25g-hint">{complete ? t('已答完 6 题', 'All 6 answered') : t('已答 ' + answered + ' / 6 题，答完后显示结果', answered + ' of 6 answered. Results appear when all are done.')}</span>
        {answered > 0 && <button type="button" className="hl-ben-reset" onClick={() => setAnswers(EMPTY)}><RotateCcw aria-hidden="true" />{t('重新填写', 'Start again')}</button>}
      </div>
    </div>

    <div className="hl-ben-results" aria-live="polite">
      {complete && <>
        <BilingualTitle as="h3" zh="你的结果" en="Your results" t={t} />
        <ul className="hl-ben-result-list">{results.map(r => <li key={r.id} className="sb-card hl-ben-result" data-status={r.status}>
          <div className="hl-ben-result-head">
            <strong>{benefitName(r.id)}</strong>
            <span className="hl-ben-badge">{t(STATUS_LABEL[r.status].zh, STATUS_LABEL[r.status].en)}</span>
          </div>
          {r.reasons.length > 0 && <ul className="hl-ben-reasons">{r.reasons.map(x => <li key={x.en}>{t(x.zh, x.en)}</li>)}</ul>}
          <button type="button" className="hl-ben-more" onClick={() => openCard(r.id)}>{t('看说明和申请步骤', 'Details and how to apply')}<ChevronDown aria-hidden="true" /></button>
        </li>)}</ul>
        <p className="v25g-hint">{t('结果只是粗略判断，你可能符合，以官网为准。收入按年收入粗算：FamilyBoost 实际按季度收入算，托儿补贴和课后班补贴实际按周收入算。', 'This is a rough guide only; check the official sites. Income is estimated per year: FamilyBoost actually uses quarterly income, and Childcare Subsidy and OSCAR use weekly income.')}</p>
      </>}
    </div>

    <Subscribe t={t} variant="compact" topic={TOPIC} instance="benefits-top" />

    <div className="hl-ben-cards">
      <BilingualTitle as="h3" zh="每项补贴怎么领" en="How to apply for each" t={t} />
      <div className="v25g-checklist">{BENEFITS.map(b => <details className="sb-card v25g-check-card" id={'benefit-' + b.id} key={b.id}>
        <summary><div><p className="ia-kicker">{t(b.agencyZh, b.agencyEn)}</p><BilingualTitle zh={b.zh} en={b.en} t={t} /></div><ChevronDown aria-hidden="true" /></summary>
        <div className="v25g-check-body">
          <p className="hl-ben-who"><strong>{t('对象', 'Who')}</strong>{t(b.whoZh, b.whoEn)}</p>
          <h4>{t('要点', 'Key points')}</h4>
          <ul className="hl-ben-list">{b.points.map(x => <li key={x.en}>{t(x.zh, x.en)}</li>)}</ul>
          <h4>{t('怎么申请', 'How to apply')}</h4>
          <ol>{b.steps.map(x => <li key={x.en}>{t(x.zh, x.en)}</li>)}</ol>
          {b.watch.length > 0 && <div className="hl-ben-watch"><h4>{t('容易踩的坑', 'Watch out for')}</h4><ul className="hl-ben-list">{b.watch.map(x => <li key={x.en}>{t(x.zh, x.en)}</li>)}</ul></div>}
          <footer className="v25g-sources">
            <span>{t('核对日期 ' + CHECKED_ON + ' · 以官网为准', 'Checked ' + CHECKED_ON + ' · official sites take precedence')}</span>
            <div>{b.sources.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{t(s.label, (/[\u4e00-\u9fff]/.test(s.label.split(' · ')[0]) ? b.agencyEn : s.label.split(' · ')[0]) + ' · Official source')}{s.updated ? t('（官网更新 ' + s.updated + '）', ' (updated ' + s.updated + ')') : ''}<ArrowUpRight aria-hidden="true" /></a>)}</div>
          </footer>
        </div>
      </details>)}</div>
    </div>

    <Subscribe t={t} variant="compact" topic={TOPIC} instance="benefits-bottom" />

    <p className="v25g-hint hl-ben-disclaimer">{t('本页由 Hamilton Local 根据政府官网整理，不是官方意见，也不代办申请。金额、收入线每年 4 月 1 日前后可能调整，申请前请以官网为准。', 'Compiled by Hamilton Local from official government pages. Not official advice, and we do not apply on your behalf. Amounts and limits may change around 1 April each year; check the official sites before applying.')}</p>
  </section>;
}
