"""Static contract checks; not browser/layout/accessibility testing."""
from html.parser import HTMLParser
from pathlib import Path
import re,subprocess,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2]
html=(ROOT/'design/prototype/index.html').read_text()
ts=(ROOT/'design/prototype/app.ts').read_text()
class Parser(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.pages=[];self.go=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if 'page' in a.get('class','').split():self.pages.append(a['id'])
        if 'data-go' in a:self.go.append(a['data-go'])
p=Parser();p.feed(html)
assert len(set(p.ids))==len(p.ids)
assert set(p.go)<=set(p.pages)
assert len(p.pages)==16
static=set(re.findall(r'(?:click|inp|val|set|\$)\("([a-zA-Z0-9-]+)"',ts))
static={x for x in static if not x.endswith("-")}
assert static<=set(p.ids),static-set(p.ids)
assert 'const prototypeAudioEnabled=false' in ts
assert not re.search(r'new\s+(?:AudioContext|OscillatorNode|Audio)\b|\.startRendering\(|\.connect\(',ts)
assert 'slots:10' in ts and 'mixed:false' in ts
assert 'target(ref,z,basis)' in ts and 'initial' in ts and 'ranges' in ts
assert 'cross-rig blocked' in ts.lower()
assert 'disabled>Export PEQ' in html
assert 'calibrationPages.has(name)' in ts
assert 'guard.current()' in ts and 'worker!==w' in ts
for folder,minimum in [('mockups',36),('wireframes',30)]:
    f=list((ROOT/'design'/folder).glob('*.svg'));assert len(f)>=minimum
    for x in f:ET.parse(x)
subprocess.run(['node','--check',str(ROOT/'dist/design/prototype/app.js')],check=True)
print(f'PASS static contract: {len(p.pages)} pages, {len(p.ids)} unique IDs, {len(p.go)} valid navigation references, 66 valid SVGs, JS syntax')
