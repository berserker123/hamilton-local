import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';

type T = (zh: string, en: string) => string;

/** Homepage banner for the 剪羊毛 game (/play/sheep/). A small still shows first; the loop loads once the card is on screen. */
export function HomeSheep({ t }: { t: T }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!ref.current || saver || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      const img = new Image();
      img.onload = () => setLive(true);
      img.src = '/play/sheep/loop.webp';
    }, { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div className="sb-container"><a ref={ref} className="hl-sheep" data-testid="home-sheep" href="/play/sheep/">
    <span className="hl-sheep-text">
      <strong><span>{t('手痒吗？', 'Shear ')}</span><span>{t('来剪只羊', 'the sheep')}</span></strong>
      <span className="hl-sheep-note">{t('推一推，解解压。剪完还能戴圣诞帽拍照。', 'A calming little game. Santa hat and photo included.')}</span>
      <span className="hl-sheep-go">{t('开始剪', 'Start')}<ArrowRight aria-hidden="true" /></span>
    </span>
    <img src={live ? '/play/sheep/loop.webp' : '/play/sheep/still.webp'} width="420" height="346" alt={t('一只戴圣诞帽的胖绵羊正在被推子剪毛', 'A round sheep in a Santa hat being shorn')} />
  </a></div>;
}
