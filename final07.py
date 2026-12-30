"""Reproducible five-system comparison, preserving both prior evaluation snapshots."""
import assess07,study07 as s
from pathlib import Path
import guarded,json,hashlib
ROOT=s.ROOT
SUITES=('varied','spelling','fresh','stress','check','en','roman_urdu','followup')
def run(dst,sets=SUITES):
    assess07.check()
    for file,digest in json.loads((ROOT/'FINAL07.json').read_text()).items():
        if hashlib.sha256((ROOT/file).read_bytes()).hexdigest()!=digest:raise ValueError('Modified file '+file)
    base,methods,infer=s.cases,s.METHODS,s.infer
    def cases(suite):
        if suite in ('varied','followup'):return json.loads((ROOT/f'data07/{suite}.json').read_text(encoding='utf-8'))
        return base(suite)
    def predict(inp,name):
        if name=='07+':return guarded.replay(s.WEIGHTS,inp)
        return infer(inp,name)
    try:
        s.cases=cases;s.METHODS=methods+('07+',);s.infer=predict
        rows,examples=s.evaluate(sets,s.METHODS)
        assert len(rows)==len(examples)*len(s.METHODS)
        return s.export(rows,examples,dst)
    finally:s.cases,s.METHODS,s.infer=base,methods,infer
if __name__=='__main__':
    for name,group in run(ROOT/'results/final07').items():
        print(name,[(m,v['strict'],v['board'],v['unsafe']) for m,v in group.items()])
