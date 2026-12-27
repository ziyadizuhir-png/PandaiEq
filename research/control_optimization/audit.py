from run import *
from scipy.signal import stft
import time
audit=[]
# Same drift for all models, paired next device, contaminated, no drift and high frequency noise ablation.
for n,K in arch.items():
 B=mat(K);A=mat(E)
 g=np.random.default_rng(793);dev=g.normal(size=(64,7,1,6))@A*.35
 shared=test[:,None,None]+dev[:,:6]+g.normal(size=(64,6,3,6))@A*.24
 bad=(g.random((64,6,3,1))<.2)*(g.normal(size=(64,6,3,6))@A*.9)
 hf=g.normal(size=(64,6,3,1))*col(R)*.8
 for kind,err in [('clean',0),('hf',hf),('mixed',hf+bad),('drift',hf+bad+np.linspace(0,.3,3)[None,None,:,None]*A[0]/rms(A[0]))]:
  Y=center(shared+err)
  coef=Y@B.T@np.linalg.inv(B@B.T+.02*len(f)*np.diag(rms(B)**2))
  pred=np.median(np.median(coef,axis=2),axis=1)@B
  audit.append(dict(model=n,case=kind,held=rms(pred-test-dev[:,-1,0]).mean(),target=rms(pred-test).mean()))
save('matched',audit)
# Time-frequency ablation. Matched synthetic clips, narrow vs comparison vs transient.
rows2=[]
for hz in [105,800,7500]:
 bank=col({105:E[1],800:M,7500:R}[hz])*2
 t=np.arange(6*48000)/48000
 tone=np.sin(2*np.pi*t*hz);other=np.sin(2*np.pi*t*(3000 if hz<1000 else 500))
 for kind,y in [('narrow',.6*tone),('balanced',.13*(tone+other)),('transient',.2*(tone+other*(t<.1)))]:
  for size in [1024,4096,8192]:
   start=time.perf_counter();u,_,s=stft(y,48000,nperseg=size,noverlap=size*3//4,boundary=None,padded=False)
   mask=(u>=20)&(u<=20000);v=np.interp(np.log(u[mask]),np.log(f),bank)
   P=abs(s[mask])**2;P/=P.sum(0);mu=v@P
   V=np.sqrt(np.maximum(0,v**2@P-mu**2))
   rows2.append(dict(hz=hz,kind=kind,size=size,median=np.median(V),mean=V.mean(),energy=np.mean(v**2@P),bytes=s.nbytes,ms=1000*(time.perf_counter()-start)))
save('resolution',rows2)
# Confirm the real baseline and the direct preference comparator
assert np.max(np.abs(mat(E)-center(np.loadtxt('../data/basis.csv',delimiter=',',skiprows=1)[:,1:].T)))<1e-6
assert np.allclose(center(x),center(np.log2(f/500)))
assert len(list(csv.DictReader(open('peq.csv'))))==288
print('checks OK')
