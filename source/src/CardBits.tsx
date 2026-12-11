import React, { useEffect, useRef, useState } from 'react';
import { Copy } from 'lucide-react';

type T = (zh: string, en: string) => string;

/** 「复制地址」 on list cards (Frank 2026-12-09 mockup). Shows 已复制 for a moment; never opens the card. */
export function CopyAddress({ address, t }: { address: string; t: T }) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return <button type="button" className="hl-copy-addr" onClick={async e => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(address);
      setDone(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 1800);
    } catch { /* clipboard blocked: the address stays visible on the card */ }
  }}><Copy aria-hidden="true" /><span aria-live="polite">{done ? t('已复制', 'Copied') : t('复制地址', 'Copy address')}</span></button>;
}

/** Tapping anywhere on a card opens it, except on its own links and buttons. */
export function openCardOnClick(open: () => void) {
  return (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, summary, details, input, label')) return;
    open();
  };
}

/** Scene tags from a stay's own description (same words the overview counts). */
export function stayScenes(introZh: string, t: T) {
  return [
    introZh.includes('厨房') && t('带厨房', 'Kitchen'),
    introZh.includes('医院') && t('邻近医院', 'Near hospital'),
    introZh.includes('The Base') && t('靠近 The Base', 'Near The Base'),
  ].filter(Boolean) as string[];
}
