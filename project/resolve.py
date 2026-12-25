"""Reference-aware features and learned abstention policy. No scoring function uses a future turn."""
import re,math,collections
import engine as old
from engine import hit,mentions
from revised import WEEK_EXTRAS
FIX={'kr':'kar','krdo':'kar do','kardo':'kar do','krna':'karna','kro':'karo','krdena':'kar dena',
 'krwa':'karwa','krlun':'kar loon','krlena':'kar lena','waly':'walay','waalay':'walay','waali':'wali',
 'waala':'wala','walaa':'wala','wli':'wali','wla':'wala','waale':'wale','ni':'nahi','nhee':'nahi',
 'nhi':'nahi','nhiin':'nahi','nahin':'nahi','nai':'nahi','mt':'mat','mjhe':'mujhe','mjy':'mujhe',
 'mje':'mujhe','mujhy':'mujhe','mery':'mere','meri':'meri','meray':'mere','mera':'mera','zimay':'zimmay',
 'zime':'zimmay','zimme':'zimmay','zimmey':'zimmay','zimedari':'zimmedari','zimmaydari':'zimmedari',
 'jummah':'jumma','jumme':'jumma','jumay':'jumma','jumrat':'jumeraat','jumraat':'jumeraat','jumeraat':'jumeraat',
 'mngl':'mangal','bud':'budh','sundayy':'sunday','somvaar':'somwar','somwaar':'somwar','sun':'sunday',
 'thurs':'thu','tues':'tue','weds':'wed','cncl':'cancel','cancell':'cancel','cansel':'cancel','cancl':'cancel',
 'hatao':'hata','hataana':'hatana','htado':'hata do','radd':'cancel','mansukh':'cancel','mansookh':'cancel','khatm':'khatam',
 'daina':'dena','dy':'de','dedo':'de do','daydo':'de do','hy':'hai','hae':'hai','hn':'hoon','hu':'hoon'}
DAYS={**old.DAY_CODES,**WEEK_EXTRAS,'somwar':'MON','sanichar':'SAT','jumrat':'THU','jumraat':'THU'}
def norm(s):
    return ' '.join(FIX.get(w,w) for w in old.normalize(s).split())
def daylist(s):
    return [DAYS[t] for t in s.split() if t in DAYS]
def choose(s):
    """Distinguish old and proposed dates in both orders."""
    t=s.split();inds=[i for i,w in enumerate(t) if w in DAYS]
    if not inds:return None
    def value(i):
        before=' '.join(t[max(0,i-4):i]);after=' '.join(t[i+1:i+5])
        v=0.
        if re.search(r'(?:\bto|\buntil|\bnow|\bby|new deadline|new date|nayi tareekh|badal ke|\bab|\bon|\bmake it|\bset|\bput|\bmove|\bmake that)$',before):v+=3
        if re.search(r'^(?:pe shift|ko shift|tak|as the|kar do|pe le|pe kar|chahiye)',after):v+=4
        if re.search(r'^(?:nahi|not|wa?l[aeiy]|task|jo |se |one |ke liye jo)',after):v-=6
        if re.search(r'(?:\bfrom|\bmarked|\bwas|\bold|\bnot|\bscheduled for|\bdue for)$',before):v-=5
        if i and 'nahi' in before and inds[0]<i:v+=2
        return v+.001*i
    return DAYS[t[max(inds,key=value)]]
def strip_day(s,day):
    return ' '.join(w for w in s.split() if DAYS.get(w)!=day) if day else s
def stem(w):
    if w.endswith('ies') and len(w)>4:return w[:-3]+'y'
    return w[:-1] if len(w)>4 and w.endswith('s') and not w.endswith(('ss','us','is')) else w
STOP=set('a an the and for or on to ki ko ka ke aur se tak wali wala task kaam work item one hain do hai by in my i me is it this that that’s ek'.split())|set(DAYS)
def terms(s):
    return {stem(w) for w in norm(s).split() if w not in STOP and len(w)>1}
def titlehits(s,board):
    return [k for k,t in board.items() if mentions(norm(t['title']),s)]
def shared_context(msg,board,speaker,op,change):
    s=norm(msg)
    if op=='SET_DEADLINE' and change.get('deadline'):s=strip_day(s,change['deadline'])
    if op=='REASSIGN' and change.get('owner'):
        s=' '.join(re.sub(r'(?<!\w)'+re.escape(norm(change['owner']))+r'(?!\w)',' ',s).split())
    own=hit(s,('my','mine','meri','mere naam','mera','mery','apna','apni','apne','mere wali'))
    if op=='REASSIGN' and speaker and speaker==change.get('owner'):own=False
    return s,own
def design(msg,board,speaker,op,change):
    s,own=shared_context(msg,board,speaker,op,change)
    ref=terms(re.sub(r'\b(?:from|off) (?:our |my |the )?(?:submission |task |project )?(?:plan|list|board|schedule)\b',' ',s))
    exact=set(titlehits(s,board))
    titles={k:terms(t['title']) for k,t in board.items()}
    count=collections.Counter(v for toks in titles.values() for v in toks)
    now=set(daylist(s))
    rows={}
    for k,t in board.items():
        matches=titles[k]&ref
        owner=t.get('owner')
        info=dict(full=float(k in exact),day=float(t.get('deadline') in now),owner=float(bool(owner) and
                  (mentions(norm(owner),s) or (own and owner==speaker))),distinct=float(any(count[w]==1 for w in matches)),
                  coverage=len(matches)/max(1,len(titles[k])),
                  jaccard=old.jaccard(old.word_triples(s),old.word_triples(norm(t['title']))),
                  newest=float(k==next(reversed(board))))
        rows[k]=info
    for k,r in rows.items():
        for key in ['owner','day','full','distinct','coverage']:
            best=max([a[key] for j,a in rows.items() if j!=k] or [0])
            r['adv_'+key]=r[key]-best
    return rows
def target(linker,msg,board,speaker,op,change):
    if not board:return None,{},'No active task'
    s,own=shared_context(msg,board,speaker,op,change)
    rows=design(msg,board,speaker,op,change)
    scores={k:old.linear(linker,r) for k,r in rows.items()}
    ranked=sorted(scores,key=scores.get,reverse=True)
    top=ranked[0];lead=scores[top]-(scores[ranked[1]] if len(board)>1 else 0)
    exact=titlehits(norm(msg),board)
    if len(exact)==1:return exact[0],scores,'Explicit task title'
    if len(exact)>1:return None,scores,'More than one title'
    if speaker and hit(s,('i put','i posted','i sent','i added','maine bheja','main ne bheja','i shared','my message')):
        creators=[k for k,v in board.items() if v.get('creator')==speaker]
        if len(creators)==1:return creators[0],scores,'Unique creation speaker'
    if len(board)==1 and hit(s,('remaining','baqi','baaki','bacha','bachi','bacha hua','last one','only one','rest','jo reh gaya')):
        return top,scores,'Only remaining task'
    r=rows[top]
    if scores[top]<linker['threshold'] or lead<linker['gap'] or lead<=0:return None,scores,'No unique supported match'
    if not any(r[x] for x in ('distinct','day','owner')):return None,scores,'No distinguishing cue'
    cues=[key for key in ('owner','day','distinct') if r[key] and r['adv_'+key]>0]
    if not cues:return None,scores,'Shared cue'
    if any(r['adv_'+key]<0 for key in ('owner','day','distinct')):return None,scores,'Conflicting cues'
    reason={'owner':'Current owner','day':'Current deadline','distinct':'Distinctive title words'}
    return top,scores,' + '.join(reason[x] for x in cues)
