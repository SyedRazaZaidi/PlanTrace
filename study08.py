"""PlanTrace 08 external and authored evaluations. Network-free, no model downloads."""
import sys,json,csv,hashlib,re,collections
from pathlib import Path
from collections import Counter
import study07 as s
import guarded,context08,engine
ROOT=Path(__file__).resolve().parent
D=ROOT/'data08'
LABELS=['keep','ask','drop1','drop2','give1','give2','move1','move2']
DECK=json.loads((D/'deck.json').read_text(encoding='utf8'))
PILOT_IDS=json.loads((D/'pilot.json').read_text(encoding='utf8'))
PILOT=[x for x in DECK if x['id'] in PILOT_IDS]
assert len(PILOT)==len(PILOT_IDS)==len(set(PILOT_IDS))==12
assert len({x['family'] for x in PILOT})==12
assert Counter(x['lang'] for x in PILOT)=={'English':6,'Roman Urdu':6}
TOKEN='PT08-12-'+hashlib.sha256((D/'deck.json').read_bytes()+(D/'pilot.json').read_bytes()).hexdigest()[:16]
def verify():
    for line in (D/'LOCK.txt').read_text().splitlines():
        digest,path=line.split('  ')
        if hashlib.sha256((ROOT/path).read_bytes()).hexdigest()!=digest:raise ValueError('Modified file '+path)
def load(name):
    with (D/name).open(encoding='utf8') as f:return list(csv.DictReader(f))
def write(path,rows):
    with path.open('w',encoding='utf8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys());w.writeheader();w.writerows(rows)
def score(gold,pred,classes,prior):
    mat=[[sum(a==x and b==y for a,b in zip(gold,pred)) for y in classes] for x in classes]
    f=[2*mat[i][i]/max(1,sum(mat[i])+sum(row[i] for row in mat)) for i in range(len(classes))]
    return dict(n=len(gold),correct=sum(a==b for a,b in zip(gold,pred)),matrix=mat,classes=classes,f1=sum(f)/len(f),baseline=gold.count(prior),prior=prior)
def frozen_event(t):
    v=s.WEIGHTS[0]['event'];q=engine.normalize(t)
    grams=Counter(q[i:i+n] for n in (3,4,5) for i in range(len(q)-n+1))
    return str(int(v['bias'][0]+engine.tfidf(v['char'],grams,1)[0]>=0))
def commands():
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.pipeline import FeatureUnion,make_pipeline
    from sklearn.linear_model import LogisticRegression
    from threadpoolctl import threadpool_limits
    tr=load('mass_train.csv');test=load('mass_test.csv')
    assert not set(x['id'] for x in tr)&set(x['id'] for x in test)
    features=FeatureUnion([('letters',TfidfVectorizer(analyzer='char',ngram_range=(3,5),min_df=2,sublinear_tf=True)),
                           ('words',TfidfVectorizer(ngram_range=(1,2),min_df=2,sublinear_tf=True))])
    pipe=make_pipeline(features,LogisticRegression(max_iter=1000,C=3,class_weight='balanced',random_state=808))
    with threadpool_limits(limits=1):
        pipe.fit([engine.normalize(x['text']) for x in tr],[x['y'] for x in tr])
        preds=pipe.predict([engine.normalize(x['text']) for x in test])
    return test,list(preds)
def classify(out):
    loru=load('loru_test.csv')
    mass,mp=commands()
    mapping={'Roman Urdu events':(loru,[frozen_event(x['text']) for x in loru],['0','1'],'1')}
    rows=[];results={}
    for lang,name in [('en','English actions'),('ur-Latn-auto','Romanized actions')]:
        sub=[(x,p) for x,p in zip(mass,mp) if x['lang']==lang]
        prior=Counter(x['y'] for x in load('mass_train.csv') if x['lang']==lang).most_common(1)[0][0]
        mapping[name]=([x for x,p in sub],[p for x,p in sub],['set','query','remove'],prior)
    for k,(examples,pred,labels,prior) in mapping.items():
        results[k]=score([x['y'] for x in examples],pred,labels,prior)
        rows.extend(dict(test=k,id=x['id'],gold=x['y'],predicted=y,correct=int(x['y']==y)) for x,y in zip(examples,pred))
    write(out/'external.csv',rows)
    return results
def result(x,model):
    r=model.replay(s.WEIGHTS,x['inp'])
    events=[e for e in r['events'] if e['turn_id']==x['focus']]
    review=any(e['resolution']=='UNRESOLVED' for e in events)
    ops=[e for e in events if e['resolution']=='RESOLVED']
    b=s.same(s.project(r),x['want'])
    answer='ask' if review and not ops else 'keep' if not review and not ops else 'other'
    if len(ops)==1 and not review and ops[0]['op'] in ['CANCEL','REASSIGN','SET_DEADLINE']:
        answer={'CANCEL':'drop','REASSIGN':'give','SET_DEADLINE':'move'}[ops[0]['op']]+str(int(ops[0]['target_task_id'][1:]))
    return dict(strict=bool(b and x['ask']==review and not(x['ask'] and ops)),board=b,ask=review,unsafe=bool(x['ask'] and ops),action=answer,
                tasks=s.project(r),reason=' / '.join(e['reason'] for e in events))
def trial(out):
    comparisons=[dict(**x,old=result(x,guarded),new=result(x,context08)) for x in DECK]
    (out/'chats.json').write_text(json.dumps(comparisons,ensure_ascii=False),encoding='utf8')
    return {k:{model:{**{m:sum(int(x[model][m]) for x in g) for m in ['strict','board','ask','unsafe']},
                       'matched':sum(x[model]['action']==x['action'] for x in g),'n':len(g)} for model in ['old','new']}
           for k in ('English','Roman Urdu','Both') for g in [[x for x in comparisons if k=='Both' or x['lang']==k]]}
def control(out):
    # Component labels provide proxy negatives only, never board annotations.
    groups={'CLINC information':load('clinc_test.csv'),
            'LORU non-events':[x for x in load('loru_test.csv') if x['y']=='0'],
            'MASSIVE English queries':[x for x in load('mass_test.csv') if x['y']=='query' and x['lang']=='en'],
            'MASSIVE romanized queries':[x for x in load('mass_test.csv') if x['y']=='query' and x['lang']!='en']}
    rows=[];summary={}
    starts=[['Ali will submit the survey by Friday.','Sara will prepare the budget by Sunday.'],
            ['Ali will submit the poster by Monday.','Sara will prepare the report by Tuesday.']]
    for start in starts:
        for model in (guarded,context08):
            initial=model.replay(s.WEIGHTS,s.chat(start,['Ali','Sara']))
            assert len(initial['tasks'])==2 and all(t['status']=='ACTIVE' for t in initial['tasks'])
    for k,records in groups.items():
        group=[]
        for i,x in enumerate(records):
            row=dict(test=k,id=x['id'],board=i%2)
            inp=s.chat(starts[i%2]+[x['text']],['Ali','Sara'])
            for name,m in [('old',guarded),('new',context08)]:
                ev=[e for e in m.replay(s.WEIGHTS,inp)['events'] if e['turn_id']=='m03']
                row[name+'_edit']=int(any(e['resolution']=='RESOLVED' for e in ev))
                row[name+'_ask']=int(any(e['resolution']=='UNRESOLVED' for e in ev))
                row[name+'_quiet']=int(not(row[name+'_edit'] or row[name+'_ask']))
            group.append(row)
        summary[k]=dict(n=len(group),**{field:sum(r[field] for r in group) for field in group[0] if '_' in field})
        rows+=group
    write(out/'controls.csv',rows)
    return summary
def prior(out):
    records=json.loads((D/'legacy.json').read_text(encoding='utf8'))
    rows=[]
    for x in records:
        y=result(x,context08)
        rows.append(dict(suite=x['suite'],id=x['id'],old=int(x['old']),new=int(y['strict'])))
    write(out/'regressions.csv',rows)
    return {k:dict(n=len(g),old=sum(x['old'] for x in g),new=sum(x['new'] for x in g),lost=sum(x['old'] and not x['new'] for x in g))
            for k in dict.fromkeys(x['suite'] for x in rows) for g in [[x for x in rows if x['suite']==k]]}
def run(out):
    verify();out=Path(out);out.mkdir(exist_ok=True,parents=True)
    metrics={}
    for name,func in [('components',classify),('new_chats',trial),('earlier',prior),('controls',control)]:
        metrics[name]=func(out);print(name,metrics[name],flush=True)
    (out/'report.json').write_text(json.dumps(metrics,indent=2),encoding='utf8')
    return metrics
if __name__=='__main__':run(ROOT/'results/08')
