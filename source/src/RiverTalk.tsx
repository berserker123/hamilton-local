import React, { useEffect, useRef, useState } from 'react';
import { Armchair, Baby, Bed, Briefcase, Bus, Calculator, Car, CheckSquare, ChevronLeft, ChevronRight, GraduationCap, HeartPulse, House, LibraryBig, MapPin, Newspaper, Pause, PiggyBank, Plane, Play, School, ShoppingBasket, Waves } from 'lucide-react';
import DATA from './data/river-talk.json';
import LONG from './data/talk-long.json';
import { LongRead } from './LongRead';
import { StudentJourney } from './StudentJourney';
import { BilingualTitle } from './BilingualTitle';
import { TALK_PHOTOS, talkPhotoCredits } from './talk-photos';
import { TALK_TOOL_LINKS } from './talk-related.mjs';
import {
  TALK_TOPICS, activeAlerts, activeArticles, isReleased, activeNews, bannerArticles, bannerSeason, featuredArticles, formatTalkDate, guideFor, hasTopic, isCurrent, releasedLinks, seasonLatest, talkHref, talkIdFromPath,
} from './river-talk.mjs';

type T = (zh: string, en: string) => string;
type Board = (typeof DATA.boards)[number];
type Alert = (typeof DATA.alerts)[number];
type News = (typeof DATA.news)[number];
type PromptBlock = { titleZh: string; titleEn: string; text: string };
type Article = (typeof DATA.articles)[number] & {
  updated?: string; // page edited after `checked` (the date the figures were verified)
  level?: number;
  topics: string[];
  cta?: { href: string; zh: string; en: string };
  factsTitleZh?: string; factsTitleEn?: string;
  actionsTitleZh?: string; actionsTitleEn?: string;
  noteZh?: string; noteEn?: string;
  prompts?: PromptBlock[];
  format?: 'long';
  featured?: number;
  layout?: 'hub'; pinFrom?: string; pinUntil?: string; season?: { zh: string; en: string; with: string[] };
  cover?: string; coverAltZh?: string; coverAltEn?: string;
  kickerZh?: string; kickerEn?: string;
  statsZh?: string[][]; statsEn?: string[][];
  followUp?: {
    titleZh: string; titleEn: string; textZh: string; textEn: string; hintZh: string; hintEn: string;
    // A WeChat group code lasts 7 days; after groupQrUntil the box falls back to the personal code and textZh/En.
    groupQr?: string; groupQrUntil?: string; articleId?: string; linkZh?: string; linkEn?: string; groupTextZh?: string; groupTextEn?: string;
  };
};
const LONG_BODIES = LONG as Record<string, string>;

const uiLang = (t: T) => (t('中', 'en') === 'en' ? 'en' : 'zh');
const boardOf = (id: string) => DATA.boards.find(board => board.id === id) as Board;
const isExternal = (href: string) => /^https?:/.test(href);
const linkProps = (href: string) => (isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {});
const topicLabel = (id: string, t: T) => {
  const topic = TALK_TOPICS.find(item => item.id === id);
  return topic ? t(topic.zh, topic.en) : '';
};

function BoardLabel({ id, t }: { id: string; t: T }) {
  const board = boardOf(id);
  return <span className={'hl-talk-board hl-talk-board-' + id}>{t(board.zh, board.en)}</span>;
}

// Frank 2026-12-10: 钱袋子 (money) and 身子骨 (health) tags are no longer shown.
const HIDDEN_TOPICS = new Set(['money', 'health']);
function TopicTags({ topics, t }: { topics: string[]; t: T }) {
  return <span className="hl-talk-tags">{topics.filter(id => !HIDDEN_TOPICS.has(id)).map(id => <span key={id}>{topicLabel(id, t)}</span>)}</span>;
}

function Shout({ alerts, t }: { alerts: Alert[]; t: T }) {
  if (!alerts.length) return null;
  return <aside className="hl-talk-shout" aria-label={t('喊一嗓子', 'Heads Up')} data-testid="talk-shout">
    <div className="hl-talk-shout-head"><strong>{t('喊一嗓子', 'Heads Up')}</strong><span>{t('这事急，先跟你说一声', 'Worth knowing right now')}</span></div>
    <ul>{alerts.map(alert => <li key={alert.id}>
      <a href={alert.href} {...linkProps(alert.href)}>{t(alert.zh, alert.en)}</a>
    </li>)}</ul>
  </aside>;
}

function ArticleCard({ article, t }: { article: Article; t: T }) {
  return <article className={'hl-talk-item' + (article.cover ? ' hl-talk-item-cover' : '')}>
    {article.cover && <a className="hl-talk-thumb" href={talkHref(article.id)} tabIndex={-1} aria-hidden="true"><img src={article.cover} alt="" loading="lazy" width={1200} height={630} /></a>}
    <BoardLabel id={article.board} t={t} />
    <h3><a href={talkHref(article.id)}>{t(article.titleZh, article.titleEn)}</a></h3>
    <p>{t(article.answerZh, article.answerEn)}</p>
    <a className="hl-talk-read" href={talkHref(article.id)} aria-label={t('读全文：' + article.titleZh, 'Read: ' + article.titleEn)}>{t('读全文', 'Read')}</a>
  </article>;
}

function NewsItem({ item, t, lang }: { item: News; t: T; lang: string }) {
  // News copy already names places the way it should read, so skip the automatic bilingual place names.
  const text = (zh: string, en: string) => (lang === 'en' ? en : zh);
  return <li id={'news-' + item.id} className="hl-talk-news-item">
    <div className="hl-talk-news-meta"><TopicTags topics={item.topics} t={t} /><time dateTime={item.date}>{formatTalkDate(item.date, lang)}</time></div>
    <h3>{text(item.titleZh, item.titleEn)}</h3>
    <p>{text(item.bodyZh, item.bodyEn)}</p>
    <p className="hl-talk-take"><strong>{t('唠一句', 'Our take')}</strong>{text(item.takeZh, item.takeEn)}</p>
    <a className="hl-talk-source-link" href={item.url} target="_blank" rel="noopener noreferrer">{t('来源：', 'Source: ')}{item.source} ↗</a>
  </li>;
}


/** Big cover cards for featured long reads: the homepage banner and the top of /talk/. */
function FeatureCard({ article, t, lead }: { article: Article; t: T; lead?: boolean }) {
  const lang = uiLang(t);
  // Titles already name places the way they should read, so skip t()'s automatic bilingual place names.
  const text = (zh: string, en: string) => (lang === 'en' ? en : zh);
  const stats = (lang === 'en' ? article.statsEn : article.statsZh) || [];
  return <article className={'hl-feature' + (lead ? ' hl-feature-lead' : '')} data-feature={article.id}>
    <a className="hl-feature-media" href={talkHref(article.id)} tabIndex={-1} aria-hidden="true">
      {article.cover && <img src={article.cover} alt="" width={1200} height={630} loading={lead ? 'eager' : 'lazy'} />}
    </a>
    <div className="hl-feature-body">
      <p className="hl-feature-kicker"><span>{article.featured ? t('专题', 'Feature') : t('新文章', 'New')}</span>{text(article.kickerZh || '', article.kickerEn || '')}</p>
      <h3><a href={talkHref(article.id)}>{text(article.titleZh, article.titleEn)}</a></h3>
      <p className="hl-feature-answer">{text(article.answerZh, article.answerEn)}</p>
      {stats.length > 0 && <dl className="hl-feature-stats">{stats.map(([label, value, note]) => <div key={label}><dt>{label}</dt><dd><strong>{value}</strong><span>{note}</span></dd></div>)}</dl>}
      <a className="hl-feature-cta" href={talkHref(article.id)}>{t('读全文', 'Read the guide')}<span aria-hidden="true"> →</span></a>
    </div>
  </article>;
}

// Drawn panel for an article without a photo: colours by slide order, decorative only.
const POSTERS = [
  ['linear-gradient(135deg, #1A3C2E 0%, #2C5C47 100%)', '#F4C47C'],
  ['linear-gradient(135deg, #163047 0%, #244B6E 100%)', '#F6D365'],
  ['linear-gradient(135deg, #9A5518 0%, #D9822B 100%)', '#FFFBEB'],
  ['linear-gradient(135deg, #7C2D12 0%, #B14624 100%)', '#FDE68A'],
  ['linear-gradient(135deg, #1E4E5A 0%, #2E6F7D 100%)', '#BAE6FD'],
];

// Icons for the numbered tabs; an article not listed here gets the newspaper.
const TALK_ICONS: Record<string, typeof Bus> = {
  'hamilton-student-start-2027': GraduationCap, 'hamilton-rent-by-suburb': House, 'nz-student-part-time-work': Briefcase, 'convert-overseas-driver-licence-nz': Car,
  'hamilton-swimming-pools': Waves, 'hamilton-libraries-free': LibraryBig, 'hamilton-second-hand-shops': Armchair, 'hamilton-student-discounts-2027': PiggyBank, 'hamilton-student-transport': Bus,
  'hamilton-student-dates-2027': GraduationCap, 'nz-rental-scams-students': House, 'hamilton-student-groceries': ShoppingBasket, 'nz-student-first-job': Briefcase, 'nz-student-buy-car-wof': Car, 'hamilton-hot-springs-lakes': Waves, 'hamilton-events-feb-mar-2027': MapPin,
  'hamilton-early-learning-guide': Baby, 'hamilton-primary-intermediate-guide': School, 'hamilton-high-schools-2025': School,
};
const talkIcon = (id: string) => TALK_ICONS[id] || Newspaper;

// Chinese titles wrap after \uFF1A or \uFF0C rather than in the middle of a word.
const phrases = (title: string) => (title.match(/[^\uFF1A\uFF0C]+[\uFF1A\uFF0C]?/g) || [title]).map((part, i) => <span key={i}>{part}</span>);

function BannerSlide({ article, t, i }: { article: Article; t: T; i: number }) {
  const lang = uiLang(t);
  const text = (zh: string, en: string) => (lang === 'en' ? en : zh);
  const stats = (lang === 'en' ? article.statsEn : article.statsZh) || [];
  const photo = TALK_PHOTOS[article.id];
  const [bg, accent] = POSTERS[i % POSTERS.length];
  const Icon = talkIcon(article.id);
  return <article className="hl-tt-card" data-feature={article.id}>
    <div className="hl-tt-body">
      <h3 className="hl-tt-title"><a href={talkHref(article.id)}>{phrases(text(article.titleZh, article.titleEn))}</a></h3>
      <p className="hl-tt-excerpt">{text(article.answerZh, article.answerEn)}</p>
      {stats.length > 0 && <dl className="hl-tt-stats">{stats.map(([label, value, note]) => <div key={label}><dt>{label}</dt><dd><strong>{value}</strong><span>{note}</span></dd></div>)}</dl>}
      <div className="hl-tt-foot"><span className="hl-tt-cta" aria-hidden="true">{t('读全文', 'Read')}<span>→</span></span><time className="hl-tt-date" dateTime={article.published}>{formatTalkDate(article.published, lang)}</time></div>
    </div>
    <div className="hl-tt-media" aria-hidden="true" style={photo ? undefined : { background: bg, color: accent }}>
      {photo ? <img src={'/photos/' + photo.file} alt="" loading="lazy" style={{ objectPosition: photo.position }} /> : <Icon />}
    </div>
  </article>;
}

const ROTATE_MS = 5000;

/** While a season runs (留学生专题), the homepage puts the banner above the price comparison (Frank 2026-12-25). */
export const talkSeasonOn = () => !!bannerSeason(DATA);

/** Credits for the photos the homepage banner is showing (site footer). */
export const talkBannerCredits = () => talkPhotoCredits((bannerArticles(DATA, Date.now()) as Article[]).map(article => article.id));

/** Homepage banner (Frank's design, 2026-12-25): numbered tabs over one large card, words left and photo right, up to five articles.
 *  It rotates every 5 s. It pauses on hover, focus or touch, and when the reader presses pause, and stays still for people who
 *  ask for reduced motion. The tab on show fills as its time runs out; tabs jump straight to an article. */
export function TalkFeatureBanner({ t, now }: { t: T; now?: number }) {
  const items = bannerArticles(DATA, now ?? Date.now()) as Article[];
  const season = bannerSeason(DATA, now ?? Date.now());
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [still, setStill] = useState(false);
  const [hidden, setHidden] = useState(false);
  const touchX = useRef<number | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const count = items.length;
  // Phones scroll the tabs sideways: keep the one on show in view without moving the page.
  useEffect(() => {
    const box = rail.current, tab = box?.children[index] as HTMLElement | undefined;
    if (box && tab && box.scrollWidth > box.clientWidth) box.scrollTo({ left: tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  }, [index, still]);
  useEffect(() => {
    const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (!mq) return;
    const sync = () => setStill(mq.matches);
    sync(); mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);
  useEffect(() => {
    if (count < 2 || paused || stopped || still || hidden) return;
    const id = window.setTimeout(() => setIndex(i => (i + 1) % count), ROTATE_MS);
    return () => window.clearTimeout(id);
  }, [index, count, paused, stopped, still, hidden]);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  if (!count) return null;
  const go = (next: number) => setIndex((next + count) % count);
  const lang = uiLang(t);
  const moving = count > 1 && !paused && !stopped && !still;
  return <section className="sb-container hl-tt" aria-roledescription={count > 1 ? t('轮播', 'carousel') : undefined} aria-label={season ? t(season.zh, season.en) : t('屯里二三事', 'Tron Talk')} data-testid="talk-feature"
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    onFocus={() => setPaused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false); }}>
    <div className="hl-tt-head">
      <h2>{season ? t(season.zh, season.en) : t('屯里二三事', 'Tron Talk')}</h2>
      <div className="hl-tt-head-r">
        {count > 1 && <div className={'hl-tt-ctrl' + (still ? ' is-still' : '')}>
          <button type="button" className="hl-tt-step" aria-label={t('上一篇', 'Previous article')} onClick={() => go(index - 1)}><ChevronLeft aria-hidden="true" /></button>
          {!still && <button type="button" aria-label={stopped ? t('继续轮播', 'Resume') : t('暂停轮播', 'Pause')} aria-pressed={stopped} onClick={() => setStopped(s => !s)}>{stopped ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>}
          <button type="button" className="hl-tt-step" aria-label={t('下一篇', 'Next article')} onClick={() => go(index + 1)}><ChevronRight aria-hidden="true" /></button>
        </div>}
        <a className="hl-tt-more" href={talkHref(season?.id)}>{season ? t('进入专题', 'Open the guide') : t('更多文章', 'More articles')}<span aria-hidden="true">→</span></a>
      </div>
    </div>
    {count > 1 && <div ref={rail} className="hl-tt-rail" role="tablist" aria-label={t('选择文章', 'Choose an article')}>
      {items.map((article, i) => {
        const Icon = talkIcon(article.id);
        return <button type="button" role="tab" key={article.id} aria-selected={i === index} className="hl-tt-tab" onClick={() => go(i)}>
          <span className="hl-tt-num">{String(i + 1).padStart(2, '0')}</span><Icon aria-hidden="true" />
          <span className="hl-tt-name">{lang === 'en' ? article.kickerEn || article.titleEn : article.kickerZh || article.titleZh}</span>
          {i === index && moving && <i key={index} className="hl-tt-fill" aria-hidden="true" style={{ animationDuration: ROTATE_MS + 'ms' }} />}
        </button>;
      })}
    </div>}
    <div className="hl-rotator-viewport hl-tt-viewport"
      onTouchStart={e => { touchX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={e => { const start = touchX.current; touchX.current = null; if (start === null) return; const dx = e.changedTouches[0].clientX - start; if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1)); }}>
      <div className="hl-rotator-track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {items.map((article, i) => <div key={article.id} className="hl-rotator-slide" role="group" aria-roledescription={t('幻灯片', 'slide')} aria-label={`${i + 1} / ${count}`} aria-hidden={i !== index} {...(i !== index ? { inert: '' } : {})}>
          <BannerSlide article={article} t={t} i={i} />
        </div>)}
      </div>
    </div>
  </section>;
}

/** 最新文章 (Frank 2026-12-28): a row of article cards under 留学生专题 that moves one card every 5 s. A native scroller, so it
 *  also swipes; it waits on hover, focus or touch, has a pause button, and stays still for people who ask for reduced motion. */
export function TalkLatestRow({ t, now }: { t: T; now?: number }) {
  const items = seasonLatest(DATA, now ?? Date.now()) as Article[];
  const row = useRef<HTMLDivElement>(null);
  const waiting = useRef(false);
  const [stopped, setStopped] = useState(false);
  const count = items.length;
  const lang = uiLang(t);
  const step = (dir: number) => {
    const box = row.current, card = box?.firstElementChild as HTMLElement | null;
    if (!box || !card) return;
    const size = card.offsetWidth + (parseFloat(getComputedStyle(box).columnGap) || 0), end = box.scrollWidth - box.clientWidth;
    const left = dir > 0 ? (box.scrollLeft >= end - 4 ? 0 : box.scrollLeft + size) : (box.scrollLeft <= 4 ? end : box.scrollLeft - size);
    box.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  useEffect(() => {
    if (count < 2 || stopped || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => { if (!waiting.current && !document.hidden) step(1); }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [count, stopped]);
  if (!count) return null;
  return <section className="sb-container hl-tt hl-tl" aria-label={t('最新文章', 'Latest articles')} data-testid="talk-latest"
    onMouseEnter={() => { waiting.current = true; }} onMouseLeave={() => { waiting.current = false; }}
    onTouchStart={() => { waiting.current = true; }} onTouchEnd={() => { waiting.current = false; }}
    onFocus={() => { waiting.current = true; }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) waiting.current = false; }}>
    <div className="hl-tt-head">
      <h2>{t('最新文章', 'Latest articles')}</h2>
      <div className="hl-tt-head-r">
        {count > 1 && <div className="hl-tt-ctrl">
          <button type="button" className="hl-tt-step" aria-label={t('往前滚', 'Scroll back')} onClick={() => step(-1)}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label={stopped ? t('继续滚动', 'Resume') : t('暂停滚动', 'Pause')} aria-pressed={stopped} onClick={() => setStopped(s => !s)}>{stopped ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>
          <button type="button" className="hl-tt-step" aria-label={t('往后滚', 'Scroll on')} onClick={() => step(1)}><ChevronRight aria-hidden="true" /></button>
        </div>}
        <a className="hl-tt-more" href={talkHref()}>{t('全部文章', 'All articles')}<span aria-hidden="true">→</span></a>
      </div>
    </div>
    <div ref={row} className="hl-tl-row">
      {items.map(article => <a key={article.id} className="hl-tl-card" href={talkHref(article.id)}>
        <img src={article.cover} alt="" width="1200" height="630" loading="lazy" />
        <strong>{lang === 'en' ? article.titleEn : article.titleZh}</strong>
        <time dateTime={article.published}>{formatTalkDate(article.published, lang)}</time>
      </a>)}
    </div>
  </section>;
}

function Crumb({ t, title }: { t: T; title?: string }) {
  return <div className="hl-news-crumb"><a href="/">{t('首页', 'Home')}</a><span>/</span><a href="/living/">{t('本地生活', 'Local Living')}</a><span>/</span>{title ? <><a href={talkHref()}>{t('屯里二三事', 'Tron Talk')}</a><span>/</span><span>{title}</span></> : <span>{t('屯里二三事', 'Tron Talk')}</span>}</div>;
}

function TalkIndex({ t, now }: { t: T; now: number }) {
  const topic = 'all'; // topic chips removed (Frank 2026-12-10)
  const lang = uiLang(t);
  const news = (activeNews(DATA, now) as News[]).filter(item => hasTopic(item, topic));
  const featured = (featuredArticles(DATA, now) as Article[]).filter(item => hasTopic(item, topic));
  const featuredIds = new Set(featured.map(item => item.id));
  const articles = (activeArticles(DATA, now) as Article[]).filter(item => hasTopic(item, topic) && !featuredIds.has(item.id));
  return <section className="hl-news-page hl-talk-page" aria-labelledby="hl-talk-title" data-testid="talk-index">
    <div className="sb-container"><div className="hl-brief-card hl-news-card">
      <Crumb t={t} />
      <h1 id="hl-talk-title" className="hl-news-title" tabIndex={-1}>{t('屯里二三事', 'Tron Talk')}</h1>
      <p className="hl-talk-slogan">{t('屯里大事小事，给你唠明白。本地专题、实用攻略和省钱心得，一篇讲清一件事。', 'Big and small news from The Tron, made clear. Local guides, practical how-tos and money-saving notes, one topic at a time.')}</p>
      <Shout alerts={activeAlerts(DATA, now) as Alert[]} t={t} />
      {featured.length > 0 && <section className="hl-talk-section hl-talk-featured" aria-labelledby="talk-featured">
        <div className="hl-talk-section-head"><h2 id="talk-featured">{t('本期专题', 'Featured')}</h2><p>{t('数据整理好了，拿去就能用', 'The numbers, sorted for you')}</p></div>
        <div className={'hl-feature-grid hl-feature-n' + featured.length}>{featured.map((article, index) => <FeatureCard key={article.id} article={article} t={t} lead={index === 0} />)}</div>
      </section>}
      {articles.length > 0 && <section className="hl-talk-section hl-talk-all" aria-labelledby="talk-articles">
        <div className="hl-talk-section-head"><h2 id="talk-articles">{t('全部文章', 'All articles')}</h2><p>{t('新的在前', 'Newest first')}</p></div>
        <div className="hl-talk-grid">{articles.map(article => <ArticleCard key={article.id} article={article} t={t} />)}</div>
      </section>}
      {news.length > 0 && <section className="hl-talk-section" aria-labelledby="talk-news">
        <div className="hl-talk-section-head"><h2 id="talk-news">{t('屯里这阵子', 'Lately in The Tron')}</h2><p>{t('发生了什么，跟你有啥关系', 'What happened, and why it matters to you')}</p></div>
        <ul className="hl-talk-news">{news.map(item => <NewsItem key={item.id} item={item} t={t} lang={lang} />)}</ul>
      </section>}
      {!news.length && !articles.length && !featured.length && <p className="hl-talk-soon">{t('这事还在打听，下一篇很快来。', 'Still asking around. Next one soon.')}</p>}
    </div></div>
  </section>;
}

function PromptCard({ prompt, t }: { prompt: PromptBlock; t: T }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt.text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch { setCopied(false); }
  }
  return <div className="hl-talk-prompt">
    <div className="hl-talk-prompt-head"><strong>{t(prompt.titleZh, prompt.titleEn)}</strong><button type="button" onClick={copy}>{copied ? t('已复制', 'Copied') : t('复制', 'Copy')}</button></div>
    <pre tabIndex={0}><code>{prompt.text}</code></pre>
  </div>;
}

// Pictures for season-guide cards: an article's own cover, a site photo, or an icon for the tools.
const GUIDE_PHOTOS: Record<string, string> = { '/living/dining/': 'food-dumpling-house-grey-street.webp', '/living/places/': 'hamilton-gardens.webp', '/whatson/picks/': 'band-market.webp' };
const GUIDE_ICONS: Record<string, typeof Bus> = { '/tools/checklist/': CheckSquare, '/travel/auckland/': Plane, '/tools/lookup/': MapPin, '/tools/bus/': Bus, '/living/grocers/': ShoppingBasket, '/tools/units/': Bed, '/tools/pay/': Calculator, '/tools/urgent/': HeartPulse };
function guideMedia(href: string) {
  const cover = (DATA.articles as Article[]).find(item => talkHref(item.id) === href)?.cover;
  const src = cover || (GUIDE_PHOTOS[href] && './photos/' + GUIDE_PHOTOS[href]);
  if (src) return <img src={src} alt="" loading="lazy" />;
  const Icon = GUIDE_ICONS[href] || MapPin;
  return <div className="hl-spot-fallback"><Icon aria-hidden="true" /></div>;
}

function LongArticle({ article, t, now }: { article: Article; t: T; now: number }) {
  const lang = uiLang(t);
  const text = (zh: string, en: string) => (lang === 'en' ? en : zh);
  const body = releasedLinks(LONG_BODIES[article.id], DATA, now);
  const guide = guideFor(article, DATA, LONG_BODIES, now) as Article | undefined;
  const tl = (article as Article & { tableLabels?: { searchZh: string; searchEn: string; noteZh: string; noteEn: string; unitZh: string; emptyZh: string; emptyEn: string; quick?: { zh: string; en: string; col: string; is?: string; not?: string; has?: boolean }[] } }).tableLabels;
  const journey = article.id === 'hamilton-student-start-2027';
  return <section className="hl-news-page hl-talk-page" aria-labelledby="hl-talk-title" data-testid="talk-article">
    {journey && <StudentJourney t={t} />}
    <div className="sb-container"><article className="hl-brief-card hl-news-card hl-talk-article hl-talk-long">
      <Crumb t={t} title={t(boardOf(article.board).zh, boardOf(article.board).en)} />
      {article.cover && !journey && <figure className="hl-talk-cover"><img src={article.cover} alt={text(article.coverAltZh || article.titleZh, article.coverAltEn || article.titleEn)} width={1200} height={630} /></figure>}
      {!journey && <div className="hl-talk-article-labels"><span className="hl-feature-kicker"><span>{t('专题', 'Feature')}</span></span><BoardLabel id={article.board} t={t} /><TopicTags topics={article.topics} t={t} /></div>}
      <h1 id="hl-talk-title" className="hl-news-title" tabIndex={-1}>{text(article.titleZh, article.titleEn)}</h1>
      <p className="hl-talk-meta">{t('发布于 ', 'Published ')}{formatTalkDate(article.published, lang)}{article.updated && <>{t(' · 更新于 ', ' · Updated ')}{formatTalkDate(article.updated, lang)}</>}{!journey && <>{t(' · 数据核对于 ', ' · Data checked ')}{formatTalkDate(article.checked, lang)}</>}</p>
      {!isCurrent(article.validUntil, now) && <p className="hl-talk-expired" role="status">{t('这篇已过有效期，数据可能更新了，请以官方信息为准。', 'This article has passed its review date. Check official sources.')}</p>}
      {lang === 'en' && <p className="hl-talk-note" lang="en">This guide is written in Chinese. The summary below is in English{article.topics.includes('kids') ? '; the tables use school names as they appear in official records' : ''}.</p>}
      <div className="hl-talk-answer">{!journey && <strong>{t('一句话', 'In short')}</strong>}<p>{text(article.answerZh, article.answerEn)}</p></div>
      <div lang="zh-CN" className={journey ? 'jr-body' : undefined}>{journey && <span className="jr-rail" aria-hidden="true"><i /></span>}<LongRead source={body} cardMedia={article.layout === 'hub' ? guideMedia : undefined} labels={{
        table: t('数据表，可左右滑动', 'Data table, scrolls sideways'),
        search: tl ? t(tl.searchZh, tl.searchEn) : t('搜学校名', 'Search schools'),
        all: t('全部', 'All'),
        note: tl ? t(tl.noteZh, tl.noteEn) : t('点表头可以排序，再点反向，第三次恢复默认顺序。这不是官方排名，数字请结合学生背景（EQI）等因素看。', 'Tap a column heading to sort; tap again to reverse, a third time to reset. This is not an official ranking: read the numbers alongside each school\'s context, such as its Equity Index.'),
        shown: (n: number, total: number) => t(`显示 ${n} / ${total} ${tl ? tl.unitZh : '所'}`, `Showing ${n} of ${total}`),
        sortBy: (name: string) => t('按' + name + '排序', 'Sort by ' + name),
        empty: tl ? t(tl.emptyZh, tl.emptyEn) : t('没有符合条件的学校', 'No schools match'),
        show: t('看哪一项', 'Compare'), details: t('展开详情', 'Show details'),
        quick: tl?.quick?.map(q => ({ label: t(q.zh, q.en), col: q.col, is: q.is, not: q.not, has: q.has })),
        quickLabel: t('快捷筛选', 'Quick filters'), reset: t('重置', 'Reset'),
        viewLabel: t('显示方式', 'View'), viewTable: t('表格', 'Table'), viewCards: t('卡片', 'Cards'),
      }} /></div>
      {guide && <a className="hl-talk-cta" href={talkHref(guide.id)}>{text('留学生开学季：吃住行、打工、驾照，按顺序看', 'New student guide: everything in order')}</a>}
      {article.followUp && (() => {
        const follow = article.followUp;
        const group = !!follow.groupQr && isCurrent(follow.groupQrUntil, now);
        return <aside className="hl-follow" aria-label={text(follow.titleZh, follow.titleEn)} data-testid="talk-follow" data-follow={group ? 'group' : 'personal'}>
        <img src={group ? follow.groupQr : './brand/wechat-qr.jpg'} width={132} height={132} loading="lazy" alt={group ? t('Hamilton Local 微信群二维码', 'Hamilton Local WeChat group QR code') : t('Hamilton Local 微信二维码', 'Hamilton Local WeChat QR code')} />
        <div>
          <strong>{text(follow.titleZh, follow.titleEn)}</strong>
          <p>{group ? text(follow.groupTextZh || follow.textZh, follow.groupTextEn || follow.textEn) : text(follow.textZh, follow.textEn)}</p>
          {follow.articleId && <a className="hl-follow-link" href={talkHref(follow.articleId)}>{text(follow.linkZh || '读全文', follow.linkEn || 'Read the guide')}<span aria-hidden="true"> →</span></a>}
          <small>{text(follow.hintZh, follow.hintEn)}</small>
        </div>
      </aside>;
      })()}
      <RelatedTools id={article.id} t={t} />
      <footer className="hl-talk-source">
        <p>{t('核对于 ', 'Checked ')}{formatTalkDate(article.checked, lang)}{t(' · 有效期至 ', ' · Valid until ')}{formatTalkDate(article.validUntil, lang)}</p>
        <p>{t('来源：', 'Sources: ')}{article.sources.map((source, index) => <React.Fragment key={source.url}>{index > 0 && ' · '}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a></React.Fragment>)}</p>
      </footer>
      <a className="hl-brief-more hl-talk-back" href={talkHref()}>{t('回屯里', 'Back to Tron Talk')}</a>
    </article></div>
  </section>;
}

function TalkArticle({ article, t, now }: { article: Article; t: T; now: number }) {
  const lang = uiLang(t);
  const title = t(article.titleZh, article.titleEn);
  const facts = lang === 'en' ? article.factsEn : article.factsZh;
  const actions = lang === 'en' ? article.actionsEn : article.actionsZh;
  return <section className="hl-news-page hl-talk-page" aria-labelledby="hl-talk-title" data-testid="talk-article">
    <div className="sb-container"><article className="hl-brief-card hl-news-card hl-talk-article">
      <Crumb t={t} title={t(boardOf(article.board).zh, boardOf(article.board).en)} />
      <div className="hl-talk-article-labels"><BoardLabel id={article.board} t={t} /><TopicTags topics={article.topics} t={t} /></div>
      <h1 id="hl-talk-title" className="hl-news-title" tabIndex={-1}>{title}</h1>
      {!isCurrent(article.validUntil, now) && <p className="hl-talk-expired" role="status">{t('这篇已过有效期，内容可能变了，请以官方信息为准。', 'This article has passed its review date. Check official sources.')}</p>}
      <div className="hl-talk-answer"><strong>{t('一句话', 'In short')}</strong><p>{t(article.answerZh, article.answerEn)}</p></div>
      <h2>{t('跟谁有关', 'Who this affects')}</h2>
      <p>{t(article.whoZh, article.whoEn)}</p>
      {article.noteZh && <p className="hl-talk-note">{t(article.noteZh, article.noteEn || article.noteZh)}</p>}
      <h2>{t(article.factsTitleZh || '具体情况', article.factsTitleEn || 'The details')}</h2>
      <ul>{facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
      <h2>{t(article.actionsTitleZh || '你要做什么', article.actionsTitleEn || 'What to do')}</h2>
      <ol>{actions.map(action => <li key={action}>{action}</li>)}</ol>
      {article.prompts && <><h2>{t('直接复制去用', 'Copy and use')}</h2><div className="hl-talk-prompts">{article.prompts.map(prompt => <PromptCard key={prompt.titleEn} prompt={prompt} t={t} />)}</div></>}
      {article.cta && <a className="hl-talk-cta" href={article.cta.href} {...linkProps(article.cta.href)}>{t(article.cta.zh, article.cta.en)}</a>}
      <RelatedTools id={article.id} t={t} />
      <footer className="hl-talk-source">
        <p>{t('核对于 ', 'Checked ')}{formatTalkDate(article.checked, lang)}{t(' · 有效期至 ', ' · Valid until ')}{formatTalkDate(article.validUntil, lang)}</p>
        <p>{t('来源：', 'Sources: ')}{article.sources.map((source, index) => <React.Fragment key={source.url}>{index > 0 && ' · '}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a></React.Fragment>)}</p>
      </footer>
      <a className="hl-brief-more hl-talk-back" href={talkHref()}>{t('回屯里', 'Back to Tron Talk')}</a>
    </article></div>
  </section>;
}


function RelatedTools({ id, t }: { id: string; t: T }) {
  const links = (TALK_TOOL_LINKS as Record<string, { href: string; zh: string; en: string }[]>)[id];
  if (!links?.length) return null;
  return <p className="hl-talk-note"><strong>{t('相关实用工具：', 'Related tools: ')}</strong>{links.map((item, i) => <React.Fragment key={item.href}>{i > 0 && ' · '}<a href={item.href}>{t(item.zh, item.en)}</a></React.Fragment>)}</p>;
}

function TalkMissing({ t }: { t: T }) {
  return <section className="hl-news-page hl-talk-page" aria-labelledby="hl-talk-title" data-testid="talk-missing">
    <div className="sb-container"><div className="hl-brief-card hl-news-card">
      <Crumb t={t} />
      <h1 id="hl-talk-title" className="hl-news-title" tabIndex={-1}>{t('这事已经翻篇了', 'This one has moved on')}</h1>
      <a className="hl-brief-more hl-talk-back" href={talkHref()}>{t('回屯里', 'Back to Tron Talk')}</a>
    </div></div>
  </section>;
}

export function RiverTalkPage({ t, now, pathname }: { t: T; now?: number; pathname?: string }) {
  const path = pathname ?? (typeof location === 'undefined' ? '/talk/' : location.pathname);
  const id = talkIdFromPath(path);
  const clock = now ?? Date.now();
  useEffect(() => {
    if (!location.hash.startsWith('#news-')) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    // Wait until the route change has finished its own scroll reset.
    const timer = window.setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' }), 80);
    return () => window.clearTimeout(timer);
  }, [id]);
  if (!id) return <TalkIndex t={t} now={clock} />;
  const article = (DATA.articles as Article[]).find(entry => entry.id === id && isReleased(entry, clock));
  if (!article) return <TalkMissing t={t} />;
  return article.format === 'long' ? <LongArticle article={article} t={t} now={clock} /> : <TalkArticle article={article} t={t} now={clock} />;
}
