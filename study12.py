"""Deterministic checks of the proposed task changes and original source spans."""
import json
from pathlib import Path
import plantrace as app

ROOT=Path(__file__).resolve().parent
EXAMPLES=[
    ('Mixed assignment', 'Ali kal tak presentation bana dega, lekin report Sara Friday ko submit karegi.',
     [('presentation','Ali','TOMORROW','ACTIVE'),('report','Sara','FRI','ACTIVE')]),
    ('Postpone one', 'Ali ki presentation Monday tak postpone kar do.',
     [('presentation','Ali','MON','ACTIVE'),('report','Sara','FRI','ACTIVE')]),
    ('Handoff', 'Give the report to Hira.',
     [('presentation','Ali','MON','ACTIVE'),('report','Hira','FRI','ACTIVE')]),
    ('Finish', 'The report is done.',
     [('presentation','Ali','MON','ACTIVE'),('report','Hira','FRI','DONE')]),
    ('Cancel', 'Cancel the presentation.',
     [('presentation','Ali','MON','CANCELLED'),('report','Hira','FRI','DONE')])]
URDU=[
    ('Assignment','علی جمعہ تک رپورٹ تیار کرے گا۔',[('report','Ali','FRI','ACTIVE')]),
    ('Change date','رپورٹ پیر تک منتقل کر دو۔',[('report','Ali','MON','ACTIVE')]),
    ('Change owner','رپورٹ سارہ کو دے دو۔',[('report','Sara','MON','ACTIVE')]),
    ('Unsupported','یہ ایک پیغام ہے۔',[('report','Sara','MON','ACTIVE')]),
    ('Cancel','رپورٹ منسوخ کر دو۔',[('report','Sara','MON','CANCELLED')])]


def parse(texts):
    return app.serve.parse({'messages':[dict(speaker='Noor',text=t) for t in texts],
                            'roster':['Ali','Sara','Hira','Noor']})


def predict(texts):
    return app.final_engine.replay(app.serve.WEIGHTS,parse(texts))


def shape(result):
    return [(t['title'].lower(),t['owner'],t['deadline'],t['status']) for t in result['tasks']]


def run():
    tests=[]
    for lang,suite in [('Mixed',EXAMPLES),('Urdu script',URDU)]:
        history=[]
        for name,text,expected in suite:
            history.append(text)
            result=predict(history)
            spans=all(history[int(e['turn_id'][1:])-1][slice(*e['span'])]==e['raw'] for e in result['events'])
            tests.append(dict(lang=lang,name=name,text=text,actual=shape(result),expected=expected,
                              spans=spans,ok=shape(result)==expected and spans))
    return tests


if __name__=='__main__':
    out=run()
    for row in out:print(row['name'],row['ok'],row['actual'] if not row['ok'] else '')
    assert all(r['ok'] for r in out)
    (ROOT/'results/final/commands.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf8')
