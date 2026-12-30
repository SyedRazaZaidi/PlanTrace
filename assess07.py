"""Evaluation entry point. Route pre-authored examples through the same frozen scorer."""
import study07 as s
import json,hashlib
from pathlib import Path
ROOT=s.ROOT
def check():
    for f,d in json.loads((ROOT/'LOCK07.json').read_text())['sha256'].items():
        if hashlib.sha256((ROOT/f).read_bytes()).hexdigest()!=d:raise ValueError('Changed source: '+f)
    for f,d in json.loads((ROOT/'CASES07.json').read_text()).items():
        if hashlib.sha256((ROOT/f).read_bytes()).hexdigest()!=d:raise ValueError('Changed test file: '+f)
def run(dest,sets=('spelling','stress','check','fresh','varied','en','roman_urdu')):
    check()
    loader=s.cases
    def cases(suite):
        if suite=='varied':return json.loads((ROOT/'data07/varied.json').read_text())
        return loader(suite)
    s.cases=cases
    try:rows,examples=s.evaluate(sets)
    finally:s.cases=loader
    assert len(rows)==len(examples)*4
    return s.export(rows,examples,dest)
if __name__=='__main__':
    for k,v in run(ROOT/'results/07').items():
        print(k,[(m,d['strict'],d['board'],d['tp'],d['unsafe']) for m,d in v.items()],flush=True)
