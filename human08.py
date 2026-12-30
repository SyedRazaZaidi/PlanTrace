"""Two-rater audit of action and target. No labels or submissions are invented."""
import json,re,collections
from study08 import PILOT,LABELS,TOKEN
IDS={x['id'] for x in PILOT}
def parse(doc):
    if not isinstance(doc,dict) or doc.get('study')!=TOKEN or doc.get('complete') is not True:
        raise ValueError('Select a completed 12-chat review. Drafts and previous 48-chat exports are incompatible.')
    name=doc.get('alias')
    if not isinstance(name,str) or not re.fullmatch('[a-zA-Z0-9_-]{2,24}',name):raise ValueError('Invalid reviewer alias')
    rows=doc.get('answers')
    if not isinstance(rows,list) or len(rows)!=len(IDS):raise ValueError('One answer is required for every chat')
    out={}
    for r in rows:
        if not isinstance(r,dict) or not isinstance(r.get('id'),str) or r.get('id') not in IDS or r['id'] in out or r.get('choice') not in LABELS or r.get('confidence') not in ('high','low'):
            raise ValueError('Invalid, repeated or unknown judgment')
        out[r['id']]=r
    return name.lower(),out
def agreement(a,b):
    assert len(a)==len(b) and len(a)
    x,y=collections.Counter(a),collections.Counter(b)
    n=len(a);same=sum(i==j for i,j in zip(a,b));expected=sum(x[k]*y[k] for k in x)/n**2
    return dict(n=n,agree=same,rate=same/n,kappa=None if expected==1 else (same/n-expected)/(1-expected))
def evaluate(doc1,doc2,observed):
    (name,a),(who,b)=parse(doc1),parse(doc2)
    if name==who:raise ValueError('Use two distinct reviewer aliases')
    idx={x['id']:x for x in observed if x['id'] in IDS}
    if set(idx)!=IDS:raise ValueError('Wrong set of model predictions')
    def study(ids):
        v=[a[k]['choice'] for k in ids];w=[b[k]['choice'] for k in ids]
        common=[k for k in ids if a[k]['choice']==b[k]['choice']]
        return dict(exact=agreement(v,w),action=agreement([c.rstrip('12') for c in v],[c.rstrip('12') for c in w]),
          agreed=len(common),disagreements=[k for k in ids if k not in common],
          low_confidence=sum('low' in (a[k]['confidence'],b[k]['confidence']) for k in ids),
          matches={m:sum(idx[k][m]['action']==a[k]['choice'] for k in common) for m in ('old','new')})
    return {lang:study([x['id'] for x in PILOT if lang=='Both' or x['lang']==lang]) for lang in ('Both','English','Roman Urdu')}
