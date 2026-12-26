from pathlib import Path
import csv,re
def rows(file):
    with open(file) as src:
        table=list(csv.reader(src))
    assert all(len(r)==len(table[0]) for r in table)
    return table[1:]
for i in range(30):
    assert len(list(Path('.').glob(f'{i:02}_*')))==1
for p in Path('.').rglob('*.md'):
    content=p.read_text()
    assert content.count('```')%2==0
    for link in re.findall(r'\]\(([^)]+)\)',content):
        if not link.startswith('https://'):
            assert (p.parent/link.split('#')[0]).is_file(),(p,link)
tr=rows(next(Path('.').glob('27*')))
reg=rows(next(Path('.').glob('28*')))
claims={r[0] for r in rows('../research/03_Evidence_Matrix.csv')}|{'A1','A2','A3','A4'}
assert len(tr)==len(reg)==34
adr=Path('adr/README.md').read_text()
for j,(r,a) in enumerate(zip(tr,reg),1):
    assert all(r) and all(a)
    assert r[0]==f'R{j:02}' and r[6]==a[0]==f'D{j:02}'
    assert r[9].startswith(f'U{j:02}') and r[6] in adr
    assert r[3]==a[6] and set(r[3].split())<=claims
    assert Path(a[8]).is_file()
assert len(rows('benchmarks/dense.csv'))==36
assert Path('diagrams/flows.md').read_text().count('```mermaid')==19
assert len(re.findall(r'^\|F\d+',next(Path('.').glob('24*')).read_text(),re.M))==28
print('PASS 30 documents, local links, 34 mappings, evidence IDs, 19 diagram blocks, 28 failure rows')
