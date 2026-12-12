import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

type T = (zh: string, en: string) => string;

/** The sheep on the homepage hero: opens the 剪羊毛 game (/play/sheep/). A small still shows first; the loop loads after the page has finished. */
export function HomeSheep({ t }: { t: T }) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0, gone = false;
    const start = () => { timer = window.setTimeout(() => {
      const img = new Image();
      img.onload = () => { if (!gone) setLive(true); };
      img.src = '/play/sheep/loop.webp';
    }, 800); };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
    return () => { gone = true; window.clearTimeout(timer); window.removeEventListener('load', start); };
  }, []);
  return <a className="hl-sheep" data-testid="home-sheep" href="/play/sheep/">
    <img src={live ? '/play/sheep/loop.webp' : '/play/sheep/still.webp'} width="420" height="346" alt={t('一只戴圣诞帽的胖绵羊', 'A round sheep in a Santa hat')} />
    <span className="hl-sheep-go">{t('帮我剪毛', 'Shear me')}<ArrowRight aria-hidden="true" /></span>
  </a>;
}
