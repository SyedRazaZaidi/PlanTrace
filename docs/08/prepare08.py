"""Prepare reduced attribution-preserving test sets from pinned public files.
Run from staging with raw/ and app/ present. Only DuckDB required beyond Python.
"""
import duckdb,json,re,csv,hashlib,unicodedata,collections,sys
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[2];base=Path('prepared08');base.mkdir(exist_ok=True);data=Path('data')
sys.path.insert(0,str(root/'project'))
from engine import normalize
def read(path):return list(csv.DictReader(path.open(encoding='utf8')))
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(name,rows):
    with (base/name).open('w',encoding='utf8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
        w.writeheader();w.writerows(rows)
    print(name,len(rows))
def words(s):
    s=unicodedata.normalize('NFKC',s).translate(str.maketrans("يىك۰۱۲۳۴۵۶۷۸۹","ییک0123456789"))
    return re.findall(r'[^\W_]+',re.sub(r'[\u064b-\u065f\u0670]','',s.lower()))
stats=Counter()
fingerprints={}
seen=set()
for path in ('train','dev'):
    for row in map(json.loads,(data/(path+'.jsonl')).read_text().splitlines()):
        seen.update(normalize(t['text']) for t in row['turns'])
for name in ('loru','massive'):
    df=read(data/(name+'_train.csv'))
    seen.update(normalize(x['text']) for x in df)
seen_train=set(seen)
def ok(t,prefix):
    v=normalize(t)
    if not v or v in seen:
        stats[prefix+('_seen_in_train_dev' if v in seen_train else '_repeat_or_empty')]+=1
        return False
    seen.add(v)
    return True
lorutrain=read(data/'loru_train.csv')
trainids={r['id'] for r in lorutrain}
mass=read(data/'massive_train.csv')
massids={r['source_id'] for r in mass}
save('mass_train.csv',[dict(id=x['source_id'],lang=x['language'],text=x['text'],y=x['family']) for x in mass])
L=[]
p=Path('raw/loru.parquet')
fingerprints['loru']=digest(p)
for i,t,y in duckdb.read_parquet(str(p)).filter("language = 'roman_urdu'").project('id,text,is_event').order('id').fetchall():
    stats['loru_candidates']+=1
    assert str(i) not in trainids
    if ok(t,'loru'):L.append(dict(id=i,text=t,y=int(y)))
save('loru_test.csv',L)
lexicon={row['script']:row['roman'] for row in read(data/'romanization.csv')}
labels=json.load(open(data/'sources.json'))['intents']
M=[]
for lang,code in [('en-US','en'),('ur-PK','ur-Latn-auto')]:
    p=Path('raw/'+lang+'.parquet');fingerprints[lang]=digest(p)
    for i,locale,part,intent,t in duckdb.read_parquet(str(p)).project('id,locale,partition,intent,utt').order('id::INTEGER').fetchall():
        assert locale==lang and part=='test'
        if str(intent) not in labels:continue
        stats[code+'_candidates']+=1
        assert str(i) not in massids
        if code!='en':
            if not all(w in lexicon or w.isascii() for w in words(t)):
                stats['ur_missing_lexicon']+=1;continue
            t=' '.join(lexicon.get(w,w) for w in words(t))
        intent=labels[str(intent)]
        if ok(t,code):M.append(dict(id=i,lang=code,text=t,y=intent.split('_')[1].replace('createoradd','set'),intent=intent))
save('mass_test.csv',M)
p=Path('raw/clinc.json')
fingerprints['clinc']=digest(p)
C=[]
for i,(t,label) in enumerate(json.loads(p.read_text())['test']):
    if label in ('weather','time','date','traffic','definition','translate','distance','flight_status','timezone'):
        stats['clinc_candidates']+=1
        if ok(t,'clinc'):C.append(dict(id=i,text=t,intent=label))
save('clinc_test.csv',C)
(base/'audit.json').write_text(json.dumps(dict(original_sha256=fingerprints,filters=stats,loru_train_ids=len(trainids),massive_train_ids=len(massids),training_fingerprints=len(seen_train)),indent=2))
print(stats)
