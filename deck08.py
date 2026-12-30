"""Fresh authored challenge, locked after the 08 tracker. No model calls here."""
import json,random,hashlib
from pathlib import Path
# Each tuple contains two task names and deadlines, then four independently labelled endings.
sets=[
('English','lab outline','consent form','Monday','Friday',[
 ('My Friday rehearsal got cancelled.','keep'),('Move the lab outline to Wednesday.','move1','WED'),
 ('Rida can take over the consent form.','give2','Rida'),('Cancel that one, please.','ask')]),
('Roman Urdu','guest list','lunch order','Saturday','Wednesday',[
 ('Budh ko dawat cancel ho gayi.','keep'),('Guest list ko Friday pe shift kar do.','move1','FRI'),
 ('Lunch order Rida ko de do.','give2','Rida'),('Woh wala kaam hata do.','ask')]),
('English','sound check','slide design','Tuesday','Thursday',[
 ('Is the slide design still due on Thursday?','keep'),('Cancel the Tuesday task.','drop1'),
 ('Move that one to Saturday.','ask'),('Hand the slide design to me.','give2','Omar')]),
('Roman Urdu','trip summary','safety guide','Sunday','Monday',[
 ('Itwaar ki shuttle cancel hogayi.','keep'),('Safety guide ko list se hata do.','drop2'),
 ('Woh wala kaam mujhe de do.','ask'),('Trip summary ab mere zimmay hai.','give1','Omar')]),
('English','badge artwork','review sheet','Wednesday','Wednesday',[
 ('Please cancel the one due Wednesday.','ask'),('Remove the badge artwork.','drop1'),
 ('I will take responsibility for the review sheet.','give2','Omar'),('Shift the review sheet to Sunday.','move2','SUN')]),
('Roman Urdu','room map','ticket design','Friday','Friday',[
 ('Jumma wala kaam hata do.','ask'),('Room map cancel kar do.','drop1'),
 ('Ticket design Rida ko de do.','give2','Rida'),('Ticket design ko Mangal pe shift kar do.','move2','TUE')]),
('English','travel budget','photo release','Friday','Sunday',[
 ('Sunday game called off.','keep'),('Cancel the photo release.','drop2'),
 ('Please move the travel budget to Tuesday.','move1','TUE'),('Give the Friday task to me.','give1','Omar')]),
('Roman Urdu','cover letter','meeting agenda','Monday','Thursday',[
 ('Cover letter cancel mat karna.','keep'),('Meeting agenda hata do.','drop2'),
 ('Cover letter ko Budh pe shift kar do.','move1','WED'),('Peer wala kaam mujhe de do.','give1','Omar')]),
('English','visitor register','sponsor invoice','Saturday','Tuesday',[
 ('Please cancel the Saturday one.','drop1'),('Cancel the one we talked about.','ask'),
 ('Move the sponsor invoice to Thursday.','move2','THU'),('The Saturday picnic was postponed.','keep')]),
('Roman Urdu','kit inventory','poster copy','Wednesday','Saturday',[
 ('Budh wala kaam cancel kar do.','drop1'),('Us wala kaam cancel kar do.','ask'),
 ('Poster copy ko Peer pe shift kar do.','move2','MON'),('Hafta ki class cancel hui.','keep')]),
('English','venue shortlist','funding plan','Monday','Friday',[
 ('Is the funding plan cancelled?','keep'),('Give the venue shortlist to Rida.','give1','Rida'),
 ('Reschedule the Monday one to Saturday.','move1','SAT'),('Actually, cancel the funding plan.','drop2')]),
('Roman Urdu','decor plan','sound budget','Thursday','Sunday',[
 ('Jumerat ki practice cancel ho gayi.','keep'),('Decor plan Rida ko de do.','give1','Rida'),
 ('Sound budget ko Tuesday pe shift kar do.','move2','TUE'),('Itwaar wala kaam hata do.','drop2')])]
def build():
    rows=[]
    for i,(lang,title1,title2,d1,d2,endings) in enumerate(sets,1):
        starts=[f'Ali will submit the {title1} by {d1}.',f'Sara will prepare the {title2} by {d2}.']
        if lang=='Roman Urdu':starts=[f'Ali {title1} {d1} tak submit karega.',f'Sara {title2} {d2} tak submit karegi.']
        for msg,action,*val in endings:
            board=[[title1,'Ali',d1[:3].upper(),'ACTIVE'],[title2,'Sara',d2[:3].upper(),'ACTIVE']]
            if action.startswith('give'):board[int(action[-1])-1][1]=val[0]
            if action.startswith('move'):board[int(action[-1])-1][2]=val[0]
            if action.startswith('drop'):board[int(action[-1])-1][3]='CANCELLED'
            speakers=['Ali','Sara','Omar','Rida']
            inp=dict(speakers={n:n for n in speakers},turns=[dict(turn_id='m0'+str(j),speaker_id='Omar' if j==3 else 'Rida',text=t) for j,t in enumerate(starts+[msg],1)])
            rows.append(dict(id=hashlib.sha256(('|'.join(starts+[msg])).encode()).hexdigest()[:9],family=f'D{i:02}',lang=lang,inp=inp,want=board,action=action,ask=action=='ask',titles=[title1,title2],focus='m03'))
    random.Random(808).shuffle(rows)
    return rows
if __name__=='__main__':
    path=Path(__file__).parent/'data08'/'deck.json'
    path.write_text(json.dumps(build(),ensure_ascii=False,indent=1),encoding='utf8')
