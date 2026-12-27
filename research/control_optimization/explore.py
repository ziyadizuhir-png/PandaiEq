# run after run.py. Uses same test generator, never tunes on holdout.
from run import *
import matplotlib as mpl
mpl.use('Agg')
import matplotlib.pyplot as plt
trials=[];robust=[];ad=[]
for n in ['A','B','C','D','E','F','G','H','I']:
 K=arch[n];B=mat(K);N=len(K);rng=np.random.default_rng(190)
 # Stress from independent controlled artifacts in same coordinates
 for tag,artifact in dict(seal=-3*col(E[1]),resonance=4*np.exp(-.5*((x-np.log2(7500/1000))/.13)**2),unit=1.5*col(M),tilt=.25*x).items():
  for domain,lo in [('711',100),('5128',20)]:
   use=(f>=lo)&(f<8000)
   ref=read(next(Path('../../references/jm1-df-pilot-v1').glob('*-'+domain+'-*')),None)
   assert np.isfinite(ref).all()
   # R - (R + perturbation), no cross rig pairing
   A=center(B[:,use]);e=center((ref-(ref+artifact))[use]);z=e@np.linalg.pinv(A)
   robust.append(dict(model=n,domain=domain,case=tag,rms=rms(e),absorbed=rms(z@B),remaining=rms(e-z@A),z=json.dumps(z.tolist())))
 for noise in [.08,.35]:
  # Perceptual choice proxy: noisy squared loss comparisons, independent continuous adjustments
  scales=rms(B);bounds=np.array([[min(table(k)[0]),max(table(k)[0])] for k in K]).T
  opt=test@np.linalg.pinv(B);ix=np.arange(64);loss=lambda z:rms(z@B-test)**2
  for mode in ['manual','reverse','anchored','blind','active','hybrid','rating','broadFirst']:
   g=np.random.default_rng(19);z=np.zeros((64,N));var=np.ones_like(z)
   if mode=='anchored':z[:,K.index(E[1]) if E[1] in K else 1]=3
   for t in range(24):
    j=np.full(64,t%N)
    if mode=='reverse':j=N-1-j
    if mode=='broadFirst' and t<6:j[:]=[0,1,N-1][t%3]
    if mode=='active':j=(var+g.random(z.shape)*.01).argmax(1)
    u=(ix,j);a=z.copy();b=z.copy();sd=noise/scales[j]
    if mode in ['manual','reverse','anchored','broadFirst'] or (mode=='hybrid' and t<N):
     z[u]+=np.sum((test-z@B)*B[j],1)/np.sum(B[j]**2,1)+g.normal(size=64)*sd
    else:
     step=.45/(1+t//N)/scales[j]
     a[u]+=step;b[u]-=step
     a,b=np.clip(a,*bounds),np.clip(b,*bounds)
     diff=loss(a)-loss(b)+g.normal(size=64)*noise
     if mode=='rating':z=np.where((loss(a)+g.normal(size=64)*noise<loss(z))[:,None],a,z)
     else:
      z=np.where((diff<0)[:,None],a,b);var[u]*=.55
    z=np.clip(z,*bounds)
    if t+1 in [6,12,24]:trials.append(dict(model=n,noise=noise,method=mode,n=t+1,mean=np.sqrt(loss(z)).mean(),p90=np.quantile(np.sqrt(loss(z)),.9)))
save('discovery',trials);save('sensitivity',robust)
# Adaptive upper bound. Select shape from held-out observed session, then test on underlying clean shape.
for sigma in [0,.5,1.5]:
 g=np.random.default_rng(4);Y=test+sigma*center(g.normal(size=(len(test),6))@mat(E))
 for group in ['W','C']:
  candidates=[E]+[[k if j[0]==group else j for j in E] for k in D if k[0]==group]
  preds=np.array([proj(Y,mat(c)) for c in candidates])
  pick=rms(preds-Y).argmin(0)
  ad.append(dict(group=group,noise=sigma,fixed=rms(preds[0]-test).mean(),adaptive=rms(preds[pick,np.arange(len(Y))]-test).mean(),choices=len(set(pick))))
save('adaptive',ad)
# Independent family including sparse resonances
xx=np.log2(f)
alt=norm(np.exp(-.5*((xx-rng.uniform(xx.min(),xx.max(),(64,1)))/rng.uniform(.16,.52,(64,1)))**2))
alt=center(alt)
for n,K in arch.items():
 a,_,b=fit(alt,K);report(n,alt,a,b,'local')
summary=[]
for kind in ['hold','HarmanVariants','local','1dB','cap3','relaxed']:
 for n in dict.fromkeys(r['model'] for r in rows if r['set']==kind):
  a=[r for r in rows if r['model']==n and r['set']==kind]
  summary.append(dict(model=n,set=kind,**{k:round(np.median([r[k] for r in a]),5) if a[0][k]!=None else '' for k in ['rms','erb','peak','sat','20','500','1500','6000','9000']},p90=np.quantile([r['rms'] for r in a],.9),worst=max(r['peak'] for r in a),wins=sum(r['rms']<e['rms']-1e-9 for r,e in zip(a,[r for r in rows if r['model']=='E' and r['set']==kind]))))
save('summary',summary)
fig,ax=plt.subplots(2,3,figsize=(14,7),layout='constrained')
for j,n in enumerate(['E','I']):
 a=ax[0,j];a.semilogx(f,mat(arch[n]).T);a.set_title(n+' · centered 1 unit (dB)');a.legend(arch[n],fontsize=7)
a=ax[0,2];a.imshow(np.corrcoef(mat(arch['H'])),cmap='coolwarm',vmin=-1,vmax=1);a.set_title('H · Pearson log Hz')
for fun in [a.set_xticks,a.set_yticks]:fun(range(8),list('TBWVCAMR'))
for n in 'EFGHI':
 a=ax[1,0];a.semilogy(np.linalg.svd(mat(arch[n])/np.linalg.norm(mat(arch[n]),axis=1)[:,None],compute_uv=False),label=n,marker='o')
 a=ax[1,1];a.plot(np.sort([r['rms'] for r in rows if r['set']=='hold' and r['model']==n]),label=n)
 a=ax[1,2];a.plot([1,3,6],[r['held'] for r in learn if r['model']==n and r['sessions']==3 and r['bad']==.2 and r['reg']==.02 and r['agg']=='median'],label=n,marker='.')
for a,t in zip(ax[1],['Singular values · index from 0','Held-out RMS dB · sorted cases','New IEM mean RMS dB · device count']):
 a.legend(fontsize=8);a.set_title(t)
plt.rcParams['svg.fonttype']='none';plt.rcParams['svg.hashsalt']='wp17';fig.savefig('results.svg',metadata={'Date':None})
