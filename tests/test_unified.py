"""Public Python routes and the two distinct evaluation boundaries."""
import io,json,threading,unittest,zipfile
from urllib import request,error
import plantrace,study10

class UnifiedTests(unittest.TestCase):
    def setUp(self):
        self.server=plantrace.ThreadingHTTPServer(('127.0.0.1',0),plantrace.Handler)
        self.server.lookup=plantrace.routes()
        self.url='http://127.0.0.1:'+str(self.server.server_port)
        self.client=request.build_opener(request.ProxyHandler({}))
        threading.Thread(target=self.server.serve_forever,daemon=True).start()
    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
    def fetch(self,path,data=None):
        req=request.Request(self.url+path,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json'})
        with self.client.open(req,timeout=10) as f:return f.read()
    def test_surface_and_reproducibility(self):
        study10.validate()
        self.assertIn(b'PlanTrace',self.fetch('/'))
        for path in self.server.lookup:self.assertTrue(self.fetch(path),path)
        self.assertNotIn('/studio08',self.server.lookup)
        with zipfile.ZipFile(io.BytesIO(self.fetch('/run.zip'))) as z:
            self.assertEqual(z.read('metrics.json'),self.fetch('/metrics'))
        runs=study10.load('data10/transfer.json')
        for model,field in [(study10.language,'current'),(study10.commitments,'post')]:
            count=sum(study10.score(x,model)['ok'] for x in runs)
            self.assertEqual(count,json.loads(self.fetch('/metrics'))['Transfer'][field])
    def test_request(self):
        def payload(t):return {'roster':['Noor'],'messages':[{'speaker':'Noor','text':t}]}
        result=json.loads(self.fetch('/analyze',payload('Main studio photos kal tak bhej dungi.')))
        self.assertEqual(result['tasks'][0]['owner'],'Noor')
        self.assertEqual(result['tasks'][0]['deadline'],'TOMORROW')
        with self.assertRaises(error.HTTPError) as exc:self.fetch('/analyze',payload('x'*601))
        self.assertEqual(exc.exception.code,400)
        with zipfile.ZipFile(io.BytesIO(self.fetch('/minutes.docx',{'rows':[['p','One & two']]}))) as z:
            self.assertIn(b'One &amp; two',z.read('word/document.xml'))

