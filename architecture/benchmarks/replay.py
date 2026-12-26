"""Replay pinned research in a scratch directory. PUBLIC_DIR holds 0.csv ... 12.csv."""
import os,sys,csv,tempfile,hashlib,runpy
from pathlib import Path
import numpy as np
from scipy.signal import sosfreqz
base=Path(__file__).resolve().parents[2]
d=base/'research/data'
mirror=Path(os.environ['PUBLIC_DIR']).resolve()
os.environ['PUBLIC_DIR']=str(mirror)
def rows(file):
    return list(csv.DictReader((d/(file+'.csv')).open()))
for row in rows('public_sources'):
    assert hashlib.sha256((mirror/(row['id']+'.csv')).read_bytes()).hexdigest()==row['sha256']
dense=np.geomspace(20,20000,8193)
def aligned(i):
    a,b=np.loadtxt(mirror/f'{i}.csv',delimiter=',',skiprows=1).T
    return np.interp(np.log(dense),np.log(a),b)-np.interp(np.log(1000),np.log(a),b)
target=aligned(0)
out=[]
sys.path.insert(0,str(base/'research/code'))
with tempfile.TemporaryDirectory() as tmp:
    cwd=os.getcwd()
    os.chdir(tmp)
    Path('data').mkdir()
    Path('code').mkdir()
    import run as r
    original=r.fit
    def fit(y,n,budget):
        i=len(out)//3+1
        p=original(y,n,budget=budget)
        b=r.sos(p.round(2))
        assert max(max(abs(np.roots(x[3:]))) for x in b)<1
        diff=r.db(sosfreqz(b,worN=dense,fs=48000)[1])-target+aligned(i)
        band=dense<8000
        wrms=np.sqrt(np.average(diff**2,weights=np.where(band,1,.15)))
        out.append([i,n,budget,wrms,max(abs(diff[band])),max(abs(diff[~band])),diff[-1],r.results[-1][3],int(wrms<=.5 and max(abs(diff[band]))<=2)])
        return p
    r.fit=fit
    runpy.run_path(str(base/'research/code/public.py'))
    for file in ['public_fits','public_local','learning','precision','overlap','tilt','segments','basis']:
        old=rows(file)
        new=list(csv.DictReader(Path('data',file+'.csv').open()))
        assert len(old)==len(new)
        for x,y in zip(old,new):
            for k in x:
                if k!='seconds' and x[k]!=y[k]:
                    assert np.isclose(float(x[k]),float(y[k]),rtol=1e-5,atol=1e-7),(file,k,x[k],y[k])
    for file in ['local.svg','slope.svg']:
        assert Path('data',file).read_bytes()==(d/file).read_bytes()
    os.chdir(cwd)
with Path(__file__).with_name('dense.csv').open('w') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow('id n budget wrms max_lt8k max_ge8k signed20k trf_status triage'.split())
    w.writerows(out)
for j in range(3):
    a=np.array(out[j::3])
    print(a[0,1:3],np.median(a[:,3]),a[:,4].max(),a[:,-1].sum(),sum((a[:,-1]>0)&(a[:,-2]>0)))
