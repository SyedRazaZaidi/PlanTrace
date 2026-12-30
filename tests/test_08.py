import csv,hashlib,unittest,json,zipfile
from pathlib import Path
import serve,human08,study08
root=serve.ROOT
def run(message,version="eight"):
    msgs=['Javeria will submit the rehearsal plan by Saturday.','Fahad will prepare the wardrobe sketch by Sunday.',message]
    return serve.analyze(dict(roster=['Fahad','Javeria','Anas','Zara'],messages=[dict(speaker='Anas' if i==2 else 'Zara',text=t) for i,t in enumerate(msgs)],version=version))
class Tests08(unittest.TestCase):
    def test_concert(self):
        self.assertEqual(run('Sunday concert cancelled.','plus')['tasks'][1]['status'],'CANCELLED')
        for text in ('Sunday concert cancelled.','Sunday concert is off.','Itwaar ki shuttle cancel hogayi.','Is the wardrobe sketch cancelled?',"Don't cancel the wardrobe sketch."):
            result=run(text)
            self.assertTrue(all(t['status']=='ACTIVE' for t in result['tasks']),text)
            self.assertEqual(result['events'][-1]['resolution'],'IGNORED',text)
    def test_targets(self):
        self.assertEqual(run('Cancel the Sunday task.')['tasks'][1]['status'],'CANCELLED')
        self.assertEqual(run('Woh wala kaam hata do.')['events'][-1]['resolution'],'UNRESOLVED')
    def test_blind(self):
        text=(root/'Review-08.html').read_text()
        assert all(k not in text for k in ['"want":','"old":','"new":','"action":','"ask":','"strict":','fetch('])
        assert all(x['id'] in text for x in study08.DECK)
    def test_agreement_and_inputs(self):
        # Unit-test fixtures only. No files or results enter an experiment.
        def fixture(name):
            return dict(study=study08.TOKEN,alias=name,complete=True,answers=[dict(id=x['id'],choice='keep',confidence='low') for x in study08.DECK])
        a,b=fixture('test_A'),fixture('test_B')
        obs=json.loads((root/'results/08/chats.json').read_text(encoding='utf8'))
        for doc in (a,dict(b,complete=False),dict(b,study='wrong'),dict(b,answers=b['answers'][:1]),dict(b,answers=[b['answers'][0]]*len(study08.DECK))):
            with self.assertRaises(ValueError):human08.evaluate(a,doc,obs)
        self.assertIsNone(human08.evaluate(a,b,obs)['Both']['exact']['kappa'])
        b['answers'][0]['choice']='drop2'
        self.assertEqual(human08.evaluate(a,b,obs)['Both']['agreed'],47)
        self.assertAlmostEqual(human08.agreement(['x','x','y','y'],['x','y','y','y'])['kappa'],.5)
    def test_release(self):
        study08.verify()
        with zipfile.ZipFile(root/'notebooks/PlanTrace-08-Run.zip') as z:
            for name in ('chats.json','report.json','external.csv','controls.csv','regressions.csv'):
                self.assertEqual(z.read(name),(root/'results/08'/name).read_bytes())
            self.assertEqual(json.loads(z.read('human.json')),{'status':'pending'})
            self.assertEqual(hashlib.sha256((root/'notebooks/PlanTrace-08-Data.zip').read_bytes()).hexdigest(),json.loads(z.read('run.json'))['input_sha256'])
        with (root/'results/08/controls.csv').open() as f:
            rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),1419)
        self.assertEqual(sum(int(r['new_edit']) for r in rows),9)
        for k in ('/08','/08_PlanTrace.ipynb','/Review-08.html','/report08.json','/chats08.json'):
            self.assertTrue(serve.files(root)[k].is_file())
