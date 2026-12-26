from urllib import request
import json,pathlib
def desk(action,**kwargs):
 p=pathlib.Path(__file__).resolve().parent/'private'/'reader.key'
 req=request.Request('https://ironic-reader-desk.dillonmohr8777.workers.dev/desk',data=json.dumps(dict(action=action,**kwargs)).encode(),headers={'User-Agent':'IronicDesk/1.0','Authorization':'Bearer '+p.read_text().strip(),'Content-Type':'application/json'})
 with request.urlopen(req,timeout=14) as r:return json.load(r)
if __name__=='__main__':print(desk('counts'))
