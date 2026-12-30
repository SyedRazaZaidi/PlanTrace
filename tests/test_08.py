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
        text=(root/'Review-08-12.html').read_text()
        assert all(k not in text for k in ['"want":','"old":','"new":','"action":','"ask":','"strict":','fetch('])
        assert all(x['id'] in text for x in study08.PILOT)
    def test_agreement_and_inputs(self):
        # Unit-test fixtures only. No files or results enter an experiment.
        def fixture(name):
            return dict(study=study08.TOKEN,alias=name,complete=True,answers=[dict(id=x['id'],choice='keep',confidence='low') for x in study08.PILOT])
        a,b=fixture('test_A'),fixture('test_B')
        obs=json.loads((root/'results/08/chats.json').read_text(encoding='utf8'))
        for doc in (a,dict(b,complete=False),dict(b,study='wrong'),dict(b,answers=b['answers'][:1]),dict(b,answers=[b['answers'][0]]*len(study08.PILOT))):
            with self.assertRaises(ValueError):human08.evaluate(a,doc,obs)
        self.assertIsNone(human08.evaluate(a,b,obs)['Both']['exact']['kappa'])
        b['answers'][0]['choice']='drop2'
        self.assertEqual(human08.evaluate(a,b,obs)['Both']['agreed'],11)
        self.assertAlmostEqual(human08.agreement(['x','x','y','y'],['x','y','y','y'])['kappa'],.5)
    def test_release(self):
        study08.verify()
        with zipfile.ZipFile(root/'notebooks/PlanTrace-08-Run.zip') as z:
            for name in ('chats.json','report.json','external.csv','controls.csv','regressions.csv'):
                self.assertEqual(z.read(name),(root/'results/08'/name).read_bytes())
            for name in ('human.json','review-summary.csv','run.json'):
                self.assertEqual(z.read(name),(root/'results/08'/name).read_bytes())
            summary=json.loads(z.read('human.json'))
            saved=json.loads((root/'data08/review_counts.json').read_text())
            self.assertEqual(human08.calculate(saved),summary)
            self.assertNotIn('"alias"',json.dumps(saved))
            self.assertNotIn('"answers"',json.dumps(saved))
            self.assertEqual(summary['Both']['exact'],dict(n=12,agree=8,rate=8/12,kappa=.616))
            self.assertAlmostEqual(summary['Both']['action']['kappa'],4/7)
            for lang,n,m in (('Both',8,7),('English',4,4),('Roman Urdu',4,3)):
                r=summary[lang]
                self.assertEqual(r['agreed'],n)
                self.assertEqual(r['matches'],dict(old=m,new=m))
                self.assertEqual(r['low_confidence'],n//2)
                self.assertEqual(len(r['disagreements']),n//2)
            self.assertEqual({x['id'] for x in saved['cases'] if x['uncertain']},set(summary['Both']['disagreements']))
            self.assertEqual(hashlib.sha256((root/'notebooks/PlanTrace-08-Data.zip').read_bytes()).hexdigest(),json.loads(z.read('run.json'))['input_sha256'])
        with (root/'results/08/controls.csv').open() as f:
            rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),1419)
        self.assertEqual(sum(int(r['new_edit']) for r in rows),9)
        for k in ('/08','/PlanTrace-08-Review.pdf','/human08.json','/review-summary.csv','/08_PlanTrace.ipynb','/Review-08.html','/report08.json','/chats08.json'):
            self.assertTrue(serve.files(root)[k].is_file())

    def test_short_pilot_and_full_benchmark(self):
        from collections import Counter
        self.assertEqual(len(study08.DECK),48)
        self.assertEqual(len(study08.PILOT),12)
        self.assertEqual(len({x['family'] for x in study08.PILOT}),12)
        self.assertEqual(Counter(x['lang'] for x in study08.PILOT),{'English':6,'Roman Urdu':6})
        for lang in ('English','Roman Urdu'):
            self.assertEqual({x['action'].rstrip('12') for x in study08.PILOT if x['lang']==lang},{'ask','keep','move','drop','give'})
        with zipfile.ZipFile(root/'PlanTrace-Review-12.zip') as z:
            self.assertEqual(z.namelist(),['Review-08-12.html'])
            form=z.read('Review-08-12.html').decode('utf8')
        self.assertIn(study08.TOKEN,form)
        self.assertEqual([x['id'] for x in study08.DECK if x['id'] in form],[x['id'] for x in study08.PILOT])
        with zipfile.ZipFile(root/'notebooks/PlanTrace-08-Data.zip') as z:
            self.assertEqual(z.read('Review-08-12.html').decode('utf8'),form)
            self.assertEqual(z.read('data08/pilot.json'),(root/'data08/pilot.json').read_bytes())
        self.assertEqual((root/'results/08/deck_id.txt').read_text(),study08.TOKEN)
        self.assertEqual((root/'results/08/chats.json').read_text().count('"family"'),48)
        with self.assertRaises(ValueError):
            human08.parse({'study':'PT08-2356f65bf1dda546','alias':'QA','answers':[],'complete':True})
