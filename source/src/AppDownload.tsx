import React from 'react';
import { Download, Smartphone } from 'lucide-react';
import { APP_CAMPAIGNS, androidLink, iosLink } from './app-links.mjs';
type T=(zh:string,en:string)=>string;

// Footer card (2026-12-12): download links for the Hamilton Local phone app.
// Links live in data/app-links.json (see app-links.mjs). An empty link shows a "coming soon" note instead of a button.
// Wide screens also get a QR code for /app/, which sends phones on to the right store.
export function AppDownload({t}:{t:T}) {
  const ios=iosLink(APP_CAMPAIGNS.footer),android=androidLink();
  return <section id="get-app" className="hl-ft-card hl-ft-app" aria-labelledby="app-title">
    <div className="hl-ft-app-main">
      <img className="hl-ft-app-icon" src="/icon-192.png" width={56} height={56} loading="lazy" alt="" />
      <div className="hl-ft-app-copy">
        <span className="hl-ft-eyebrow hl-ft-eyebrow--green"><Smartphone aria-hidden="true" />{t('Hamilton Local 手机 app','The Hamilton Local app')}</span>
        <h2 id="app-title" className="hl-ft-title">{t('本周活动、屯里食堂、屯里二三事，装进手机','This week’s events, Tron Eats and Tron Talk on your phone')}</h2>
      </div>
    </div>
    <figure className="hl-ft-app-qr"><img src="/app-qr.svg" width={88} height={88} loading="lazy" alt={t('下载 Hamilton Local app 的二维码','QR code to get the Hamilton Local app')} /><figcaption>{t('手机扫码下载','Scan with your phone')}</figcaption></figure>
    <div className="hl-ft-app-actions">
      {ios?<a className="hl-ft-app-btn" href={ios} target="_blank" rel="noopener noreferrer"><Download aria-hidden="true" />{t('App Store 下载','Download on the App Store')}</a>:<span className="hl-ft-app-soon">{t('iPhone 版即将推出','iPhone: coming soon')}</span>}
      {android?<a className="hl-ft-app-btn" href={android} target="_blank" rel="noopener noreferrer"><Download aria-hidden="true" />{t('安卓下载','Get it on Android')}</a>:<span className="hl-ft-app-soon">{t('安卓版测试中，即将上架','Android: in testing, coming soon')}</span>}
    </div>
  </section>;
}

// Home hero pill (Frank 2026-12-12: "首页要看到下载的地方"), next to the weather pill.
export function HeroAppLink({t}:{t:T}) {
  const ios=iosLink(APP_CAMPAIGNS.home);
  if(!ios)return null;
  return <a className="sb-pill ia-weather ia-app-pill" href={ios} target="_blank" rel="noopener noreferrer"><Download aria-hidden="true" /><span className="ia-app-long">{t('下载 Hamilton Local App','Get the Hamilton Local app')}</span><span className="ia-app-short">{t('下载 App','Get the app')}</span></a>;
}
