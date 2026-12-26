import os;ROOT=os.environ['ART_ROOT'].rstrip('/')+'/'   # working folder with in/, gpu/ and a checkout in site/
import numpy as np,cv2,json,glob,os,struct,gzip,sys
from scipy.ndimage import distance_transform_edt
B=ROOT;G=B+'gpu/';OUT=B+'site/next-daylight/public/relief/'
W,H=1200,1500;sheet=[]
def save_z(z,path,w=177,h=221):
    s=cv2.resize(z,(w,h),interpolation=cv2.INTER_AREA);lo,hi=float(s.min()),float(s.max());q=((s-lo)/(hi-lo)*65535).round().astype('<u2')
    open(path,'wb').write(gzip.compress(struct.pack('<HHff',w,h,hi-lo,lo)+q.tobytes(),9))
for f in sorted(glob.glob(G+'crop/*.png')):
    n=os.path.basename(f)[:-4];rgb=cv2.imread(f);d=np.load(G+f'depth/{n}.npy')
    fg=cv2.imread(G+f'matte/{n}-f.png',0).astype(np.float32)/255;pr=cv2.imread(G+f'matte/{n}-p.png',0).astype(np.float32)/255
    fg=cv2.resize(fg,(W,H));pr=cv2.resize(pr,(W,H));m=fg if n.startswith('mark') else (np.clip(fg*np.clip(pr*1.6,0,1),0,1) if (fg>.5).sum()>.6*(pr>.5).sum() else pr)
    # hair: let the matte follow fine strands in the photograph inside a narrow band around the outline
    g=cv2.cvtColor(rgb,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    r=8;e=1e-4;I=g;mi=cv2.blur(I,(2*r+1,)*2);mp=cv2.blur(m,(2*r+1,)*2);cov=cv2.blur(I*m,(2*r+1,)*2)-mi*mp;var=cv2.blur(I*I,(2*r+1,)*2)-mi*mi
    a=cov/(var+e);b=mp-a*mi;m2=np.clip(cv2.blur(a,(2*r+1,)*2)*I+cv2.blur(b,(2*r+1,)*2),0,1);band=((cv2.dilate(m,np.ones((25,25)))>.05)&(cv2.erode(m,np.ones((25,25)))<.95));m=np.where(band,.55*m2+.45*m,m)
    lm=np.array(json.load(open(G+f'fit/{n}.json')));xi=np.clip((lm[:,0]*W).astype(int),0,W-1);yi=np.clip((lm[:,1]*H).astype(int),0,H-1)
    ds=cv2.GaussianBlur(d,(0,0),2.5);A=np.c_[ds[yi,xi],np.ones(len(lm))];t=-lm[:,2];x=ds[yi,xi];r=np.corrcoef(x,t)[0,1];fh=np.hypot((lm[10,0]-lm[152,0]),(lm[10,1]-lm[152,1])*H/W);k0=.50*fh/(np.percentile(x,98)-np.percentile(x,2));k=[k0,t.mean()-k0*x.mean()]
    z=ds*k0+k[1];face=float(z[yi,xi].max())
    core=cv2.erode((m>.6).astype(np.uint8),np.ones((9,9)));idx=distance_transform_edt(core==0,return_distances=False,return_indices=True);z=z[idx[0],idx[1]]
    soft=cv2.GaussianBlur(z,(0,0),9);dist=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)/W
    z=np.where(m>.5,z,soft);edge=np.clip(1-dist/.035,0,1);z=z-.045*edge**2         # the outline turns away from the viewer like a real head
    z=z-face;z=np.where(z>0,.16*np.tanh(z/.16),z);z=(np.where(z<-.35,-.35+.4*np.tanh((z+.35)/.4),z)+.1).astype(np.float32)
    det=g-cv2.GaussianBlur(g,(0,0),7);det=cv2.GaussianBlur(det,(0,0),.9)*np.clip(1.4-2.2*np.abs(cv2.GaussianBlur(g,(0,0),20)-.45),.35,1)
    zz=cv2.GaussianBlur(z,(0,0),2.2)*W;gx=cv2.Sobel(zz,cv2.CV_32F,1,0,ksize=3)/8+cv2.Sobel(det*9,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(zz,cv2.CV_32F,0,1,ksize=3)/8+cv2.Sobel(det*9,cv2.CV_32F,0,1,ksize=3)/8
    N=np.dstack([-gx,gy,np.ones_like(gx)]);N/=np.linalg.norm(N,axis=2,keepdims=True)
    hole=cv2.dilate((m>.04).astype(np.uint8),np.ones((33,33)));small=cv2.resize(rgb,(240,300),interpolation=cv2.INTER_AREA);sh=(cv2.resize(hole,(240,300),interpolation=cv2.INTER_NEAREST)>0).astype(np.uint8)
    bg=small.astype(np.float32);w=1.-sh.astype(np.float32)
    acc=np.zeros_like(bg);ww=np.zeros(w.shape,np.float32)                          # push-pull fill of the room behind the sitter
    for s in [3,8,20,48,90]:
        q=cv2.GaussianBlur(w,(0,0),s);c=cv2.GaussianBlur(bg*w[...,None],(0,0),s)/(q[...,None]+1e-6);u=np.clip(q*6,0,1)*(1-ww);acc+=c*u[...,None];ww+=u
    acc/=np.maximum(ww,1e-3)[...,None];bg=np.where(sh[...,None]>0,acc,bg);bg=cv2.GaussianBlur(bg,(0,0),3)
    cv2.imwrite(OUT+n+'-c.webp',cv2.resize(rgb,(960,1200),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84])
    nn=np.dstack([m,N[...,1]*.5+.5,N[...,0]*.5+.5]);cv2.imwrite(OUT+n+'-n.webp',(cv2.resize(nn.astype(np.float32),(720,900),interpolation=cv2.INTER_AREA)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
    cv2.imwrite(OUT+n+'-b.webp',bg.clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80]);save_z(z,OUT+n+'-z.bin')
    np.savez_compressed(G+f'depth/{n}-w.npz',z=z.astype(np.float32),m=m.astype(np.float32))
    L=np.array([-.5,.5,.8]);L/=np.linalg.norm(L);sh1=np.clip(N@L,0,1)*.85+.12;cl=(np.dstack([sh1*.86,sh1*.92,sh1])*255*np.clip(m,0,1)[...,None]).astype(np.uint8)
    comp=(rgb*m[...,None]+np.array([60,30,18])*(1-m[...,None])).astype(np.uint8)
    sheet.append(np.vstack([cv2.resize(comp,(240,300)),cv2.resize(cl,(240,300))]));print(n,'match',round(float(r),2),'depth / face height',round(float((np.percentile(z[yi,xi],98)-np.percentile(z[yi,xi],2))/fh),2),'range',round(float(z[m>.5].min()),2),round(float(z[m>.5].max()),2),flush=True)
row=[np.hstack(sheet[i:i+9]) for i in range(0,len(sheet),9)];cv2.imwrite(B+'shots/clay.jpg',np.vstack(row),[1,82])
