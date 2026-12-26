import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const app = new URL('../',import.meta.url);
const load=async file=>JSON.parse(await readFile(new URL(`src/lib/${file}.json`,app),'utf8'));
const [cast,essays,archive]=await Promise.all(['profiles','dispatches','archive'].map(load));
const base=archive.origin;
const sections=['book','read','world','dossier','press','author','reader-guide','characters','dispatches'];
export const paths=['/',...sections.map(s=>'/'+s+'/'),...cast.map(c=>'/characters/'+c.slug+'/'),...essays.map(e=>'/dispatches/'+e.slug+'/')];
export const assets=['robots.txt','sitemap.xml','feed.xml','llms.txt','llms-full.txt','a7c9e2d4f6814b03b1e5a9c7d2f8460b.txt','images/social/ineptocracy-og.png','favicon.ico','favicon.svg','icon-192.png','icon-512.png','apple-touch-icon.png','_headers','images/editorial/standard-cutout.webp','images/editorial/plate-capitol-daylight.webp','images/editorial/plate-harvard-daylight.webp',...['darnell','alec','dre','avigail','javon','garnier'].map(name=>'images/cast/char-'+name+'.webp')];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(new Set(paths).size!==26) throw Error('Expected 26 distinct reading routes');
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n';
 const sitemap=xml+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(p=>`  <url><loc>${base+p}</loc></url>`).join('\n')+'\n</urlset>\n';
 const rss=xml+`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${archive.title} | Dispatches</title><link>${base}/dispatches/</link><description>Dillon Mohr’s essays on political satire and power.</description><language>en-us</language><atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>\n`+essays.map(e=>{const link=base+'/dispatches/'+e.slug+'/';return `<item><title>${esc(e.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><description>${esc(e.description)}</description><category>${esc(e.category)}</category></item>`}).join('\n')+'\n</channel></rss>\n';
 const list=items=>items.join('\n');
 const short=`# ${archive.title} by ${archive.author}

> ${archive.premise}

Dark political satire. A novel in progress. All characters are fictional.
Read selected lines and the free Garnier Dossier without registration.
Public correspondence: ${archive.inbox}

${list(paths.map(p=>'- '+base+p))}

## Characters
${list(cast.map(c=>c.name+' / '+c.role+'. '+c.lead))}

## Dispatches
${list(essays.map(e=>e.title+' / '+e.description))}
`;
 const full=short+'\n'+list(cast.map(c=>c.name+'\n'+list(c.about)+'\n'))+list(essays.map(e=>e.title+'\n'+list(e.blocks.map(b=>b.text||b.html||b.items?.join('\n')||b.rows?.flat().join(' | ')||'')).replace(/<[^>]+>/g,'')+'\n'));
 for(const [file,text] of Object.entries({'sitemap.xml':sitemap,'feed.xml':rss,'llms.txt':short,'llms-full.txt':full}))await writeFile(new URL('out/'+file,app),text);
}
