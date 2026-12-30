"""Refit the title selector from train only. Choose settings on development chats."""
from pathlib import Path
import sys,json,hashlib
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'project'))
import spans07
def read(part):
    return [json.loads(row) for row in (ROOT/'data07'/f'{part}.jsonl').read_text(encoding='utf8').splitlines()]
def examples(corpus,augment):
    unique=set()
    for chat in corpus:
        roster=list(chat['speakers'].values())
        for t in chat['turns']:
            labels=[ev['value']['title'] for ev in t['events'] if ev['op']=='CREATE']
            if len(labels)>1:continue
            title=labels[0].lower() if labels else ''
            samples=[t['text'].lower()]
            if title and augment:
                o=roster[0].lower()
                for name in dict.fromkeys([title,title.split()[-1]]):
                    samples_=[f'{o} will submit {name} by friday',f'{o} {name} monday tak submit karega',
                              f'{name} {o} ke zimmay hai friday tak',f'{o} will finish the {name} on wednesday',
                              f'{o} ko {name} tuesday tak dena hai',f'{o} will prepare {name} by monday',
                              f'{name} is due on friday',f'{o} is responsible for {name} due on monday',
                              f'by friday {o} should submit the {name}',f'{o} se {name} tuesday tak chahiye',
                              f'{name} assigned to {o} by sunday',f'{name} ka zimma {o} ko saturday tak',
                              f'wednesday ko {o} se {name} milna hai',f'{o} will upload the {name} by thursday',f'assignment: {name}, {o}, saturday',
                              f'{name} assigned: {o} by sunday', f'friday tak {o} se {name} tayyar kar dena',
                              f'by wednesday {o} will deliver {name}',f'kaam: {name}, {o}, friday',
                              f'{o} ko {name} karna hai by sunday']
                    for text in samples_:
                        if text not in unique:
                            unique.add(text);yield text,roster,name
            for text in samples:
                if text not in unique:
                    unique.add(text);yield text,roster,title

def fit(write=False):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    from threadpoolctl import threadpool_limits
    train,dev=read('train'),read('dev')
    assert not ({r['family_id'] for r in train}&{r['family_id'] for r in dev})
    rows=list(examples(train,True)); validation=list(examples(dev,False))
    assert not ({t for t,_,label in rows if label}&{t for t,_,label in validation if label})
    X=[];y=[]
    for text,roster,label in rows:
        for value,feat in spans07.spans(text,roster):
            X.append(dict.fromkeys(feat,1));y.append(int(value.lower()==label))
    vec=DictVectorizer()
    x=vec.fit_transform(X)
    grid=[];winner=None
    for c in [.25,1.,4.]:
        with threadpool_limits(limits=1):
            clf=LogisticRegression(C=c,max_iter=600,tol=1e-7,random_state=307).fit(x,y)
        model={'bias':round(float(clf.intercept_[0]),8),'coef':{k:round(float(w),8) for k,w in zip(vec.get_feature_names_out(),clf.coef_[0])}}
        predictions=[(*spans07.best(t,r,model),gold) for t,r,gold in validation]
        for threshold in [.01,.03,.08,.18,.35,.50,.70,.82]:
            tp=sum(s>=threshold and v==g for v,s,g in predictions)
            fp=sum(s>=threshold and v!=g for v,s,g in predictions)
            fn=sum(bool(g) and (s<threshold or v!=g) for v,s,g in predictions)
            f1=2*tp/max(1,2*tp+fp+fn)
            grid.append(dict(C=c,threshold=threshold,tp=tp,fp=fp,fn=fn,f1=round(f1,6)))
            metric=f1,-fp,threshold,-c
            if not winner or metric>winner[0]:winner=(metric,{**model,**grid[-1]})
    m=winner[1]
    m['fit']={'training_chats':len(train),'unique_clauses':len(rows),'windows':len(y),'positive':sum(y),'dev_clauses':len(validation),'features':x.shape[1],'grid':grid}
    if write:(ROOT/'results/span07.json').write_text(json.dumps(m,ensure_ascii=False,indent=1,sort_keys=True))
    return m
if __name__=='__main__':
    m=fit(True)
    print({k:v for k,v in m.items() if k not in ['coef','fit']},{k:v for k,v in m['fit'].items() if k!='grid'})
