"""Optional public benchmark. PUBLIC_DIR can point at a numbered local mirror."""
import os
from urllib.request import urlopen
from urllib.parse import quote
from io import BytesIO
import run as r
import numpy as np

root='https://raw.githubusercontent.com/jaakkopasanen/AutoEq/7ae0f56d53074872b028649617a22bbb4232feb7/'
paths=[
    "targets/Harman in-ear 2019.csv",
    "measurements/oratory1990/data/in-ear/1MORE Quad Driver.csv",
    "measurements/oratory1990/data/in-ear/Audeze iSINE 10.csv",
    "measurements/oratory1990/data/in-ear/Bowers & Wilkins C5 Series 2.csv",
    "measurements/oratory1990/data/in-ear/Etymotic EVO.csv",
    "measurements/oratory1990/data/in-ear/HIFIMAN RE600S.csv",
    "measurements/oratory1990/data/in-ear/KZ ES4.csv",
    "measurements/oratory1990/data/in-ear/Moondrop Quarks.csv",
    "measurements/oratory1990/data/in-ear/Raptgo Hook-X.csv",
    "measurements/oratory1990/data/in-ear/Sennheiser IE 800.csv",
    "measurements/oratory1990/data/in-ear/Simgot Audio EW100P.csv",
    "measurements/oratory1990/data/in-ear/Sony WF-XB700.csv",
    "measurements/oratory1990/data/in-ear/Truthear Gate.csv"
]
manifest=[]
r.results.clear()
extra=[]
for i,path in enumerate(paths):
    url=root+quote(path)
    raw=(r.Path(os.environ['PUBLIC_DIR'])/f'{i}.csv').read_bytes() if 'PUBLIC_DIR' in os.environ else urlopen(url,timeout=30).read()
    manifest.append([i,url,r.hashlib.sha256(raw).hexdigest()])
    a,b=np.loadtxt(BytesIO(raw),delimiter=',',skiprows=1).T
    assert np.all(np.diff(a)>0)
    curve=np.interp(r.x,np.log2(a/1000),b)-np.interp(0,np.log2(a/1000),b)
    if i==0:
        target=curve
        continue
    r.case=path.split('/')[-1][:-4]
    y=target-curve
    for n,budget in [(5,100),(10,100),(10,500)]:
        p=r.fit(y,n,budget=budget)
        r.results[-1].append(budget)
        e=abs(r.resp(p)-y)
        extra.append([i,n,budget,max(e[r.f<8000]),max(e[r.f>=8000]),r.f[e.argmax()]])
r.save('public_sources','id url sha256',manifest)
r.save('public_fits','case n method status seconds wrms max_abs peak_db pole gd_abs_ms round_error budget',r.results)
r.save('public_local','id n budget max_under8k max_upper freq_worst',extra)
