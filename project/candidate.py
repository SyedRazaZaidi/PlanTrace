"""PlanTrace 05. Notebook 04 fork with additional reference rules. Replay only the conversation prefix. Each field cites an original substring."""
import json,re,time
from pathlib import Path
import engine as e, revised as v3
from engine import hit,mentions,persons
from resolve import norm,daylist,choose,terms,target,titlehits
DROPS = v3.CANCEL+('call off','discontinue','drop it','scrap','cancel','nikaal','nikal','hatado','hata','rehne dena')
TRANSFER=('to me','to my name','mujhe','meri zimmedari','meri duty','mere zimmay','mere hawale','mere naam pe',
          'i will take','i will handle',"i'll take","i'll handle","i can take","i'm taking","i'll do",'i will do','mera zimma',
          'main kar','main le','main sambhal','main leta','main leti','main karunga','main karungi','mere paas','let me take')
ASSIGN=('give','taking over','takes over','take over','go to','goes to','hand over','over to','replacement','who will',
        'from now','transfer','reassign','assign','new owner','in charge','zimmay','zimmadar','zimmedari','zimmedar','hands',
        'owner','ka naam','saunp','de do','de dein','ke paas','k paas','hawale','zimma','swap in','pass','responsibility',
        'will handle','ko dena','ko do','sambhal','sambhalega','sambhalegi','karega','karegi')
TIME=('deadline','due','tareekh','shift','move','badal','change the date','new date','reschedule','postpone','instead',
      'cutoff','until','new day','extend','new cutoff','turn in','postponed','din badal','date','pe le','tak','on','jama',
      'now need','likh','chahiye','make it','make that','change','dina','kar do','day','push','by','advance','delay')
VAGUE=('tomorrow','kal','parson','next week','later','soon')
EXPLAIN=('to clarify','to be clear','clarification','i meant','i mean','matlab','sirf','mera matlab','specifically','only the')
NO=('mat','na karna','nahin karna','na karo','nahi karna','do not',"don't",'dont','never','should not',"shouldn't",
    'if','agar','when we decide','would','unless','maybe','might','soch','khayal','not yet','hold off','not confirmed',
    'not final','quoted','stay with','keep the','pending','cancel nahi','no change','no changes','unchanged',
    'as is','could we','kya','might','shayad','possible','perhaps','suggested','suggest','just an idea','tentative suggestion',
    'proposal only','vote','should we','considering','no need to','not sure','probably','abhi nahi','decide nahi','final nahi',
    'not going to','idea','typo','mistake','pakka nahi','leave it','still on','same deadline','will stay','stays','no longer need to change')
SELF=TRANSFER+('i','main','meri','mera','mere','me','mine',"i'll","i'm",'my')
def bundle(root='.'):
    root=Path(root)
    return e.load(root/'resources/previous.json.gz'),json.loads((root/'results/linker.json').read_text())

def quoted_action(original):
    return bool(v3.quoted(original)) and hit(norm(re.sub(r'["“][^"”]+["”]',' ',original)),('quote','said','said to','asked','feedback','likha','as an example','wrote','in the example','suggested','told us','they said','someone said','bola','poocha'))
def blocked(raw,s):
    if '?' in raw:return True
    if hit(s,('ab nahi karna','nahi karni','ab jama nahi','ab nahi chahiye','zarurat nahi','nahi chahiye')) and hit(s,('hata','nikaal','kaat','chhor','rok','mita','rehne do')) and not hit(s,('mat','na karo','na karna','agar','shayad')):return False
    if hit(s,NO):return True
    if hit(s,('not','nahi','nhi')) and len(daylist(s))<2:
        if not(hit(s,DROPS) and hit(s,('zarurat nahi','zaroorat nahi','nahi chahiye','ab nahi karna','ab jama nahi','time nahi lagana'))):
            return True
    return False


def unassigned(raw,live,roster):
    """A second named deliverable can have a due date before anyone owns it."""
    if persons(raw,roster) or blocked(raw,norm(raw)) or quoted_action(raw):return None
    p=r"(?P<title>[A-Za-z][\w'-]*(?:\s+[\w'-]+){0,3}?)\s+"
    dates=[r"bhi\s+(\w+)\s+(?:ko\s+|tak\s+)?due\s+(?:hai|hy|hae)",
           r"(?:is\s+)?also\s+due\s+(?:on\s+)?(\w+)"]
    for tail in dates:
        m=re.fullmatch(p+tail+r"[.! ]*",raw.strip(),re.I)
        if not m or not daylist(norm(m[2])):continue
        item=m['title'];v=norm(item)
        if hit(v,('the other','this','that','woh','it','baqi','ye','wo','yeh','kaam','task','item','one','wali','wala','our','is','if','my','mera','work','usi','we','also','same','remaining','jo')) or daylist(v):return None
        if titlehits(v,live) or any(e.mentions(v,norm(t['title'])) for t in live.values()):return None
        return item
    return None

def precise_reference(raw,s,live,names,speaker,previous):
    """Keep the previous action only within this turn. Abstain if a referent is shared."""
    if not live or blocked(raw,s) or quoted_action(raw):return None
    if previous and previous['op']=='SET_DEADLINE' and previous['target_task_id'] in live and len(names)==1:
        who=re.escape(norm(names[0]))
        if re.fullmatch(who+r" (?:submit (?:karegi|karega|karein ge|kregi|krega)|will (?:submit|finish|handle) (?:it|that)|(?:kar|kr) (?:dega|degi))",s):
            return 'REASSIGN',names[0],previous['target_task_id'],'Same message as the deadline edit'
    if len(names)==2:
        a,b=[re.escape(norm(n)) for n in names]
        if re.fullmatch(r'(?:please )?(?:give|hand|transfer|assign) '+a+r' (?:task|work|assignment|item) to '+b+r'(?: instead| now)?',s):
            keys=[k for k,t in live.items() if t.get('owner')==names[0]]
            return 'REASSIGN',names[1],keys[0] if len(keys)==1 else None,'Current and replacement owners'
    if len(names)==1 and re.fullmatch(r'(?:we )?no longer need '+re.escape(norm(names[0]))+r' (?:task|work|item|assignment) cancel it',s):
        keys=[k for k,t in live.items() if t.get('owner')==names[0]]
        return 'CANCEL',None,keys[0] if len(keys)==1 else None,'Cancellation naming the current owner'
    if speaker and re.fullmatch(r'(?:the )?\w+ (?:item|task|assignment|one) is (?:mine|my responsibility)(?: now)?',s) and len(daylist(s))==1:
        keys=[k for k,t in live.items() if t.get('deadline')==daylist(s)[0]]
        return 'REASSIGN',speaker,keys[0] if len(keys)==1 else None,'Speaker claims a task by its current deadline'
    if re.fullmatch(r'(?:please )?(?:set|move|change) (?:its|its new) (?:deadline|due date) to \w+',s) and daylist(s):
        return 'SET_DEADLINE',None,next(iter(live)) if len(live)==1 else None,'Pronoun with one active task'
    return None


def segments(text,board,roster):
    """Return exact character offsets. Split independent edits, retain a date fragment with its assignment."""
    if re.fullmatch(r"(?:we )?no longer need \w+ (?:task|work|item|assignment) cancel it",norm(text)) and not blocked(text,norm(text)):
        yield 0,len(text),None
        return
    if quoted_action(text):
        yield 0,len(text),None
        return
    masked=re.sub(r'["“][^"”]+["”]',lambda m:'T'+'x'*(len(m[0])-1),text)
    chunks=list(v3.segments(masked,board,roster))
    if len(v3.quoted(text))>=2:chunks=list(e.segments(text))
    if len(chunks)==1 and len(list(e.segments(text)))>1 and (hit(norm(text),('nahi','not','but')) or '?' in text):
        chunks=list(e.segments(text))
    for a,b in chunks:
        raw=text[a:b]
        boundary=None
        for m in re.finditer(r'\s*(?:;\s*|,\s*(?:but|magar|lekin|aur|and)\s+|\s+(?:and|aur|but|lekin|magar)\s+)',raw,re.I):
            left,right=raw[:m.start()],raw[m.end():]
            l,r=norm(left),norm(right)
            if not (l and r):continue
            neg=blocked(left,l)
            acts=(hit(l,DROPS+ASSIGN+TIME),hit(r,DROPS+ASSIGN+TIME))
            titles=(titlehits(l,board),titlehits(r,board))
            if ((neg and acts[1] and not blocked(right,r)) or
                (acts[0] and acts[1] and (all(titles) or hit(r,DROPS) or
                  (hit(r,ASSIGN) and persons(right,roster) and daylist(l)))) or
                (daylist(l) and daylist(r) and (persons(right,roster) or re.search(r'[A-Z]\w+\s+[A-Z]\w+',right)))):
                boundary=m;break
        if boundary:
            yield a,a+boundary.start(),None
            yield a+boundary.end(),b,'continuation'
            continue
        # Coordinated direct objects can share one unnegated cancellation verb.
        s=norm(raw)
        if hit(s,DROPS) and not blocked(raw,s) and hit(s,('and','aur','both','dono')):
            hits=[]
            for key,t in board.items():
                found=re.search(r'(?<!\w)'+re.escape(t['title'])+r'(?!\w)',raw,re.I)
                if found:hits.append((a+found.start(),a+found.end(),key))
            if len(hits)>=2:
                for item in sorted(hits):yield item
                continue
        yield a,b,None

def title_for(model,msg,roster):
    q=v3.quoted(msg)
    if q:return q[0]
    base=v3.title_for(model,msg,roster)
    # Restore a capitalized title that includes a weekday homograph or a hyphen.
    names={norm(w) for w in roster if w}
    starts=set('the a an please by on from assign assigning make let add create new my main aur for it this that to then put we need i he she you and as our'.split())
    groups=[];buf=[]
    for m in e.TOKEN.finditer(msg):
        token=m.group();w=norm(token)
        if token[0].isupper() and w not in names and w not in starts and (not daylist(w) or (token=='Peer' and not buf)):
            if buf and msg[buf[-1].end():m.start()].strip():groups.append(buf);buf=[]
            buf.append(m)
        elif buf:groups.append(buf);buf=[]
    if buf:groups.append(buf)
    if groups:
        longest=max(groups,key=len)
        val=msg[longest[0].start():longest[-1].end()]
        if len(longest)>=2 and (not base or norm(base) in norm(val) or len(longest)>len(base.split())):return val
    return base

def person_change(s,names,speaker):
    if hit(s,('i will take','my name','meri zimmedari','meri duty','main le','main kar','main leti','main leta','main sambhal',
              'main karungi','main karunga','mere zimmay','to me','mujhe','my responsibility','mere hawale','mere naam pe','i will handle',"i'll take","i'll handle")) or (hit(s,SELF) and not names):
        return speaker
    if hit(s,('ab meri','main handle','main karun','mere naam lagao','ab main')):return speaker
    if len(names)>1 and hit(s,('is responsible','swap in','takes over','taking over','instead of','replaces','will handle','put','give','now responsible')):
        return names[0]
    return names[-1] if names else None
def action(raw,roster,speaker,board,pred,scores,potential,previous):
    s=norm(raw)
    clean=norm(re.sub(r'["“][^"”]+["”]',' item ',raw))
    nd=daylist(clean)
    named=persons(raw,roster)
    selfref=hit(s,SELF);actor=named or selfref
    dates=hit(clean,TIME)
    who=hit(clean,TRANSFER+ASSIGN)
    matched=titlehits(s,board)
    salient=potential and (v3.quoted(raw) or len(re.findall(r'\b[A-Z][a-zA-Z0-9]+',potential))>=2)
    owns=hit(clean,('my','mine','meri','mera','mere naam','my item','mere wali'))
    if quoted_action(raw) or blocked(raw,clean):return 'NONE','Question, negation or tentative statement'
    if hit(clean,DROPS):
        if not matched and hit(clean,('my flight','my bus','my ticket','my ride','my train','class was','match was','trip was','bus reservation','flight was')):
            return 'NONE','Outside the board'
        return 'CANCEL','Direct cancellation'
    if hit(clean,('keep','leave','stick with','staying','stay','still on','already')) and not hit(clean,('change','shift','make it','move','pick up')):
        return 'NONE','No change to the existing plan'
    if board and (nd or hit(clean,VAGUE)) and hit(clean,('new date','date','date changed','din badal','tareekh','move','push','submit','shift','turn in','extend','postpone','mark','due date','deadline')) and not salient and not hit(clean,('same date','date wohi','date wahi','day unchanged')):
        if matched or owns or hit(clean,('the one','item','entry','task','work','one','wala','wali','wale','walay','kaam','cheez','jo','my','his','her','meant','instead','due for','ki delivery')):return 'SET_DEADLINE','Date change using a referring expression'
    if board and not matched and not salient and hit(clean,('ke paas','is responsible','ko de do','ab meri','mere naam pe','mere naam lagao','meri zimmedari','mere zimmay','will go to','main handle','ab main','ka naam','hand','new owner')) and (actor or named):
        return 'REASSIGN','Transfer to a new owner'
    if board and (hit(clean,('my name','swap in','take over','taking over','pass','go to','from now','give','transfer','reassign','replacement','main le','main kar','main karungi','main karunga','mere zimmay','meri zimmedari','new owner','mujhe de do','to me','in charge','hands','saunp','ko de do','mere hawale')) or
       (hit(clean,('owner','zimmedari','zimmay','de do')) and hit(clean,('ab','jo','wali','wala','walay','wale','one','entry','cheez')))):
        if (not salient or matched) and not hit(clean,('my new item','mere naam wala','mere naam wali','meri wali','meri waali')) and (named or selfref):
            return 'REASSIGN','Handoff language'
    if board and not nd and not actor and not matched and not who and hit(s,('confirm','later','tomorrow','so far')):return 'NONE','No explicit commitment'
    if not matched and salient and (v3.quoted(raw) or hit(clean,('add','assign','create','start with','will','your task','new task','take the','by','tak','for','draft','prepare','do the','ready','zimmay','goes to','work on','deadline','working on')) or actor and nd):
        return 'CREATE','New named deliverable'
    if (nd or hit(clean,VAGUE)) and board:
        if hit(clean,('change the date','new cutoff','correction','new deadline','move','new date','shift','nayi tareekh','extend','date badal','deadline column','reschedule','make that','make it','turn in','changed to','din badal','now due','new due')) or len(nd)>1:
            return 'SET_DEADLINE','Date revision'
        if hit(clean,('ke paas','to my name','owner','responsibility','zimmedari','zimmay','hands','will handle')) and (named or selfref) and not dates and not owns:
            return 'REASSIGN','A date names the prior task'
        if (owns or matched or hit(clean,('wali','walay','wala','wale','one','item','kitna','remaining','baaki','baqi','jo','kaam','cheez','entry'))) and (dates or len(nd)>1 or pred=='SET_DEADLINE'):
            return 'SET_DEADLINE','Date applied to an existing reference'
    if (nd and actor) and not matched and not hit(clean,('seems','saw','bike','bus','leaving','outside','notification','rain','available','away','absent','weather','late','booked')):
        return 'CREATE','Owner and deadline'
    if matched and who and actor:return 'REASSIGN','Existing task and owner'
    if (not nd and not who and not matched and not hit(clean,('assign','new task','create','take over','put together','take the','will prepare')) and not salient and not hit(clean,VAGUE)):
        return 'NONE','No supported edit cue'
    if hit(clean,('book','reserved','weather','rain','outside','i found','office now','chat','available','going home')) and not matched and not who:return 'NONE','Context only'
    if previous and hit(clean,('also','too','bhi')) and nd and not matched and not actor:return 'SET_DEADLINE','Follow-up date'
    if pred=='CREATE' and matched:return ('SET_DEADLINE' if nd else 'REASSIGN'),'Existing task'
    if pred=='REASSIGN' and not actor and not who:return 'NONE','No new owner or request'
    if board and actor and not nd and who:return 'REASSIGN','Owner cue'
    return v3.decision(raw,raw,roster,speaker,pred,board,bool(salient))

def replay(model,chat,method='State'):
    start=time.perf_counter()
    base,linker=model;roster=list(chat['speakers'].values())
    board={};events=[];history=[];pending=None
    for turn_index,turn in enumerate(chat['turns']):
        speaker=chat['speakers'].get(turn.get('speaker_id'));text=turn['text']
        previous=None
        active={k:t for k,t in board.items() if t['status']=='ACTIVE'}
        for a,b,tag in segments(text,active,roster):
            raw=text[a:b];s=norm(raw)
            pred,values=e.predict(base,raw,roster,' '.join(history+[text[:a]]))
            live={k:v for k,v in board.items() if v['status']=='ACTIVE'}
            q=v3.quoted(raw)
            title=title_for(base,raw,roster)
            names=persons(raw,roster)
            day=choose(norm(re.sub(r'["“][^"”]+["”]',' item ',raw)))
            owner=person_change(s,names,speaker)
            forced=None;carry=None
            added=unassigned(raw,live,roster)
            rule=precise_reference(raw,s,live,names,speaker,previous) if method=='State' else None
            if rule:
                op,owner,forced,reason=rule
                if not forced:reason='No unique match for the reference'
            elif added:
                title=added
                op='CREATE';reason='Named deliverable with no stated owner'
            elif tag and tag!='continuation':
                op='CANCEL';reason='Shared cancellation';forced=tag
            elif (pending and turn_index-pending['index']<=2 and hit(s,EXPLAIN) and not blocked(raw,s)
                  and not hit(s,DROPS) and not hit(s,('new owner','transfer','move','new deadline'))):
                op=pending['op'];reason='Clarification';carry=pending
            elif tag=='continuation' and previous and previous['op']=='CREATE' and day and title and not blocked(raw,s):
                op='CREATE';reason='Second assignment';owner=owner or previous['value']['owner']
            else:
                op,reason=action(raw,roster,speaker,live,pred,values,title,previous)
            ref={'turn_id':turn['turn_id'],'span':[a,b]}
            ev=dict(**ref,raw=raw,op=op,classifier=pred,score=round(values[pred],5),reason=reason,
                    target_task_id=None,resolution='IGNORED',value={},scores={})
            events.append(ev)
            if op=='NONE':continue
            if op=='CREATE':
                if not title:
                    ev.update(resolution='UNRESOLVED',reason='Missing title')
                    continue
                identifier=f'T{len(board)+1:02}'
                person=names[-1] if names else speaker if hit(s,SELF) else owner
                val=dict(title=title,owner=person,deadline=day)
                board[identifier]=dict(task_id=identifier,**val,status='ACTIVE',creation=raw,creator=speaker,
                      evidence={k:ref for k,v in {**val,'status':'ACTIVE'}.items() if v is not None})
                ev.update(value=val,target_task_id=identifier,resolution='RESOLVED')
                previous=ev;pending=None
                continue
            val=carry['value'].copy() if carry else {'deadline':day} if op=='SET_DEADLINE' else {'owner':owner} if op=='REASSIGN' else {}
            if rule or forced:key=forced;sc={};why=reason
            elif method=='State':
                key,sc,why=target(linker,raw,live,speaker,op,val)
            else:key,sc,why=e.pick(base,method,raw,live)
            if carry:
                ev['clarifies']=carry['turn_id']
                why='Clarification · '+why
            ev.update(value=val,scores={k:round(v,5) for k,v in sc.items()},reason=why)
            if None in val.values():key=None;ev['reason']='Missing new value'
            if not key:
                ev['resolution']='UNRESOLVED'
                if None not in val.values():pending=dict(op=op,value=val,index=turn_index,turn_id=turn['turn_id'])
                continue
            if val and all(live[key].get(f)==v for f,v in val.items()) and hit(s,('phir','remains','as before','same','still','abhi bhi','theek hai')):
                ev.update(op='NONE',reason='Existing value confirmed',resolution='IGNORED',value={})
                continue
            ev.update(target_task_id=key,resolution='RESOLVED')
            for field,value in (val or {'status':'CANCELLED'}).items():
                board[key][field]=value
                board[key]['evidence'][field]=ref
            previous=ev;pending=None
        history.append(text)
    return dict(chat_id=chat.get('chat_id','demo'),tasks=list(board.values()),events=events,
                ms=round(1000*(time.perf_counter()-start),3))
