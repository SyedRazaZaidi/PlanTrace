import csv, json, unittest, zipfile
from serve import ROOT, analyze, files, refined
from assess07 import check

def talk(*messages, **kwargs):
    return analyze(dict(roster=['Ali','Sara','Omar'],messages=[dict(speaker='Omar',text=t) for t in messages],**kwargs))

class ReleaseTests(unittest.TestCase):
    start=('Ali will submit the survey by Fri.', 'Sara will prepare the budget by Mon.')
    def test_exact_spans(self):
        run=talk(*self.start)
        self.assertEqual([(t['title'],t['deadline']) for t in run['tasks']],[('survey','FRI'),('budget','MON')])
        for e in run['events']:
            self.assertEqual(self.start[int(e['turn_id'][1:])-1][slice(*e['span'])],e['raw'])
        self.assertEqual(run['transformations'][0]['edits'][0]['to'],'Friday')

    def test_do_not_normalize_names_or_titles(self):
        msg='Jumma will submit "Peer review Fri" by Tues.'
        self.assertEqual(refined.normalize7(msg,['Jumma'])[0],'Jumma will submit "Peer review Fri" by Tuesday.')

    def test_claim(self):
        r=talk(*self.start,'Pass the one due on Friday over to me.')
        self.assertEqual([t['owner'] for t in r['tasks']],['Omar','Sara'])

    def test_background(self):
        r=talk(*self.start,'Jumma ki train cancel ho gayi.')
        self.assertEqual([t['status'] for t in r['tasks']],['ACTIVE','ACTIVE'])

    def test_manual_replay(self):
        seq=self.start+('Woh wala kaam hata do.',)
        e=talk(*seq)['events'][-1]
        self.assertEqual(e['resolution'],'UNRESOLVED')
        self.assertEqual(len(e['options']),2)
        for k,want in [('skip',['ACTIVE','ACTIVE']),('T02',['ACTIVE','CANCELLED'])]:
            r=talk(*seq,decisions={e['event_id']:k})
            self.assertTrue(r['events'][-1]['human'])
            self.assertEqual([t['status'] for t in r['tasks']],want)
        with self.assertRaises(ValueError):talk(*seq,decisions={e['event_id']:'T99'})
        self.assertEqual(talk(*seq)['events'][-1]['resolution'],'UNRESOLVED')

    def test_reject_and_reset(self):
        seq=self.start+('Cancel the survey.',)
        e=talk(*seq)['events'][-1]
        self.assertEqual(e['resolution'],'RESOLVED')
        refused=talk(*seq,decisions={e['event_id']:'skip'})
        self.assertTrue(refused['events'][-1]['human'])
        self.assertTrue(all(t['status']=='ACTIVE' for t in refused['tasks']))
        self.assertEqual(talk(*seq)['tasks'][0]['status'],'CANCELLED')

    def test_saved_metrics(self):
        check()
        data=ROOT/'results/final07'
        metrics=json.loads((data/'metrics.json').read_text())
        with (data/'decisions.csv').open() as f:rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),4440)
        for suite,d in metrics.items():
            for model,m in d.items():
                subset=[r for r in rows if r['model']==model and r['suite']==suite]
                self.assertEqual(m['n'],len(subset))
                for col in ('strict','board','unsafe','review','ask'):
                    self.assertEqual(m[col],sum(int(r[col]) for r in subset))
        self.assertEqual(metrics['followup']['07+']['strict'],47)
        with zipfile.ZipFile(ROOT/'notebooks/PlanTrace-07-Run.zip') as z:
            self.assertEqual(z.read('predictions.json'),(data/'predictions.json').read_bytes())
        for k in ('/07','/06','/PlanTrace-07-Data.zip','/07_PlanTrace.ipynb'):
            self.assertTrue(files(ROOT)[k].exists())
