"""Post-study language extensions. Keep the earlier transfer result reproducible."""
import sys,re
import intelligence as core
import language
from language import directive,repeat,norm,DATES,hit,BLOCK

def assignment(text,roster,speaker,typos):
    standard=language.assignment(text,roster,speaker,typos)
    if standard:return standard
    s=norm(text)
    if re.search(r'[?;"“”]|\.\s+\w',text) or hit(s,BLOCK):return
    names={p.lower():p for p in roster if p}
    names.update(dict.fromkeys(['mai','main','i'],speaker))
    forms=[
        r'(?P<owner>\w+) (?:is handling|is responsible for|will handle|is covering|will take care of) (?:the )?(?P<title>.+?) (?:by|for|on) (?P<day>\w+)',
        r'(?P<day>\w+) (?:wala|wali|walay) (?P<title>.+?) (?P<owner>\w+) (?:ke|ki) (?:zimmay|zimma|zimme|zimmedari) hai',
        r'(?P<owner>\w+) (?P<title>.+?) (?P<day>\w+)(?: tak)? (?:bhej|bana|likh|kar|dekh) (?:dungi|dun gi|doongi|dunga|dun ga|doonga|dega|degi)',
    ]
    for fmt in forms:
        m=re.fullmatch(fmt,s)
        if not m:continue
        owner=names.get(m['owner']);day=DATES.get(m['day'])
        title=m['title']
        if owner and day and 1<=len(title.split())<=5 and not set(title.split())&(set(names)|set(DATES)|{'it','this','that','woh','kaam','the','task'}):
            return title,owner,day,s

def replay(model,chat,method='State',**kwargs):
    return core.replay(model,chat,method,policy=sys.modules[__name__],**kwargs)

