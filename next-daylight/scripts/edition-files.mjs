import {readFile,readdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const app = new URL('../',import.meta.url);
const load=async file=>JSON.parse(await readFile(new URL(`src/lib/${file}.json`,app),'utf8'));
const [cast,essays,archive]=await Promise.all(['profiles','dispatches','archive'].map(load));
const base=archive.origin;
const sections=['play','newsletter','correction','book','read','themes','world','dossier','gallery','glossary','faq','press','author','reader-guide','characters','dispatches'];
export const paths=['/',...sections.map(s=>'/'+s+'/'),...cast.map(c=>'/characters/'+c.slug+'/'),...essays.map(e=>'/dispatches/'+e.slug+'/')];
export const artwork=['case','case1','case2','ribbons','memo','dossier','flag','logo','portrait','helix','opening-wide','opening-phone','melt-1','melt-2','opening-wide-night','opening-phone-night','melt-1-night','helix-night','cell-1','cell-2','cell-3','cell-1-night','cell-2-night','cell-3-night'];
export const assets=['playable/worlds.html','playable/preview.mp4',...['yard','south','night','inside','distance','coast','woods'].map(k=>'playable/'+k+'.jpg'),'video/darnell-melt.mp4','video/darnell-melt.webp','video/darnell-melt-night.mp4','video/darnell-melt-night.webp','robots.txt','sitemap.xml','feed.xml','llms.txt','llms-full.txt','a7c9e2d4f6814b03b1e5a9c7d2f8460b.txt','images/social/case-017.png','favicon.ico','favicon.svg','icon-192.png','icon-512.png','apple-touch-icon.png','_headers','reading-room.js',...artwork.map(s=>'plates/'+s+'.webp')];
// Portraits and scenes ship as sets, so a photograph never arrives without its geometry.
export const media=(await Promise.all(['relief','scenes'].map(async d=>(await readdir(new URL('public/'+d+'/',app)).catch(()=>[])).filter(f=>/^[a-z-]+(-[cnb])?\.webp$|^[a-z-]+\.bin$/.test(f)).map(f=>d+'/'+f)))).flat();
const edited='2026-12-26';
const face={'darnell-covington':'darnell-b','javon-whitfield':'javon-b','alec-daheim':'alec-b','dijon-garnier':'garnier-b','ronald-mcnulty':'mcnulty-a','avigail':'avigail-b','dre-cole':'dre-b','sabrina':'sabrina-b','leah':'leah-b','mark':'mark-b'};
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(new Set(paths).size!==paths.length||paths.length<29) throw Error('Expected distinct reading routes, found '+paths.length);
 const [notes,files,words,pages]=await Promise.all(['dispatch-aeo','files','glossary','pages'].map(load));
 const plain=s=>s.replace(/<[^>]+>/g,'');
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n';
 const sitemap=xml+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+paths.map(p=>{const who=cast.find(c=>p==='/characters/'+c.slug+'/');return `  <url><loc>${base+p}</loc><lastmod>${edited}</lastmod>${who?`<image:image><image:loc>${base}/relief/${face[who.slug]}-c.webp</image:loc></image:image>`:''}</url>`}).join('\n')+'\n</urlset>\n';
 const rss=xml+`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${archive.title} | Dispatches</title><link>${base}/dispatches/</link><description>Dillon Mohr’s essays on political satire and power.</description><language>en-us</language><atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>\n`+essays.map(e=>{const link=base+'/dispatches/'+e.slug+'/';return `<item><title>${esc(e.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><pubDate>${new Date(e.published??'2026-07-30T12:00:00Z').toUTCString()}</pubDate><description>${esc(e.description)}</description><category>${esc(e.category)}</category></item>`}).join('\n')+'\n</channel></rss>\n';
 const list=items=>items.join('\n');
 const link=(p,name,note)=>`- [${name}](${base+p}): ${note}`;
 const short=`# ${archive.title}

> A dark political satire by ${archive.author}. ${archive.premise}

The novel is in revision. The draft is about 99,000 words and there is no release date. Every character is fictional.
An ineptocracy is a system of government in which the least capable people lead.
Everything here is free to read without registration. Contact Dillon at ${base}/author/#contact

## Start here
${list([link('/play/','Play','two free browser game previews'),link('/correction/','Today’s Correction','a one-minute daily fact check built from the six sourced political essays'),link('/newsletter/','Letters','confirm by email to get letters from Dillon'),link('/book/','The book','what it is about, how it reads and where it stands'),link('/read/','Selected lines','nine short quotations with context'),link('/dossier/','The Garnier Dossier','a free seven page file on the billionaire in the novel'),link('/themes/','Themes','excellence as a target, war as a product, memory as jurisdiction, loyalty as a trap'),link('/faq/','Questions and answers','short answers about the plot, people, title and status'),link('/glossary/','Glossary','ineptocracy, kakistocracy, plutocracy and nine more, with origins'),link('/world/','The world','the places in the novel'),link('/reader-guide/','Reader guide','for book clubs and classrooms'),link('/gallery/','Gallery','portraits and scenes'),link('/press/','Press room','book facts and contact'),link('/author/','Dillon Mohr','the author')])}

## Tier-1 quotable facts
- Title and author: The Ironic Ineptocracy by Dillon Mohr, a dark political satire with thriller pacing currently in revision (about 99,000 words in draft, with no announced release date).
- Premise: Darnell Covington, 17, from East Atlanta, scores a perfect 1600 on the SAT the morning after his grandmother dies because Medicaid would not cover her surgery. At Harvard he shares a 300-square-foot dorm room with Javon Whitfield, a 6'5", 242-pound valedictorian and quarterback from Rosedale, Mississippi with 57 Division I offers who wants to be Mississippi's first Black senator since 1881.
- Key figures in the file: Alec Daheim (CIA agent, Yale in three years, 33 passports), Dijon Garnier (French-born billionaire behind Tecca, BankIt, and NeuroClick), Ronald McNulty (fictional president with six bankruptcies), Avigail (hotel front-desk clerk), and Dre Cole (Cornell computer science student).
- Public interactive features: two free WebGL 2 browser game previews at /play/, six sourced Public Record essays with interactive data figures at /dispatches/, and thirty daily archival fact checks at /correction/.
- Free reader file: The Garnier Dossier at /dossier/, open to read with no email address required.

## Characters
${list(cast.map(c=>link('/characters/'+c.slug+'/',c.name,files[c.slug].answer)))}

## Dispatches
${list(essays.map(e=>link('/dispatches/'+e.slug+'/',e.title,e.description)))}
`;
 const body=e=>list(e.blocks.map(b=>plain(b.text?'### '+b.text:b.html||b.items?.map(i=>'- '+i).join('\n')||b.rows?.map(r=>r.join(' | ')).join('\n')||'')));
 const full=short+'\n# Full text\n\n'+list(cast.map(c=>{const f=files[c.slug];return `## ${f.question}\n${f.answer}\n${list(f.sections.map(s=>'### '+s.h+'\n'+plain(s.p.join('\n'))))}\n${list(f.faqs.map(([q,a])=>'Q: '+q+'\nA: '+a))}\n`}))
  +'\n## Questions about the book\n'+list(pages.faq.groups.flatMap(g=>g.items).map(([q,a])=>'Q: '+q+'\nA: '+a))
  +'\n\n## Glossary\n'+list(words.map(t=>`${t.term}: ${t.meaning} ${t.origin} ${t.differs}`))
  +'\n\n'+list(essays.map(e=>{const n=notes[e.slug]??{},qa=e.faqs??n.faqs??[];return `## ${e.title}\n${e.answer??n.quickAnswer??''}\n${body(e)}\n${list(qa.map(x=>'Q: '+x.q+'\nA: '+x.a))}${e.sources?.length?'\nSources:\n'+list(e.sources.map(x=>'- '+x.title+', '+x.publisher+', '+x.url)):''}\n`}));
 for(const [file,text] of Object.entries({'sitemap.xml':sitemap,'feed.xml':rss,'llms.txt':short,'llms-full.txt':full}))await writeFile(new URL('out/'+file,app),text);
}
