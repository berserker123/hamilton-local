/** Which language a visitor sees first (Frank 2026-12-19). In order:
 *  1. ?lang=en or ?lang=zh in the link (the Waikato Hex Map sends its readers back this way);
 *     then an /en/ address (2026-12-27), which always opens in English;
 *  2. what this browser saw or chose before (hl-lang), so earlier visitors keep what they had;
 *  3. search engines and link previews: Chinese, the language of the static pages;
 *  4. the browser: Chinese if Chinese is anywhere in its language list, else English.
 *  `offer` is true when English was only a guess: the page then offers 中文 (many Chinese readers keep an English phone).
 *  An /en/ link opened by a Chinese reader makes the same offer, and leaves their saved choice alone (`keepSaved`). */
const ROBOT = /bot|google-|googleother|crawl|spider|slurp|preview|facebookexternalhit|lighthouse/i;

export function pickLang({ pathname = '/', search = '', stored = null, languages = [], userAgent = '' } = {}) {
  const asked = new URLSearchParams(search).get('lang');
  if (asked === 'en' || asked === 'zh') return { lang: asked, offer: false };
  if (isEnglishPath(pathname)) {
    const readsChinese = stored ? stored === 'zh' : languages.some(l => /^zh\b/i.test(l));
    return { lang: 'en', offer: readsChinese, keepSaved: readsChinese };
  }
  if (stored === 'en' || stored === 'zh') return { lang: stored, offer: false };
  if (ROBOT.test(userAgent) || !languages.length) return { lang: 'zh', offer: false };
  return languages.some(l => /^zh\b/i.test(l)) ? { lang: 'zh', offer: false } : { lang: 'en', offer: true };
}

/** English pages have their own address under /en/ so search engines can list both languages (Frank 2026-12-27).
 *  Which pages have one is decided in site-routes.mjs (`hasEnglish`); a page without one keeps a single address. */
const isEnglishPath = pathname => /^\/en(\/|$)/.test(pathname);
export const stripEnglish = pathname => isEnglishPath(pathname) ? pathname.slice(3) || '/' : pathname;

const englishPaths = new Set();
export const registerEnglishPaths = paths => { for (const path of paths) englishPaths.add(path); };

/** The language the app is showing now; links built by href() and talkHref() follow it. */
let siteLang = 'zh';
export const setSiteLang = lang => { siteLang = lang === 'en' ? 'en' : 'zh'; };

/** The address of a page in a language. Takes a path with or without /en/, keeps any query and hash. */
export function localPath(url, lang = siteLang) {
  const [, pathname, rest] = /^([^?#]*)(.*)$/s.exec(url);
  const path = stripEnglish(pathname);
  return (lang === 'en' && englishPaths.has(path) ? '/en' + path : path) + rest;
}
