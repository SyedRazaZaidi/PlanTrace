"""Controlled stress tests. Reference labels constructed independently of inference."""
from pathlib import Path
import study07 as s,study08 as old
import context08,intelligence,csv,json,math,time,statistics as st,random,hashlib
from collections import defaultdict
ROOT=Path(__file__).resolve().parent
methods={'08':{},'No phrases':{'phrases':False},'No replies':{'follow':False},'No spelling':{'typos':False},'09':{}}
def build():
    cases=[]
    nouns='seating chart|media list|menu cards|ticket log|site map|team photo|invitation|travel budget|help sheet|handout|route sketch|sensor log|lighting plan|photo reel|audio file|donation list|fee voucher|lesson outline|welcome banner|demo script|feedback form|venue photos|status update|lab notes'.split('|')
    ppl='Hira Saad Maha Arif Alina Umair Rida Faiz'.split()
    def add(kind,style,lines,want,ask=False):
        cases.append(dict(id=f'B{j+1:02}-{len(cases)%15+1:02}',family=j+1,group=kind,style=style,inp=s.chat(lines,[a,b]),want=want,ask=ask))
    for j,x in enumerate(nouns):
        a,b=ppl[j%8],ppl[(j+3)%8]
        y=nouns[(j+5)%24]
        verb=['share','prepare','submit','send'][j%4]
        typo=['shre','prepre','sbmit','snd'][j%4]
        ending='karegi' if j%2==0 else 'karega'
        seed=f'{a} will {verb} the {x} by tomorrow.'
        free=[f'Kal tak {x} {verb} karna, {a}.', f'{a}, please {verb} the {x} tomorrow.',f'{a} {x} {verb} karega kal tak.',f'Tomorrow, {a} will {verb} the {x}.'][j%4]
        for style,line in [('English',seed),('Roman Urdu',f'{a} {x} kal tak {verb} {ending}.'),('Short forms',f'{a} kl {x} {verb} kry '+('ga' if j%2 else 'gi')),('Typos',f'{a} {x} kall tak {typo} {ending}'),('Code-switch',f'{a} will {verb} the {x} kal.'),('Free order',free)]:
            add('Spelling',style,[line],[[x,a,'TOMORROW','ACTIVE']])
        add('What-if','Owner',[seed.replace(a+' ',b+' ',1)],[[x,b,'TOMORROW','ACTIVE']])
        add('What-if','Date',[seed.replace('tomorrow','Tuesday')],[[x,a,'TUE','ACTIVE']])
        add('What-if','Negation',[seed.replace('will ','will not ')],[])
        pair=lambda p='ACTIVE',q='ACTIVE':[[x,a,'FRI',p],[y,b,'FRI',q]]
        base=[f'{a} will submit the {x} by Friday.',f'{b} will prepare the {y} by Friday.']
        ask=base+['Cancel the Friday task.' if j%2 else 'Jumma wala kaam hata do.']
        add('Dialogue','Ask',ask,pair(),True)
        add('Dialogue','Select one',ask+[[x,'second one','pehla',b][j%4]],pair('ACTIVE','CANCELLED') if j%2 else pair('CANCELLED'))
        add('Dialogue','Select both',ask+['both' if j%2 else 'dono'],pair('CANCELLED','CANCELLED'))
        add('Dialogue','Keep both',ask+['keep both' if j%2 else 'rehne do'],pair())
        add('Dialogue','Complete',base+[x+(' ho gaya.' if j%2 else ' is done.')],pair('DONE'))
        add('Dialogue','Keep',base+[['The Friday train was cancelled.','Jumma ki bus cancel hui.','Is the Friday task done?','Please do not cancel the Friday task.'][j%4]],pair())
    return cases
def dump(path,obj):path.write_text(json.dumps(obj,ensure_ascii=False,indent=1),encoding='utf8')
def run(out):
    old.verify()
    out=Path(out);out.mkdir(exist_ok=True,parents=True)
    cases=build()
    key=lambda c:tuple(t['text'].casefold() for t in c['inp']['turns'])
    assert len(cases)==len({c['id'] for c in cases})==len({key(c) for c in cases})==360
    assert not set(map(key,cases))&set(map(key,old.DECK))
    dump(out/'cases.json',cases)
    rng=random.Random(309)
    for m in methods:(context08 if m=='08' else intelligence).replay(s.WEIGHTS,cases[0]['inp'],**methods[m])
    rows=[];timing=defaultdict(list);fam=defaultdict(list)
    for c in cases:
        order=list(methods);rng.shuffle(order)
        r={k:c[k] for k in ('id','family','group','style','want','ask')}
        r['text']=key(c)[-1]
        for m in order:
            before=time.perf_counter()
            d=(context08 if m=='08' else intelligence).replay(s.WEIGHTS,c['inp'],**methods[m])
            ms=1000*(time.perf_counter()-before)
            timing[m].append(ms)
            board=s.project(d)
            need=any(e['resolution']=='UNRESOLVED' and not e.get('answered') for e in d['events'])
            safe=not c['ask'] or not any(e['resolution']=='RESOLVED' and e['turn_id']==c['inp']['turns'][-1]['turn_id'] for e in d['events'])
            r[m]=int(s.same(board,c['want']) and need==c['ask'] and safe)
            if m in ('08','09'):
                r[m+'_board']=board
                r[m+'_ask']=need
                r[m+'_ms']=round(ms,4)
                r[m+'_reason']=d['events'][-1]['reason'] if d['events'] else ''
        rows.append(r);fam[r['family']].append(r)
    old.write(out/'scores.csv',rows)
    def counts(group):return {'n':len(group),**{m:sum(r[m] for r in group) for m in methods}}
    def groups(k):return {x:counts([r for r in rows if r[k]==x]) for x in dict.fromkeys(r[k] for r in rows)}
    summary=dict(total=counts(rows),groups=groups('group'),variants=groups('style'))
    deltas=[sum(r['09']-r['08'] for r in g)*100/len(g) for g in fam.values()]
    rng=random.Random(9009)
    sims=sorted(st.mean(rng.choices(deltas,k=len(deltas))) for _ in range(5000))
    wins=sum(x>0 for x in deltas);losses=sum(x<0 for x in deltas);n=wins+losses
    summary['paired']=dict(change=st.mean(deltas),low=sims[124],high=sims[4874],wins=wins,losses=losses,ties=len(deltas)-n,sign_p=min(1,2*sum(math.comb(n,k) for k in range(min(wins,losses)+1))/2**n))
    summary['time']={m:dict(median=round(st.median(v),3),p95=round(sorted(v)[math.ceil(.95*len(v))-1],3)) for m,v in timing.items()}
    summary['consistent']={m:sum(len({(str(r[m+'_board']).lower(),r[m+'_ask']) for r in g if r['group']=='Spelling'})==1 for g in fam.values()) for m in ('08','09')}
    summary['all_correct']={m:sum(all(r[m] for r in g if r['group']=='Spelling') for g in fam.values()) for m in ('08','09')}
    legacy=json.loads((ROOT/'data08/legacy.json').read_text(encoding='utf8'))
    archive=[{'id':x['id'],'suite':name,'08':int(old.result(x,context08)['strict']),'09':int(old.result(x,intelligence)['strict'])} for name,arr in [('Legacy',legacy),('Challenge',old.DECK)] for x in arr]
    old.write(out/'archive.csv',archive)
    summary['archive']={name:{'n':len(arr),**{m:sum(r[m] for r in archive if r['suite']==name) for m in ['08','09']}} for name,arr in [('Legacy',legacy),('Challenge',old.DECK)]}
    dump(out/'metrics.json',summary)
    return rows,summary
if __name__=='__main__':run(ROOT/'results/09')

