'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {chooseMode,installClock,type Selection} from '@/lib/worldMode';
import {useSelection,useWorld} from '@/lib/useWorld';
import {Icon} from './Icon';

const pages=[
 ['Read','/read/'],['Play','/play/'],['The book','/book/'],['Dossier','/dossier/'],['Characters','/characters/'],['Dispatches','/dispatches/'],['Today’s Correction','/correction/'],['World','/world/'],['Themes','/themes/'],['Gallery','/gallery/'],['Letters','/newsletter/'],['Glossary','/glossary/'],['Questions','/faq/'],['Reader guide','/reader-guide/'],['Press','/press/'],['Author & contact','/author/']
];
const primaryNav:[string,string][]=[
 ['Read','/read/'],
 ['Play','/play/'],
 ['The book','/book/'],
 ['Characters','/characters/'],
 ['Dispatches','/dispatches/'],
 ['Correction','/correction/'],
];
const footerColumns:[string,[string,string][]][]=[
 ['The Novel',[
  ['Read','/read/'],
  ['The book','/book/'],
  ['Characters','/characters/'],
  ['World','/world/'],
  ['Themes','/themes/'],
  ['Reader guide','/reader-guide/'],
 ]],
 ['Record & Worlds',[
  ['Play','/play/'],
  ['Today’s Correction','/correction/'],
  ['Dispatches','/dispatches/'],
  ['Dossier','/dossier/'],
  ['Gallery','/gallery/'],
  ['Glossary','/glossary/'],
 ]],
 ['Archive & Press',[
  ['Letters','/newsletter/'],
  ['Questions','/faq/'],
  ['Press','/press/'],
  ['Author & contact','/author/'],
  ['RSS','/feed.xml'],
 ]],
];
function Brand(){return <a className="brand" href="/" aria-label="Dillon Mohr home"><span>Dillon Mohr</span></a>}
// Save only an in-page link position, scoped to this history entry. Multiple
// links can point at the same profile. Do not override native focus on BFCache.
function useReaderReturn(){
 useEffect(()=>{
  const links=()=>Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href]'));
  function remember(e:MouseEvent){
   if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   const a=e.target instanceof Element?e.target.closest<HTMLAnchorElement>('a[href]'):null;
   if(!a||a.target||a.hasAttribute('download')||a.origin!==location.origin||a.pathname===location.pathname)return;
   const index=links().indexOf(a);
   if(index<0)return;
   try{history.replaceState({...history.state,readerReturn:{index,path:a.pathname,folder:!!a.closest('.case')}},'')}catch{}
  }
  function restore(){
   const saved=history.state?.readerReturn;
   if(!saved||document.activeElement!==document.body)return;
   const a=links()[saved.index];
   if(!a||(!saved.folder&&a.pathname!==saved.path))return;
   a.focus({preventScroll:true});
   const r=a.getBoundingClientRect();
   if(r.top<0||r.bottom>innerHeight)a.scrollIntoView({block:'center',behavior:'instant'});
  }
  function onShow(e:PageTransitionEvent){if(e.persisted)restore()}
  const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
  const frame=nav?.type==='back_forward'?requestAnimationFrame(restore):0;
  document.addEventListener('click',remember);
  window.addEventListener('pageshow',onShow);
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener('click',remember);window.removeEventListener('pageshow',onShow)}
 },[]);
}
export function Header(){
 useReaderReturn();
 const mode=useSelection(),day=useWorld()==='daylight',path=usePathname(),menu=useRef<HTMLDialogElement>(null);
 useEffect(installClock,[]);
 function link([name,url]:string[]){return <a href={url} key={url} aria-current={path===url?'page':undefined}>{name}</a>}
 return <>
  <a className="skip" href="#main">Skip to content</a>
  <header className="mast"><div className="shell row">
    <Brand/>
    <nav aria-label="Primary">{primaryNav.map(link)}</nav>
    <div className="tools">
     {path==='/'?<><div className="outfits" role="group" aria-label="Darnell’s outfit and lighting">
       <button type="button" aria-pressed={day} title="Day at Harvard" onClick={()=>chooseMode('daylight')}>Day</button>
       <button type="button" aria-pressed={!day} title="Night in uniform" onClick={()=>chooseMode('midnight')}>Night</button>
     </div><noscript><a href="/video/darnell-melt-night.mp4">Night film</a></noscript></>:<label className="mode"><span className="sr">Lighting</span>
     <select value={mode} onChange={e=>chooseMode(e.target.value as Selection)}>
      <option value="auto">Auto</option><option value="daylight">Day</option><option value="dusk">Dusk</option><option value="midnight">Night</option>
     </select></label>}
     <button className="menu" onClick={()=>menu.current?.showModal()} aria-haspopup="dialog" aria-label="Open index"><Icon name="menu"/><span>Index</span></button>
    </div>
    <dialog aria-label="Site index" ref={menu} onClick={e=>{if(e.target===menu.current)menu.current?.close()}}>
      <div><div className="row"><span className="eyebrow">The Ironic Ineptocracy</span><button onClick={()=>menu.current?.close()} aria-label="Close index"><Icon name="close"/></button></div>
      <nav aria-label="All pages">{pages.map(link)}</nav></div>
    </dialog>
  </div></header>
 </>
}
export function Footer(){
 return <footer><div className="shell"><div className="footer-grid"><div className="footer-brand"><Brand/><p className="footer-note">The Ironic Ineptocracy. A dark political satire by Dillon Mohr.</p><a className="footer-contact" href="/author/#contact">Write to Dillon</a></div><nav className="footer-cols" aria-label="Footer">{footerColumns.map(([heading,items])=><div className="footer-col" key={heading}><span className="meta">{heading}</span><ul>{items.map(([text,href])=><li key={href}><a href={href}>{text}</a></li>)}</ul></div>)}</nav></div><div className="footer-base"><div className="meta">The Ironic Ineptocracy &nbsp; / &nbsp; A novel by Dillon Mohr</div><div className="meta">Public archive edition</div></div></div></footer>
}
export function Share(){
 const [status,set]=useState('Copy link');
 return <div className="share"><button type="button" onClick={async()=>{
   const url=document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href||location.origin+location.pathname;
   try{await navigator.clipboard.writeText(url);set('Link copied')}catch{set(url)}
 }}><Icon name="up" size={16}/> <span role="status">{status}</span></button></div>
}
