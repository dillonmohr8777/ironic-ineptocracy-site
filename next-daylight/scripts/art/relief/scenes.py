import os;ROOT=os.environ['ART_ROOT'].rstrip('/')+'/'   # working folder with in/, gpu/ and a checkout in site/
# measured depth for every scene photograph, one at a time
import glob,os,sys,cv2,numpy as np,subprocess
from pack_z import save_z
B=ROOT;OUT=B+'site/next-daylight/public/scenes/';os.makedirs(OUT,exist_ok=True)
src={os.path.splitext(os.path.basename(f))[0]:f for f in glob.glob(B+'scenes/raw/*.*') if f.endswith(('png','jpg','jpeg','webp'))}
R=B+'site/images/social/generated-scenes/raw/';src['philadelphia']=R+'philadelphia-tracked-by-alec.png';src['file']=R+'garnier-dossier-file.png'
todo=[]
for n,f in src.items():
    if os.path.exists(OUT+n+'-z.bin') and os.path.getmtime(OUT+n+'-z.bin')>os.path.getmtime(f): continue
    im=cv2.imread(f);h,w=im.shape[:2];t=1.6
    if w/h>t: c=int(h*t);x=(w-c)//2;im=im[:,x:x+c]
    else: c=int(w/t);y=(h-c)//2;im=im[y:y+c]
    im=cv2.resize(im,(1536,960),interpolation=cv2.INTER_AREA if im.shape[1]>1536 else cv2.INTER_LANCZOS4);p=f'sc/{n}.png';assert cv2.imwrite(p,im);todo.append((n,p,im))
if todo:
    subprocess.run([sys.executable,'depth.py',*[p for _,p,_ in todo]],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for n,p,im in todo:
        d=np.load(B+f'gpu/depth/{n}.npy');lo,hi=np.percentile(d,1),np.percentile(d,99.5);z=np.clip((d-lo)/(hi-lo),0,1)**.85
        g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
        z=cv2.bilateralFilter(z.astype(np.float32),9,.08,9);z=cv2.GaussianBlur(z,(0,0),2.5)*.30-.17                      # room depth, about a third of the picture's width
        assert cv2.imwrite(OUT+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,80]);save_z(z,OUT+n+'-z.bin',193,121);print(n,os.path.getsize(OUT+n+'.webp')//1024,'KB +',os.path.getsize(OUT+n+'-z.bin')//1024,'KB',flush=True)
print('ready',len(glob.glob(OUT+'*.webp')))
