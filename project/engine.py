"""PlanTrace runtime. Trainable model parameters are read as JSON. Only Python's standard library is required."""
from pathlib import Path
from collections import Counter
from math import exp,log,sqrt
import re,json,gzip,time
ALIASES = {"wo": "woh", "kro": "karo", "pls": "please", "plz": "please"}
WORD = re.compile(r"[^\W_]+(?:['’][^\W_]+)*", re.UNICODE)
LABELS = ["CREATE", "SET_DEADLINE", "REASSIGN", "CANCEL", "NONE"]
NAMES = ["Create", "Deadline", "Reassign", "Cancel", "No change"]
DISPLAY = dict(zip(LABELS, NAMES))

def normalize(text):
    text=re.sub(r"(?i)(?<=\w)['’]s\b","",text)
    tokens = [token.casefold().replace("’", "'") for token in WORD.findall(text)]
    return " ".join(ALIASES.get(token, token) for token in tokens)



WEEK = {
    "MON": ("monday", "mon", "peer"), "TUE": ("tuesday", "tue", "mangal"),
    "WED": ("wednesday", "wed", "budh"), "THU": ("thursday", "thu", "jumeraat", "jumaraat"),
    "FRI": ("friday", "fri", "jumma", "juma"), "SAT": ("saturday", "sat", "hafta", "haftay"),
    "SUN": ("sunday", "sun", "itwaar", "itwar")
}
WEEK["MON"] += ("somwar", "somwaar", "pir")
WEEK["THU"] += ("jumerat", "jumeraat", "jumraat")
WEEK["FRI"] += ("jummah", "jummay")
DAY_CODES = {word: day for day, names in WEEK.items() for word in names}
NEGATION = {"mat", "nahi", "nhi", "nahin", "never", "not", "don't", "dont"}
TENTATIVE = {"maybe", "might", "shayad", "agar", "if", "could", "possibly", "idea"}
HANDOFF = ("take over", "taking over", "reassign", "transfer", "in charge", "hand over",
           "sambhalo", "sambhale", "sambhal", "de do", "main kar", "mere zimmay", "meri duty")
CANCELLATION = ("cancel", "cancelled", "cancelling", "drop", "remove", "scrap", "hata",
                "hatao", "kaat", "rehne do", "band kar", "chhor", "nikaal", "khatam")
DATE_CHANGE = ("move", "shift", "reschedule", "extend", "postpone", "badal", "instead", "new date")

def mentions(phrase, text):
    return bool(phrase) and f" {phrase} " in f" {text} "

def day_set(words):
    return {DAY_CODES[w] for w in words if w in DAY_CODES}

def signals(raw, roster, history):
    text = normalize(raw)
    terms = set(text.split())
    past = normalize(history)
    people = {normalize(name) for name in roster if name}
    named = {name for name in people if mentions(name, text)}
    days = day_set(terms)
    past_days = day_set(past.split())
    has_name, has_day = bool(named), bool(days)
    return {
        "name": has_name, "day": has_day, "both": has_name and has_day,
        "name_only": has_name and not has_day, "day_only": has_day and not has_name,
        "several_days": len(days) > 1, "several_names": len(named) > 1,
        "old_day": bool(days & past_days),
        "old_name": any(mentions(n, past) for n in named),
        "negation": bool(terms & NEGATION), "question": "?" in raw,
        "tentative": bool(terms & TENTATIVE),
        "handoff": any(mentions(phrase, text) for phrase in HANDOFF),
        "cancellation": any(mentions(phrase, text) for phrase in CANCELLATION),
        "date_change": any(mentions(phrase, text) for phrase in DATE_CHANGE),
        "first_person": bool(terms & {"i", "i'll", "me", "main", "meri", "mere", "mujhe"})
    }


def word_triples(s):
    return {s[i:i+3] for i in range(len(s)-2)}

def jaccard(a, b):
    return len(a & b) / max(1, len(a | b))

def link_features(message, task, latest, include_state):
    phrase = normalize(message)
    title = normalize(task["title"])
    original = normalize(task["creation"])
    tokens = set(phrase.split())
    title_words = set(title.split())
    features = {
        "full_title": mentions(title, phrase),
        "title_coverage": len(tokens & title_words) / max(1, len(title_words)),
        "title_chars": jaccard(word_triples(phrase), word_triples(title)),
        "creation_overlap": jaccard(tokens, set(original.split())),
        "creation_chars": jaccard(word_triples(phrase), word_triples(original))
    }
    if include_state:
        features.update({
            "owner": mentions(normalize(task["owner"] or ""), phrase),
            "day": task["deadline"] in day_set(tokens),
            "most_recent": latest
        })
    return features

def rule_target(message, board):
    phrase = normalize(message)
    names = [key for key, task in board.items() if mentions(normalize(task["title"]), phrase)]
    return names[0] if len(names) == 1 else next(reversed(board))



# Words and spans stay in the original string until after offsets have been recorded.
TOKEN = re.compile(r"[^\W_]+(?:[-'’][^\W_]+)*",re.UNICODE)
EDIT = ("SET_DEADLINE","CANCEL","REASSIGN")
CANCEL_WORDS = CANCELLATION+("canceling","delete","ditch","cut","cut out","cross out","remove","off the list","off the board",
    "take off","scratch","strike","skip","abandon","void","discontinue","withdraw","off our","hatana","nikalo","nikaalo","nikal","hata do","chor do","chhor do",
    "mansookh","mansukh","khatm","rehny do","rok do","mat banao","zaroorat nahi","zarurat nahi")
DELEGATE = HANDOFF+("replacement","take charge","new owner","pass","give responsibility","assign","instead of",
    "handle","will now","hands","responsible","zimma","zimmay","zime","zimmedari","owner","sambhalay","sambhaal","karegi","karega","zimay","handover")
DATES = DATE_CHANGE+("due","cutoff","deadline","tareekh","date","until","pehle","tak","jama","extend","postponed","move","change to","defer","instead")
BLOCK = ("don't","do not","dont","isn't","shouldn't","never","mat","if","agar","tentative","maybe","might","possibly","perhaps","shayad",
         "soch","khayal","propose","pending","idea","suggested","suggestion","vote","considering","unconfirmed","hold off","not final","not yet","possible",
         "pakka nahi","final nahi","decide nahi","nahi karna","nhi karna","nahin karna","nahi lagana","not confirmed","keep the","stay with","joke","hypothetical")
FIRST = ("i'll","i will","i am","i'm","me","my responsibility","i can","main","main hi","mein kar","meri","mujhe","mere zimmay","mere zimay","mere zimma")
def hit(s,phrases):
    return any(mentions(w,s) for w in phrases)
def persons(raw,roster):
    text=' '+normalize(raw)+' '
    return sorted((v for v in roster if v and mentions(normalize(v),text)),key=lambda v:text.rfind(' '+normalize(v)+' '))
def days(raw):
    return [DAY_CODES[w] for w in normalize(raw).split() if w in DAY_CODES]
def extra(raw,roster,history):
    s=normalize(raw)
    features=signals(raw,roster,history)
    features.update(cancel_lex=hit(s,CANCEL_WORDS),handoff_lex=hit(s,DELEGATE),date_lex=hit(s,DATES),
                    hold=hit(s,BLOCK),has_quotes=any(q in raw for q in '"“”'),from_self=hit(s,FIRST))
    return features

def title_features(raw,roster):
    spans=list(TOKEN.finditer(raw))
    names=set(normalize(v) for v in roster if v)
    chunks=[]
    for t in spans:
        w=t.group(); v=normalize(w)
        cat='person' if v in names else 'day' if v in DAY_CODES else 'cap' if w[:1].isupper() else 'plain'
        chunks.append((cat,v))
    for i,m in enumerate(spans):
        flags={}
        for j in (-2,-1,0,1,2):
            kind,word=chunks[i+j] if 0<=i+j<len(spans) else ('edge','*')
            flags[f'pos{j}_{kind}']=1.
            flags[f'lex{j}_{word}']=1.
        flags['inner_upper']=any(c.isupper() for c in m.group()[1:])
        flags['first']=i==0
        flags['last']=i+1==len(spans)
        flags['pair_left']=chunks[i][0]=='cap' and i>0 and chunks[i-1][0]=='cap'
        flags['pair_right']=chunks[i][0]=='cap' and i+1<len(spans) and chunks[i+1][0]=='cap'
        yield m,flags

def logistic(z):
    return 1/(1+exp(-max(-120,min(120,z))))
def linear(part,record):
    return logistic(part['bias']+sum(part['features'].get(k,0)*x for k,x in record.items() if x))
def tfidf(table,counts,n):
    total=[0.]*n
    norm=0.
    for k,v in counts.items():
        if k not in table:continue
        row=table[k]; x=(1+log(v))*row[0]
        norm+=x*x
        for j in range(n):total[j]+=x*row[j+1]
    return [x/(sqrt(norm) or 1) for x in total]
def softmax(values):
    hi=max(values); scores=[exp(v-hi) for v in values];den=sum(scores)
    return [v/den for v in scores]
def load(path=None):
    with gzip.open(path or Path(__file__).with_name("weights.json.gz"),"rt",encoding='utf8') as f:return json.load(f)
def predict(model,raw,roster,history):
    text=normalize(raw)
    grams=Counter(text[i:i+n] for n in (3,4,5) for i in range(len(text)-n+1))
    words=re.findall(r'\w+',text)
    pairs=Counter(words+[' '.join(p) for p in zip(words,words[1:])])
    def aux(k):
        part=model[k]
        return [b+v for b,v in zip(part['bias'],tfidf(part['char'],grams,len(part['bias'])))]
    signals_=extra(raw,roster,history)
    if 'event' in model:signals_['event']=logistic(aux('event')[0])
    if 'mass' in model:
        for key,x in zip(model['mass']['labels'],softmax(aux('mass'))):signals_['agenda_'+key]=x
    op=model['op']
    totals=[b+x+y for b,x,y in zip(op['bias'],tfidf(op['word'],pairs,5),tfidf(op['char'],grams,5))]
    for k,x in signals_.items():
        if x and k in op['extra']:
            for i,v in enumerate(op['extra'][k]):totals[i]+=x*v
    out=dict(zip(op['labels'],softmax(totals)))
    return max(out,key=out.get),out

def title_for(model,raw,roster):
    tokens=list(title_features(raw,roster))
    names={normalize(n) for n in roster if n}
    groups=[];current=[]
    for m,row in tokens:
        s=normalize(m.group())
        good=linear(model['title'],row)>=0.5 and s not in names and s not in DAY_CODES
        if good:current.append(m)
        elif current:groups.append(current);current=[]
    if current:groups.append(current)
    if groups:
        best=max(groups,key=lambda g:len(g))
        title=raw[best[0].start():best[-1].end()]
        if normalize(title) not in {'the','a','an','please','make','new','assign','task','add','for','on','by'}:
            return title
    # A narrow fallback for common lower-case deliverables.
    match=re.search(r'\b(?:slides?|report|poster|budget|presentation|prototype|documentation|dataset|diagram|proposal|video|abstract|code|design|summary|notes|demo|form|script|assignment)\b',raw,re.I)
    return match.group() if match else None
def segments(text):
    # Preserve punctuation and offsets. Semicolons frequently introduce a field of the same task.
    for m in re.finditer(r'\S.*?(?:[.?!]+(?=\s|$)|\n|$)',text):
        a,b=m.span()
        if b>a and text[b-1]=='\n':b-=1
        if normalize(text[a:b]):yield a,b
def pick(model,method,msg,board):
    if not board:return None,{},'No active task'
    if method=='Recency':return rule_target(msg,board),{},'Title or latest task'
    p=model['links'][method]
    scores={k:linear(p,link_features(msg,t,k==next(reversed(board)),method=='State')) for k,t in board.items()}
    order=sorted(scores,key=scores.get,reverse=True)
    top=scores[order[0]]
    lead=top-(scores[order[1]] if len(order)>1 else 0)
    if top<p['threshold']:return None,scores,'Weak task reference'
    if lead<p['gap'] or lead<=0:return None,scores,'More than one task fits'
    return order[0],scores,'Unique match'

def decision(raw,turntext,roster,speaker,label,board):
    """Transparent overrides for negation, quoting, tentative edits, handoffs and explicit date repairs."""
    s=normalize(raw); d=days(raw); names=persons(raw,roster)
    past=any(mentions(normalize(t['title']),s) for t in board.values())
    if ('?' in raw or hit(s,BLOCK) or ('"' in raw or '“' in raw)
        or (hit(s,('nahi','nahin','nhi','not')) and len(d)<2 and not hit(s,('zarurat nahi','zaroorat nahi')))):
        return 'NONE','Question, quotation or unconfirmed change'
    if hit(s,CANCEL_WORDS):
        if hit(s,('my bus','my flight','my ride','bus reservation','my train','my ticket','match was','class was')) and not past:
            return 'NONE','Unrelated cancellation'
        return 'CANCEL','Cancellation language'
    if board and (names or hit(s,FIRST)) and (not d or past or label!="CREATE" or hit(s,("date wohi","wala","wali","the one","instead of","reassign","handover","new owner","hands"))) and hit(s,("ke paas","ko do","take over","takes over","taking over","reassign","handover","new owner","replacement","hands","instead of","ko de do","in charge","ab mere","my responsibility","owner change","owner is now","i'll take","main kar","ab se","ke hawale","sambhalega","sambhalegi")):
        return 'REASSIGN','Explicit handoff'
    if board and d and hit(s,('nayi tareekh','nai tareekh','new due','new deadline','new date','new cutoff','changed to','extend to','now due','deadline ab','ab deadline')):
        return 'SET_DEADLINE','Explicit date change'
    if len(d)>1 or (d and hit(s,DATE_CHANGE) and not hit(s,('will put','create'))):
        return 'SET_DEADLINE','Date change'
    if board and d and not names and hit(s,DATES) and (past or any(x in s.split() for x in ('wala','wali','one','tareekh','move','shift','new','badal'))):
        return 'SET_DEADLINE','Deadline cue'
    if board and (names or hit(s,FIRST)) and hit(s,DELEGATE) and not d:
        return 'REASSIGN','Owner cue'
    if names and d and not past and label!='CANCEL' and not hit(s,('wali','wala','one due','task due','the one','instead','ka kaam ab')):
        return 'CREATE','Named owner and date'
    if not board and (names or hit(s,FIRST)) and hit(s,('submit','will','responsible','ready','prepare','banaye','banao','complete','likhna','karega','karegi','tayyar')):
        return 'CREATE','Initial assignment'
    if label=='CREATE' and past and d:return 'SET_DEADLINE','Existing title'
    if label=='CREATE' and past and names:return 'REASSIGN','Existing title'
    return label,'Operation classifier'

def replay(model,chat,method='State'):
    """Only speaker metadata and chronological raw turns are visible to the predictor."""
    start=time.perf_counter()
    board={};earlier=[];events=[]
    roster=list(chat['speakers'].values())
    for turn in chat['turns']:
        speaker=chat['speakers'].get(turn.get('speaker_id')); text=turn['text']
        for a,b in segments(text):
            msg=text[a:b]
            s=normalize(msg)
            pred,values=predict(model,msg,roster,' '.join(earlier+[text[:a]]))
            active={k:t for k,t in board.items() if t['status']=='ACTIVE'}
            op,why=decision(msg,text,roster,speaker,pred,active)
            names=persons(msg,roster);ds=days(msg)
            owner=names[-1] if names else None
            if hit(s,FIRST) and not hit(s,('give me','tell me')):owner=speaker
            if len(names)>1 and hit(s,('takes over','taking over','instead of','replaces','will handle')):owner=names[0]
            day=ds[-1] if ds else None
            if len(ds)>1 and re.search(r'\b(from|se)\b',s) and re.search(r'\b(to|tak|pe|par)\b',s):day=ds[-1]
            if len(ds)>1 and re.search(r'^(new|nayi|nai)\b',s):day=ds[0]
            ref={'turn_id':turn['turn_id'],'span':[a,b]}
            ev=dict(**ref,raw=msg,op=op,classifier=pred,score=round(values[pred],5),reason=why,
                    target_task_id=None,resolution='IGNORED',value={},scores={})
            events.append(ev)
            if op=='NONE':continue
            if op=='CREATE':
                title=title_for(model,msg,roster)
                if not title:
                    ev.update(resolution='UNRESOLVED',reason='Missing title')
                    continue
                target=f'T{len(board)+1:02}'
                val=dict(title=title,owner=owner,deadline=day)
                board[target]=dict(task_id=target,**val,status='ACTIVE',creation=msg,
                        evidence={k:ref for k,v in {**val,'status':'ACTIVE'}.items() if v is not None})
                ev.update(value=val,target_task_id=target,resolution='RESOLVED')
                continue
            if op=='SET_DEADLINE':val={'deadline':day}
            elif op=='REASSIGN':val={'owner':owner}
            else:val={}
            target,scores,reason=pick(model,method,msg,active)
            ev.update(value=val,scores={k:round(v,5) for k,v in scores.items()},reason=reason)
            if any(v is None for v in val.values()):target=None;ev['reason']='Missing new value'
            if target is None:
                ev['resolution']='UNRESOLVED';continue
            ev.update(target_task_id=target,resolution='RESOLVED')
            for k,v in (val or {'status':'CANCELLED'}).items():
                board[target][k]=v;board[target]['evidence'][k]=ref
        earlier.append(text)
    return dict(chat_id=chat.get('chat_id','demo'),tasks=list(board.values()),events=events,
                ms=round(1000*(time.perf_counter()-start),3))
