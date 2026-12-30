"""PlanTrace 08. Context checks ahead of the frozen 07+ task logic."""
from refined import (time, re, prior, e, v3, norm, choose, daylist, titlehits, hit, persons,
    normalize7, segments, title_for, person_change, unassigned, precise_reference,
    extra_reference, infer_assignment, EXPLAIN, blocked, DROPS, action, SELF, target)

def scope08(text, live, roster, speaker):
    """Separate reports and questions from instructions before using dates as links.
    A direct title still takes priority over a generic event noun.
    """
    if not live or re.search(r'[.!?;]\s+\w',text.strip()):return None
    s=norm(text)
    ignore=lambda why:('NONE',None,None,why)
    command=hit(s,('could you','can you','would you','please','kindly','kar do','kar dein','karo','de do','mujhe de','kardo','krdo','kar dena'))
    edit=hit(s,('cancel','canceled','cancelled','remove','reschedule','move','shift','drop','postpone','change','hata','delay','off','delayed','called off','postponed','mansookh'))
    if edit and (hit(s,("don't cancel","do not cancel","don't move","do not move","do not remove","don't drop","do not drop","cancel mat","cancel nahi karna","mat hatao","hatao mat","shift mat","mat karna","nahi hatana")) and
                 not hit(s,('instead','but','magar','balkay','actually','rather','balke','just move','only move','change it'))):
        return ignore('Negated edit · the sender asked to keep the task')
    # Do not interpret information requests as task changes.
    if not command and (re.match(r"^(?:what(?:'s| is)?|when|where|how|who|which|why|is there|are there|do i have|am i|tell me (?:if|whether|about)|show me|list my|kis din|kab hai|kya .+ hai$)\b",s)
        or (text.rstrip().endswith('?') and re.match(r'^(?:is|are|was|were|did|does|has|have|should|shall|kya|will)\b',s))):
        return ignore('Information request · no change requested')
    if not edit:return None
    titles=titlehits(s,live)
    taskcue=hit(s,('task','kaam','assignment','deliverable','deadline','the one','wala','wali','job','work','file','due','one due'))
    report=hit(s,('cancelled','canceled','ho gayi','ho gaya','ho gya','ho gyi','cancel hai','cancel hua','cancel hui','cancel hogayi','cancel hogaya','cancel hogya','called off','postponed','delayed','is off','band hai','mansookh','has been moved','was moved','has moved','got moved','is postponed'))
    if not titles and not taskcue and not command and report:
        event=hit(s,('train','concert','gig','bus','flight','game','match','trip','lecture','ride','practice','class','show','session','party','dinner','exam','test','outing','seminar','picnic','festival','workshop','programme','program','wedding','shaadi','dawat','daawat','paper','event','concerts','appointment','meetup','gathering','movie','meeting','race','service','tour','farewell','journey','rail','classes','shuttle','cricket','football','barbecue','lunch','breakfast','seminar','rehearsal','conference','function','interview'))
        # A named outside event is distinct from a task that happens to share its date.
        if event or re.match(r'^(?:my|our|the|mera|meri|hamari) .+ (?:got|was|is|has been) (?:cancelled|canceled|delayed|postponed)$',s):
            return ignore('Outside event · a matching weekday alone cannot identify a task')
    if not titles and not command and not taskcue and hit(s,('if','unless','suppose','maybe','agar','shayad')):
        return ignore('Conditional discussion · no confirmed instruction')
    return None

def direct(text,live,roster,speaker):
    """Only handle an intact sentence with a supported handoff or cancellation.
    Resolve current owner, deadline and title independently. Require agreement.
    """
    if not live or len(re.split(r'[?!;]|\.(?=\s)',text.strip('. ')))>2 or '?' in text:return None
    if re.search(r'\.\s+',text.strip('. ')) and not re.search(r"(?i)\.\s+(?:that|it)(?:['’]s| is) cancel+ed\.?$",text):return None
    s=norm(text)
    if hit(s,('if','maybe','might','example','do not',"don't",'mat','instead','but','or','ya','aur','and')):return None
    if re.search(r'["“”]',text):return None
    news=(hit(s,('flight','bus','train','lecture','concert','match','class','trip','ride')) and
        hit(s,('cancel ho','cancel hui','cancel tha','cancel hai','got cancelled','was cancelled','has been cancelled','is canceled','is cancelled','is delayed')))
    if news and not titlehits(s,live) and not hit(s,('task','kaam','assignment','please','karo','kar do')):
        return ('NONE',None,None,'Reported event outside the task board')
    if blocked(text,s) and not hit(s,('ab nahi karna',)):return None
    claim=(hit(s,('taking responsibility for','take responsibility for','taking charge of','take charge of')) and hit(s,('i',"i'm",'me'))) or (
        hit(s,('pass','hand','transfer','give','assign')) and hit(s,('to me','over to me')))
    stop=bool(re.match(r'^(?:please )?(?:stop (?:the )?work on|cease work on|stop working on)\b',s))
    urdu=hit(s,('hata do','nikaal do','nikal do')) and hit(s,('fehrist','list se','nahi karna'))
    if sum([claim,stop,urdu])!=1:return None
    op,who=('REASSIGN',speaker) if claim else ('CANCEL',None)
    # Do not treat the imperative verbs as title evidence (e.g. hata is also "remove").
    words=s.split()
    if urdu:
        words=re.split(r'\b(?:ab nahi karna|ko fehrist|ko list|isay hata|ise hata|hata do|nikaal do|nikal do)\b',s)[0].split()
    if stop:words=s.split(' on ',1)[-1].split()
    if claim:words=re.split(r'\b(?:charge of|responsibility for|pass|hand|transfer|give|assign)\b',s)[-1].split()
    ref=' '.join(words)
    evidence=[]
    days=daylist(ref)
    if days:evidence.append(('current day',{k for k,t in live.items() if t['deadline'] in days}))
    names=persons(ref,roster)
    if names:evidence.append(('owner',{k for k,t in live.items() if t['owner'] in names}))
    match=titlehits(ref,live)
    if match:evidence.append(('title',set(match)))
    elif not days and not names:
        def stem(w):
            return re.sub(r'(?:ay|ey|a|e)$','',w) if urdu and len(w)>4 else w
        ignore=set("now the that it cancelled canceled this please work job task one kaam jo woh ab karna hai kar jama bas wala wali ko ka ki ke".split())
        tokens={stem(w) for w in words if w not in ignore and len(w)>2}
        counts={k:len(tokens & {stem(w) for w in norm(t['title']).split()}) for k,t in live.items()}
        high=max(counts.values())
        if high:evidence.append(('title words',{k for k,c in counts.items() if c==high}))
    options=set(live)
    for label,c in evidence:options &= c
    key=next(iter(options)) if evidence and len(options)==1 and len(days)<=1 and len(names)<=1 else None
    return (op,who,key,('Handoff' if claim else 'Stop request')+' by '+' and '.join(x[0] for x in evidence))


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
        explicit=(scope08(text,active,roster,speaker) or direct(text,active,roster,speaker)) if method=='State' else None
        for a,b,tag in ([(0,len(text),None)] if explicit else segments(text,active,roster)):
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
            rule=explicit or precise_reference(raw,s,live,names,speaker,previous) if method=='State' else None
            spanpick=None
            if method=='State' and not rule and not tag:
                rule=extra_reference(raw,s,live,names,speaker)
            if ranker and not rule and not tag and not added and not (pending and hit(s,EXPLAIN)):
                spanpick=infer_assignment(raw,roster,day,names,live,speaker)
            if rule:
                op,owner,forced,reason=rule
                if not forced and op!='NONE':reason='No unique match for the reference'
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
            if key and decisions.get(eventid)=='skip':
                ev.update(human=True,resolution='IGNORED',reason='Kept unchanged by reviewer');pending=None;continue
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
