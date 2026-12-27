from run import *
# Alternative bases and blind search in common synthetic shape space
out=[];effects=[]
for name in ['E','F','H','I']:
 K=arch[name];B=mat(K);m=len(K)
 # orthogonal rotation preserves subspace only without bounds
 Q=np.linalg.qr(B.T)[0].T
 assert np.max(abs(proj(test,B)-proj(test,Q)))<1e-9
 # quantify tilt conflict in actual two-control lattice
 if name=='E':
  for pivot in [500,1000,2000]:
   t=np.log2(f/pivot)
   print(pivot,np.corrcoef(t,B[1])[0,1],rms(center(.1*t+col(E[1])*.5)))
  print('compensated extremes',np.ptp(B[0]-proj(B[0],B[1:])))
  for j,k in enumerate(K):
   g,v=table(k);effects.append(dict(key=k,nonlinear=max(rms(center(v)-g[:,None]*B[j])),rank=np.linalg.matrix_rank(B)))
 # nearest reference menu and kernel ridge active rating versus random
 rg=np.random.default_rng(77)
 for label,candidates in [('unbound',proj(train,B)),('grid',center(fit(train,K)[0]))]:
  anchors=np.vstack([np.zeros(len(f)),candidates])
  A=np.linalg.norm(anchors[:,None]-anchors,axis=-1)**2/len(f)
  kernel=np.exp(-A/4)
  losses=rms(anchors[None,:,:]-test[:,None,:])**2
  for sigma in [.08,.35]:
   noise=rg.normal(size=losses.shape)*sigma
   for policy in ['random','uncertainty','lowerBound','interpolate']:
    logs=[]
    for i,row in enumerate(losses):
     g=np.random.default_rng(780+i);idx=[0]
     errs=[]
     for step in range(1,25):
      y=row[idx]+noise[i,idx];best=idx[y.argmin()]
      if step in (6,12,24):errs.append(np.sqrt(row[best]))
      if policy in ['random','interpolate']:j=g.permutation(len(row));j=next(t for t in j if t not in idx)
      else:
       k=kernel[:,idx];V=np.linalg.solve(k[idx]+np.eye(step)*sigma**2,k.T)
       mean=y.mean()+(y-y.mean())@V;sd=np.sqrt(np.maximum(0,1-(k*V.T).sum(1)))
       acq=(mean if policy=='lowerBound' else 0)-1.5*sd;acq[idx]=np.inf;j=acq.argmin()
      if policy=='interpolate' and step==24:
       a,b=np.array(idx)[np.argsort(y)[:2]];mid=(anchors[a]+anchors[b])/2
       val=rms(mid-test[i]);errs.append(val if val**2+g.normal()*sigma<y.min() else errs[-1])
      idx.append(j)
     logs.append(errs)
    for trials,err in zip([6,12,24,25],np.mean(logs,0)):
     out.append(dict(model=name,menu=label,noise=sigma,policy=policy,trials=trials,mean=err))
save('menu',out);save('nonlinear',effects)
