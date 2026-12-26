"""Independent SciPy SOS frequency response and impulse renderer."""
import subprocess,json,numpy as np,scipy
from scipy.signal import sosfreqz,sosfilt
from pathlib import Path
cases=json.loads(subprocess.check_output(['node','scripts/oracle-vector.ts']))
errors=[]
for c in cases:
    _,h=sosfreqz(c['sos'],worN=c['f'],fs=c['fs'])
    db=np.max(np.abs(20*np.log10(abs(h))-c['db']))
    phase=np.max(np.abs(np.angle(np.exp(1j*(np.angle(h)-c['phase'])))))
    pcm=np.max(np.abs(sosfilt(c['sos'],c['input'])-c['pcm']))
    errors.append([float(db),float(phase),float(pcm)])
maxima=np.max(errors,axis=0)
assert maxima[0]<1e-6 and maxima[1]<1e-6 and maxima[2]<1e-10
out={'cases':len(cases),'numpy':np.__version__,'scipy':scipy.__version__,'max_db':float(maxima[0]),'max_phase_rad':float(maxima[1]),'max_pcm_abs':float(maxima[2]),'scope':'Same coefficients, independent response/render; RBJ coefficient formulas checked via analytic unit tests, not Web Audio'}
Path('implementation/benchmarks/oracle.json').write_text(json.dumps(out,indent=2)+'\n')
print(out)
