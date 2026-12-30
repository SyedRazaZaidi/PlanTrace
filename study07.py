"""PlanTrace 07 • paired deterministic evaluation. No network and no lookahead."""
from pathlib import Path
import json,csv,sys,time,re,hashlib,collections
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'project'))
import candidate,refined,engine
DATA=ROOT/'data07'
WEIGHTS=candidate.bundle(ROOT)
FIELDS=('title','owner','deadline','status')
METHODS=('05','05 + spelling','07 no ranker','07')

def chat(messages,names,speakers=None):
    speakers=speakers or ['Moderator']*len(messages)
    names=list(dict.fromkeys([*names,*speakers]))
    return {'speakers':{s:s for s in names},'turns':[dict(turn_id=f'm{j:02}',speaker_id=s,text=t) for j,(s,t) in enumerate(zip(speakers,messages),1)]}

def cases(suite):
    if suite=='fresh':
        yield from json.loads((DATA/'fresh.json').read_text(encoding='utf8'))
    elif suite=='spelling':
        for x in json.loads((DATA/'spelling.json').read_text()):
            prior=[]
            for title,owner,date in x['prior']:
                is_target=title==x['expected']
                day=x['next'] if x['action']=='Move' and is_target else date
                status='CANCELLED' if is_target and x['action']=='Cancel' else 'ACTIVE'
                prior.append([title,owner,day[:3].upper(),status])
            yield dict(id='-'.join([x['family'],x['style'],x['variant']]),family=x['family'],style=x['style'],focus='m03',action=x['action'],
                inp=chat(x['messages'],x['roster']),want=prior,ask=x['variant']=='C',variant=x['variant'])
    else:
        for line in (DATA/(suite+'.jsonl')).read_text().splitlines():
            x=json.loads(line);focus=x['metadata'].get('contrast_turn_id') or x['metadata'].get('control_turn_id') or x['turns'][-1]['turn_id']
            inp={'speakers':x['speakers'],'turns':[{k:t[k] for k in ['turn_id','speaker_id','text']} for t in x['turns']]}
            ask=any(e['resolution']=='UNRESOLVED' for t in x['turns'] if t['turn_id']==focus for e in t['events'])
            yield dict(id=x['chat_id'],family=x['family_id'],style=x.get('language','mixed'),focus=focus,action=x.get('operation_stratum','Control'),
                       inp=inp,want=[[t.get(k) for k in FIELDS] for t in x['gold_tasks']],ask=ask,variant=x.get('variant',''))
def project(out):
    return [[t.get(k) for k in FIELDS] for t in out['tasks']]
def same(a,b):
    def fixed(rows):
        return [[t[0].strip().casefold(),*t[1:]] for t in rows]
    return fixed(a)==fixed(b)
def infer(inp,name):
    if name=='05':return candidate.replay(WEIGHTS,inp)
    if name=='05 + spelling':
        turns=[{**t,'text':refined.normalize7(t['text'],inp['speakers'].values())[0]} for t in inp['turns']]
        return candidate.replay(WEIGHTS,dict(inp,turns=turns))
    return refined.replay(WEIGHTS,inp,ranker=name!='07 no ranker')
def evaluate(suites=('spelling','stress','check','fresh'),methods=METHODS):
    rows=[];examples=[]
    for suite in suites:
        for x in cases(suite):
            inp=x['inp'];text={t['turn_id']:t['text'] for t in inp['turns']};preds={}
            for name in methods:
                start=time.perf_counter();p=infer(inp,name);ms=(time.perf_counter()-start)*1000
                result=project(p)
                if name.startswith('07'):
                    assert all(text[e['turn_id']][slice(*e['span'])]==e['raw'] for e in p['events']),x['id']
                board=same(result,x['want'])
                edits=[e for e in p['events'] if e['turn_id']==x['focus']]
                review=any(e['resolution']=='UNRESOLVED' for e in edits)
                unsafe=x['ask'] and any(e['resolution']=='RESOLVED' for e in edits)
                strict=board and x['ask']==review and not unsafe
                preds[name]={'correct':strict,'tasks':result,'review':review,'reason':' / '.join(e['reason'] for e in edits)}
                rows.append(dict(suite=suite,id=x['id'],family=x['family'],style=x['style'],action=x['action'],variant=x['variant'],
                                 model=name,board=int(board),strict=int(strict),ask=int(x['ask']),review=int(review),unsafe=int(unsafe),
                                 ms=round(ms,3),changes=sum(len(t['edits']) for t in p.get('transformations',[]))))
            examples.append({'suite':suite,**x,'predictions':preds})
    return rows,examples
def export(rows,examples,dst):
    dst=Path(dst);dst.mkdir(exist_ok=True,parents=True)
    with (dst/'decisions.csv').open('w',newline='',encoding='utf8') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
    (dst/'predictions.json').write_text(json.dumps(examples,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    report={}
    for suite in dict.fromkeys(r['suite'] for r in rows):
        report[suite]={}
        for name in METHODS:
            g=[r for r in rows if r['suite']==suite and r['model']==name]
            if not g:continue
            times=sorted(r['ms'] for r in g)
            summary={k:sum(r[k] for r in g) for k in ['strict','board','ask','review','unsafe']}
            summary.update(n=len(g),families=len({r['family'] for r in g}),tp=sum(r['ask']*r['review'] for r in g),median=times[len(times)//2],p95=times[(95*len(times)+99)//100-1])
            report[suite][name]=summary
    (dst/'metrics.json').write_text(json.dumps(report,indent=2))
    return report
if __name__=='__main__':
    sets=sys.argv[1:] or ['spelling','stress','check','fresh']
    rows,examples=evaluate(suites=sets)
    for k,v in export(rows,examples,ROOT/'results'/'07').items():
        print(k,[(m,d['strict'],d['board'],d['tp'],d['unsafe']) for m,d in v.items()])
