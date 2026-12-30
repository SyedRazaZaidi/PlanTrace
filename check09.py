from pathlib import Path
from start09 import Handler, routes, word
from http.server import ThreadingHTTPServer
from threading import Thread
import urllib.request as u,json,zipfile,io,xml.etree.ElementTree as ET
root=Path.cwd()
with ThreadingHTTPServer(('127.0.0.1',0),Handler) as http:
    http.lookup=routes(root)
    base='http://127.0.0.1:'+str(http.server_port)
    Thread(target=http.serve_forever,daemon=True).start()
    op=u.build_opener(u.ProxyHandler({}))
    def get(path,data=None):
        req=u.Request(base+path,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json'})
        return op.open(req,timeout=15).read()
    def ask(messages):
        return json.loads(get('/predict9',dict(roster=['Ali','Sara','Omar'],messages=[dict(speaker='Omar',text=t) for t in messages])))
    assert b'PlanTrace' in get('/') and b'eight.js' in get('/studio08')
    assert b'PlanTrace 09' in get('/09')
    assert json.loads(get('/numbers09'))['total']['n']==360
    assert len(get('/scores09.csv').splitlines())>=361
    for name in ['09_PlanTrace.ipynb','PlanTrace-09-Data.zip','PlanTrace-09-Run.zip']:
        assert get('/'+name)==(root/'notebooks'/name).read_bytes()
    a=ask(['Ali kl report submit kry ga'])
    assert a['tasks'][0]['title']=='report' and a['tasks'][0]['deadline']=='TOMORROW'
    basechat=['Ali will submit the room map by Friday.','Sara will prepare the ticket design by Friday.','Jumma wala kaam hata do.']
    assert ask(basechat)['events'][-1]['resolution']=='UNRESOLVED'
    for choice,want in [('dono',['CANCELLED','CANCELLED']),('room map',['CANCELLED','ACTIVE']),('keep both',['ACTIVE','ACTIVE'])]:
        res=ask(basechat+[choice])
        assert [t['status'] for t in res['tasks']]==want
        assert res['events'][-2].get('answered')
    assert ask(['Ali will prepare the poster by Friday.','Poster is done.'])['tasks'][0]['status']=='DONE'
    with zipfile.ZipFile(io.BytesIO(get('/minutes.docx',{'rows':[['h','Notes'],['p','A & B']]}))) as z:
        assert 'A & B' in ''.join(ET.fromstring(z.read('word/document.xml')).itertext())
    http.shutdown()
print('Verified the tracker, conversation replies, notebook, Word file and download routes.')
