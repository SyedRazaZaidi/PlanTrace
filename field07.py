"""Additional authored, irregular conversations. Each family has two edits, an ambiguity and a control."""
import json,hashlib
from pathlib import Path
from study07 import chat
ROOT=Path(__file__).resolve().parent
for f,d in json.loads((ROOT/'LOCK07.json').read_text())['sha256'].items():
    assert hashlib.sha256((ROOT/f).read_bytes()).hexdigest()==d
# (style, opening lines, task names with initial deadlines, individual follow-ups)
spec=[
('English',['Ali will prepare the slides by Wednesday.','Sara will submit the poster by Wednesday.','The print shop is open again.'],
 ('slides','WED','poster','WED'),[
 ('Postpone the slides until Friday.','Move','FRI'),('Rida takes over the poster.','Reassign','Rida'),
 'Cancel the Wednesday task.','Please do not cancel the poster.']),
('Roman Urdu',['Ali report Jumma tak submit karega.','Sara budget Peer tak submit karegi.','Aaj lab band hai.'],
 ('report','FRI','budget','MON'),[
 ('Report Rida ko de do.','Reassign','Rida'),('Peer wala kaam cancel karo.','Cancel',None),
 'Woh wala kaam hata do.','Kya budget cancel karein?']),
('Mixed',['Ali will submit the Interview Notes by Thu.','Sara Field Summary Monday tak submit karegi.','Venue confirm ho gaya.'],
 ('Interview Notes','THU','Field Summary','MON'),[
 ('Interview Notes Thursday nahi, Saturday.','Move','SAT'),('Please drop the Field Summary.','Cancel',None),
 'Shift that task to Thursday.','Maybe give the Field Summary to Rida later.']),
('Short',['Ali sldes frdy tk sbmit krega.','Sara rprt mndy tk sbmit kregi.','wifi ok?'],
 ('slides','FRI','report','MON'),[
 ('frdy wla cncl krdo','Cancel',None),('rprt mndy nhi wed','Move','WED'),
 'Wo wla item cncl kro','slids cncl mt krna']),
('English',['The quiz is over.','Ali will finish the Safety Checklist by Monday.','Sara will prepare the Poster by Tuesday.','Push the Poster to Friday.'],
 ('Safety Checklist','MON','Poster','FRI'),[
 ('Put the Safety Checklist in my name.','Reassign','Rida'),('The Friday job is my responsibility now.','Reassign','Rida'),
 'The job is mine now.','The Tuesday train is delayed.']),
('Mixed',['Ali will prepare the Cover Art by Thursday.','Sara will submit the Cover Letter by Saturday.','Both files go to the same person.'],
 ('Cover Art','THU','Cover Letter','SAT'),[
 ('Cover Art ab Rida ke zimmay hai.','Reassign','Rida'),('Move the Cover Letter from Saturday to Monday.','Move','MON'),
 'Cancel the cover one.','Keep the Cover Art as is.']),
('Roman Urdu',['Ali ke zimmay slides hain, Mangal tak.','Sara ke zimmay report hai, Jumma tak.','Thora time aur chahiye.'],
 ('slides','TUE','report','FRI'),[
 ('Mangal wala kaam ab Budh ko chahiye.','Move','WED'),('Report ki zimmedari ab meri hai.','Reassign','Rida'),
 'Woh kaam meri zimmedari hai.','Report ki deadline change nahi karna.']),
('Short',['Ali will submit the survey by Mon.','Sara will submit the outline by Fri.','Ok, got both files.'],
 ('survey','MON','outline','FRI'),[
 ('Mndy wla kam mujhe dedo.','Reassign','Rida'),('frdy wla task mngl tk krdo','Move','TUE'),
 'wo wla mujhe dedo','maybe move survey to sat']),
('English',['Ali will prepare the "Peer Review" by Thursday.','Sara will finish the "Budget Table" by Friday.','Rida can join after class.'],
 ('Peer Review','THU','Budget Table','FRI'),[
 ('Cancel the Peer Review.','Cancel',None),('I can take over the Budget Table.','Reassign','Rida'),
 'The other one should go to me now.','Should we cancel Peer Review?']),
('Mixed',['Ali will upload the visitor log by Tuesday.','Sara will prepare the room keys by Monday.','Files mil gaye.'],
 ('visitor log','TUE','room keys','MON'),[
 ('The Tuesday task is mine starting today.','Reassign','Rida'),('Room keys ko Thursday tak shift karo.','Move','THU'),
 'Woh wala kaam Friday tak kar do.','Kal visitor log ki baat hui thi sirf.']),
('English',['Ali will submit the agenda by Friday.','Sara will submit the invoice by Monday.','I checked both dates.'],
 ('agenda','FRI','invoice','MON'),[
 ('Move the agenda to Tuesday.','Move','TUE'),('Remove the invoice from the plan.','Cancel',None),
 'Move the invoice from Friday to Thursday.','If we cancel the agenda, we can leave early.']),
('Roman Urdu',['Ali will send the poster by Monday.','Sara will submit the report by Friday.','Maine dono dekh liye.'],
 ('poster','MON','report','FRI'),[
 ('Ali wala kaam hata do.','Cancel',None),('Sara wali report ab Mangal tak chahiye.','Move','TUE'),
 'Woh wala Rida ko de do.','Jumma ki train cancel ho gayi.'])]
def build():
    for i,(style,begin,plan,items) in enumerate(spec):
        a,d1,b,d2=plan
        for j,v in enumerate('ABCD'):
            board=[[a,'Ali',d1,'ACTIVE'],[b,'Sara',d2,'ACTIVE']]
            if j<2:
                prompt,op,val=items[j]
                if op=='Reassign':board[j][1]=val
                elif op=='Move':board[j][2]=val
                else:board[j][3]='CANCELLED'
            else:
                prompt=items[j];op='Review' if j==2 else 'Keep'
            family=f'varied{i+1:02}'
            yield dict(id=family+'-'+v,family=family,style=style,variant=v,action=op,
              inp=chat(begin+[prompt],['Ali','Sara','Rida'],['Omar']*len(begin)+['Rida']),focus=f'm{len(begin)+1:02}',want=board,ask=j==2)
if __name__=='__main__':
    rows=list(build())
    assert len(rows)==48 and len({x['id'] for x in rows})==48
    (ROOT/'data07/varied.json').write_text(json.dumps(rows,indent=1))
