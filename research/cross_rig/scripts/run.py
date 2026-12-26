"""Run from repository root. No raw input in the output tree."""
import csv, hashlib, json, os, pathlib, sys, urllib.request
import numpy as np
from scipy.ndimage import gaussian_filter1d
root=pathlib.Path(__file__).resolve().parents[1]
cache=pathlib.Path(os.getenv('WP16','/tmp/wp16'))
refs=pathlib.Path('references/jm1-df-pilot-v1')
def write(name,rows):
    with (root/name).open('w') as out:
        w=csv.writer(out,lineterminator='\n')
        for r in rows:
            w.writerow([round(float(v),6) if isinstance(v,float) else v for v in r])
def read(p,h):
    if hashlib.sha256(p.read_bytes()).hexdigest()!=h: raise ValueError(str(p))
    a=p.name.endswith('a')
    f,y=np.loadtxt(p,delimiter=',' if a else None,skiprows=int(a),unpack=True)
    if not (np.isfinite([f,y]).all() and f[0]>0 and np.min(np.diff(f))>0 and
            np.max(np.diff(np.log2(f)))<=1/6 and f[0]<=20 and f[-1]>=19955.54):
        raise ValueError('invalid or incomplete')
    return np.log2(f),y
def project(curve,f,norm):
    x,y=curve
    def at(v): return np.interp(np.log2(v),x,y,left=np.nan,right=np.nan)
    a=at(f)-(np.median(at(np.geomspace(500,1500,101))) if norm=='region' else at(norm))
    if not np.isfinite(a).all(): raise ValueError('outside support')
    return a
def folds(y,d,f,i):
    train=np.delete(y,i,axis=0)
    m=np.median(train,axis=0)
    s=1.4826*np.median(abs(train-m),axis=0)
    h=m.copy()
    for _ in range(10):
        w=np.minimum(1,1.345*np.maximum(.05,s)/np.maximum(abs(train-h),1e-9))
        h=(train*w).sum(0)/w.sum(0)
    k=1/(1+s*s)
    return dict(identity=0*d,D=d,mean=train.mean(0),median=m,Huber=h,
                smooth=gaussian_filter1d(m,(len(f)-1)/np.log2(f[-1]/20)/12),
                G=k*m+(1-k)*d), (f>=100)&(f<8000)&(s<=1)
def stats(e,f):
    a=np.abs(e)
    return [a.mean(),np.sqrt(np.mean(e**2)),np.sqrt(np.average(e**2,weights=np.where(f<8000,1,.15))),
            np.median(a),a.max(),f[a.argmax()],e.mean(),e.var(),np.mean(a>2)]
def main():
    cache.mkdir(parents=True,exist_ok=True)
    files=list(csv.DictReader((root/'Dataset_Manifest.csv').open()))
    data=[]
    for j in files:
        p=cache/j['id']
        if not p.exists():
            b=urllib.request.urlopen(j['url'],timeout=30).read()
            if hashlib.sha256(b).hexdigest()!=j['sha256']: raise ValueError('source drift')
            p.write_bytes(b)
        data.append(read(p,j['sha256']))
    names=[j['model'] for j in files[::2]]
    assert len(set(names))==len(names) and names==[j['model'] for j in files[1::2]]
    r={j['id'].split('-')[-1]:read(refs/j['path'],j['sha256']) for j in json.loads((refs/'manifest.json').read_text())['curves']}
    rows=['model method scope coverage mae rms wrms medAbs maxAbs worstHz bias variance fracAbove2'.split()]
    sens=[['grid','norm','smoothingSigmaOct','method','medianFoldRMS','worstFoldRMS','worstPoint']]
    bands=[['lo','hiExclusive','method','medianFoldRMS','worstFoldRMS','worstPoint','meanBias','medianAcrossModelSD']]
    js=[]
    for n,norm,smooth in [(961,1000,0),(241,1000,0),(961,500,0),(961,'region',0),(961,1000,1/12)]:
        f=np.geomspace(20,19955.54,n)
        def align(c):
            a=project(c,f,norm)
            return gaussian_filter1d(a,smooth*(n-1)/np.log2(f[-1]/20)) if smooth else a
        a,b=np.array(list(map(align,data))).reshape(-1,2,n).transpose(1,0,2)
        ra,rb=align(r['711']),align(r['5128'])
        d=rb-ra
        y=b-a
        assert np.allclose(d-y,(a-ra)-(b-rb))
        primary=n==961 and norm==1000 and not smooth
        err={}
        for i,name in enumerate(names):
            est,mask=folds(y,d,f,i)
            for method,t in est.items():
                e=t-y[i]
                err.setdefault(method,[]).append(e)
                if primary:
                    rows.append([name,method,'full',1,*stats(e,f)])
                    if mask.any() and method in ('D','median','G','identity'):
                        rows.append([name,method,'masked',mask.mean(),*stats(e[mask],f[mask])])
            if primary:
                js.append(dict(name=name,f=f.tolist(),native=b[i].tolist(),mean=(a[i]+est["mean"]).tolist(),D=(a[i]+d).tolist(),
                               G=(a[i]+est['G']).tolist(),mask=mask.astype(int).tolist()))
        for m,e in err.items():
            e=np.array(e)
            rms=lambda v:np.sqrt((v*v).mean(1))
            sens.append([n,norm,smooth,m,np.median(rms(e)),max(rms(e)),abs(e).max()])
            if primary:
                for lo,hi in zip([20,100,500,1500,4000,8000],[100,500,1500,4000,8000,20000]):
                    v=e[:,(f>=lo)&(f<hi)]
                    bands.append([lo,hi,m,np.median(rms(v)),max(rms(v)),abs(v).max(),v.mean(),np.median(v.std(0))])
        if primary:
            print('reference delta RMS, max, Hz',*stats(d,f)[1:2],*stats(d,f)[4:6])
    write('Experiment_Results.csv',rows)
    write('data/bands.csv',bands)
    write('data/sensitivity.csv',sens)
    (cache/'peq.json').write_text(json.dumps(js,allow_nan=False))
if __name__=='__main__': main()
