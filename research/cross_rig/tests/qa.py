import sys,pathlib,csv,hashlib,tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from run import np,read,root,folds,project
f=np.geomspace(20,19955.54,241)
y=np.arange(5)[:,None]+f*0
d=f*0+2
a,m=folds(y,d,f,2)
assert np.allclose(a['mean'],2) and np.allclose(a['median'],2)
y[2]+=100
b,n=folds(y,d,f,2)
assert np.array_equal(m,n) and all(np.array_equal(a[k],b[k]) for k in a)
with tempfile.TemporaryDirectory() as t:
 p=pathlib.Path(t)/'curve'
 for u in (f,f.clip(20,1000),f[::-1],f[::20],np.r_[f,np.nan]):
    np.savetxt(p,np.c_[u,u])
    try: read(p,hashlib.sha256(p.read_bytes()).hexdigest())
    except ValueError: assert u is not f
    else: assert u is f
try: project((np.log2(f),y[0]),[20000],1000)
except ValueError: pass
else: raise AssertionError()
def rows(name):return list(csv.DictReader((root/name).open()))
z=rows('benchmarks/peq.csv')
assert len(z)==90 and len({(r['method'],r['model']) for r in z})==90
assert all(float(r['radius'])<1 and int(r['bands'])<=10 and float(r['peak'])+float(r['preamp'])<=-.9999 for r in z)
for k in ['A','B','D','G','mean']:
 g=[r for r in z if r['method']==k]
 assert len(g)==18
 print(k,*[sum(r[key]=='true' for r in g) for key in ['fitOK','fitTriage','destTriage']],
       *[np.round(np.median([float(r[key]) for r in g]),4) for key in ['destRMS','destMax','ms']],
       max(float(r['peak']) for r in g),sum(r['stop']=='budget' for r in g))
print('B failed',[r['model'] for r in z if r['method']=='B' and r['destTriage']=='false'])
assert len(rows('Experiment_Results.csv'))==198
print('checks passed')
