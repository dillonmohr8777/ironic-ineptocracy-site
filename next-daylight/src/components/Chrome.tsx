'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {chooseMode,installClock,pauseMotion,type Selection} from '@/lib/worldMode';
import {useSelection,usePaused} from '@/lib/useWorld';
import {inbox} from '@/lib/contact';
import {Icon} from './Icon';

const pages=[
 ['Read','/read/'],['The book','/book/'],['Dossier','/dossier/'],['Characters','/characters/'],['Dispatches','/dispatches/'],['World','/world/'],['Themes','/themes/'],['Evidence room','/gallery/'],['Glossary','/glossary/'],['Questions','/faq/'],['Reader guide','/reader-guide/'],['Press','/press/'],['Author & contact','/author/']
];
function Brand(){return <a className="brand" href="/" aria-label="Dillon Mohr home"><span className="insignia" aria-hidden="true"><img alt="" width="46" height="32" src="/plates/logo.webp"/></span><span>Dillon Mohr</span></a>}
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
 const mode=useSelection(),paused=usePaused(),path=usePathname(),menu=useRef<HTMLDialogElement>(null);
 const [reduced,set]=useState(false);
 useEffect(()=>{
  const stop=installClock(),q=matchMedia('(prefers-reduced-motion: reduce)');
  const check=()=>set(q.matches);check();q.addEventListener('change',check);return()=>{q.removeEventListener('change',check);stop()}
 },[]);
 function link([name,url]:string[]){return <a href={url} key={url} aria-current={path===url?'page':undefined}>{name}</a>}
 return <>
  <a className="skip" href="#main">Skip to content</a>
  <header className="mast"><div className="shell row">
    <Brand/>
    <nav aria-label="Primary">{pages.slice(0,5).map(link)}</nav>
    <div className="tools">
     <label className="mode"><span className="sr">Lighting</span>
     <select value={mode} onChange={e=>chooseMode(e.target.value as Selection)}>
      <option value="auto">Auto</option><option value="daylight">Day</option><option value="dusk">Dusk</option><option value="midnight">Night</option>
     </select></label>
     <button className="pause" aria-label={reduced?'Motion off by system preference':paused?'Resume motion':'Pause motion'} title={reduced?'Motion off by system preference':paused?'Resume motion':'Pause motion'} disabled={reduced} onClick={()=>pauseMotion(!paused)}><Icon name={paused?'play':'pause'} size={16}/></button>
     <button className="menu" onClick={()=>menu.current?.showModal()} aria-haspopup="dialog" aria-label="Open index"><Icon name="menu"/><span>Index</span></button>
    </div>
    <dialog aria-label="Site index" ref={menu} onClick={e=>{if(e.target===menu.current)menu.current?.close()}}>
      <div><div className="row"><span className="eyebrow">Public archive</span><button onClick={()=>menu.current?.close()} aria-label="Close index"><Icon name="close"/></button></div>
      <nav aria-label="All pages">{pages.map(link)}</nav></div>
    </dialog>
  </div></header>
 </>
}
export function Footer(){
 return <footer><div className="shell"><div className="row"><Brand/><a href={'mailto:'+inbox}>{inbox}</a></div><nav aria-label="Footer">{pages.map(([text,href])=><a key={href} href={href}>{text}</a>)}<a href="/feed.xml">RSS</a></nav><div className="meta">The Ironic Ineptocracy &nbsp; / &nbsp; A novel by Dillon Mohr</div></div></footer>
}
export function Share(){
 const [status,set]=useState('Copy link');
 return <div className="share"><button type="button" onClick={async()=>{
   const url=document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href||location.origin+location.pathname;
   try{await navigator.clipboard.writeText(url);set('Link copied')}catch{set(url)}
 }}><Icon name="up" size={16}/> <span role="status">{status}</span></button></div>
}
