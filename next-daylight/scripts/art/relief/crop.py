import os;ROOT=os.environ['ART_ROOT'].rstrip('/')+'/'   # working folder with in/, gpu/ and a checkout in site/
import re,cv2,os,glob
B=ROOT+'gpu/';from crops import box
os.makedirs(B+'crop',exist_ok=True)
import torch,numpy as np
from spandrel import ModelLoader
m=ModelLoader().load_from_file('esr.pth').to('mps').eval()
for n,(a,b,c,d) in box.items():
    im=cv2.cvtColor(cv2.imread(f'{B}in/{n}.jpg')[b:d,a:c],cv2.COLOR_BGR2RGB)
    with torch.no_grad(): u=m(torch.tensor(im.astype(np.float32)/255).permute(2,0,1)[None].to('mps')).clamp(0,1)[0].permute(1,2,0).cpu().numpy()*255
    u=cv2.resize(u,(1200,1500),interpolation=cv2.INTER_AREA);o=cv2.resize(im,(1200,1500),interpolation=cv2.INTER_LANCZOS4).astype(np.float32);k=.6 if c-a<850 else .3
    assert cv2.imwrite(f'{B}crop/{n}.png',cv2.cvtColor(np.clip(k*u+(1-k)*o,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR)),n;torch.mps.empty_cache();continue
for n,(a,b,c,d) in {}.items(): cv2.imwrite(f'{B}crop/{n}.png',cv2.resize(cv2.imread(f'{B}in/{n}.jpg')[b:d,a:c],(1200,1500),interpolation=cv2.INTER_LANCZOS4))
print(len(box))
