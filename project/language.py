"""Contextual recovery for short bilingual commands. Never rewrite evidence offsets."""
import re
from functools import lru_cache
import intelligence as core
from resolve import norm, DAYS, titlehits
from engine import hit

VERBS = set('submit send prepare share write complete finish create upload check make design draft deliver present update publish print collect record review organize arrange edit confirm book finalize email post revise'.split())
DATES = {**DAYS, **core.REL, 'parson':'AFTER_TOMORROW', 'parso':'AFTER_TOMORROW',
         'parsoon':'AFTER_TOMORROW', 'parsonn':'AFTER_TOMORROW', 'aj':'TODAY'}
SKIP = set('the a an by will on tak ko please kar karna dena karo do kardo de'.split())
AUX = set('karega karegi karunga karungi dega degi karengay karenge karein karna'.split())
BLOCK = ('not','nahi','na','never','mat','if','agar','or','ya','aur','and','maybe','might','would','should','can','could','cannot',"won't","don't",'shayad','said','example','already','yesterday','done','tha','thi','was','instead','after','before','until','asked','cancel','move','replace','give','except','unless','without','suggest','discuss','no','skip','propose')
NEXT = r'\b(?:agli|agla|aglay|agle|next)\s+'
def normalize_date(s):
    return re.sub(r'\b(?:day after tomorrow|parso[nm]?|perso[nm]?)\b','parson',s)

@lru_cache(maxsize=2048)
def fix_verb(token):
    """Only a unique one-edit neighbour, only at an expected verb position."""
    if token in VERBS or not token.isascii() or not 3 <= len(token) <= 10: return token
    def one(v):
        if len(token)==len(v):
            where=[i for i,(a,b) in enumerate(zip(token,v)) if a!=b]
            return len(where)==1 or (len(where)==2 and where[1]==where[0]+1 and
                                    token[where[0]:where[0]+2]==v[where[0]:where[0]+2][::-1])
        a,b=sorted([v,token],key=len)
        return len(b)-len(a)==1 and any(b[:i]+b[i+1:]==a for i in range(len(b)))
    candidates=[v for v in VERBS if v[0]==token[0] and one(v)]
    return candidates[0] if len(candidates)==1 else token

def assignment(text,roster,speaker,typos):
    if re.search(r'[?;"“”]|\.\s+\w',text): return
    s=normalize_date(norm(text))
    if hit(s,BLOCK): return
    if typos:
        s=' '.join(core.CLEAN.get(x,x) for x in s.split())
        s=re.sub(r'\b(?:kry|kare) (ga|gi)\b',r'kare\1',s)
    if not 4<=len(s.split())<=20: return
    names={n.lower():n for n in roster if n}
    names.update(dict.fromkeys(['i','main','mai'],speaker))
    next_day=bool(re.search(NEXT,s))
    words=re.sub(NEXT+r'(?=\w+\b)','',s).split()
    ds=[DATES[t] for t in words if t in DATES]
    if len(ds)!=1 or (next_day and ds[0] not in DAYS.values()):return
    day=('NEXT_' if next_day else '')+ds[0]
    rem=[x for x in words if x not in DATES]
    while rem and rem[0] in ['tak','by','on','ko','please']:rem.pop(0)
    if not rem:return
    if rem[0] in names: person=names[rem.pop(0)]
    elif rem[-1] in names and (',' in text or 'karna' in rem or 'please' in rem):
        person=names[rem.pop()]
    else:return
    if not person or any(x in names for x in rem):return
    first='will' in rem[:2] or 'please' in rem[:2]
    while rem and rem[0] in SKIP:rem.pop(0)
    while rem and rem[-1] in SKIP|AUX:rem.pop()
    if len(rem)<2:return
    k=0 if first or rem[0] in VERBS and rem[-1] not in VERBS else -1
    verb=fix_verb(rem[k]) if typos else rem[k]
    if verb not in VERBS:return
    rem.pop(k)
    while rem and rem[0] in SKIP:rem.pop(0)
    while rem and rem[-1] in SKIP:rem.pop()
    if not 1<=len(rem)<=6 or set(rem)&(SKIP|AUX|{'it','that','this','them','due','task','kaam','is','to','one','us','woh','mera','for','you'}):return
    if len(rem)>1 and rem[0]=="replacement":rem.pop(0)
    title=' '.join(rem)
    return title,person,day,f"{person} will {verb} the {title} by {day.lower().replace('_',' ')}"

def directive(text,active,roster,speaker):
    if not active or re.search(r'[?;"“”]|\.\s+\w',text):return
    s=normalize_date(norm(text))
    if hit(s,[w for w in BLOCK if w not in ("move","give","cancel")]):return
    ref=hit(s,('uska','uski','usko','iska','iski','isko','woh','usay','usey','that one','it'))
    hits=titlehits(s,active)
    if not hits:
        # Accept a title with exactly one token misspelt by one deletion.
        tokens=s.split()
        for k,t in active.items():
            title=norm(t['title']).split()
            if not title: continue
            for pos in range(len(tokens)-len(title)+1):
                pairs=[(x,y) for x,y in zip(title,tokens[pos:]) if x!=y]
                if len(pairs)==1:
                    a,b=pairs[0]
                    if len(a)>=5 and len(b)==len(a)-1 and any(a[:i]+a[i+1:]==b for i in range(len(a))):
                        hits.append(k);break
    if not hits and not ref:return
    key=hits[0] if len(hits)==1 else next(iter(active)) if not hits and len(active)==1 else None
    if hit(s,('cancel','hata do','remove','drop')) and ref and not any(t in DATES for t in s.split()):
        return ('CANCEL',None,key,'Contextual task reference')
    ds=[DATES[t] for t in s.split() if t in DATES]
    if len(ds)==1 and hit(s,('move','shift','reschedule','deadline','kar do','set','postpone')):
        d=ds[0]
        if re.search(NEXT,s) and d in DAYS.values():d='NEXT_'+d
        if ref or d not in DAYS.values() or not titlehits(s,active):
            return 'SET_DEADLINE',None,key,'Date and contextual reference',d
    if ref and hit(s,('give','assign','de do','transfer','de dena')):
        people=[p for p in roster if hit(s,(p.lower(),))]
        if len(people)==1:return 'REASSIGN',people[0],key,'Contextual handoff'

def repeat(live,title,owner,deadline):
    same=[(k,t) for k,t in live.items() if norm(t['title'])==norm(title)]
    if not same:return
    for k,t in same:
        if t['owner']==owner and t['deadline']==deadline:return 'repeat',k
    return 'conflict',same[0][0]

def replay(model,chat,method='State',**kwargs):
    import sys
    return core.replay(model,chat,method,policy=sys.modules[__name__],**kwargs)

