from pathlib import Path
import csv,statistics as st
root=Path(__file__).resolve().parents[1]
def load(path):return list(csv.DictReader((root/path).open()))
data=load('Experiment_Results.csv')
bands=load('data/bands.csv')
def values(method):return {r['model']:float(r['rms']) for r in data if r['method']==method and r['scope']=='full'}
for m in ['D','mean','median','Huber','G']:
 d=values(m)
 print(m,'better than identity, D, leave-one-out range of descriptive median (no retraining)')
 print(sum(d[k]<values('identity')[k] for k in d),sum(d[k]<values('D')[k] for k in d))
 v=[st.median(t for j,t in d.items() if j!=k) for k in d]
 print(min(v),max(v))
s=['<svg xmlns="http://www.w3.org/2000/svg" width="860" height="462" viewBox="0 0 860 462" font-family="sans-serif" fill="#192633"><rect width="860" height="462" fill="#fafafa"/>',
 '<text x="24" y="36" font-size="22" font-weight="bold">WP16   /   Median RMS mengikut jalur (dB)</text>',
 '<text x="24" y="64">18 pasangan model • Tier D • 1 kHz • tiada smoothing tambahan</text>']
for j,(m,c,label) in enumerate([('identity','#667686','Salin terus'),('D','#b53225','Beza reference'),('mean','#087561','Mean held-out')]):
 x=180+j*225
 s.append(f'<text x="{x}" y="107" fill="{c}" font-weight="bold">{label}</text>')
 for i,r in enumerate(t for t in bands if t['method']==m):
  v=float(r['medianFoldRMS'])
  y=140+i*48
  if j==0:s.append(f'<text x="24" y="{y}">{r["lo"]}–{min(19955.54,int(r["hiExclusive"]))}</text>')
  s.append(f'<rect x="{x}" y="{y-13}" width="{v*30}" height="14" fill="{c}"/><text x="{x+v*30+6}" y="{y}">{v:.2f}</text>')
s.append('<text x="24" y="433">Hz   /   Perbezaan database. Identiti unit dan rig setiap fail belum disahkan.</text></svg>')
(root/'figures/bands.svg').write_text('\n'.join(s)+'\n')
