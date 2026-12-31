"""Independent-source negative controls, language ablations and paired release checks."""
from pathlib import Path
import json
import study10
from study12 import parse, predict, shape, run as commands
import plantrace as app

ROOT=Path(__file__).resolve().parent


def evaluate():
    # CLINC labels identify information requests. The no-edit target is our test protocol.
    queries=json.loads((ROOT/'data13/clinc-validation.json').read_text(encoding='utf8'))
    context=['Ali will prepare the slides by Friday.','Sara will prepare the report by Monday.']
    start=shape(predict(context))
    assert len(start)==2
    outcomes=[]
    for q in queries:
        d=predict(context+[q['question']])
        last=[e for e in d['events'] if e['turn_id']=='m03']
        outcomes.append(dict(**q,unchanged=shape(d)==start,asked=any(e['resolution']=='UNRESOLVED' for e in last)))
    study10.validate()
    transfer=study10.load('data10/transfer.json')
    modes={'Full release':{},'No phrase recovery':{'phrases':False},'No spelling normalization':{'normalize':False},
           'No title ranker':{'ranker':False},'No follow-up resolution':{'follow':False}}
    # Protocol and target board equality match Notebook 10.
    counts={}
    for name,options in modes.items():
        class Ablation:
            @staticmethod
            def replay(model,chat):
                return app.final_engine.replay(model,chat,**options)
        counts[name]=sum(study10.score(c,Ablation)['ok'] for c in transfer)
    replay={}
    for name,src in [('Development','results/09/cases.json'),('Challenge','data08/deck.json'),('Legacy','data08/legacy.json')]:
        data=study10.load(src)
        replay[name]={'total':len(data),'passed':sum(study10.score(c,app.final_engine)['ok'] for c in data)}
    replay['Transfer']={'total':len(transfer),'passed':counts['Full release']}
    checks=commands()
    return dict(external={'n':len(queries),'unchanged':sum(o['unchanged'] for o in outcomes),
                          'asked':sum(o['asked'] for o in outcomes)},
                regression=replay,outcomes=outcomes, ablation=counts, transfer_n=len(transfer),
                scenarios=sum(r['ok'] for r in checks), scenario_n=len(checks))


if __name__=='__main__':
    result=evaluate()
    (ROOT/'results/final/audit.json').write_text(json.dumps(result,indent=1,ensure_ascii=False),encoding='utf8')
    print(result['external'],result['ablation'])
