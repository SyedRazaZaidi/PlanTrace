"""Add supported Urdu-script forms while leaving the frozen tracking study intact."""
import re
import commitments, engine

PEOPLE = dict(zip('علی سارہ سارا زارا زہرہ عمر عائشہ نور حرا احمد مریم حمزہ رازا رضا'.split(),
                  'Ali Sara Sara Zara Zahra Omar Ayesha Noor Hira Ahmed Maryam Hamza Raza Raza'.split()))
WORDS = {**PEOPLE,'رپورٹ':'report','سلائیڈز':'slides','پریزنٹیشن':'presentation','بجٹ':'budget',
         'پوسٹر':'poster','ڈیزائن':'design','خاکہ':'sketch','مسودہ':'draft','خلاصہ':'summary',
         'تصاویر':'photos','پروجیکٹ':'project','فائل':'file','پچ':'pitch','ڈیک':'deck',
         'کل':'tomorrow','آج':'today','پرسوں':'parson','پیر':'Monday','منگل':'Tuesday',
         'بدھ':'Wednesday','جمعرات':'Thursday','جمعہ':'Friday','جمعے':'Friday','جمعۂ':'Friday',
         'ہفتہ':'Saturday','ہفتے':'Saturday','اتوار':'Sunday','تک':'tak','کو':'ko','کی':'ki',
         'کا':'ka','کے':'ke','لیے':'liye','میں':'main','تیار':'tayyar','جمع':'submit',
         'کرے':'kare','گا':'ga','گی':'gi','گے':'ge','دے':'de','دو':'do','کر':'kar',
         'دوں':'dun','بھیج':'bhej','بنا':'bana','منسوخ':'cancel','ختم':'finish',
         'ہو':'ho','گئی':'gayi','گیا':'gaya','مکمل':'complete','منتقل':'move',
         'مؤخر':'move','بدل':'badal','تاریخ':'date','اور':'aur','لیکن':'lekin'}
SCRIPT=re.compile('[\u0600-\u06ff]')
DAYS={'kal':'tomorrow','aaj':'today','jumma':'Friday','somwar':'Monday','mangal':'Tuesday',
      'budh':'Wednesday','jumeraat':'Thursday','hafta':'Saturday','itwaar':'Sunday'}
TITLE=r'[A-Za-z][A-Za-z0-9-]*(?: [A-Za-z0-9-]+){0,3}'
DAY=r'(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today|kal|parson|aaj|jumma|somwar|mangal|budh|jumeraat|hafta|itwaar)'
BLOCK=re.compile(r'\b(?:not|no|never|nahi|nahin|mat|agar|if|would|could|maybe|cancelled|shayad|unless|or|ya)\b|[?؟"“”]',re.I)


def normalize(text, speaker, roster):
    """Conservative templates. No general Urdu translation is claimed."""
    urdu=bool(SCRIPT.search(text))
    if BLOCK.search(text):
        return None if urdu else text
    s=text.strip().rstrip('.۔!').strip()
    if urdu:
        parts=[WORDS.get(t,t) for t in s.split()]
        s=' '.join(parts)
        if SCRIPT.search(s):return None
    def matches(expr):return re.fullmatch(expr,s,re.I)
    def create(name,task,day):
        if name.lower() in ('main','mai','i'):name=speaker
        if not name or name.lower() in ('he','she','you','they','we','do','please'):return None
        if name.lower() not in {p.lower() for p in roster} and not name.istitle():return None
        if name not in roster:roster.append(name)
        return f"{name} will submit the {task} by {DAYS.get(day.lower(),day)}."
    m=matches(fr"([A-Za-z]+) ({DAY})(?: tak| ko)? ({TITLE}) (?:bana|bhej|submit|tayyar)(?: kar)? (?:de ?g[ai]|kare ?g[ai]|dun ?g[ai])")
    if m:return create(m[1],m[3],m[2])
    m=matches(fr"({TITLE}) ([A-Z][a-z]+) ({DAY})(?: tak| ko)? (?:submit|share|prepare|send|bhej) (?:kare ?g[ai]|de ?g[ai])")
    if m and m[1].split()[0].casefold() not in {v.casefold() for v in roster}:
        # Capitalized title words such as "Field Summary" are not new people.
        if m[2] in roster or m[2] in PEOPLE.values() or (m[1].islower() and m[2].istitle()):
            return create(m[2],m[1],m[3])
    m=matches(fr"(?:[A-Za-z]+ (?:ki|ka) )?({TITLE}) (?:ko )?({DAY})(?: tak| ko)? (?:postpone|shift|move|badal) (?:kar )?do")
    if m:return f"Move the {m[1]} to {DAYS.get(m[2].lower(),m[2])}."
    if urdu:
        m=matches(fr"([A-Za-z]+) ({TITLE}) ({DAY})(?: tak| ko)? (?:bana|bhej|submit|tayyar)(?: kar)? (?:de ?g[ai]|kare ?g[ai]|dun ?g[ai])")
        if m:return create(m[1],m[2],m[3])
        m=matches(fr"({TITLE}) (?:ko )?cancel kar do")
        if m:return f"Cancel the {m[1]}."
        m=matches(fr"({TITLE}) (?:complete )?ho (?:gaya|gayi)")
        if m:return f"The {m[1].removesuffix(' complete')} is done."
        m=matches(fr"({TITLE}) ([A-Za-z]+) ko de do")
        if m and m[2] in PEOPLE.values():
            if m[2] not in roster:roster.append(m[2])
            return f"Give the {m[1]} to {m[2]}."
        return None
    return text


def replay(model, chat, **kwargs):
    names=list(chat['speakers'].values())
    expanded=[]; lookup={}; unsupported=set()
    hist=[]; analysis=[]
    for turn in chat['turns']:
        tid,original=turn['turn_id'],turn['text']
        who=chat['speakers'].get(turn.get('speaker_id'))
        speaker=PEOPLE.get(who, who)
        chunks=re.split(r'\s*[,،]?\s+\b(?:lekin|aur|لیکن|اور)\b\s+',original,flags=re.I)
        items=[original]
        if len(chunks)==2 and not BLOCK.search(original):
            attempt=[normalize(t,speaker,names) for t in chunks]
            if all(x and ' will submit ' in x for x in attempt):items=chunks
        offset=0
        for i,raw in enumerate(items):
            start=original.index(raw,offset)
            offset=start+len(raw)
            key=tid if i==0 else tid+'b'
            canonical=normalize(raw,speaker,names)
            if not canonical:
                unsupported.add(key)
                canonical='No instruction.'
            if canonical!=raw:
                lookup[key]=(tid,start,raw,canonical)
            expanded.append(dict(turn,turn_id=key,text=canonical))
        tag,p=engine.predict(model[0],original,list(chat['speakers'].values()),' '.join(hist))
        analysis.append(dict(label=tag,score=round(p[tag],6),words=re.findall(r'\w+|[^\s\w]',original)))
        hist.append(original)
    speakers={k:PEOPLE.get(v,v) for k,v in chat['speakers'].items()}
    for name in names:
        if name not in speakers.values():speakers['extra'+str(len(speakers))]=name
    result=commitments.replay(model,dict(chat,turns=expanded,speakers=speakers),**kwargs)
    def restore(record):
        key=record.get('turn_id')
        if key in lookup:
            tid,start,raw,canonical=lookup[key]
            record.update(turn_id=tid,span=[start,start+len(raw)])
            if 'op' in record:
                record.update(raw=raw,read_as=canonical)
                if key in unsupported:
                    record.update(reason='Unsupported Urdu wording. Please rephrase in Roman Urdu.',unsupported=True)
        for field in ('answered','clarifies'):
            if record.get(field) in lookup:record[field]=lookup[record[field]][0]
    for event in result['events']:restore(event)
    for task in result['tasks']:
        for ref in task['evidence'].values():restore(ref)
    result['analysis']=analysis
    return result
