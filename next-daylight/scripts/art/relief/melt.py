import os;ROOT=os.environ['ART_ROOT'].rstrip('/')+'/'   # working folder with in/, gpu/ and a checkout in site/
# Viscoplastic material point melt of the portrait relief on the Mac GPU (Taichi, Metal).
# Return mapping after Yue et al. 2015. The face is a slab of wax on a wall. Heat climbs from the
# jaw to the eyes. Tracer points on the skin ride the flow, so the photograph melts with the wax.
import sys,time,json,numpy as np,taichi as ti
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a);g=lambda k,d:type(d)(A.get(k,d))
B=ROOT+'gpu/'
dx=g('dx',.02);SEC=g('sec',5.0);FR=g('frames',64);DT=g('dt',2.4e-4);ETA=g('eta',.55);TY=g('ty',.35);GR=g('g',9.8);SLIP=g('slip',.5)
START,SPAN,WARM=g('start',.1),g('span',2.9),g('warm',.8);MU,KK=g('mu',160.),g('k',500.);OUT=A.get('out','melt');TH=g('th',.17);STICK=g('stick',14.)
ti.init(arch=ti.metal,default_fp=ti.f32,device_memory_GB=3.,offline_cache=True)
R=np.load(B+'relief.npy').astype(np.float32);H,W=R.shape[:2];ASP=H/W;z,mat,order=R[...,0],R[...,1],R[...,2]
zb=float(np.percentile(z[mat>.5],1))-.06;z=np.maximum(z,zb+.05)
org=np.array([-.78,-ASP/2-1.2,zb-3*dx],np.float32);dim=np.array([1.56,ASP+1.2+.12,float(z.max())-zb+.3+3*dx]);N=np.ceil(dim/dx).astype(int);nx,ny,nz=map(int,N);inv=1/dx
rng=np.random.default_rng(3);c=dx/2;xs=np.arange(-.5,.5,c);ys=np.arange(-ASP/2,ASP/2,c);X,Y=np.meshgrid(xs,ys)
ui=np.clip(((X+.5)*W).astype(int),0,W-1);vi=np.clip(((ASP/2-Y)/ASP*H).astype(int),0,H-1);zf=z[vi,ui];ok=mat[vi,ui]>.42;pts=[];od=[]
for k in range(int((z.max()-zb)/c)+1):
    Z=zb+k*c+.1*dx;s=ok&(Z<zf-.1*dx)&(Z>zf-TH);pts.append(np.stack([X[s],Y[s],np.full(s.sum(),Z)],1));od.append(order[vi,ui][s])
P=np.concatenate(pts).astype(np.float32);P+=rng.uniform(-.5,.5,P.shape).astype(np.float32)*c*.8;P[:,2]=np.maximum(P[:,2],zb+.1*dx);O=np.concatenate(od).astype(np.float32);n=len(P)
GX,GY=144,180;tu,tv=np.meshgrid(np.linspace(0,1,GX),np.linspace(0,1,GY));ti_=np.clip((tu*W).astype(int),0,W-1);tj=np.clip((tv*H).astype(int),0,H-1);inside=mat[tj,ti_]>.42
TP=np.stack([tu-.5,ASP/2-tv*ASP,np.where(inside,z[tj,ti_]-.4*dx,z[tj,ti_])],-1).reshape(-1,3).astype(np.float32);TO=order[tj,ti_].reshape(-1).astype(np.float32);m=len(TP)
x=ti.Vector.field(3,ti.f32,n);v=ti.Vector.field(3,ti.f32,n);C=ti.Matrix.field(3,3,ti.f32,n);b=ti.Matrix.field(3,3,ti.f32,n);J=ti.field(ti.f32,n);o=ti.field(ti.f32,n)
tx=ti.Vector.field(3,ti.f32,m);to=ti.field(ti.f32,m);gv=ti.Vector.field(3,ti.f32,(nx,ny,nz));gm=ti.field(ti.f32,(nx,ny,nz));gf=ti.field(ti.f32,(nx,ny,nz))
x.from_numpy(P);o.from_numpy(O);tx.from_numpy(TP);to.from_numpy(TO);b.from_numpy(np.tile(np.eye(3,dtype=np.float32),(n,1,1)));J.fill(1.);core=ti.field(ti.f32,(nx,ny,nz))
gx=org[0]+np.arange(nx)*dx;gy=org[1]+np.arange(ny)*dx;gz=org[2]+np.arange(nz)*dx;GXX,GYY=np.meshgrid(gx,gy,indexing='ij')
cu=np.clip(((GXX+.5)*W).astype(int),0,W-1);cv_=np.clip(((ASP/2-GYY)/ASP*H).astype(int),0,H-1);inn=(np.abs(GXX)<.5)&(np.abs(GYY)<ASP/2)&(mat[cv_,cu]>.42)
top=np.where(inn,z[cv_,cu]-TH,-9.);core.from_numpy(np.clip((top[...,None]-gz[None,None])/dx+.5,0,1).astype(np.float32))
ORG=ti.Vector([float(q) for q in org]);vol=c**3;wall=3
print('particles',n,'skin points',m,'grid',(nx,ny,nz),'steps',int(SEC/DT),flush=True)
@ti.func
def heat(t,q): return ti.math.clamp((t-START-q*SPAN)/WARM,0.,1.)
@ti.func
def weights(f): return [0.5*(1.5-f)**2,0.75-(f-1.)**2,0.5*(f-0.5)**2]
@ti.kernel
def step(t:ti.f32):
    for I in ti.grouped(gm): gv[I]=ti.Vector.zero(ti.f32,3);gm[I]=0.;gf[I]=0.
    for p in range(n):
        q=(x[p]-ORG)*inv;I=ti.cast(q-.5,ti.i32);f=q-I;w=weights(f)
        if I[1]>1:
            j=J[p];bb=b[p]*j**(-2./3.);dev=bb-ti.Matrix.identity(ti.f32,3)*(bb.trace()/3.);pr=.5*KK*(j*j-1.)
            if j>1.: pr*=.05
            tau=dev*MU+ti.Matrix.identity(ti.f32,3)*pr;h=heat(t,o[p]);Q=tau*(-DT*vol*4.*inv*inv)+C[p]*vol
            for a in ti.static(range(3)):
                for d in ti.static(range(3)):
                    for e in ti.static(range(3)):
                        D=ti.Vector([a,d,e]);ww=w[a][0]*w[d][1]*w[e][2];K=I+D
                        gv[K]+=ww*(v[p]*vol+Q@((D-f)*dx));gm[K]+=ww*vol
                        if h<=0.: gf[K]+=ww*vol
    for i,j,k in gm:
        ms=gm[i,j,k]
        if ms>1e-13:
            u=gv[i,j,k]/ms;u[1]-=GR*DT
            if core[i,j,k]>0.:
                s=ti.exp(-STICK*DT*10.*core[i,j,k]);u[0]*=s;u[1]*=s;u[2]=ti.max(u[2],0.)
            if k<=1: u[2]=ti.max(u[2],0.)
            if i<3 or i>nx-4: u[0]=0.
            if k>nz-4: u[2]=ti.min(u[2],0.)
            fr=gf[i,j,k]/ms;gv[i,j,k]=u*(1.-ti.math.smoothstep(.25,.75,fr))
    for p in range(m):
        if heat(t,to[p])>0.:
            q=(tx[p]-ORG)*inv;I=ti.cast(q-.5,ti.i32);f=q-I;w=weights(f)
            if I[1]>1 and I[0]>0 and I[0]<nx-3 and I[2]>=0 and I[2]<nz-3:
                nv=ti.Vector.zero(ti.f32,3);sm=0.
                for a in ti.static(range(3)):
                    for d in ti.static(range(3)):
                        for e in ti.static(range(3)):
                            K=I+ti.Vector([a,d,e]);ww=w[a][0]*w[d][1]*w[e][2]
                            if gm[K]>1e-13: nv+=gv[K]*ww;sm+=ww
                if sm>.02: tx[p]+=nv*(DT/sm)
    for p in range(n):
        q=(x[p]-ORG)*inv;I=ti.cast(q-.5,ti.i32);f=q-I;w=weights(f);h=heat(t,o[p])
        if I[1]>1:
            if h<=0.: v[p]=ti.Vector.zero(ti.f32,3);C[p]=ti.Matrix.zero(ti.f32,3,3)
            else:
                nv=ti.Vector.zero(ti.f32,3);nC=ti.Matrix.zero(ti.f32,3,3)
                for a in ti.static(range(3)):
                    for d in ti.static(range(3)):
                        for e in ti.static(range(3)):
                            D=ti.Vector([a,d,e]);u=gv[I+D];ww=w[a][0]*w[d][1]*w[e][2];nv+=u*ww;nC+=u.outer_product(D-f)*(4.*inv*ww)
                v[p]=nv;C[p]=nC;x[p]+=nv*DT
                F=ti.Matrix.identity(ti.f32,3)+nC*DT;j=ti.math.clamp(J[p]*(1.+DT*nC.trace()),.7,1.08);J[p]=j
                be=F@b[p]@F.transpose();be*=ti.max(be.determinant(),1e-6)**(-1./3.);tr=be.trace()/3.
                s=(be-ti.Matrix.identity(ti.f32,3)*tr)*MU;sn=s.norm()+1e-9;e2=ETA*(1.+30.*(1.-h)**2);y=.8165*TY*(1.+20.*(1.-h)**2)
                if sn>y: s*=(sn-(sn-y)/(1.+e2/(2.*MU*tr*DT)))/sn
                b[p]=(s/MU+ti.Matrix.identity(ti.f32,3)*tr)*j**(2./3.)
S=int(SEC/DT);every=S//(FR-1);out=[tx.to_numpy()];t0=time.time()
for s in range(1,S+1):
    step(s*DT)
    if s%every==0 and len(out)<FR:
        a=tx.to_numpy();out.append(a)
        if len(out)%8==0:
            print(f'frame {len(out)} t={s*DT:.2f} wall={time.time()-t0:.0f}s drop={np.mean((TP[:,1]-a[:,1])[inside.ravel()]):.3f} nan={np.isnan(a).any()}',flush=True)
            if np.isnan(a).any(): break
np.savez_compressed(B+OUT+'.npz',f=np.stack(out).reshape(len(out),GY,GX,3).astype(np.float32),inside=inside,order=TO.reshape(GY,GX),meta=json.dumps(dict(start=START/SEC,span=SPAN/SEC,warm=WARM/SEC)))
print('saved',len(out),'frames',round(time.time()-t0),'s',flush=True)
