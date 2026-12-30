"""Re-evaluate PlanTrace without training, external calls or private messages."""
import hashlib,json,csv,random,statistics
from pathlib import Path
import study07 as s
import intelligence, language, commitments
ROOT=Path(__file__).resolve().parent
def load(f):
    return json.loads((ROOT/f).read_text(encoding='utf8'))
def validate():
    for name,digest in load('data10/lock.json').items():
        if hashlib.sha256((ROOT/name).read_bytes()).hexdigest()!=digest:
            raise ValueError(f'Frozen engine changed in {name}. Keep the original study separate.')
    key=lambda c:tuple(t['text'].casefold().strip() for t in c['inp']['turns'])
    new=list(map(key,load('data10/transfer.json')))
    previous={key(c) for f in ['data08/legacy.json','data08/deck.json','results/09/cases.json'] for c in load(f)}
    assert len(new)==len(set(new))==32 and previous.isdisjoint(new)
def score(c,model):
    d=model.replay(s.WEIGHTS,c['inp'])
    focus=c.get('focus',c['inp']['turns'][-1]['turn_id'])
    focused=[e for e in d['events'] if e['turn_id']==focus]
    unresolved=focused if 'focus' in c else d['events']
    review=any(e['resolution']=='UNRESOLVED' and not e.get('answered') for e in unresolved)
    applied=[e for e in focused if e['resolution']=='RESOLVED']
    target=applied[0]['target_task_id'] if len(applied)==1 else 'REVIEW' if review and not applied else ''
    board=s.project(d)
    match=s.same(board,c['want'])
    return dict(ok=int(match and review==c['ask'] and not(c['ask'] and applied)),actual=board,board=match,review=review,target=target,reason=focused[-1]['reason'] if focused else '')
def compare(runs):
    reference=load('data10/comparators.json')
    assert len(reference)==len(runs)==84
    names=['Recency','Text','Qwen','PlanTrace']
    for c in reference:
        x,p=runs[c['code']]
        assert c['turns']==[[x['inp']['speakers'].get(t['speaker_id']),t['text']] for t in x['inp']['turns']]
        assert s.same(c['expected'],x['want'])
        c['runs']['PlanTrace']=dict(p,valid=True,focus=[(c['runs']['Text']['focus'] or [None])[0],p['op']])
    result={}
    for name in names:
        targets={};boards=valid=asked=unsafe=0
        for c in reference:
            d=c['runs'][name]
            valid+=d['valid']
            boards+=int(d['valid'] and s.same(d['actual'],c['expected']))
            if c['subset']!='matched':continue
            family,letter=c['code'].rsplit('_',1)
            if letter in ('A','B'):
                targets.setdefault(family,[]).append(bool(d['valid'] and d['focus'][0]==d['focus'][1] and d['target']==c['runs']['Text']['want']))
            else:
                asked+=int(d['valid'] and d['focus'][1]=='REVIEW')
                unsafe+=int(d['valid'] and d['focus'][1] in ('SET_DEADLINE','CANCEL','REASSIGN','CREATE','COMPLETE'))
        assert len(targets)==18 and all(len(v)==2 for v in targets.values())
        result[name]=dict(pairs=sum(map(all,targets.values())),valid=valid,boards=boards,asked=asked,edits=unsafe)
    return result
def run(out=None):
    validate()
    out=Path(out or ROOT/'results/10')
    out.mkdir(parents=True,exist_ok=True)
    summary={}; rows=[];errors=[]; check={}
    for key,src in [('Development','results/09/cases.json'),('Transfer','data10/transfer.json'),('Challenge','data08/deck.json'),('Legacy','data08/legacy.json')]:
        data=load(src)
        group={}
        for c in data:
            a=score(c,intelligence)
            d=score(c,language)
            post=score(c,commitments)
            if c.get('suite')=='check':
                r=language.replay(s.WEIGHTS,c['inp'])
                e=[e for e in r['events'] if e['turn_id']==c['focus']]
                d['op']='REVIEW' if d['review'] else e[0]['op'] if len(e)==1 and e[0]['resolution']=='RESOLVED' else 'NONE'
                check[c['id']]=(c,d)
            band=c.get('group',c.get('suite',c.get('lang','Other')))
            entry=group.setdefault(band,dict(total=0,prior=0,current=0,post=0))
            entry['post']+=post['ok'];entry['total']+=1;entry['prior']+=a['ok'];entry['current']+=d['ok']
            texts=[t['text'] for t in c['inp']['turns']]
            rows.append(dict(suite=key,id=c['id'],group=band,style=c.get('style',''),family=c.get('family',''),prior=a['ok'],current=d['ok'],post=post['ok'],post_board=json.dumps(post['actual']),messages=json.dumps(texts),expected=json.dumps(c['want']),expected_review=c['ask'],actual=json.dumps(d['actual']),review=d['review'],reason=d['reason']))
            if not d['ok']:errors.append(rows[-1])
        summary[key]={k:sum(x[k] for x in group.values()) for k in ['total','prior','current','post']}
        summary[key]['groups']=group
    assert summary['Development']['prior']==335
    summary['comparison']=compare(check)
    summary['pilot']=load('results/09/pilot.json')['Both']
    transfer=[r for r in rows if r['suite']=='Transfer']
    matched=[[r for r in transfer if r['family']==f] for f in sorted({r['family'] for r in transfer})]
    diffs=[(g[0]['current']+g[1]['current']-g[0]['prior']-g[1]['prior'])*50 for g in matched]
    randomizer=random.Random(1001)
    sims=sorted(statistics.mean(randomizer.choices(diffs,k=len(diffs))) for _ in range(5000))
    summary['paired']=dict(both=sum(all(r['current'] for r in g) for g in matched),n=len(matched),delta=statistics.mean(diffs),lower=sims[124],upper=sims[4874])
    with (out/'predictions.csv').open('w',encoding='utf8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
    for n,data in [('metrics',summary),('errors',errors)]:
        (out/(n+'.json')).write_text(json.dumps(data,indent=2),encoding='utf8')
    return summary,rows,errors
if __name__=='__main__':
    result,_,misses=run()
    print(result['comparison'],result['Transfer'],result['paired'])
    print([r['id'] for r in misses])

