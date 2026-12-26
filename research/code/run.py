"""Run from research/. Optional input directory contains five private text curves."""
import csv,sys,platform,hashlib,time
from pathlib import Path
from importlib.metadata import version
import numpy as np
from scipy.optimize import least_squares, minimize, lsq_linear
from scipy.ndimage import gaussian_filter1d
from scipy.signal import sosfreqz, stft
from playwright.sync_api import sync_playwright

def save(name,header,rows):
    with open('data/'+name+'.csv','w',newline='') as out:
        w=csv.writer(out,lineterminator='\n')
        w.writerow(header.split())
        for row in rows:
            w.writerow([format(x,'.9g') if isinstance(x,(float,np.floating)) else x for x in row])

f=np.geomspace(20,20000,241)
x=np.log2(f/1000)
w=np.where(f<8000,1.,.15)
def rms(y,v=w):
    return np.sqrt(np.average(y*y,weights=v))
def sos(p,fs=48000,kind='peaking'):
    fc,g,q=np.asarray(p).reshape(-1,3).T
    assert np.all((fc>0)&(fc<fs/2)&(q>0))
    t=2*np.pi*fc/fs
    a=10**(g/40)
    c=np.cos(t)
    h=np.sin(t)/(2*q)
    if kind=='peaking':
        b=[1+h*a,-2*c,1-h*a,1+h/a,-2*c,1-h/a]
    else:
        s={'lowshelf':1,'highshelf':-1}[kind]
        u=a+1
        v=a-1
        d=np.sqrt(2*a)*np.sin(t)
        b=[a*(u-s*v*c+d),2*s*a*(v-s*u*c),a*(u-s*v*c-d),
           u+s*v*c+d,-2*s*(v+s*u*c),u+s*v*c-d]
    return np.array(b).T/b[3][:,None]
def db(z):
    return 20*np.log10(abs(z))
def resp(p,k='peaking',fs=48000):
    return db(sosfreqz(sos(p,fs,k),worN=f,fs=fs)[1])
names='Tilt Bass Warmth Vocals Clarity Air'.split()
ks=['lowshelf','peaking','peaking','peaking','highshelf']
pars=[[105,1,.707],[300,1,.8],[2000,1,.8],[5000,1,1],[10000,1,.707]]
B=np.array([x]+[resp(p,k) for p,k in zip(pars,ks)])
save('basis','Hz '+' '.join(names),zip(f,*B))
out=[]
for fc in (220,300,400):
    for q in (.6,.8,1.2):
        M=B.copy()
        M[2]=resp([fc,1,q])
        for label,v in [('log',np.ones(len(f))),('ERBproxy',f/(f+229))]:
            R=np.corrcoef(np.repeat(M,1,axis=1)) if label=='log' else np.cov(M,aweights=v)
            R=R/np.sqrt(np.outer(R.diagonal(),R.diagonal()))
            A=np.vstack([np.ones(len(f)),np.delete(M,2,axis=0)]).T
            e=M[2]-A@np.linalg.lstsq(A*np.sqrt(v[:,None]),M[2]*np.sqrt(v),rcond=None)[0]
            for i,j in zip(*np.triu_indices(6,1)):
                out.append([fc,q,label,names[i],names[j],R[i,j],rms(e,v),max(abs(e))])
save('overlap','Fc Q grid a b r warmth_unique_rms max_abs',out)

def unpack(z):
    return np.column_stack((np.exp(z[::3]),z[1::3],np.exp(z[2::3])))
def fit(y,n,method='TRF',weights=w,budget=100):
    start=time.perf_counter()
    # Select centres by forward weighted projection, then refit gains together
    grid=np.geomspace(25,16000,55)
    bank=np.array([resp([g,1,q]) for q in (.45,1,3,7) for g in grid])
    sw=np.sqrt(weights)
    D=bank*sw
    idx=[]
    e=y*sw
    for _ in range(n):
        merit=abs(D@e)/np.linalg.norm(D,axis=1)
        merit[idx]=-1
        idx.append(merit.argmax())
        gains=lsq_linear(D[idx].T,y*sw,bounds=(-12,3)).x
        e=(y-gains@bank[idx])*sw
    z=np.array([[np.log(grid[i%55]),g,np.log([.45,1,3,7][i//55])] for i,g in zip(idx,gains)]).ravel()
    lo=np.tile([np.log(20),-12,np.log(.3)],n)
    hi=np.tile([np.log(18000),3,np.log(10)],n)
    t=2*np.pi*f/48000
    u=np.exp(-1j*t)
    E=np.array([np.ones_like(u),u,u*u])
    def err(z):
        b=sos(unpack(z))
        return np.r_[sw*(db((b[:,:3]@E)/(b[:,3:]@E)).sum(0)-y),.025*z[1::3]]
    status='init'
    if method=='TRF':
        r=least_squares(err,z,bounds=(lo,hi),max_nfev=budget,ftol=1e-6)
        z,status=r.x,r.status
    if method=='LBFGSB':
        r=minimize(lambda p:sum(err(p)**2),z,bounds=list(zip(lo,hi)),method='L-BFGS-B',options={'maxiter':100})
        z,status=r.x,r.status
    p=unpack(z)
    sec=time.perf_counter()-start
    dense=np.geomspace(20,20000,4097)
    H=sosfreqz(sos(p),worN=dense,fs=48000)[1]
    gd=-np.gradient(np.unwrap(np.angle(H)),2*np.pi*dense)*1000
    pole=max(max(abs(np.roots(row[3:]))) for row in sos(p))
    assert pole<1
    residual=resp(p)-y
    results.append([case,n,method,status,sec,rms(residual),max(abs(residual)),max(db(H)),pole,max(abs(gd)),max(abs(resp(p)-resp(p.round(2))))])
    if case.startswith('tilt'):
        curves.append(resp(p))
    return p
results=[]
curves=[]
for n in [1,2,3,5,10]:
    case='tilt'
    fit(-x,n)
save('tilt','Hz target n1 n2 n3 n5 n10',zip(f,-x,*curves))
base=resp([2500,3,1])+resp([5700,-4,2])
cal=resp([6000,-3,6])
for case,y in [('without',base),('with',base+cal),('weighted',base+cal)]:
    p=fit(y,2,weights=w*(1+9*(abs(cal)>1)) if case=='weighted' else w)
    if case=='without': old=resp(p)
    else: print(case,'local change error',max(abs((resp(p)-old-cal)[abs(cal)>1])))
if len(sys.argv)>1:
    files=[]
    def read(prefix):
        path,=Path(sys.argv[1]).glob(prefix+'*')
        a,b=np.loadtxt(path,comments='*').T
        assert min(np.diff(a))>0 and a[0]<=20 and a[-1]>=20000
        files.append([prefix,len(a),hashlib.sha256(path.read_bytes()).hexdigest()])
        return np.interp(x,np.log2(a/1000),b)-np.interp(0,np.log2(a/1000),b)
    jm,hp=read('JM-1'),read('Headphones.com')
    delta=hp-jm
    bands=[]
    for l,h in [(20,105),(105,500),(500,1500),(1500,4000),(4000,8000),(8000,20001)]:
        d=delta[(f>=l)&(f<h)]
        bands.append([l,h,d.mean(),rms(d,None),max(abs(d))])
    save('references','lo hi mean rms max_abs',bands)
    case='DFdelta'
    fit(delta,10)
    def six(z):
        return z[0]*x+sum(resp([a,g,q],k) for (a,_,q),k,g in zip(pars,ks,z[1:]))
    z=least_squares(lambda z:(six(z)-delta)*np.sqrt(w),np.zeros(6),bounds=([-1,-6,-3,-4,-4,-4],[1,12,3,4,4,4])).x
    save('six','wrms max_abs '+' '.join(names),[[rms(six(z)-delta),max(abs(six(z)-delta)),*z]])
    sens=[]
    for label,prefix in [('Zero2','7hz'),('Pure','Truthear'),('Pudding','moondrop')]:
        m=read(prefix)
        for target,y in [('JM',jm-m),('HP',hp-m)]:
            case=label+target
            for method in ('init','LBFGSB','TRF'):
                p=fit(y,10,method)
            for mode,yy,weight in [('smooth',gaussian_filter1d(y,2),w),('uniform',y,np.ones_like(w)),('five',y,w)]:
                case=label+target+mode
                b=fit(yy,5 if mode=='five' else 10,weights=weight)
                sens.append([label,target,mode,rms(resp(b)-y),rms(resp(b)-resp(p)),max(abs(resp(b)-resp(p)))])
    save('inputs','prefix rows sha256',files)
    save('sensitivity','device target mode raw_wrms shift_wrms shift_max',sens)
save('fits' if len(sys.argv)>1 else 'synthetic_fits','case n method status seconds wrms max_abs peak_db pole gd_abs_ms round_error',results)
# Silent offline graph; impulse response actually rendered, no audio output device
Path('data/environment.txt').write_text(platform.platform()+' '+platform.python_version()+'\n'+Path('/proc/cpuinfo').read_text().split('model name')[1].splitlines()[0]+'\n')
from scipy.signal import sosfilt
checks=[]
for fs in [44100,48000,96000]:
    for k,p in zip(ks,pars):
        b=sos([p[0],-5,p[2]],fs,k)
        ir=sosfilt(b.astype('f'),np.eye(1,32768,dtype='f')[0])
        hz=np.fft.rfftfreq(len(ir),1/fs)
        mask=(hz>=20)&(hz<=20000)
        ref=db(sosfreqz(b,worN=hz[mask],fs=fs)[1])
        checks.append([fs,k,p[0],max(abs(db(np.fft.rfft(ir)[mask])-ref))])
save('precision','fs kind fc float32_max_db',checks)
Path('code/requirements.txt').write_text(''.join(k+'=='+version(k)+'\n' for k in ['numpy','scipy','playwright']))
rng=np.random.default_rng(261226)
rows=[]
for bad in [0,.25]:
    for n in [1,3,6]:
        truth=rng.normal(0,1,(500,1,6))
        y=truth+rng.normal(0,.65,(500,n,6))
        corrupt=rng.random((500,n,1))<bad
        y+=corrupt*rng.normal(0,3,y.shape)
        wt=np.where(corrupt,.2,1)
        losses=[]
        for name,est in [('zero',0),('mean',y.mean(1)),('median',np.median(y,1)),('oracle',np.sum(y*wt,1)/(wt.sum(1)+.65**2))]:
            loss=np.sqrt(np.mean((truth[:,0]-est)**2,axis=1))
            losses.append(loss)
        rows.extend([bad,n,i,*a] for i,a in enumerate(zip(*losses)))
save('learning','p n trial zero mean median oracle',rows)
rows=[]
for i in range(8):
    noise=rng.normal(size=48000*6)
    freq=np.fft.rfftfreq(len(noise),1/48000)
    y=np.fft.irfft(np.fft.rfft(noise)*np.exp(-.5*(np.log2(np.maximum(freq,1)/[80,300,2000,5000][i%4])/[.08,1][i//4])**2))
    y*=.15/y.std()
    hz,_,S=stft(y,48000,nperseg=4096,noverlap=3072)
    power=np.mean(abs(S)**2,axis=1)
    for name,b in zip(names,B):
        change=np.interp(hz,f,b)
        frac=power/power.sum()
        score=np.sqrt(frac@((change-frac@change)**2))
        rows.append([i,name,frac@(change**2),score,max(abs(y))])
save('segments','id control energy_proxy contrast_db peak',rows)
def plot(file,labels,series,limit):
    colors=['#203864','#007e75','#b34700','#8247b4','#ac235e','#347ec0']
    svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 340"><rect width="800" height="340" fill="white"/><g font-family="sans-serif" font-size="13">']
    for d in np.linspace(-limit,limit,5):
        y=160-110*d/limit
        svg.append(f'<path d="M55 {y}H755" stroke="#ccd5df"/><text x="5" y="{y+4}">{d:g} dB</text>')
    for hz in (20,100,300,1000,3000,10000,20000):
        xx=55+700*np.log10(hz/20)/3
        svg.append(f'<text x="{xx}" y="295" text-anchor="middle">{hz}</text>')
    for j,(label,line) in enumerate(zip(labels,series)):
        pts=' '.join(f'{55+700*i/240:.1f},{160-110*v/limit:.2f}' for i,v in enumerate(line))
        svg.append(f'<polyline fill="none" stroke="{colors[j]}" stroke-width="2" points="{pts}"/><text x="{60+115*j}" y="25" fill="{colors[j]}">{label}</text>')
    Path('data/'+file+'.svg').write_text('\n'.join(svg+['<text x="380" y="325">Hz (log)</text></g></svg>']))
plot('local',names[1:],B[1:],1)
plot('slope',['ideal','1','2','3','5','10'],[-x,*curves],6)
