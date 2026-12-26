from pathlib import Path
import csv,re,statistics,math
for path in Path('.').rglob('*.md'):
    for link in re.findall(r'\]\(([^)]+)\)',path.read_text()):
        if not link.startswith('http') and not link.startswith('../README') and not link.startswith('../ASTRA'):
            assert (path.parent/link).exists(),(path,link)
for path in Path('.').rglob('*.csv'):
    rows=list(csv.reader(path.open()))
    assert rows and all(len(r)==len(rows[0]) for r in rows),path
def read(name):
    return list(csv.DictReader(open('data/'+name+'.csv')))
assert len(read('learning'))==3000 and len(read('segments'))==48
assert len(read('precision'))==15 and len(read('overlap'))==270
for row in read('fits')+read('public_fits'):
    assert 0<float(row['pole'])<1 and int(row['n'])<=10
    assert math.isfinite(float(row['wrms']))
for n,b,m in [(5,100,.922),(10,100,.453),(10,500,.452)]:
    a=[float(i['wrms']) for i in read('public_fits') if int(i['n'])==n and int(i['budget'])==b]
    assert len(a)==12 and abs(statistics.median(a)-m)<.0006
for a,b in zip(read('fits'),read('synthetic_fits')):
    assert a['case']==b['case'] and abs(float(a['wrms'])-float(b['wrms']))<1e-5
print('Snapshot checks passed')
