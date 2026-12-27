import numpy as np, json,csv,hashlib,sys,subprocess,urllib.request
from pathlib import Path
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import CubicSpline
cache=Path(sys.argv[1]);cache.mkdir(exist_ok=True)
sources=list(csv.reader(open('../data/public_sources.csv')))[1:]
for i,(line,yr) in enumerate(zip(open('hashes'),['2016','2017-1','2017-2'])):
 sources.append([str(i+13),sources[0][1].replace('2019',yr),line.split()[0]])
for i,url,sha in sources:
 p=cache/(i+'.csv')
 if not p.exists():p.write_bytes(urllib.request.urlopen(url).read())
 assert hashlib.sha256(p.read_bytes()).hexdigest()==sha,(p,sha)
d=json.loads(subprocess.check_output(['node','basis.mjs']))
f=np.array(d['f']);x=np.log2(f/1000);D=d['out'];rng=np.random.default_rng(1701)
def center(a):return a-a.mean(-1,keepdims=True)
def rms(a):return np.sqrt(np.mean(a*a,axis=-1))
def save(name,rows):
 with open(name+'.csv','w') as t:
  w=csv.DictWriter(t,rows[0]);w.writeheader();w.writerows(rows)
def table(k,step=1,cap=False):
 if k=='T':return np.arange(-10,11)*.1,np.arange(-10,11)[:,None]*.1*x
 m=3 if k[0] in 'WMR' or cap else 4
 a=np.arange(-24,49,step*2,dtype=int) if k[0]=='B' and not cap else np.arange(-4*m,4*m+1,step*2,dtype=int)
 return a/4,np.array(D[k]['y'])[24+a]
def col(k):return x if k=='T' else np.array(D[k]['y'][28])
def mat(keys):return center(np.array([col(k) for k in keys]))
E=['T','B,105,1','W,300,0.8','V,2000,0.8','C,5000,1','A,10000,1']
M='M,800,1';R='R,7500,1.5';H='H,4000,1'
arch=dict(A=[E[1],H],B=[E[1],'V,3000,0.8',H],C=E[:2]+E[3:],D=E[1:],E=E,F=E+[M],G=E+[R],H=E+[M,R])
def curves(n):
 return center(np.array([gaussian_filter1d(rng.normal(size=len(f)),rng.uniform(7,38)) for _ in range(n)]))
def norm(a):return a/rms(a)[:,None]*rng.uniform(.45,2,(len(a),1))
train=norm(curves(64));test=norm(curves(64))
def proj(Y,X):return Y@np.linalg.pinv(X)@X
def score(K):return rms(train-proj(train,mat(K))).mean()
search=[]
for nm in 'EFG':
 keys=arch[nm].copy()
 for j in (range(1,6) if nm=='E' else [6]):
  opts=[k for k in D if k[0]==keys[j][0]]
  for k in opts:search.append(dict(base=nm,k=k,train=score(keys[:j]+[k]+keys[j+1:])))
  keys[j]=min(search[-len(opts):],key=lambda a:a['train'])['k']
 arch[dict(E='I',F='Mopt',G='Ropt')[nm]]=keys
save('search',search)
def fit(Y,K,step=1,cap=False):
 grids=[table(k,step,cap) for k in K];B=mat(K)
 z=Y@np.linalg.pinv(B);P=np.zeros_like(Y);idx=np.arange(len(Y))
 for j,(g,v) in enumerate(grids):
  a=np.abs(z[:,j,None]-g).argmin(1);z[:,j]=g[a];P+=v[a]
 for _ in range(6):
  for j,(g,v) in enumerate(grids):
   P-=v[np.abs(z[:,j,None]-g).argmin(1)]
   V=center(v);i=(np.sum(V*V,1)-2*(Y-center(P))@V.T).argmin(1)
   P+=v[i];z[:,j]=g[i]
 sat=np.mean([(z[:,i]==g[0])|(z[:,i]==g[-1]) for i,(g,v) in enumerate(grids)],0)
 return P,z,sat
def read(p,sep=','):
 a,b=np.loadtxt(p,delimiter=sep,skiprows=int(sep==','),unpack=True)
 assert np.all(np.diff(a)>0) and np.isfinite(b).all()
 return np.interp(np.log(f),np.log(a),b,left=np.nan,right=np.nan)
pub=np.array([read(cache/f'{i}.csv') for i in [0,13,14,15]])
ok=np.isfinite(pub).all(0);assert ok[:-1].all()
# Evaluate common coverage only; zero-weight missing endpoint handled by fitting subset below
rows=[];ind=[];spec={};learn=[];add=[];jac=[]
w=f/(f+229)
def report(n,Y,P,s,kind,mask=np.ones(len(f),bool)):
 e=center((Y-P)[:,mask]);u=w[mask];ew=e-(e@u/u.sum())[:,None]
 for i,r in enumerate(e):
  rows.append(dict(model=n,set=kind,id=i,rms=rms(r),erb=np.sqrt(np.average(ew[i]**2,weights=u)),peak=abs(r).max(),sat=s[i],**{str(a):rms(r[(f[mask]>=a)&(f[mask]<b)]) for a,b in zip([20,500,1500,6000,9000],[500,1500,6000,9000,21000])}))
for n,K in arch.items():
 B=mat(K);P,z,s=fit(test,K);report(n,test,P,s,'hold')
 spec[n]=dict(keys=K,shapes=[None if k=='T' else D[k]['k'] for k in K],settings=z[[0,1,2]].tolist())
 for step,cap,kind in [(2,False,'1dB'),(1,True,'cap3')]:
  a,_,b=fit(test,K,step,cap);report(n,test,a,b,kind)
 for j,key in enumerate(K):
  rest=np.delete(B,j,0);e=B[j]-proj(B[j],rest)
  add.append(dict(model=n,key=key,unique=rms(e),fraction=rms(e)/rms(B[j])))
 for level in [-1,0,1]:
  J=[]
  for k in K:
   g,v=table(k);i={-1:0,0:len(g[g<0]),1:len(g)-2}[level]
   J.append((v[i+1]-v[i])/(g[i+1]-g[i]))
  for name,u in [('log',np.ones(len(f))),('erb',w),('uncertain',np.where(f>=6000,.15,1))]:
   A=np.array(J);A=(A-np.average(A,axis=1,weights=u)[:,None])*np.sqrt(u/u.sum())
   L=A/np.linalg.norm(A,axis=1)[:,None];U,S,V=np.linalg.svd(L,full_matrices=False);p=S/S.sum()
   ind.append(dict(model=n,level=level,grid=name,rank=np.linalg.matrix_rank(L),effective=np.exp(-p@np.log(p)),condition=S[0]/S[-1],values=json.dumps(S.tolist()),weak=json.dumps(U[:,-1].tolist()),correlation=json.dumps((L@L.T).tolist())))
 # true common-support publication delta, independent of shape search
 old=table
 def subset(k,*args):
  g,v=old(k,*args);return g,v[:,ok]
 table=subset;oldmat=mat;mat=lambda keys:center(oldmat(keys)[:,ok])
 Y=center((pub[1:]-pub[0])[:,ok]);a,_,b=fit(Y,K);table=old;mat=oldmat
 report(n,np.pad(Y,((0,0),(0,len(f)-sum(ok)))),np.pad(a,((0,0),(0,len(f)-sum(ok)))),b,'HarmanVariants',ok)
 # repeated device bias and held-out device in common acoustic space
 for devices in [1,3,6]:
  for sessions in [1,3]:
   for bad in [0,.2]:
    g=np.random.default_rng(1702);shape=(64,devices,sessions,len(f))
    bias=g.normal(size=(64,devices+1,1,6))@mat(E)*np.array(1.)*.35
    noise=g.normal(size=shape[:-1]+(6,))@mat(E)*.24
    drift=np.linspace(0,.3,sessions)[None,None,:,None]*B[0]/rms(B[0])
    obs=test[:,None,None,:]+bias[:,:devices]+noise+drift+g.normal(size=shape[:-1]+(1,))*col(R)*.8
    obs+=(g.random(shape[:-1]+(1,))<bad)*g.normal(size=shape[:-1]+(6,))@mat(E)*.9
    for lam in [0,.02]:
     coef=(center(obs)@B.T)@np.linalg.inv(B@B.T+lam*len(f)*np.diag(rms(B)**2))
     for agg in [np.mean,np.median]:
      est=agg(agg(coef,axis=2),axis=1);pred=est@B
      learn.append(dict(model=n,devices=devices,sessions=sessions,bad=bad,reg=lam,agg=agg.__name__,target=rms(pred-test).mean(),held=rms(pred-test-bias[:,-1,0]).mean(),paramShape=rms((est-test@np.linalg.pinv(B))*rms(B)).mean(),variance=np.var(coef*rms(B),axis=(1,2)).mean(),repeat=rms((coef[:,:,0]-coef[:,:,-1])@B).mean() if sessions>1 else 'NA'))
save('independence',ind);save('unique',add);save('learning',learn)
json.dump(spec,open('models.json','w'),indent=1)
for n,B in [('PCA6',np.linalg.svd(train,full_matrices=False)[2][:6]),('Spline6',center(CubicSpline(np.linspace(x.min(),x.max(),7),np.eye(7))(x).T)[:6]),('ERB6',center(np.array([np.exp(-.5*((np.log(f+229)-i)/.63)**2) for i in np.linspace(*np.log(f[[0,-1]]+229),6)])))]:
 report(n,test,proj(test,B),[None]*64,'relaxed')
save('scores',rows)
