import os;ROOT=os.environ['ART_ROOT'].rstrip('/')+'/'   # working folder with in/, gpu/ and a checkout in site/
import torch,cv2,numpy as np,glob,os,sys,time
from transformers import AutoModelForDepthEstimation
B=ROOT+'gpu/';D='mps'
m=AutoModelForDepthEstimation.from_pretrained('LiheYoung/depth-anything-large-hf').to(D).eval()  # Apache 2.0
M=torch.tensor([.485,.456,.406],device=D).view(1,3,1,1);S=torch.tensor([.229,.224,.225],device=D).view(1,3,1,1)
@torch.no_grad()
def run(rgb,side):
    h,w=rgb.shape[:2];s=side/min(h,w);H,W=round(h*s/14)*14,round(w*s/14)*14
    x=torch.tensor(cv2.resize(rgb,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255).permute(2,0,1)[None].to(D)
    d=m(((x-M)/S)).predicted_depth[0].float().cpu().numpy();return cv2.resize(d,(w,h),interpolation=cv2.INTER_CUBIC)
def norm(d): lo,hi=np.percentile(d,1),np.percentile(d,99);return (d-lo)/(hi-lo)
files=sys.argv[1:] or sorted(glob.glob(B+'crop/*.png'))
t=time.time()
for f in files:
    rgb=cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB);n=os.path.splitext(os.path.basename(f))[0]
    a=norm(run(rgb,518));b=norm(run(rgb,1036));bf=norm(run(rgb[:,::-1],1036)[:,::-1]);b=(b+bf)/2
    k=rgb.shape[1]/18                                  # global shape from the coarse pass, features from the fine pass
    d=cv2.GaussianBlur(a,(0,0),k)+(b-cv2.GaussianBlur(b,(0,0),k))
    np.save(B+f'depth/{n}.npy',d.astype(np.float32));torch.mps.empty_cache();print(n,rgb.shape,round(time.time()-t,1),flush=True)
