"""Post-audit parser. Evaluations that reuse the original test cases are diagnostic only."""
import re,time
import engine as v1
from engine import normalize,days,persons,mentions,hit,predict,FIRST,DELEGATE,DATES,DATE_CHANGE,DAY_CODES
WEEK_EXTRAS={'sanichar':'SAT','haftay':'SAT','somvaar':'MON','jumerat':'THU','itvar':'SUN','jumay':'FRI','budhh':'WED'}
def days(msg):
    return [DAY_CODES.get(word) or WEEK_EXTRAS.get(word) for word in normalize(msg).split() if word in DAY_CODES or word in WEEK_EXTRAS]
SELF=FIRST+('mere','mera','meri','mere naam','zimme','i’m','i am','i','i shall')
CANCEL = tuple(w for w in v1.CANCEL_WORDS if w!='cut') + ('shelve','shelved','shelving','discard','abandon','withdraw','no longer needed',
            'forget about','take out','no longer required','mita','nikalna','nikal do','hata dein','kaat dena','chhor dena','choro','cancelled')
CUES = ('goes to','go to','give','hand','over to','reassign','replacement','replacement for','taking over','takes over',
    'responsibility','assigned to','transfer','new owner','from now','ke paas','ko do','de do','de dein','ka naam','zimma',
    'zimmedar','zimmedari','zimmay','zimmaydari','saunp','mere paas','hawale','will take','handle','mera','meri')
NAMES = ('kaam','task','work','one','item','entry','delivery','the one','cheez','wali','wala','walay','wale','due on','due by','that one','which')
NOOP = ('don’t','dont',"don't",'do not','should not','mat','never','if','agar','shayad','possibly','tentative','please confirm','suggest',
        'maybe','might','consider','khayal','idea','soch','pending','not sure','not confirmed','vote','floated','proposal only','suggestion','instead of cancelling',
        'keep the','no need to change','no change','no changes','not final','not yet','pakka nahi','final nahi','nahi lagana','cancel nahi','hata nahi',
        'hold off','unless','unchanged','as is','abhi nahi','rehne dena','in the example','hypothetical')
def quoted(text):
    return [v.strip() for v in re.findall(r'["“]([^"”]+)["”]',text) if normalize(v)]
def reported(text):
    return bool(quoted(text)) and (hit(normalize(text),('wrote','says','said','suggested','message','quoted','feedback','likha','example','bola','poocha','quote','asked'))
        or any(hit(normalize(q),CANCEL+('kar do','move to','change to','reassign')) for q in quoted(text)))
def segments(text,board,roster):
    chunks=list(v1.segments(text))
    if len(chunks)==2:
        a,b=chunks[0];c,d=chunks[1]
        one,two=text[a:b],text[c:d];s=normalize(text)
        # A task and an owner or date fragment can form a single assignment.
        named_in_both=any(mentions(normalize(t['title']),normalize(one)) for t in board.values()) and any(mentions(normalize(t['title']),normalize(two)) for t in board.values())
        if (len(quoted(text))<=1 and not named_in_both and not reported(text) and not hit(s,CANCEL)
            and len(days(text))<=1 and len(persons(text,roster))<=1 and '?' not in text
            and (persons(text,roster) or hit(s,FIRST)) and (days(text) or quoted(text) or hit(s,('without a due','no deadline')))):
            yield a,d
            return
    for a,b in chunks:
        msg=text[a:b]
        # Split coordinated independent assignments, preserving raw offsets.
        if len(days(msg))>=2 and len(persons(msg,roster))>=2:
            boundary=next((m for m in re.finditer(r'\s*(?:,\s*(?:and|aur)|;|\band\b|\baur\b)\s+',msg,re.I)
                           if days(msg[:m.start()]) and days(msg[m.end():]) and persons(msg[:m.start()],roster) and persons(msg[m.end():],roster)),None)
            if boundary:
                yield a,a+boundary.start()
                yield a+boundary.end(),b
                continue
        yield a,b

def title_for(model,msg,roster):
    if quoted(msg):return quoted(msg)[0]
    cleaned=re.sub(r'(?i)^\s*(?:main|please assign|assign|add|create|new task|task)\s*[: -]\s*','',msg)
    title=v1.title_for(model,cleaned,roster)
    if title:
        title=re.split(r'[.,:;?!]',title,1)[0].strip()
        if title:return title
    return v1.title_for(model,msg,roster)

def decision(raw,turntext,roster,speaker,label,board,explicit_title):
    s=normalize(raw); d=days(raw); names=persons(raw,roster)
    full=[t for t in board.values() if mentions(normalize(t['title']),s)]
    old=bool(full)
    first=hit(s,SELF)
    role=hit(s,CUES+DELEGATE)
    datechange=hit(s,DATE_CHANGE+('new due','new date','new deadline','deadline ab','date ab','new cutoff','nayi tareekh','corrected','correction','defer','due now'))
    if '?' in raw or reported(turntext) or hit(s,NOOP):
        return 'NONE','Question, quotation or unconfirmed action'
    if hit(s,('nahi','nahin','nhi','not')) and len(d)<2 and not hit(s,('zarurat nahi','zaroorat nahi','nahi chahiye','ab jama nahi','ab nahi karna')):
        return 'NONE','Negated instruction'
    if hit(s,CANCEL):
        if not old and hit(s,('my bus','my flight','my ride','bus reservation','my train','my ticket','match was','class was','trip was','flight was')):
            return 'NONE','Unrelated event'
        return 'CANCEL','Cancellation language'
    # Use the learned title detector to recognize owners assigned to a newly named deliverable.
    if not old and (names or first) and explicit_title:
        assigned=hit(s,('assign','will','will make','start','for','give','ready','on','goes to','take','assigned','prepare','start with',
                      'zimme','mere','meri','mera','main','submit','banayen','mujhe','tayyar','by','tak','cutoff','cut off'))
        if assigned and not datechange and not hit(s,('the one','wali','walay','wala','one due','my part','instead of','move','shift','i am leaving','i ll send','give it')):
            return 'CREATE','New title with assignment language'
    if not old and quoted(raw) and (names or first or d):
        return 'CREATE','Quoted title and assignment details'
    if old and (not d or (role and not datechange)) and (names or first) and (role or not d):
        return 'REASSIGN','Existing task and new owner'
    if old and d:return 'SET_DEADLINE','Existing title and date'
    if board and hit(s,('mere paas','mere naam','mujhe','mere zimmay','mere zimme')) and hit(s,('wala','wali','wala kaam','walay')) and len(d)<=1 and not datechange:
        return 'REASSIGN','First person handoff'
    if d and (datechange or len(d)>1):return 'SET_DEADLINE','Date revision'
    if board and (names or first) and (role or first) and (not d or hit(s,NAMES+('hands','from now on','will now','date wohi'))):
        return 'REASSIGN','Responsibility language'
    if board and d and hit(s,NAMES) and not hit(s,('assigning','will put','deadline is','ko mila','ready hoga','tayyar kar')):
        if (names or first) and role:return 'REASSIGN','Handoff reference'
        return 'SET_DEADLINE','Referenced deadline'
    if d and (names or first) and not hit(s,('saw','was at','rain','arrive','sick','late','bus','bike')):
        return 'CREATE','New assignment with a weekday'
    if not d and (names or first) and hit(s,('i will','i can','i ll',"i'll",'will make','will draft','will create','will handle','will prepare','assign','responsible for','tayyar','bana','kar leti','kar leta','submit karega','submit karegi')):
        return 'CREATE','New assignment'
    if board and d and (label=='CREATE' or hit(s,DATES+('chahiye','we need','now','badal','kar do'))):
        return 'SET_DEADLINE','Weekday change'
    if not names and not d and not first and not role and not hit(s,DATES+('kal','tomorrow','assign','tomorrow','next week')):
        return 'NONE','No actionable cue'
    return label,'Operation classifier'

def choose_day(s):
    d=days(s)
    if len(d)<2:return next(iter(d),None)
    tokens=s.split()
    indexes=[i for i,x in enumerate(tokens) if x in DAY_CODES or x in WEEK_EXTRAS]
    for j in indexes:
        prefix=' '.join(tokens[max(0,j-3):j])
        if any(prefix.endswith(mark) for mark in ['to','until','new date','new deadline','new due','nayi tareekh','nai tareekh','put','move to','badal ke','ab','by']):
            return DAY_CODES.get(tokens[j]) or WEEK_EXTRAS.get(tokens[j])
    if hit(s,('pe shift','ko shift','par shift')):return d[0]
    return d[-1]

def pick(model,method,msg,board,op,day,owner):
    if method=='State' and board:
        s=normalize(msg)
        full=[k for k,t in board.items() if mentions(normalize(t['title']),s)]
        if len(full)==1:return full[0],{},'Exact active title'
        # Mask the newly proposed field. Keep the old weekday or owner as referring evidence.
        if op=='SET_DEADLINE' and day and len(days(msg))>=2:
            msg=' '.join(w for w in s.split() if DAY_CODES.get(w)!=day)
        if op=='REASSIGN' and owner:
            msg=re.sub(r'\b'+re.escape(normalize(owner))+r'\b',' ',normalize(msg))
    return v1.pick(model,method,msg,board)

def replay(model,chat,method='State'):
    """Only speaker metadata and chronological raw turns are visible to the predictor."""
    start=time.perf_counter()
    board={};earlier=[];events=[]
    roster=list(chat['speakers'].values())
    for turn in chat['turns']:
        speaker=chat['speakers'].get(turn.get('speaker_id')); text=turn['text']
        for a,b in segments(text,board,roster):
            msg=text[a:b]
            s=normalize(msg)
            pred,values=predict(model,msg,roster,' '.join(earlier+[text[:a]]))
            active={k:t for k,t in board.items() if t['status']=='ACTIVE'}
            potential=title_for(model,msg,roster)
            clear_title=potential and (len(re.findall(r'\b[A-Z][a-zA-Z0-9]+',potential))>=2 or bool(quoted(msg)))
            op,why=decision(msg,text,roster,speaker,pred,active,clear_title)
            names=persons(msg,roster);ds=days(msg)
            owner=names[-1] if names else None
            if hit(s,SELF) and (not names or (op=="REASSIGN" and hit(s,("to me","mujhe","mere naam","i will","i'll","main kar","mere zimmay")))) and not hit(s,('give me','tell me')):owner=speaker
            if len(names)>1 and hit(s,('takes over','taking over','instead of','replaces','will handle')):owner=names[0]
            day=choose_day(s)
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
            target,scores,reason=pick(model,method,msg,active,op,day,owner)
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
