"""Deterministic static design drawings, NOT browser screenshots.
Reference curve in Tune / My Sound uses repository's actual pilot 5128 data.
"""
from pathlib import Path
from html import escape
import math
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'design/mockups'; WI=ROOT/'design/wireframes'
rows=[tuple(map(float,x.split())) for x in (ROOT/'references/jm1-df-pilot-v1/jm1-df-5128-tilt-n1-b105-p2.txt').read_text().splitlines() if x.strip()]
freq,db=zip(*rows)
idx=next(i for i,f in enumerate(freq) if f>=1000)
zero=db[idx-1]+(db[idx]-db[idx-1])*math.log(1000/freq[idx-1])/math.log(freq[idx]/freq[idx-1])
S=[
('tune','Tune','Tiada IEM dipilih',['JM-1 DF · 5128 · Pilot','Graph · Personal Target','Master Tilt  −1.0 dB/oct','Bass  0.0 dB','Warmth  0.0 dB','Vocals  0.0 dB','Clarity  0.0 dB','Air  0.0 dB','Kira draf PEQ | Simpan']),
('iems','My IEMs','IEM library',['Tiada profil dalam sesi ini','Tambah IEM / import FR','New-IEM Auto EQ','Target dan calibration berasingan']),
('add','My IEMs','Tambah IEM',['Nama IEM','Fail frequency response','Measurement rig','Continue']),
('fr','Import','Frequency response',['Drop / pilih TXT atau CSV','Raw data retained','Coverage · belum diketahui','Validate file']),
('reference','Import','Reference',['JM-1 DF · 5128 Pilot v1','JM-1 DF · 711 Pilot v1','Tilt −1 · Bass +2 included','Pilih reference sepadan']),
('compatibility','Import','Compatibility',['Unknown fixture · blocked','Source / fixture / calibration','Transform / seal / fit','Owner evidence & attestation','Semak compatibility']),
('music','Listening','Music selection',['Pilih fail lokal','Tiada decode dalam prototype','Track name only','Open manual loop']),
('loop','Listening','Manual loop',['Simulated 60 s timeline','Start 0 s','End 12 s','Lock loop','Same segment for A/B']),
('smart','Listening','Smart Listening',['Control: Bass','Contoh 18–30 s · tidak dianalisis','Accept | Keep current','Manual selection always']),
('ab','Listening','A/B comparison',['Base reference / personal tuning','A | B','Loop locked · 0–12 s','Not level matched','Playback blocked']),
('blind','Listening','Blind comparison',['Identiti disembunyikan','A | B','Same loop · simulation','Exit blind']),
('prep','Calibration / 01','Prepare',['Fit & ear tips','Baseline and route','Silent simulation only','I understand □','Open Sweep Test']),
('guided','Calibration / 02','Sweep Test',['Guided | Manual','1,000 Hz','Frequency cursor 200–8k','Reverse | Start | Forward','Suspected Peak | Dip','Unsure | No clear anomaly','Review markers']),
('manual','Calibration / 02','Manual exploration',['Guided | Manual','1,000 Hz','Frequency cursor 200–8k','− | 1000 | +','Suspected Peak | Dip','Unsure | No clear anomaly','Review markers']),
('marker','Calibration / 02','Mark frequency',['1,000 Hz · simulated cursor','Suspected Peak','Suspected Dip','Unsure','No clear anomaly','Marker unconfirmed']),
('review','Calibration / 02','Marker review',['No verified corrections','Example: Peak · 1,000 Hz','Select | Revisit | Remove','Refine selected marker']),
('refinement','Calibration / 03','Refinement',['Lower Hz','Center 1000 Hz','Upper Hz','Proposed cut 0 dB','Repeatability check']),
('repeat','Calibration / 04','Repeat & reseat',['Same fit and tip','Revisit marker','No repeatability evidence','Continue to music']),
('musiccheck','Calibration / 05','Music validation',['A/B unavailable','Calibration bypassed','No audio emitted','Review outcome']),
('result','Calibration / 05','Unconfirmed',['Correction = 0','Observations are not filters','Discard | Review again']),
('sound','My Sound','Personal Target',['Manual · experimental','Graph · full target','Six-control representation','Save revision | Export','0 qualified sessions']),
('editor','My Sound','Target editor',['Master Tilt −1.0 dB/oct','Bass 0.0 dB','Warmth 0.0 dB','Vocals 0.0 dB','Clarity 0.0 dB','Air 0.0 dB','Save revision']),
('history','My Sound','Revision history',['Manual target · rig identity','No revisions yet','Restore saved revision','No automatic transfer']),
('autoeq','My IEMs','New-IEM Auto EQ',['Import compatible FR','Select Personal Target','Review evidence','Calculate draft','Fit / headroom review','Audition blocked']),
('targetexport','My Sound','Export target',['5128 · JM-1 pilot v1','TXT · Squiglink','CSV · curve','JSON · metadata','Deployment compatibility limited']),
('peqexport','Export','Hardware PEQ',['Device adapter not verified','Export PEQ · BLOCKED','Diagnostic JSON (draft)','Not a hardware preset']),
('diagnostics','Tune','Technical details',['No current fit','Filter count / Fs / types','Residual / headroom / pole radius','Desired ≠ fitted ≠ playback']),
('backup','My Sound','Backup & restore',['Versioned JSON profile','Download target profile','Import JSON','Library/audio not included']),
('settings','Settings','Appearance',['Light | Dark','Local-first · no telemetry','PWA not validated','Backup & restore']),
('errors','Safety','Unable to continue',['Rig mismatch · blocked','No cross-rig conversion','Return to import','No audio or hardware export'])
]
def svg(screen,light=False,wire=False,concept='B',width=390):
 key,group,title,items=screen;H=844;w=width
 bg,card,fg,muted,line,red=('#f5f4ed','#fffef7','#20221d','#555950','#b6b9ae','#b92b2b') if light else ('#111210','#1b1d1a','#f3f3e9','#b5b7ad','#41443e','#ff6860')
 if wire:bg,card,fg,muted,line,red='#fff','#f2f2f2','#222','#555','#999','#333'
 a=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{H}" viewBox="0 0 {w} {H}">']
 def rect(x,y,W,h,fill=card,stroke=line,r=12):a.append(f'<rect x="{x}" y="{y}" width="{W}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}"/>')
 def text(x,y,t,size=14,color=fg,weight=400,anchor='start'):a.append(f'<text x="{x}" y="{y}" font-family="system-ui,sans-serif" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}">{escape(t)}</text>')
 def linef(x,y,X,Y,stroke=line,dash=''):a.append(f'<path d="M{x} {y}L{X} {Y}" fill="none" stroke="{stroke}" stroke-dasharray="{dash}"/>')
 def button(x,y,W,t,accent=False):
  rect(x,y,W,44,red if accent else card,red if accent else line,10);text(x+W/2,y+27,t,12,bg if accent else fg,650,'middle')
 def chart(y,h):
  rect(16,y,w-32,h);text(28,y+18,'PERSONAL TARGET · REF 1k',10,muted,650)
  xa=45;ww=w-66;yt=y+29;hh=h-46
  for v in [-10,0,10,20]:
   yy=yt+hh*(20-v)/30;linef(xa,yy,w-22,yy);text(22,yy+3,str(v),9,muted)
  pts=' '.join(f'{xa+ww*math.log(f/20)/math.log(1000):.1f},{yt+hh*(20-(d-zero))/30:.1f}' for f,d in rows if f<=20000)
  a.append(f'<polyline points="{pts}" fill="none" stroke="{red}" stroke-width="1.8"/>')
  for f,t in [(20,'20'),(100,'100'),(1000,'1k'),(10000,'10k'),(20000,'20k')]:text(xa+ww*math.log(f/20)/math.log(1000),y+h-4,t,9,muted,400,'middle')
 rect(0,0,w,H,bg,bg,0)
 for i in range(3):
  for j in range(3):a.append(f'<circle cx="{20+i*4}" cy="{22+j*4}" r="1.3" fill="{red}"/>')
 text(39,33,'P A N D A I  E Q',13,fg,800);text(w-18,33,'☼',18,muted,400,'end')
 linef(16,51,w-16,51);text(16,75,group.upper(),11,muted,700);text(16,110,title,24,fg,750)
 calibration=group.startswith('Calibration')
 if key=='tune':
  text(16,130,items[0],12,muted);cy=143
  if concept=='A':
   for i,(n,g) in enumerate(zip(['Master Tilt','Bass','Warmth','Vocals','Clarity','Air'],[-1,0,0,0,0,0])):
    y=cy+i*70;text(18,y+18,n,16,fg,650);text(w-18,y+18,str(g)+' dB'+('/oct' if i==0 else ''),13,fg,600,'end');linef(18,y+42,w-18,y+42);pos=(g-[-2,-6,-3,-4,-4,-4][i])/([0,12,3,4,4,4][i]-[-2,-6,-3,-4,-4,-4][i]);a.append(f'<circle cx="{18+pos*(w-36)}" cy="{y+42}" r="6" fill="{red}"/>')
   button(16,cy+425,w-32,'Show graph / diagnostics')
  elif concept=='C':
   button(16,cy,w-32,'Listening · loop / A·B · blocked')
   for i,n in enumerate(['Master Tilt','Bass','Warmth','Vocals','Clarity','Air']):
    col=i%2;y=cy+58+(i//2)*118;x=16+col*(w-24)/2;W=(w-40)/2;rect(x,y,W,108);text(x+12,y+24,n,14,fg,650);text(x+12,y+49,'−1.0 /oct' if i==0 else '0.0 dB',16);linef(x+15,y+78,x+W-15,y+78);pos=1/3 if i==1 else .5;a.append(f'<circle cx="{x+15+pos*(W-30)}" cy="{y+78}" r="6" fill="{red}"/>')
   button(16,cy+422,w-32,'Show target graph')
  else:
   chart(cy,112);text(16,281,'Tonal balance',17,fg,700);text(w-16,281,'Undo  /  Reset',12,muted,500,'end')
   for i,n in enumerate(['Master Tilt','Bass','Warmth','Vocals','Clarity','Air']):
    y=292+i*50
    if i==0:rect(16,y,w-32,47)
    text(25,y+19,n,14,fg,650);text(25,y+34,['Overall balance','Tambahan 105 Hz','Body 300 Hz','Presence 2k','Detail 5k','Upper 10k'][i],10,muted)
    x=w*.43;end=w-73;linef(x,y+24,end,y+24);p=1/3 if i==1 else .5;linef(x+(end-x)*p,y+15,x+(end-x)*p,y+33,muted);a.append(f'<circle cx="{x+(end-x)*p}" cy="{y+24}" r="7" fill="{red}"/>');text(w-18,y+28,'−1.0 /oct' if i==0 else '0.0 dB',11,fg,600,'end')
   text(16,612,'Manual target · fit belum dikira',11,muted);button(16,625,(w-40)/2,'Fit · pilih IEM');button(24+(w-40)/2,625,(w-40)/2,'Simpan tuning')
   text(16,690,'Personal Calibration →',12,muted)
 elif key in ['guided','manual','marker']:
  text(16,132,'SIMULASI SENYAP · STIMULUS DISABLED',11,red,650)
  button(16,148,(w-40)/2,'Guided',key=='guided');button(24+(w-40)/2,148,(w-40)/2,'Manual',key=='manual')
  rect(16,204,w-32,132);text(w/2,281,'1,000',64,fg,700,'middle');text(w/2,307,'Hz · simulated cursor',12,muted,400,'middle')
  for x in range(24,w-16,8):
   for y in range(352,393,8):a.append(f'<circle cx="{x}" cy="{y}" r="1" fill="{line}"/>')
  linef(w*.45,346,w*.45,399,red);linef(25,421,w-25,421);a.append(f'<circle cx="{w*.45}" cy="421" r="7" fill="{red}"/>');text(25,440,'200 Hz',11,muted);text(w-25,440,'8 kHz',11,muted,400,'end')
  button(16,460,44,'−');button(68,460,w-136,'1000 Hz');button(w-60,460,44,'+')
  button(16,516,w-32,'Reverse  /  Start cursor  /  Forward')
  for i,t in enumerate(['Suspected Peak','Suspected Dip','Unsure','No clear anomaly']):button(16+(i%2)*(w-24)/2,572+(i//2)*52,(w-40)/2,t)
  button(16,684,w-32,'Review markers →')
 else:
  y=134
  for i,t in enumerate(items):
   if t.startswith('Graph'):
    chart(y,140);y+=152;continue
   if ' | ' in t:
    bb=t.split(' | ');ww=(w-32-8*(len(bb)-1))/len(bb)
    for j,s in enumerate(bb):button(16+j*(ww+8),y,ww,s[:23],j==0)
   else:
    rect(16,y,w-32,52,card,line);text(28,y+20,t if len(t)<43 else t[:42],13,fg,600)
    if len(t)>=43:text(28,y+38,t[42:],11,muted)
   y+=64
 if calibration:button(16,766,w-32,'■ STOP · hentikan simulasi',True)
 else:
  rect(0,718,w,126,bg,line,0);text(16,741,'Listening',14,fg,650);text(16,759,'Audio blocked · simulated',10,muted);button(w-124,726,108,'Loop / A·B')
  linef(12,778,w-12,778)
  for i,(ic,name) in enumerate([('◉','Tune'),('▤','My IEMs'),('≋','My Sound')]):
   x=w*(i+.5)/3;text(x,802,ic,20,red if group.lower().startswith(name.lower()) else muted,650,'middle');text(x,820,name,11,fg,600,'middle')
 text(w/2,840,'STATIC '+('WIREFRAME' if wire else 'DESIGN MOCKUP')+' · NOT SCREENSHOT',8,muted,400,'middle')
 a.append('</svg>');return ''.join(a)
OUT.mkdir(exist_ok=True);WI.mkdir(exist_ok=True)
for i,s in enumerate(S,1):
 (OUT/f'{i:02d}-{s[0]}.svg').write_text(svg(s))
 (WI/f'{i:02d}-{s[0]}.svg').write_text(svg(s,wire=True,width=320))
for key in ['tune','guided','manual']:
 s=next(x for x in S if x[0]==key);(OUT/f'{key}-light.svg').write_text(svg(s,light=True))
for c in ['A','B','C']:(OUT/f'concept-{c}.svg').write_text(svg(S[0],concept=c))
