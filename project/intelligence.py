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



from resolve import DAYS
CLEAN={'kl':'kal','kall':'kal','tmr':'tomorrow','tmrw':'tomorrow','tk':'tak','reprt':'report','repot':'report','reprot':'report','sldes':'slides','presntation':'presentation','sbmit':'submit','sumbit':'submit','submt':'submit','snd':'send','finsih':'finish','cmplt':'complete','krega':'karega','kregi':'karegi','kre':'kare','kr':'kar','dyna':'dena'}
REL={'tomorrow':'TOMORROW','kal':'TOMORROW','today':'TODAY','aaj':'TODAY'}
def phrase09(text,roster,speaker,noisy):
    if re.search(r'[?;"“”]|\.\s+\w',text):return
    s=norm(text)
    if noisy:
        s=' '.join(CLEAN.get(w,w) for w in s.split())
        s=re.sub(r'\b(?:kry|kare) (ga|gi)\b',r'kare\1',s)
    if hit(s,("not","won't","never","nahi","na","mat","if","agar","ya","aur","or","and","instead","maybe","might","shayad","done","was","tha","thi","already","submitted","cancel","move","give","please ask","without","next","until after","should","would","before","after","said","example","yesterday","cannot")):return
    w=s.split()
    if not 4<=len(w)<=17:return
    if w[0]=='please':w.pop(0)
    first=w.pop(0)
    owner=speaker if first in ('i','main','mai') else {n.lower():n for n in roster}.get(first)
    days=[REL.get(t,DAYS.get(t)) for t in w if t in REL or t in DAYS]
    if not owner or len(days)!=1:return
    verbs=set('submit send prepare share write complete finish create upload check make design draft deliver present update bana banao bhej banaega banayega bhejo dega degi karega karegi kardo karo karunga karungi dena'.split())
    if not set(w)&verbs:return
    strip=set('the a an by will on tak ko please kar karna dena karo do kardo de'.split())
    ends=strip|set('karega karegi karunga karungi dega degi'.split())
    t=[x for x in w if x not in REL and x not in DAYS]
    while t and t[0] in strip:t.pop(0)
    front=len(t)>1 and t[0] in verbs and (w[0]=='will' or not set(t[1:])&verbs)
    if front:t.pop(0)
    while t and t[0] in strip:t.pop(0)
    while len(t)>1 and t[-1] in ends:t.pop()
    if not front and len(t)>1 and t[-1] in verbs:t.pop()
    while len(t)>1 and t[-1] in strip:t.pop()
    if not 1<=len(t)<=5 or set(t)&set('it the task do that this will tak them ko on to is me you due kaam'.split()) or persons(' '.join(t),roster):return
    return ' '.join(t),owner,days[0],s
def pick09(msg,choices):
    s=norm(msg)
    if s in ('all','both','both tasks','dono','dono kaam','cancel both'):return 'all'
    if s in ('neither','skip','keep both','keep all','rehne do','koi nahi'):return 'skip'
    for i,group in enumerate([['pehla','first','first one','1'],['doosra','dosra','second','second one','2']]):
        if s in group and i<len(choices):return choices[i]['task_id']
    matches=[t['task_id'] for t in choices if s.removeprefix('the ') in (norm(t['title']),norm(t['owner'] or ''),t['task_id'].lower())]
    if len(matches)==1:return matches[0]
def done09(raw,live):
    s=norm(raw)
    if not live or '?' in raw or hit(s,('not','nahi','never','almost','will','would','is it','mat','if','said','example','already','should','when','after','before','once','maybe','might','could','can','that was')):return
    m=re.fullmatch(r'(.+?) (?:is |has been )?(?:done|completed|finished|submitted|ho gaya|ho gayi|hogayi|hogaya|kar diya)',s) or re.fullmatch(r'i (?:finished|submitted|completed) (.+)',s)
    if not m:return
    obj=m[1].removeprefix('the ')
    hits=[k for k,t in live.items() if norm(t['title'])==obj] or titlehits(obj,live)
    if len(hits)==1:return ('COMPLETE',None,hits[0],'Completion with matching title')
    if hits or obj in ('it','that','task','that one'):return ('COMPLETE',None,None,'Which task was completed?')

def replay(model,chat,method='State',normalize=True,decisions=None,ranker=True,phrases=True,typos=True,follow=True,policy=None):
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
        response=None
        if follow and pending and turn_index==pending['index']+1 and pending.get('options'):
            response=pick09(original,pending['options'])
        done=done09(text,active) if phrases and not response else None
        if done:explicit=done
        fast=phrase09(original,roster,speaker,typos) if phrases and not explicit and not response else None
        recovered=override=None
        if policy and method=='State' and not (response or explicit):
            if phrases:
                recovered=policy.assignment(original,roster,speaker,typos)
                fast=recovered or fast
            if not fast:
                extra=policy.directive(original,active,roster,speaker)
                if extra:
                    explicit=extra[:4]
                    if len(extra)>4:override=extra[4]
        msg=norm(original)
        if phrases and not explicit and not fast and not response and not re.search(r'[?;]|\.\s+\w',original):
            if hit(msg,('not','never','nahi','mat','cannot')) and hit(msg,('submit','send','prepare','share','complete','finish','done','upload')) and not hit(msg,('but','instead','magar','rather','lekin','actually')):
                explicit=('NONE',None,None,'Negated statement · no confirmed change')
            elif active and re.match(r'^(?:move|shift|reschedule) (.+) (?:to )?(tomorrow|today|kal|aaj)$',msg):
                keys=titlehits(msg,active)
                explicit=('SET_DEADLINE',None,keys[0] if len(keys)==1 else None,'Relative deadline')
        for a,b,tag in ([(0,len(text),None)] if explicit or fast or response else segments(text,active,roster)):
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
            extra_read=None
            if response:
                carry=pending;op=carry['op'];rule=True;forced=response;reason='Explicit reply'
            elif fast and (recovered or op!='CREATE' or not title or not day or fast[2] in ('TOMORROW','TODAY') or fast[3]!=norm(original)):
                title,owner,day,extra_read=fast;names=[owner];op='CREATE';reason='Named assignment and stated deadline'
            elif explicit and explicit[0]=='SET_DEADLINE' and not day:day=REL.get(msg.split()[-1])
            if override:day=override
            ref={'turn_id':turn['turn_id'],'span':[offset[a],offset[b]]}
            literal=original[offset[a]:offset[b]]
            ev=dict(**ref,raw=literal,op=op,classifier=pred,score=round(values[pred],5),reason=reason,
                    target_task_id=None,resolution='IGNORED',value={},scores={})
            eventid=turn['turn_id']+':'+str(offset[a])
            ev['event_id']=eventid
            if raw!=literal:ev['read_as']=raw
            if spanpick:ev['span_score']=round(spanpick[1],5)
            if extra_read:ev['read_as']=extra_read
            ev['previous']={k:{f:t[f] for f in ('title','owner','status','deadline')} for k,t in live.items()} if op not in ('CREATE','NONE') else {}
            events.append(ev)
            if op=='NONE':continue
            if op=='CREATE':
                if not title:
                    ev.update(resolution='UNRESOLVED',reason='Missing title')
                    continue
                identifier=f'T{len(board)+1:02}'
                person=names[-1] if names else speaker if hit(s,SELF) else owner
                val=dict(title=title,owner=person,deadline=day)
                duplicate=policy.repeat(live,title,person,day) if policy else None
                if duplicate:
                    kind,existing=duplicate
                    ev.update(value=val,related=existing,flag=kind)
                    if kind=='repeat':
                        ev.update(reason='Repeated assignment · task already on the board')
                        continue
                    picked=decisions.get(eventid)
                    if picked not in ('keep','replace','separate'):
                        ev.update(resolution='UNRESOLVED',reason='Same title with a different owner or deadline')
                        continue
                    ev.update(human=True)
                    if picked=='keep':
                        ev.update(reason='Original assignment kept')
                        continue
                    if picked=='replace':
                        ev.update(resolution='RESOLVED',target_task_id=existing,op='REVISE',reason='Revised by reviewer',previous={existing:{f:live[existing][f] for f in val}})
                        for field,v in val.items():
                            if v is not None:
                                board[existing][field]=v
                                board[existing]['evidence'][field]=ref
                        continue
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
            if method=='State' and live and not carry and not tag and not done:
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
                if response:
                    ev['human']=True
                    if key=='skip':
                        ev.update(resolution='IGNORED',reason='Kept unchanged by user')
                        pending=None;continue
            ev.update(value=val,scores={k:round(v,5) for k,v in sc.items()},reason=why)
            if None in val.values():key=None;ev['reason']='Missing new value'
            if key and decisions.get(eventid)=='skip':
                ev.update(human=True,resolution='IGNORED',reason='Kept unchanged by reviewer');pending=None;continue
            if not key and live and None not in val.values():
                ev['options']=[{'task_id':k,'title':v['title'],'owner':v['owner'],'deadline':v['deadline']} for k,v in live.items()]
                if follow and op in ('CANCEL','REASSIGN') and len(daylist(s))==1 and not titlehits(s,live):
                    narrowed=[t for t in ev['options'] if t['deadline']==daylist(s)[0]]
                    if len(narrowed)>1:ev['options']=narrowed
                chosen=decisions.get(eventid)
                if chosen:
                    if chosen not in [x['task_id'] for x in ev['options']]+['skip','all']:raise ValueError("Inactive target")
                    ev['human']=True
                    if chosen=='skip':
                        ev.update(resolution='IGNORED',reason='Kept unchanged by reviewer');pending=None;continue
                    key=chosen;ev['reason']='Target confirmed by reviewer'
            if not key:
                ev['resolution']='UNRESOLVED'
                if None not in val.values():pending=dict(op=op,value=val,index=turn_index,turn_id=turn['turn_id'],options=ev.get('options',[]))
                continue
            if key=='all':
                ev['target_ids']=[t['task_id'] for t in (carry['options'] if response else ev['options'])]
                key=ev['target_ids'][0]
            if 'target_ids' not in ev and val and all(live[key].get(f)==v for f,v in val.items()) and hit(s,('phir','remains','as before','same','still','abhi bhi','theek hai')):
                ev.update(op='NONE',reason='Existing value confirmed',resolution='IGNORED',value={})
                continue
            ev.update(target_task_id=key,resolution='RESOLVED')
            for k in ev.get('target_ids',[key]):
                for field,value in (val or {'status':'DONE' if op=='COMPLETE' else 'CANCELLED'}).items():
                    board[k][field]=value
                    board[k]['evidence'][field]=ref
            previous=ev;pending=None
        history.append(text)
    for reply in events:
        if reply.get('clarifies') and (reply.get('human') or reply['resolution']=='RESOLVED'):
            for ask in events:
                if ask['turn_id']==reply['clarifies'] and ask['resolution']=='UNRESOLVED':ask['answered']=reply['turn_id']
    return dict(chat_id=chat.get('chat_id','demo'),tasks=list(board.values()),events=events,transformations=transformations,
                ms=round(1000*(time.perf_counter()-start),3))
