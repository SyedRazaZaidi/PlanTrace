"""Build the Overview figures directly from credited datasets and saved predictions."""
from pathlib import Path
import json,csv
from collections import Counter

ROOT=Path(__file__).resolve().parent

def figures():
    def load(name):
        return json.loads((ROOT/name).read_text(encoding='utf8'))
    def sample(name):
        with (ROOT/f'data07/{name}.jsonl').open(encoding='utf8') as f:
            rows=[json.loads(line) for line in f]
        turns=[t for r in rows for t in r['turns']]
        return dict(n=len(rows), turns=len(turns), ops=Counter(e['op'] for t in turns for e in t['events']),
                    languages=Counter(tag for t in turns for tag in t.get('language_tags',[])),
                    lengths=Counter(len(r['turns']) for r in rows))
    with (ROOT/'results/10/predictions.csv').open(encoding='utf8') as f:
        pred=list(csv.DictReader(f))
    summary=load('results/10/metrics.json')
    for suite in ('Development','Challenge','Legacy','Transfer'):
        relevant=[r for r in pred if r['suite']==suite]
        assert len(relevant)==summary[suite]['total']
        for stage in ('prior','current','post'):
            assert sum(int(r[stage]) for r in relevant)==summary[suite][stage]
    pairs={}
    for r in pred:
        if r['suite']!='Transfer': continue
        pair=pairs.setdefault(r['family'],{})
        pair[r['group']]={k:int(r[k]) for k in ['prior','current','post']}
        pair[r['group']].update({k:json.loads(r[k]) for k in ['messages','actual','expected']})
        pair[r['group']]['reason']=r['reason']
    assert len(pairs)==16 and all(len(p)==2 for p in pairs.values())
    slices=load('results/09/metrics.json')['variants']
    repair={k:{'n':v['n'],'before':v['09'],'after':sum(int(r['current']) for r in pred if r['suite']=='Development' and r['style']==k)}
            for k,v in slices.items() if v['09']<v['n']}
    return dict(corpus={k:sample(k) for k in ['train','dev']},paired=pairs,
                components=load('results/08/report.json')['components'],repair=repair)
if __name__=='__main__':
    (ROOT/'results/10/visuals.json').write_text(json.dumps(figures(),indent=1,ensure_ascii=False),encoding='utf8')
