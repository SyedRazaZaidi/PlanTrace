"""A lightweight span ranker. Token identities inside proposed titles are masked."""
import re
import math
from resolve import norm,daylist

WORD=re.compile(r"[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*")
VERBS=set("noted reported banaega milna ayega attach send banwani karna chahiye laga lagao de dein confirm decide deliver expecting us job work task change cancel move take it transfer where maine tha hai will submit sends send submits complete prepare design handle finish write draft create collect make build check upload deliver prepare compile prepare present prepare review put together assigned ready due assign to please should has needs needs take deliver karna karo karega karegi banaye bana kare tayyar kar banayega dega degi bhej dena".split())
PREP=set("ki taraf zimma zimme apne mujhe unko de uska tak ye yeh kaam wala wali bhi ka ko wale se tak khaas abhi not before shall due it that need would let should another would could aur and because have from instead a an the is and for in from of on to at by until before as can let do our your i me main my will this that ka ke ki per pe ko hai bhi ab se ko tak par do aur lo le liye bhi".split())
def tokens(msg,roster):
    names={s.lower() for n in roster for s in n.split()}
    for m in WORD.finditer(msg):
        t=m.group().lower()
        if t in names:tag="@person"
        elif daylist(norm(t)):tag="@day"
        elif t in VERBS or t in PREP:tag=t
        else:tag="_"
        yield m,tag

def spans(msg,roster):
    seq=list(tokens(msg,roster))
    def tag(i):
        return '^' if i<0 else '$' if i>=len(seq) else seq[i][1]
    for i,(m,t) in enumerate(seq):
        if t.startswith('@') or t in PREP:continue
        for j in range(i,min(i+6,len(seq))):
            if tag(j).startswith('@'):break
            start,end=m.start(),seq[j][0].end()
            value=msg[start:end]
            if re.search(r'[,;:!?./\n]',value):break
            if tag(j) in PREP or tag(j) in ('noted','reported','banwani','should','expecting','submit','upload','send','will','karega','karegi','complete'):continue
            inner=[tag(k) for k in range(i,j+1)]
            def coarse(w):
                if w in PREP:return '@stop'
                if w in VERBS:return '@act'
                return w
            signals={'ends_before_mark='+str(msg[end:].strip().startswith((',',':',';'))),
                     'starts_after_mark='+str(msg[:start].strip().endswith((',',':',';'))),
                     'close_owner='+str('@person' in [tag(i-1),tag(i-2),tag(i-3),tag(j+1),tag(j+2),tag(j+3)]),
                     'bound='+coarse(tag(i-1))+':'+coarse(tag(j+1)),
                     'prior='+coarse(tag(i-1)), 'after='+coarse(tag(j+1)),
                     'long_left='+coarse(tag(i-2))+':'+coarse(tag(i-1)),
                     'long_right='+coarse(tag(j+1))+':'+coarse(tag(j+2)),
                     'edge='+str(tag(i)=='_')+':'+str(tag(j)=='_'),
                     'length='+str(min(11,len(value))),
                     'name_any='+str(any(k[1]=='@person' for k in seq)),
                     'date_any='+str(any(k[1]=='@day' for k in seq)),'n'+str(j-i+1),'left='+tag(i-1),'right='+tag(j+1),
                     'l2='+tag(i-2)+'/'+tag(i-1),'r2='+tag(j+1)+'/'+tag(j+2),
                     'frame='+tag(i-1)+'/'+tag(j+1),
                     'verb='+str(sum(w in VERBS for w in inner)),
                     'function='+str(sum(w in PREP for w in inner)),
                     'first_verb='+str(t in VERBS),'last_verb='+str(tag(j) in VERBS),
                     'person_before='+str(any(tag(k)=='@person' for k in range(i))),
                     'day_after='+str(any(tag(k)=='@day' for k in range(j+1,len(seq))))}
            yield value,sorted(signals)
def best(msg,roster,model):
    top=None;z=-float('inf')
    for val,features in spans(msg,roster):
        score=model['bias']+sum(model['coef'].get(f,0.) for f in features)
        if score>z:z=score;top=val
    return top,1/(1+math.exp(-max(-80,z)))
