"""Double-click Start PlanTrace 09.bat or run python start09.py."""
from pathlib import Path
from http.server import ThreadingHTTPServer
from urllib.parse import urlsplit
from xml.sax.saxutils import escape
from zipfile import ZipFile,ZIP_DEFLATED
from io import BytesIO
import argparse,webbrowser,threading,json,re,serve,intelligence
root=serve.ROOT
def word(rows):
    buf=BytesIO()
    content=[]
    for row in rows:
        style,text=row
        size={'h':36,'s':26,'p':22}[style]
        t=escape(re.sub(r'[\x00-\x08\x0b-\x1f]','',text))
        weight='<w:b/><w:color w:val="4E3ABD"/>' if style!='p' else ''
        content.append(f'<w:p><w:pPr><w:spacing w:before="100" w:after="120"/></w:pPr><w:r><w:rPr>{weight}<w:sz w:val="{size}"/></w:rPr><w:t xml:space="preserve">{t}</w:t></w:r></w:p>')
    with ZipFile(buf,'w',ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        z.writestr('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+''.join(content)+'</w:body></w:document>')
    return buf.getvalue()
def predict(req):
    if req.get('version')=='eight':return serve.analyze(req)
    chat=serve.parse(req)
    return intelligence.replay(serve.WEIGHTS,chat,decisions=req.get('decisions',{}))
class Handler(serve.Handler):
    def do_POST(self):
        if self.path not in ('/predict9','/minutes.docx'):return super().do_POST()
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=240000 or self.headers.get_content_type()!='application/json':raise ValueError()
            req=json.loads(self.rfile.read(n))
            if self.path=='/minutes.docx':
                return self.send_bytes(word(req['rows']),'application/vnd.openxmlformats-officedocument.wordprocessingml.document','PlanTrace-Minutes.docx')
            self.send_bytes(json.dumps(predict(req),ensure_ascii=False).encode(),'application/json')
        except (ValueError,KeyError,TypeError,AttributeError,IndexError):
            self.send_bytes(b'{"error":"Check message length, roster or selection."}','application/json',code=400)
def routes(output):
    d=serve.files(output)
    d['/studio08']=d['/']
    d['/']=root/'live/studio09.html'
    d['/09']=root/'PlanTrace-09-Reader.html'
    d['/numbers09']=root/'results/09/metrics.json'
    d['/scores09.csv']=root/'results/09/scores.csv'
    for name in ['09_PlanTrace.ipynb','PlanTrace-09-Data.zip','PlanTrace-09-Run.zip']:
        d['/'+name]=root/'notebooks'/name
    return d
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--host',default='127.0.0.1')
    p.add_argument('--port',type=int,default=8019)
    p.add_argument('--no-browser',action='store_true')
    a=p.parse_args()
    with ThreadingHTTPServer((a.host,a.port),Handler) as http:
        http.lookup=routes(root)
        url='http://'+a.host+':'+str(a.port)+'/'
        print('PlanTrace 09 running at',url)
        if not a.no_browser:threading.Timer(.6,webbrowser.open,args=(url,)).start()
        try:http.serve_forever()
        except KeyboardInterrupt:pass

