import unittest,serve,language
class PlanTraceTests(unittest.TestCase):
    def predict(self,*lines,choices=None):
        c=serve.parse(dict(roster=['Hira','Sara','Ali','Ayesha'],messages=[dict(text=t,speaker='Zara') for t in lines]))
        return language.replay(serve.WEIGHTS,c,decisions=choices)
    first='Ali will send the report by Friday.'
    def test_canonical(self):
        for line in ('Hira feedback form kall tak shre karegi','Kal tak feedback form share karna, Hira.', 'Tomorrow, Hira will share the feedback form.'):
            data=self.predict(line)
            t=data['tasks'][0]
            self.assertEqual((t['title'],t['owner'],t['deadline']),('feedback form','Hira','TOMORROW'))
            self.assertEqual(data['events'][0]['raw'],line)
    def test_conflict(self):
        other='Sara will submit the report by Monday.'
        d=self.predict(self.first,other)
        self.assertEqual(d['events'][-1]['flag'],'conflict')
        self.assertEqual(d['tasks'][0]['owner'],'Ali')
        for k,v in [('replace',['Sara']),('keep',['Ali']),('separate',['Ali','Sara'])]:
            self.assertEqual([x['owner'] for x in self.predict(self.first,other,choices={'m02:0':k})['tasks']],v)
        self.assertEqual(self.predict(self.first,self.first)['events'][-1]['flag'],'repeat')
    def test_reference(self):
        for phrase,day in [('Uska deadline parson kar do.','AFTER_TOMORROW'),('Move it to next Thursday.','NEXT_THU'),('Move the report to kal.','TOMORROW')]:
            self.assertEqual(self.predict(self.first,phrase)['tasks'][0]['deadline'],day)
        d=self.predict(self.first,'Sara will send the poster by Tuesday.','Uska deadline parson kar do.')
        self.assertEqual(d['events'][-1]['resolution'],'UNRESOLVED')
    def test_proposal(self):
        d=self.predict('Ali slides Friday tak submit karega.','Report bhi Friday ko due hai.','Slides Friday nahi, Monday. Ayesha submit karegi.')
        self.assertEqual([(t['owner'],t['deadline']) for t in d['tasks']],[('Ayesha','MON'),(None,'FRI')])

