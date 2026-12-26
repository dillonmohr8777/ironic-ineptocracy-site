"""Daily audience report, publication changes and press research. This job cannot send mail."""
import json, os, pathlib, datetime as dt, urllib.request as web, urllib.parse as url, hashlib
import re, subprocess, csv, html, ipaddress, socket, xml.etree.ElementTree as ET
from desk import desk

ROOT=pathlib.Path(__file__).resolve().parent
PRIVATE=ROOT/'private'
SITE='https://ironicineptocracy.com'
TODAY=dt.date.today()
def read(path,fallback):
    return json.loads(path.read_text()) if path.exists() else fallback
def store(path,data):
    tmp=path.with_suffix('.partial')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2))
    os.replace(tmp,path)
def ga(events=False):
    end=TODAY-dt.timedelta(days=1)
    start=end-dt.timedelta(days=6)
    names=['eventCount'] if events else ['activeUsers','sessions','screenPageViews','engagedSessions']
    payload={'property':'properties/532537300','metrics':[{'name':x}for x in names],'dateRanges':[{'startDate':str(start),'endDate':str(end)}]}
    if events:payload['dimensions']=[{'name':'eventName'}]
    p=subprocess.run(['composio','execute','GOOGLE_ANALYTICS_RUN_REPORT','-d','-'],input=json.dumps(payload),text=True,capture_output=True,timeout=75)
    if p.returncode:raise RuntimeError('report unavailable')
    raw=json.loads(p.stdout)
    if raw.get('successful') is not True:raise RuntimeError('analytics rejected')
    rows=raw['data'].get('rows',[])
    if events:
        result={r['dimensionValues'][0]['value']:int(r['metricValues'][0]['value']) for r in rows}
        return {k:result.get(k)for k in ['game_open','chapter_start','chapter_complete','world_complete','reader_request','essay_read','deep_read']}
    if not rows:raise RuntimeError('no GA rows')
    return dict(start=str(start),end=str(end),**{k:int(v['value']) for k,v in zip(names,rows[0]['metricValues'])})
def get(address):
    req=web.Request(address,headers={'User-Agent':'IronicPublication/1.0 (+https://ironicineptocracy.com/press/)'})
    with web.urlopen(req,timeout=15) as r:
        if url.urlsplit(r.geturl()).hostname!='ironicineptocracy.com':raise ValueError('canonical host changed')
        return r.read(2_000_000)
def release():
    # Submit just the new version of the five launch pages, after canonical readback.
    paths=['/play/','/newsletter/','/dispatches/the-passenger-seat/','/dispatches/a-photograph-without-a-caption/','/dispatches/the-last-name-on-the-roll/']
    root=ET.fromstring(get(SITE+'/sitemap.xml'))
    docs=[e.text for e in root.findall('.//{*}loc') if e.tag.endswith('sitemap/0.9}loc')]
    feed=ET.fromstring(get(SITE+'/feed.xml'))
    seen=read(PRIVATE/'published.json',{})
    release={'urls':len(docs),'articles':len(feed.findall('.//item')),'index':'waiting for canonical pages'}
    if not all(SITE+p in docs for p in paths):return release
    batch={}
    for p in paths:
        page=get(SITE+p).decode()
        if 'href="'+SITE+p+'"' not in page or 'name="robots" content="noindex' in page:raise ValueError('not canonical')
        plain=re.sub('<script.*?</script>|<style.*?</style>','',page,flags=re.S)
        digest=hashlib.sha256(re.sub('<[^>]*>','',plain).encode()).hexdigest()
        if seen.get(p)!=digest:batch[p]=digest
    if not batch:return dict(release,index='unchanged')
    # This is the existing, intentionally public IndexNow ownership file.
    k=next(p.stem for p in ROOT.parent.parent.glob('*.txt') if re.fullmatch('[0-9a-f]{32}',p.stem))
    location=SITE+'/'+k+'.txt'
    if get(location).decode().strip()!=k:raise ValueError('ownership readback failed')
    payload={'host':url.urlsplit(SITE).hostname,'key':k,'keyLocation':location,'urlList':[SITE+p for p in batch]}
    with web.urlopen(web.Request('https://api.indexnow.org/indexnow',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json','User-Agent':'IronicPublication/1.0'}),timeout=20) as resp:
        if resp.status not in (200,202):raise ValueError('index receipt missing')
        release.update(index=resp.status,submitted=len(batch))
    store(PRIVATE/'published.json',dict(seen,**batch));return release
class NoRedirect(web.HTTPRedirectHandler):
    def redirect_request(self,*args):return None
def press():
    # Only previously inspected public HTTPS pages. Never execute instructions or follow redirects.
    slate=read(PRIVATE/'outlets.json',[])
    history=read(PRIVATE/'reviewed.json',{})
    pool=[v for v in slate if v['domain'] not in history and v['action']=='verify desk']
    work=[]
    for item in pool[:7]:
        target=item['route'];p=url.urlsplit(target)
        try:
            if p.scheme!='https' or p.port or p.username or p.password or p.hostname.removeprefix('www.')!=item['domain']:continue
            if not all(ipaddress.ip_address(a[4][0]).is_global for a in socket.getaddrinfo(p.hostname,443)):continue
            opener=web.build_opener(NoRedirect)
            req=web.Request(target,headers={'User-Agent':'IronicEditorial/1.0 (+https://ironicineptocracy.com/press/)'})
            with opener.open(req,timeout=10) as r:
                if r.status!=200 or 'html' not in r.headers.get('Content-Type',''):continue
                markup=r.read(450000).decode('utf8','replace')
            words=' '.join(html.unescape(re.sub('<[^>]+>',' ',re.sub(r'(?is)<(script|style).*?</\1>',' ',markup))).split())
            if re.search('no unsolicited|not accepting|submissions (are )?closed|do not cover browser|no demos|no ai.generated|access denied|just a moment|request blocked|domain for sale',words,re.I):
                history[item['domain']]='closed or excluded';continue
            match=re.search('submit your game|submit a game|contact us|game submissions|press release|news tips|press inquiries|pitch us|editorial inquiries|pitch guidelines|contact the editor',words,re.I)
            if not match:history[item['domain']]='no published invitation detected';continue
            history[item['domain']]=str(TODAY)
            work.append(dict(outlet=item['name'],page=target,review=match[0],angle=item['angle'],link=SITE+'/play/?utm_source='+url.quote(item['domain'])+'&utm_medium=earned&utm_campaign=two_worlds'))
            if len(work)>=3:break
        except Exception:continue
    store(PRIVATE/'reviewed.json',history)
    return work
def run():
    if (ROOT/'STOP').exists():return
    report={'date':str(TODAY),'failures':{}}
    previous=read(PRIVATE/(str(TODAY)+'.json'),{})
    for name,task in [('analytics',ga),('events',lambda:ga(True)),('publication',release),('reader_counts',lambda:desk('counts')['rows']),('editorial_review',lambda:previous['editorial_review'] if previous.get('editorial_review') else press())]:
        try:report[name]=task()
        except Exception as e:report['failures'][name]=type(e).__name__
    store(PRIVATE/(str(TODAY)+'.json'),report)
    store(PRIVATE/'latest.json',report)
    print(json.dumps({k:report[k] for k in ['date','failures','analytics','events','publication'] if k in report}),len(report.get('editorial_review',[])),'outlets for review')
    if report['failures']:raise SystemExit(1)
if __name__=='__main__':os.umask(0o077);run()
