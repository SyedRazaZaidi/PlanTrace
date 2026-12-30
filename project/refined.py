"""PlanTrace 07. Use the original frozen scorer and linker, plus a fitted title ranker.
Never feed a future message to prediction. Preserve evidence against unedited text.
"""
import re, json, time
from pathlib import Path
from functools import lru_cache
import candidate as prior,engine as e, revised as v3
from candidate import (person_change, title_for, action, segments, precise_reference,
                       blocked, quoted_action, unassigned, DROPS, EXPLAIN, SELF)
from resolve import norm,daylist,choose,target,titlehits,terms
from engine import persons,hit
import spans07
MODEL=json.loads((Path(__file__).resolve().parents[1]/'results'/'span07.json').read_text())
DAY_ALIASES={
 'Monday':'mon monday mondy monady mondayy mondai mndy mnday mondy somwar somwaar peer pir',
 'Tuesday':'tue tues tuesday tuesdayy tuseday tusday mangal mngal mngl mangl',
 'Wednesday':'wed weds wednesday wednesdayy wendesday wensday wednsday wdnsdy budh buddh bud',
 'Thursday':'thu thurs thursday thursdayy thrusday thrsdy jumerat jumaerat jumeraat jumraat jumrat',
 'Friday':'fri friday fridayy fridaay frdy frday firday fryday jummah juma jumaa jumma jummay jumay jummma',
 'Saturday':'sat saturday satrday strday hafta haftay',
 'Sunday':'sun sunday sundayy itwar itwaar'}
LEX={a:day for day,forms in DAY_ALIASES.items() for a in forms.split() if a!=day.lower()}
LEX.update({'cncl':'cancel','cncel':'cancel','cansel':'cancel','cancell':'cancel','cancle':'cancel','sbmit':'submit','submt':'submit','sumit':'submit','submitt':'submit','nhi':'nahi','nai':'nahi','nahin':'nahi','mt':'mat','tk':'tak','krdo':'kar do','kr':'kar','kro':'karo','wla':'wala','wli':'wali','walaa':'wala','waly':'walay','krna':'karna','dede':'de do','dedo':'de do','krega':'karega','kregi':'karegi','slids':'slides','sldes':'slides','rprt':'report','repot':'report','dlne':'deadline','shft':'shift','reshedule':'reschedule','mjy':'mujhe','mjhe':'mujhe','hy':'hai','kl':'kal','kall':'kal','plz':'please'})
TOKEN=re.compile(r'["“][^"”]+["”]|https?://\S+|[\w.+-]+@[\w.-]+|\b[A-Za-z]+\b')
@lru_cache(maxsize=512)
def canonical(word):
    if word in LEX:return LEX[word]
    # Only a unique, one-edit weekday neighbor may be corrected.
    if len(word)<5 or len(word)>10:return word
    found=[]
    for d in DAY_ALIASES:
        s=d.lower()
        if abs(len(word)-len(s))>1:continue
        if len(word)==len(s):
            if sum(a!=b for a,b in zip(word,s))==1:found.append(d)
        else:
            a,b=sorted((s,word),key=len)
            if any(b[:i]+b[i+1:]==a for i in range(len(b))):found.append(d)
    return found[0] if len(found)==1 else word

def normalize7(text,roster,enabled=True):
    names={n.lower() for v in roster for n in v.split()}
    parts=[];edits=[];bound=[0];pos=0
    for match in TOKEN.finditer(text) if enabled else []:
        token=match.group()
        if not token.isalpha() or token.lower() in names:continue
        a,b=match.span()
        if re.match(r"(?i)\s+(review|feedback|assessment|group|mentoring|evaluation|pressure)\b",text[b:]) and token.lower()=='peer':continue
        new=canonical(token.lower())
        if new.lower()==token.lower():continue
        parts.extend([text[pos:a],new]);bound.extend(range(pos+1,a+1))
        bound.extend(a+round((b-a)*j/len(new)) for j in range(1,len(new)+1))
        edits.append({'span':[a,b],'from':token,'to':new});pos=b
    parts.append(text[pos:]);bound.extend(range(pos+1,len(text)+1))
    return ''.join(parts),bound,edits

def infer_assignment(raw,roster,day,names,live,speaker):
    if not day or prior.quoted_action(raw) or blocked(raw,norm(raw)) or v3.quoted(raw):return None
    s=norm(raw)
    if (hit(s,('change','move','reschedule','extend','instead','cancel','shift','push','drop','from now','transfer','reassign','not','nahi','changed','new deadline','new date')) or
        len(daylist(s))!=1 or titlehits(s,live)):return None
    committed=hit(s,('submit','prepare','finish','make','draft','send','build','upload','complete','deliver','deliverable','will create','assigned','zimmay','zimma','sambhal','karega','karegi','dena hai','work on','hand in','ready','compile','design','present','will write','will do','will handle','milna','karungi','karunga'))
    due=bool(re.search(r'\b(?:is |also )?due (?:on |by )?\w+$',s))
    if not ((names or speaker and hit(s,('i','main'))) and committed or due):return None
    value,score=spans07.best(raw,roster,MODEL)
    if not value or score<MODEL['threshold'] or hit(norm(value),('it','this','that','one','the','my','main','us','him','her','them','submission','tomorrow','today','task','kaam','other','same','job','kar','i','mujhe','we','please','woh','everything')):return None
    if not terms(value) or daylist(norm(value)) or persons(value,roster):return None
    return value,score

def extra_reference(raw,s,live,names,speaker):
    if not live or blocked(raw,s) or quoted_action(raw):return None
    claims=bool(re.search(r"\b(?:is mine|is my responsibility|i ll take over|i'll take over|i am taking over|i can take over|i will own|mere zimmay|mere zimma|mujhe de do|meri zimmedari)\b",s))
    who=speaker if claims else names[-1] if names else None
    days=daylist(s)
    titles=titlehits(s,live)
    if claims and not titles and not names and len(days)<=1 and hit(s,('job','task','work','item','one','kaam','wala','wali','assignment')):
        match=[k for k,v in live.items() if days and v['deadline']==days[0]]
        return ('REASSIGN',who,match[0] if len(match)==1 else None,'Speaker claim with a current deadline')
    if claims and len(titles)==1 and not hit(s,('cancel','move','postpone','shift','nahi')):
        return ('REASSIGN',who,titles[0],'Direct claim using a task title')
    if (len(titles)==1 and len(names)==1 and not days and
        hit(s,('give','handover','assign','ko de do','reassign','hand over','takes over','will handle','take over','will take','will submit','karega','karegi'))):
        return ('REASSIGN',who,titles[0],'New owner and a named task')
    if not titles and len(days)==2 and hit(s,('wala','wali','walay','task','job','kaam','one','deadline','item','work','scheduled','due')) and not hit(s,DROPS):
        newday=choose(s)
        old=next((d for d in days if d!=newday),None)
        ids=[k for k,t in live.items() if old and t['deadline']==old]
        return ('SET_DEADLINE',None,ids[0] if len(ids)==1 else None,'Match the previous deadline on the current board')
    if len(titles)==1 and len(days)>=1 and not hit(s,DROPS) and (len(days)>1 or hit(s,('move','due','deadline','shift','reschedule','push','by','tak','change','postpone'))):
        return ('SET_DEADLINE',None,titles[0],'Named task and revised deadline')
    return None

def replay(model,chat,method='State',normalize=True,decisions=None,ranker=True):
    start=time.perf_counter()
    base,linker=model;roster=list(chat['speakers'].values())
    board={};events=[];history=[];pending=None
    decisions=decisions or {}
    transformations=[]

    for key in decisions:
        if not isinstance(key,str) or not isinstance(decisions[key],str):raise ValueError("Invalid choice")
    for turn_index,turn in enumerate(chat['turns']):
        speaker=chat['speakers'].get(turn.get('speaker_id'));original=turn['text']
        text,offset,changes=normalize7(original,roster,normalize)
        if changes:transformations.append({'turn_id':turn['turn_id'],'edits':changes,'normalized':text})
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
            spanpick=None
            if method=='State' and not rule and not tag:
                rule=extra_reference(raw,s,live,names,speaker)
            if ranker and not rule and not tag and not added and not (pending and hit(s,EXPLAIN)):
                spanpick=infer_assignment(raw,roster,day,names,live,speaker)
            if rule:
                op,owner,forced,reason=rule
                if not forced:reason='No unique match for the reference'
            elif spanpick and (not title or (not any(ch.isupper() for ch in spanpick[0]) and len(spanpick[0])>=len(title))):
                title=spanpick[0];op='CREATE';reason='Assignment with a learned task title'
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
            if not q and tag in (None,'continuation') and (
                (not titlehits(s,live) and hit(s,('train','bus','flight','cricket match','lecture','football match','meeting with friends','train ride')) and hit(s,('cancelled','canceled','delayed','late','is off'))) or
                ((s.endswith(('baat hui thi sirf','baat hui thi','baat hui tha','socha tha','just a suggestion')) or s.startswith(('we discussed','we talked about','suggestion was','example only','we considered moving'))) and not hit(s,('confirmed','please','now move','zimmay','zimmedari','ab','cancel it'))) or
                (hit(s,('purani deadline','old deadline','purani tareekh')) and hit(s,('rehne do','unchanged','as is'))) or
                (re.fullmatch(r"(?:the )?\w+ (?:is out|won't work|is unavailable)",s) and daylist(s))):
                op='NONE';reason='Background context or discussion, no instruction'
            if op=='CREATE' and title and not q and re.fullmatch(r'(?i)(it|this|that|them|the|i|him|her|is|woh|job|task|the job|the task|one|that one|that task|the other|the other one|that job|maine|wo|us|ye|mujhe)',title.strip()):
                title=None
            if op=='CREATE' and not names and day and not q and not blocked(raw,s) and not title and hit(s,('that task','that one','wo wala','woh wala','that job')):
                op='SET_DEADLINE';reason='Unclear deadline change'
            if op=='CREATE' and not names and not speaker and hit(s,('main','i','me','myself')):
                owner=None
            ref={'turn_id':turn['turn_id'],'span':[offset[a],offset[b]]}
            literal=original[offset[a]:offset[b]]
            ev=dict(**ref,raw=literal,op=op,classifier=pred,score=round(values[pred],5),reason=reason,
                    target_task_id=None,resolution='IGNORED',value={},scores={})
            eventid=turn['turn_id']+':'+str(offset[a])
            ev['event_id']=eventid
            if raw!=literal:ev['read_as']=raw
            if spanpick:ev['span_score']=round(spanpick[1],5)
            events.append(ev)
            if op=='NONE':continue
            if op=='CREATE':
                if not title:
                    ev.update(resolution='UNRESOLVED',reason='Missing title')
                    continue
                identifier=f'T{len(board)+1:02}'
                person=names[-1] if names else speaker if hit(s,SELF) else owner
                val=dict(title=title,owner=person,deadline=day)
                board[identifier]=dict(task_id=identifier,**val,status='ACTIVE',creation=literal,creator=speaker,
                      evidence={k:ref for k,v in {**val,'status':'ACTIVE'}.items() if v is not None})
                ev.update(value=val,target_task_id=identifier,resolution='RESOLVED')
                previous=ev;pending=None
                continue
            val=carry['value'].copy() if carry else {'deadline':day} if op=='SET_DEADLINE' else {'owner':owner} if op=='REASSIGN' else {}
            if rule or forced:key=forced;sc={};why=reason
            elif method=='State':
                key,sc,why=target(linker,raw,live,speaker,op,val)
            else:key,sc,why=e.pick(base,method,raw,live)
            if method=='State' and live and not carry and not tag:
                days=daylist(s);match=titlehits(s,live)
                conflict=False
                if op=='SET_DEADLINE' and len(days)>=2 and len(match)==1:
                    old=[d for d in days if d!=day]
                    named=live[match[0]].get('deadline')
                    if old and named and named not in old:
                        key=None;why='Title and previous deadline disagree';conflict=True
                vague=hit(s,('woh wala','woh wali','that one','that task','that job','that item','that work','that assignment','us wala','the other one'))
                if vague and len(live)>1 and not match and len(days)<=(1 if op=='SET_DEADLINE' else 0) and not names:
                    key=None;why='Several tasks fit this phrase'
                if not match and len(days)==1 and op in ('CANCEL','REASSIGN') and not names and len([t for t in live.values() if t.get('deadline')==days[0]])>1:
                    key=None;why='Several tasks share this deadline'
                if not match and len(days)>1 and op=='SET_DEADLINE' and len([t for t in live.values() if t.get('deadline') in days and t.get('deadline')!=day])>1:
                    key=None;why='Several tasks share the previous deadline'
                if not key and rule and not conflict:why='No unique match on the current board'
            if carry:
                ev['clarifies']=carry['turn_id']
                why='Clarification · '+why
            ev.update(value=val,scores={k:round(v,5) for k,v in sc.items()},reason=why)
            if None in val.values():key=None;ev['reason']='Missing new value'
            if not key and live and None not in val.values():
                ev['options']=[{'task_id':k,'title':v['title'],'owner':v['owner'],'deadline':v['deadline']} for k,v in live.items()]
                chosen=decisions.get(eventid)
                if chosen:
                    if chosen not in live and chosen!='skip':raise ValueError("Inactive target")
                    ev['human']=True
                    if chosen=='skip':
                        ev.update(resolution='IGNORED',reason='Kept unchanged by reviewer');pending=None;continue
                    key=chosen;ev['reason']='Target confirmed by reviewer'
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
    return dict(chat_id=chat.get('chat_id','demo'),tasks=list(board.values()),events=events,transformations=transformations,
                ms=round(1000*(time.perf_counter()-start),3))
