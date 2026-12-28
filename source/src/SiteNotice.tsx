import React, { useEffect, useRef, useState } from 'react';
import { Mail, Megaphone, X } from 'lucide-react';
import { NOTICE_EMAIL, noticeOn } from './site-notice.mjs';
type T=(zh:string,en:string)=>string;

export function SiteNotice({t}:{t:T}) {
  const [open,setOpen]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    if(open&&!el.open)el.showModal();
    if(!open&&el.open)el.close();
  },[open]);
  if(!noticeOn())return null;
  return <>
    <button type="button" className="hl-notice-btn" onClick={()=>setOpen(true)} aria-haspopup="dialog" aria-label={t('打开 1 月公告','Open the January notice')}>
      <Megaphone aria-hidden="true" /><span>{t('公告','Notice')}</span>
    </button>
    <dialog ref={dialog} className="hl-notice-dialog" aria-labelledby="notice-title" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
      <div className="hl-notice-panel">
        <div className="hl-notice-head"><h2 id="notice-title">{t('1 月小公告','January notice')}</h2><button type="button" className="hl-ft-qr-close" onClick={()=>setOpen(false)} aria-label={t('关闭','Close')}><X aria-hidden="true" /></button></div>
        <p>{t('本周活动照常每周更新。','This week’s events are still updated every week.')}</p>
        <p>{t('屯里二三事的短讯休息一个月，2 月回来。','Tron Talk news briefs are taking a month off and return in February.')}</p>
        <p>{t('有事发邮件，1 月回复会慢一点，看到都会回。','Need something? Send an email. Replies will be slower in January, but we answer every one.')}</p>
        <a className="hl-notice-mail" href={'mailto:'+NOTICE_EMAIL}><Mail aria-hidden="true" />{NOTICE_EMAIL}</a>
      </div>
    </dialog>
  </>;
}
