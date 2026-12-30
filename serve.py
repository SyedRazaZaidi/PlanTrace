"""PlanTrace. Start the local app with python serve.py and open http://127.0.0.1:8014/."""
import json,os,sys,re,argparse,mimetypes,zipfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'project'))
import revised,engine,tracker,candidate,refined,guarded,context08
WEIGHTS=tracker.bundle(ROOT)
def parse(request):
    rows=request['messages']
    if not isinstance(rows,list) or not (1<=len(rows)<=45):raise ValueError()
    roster={}
    for name in request.get('roster',[]):
        if isinstance(name,str) and name.strip():roster[name.strip()[:36]]=name.strip()[:36]
    turns=[]
    for i,row in enumerate(rows,1):
        msg=row['text'].strip();name=row.get('speaker','').strip()[:36]
        if not msg or len(msg)>600:raise ValueError()
        if name:roster[name]=name
        turns.append(dict(turn_id=f'm{i:02}',speaker_id=name or None,text=msg))
    if len(roster)>40:raise ValueError()
    return dict(chat_id='user-demo',speakers=roster,turns=turns)
def analyze(req):
    c=parse(req)
    method=req.get('method','State')
    if method not in ('State','Text','Recency'):raise ValueError()
    rev=req.get('version','eight')
    if rev in ('plus','seven','eight'):
        choices=req.get('decisions',{})
        if not isinstance(choices,dict) or len(choices)>180:raise ValueError()
        return (context08 if rev=='eight' else guarded if rev=='plus' else refined).replay(WEIGHTS,c,method,decisions=choices)
    if rev not in ('latest','updated','first'):raise ValueError()
    if rev=='latest':return candidate.replay(WEIGHTS,c,method)
    rev=rev=='updated'
    res=tracker.replay(WEIGHTS,c,method) if rev else revised.replay(WEIGHTS[0],c,method)
    return res
def files(output):
    valid={'/insights.js':ROOT/'live/insights.js','/icons.js':ROOT/'live/icons.js','/dataset.js':ROOT/'live/dataset.js','/PlanTrace-Replay.html':ROOT/'PlanTrace-Replay.html','/05':ROOT/'PlanTrace-05-Reader.html','/review':ROOT/'PlanTrace-Review.html','/':ROOT/'live/index.html','/style.css':ROOT/'live/style.css','/app.js':ROOT/'live/app.js','/dm.woff2':ROOT/'live/dm.woff2','/results.json':ROOT/'live/results.json','/04':ROOT/'PlanTrace-04-Reader.html','/01':ROOT/'earlier/PlanTrace.html','/02':ROOT/'earlier/PlanTrace-Model-Lab.html'}
    for source in (ROOT,ROOT/'notebooks',output):
        for path in source.iterdir():
            if path.is_file() and path.name in ["PlanTrace-Review-12.zip","PlanTrace-08-Results.zip","08_PlanTrace.ipynb","PlanTrace-08-Data.zip","PlanTrace-08-Run.zip","PlanTrace-07.zip","PlanTrace-07-Run.zip","07_PlanTrace.ipynb","PlanTrace-07-Data.zip","06_PlanTrace.ipynb","PlanTrace-Portfolio.zip","PlanTrace-05-Kit.zip","PlanTrace-05-Data.zip","PlanTrace-Review.html","05_PlanTrace_Evaluation_and_Review.ipynb","04_PlanTrace_Model_Optimization.ipynb","PlanTrace-04-Data.zip","PlanTrace-04-Kit.zip","01_Data_Preprocessing_and_EDA.ipynb","02_Machine_Learning_and_Model_Training.ipynb","03_End_to_End_PlanTrace.ipynb","PlanTrace-Chat-v1.0.0.zip","PlanTrace-Extended.zip","PlanTrace-Notebook-Kit.zip","PlanTrace-Project.zip","PlanTrace-Report.pdf","PlanTrace-Roman-Urdu.zip","PlanTrace-Training-Kit.zip"]:valid['/'+path.name]=path
    valid.update({'/07':ROOT/'PlanTrace-07-Reader.html','/06':ROOT/'PlanTrace-06.html',
        '/Review-06.html':ROOT/'Review-06.html','/seven.css':ROOT/'live/seven.css','/seven.js':ROOT/'live/seven.js',
        '/metrics07.json':ROOT/'results/final07/metrics.json','/cases07.json':ROOT/'results/final07/predictions.json',
        '/decisions07.csv':ROOT/'results/final07/decisions.csv'})
    valid.update({'/08':ROOT/'PlanTrace-08-Reader.html','/Review-08.html':ROOT/'Review-08-12.html',
        '/Review-08-12.html':ROOT/'Review-08-12.html','/pilot08.json':ROOT/'data08/pilot.json',
        '/eight.js':ROOT/'live/eight.js','/eight.css':ROOT/'live/eight.css',
        '/PlanTrace-08-Review.pdf':ROOT/'results/08/PlanTrace-08-Review.pdf',
        '/human08.json':ROOT/'results/08/human.json','/review-summary.csv':ROOT/'results/08/review-summary.csv',
        '/report08.json':ROOT/'results/08/report.json','/chats08.json':ROOT/'results/08/chats.json',
        '/external08.csv':ROOT/'results/08/external.csv','/controls08.csv':ROOT/'results/08/controls.csv',
        '/study08.txt':ROOT/'results/08/deck_id.txt'})
    return valid
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def send_bytes(self,data,mime,attachment=None,code=200):
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store, private')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Length',str(len(data)))
        if attachment:self.send_header('Content-Disposition',f'attachment; filename="{attachment}"')
        self.end_headers()
        if self.command!='HEAD':self.wfile.write(data)
    def do_HEAD(self):self.do_GET()
    def do_GET(self):
        key=urlsplit(self.path).path
        if key=='/available':
            return self.send_bytes(json.dumps([k for k,v in self.server.lookup.items() if v.exists()]).encode(),'application/json')
        path=self.server.lookup.get(key)
        if not path or not path.is_file():return self.send_error(404)
        if key=='/06':
            body=path.read_text(encoding="utf-8").replace('<!--CONNECTION-->','<script>window.PT_CONNECTED=true</script>').replace('<nav id="nav"','<a href="/">← PlanTrace 07</a>　<a href="/06_PlanTrace.ipynb" download>Save notebook 06</a><nav id="nav"',1)
            body=body.replace("['PlanTrace 05','latest','State']","['PlanTrace 05','latest','State'],['PlanTrace 07+','plus','State']")
            return self.send_bytes(body.encode(),'text/html; charset=utf-8')
        fmt=mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
        self.send_bytes(path.read_bytes(),fmt,path.name if path.suffix in ('.zip','.ipynb','.csv','.pdf') or key in ('/Review-08-12.html','/Review-08.html','/PlanTrace-Review.html','/PlanTrace-Replay.html') else None)
    def do_POST(self):
        if self.path!='/predict':return self.send_error(404)
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not (0<length<=240000) or self.headers.get_content_type()!='application/json':raise ValueError()
            data=analyze(json.loads(self.rfile.read(length)))
        except (ValueError,TypeError,KeyError,AttributeError):
            return self.send_bytes(b'{"error":"Check the message or roster length."}','application/json',code=400)
        self.send_bytes(json.dumps(data,ensure_ascii=False).encode(),'application/json')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--host',default='127.0.0.1')
    p.add_argument('--port',default=8014,type=int)
    p.add_argument('--downloads',default=str(ROOT))
    args=p.parse_args()
    with ThreadingHTTPServer((args.host,args.port),Handler) as httpd:
        httpd.lookup=files(Path(args.downloads))
        print(f'PlanTrace on http://{args.host}:{args.port}/',flush=True)
        httpd.serve_forever()
