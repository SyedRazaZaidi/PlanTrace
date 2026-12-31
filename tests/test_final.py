import json
from pathlib import Path
import tempfile
import unittest
import zipfile
import study12
import workspace_store

ROOT = Path(__file__).resolve().parents[1]


class ReleaseTests(unittest.TestCase):
    def test_scripted_commands_and_original_spans(self):
        for row in study12.run():
            with self.subTest(step=row['name']):
                self.assertTrue(row['ok'], row)

    def test_known_owner_beats_title_word(self):
        d=study12.predict(['Sara Field Summary Monday tak submit karegi.'])
        self.assertEqual(study12.shape(d),[('field summary','Sara','MON','ACTIVE')])

    def test_unknown_script_keeps_board(self):
        first='علی جمعہ تک رپورٹ تیار کرے گا۔'
        d=study12.predict([first,'رپورٹ منسوخ نہیں کرنی۔'])
        self.assertTrue(d['events'][-1]['unsupported'])
        self.assertEqual(study12.shape(d),[('report','Ali','FRI','ACTIVE')])

    def test_saved_board_capability_and_delete(self):
        with tempfile.TemporaryDirectory() as d:
            db=Path(d)/'snapshots.sqlite3'
            def call(action,key='a',**kw):
                return workspace_store.process(dict(key=key*64,action=action,**kw),db)
            s=dict(title='Team',messages=[dict(speaker='Ali',text='Hi')],roster=[],decisions={},date='2026-11-05')
            ident=call('save',state=s)['list'][0]['id']
            self.assertEqual(call('list','b')['list'],[])
            with self.assertRaises(ValueError):call('load','b',id=ident)
            call('delete','b',id=ident)
            self.assertEqual(call('load',id=ident)['state'],s)
            self.assertEqual(call('delete',id=ident)['list'],[])
            with self.assertRaises(ValueError):call('save',state=dict(s,messages=[]))

    def test_aggregate_counts(self):
        audit=json.loads((ROOT/'results/final/audit.json').read_text(encoding='utf8'))
        self.assertEqual(sum(c['total'] for c in audit['regression'].values()),1328)
        self.assertEqual(sum(c['passed'] for c in audit['regression'].values()),1328)
        self.assertEqual(sum(v['unchanged'] for v in audit['outcomes']),audit['external']['unchanged'])
        summary=json.loads((ROOT/'results/final/benchmark.json').read_text())
        for split in ('en','roman_urdu'):
            for m in summary['models'][split].values():
                total=sum(sum(row) for row in m['matrix'])
                self.assertEqual(total,693)
                self.assertAlmostEqual(sum(row[i] for i,row in enumerate(m['matrix']))/total,m['accuracy'])

    def test_executed_notebooks_and_offline_slides(self):
        for i in (11,12,13):
            notebook=json.loads((ROOT/f'notebooks/{i}_PlanTrace.ipynb').read_text(encoding='utf8'))
            code=[cell for cell in notebook['cells'] if cell['cell_type']=='code']
            self.assertGreaterEqual(len(code),4)
            for c in code:
                self.assertTrue(c['execution_count'])
                self.assertFalse(any(out['output_type']=='error' for out in c['outputs']))
        with zipfile.ZipFile(ROOT/'Presentation/PlanTrace.pptx') as ppt:
            self.assertIsNone(ppt.testzip())
            self.assertEqual(sum(x.startswith('ppt/notesSlides/notesSlide') and x.endswith('.xml') for x in ppt.namelist()),9)
