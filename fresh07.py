"""New synthetic prompts, created after LOCK07.json. Never used for fitting or model selection."""
from pathlib import Path
import json,hashlib
from study07 import chat
BASE=Path(__file__).resolve().parent
for f,d in json.loads((BASE/'LOCK07.json').read_text())['sha256'].items():
    assert hashlib.sha256((BASE/f).read_bytes()).hexdigest()==d,f
# Names, dates and task order change together between families, never within an A/B pair.
pairs=[('travel itinerary','packing checklist'),('gallery captions','museum tickets'),
       ('audio cleanup','subtitle draft'),('ticket inventory','volunteer timetable'),
       ('route sketch','room bookings'),('workshop agenda','exhibit inventory'),
       ('equipment log','lab journal'),('launch email','registration guide'),
       ('artwork proofs','printing quote'),('stage layout','camera settings'),
       ('guest seating','entry stickers'),('fuel vouchers','rental estimate'),
       ('garden map','trail markers'),('welcome leaflet','campus directions'),
       ('attendance audit','venue contract'),('folklore transcript','music credits'),
       ('bakery menu','catering estimate'),('badge artwork','uniform sizes'),
       ('security briefing','parking ticket'),('quiz rubric','answer sheet'),
       ('assembly guide','site photos'),('sensor readings','sample labels'),
       ('help article','return slips'),('expense receipts','sponsor invoices')]
days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
ru=['Peer','Mangal','Budh','Jumerat','Jumma','Hafta','Itwar']
short=['mndy','tue','wed','thu','frdy','sat','sun']
def family(i):
    group=['English','Roman Urdu','Short','Mixed'][i%4]
    action=['Move','Cancel','Reassign'][i//4%3]
    a,b=pairs[i]
    one,two=[('Sami','Mira'),('Hamid','Kiran'),('Farid','Yusra'),('Bilal','Dua')][(i//4+i)%4]
    j,k,h=i%7,(i+3)%7,(i+5)%7
    x,y,z=days[j],days[k],days[h]
    starters=[
        [f'{one} will prepare the {a} by {x}.',f'{two} will finish the {b} on {y}.'],
        [f'{one} {a} {ru[j]} tak submit karega.',f'{two} {b} {ru[k]} tak submit karegi.'],
        [f'{one} {a} {short[j]} tk sbmit krega.',f'{two} {b} {short[k]} tk sbmit kregi.'],
        [f'{one} will upload the {a} by {ru[j]}.',f'{two} {b} {y} tak submit karegi.']][i%4]
    # Different discourse, word order and topic changes from the 06 probes.
    chatter=['The projector is fixed.','Sab ko awaaz aa rahi hai?','wifi chal raha hai','Tea after the session?'][i%4]
    for n,v in enumerate('ABCD'):
        idx=[j,k,None,None][n];d=days[idx] if idx!=None else None
        old=[x,y,'',''][n];name=[one,two,None,None][n]
        r=ru[idx] if idx!=None else 'Woh';t=short[idx] if idx!=None else 'Wo'
        noun=[a,b,'that one',''][n]
        if n==3:
            last=['Maybe we should cancel it?', 'Abhi koi kaam cancel mat karna.', 'abhi cncl mt krna','The train was cancelled again.'][i%4]
        elif i<12:
            prompt={
              'Move':[f"Move the {d or 'other'} task to {z}." if d else f"Move that task to {z}.",
                      f'{r} wala kaam {ru[h]} tak kar do.',f'{t} wla kaam {short[h]} tk krdo.',f"Shift {d+' wala' if d else 'that'} task to {ru[h]}."],
              'Cancel':[f"Please drop the job due on {d}." if d else "Please drop that job.",
                        f'{r} wala kaam hata do.',f'{t} wla kaam cncl krdo.',f"Please cancel {r} wala kaam."],
              'Reassign':[f"The {d} assignment is mine now." if d else "That assignment is mine now.",
                          f'{r} wala kaam mere zimmay hai.',f'{t} wla kaam mujhe de do.',f"{d+' wala' if d else 'Woh'} task is my responsibility now."]}
            last=prompt[action][i%4]
        else:
            if action=='Move':
                last=[f"Reschedule {noun} to {z}.",f"{noun if d else 'Woh wala'} {ru[h]} tak shift kar do.",f"{t} wla {short[h]} tk shft krdo.",f"Push {noun} to {ru[h]} please."][i%4]
            if action=='Cancel':
                last=[f"Scrap {noun} please.",f"{name or 'Woh'} wala kaam cancel karo.",f"cncl {noun} plz.",f"Please take {noun} off the list."][i%4]
            if action=='Reassign':
                last=[f"Hand {name}'s assignment to Rida." if name else "Hand that assignment to Rida.",
                      f"{noun if d else 'Woh wala'} ab Rida ko de do.",f"{t} wla kaam Rida ko dedo.",f"Rida will handle {noun} now."][i%4]
        board=[[a,one,x[:3].upper(),'ACTIVE'],[b,two,y[:3].upper(),'ACTIVE']]
        if n<2:
            if action=='Cancel':board[n][3]='CANCELLED'
            if action=='Move':board[n][2]=z[:3].upper()
            if action=='Reassign':board[n][1]='Rida'
        family_id=f'new{i+1:02}'
        yield dict(id=family_id+'-'+v,family=family_id,style=group,variant=v,action=action if n<3 else 'Keep',
                   inp=chat([*starters,chatter,last],[one,two,'Rida'],['Omar','Omar','Omar','Rida']),
                   focus='m04',want=board,ask=n==2)
if __name__=='__main__':
    fresh=[x for i in range(len(pairs)) for x in family(i)]
    assert len({json.dumps(x['inp']) for x in fresh})==len(fresh)==96
    assert len({t for p in pairs for t in p})==48
    path=BASE/'data07/fresh.json'
    path.write_text(json.dumps(fresh,ensure_ascii=False,indent=1))
    print('Fresh challenge',len(fresh),hashlib.sha256(path.read_bytes()).hexdigest())
