/** Which language a visitor sees first (Frank 2026-12-19). In order:
 *  1. ?lang=en or ?lang=zh in the link (the Waikato Hex Map sends its readers back this way);
 *  2. /en/... standalone English routes always open in English;
 *  3. what this browser saw or chose before (hl-lang), so earlier visitors keep what they had;
 *  4. search engines and link previews: Chinese, the language of the static pages;
 *  5. the browser: Chinese if Chinese is anywhere in its language list, else English.
 *  `offer` is true when English was only a guess: the page then offers 中文 (many Chinese readers keep an English phone). */
const ROBOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|lighthouse/i;

export function pickLang({ pathname = '/', search = '', stored = null, languages = [], userAgent = '' } = {}) {
  const asked = new URLSearchParams(search).get('lang');
  if (asked === 'en' || asked === 'zh') return { lang: asked, offer: false };
  if (pathname === '/en' || pathname.startsWith('/en/')) return { lang: 'en', offer: false };
  if (stored === 'en' || stored === 'zh') return { lang: stored, offer: false };
  if (ROBOT.test(userAgent) || !languages.length) return { lang: 'zh', offer: false };
  return languages.some(l => /^zh\b/i.test(l)) ? { lang: 'zh', offer: false } : { lang: 'en', offer: true };
}
