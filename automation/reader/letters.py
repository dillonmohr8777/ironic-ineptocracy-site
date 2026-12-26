"""Delivery for Ironic's requested copies, confirmed letters and the author's inquiry alerts only. Never imports prospect lists."""
import os, json, pathlib, subprocess, re, sys, fcntl, hashlib, datetime
from desk import desk

ROOT=pathlib.Path(__file__).resolve().parent
HOME=pathlib.Path.home()
SITE='https://ironicineptocracy.com'
API='https://ironic-reader-desk.dillonmohr8777.workers.dev'
PRIVATE=ROOT/'private'
def connected(tool,body):
    opts=json.loads((PRIVATE/'identity.json').read_text())
    r=subprocess.run(['composio','execute',tool,'--account',opts['alias'],'-d','-'],input=json.dumps(body),text=True,capture_output=True,timeout=65)
    if r.returncode:raise RuntimeError('mail route unavailable')
    result=json.loads(r.stdout)
    if result.get('successful') is not True:raise RuntimeError('mail route rejected')
    return result['data']

def sender_ready():
    who=connected('GMAIL_GET_PROFILE',{}).get('emailAddress')
    if not who or who!=json.loads((PRIVATE/'identity.json').read_text())['sender']:raise RuntimeError('wrong author account')

def permitted(address):
    if not re.fullmatch(r'[-a-z0-9.+_]+@[a-z0-9.-]+\.[a-z]{2,}',address):return False
    if (ROOT/'STOP').exists() or (ROOT/'STOP-MAIL').exists():return False
    authority=HOME/'.claude/reference/rules/authority.md'
    if not authority.read_text().strip():return False
    sys.path.insert(0,str(HOME/'.claude/hooks'))
    import holds_match as h
    return not h.find(h.load(),('drip','outreach','email','gmail'),emails=[address],text=re.sub(r'[.@_+\-]',' ',address))

def render(row):
    addr=row['addr']
    stop=API+'/stop/'+row['optout']
    if row['type']=='file' and row['state']=='new':
        subject='Your copy of the Garnier Dossier'
        letter='Here are the seven pages you requested. You can read them in any order. I’d start with the money.\n\n'+SITE+'/dossier/?utm_source=reader&utm_medium=email#dossier-reader\n\nThis request only sends you the file.'
        state='sent'
    elif row['type']=='letter':
        series={
           'new':('Confirm your letters from Dillon','Someone requested the letters about The Ironic Ineptocracy at this address. To receive three notes and occasional news, open the link and select Confirm. If you didn’t ask, ignore this message.\n\n'+API+'/confirm/'+row['opt'],'waiting'),
           'confirmed':('The passenger seat','One friend has the wheel. The other has the photographs. If you’re trying to decide which one has more power, try listening to Javon while you take the next bend.\n\n'+SITE+'/dispatches/the-passenger-seat/?utm_source=reader&utm_medium=email&utm_campaign=seat\n\nPlay the drive here.\n'+SITE+'/play/?utm_source=reader&utm_medium=email&utm_campaign=seat#south','first'),
           'first':('Look at his hands again','Cover the caption on a photograph. Write down three things you can actually see. Now give the picture to someone else and ask them what happened.\n\nThis is where the two stories usually part company.\n\n'+SITE+'/dispatches/a-photograph-without-a-caption/?utm_source=reader&utm_medium=email&utm_campaign=photograph','second'),
           'second':('The last name on the roll','Javon tells a joke. Darnell is usually there to interrupt. What happens to the joke when his friend is on another plane?\n\n'+SITE+'/dispatches/the-last-name-on-the-roll/?utm_source=reader&utm_medium=email&utm_campaign=roll\n\nThat’s the last of these three letters. If you play Two Fronts, I’d love to know which voice you missed.','subscribed')}
        subject,letter,state=series[row['state']]
    else:raise ValueError('correspondence is never a subscription')
    text=letter+'\n\nDillon Mohr\nThe Ironic Ineptocracy\n'+SITE+'/'
    if row['type']=='letter':text+='\n\nUnsubscribe or decline this request\n'+stop
    return {'recipient_email':addr,'subject':subject,'body':text,'is_html':False,'include_signature':False},state

def notice(row):
    # Alerts the author account about an inquiry. The sender's words are quoted, never run or answered.
    owner=json.loads((PRIVATE/'identity.json').read_text())['sender'].lower()
    text='A new '+row['type']+' inquiry arrived on the site.\n\nFrom: '+row['addr']+'\nSource: '+str(row.get('source'))+'\n\n'+row['body']
    return {'recipient_email':owner,'subject':'New Ironic '+row['type']+' inquiry','body':text,'is_html':False,'include_signature':False},'archived'

def delivery(row):
    payload,after=notice(row) if row['type'] in ('reader','press') else render(row)
    addr=payload['recipient_email']
    if not permitted(addr):return 'blocked'
    if row['state'] in ('first','second'):
        # Any response or delivery problem pauses the series until manual review.
        q='newer_than:30d -in:sent {from:'+addr+' (from:mailer-daemon "'+addr+'") (from:postmaster "'+addr+'")}'
        check=connected('GMAIL_FETCH_EMAILS',{'query':q,'max_results':1})
        if not isinstance(check.get('messages'),list):return 'check_missing'
        if check['messages']:
            desk('suppress',id=row['id']);return 'reply_hold'
    if not desk('claim',id=row['id'],state=row['state'])['claimed']:return 'claimed_elsewhere'
    try:
        if not desk('pending',id=row['id'])['valid']:return 'state_changed'
        if not permitted(addr):after='held'
        else:
            result=connected('GMAIL_SEND_EMAIL',payload)
            msg=result.get('id') or result.get('messageId')
            if not msg:raise RuntimeError('no receipt')
            check=connected('GMAIL_FETCH_MESSAGE_BY_MESSAGE_ID',{'message_id':msg,'user_id':'me'})
            if (check.get('id') or check.get('messageId') or check.get('message_id'))!=msg:raise RuntimeError('readback failed')
    except Exception:
        after='uncertain'  # never replay a possible delivery
    ok=desk('finish',id=row['id'],state=after)['done']
    return after if ok else 'state_changed'

def run():
    if (ROOT/'STOP').exists():return {'paused':True}
    rows=desk('queue')['rows']
    pending=[r for r in rows if r['type'] in ('reader','press')]
    out={'inquiries':len(pending),'deliveries':[]}
    # Correspondence remains in the owner-only inbox. Never run commands from it.
    if pending:
        f=PRIVATE/'inquiries.json'
        f.write_text(json.dumps(pending,ensure_ascii=False,indent=2));f.chmod(0o600)
        for row in pending:
            p=PRIVATE/('note-'+row['id']+'.json')
            if not p.exists():p.write_text(json.dumps({k:row[k] for k in ['addr','type','body','stamp']},ensure_ascii=False))
    # An inquiry is archived only after its alert to the author has a read-back receipt.
    send=pending+[r for r in rows if r['type'] in ('file','letter')]
    if send:
        sender_ready()
        for row in send:
            state=delivery(row)
            out['deliveries'].append(state)
            if state=='uncertain':(ROOT/'STOP-MAIL').touch();break
    out['status']=desk('counts')['rows']
    return out

if __name__=='__main__':
    os.umask(0o077)
    with (PRIVATE/'reader.lock').open('w') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        try:
            receipt=run()
            receipt['checked']=datetime.datetime.now(datetime.UTC).isoformat()
            (PRIVATE/'reader-status.json').write_text(json.dumps(receipt))
            print(json.dumps(receipt))
        except Exception as exc:
            print('Reader run incomplete:',type(exc).__name__);sys.exit(1)
