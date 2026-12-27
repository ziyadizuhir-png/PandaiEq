from html.parser import HTMLParser
from pathlib import Path
import re
class H(HTMLParser):
 def __init__(self): super().__init__();self.ids=[];self.go=[]
 def handle_starttag(self,tag,attrs):
  d=dict(attrs)
  if 'id' in d:self.ids.append(d['id'])
  if 'data-go' in d:self.go.append(d['data-go'])
h=H();h.feed(Path('index.html').read_text())
s=Path('src/ui/main.ts').read_text()
literal=set(re.findall(r'\b(?:inp|val|set|click)\("([^"]+)"\s*[,)]',s))
assert len(set(h.ids))==len(h.ids) and not literal-set(h.ids) and not set(h.go)-set(h.ids)
assert all('env-'+k in h.ids for k in ['standard','simulator','pinna','database','procedure','operator','smoothing','level'])
print(len(h.ids),'unique static IDs; literal bindings and navigation destinations valid. Dynamic slider IDs generated in code.')
