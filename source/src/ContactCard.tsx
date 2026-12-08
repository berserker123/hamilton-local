import React, { useEffect, useRef, useState } from 'react';
import { Check, Mail, MessageSquarePlus, Sparkles, X } from 'lucide-react';
import { useFeedback } from './Feedback';
type T=(zh:string,en:string)=>string;
const EMAIL='adminhamiltonlocal@gmail.com';
const QR='./brand/wechat-qr.jpg';

// Footer card (Frank's compact footer design, 2026-12-09): contact, feedback and a small WeChat QR
// that opens larger on click so it can still be scanned.
export function ContactCard({t}:{t:T}) {
  const { open } = useFeedback();
  const [status,setStatus]=useState<'idle'|'copied'|'failed'>('idle');
  const [qrOpen,setQrOpen]=useState(false);
  const emailText=useRef<HTMLSpanElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const qrButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    if(qrOpen&&!el.open)el.showModal();
    if(!qrOpen&&el.open){el.close();qrButton.current?.focus({preventScroll:true});}
  },[qrOpen]);
  useEffect(()=>{
    if(status!=='copied')return;
    const timer=window.setTimeout(()=>setStatus('idle'),2000);
    return ()=>clearTimeout(timer);
  },[status]);
  async function copy(){
    try{await navigator.clipboard.writeText(EMAIL);setStatus('copied');}
    catch{setStatus('failed');const range=document.createRange();if(emailText.current){range.selectNodeContents(emailText.current);const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);}}
  }
  return <section className="hl-ft-card hl-ft-contact" aria-labelledby="contact-title">
    <div className="hl-ft-contact-top">
      <div className="hl-ft-contact-copy">
        <span className="hl-ft-eyebrow hl-ft-eyebrow--green"><Sparkles aria-hidden="true" />{t('共建本地指南','Help shape the guide')}</span>
        <h2 id="contact-title" className="hl-ft-title">{t('发现好吃好玩的，或信息有误？','Found something good, or spotted a mistake?')}</h2>
        <p className="hl-ft-text">{t('纠错、推荐好去处或商家合作，这份指南也有你的一份。','Corrections, local finds or business enquiries: this guide is yours too.')}</p>
      </div>
      <button ref={qrButton} type="button" className="hl-ft-qr" onClick={()=>setQrOpen(true)} aria-haspopup="dialog" aria-label={t('放大微信二维码','Enlarge WeChat QR code')}>
        <img src={QR} width={56} height={56} loading="lazy" alt="" />
        <span>{t('微信联系','WeChat')}</span>
      </button>
    </div>
    <div className="hl-ft-actions">
      <button type="button" className="hl-ft-email" onClick={copy} aria-label={t('复制邮箱 ','Copy email ')+EMAIL}>
        <Mail aria-hidden="true" /><span ref={emailText} className="hl-ft-email-text">{EMAIL}</span>
        <span className={'hl-ft-badge'+(status==='copied'?' is-done':'')}>{status==='copied'?<>{t('已复制','Copied')}<Check aria-hidden="true" /></>:t('复制','Copy')}</span>
      </button>
      <button type="button" className="hl-ft-feedback" aria-haspopup="dialog" onClick={e=>open('Footer',e.currentTarget)}><MessageSquarePlus aria-hidden="true" />{t('纠错 / 推荐','Feedback')}</button>
      <p className="hl-ft-status" role="status">{status==='failed'?t('已选中邮箱，请长按或使用 Ctrl+C 复制。','Email selected. Long press or use Ctrl+C to copy.'):status==='copied'?t('邮箱已复制。','Email copied.'):''}</p>
    </div>
    <dialog ref={dialog} className="hl-ft-qr-dialog" aria-labelledby="qr-title" onClose={()=>setQrOpen(false)} onCancel={()=>setQrOpen(false)} onClick={e=>{if(e.target===e.currentTarget)setQrOpen(false);}}>
      <div className="hl-ft-qr-panel">
        <div className="hl-ft-qr-head"><h3 id="qr-title">{t('微信扫码联系','Add us on WeChat')}</h3><button type="button" className="hl-ft-qr-close" onClick={()=>setQrOpen(false)} aria-label={t('关闭','Close')}><X aria-hidden="true" /></button></div>
        {qrOpen&&<img src={QR} width={220} height={220} alt={t('Hamilton Local 微信二维码','Hamilton Local WeChat QR code')} />}
        <p>{t('在微信里打开本页，可长按二维码识别。','Opened inside WeChat? Long press the code to add us.')}</p>
      </div>
    </dialog>
  </section>;
}
