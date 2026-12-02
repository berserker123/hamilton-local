// GoSplit partnership (trial). Every GoSplit link on the site goes through GOSPLIT_GO_PATH,
// a static page that loads Cloudflare Web Analytics before it redirects, so clicks are counted.
// Placeholders below are listed in the handover; replace them once GoSplit confirms.

/** Hamilton Local invite code, from the QR code GoSplit sent (2026-12-01). */
export const GOSPLIT_INVITE_CODE = 'Dq2mhT';
/** Query parameter GoSplit reads the invite code from (as in their QR link). */
export const GOSPLIT_INVITE_PARAM = 'inviteCode';
/**
 * GoSplit's web app. Their invite QR points here (app.gosplit.co.nz/h5/?inviteCode=…);
 * it works in any browser, so with an invite code every visitor goes here instead of an app store.
 */
export const GOSPLIT_H5_URL = 'https://app.gosplit.co.nz/h5/';
/** App Store listing (iPhone). Use GoSplit's own landing page instead if they provide one. */
export const GOSPLIT_IOS_URL = 'https://apps.apple.com/app/id6748665451';
/** Google Play listing, as linked from GoSplit's own site (gosplit.co.nz, checked 2026-12-01). */
export const GOSPLIT_ANDROID_URL = 'https://play.google.com/store/apps/details?id=com.rykj.xxlsfc';
/** GoSplit's official website. */
export const GOSPLIT_SITE_URL = 'https://gosplit.co.nz/';
export const GOSPLIT_GO_PATH = '/go/gosplit/';
export const GOSPLIT_REF = 'hamiltonlocal';
/**
 * Extra counted links shown in the GoSplit card (Frank 2026-12-02): official site and the two app stores.
 * Each is its own static page under /go/gosplit/, so Cloudflare counts them separately.
 * These do not carry the invite code: only the main button (the web app) does.
 */
export const GOSPLIT_EXTRA = {
  site: { path: GOSPLIT_GO_PATH + 'site/', url: GOSPLIT_SITE_URL },
  ios: { path: GOSPLIT_GO_PATH + 'ios/', url: GOSPLIT_IOS_URL },
  android: { path: GOSPLIT_GO_PATH + 'android/', url: GOSPLIT_ANDROID_URL },
};

export const hasInviteCode = () => GOSPLIT_INVITE_CODE !== 'GOSPLIT_INVITE_CODE' && GOSPLIT_INVITE_CODE.trim() !== '';

/** Destination with the source tag (and the invite code once it is real). */
export function gosplitTarget(base = hasInviteCode() ? GOSPLIT_H5_URL : GOSPLIT_IOS_URL) {
  const url = new URL(base);
  url.searchParams.set('ref', GOSPLIT_REF);
  if (hasInviteCode()) url.searchParams.set(GOSPLIT_INVITE_PARAM, GOSPLIT_INVITE_CODE);
  return url.href;
}

const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

/**
 * The /go/gosplit/ page. Static on purpose (not an SPA route): a full page load
 * records one Cloudflare page view, then the visitor is sent on.
 * A server-side 301/302 would skip the analytics script, so it is not used.
 */
export function renderGoPage(template, extra = '') {
  // Main page: with an invite code everyone goes to the web app (the code only travels that way);
  // without one, iPhone gets the App Store and Android gets Google Play.
  // Extra pages (site / ios / android) go to that one place, tagged with ref only.
  let ios, android;
  if (extra) {
    if (!GOSPLIT_EXTRA[extra]) throw new Error('Unknown GoSplit link: ' + extra);
    const url = new URL(GOSPLIT_EXTRA[extra].url);
    url.searchParams.set('ref', GOSPLIT_REF);
    ios = url.href; android = '';
  } else {
    ios = gosplitTarget();
    android = !hasInviteCode() && GOSPLIT_ANDROID_URL ? gosplitTarget(GOSPLIT_ANDROID_URL) : '';
  }
  // Reuse the site's own analytics snippet so the token stays in one place (index.html).
  const beacon = template.match(/<!-- Cloudflare Web Analytics[\s\S]*?<!-- End Cloudflare Web Analytics -->/)?.[0];
  if (!beacon) throw new Error('Cloudflare Web Analytics snippet not found in index.html');
  const redirect = `<script>(function(){var ios=${JSON.stringify(ios)},android=${JSON.stringify(android)};var dest=android&&/Android/i.test(navigator.userAgent)?android:ios;var link=document.getElementById('go-link');if(link)link.href=dest;var gone=false;function go(){if(gone)return;gone=true;location.replace(dest);}
// Give the analytics beacon time to report the view, then leave. The timer is a cap, not a wait for user action.
if(document.readyState==='complete')setTimeout(go,900);else window.addEventListener('load',function(){setTimeout(go,900);});setTimeout(go,2500);})();</script>`;
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>正在跳转到 GoSplit · Hamilton Local</title>
<meta http-equiv="refresh" content="4;url=${esc(ios)}">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#E6DFD5" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1e1d1a" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Hamilton Local">
<script>(function(){try{var s=localStorage.getItem('hl-theme');var t=s==='day'||s==='night'?s:(matchMedia('(prefers-color-scheme: dark)').matches?'night':'day');document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','day');}})();</script>
<style>
:root{--bg:#E6DFD5;--ink:#2A211B;--muted:#66574A;--clay:#A3461E;--card:#EFEAE2;--line:#C9BBA9}
html[data-theme="night"]{--bg:#1e1d1a;--ink:#f3efe6;--muted:#d4cdc3;--clay:#e6cfa0;--card:#2a2824;--line:rgba(255,255,255,.18)}
html,body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
main{min-height:100vh;display:grid;place-items:center;padding:24px 16px;box-sizing:border-box}
.card{max-width:420px;width:100%;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:28px 24px;text-align:center}
h1{font-size:20px;margin:0 0 8px}p{margin:8px 0;color:var(--muted);font-size:15px;line-height:1.7}
a{color:var(--clay);font-weight:600}
</style></head>
<body><main><div class="card">
<h1>正在跳转到 GoSplit…</h1>
<p>没反应？<a id="go-link" href="${esc(ios)}" rel="noopener">请点这里</a></p>
<p lang="en-NZ">Taking you to GoSplit… <a href="${esc(ios)}" rel="noopener">Tap here</a> if nothing happens.</p>
<p><a href="/travel/auckland/">← 返回 Hamilton Local 出行指南</a></p>
</div></main>
${beacon}${redirect}
</body></html>
`;
}
