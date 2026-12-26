import os;ROOT=os.environ['ART_ROOT'].rstrip('/')+'/'   # working folder with in/, gpu/ and a checkout in site/
import numpy as np,struct,gzip,sys
B=ROOT;q=np.load(B+f'gpu/{sys.argv[1]}.npz');f=q['f'];ins=q['inside'];od=q['order']
from scipy.ndimage import distance_transform_edt,gaussian_filter
idx=distance_transform_edt(~ins,return_distances=False,return_indices=True)
d=f-f[0];d=d[:,idx[0],idx[1]];f=f[0]+d                                          # outside the outline, follow the nearest skin
move=np.linalg.norm(d,axis=-1)[:,ins].mean(1);last=int(np.argmax(np.mean((f[:,...,1]<-1.05)[:,ins],1)>.9)) or len(f)-1;first=max(0,int(np.argmax(move>.004))-1)
t=np.arange(first,last+1);m=np.interp(t,np.arange(len(f)),np.minimum(move,1.2));u=.45*(m-m[0])/(m[-1]-m[0])+.55*(t-t[0])/(t[-1]-t[0])
def write(n,step,name):
    pick=np.interp(np.linspace(0,1,n),u,t);a=np.floor(pick).astype(int);b=np.minimum(a+1,len(f)-1);w=(pick-a)[:,None,None,None];g=f[a]*(1-w)+f[b]*w;g[0]=f[0];g=g[:,::step,::step]
    g[...,1]=np.maximum(g[...,1],-1.8);lo,hi=g.reshape(-1,3).min(0),g.reshape(-1,3).max(0);k=((g-lo)/(hi-lo)*65535).round().astype(np.int64).transpose(0,3,1,2)
    k[1:]=np.where(np.abs(k[1:]-k[:-1])<3,0,k[1:]-k[:-1]) if False else k[1:]
    e=np.diff(np.concatenate([np.zeros_like(k[:1]),k]),axis=0)%65536;h,wd=g.shape[1:3]
    raw=struct.pack('<4H',wd,h,n,0)+struct.pack('<6f',*lo,*hi)+(e>>8).astype(np.uint8).tobytes()+(e&255).astype(np.uint8).tobytes()+(od[::step,::step].clip(0,1)*255).astype(np.uint8).tobytes()
    z=gzip.compress(raw,9);open(B+'site/next-daylight/public/relief/'+name,'wb').write(z);print(name,(wd,h,n),len(raw)//1024,'KB raw',len(z)//1024,'KB')
write(40,1,'melt.bin');write(28,2,'melt-s.bin');print('frames used',first,last)
