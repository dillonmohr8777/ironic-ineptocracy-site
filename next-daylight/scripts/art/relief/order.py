import os;ROOT=os.environ['ART_ROOT'].rstrip('/')+'/'   # working folder with in/, gpu/ and a checkout in site/
import numpy as np,cv2,json
G=ROOT+'gpu/'
q=np.load(G+'depth/darnell-b-w.npz');W,H=600,750;z=cv2.resize(q['z'],(W,H),interpolation=cv2.INTER_AREA);m=cv2.resize(q['m'],(W,H),interpolation=cv2.INTER_AREA)
lm=np.array(json.load(open(G+'fit/darnell-b.json')));eye=lm[[33,133,362,263],:2].mean(0);print('eyes at',eye)
u,v=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H));dv=v-eye[1];du=(u-eye[0])*.8
down=np.clip(dv/.52,0,1);up=np.clip(-dv/.40,0,1)
o=np.where(dv>0,.70-.64*down**.7,.70-.30*up)+.36*np.exp(-((dv/.085)**4+(du/.21)**4))
rng=np.random.default_rng(5);n=sum(cv2.resize(rng.standard_normal((int(6*k),int(5*k))).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*a for k,a in ((1.4,.05),(3,.03)))
drip=(cv2.resize(rng.standard_normal((1,17)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*.10+cv2.resize(rng.standard_normal((3,34)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*.05)*np.clip(.35+np.abs(dv)/.12,0,1)
o=np.clip(o+n+drip,0,1);o=cv2.GaussianBlur(o.astype(np.float32),(0,0),5);o=(o-o[m>.5].min())/(o[m>.5].max()-o[m>.5].min())
np.save(G+'relief.npy',np.dstack([z,m,np.clip(o,0,1)]).astype(np.float32));print('saved',z[m>.5].min(),z.max())
