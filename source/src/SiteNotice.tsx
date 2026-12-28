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
        <div className="hl-notice-head"><h2 id="notice-title">{t('短讯放暑假了','The news briefs are on summer break')}</h2><button type="button" className="hl-ft-qr-close" onClick={()=>setOpen(false)} aria-label={t('关闭','Close')}><X aria-hidden="true" /></button></div>
        <p>{t('屯里二三事的短讯放暑假去了，2 月开学。','Tron Talk’s news briefs are off for the summer. School’s back in February.')}</p>
        <p>{t('本周活动没请到假，每周照常上班。','This week’s events didn’t get their leave approved, so they still turn up every week.')}</p>
        <p>{t('有事发邮件。1 月的回信像海运包裹：慢，但会到。','Need something? Send an email. January replies travel by sea mail: slow, but they get there.')}</p>
        <a className="hl-notice-mail" href={'mailto:'+NOTICE_EMAIL}><Mail aria-hidden="true" />{NOTICE_EMAIL}</a>
      </div>
    </dialog>
  </>;
}
