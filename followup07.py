"""Small authored follow-up after locking 07+. Four different endings per shared board.
Gold is specified directly alongside each message, without running a model.
"""
from pathlib import Path
import json
sets=[
('English','travel claim','risk notes','Monday','Friday',
 ('Pass the one due on Friday over to me, please.','take2'),('Stop work on the travel claim.','drop1'),('Give that task to me.','ask'),('The Friday flight was cancelled.','none')),
('Roman Urdu','sponsor card','badge design','Wednesday','Sunday',
 ('Itwaar wala kaam mujhe de do.','take2'),('Sponsor card ko fehrist se nikaal do.','drop1'),('Woh wala kaam mujhe de do.','ask'),('Budh ki bus cancel ho gayi.','none')),
('English','workshop flyer','workshop notes','Tuesday','Tuesday',
 ("I'm taking charge of Javeria's task now.",'take1'),('Stop working on the workshop notes.','drop2'),('Hand the Tuesday one to me.','ask'),('My Tuesday class got cancelled.','none')),
('Mixed','hotel form','insurance receipt','Thursday','Friday',
 ('Jumerat wala kaam mere zimmay.','take1'),('Please stop work on the receipt.','drop2'),('Please stop work on that one.','ask'),('Thursday ki train late hai.','none')),
('English','bus schedule','lecture outline','Saturday','Tuesday',
 ('Transfer the one we owe on Saturday to me.','take1'),('Please stop work on the lecture outline.','drop2'),('Stop work on that task.','ask'),('The Tuesday lecture has been cancelled.','none')),
('Roman Urdu','feedback sheet','auditorium map','Monday','Sunday',
 ('Peer wala kaam ab mere zimmay hai.','take1'),('Itwar wala kaam ab nahi karna, isay hata do.','drop2'),('Jo banana hai usay hata do.','ask'),('Peer ki class cancel hui hai.','none')),
('Mixed','support ticket','welcome note','Wednesday','Thursday',
 ('Pass the Jumerat one over to me.','take2'),('Budh wala kaam cancel kar do.','drop1'),('Us wale kaam ko cancel kar do.','ask'),('I heard the trip is cancelled on Wednesday.','none')),
('English','expense sheet','donation log','Friday','Monday',
 ('I am taking responsibility for the donation log.','take2'),('Cease work on the expense sheet.','drop1'),('I will take responsibility for that task.','ask'),('The Monday concert is cancelled.','none')),
('English','research abstract','poster layout','Friday','Sunday',
 ('I can take over the poster layout.','take2'),('Stop work on the abstract. That is cancelled.','drop1'),("Cancel the one we discussed.",'ask'),("Don't cancel the research abstract.",'none')),
('Roman Urdu','catering list','event card','Thursday','Saturday',
 ('Event card ab mere zimmay hai.','take2'),('Jumeraat wala kaam fehrist se nikaal do.','drop1'),('Woh wala hata do.','ask'),('Event card ko cancel mat karo.','none')),
('Short','rehearsal plan','wardrobe sketch','Saturday','Sunday',
 ('Saturday task is mine.','take1'),('Stop work on wardrobe sketch.','drop2'),('Cancel that job.','ask'),('Sunday concert cancelled.','none')),
('Short','door sign','press kit','Friday','Sunday',
 ('Hand press kit to me.','take2'),('Drop door sign.','drop1'),('Pass it to me.','ask'),('Friday flight delayed.','none'))]
def rows():
    for i,(style,a,b,d,e,*endings) in enumerate(sets,1):
        for tag,(msg,label) in zip('ABCD',endings):
            board=[[a,'Javeria',d[:3].upper(),'ACTIVE'],[b,'Fahad',e[:3].upper(),'ACTIVE']]
            if label.startswith('take'):board[int(label[-1])-1][1]='Anas'
            if label.startswith('drop'):board[int(label[-1])-1][3]='CANCELLED'
            prefix=[f'Javeria will submit the {a} by {d}.',f'Fahad will prepare the {b} by {e}.']
            if style=='Roman Urdu':
                prefix=[f'Javeria {a} {d} tak submit karegi.',f'Fahad {b} {e} tak submit karega.']
            inp=dict(speakers={s:s for s in ['Anas','Javeria','Fahad','Zara']},turns=[
                dict(turn_id=f'm{j:02}',speaker_id='Anas' if j==3 else 'Zara',text=t) for j,t in enumerate(prefix+[msg],1)])
            family='after%02d'%i
            yield dict(id=family+'-'+tag,style=style,variant=tag,family=family,inp=inp,focus='m03',want=board,action=label.rstrip('12'),ask=label=='ask')
if __name__=='__main__':(Path(__file__).parent/'data07/followup.json').write_text(json.dumps(list(rows()),indent=1))
