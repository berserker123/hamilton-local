import React from 'react';

type T = (zh: string, en: string) => string;

/** Homepage button to the wallpaper downloads (/wallpapers/), from Frank's home-button-snippet; styles are .hl-wall-* in styles.css. */
export function HomeWallpapers({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  return <div className="sb-container"><a className="hl-wall-btn" data-testid="home-wallpapers" href="/wallpapers/">
    <img src="/wallpapers/img/thumb/summer-christmas.webp" alt="" width="64" height="36" loading="lazy" />
    <span className="hl-wall-txt"><b>{/* Not through t(), which would add the English place name. */ lang === 'zh' ? '汉密尔顿桌面壁纸' : 'Hamilton wallpapers'}</b><small>{t('12 张高清 · 免费下载', '12 in HD · free download')}</small></span>
    <span className="hl-wall-arrow" aria-hidden="true">→</span>
  </a></div>;
}
