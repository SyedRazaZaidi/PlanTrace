"""PlanTrace application server. Local by default, no third-party inference service."""
from start09 import Handler as Previous, root, serve
from http.server import ThreadingHTTPServer
import general_chat, sys
import commitments, intelligence, webbrowser, argparse, json, threading

import final_engine, workspace_store, sqlite3

def routes(bundle=None):
    files={
        '/':'live/plantrace.html','/design.css':'live/design.css','/base.css':'live/base.css',
        '/studio.js':'live/studio.js','/features.js':'live/features.js','/icons.js':'live/icons.js','/dm.woff2':'live/dm.woff2',
        '/visuals':'results/10/visuals.json','/overview.js':'live/overview.js','/overview.css':'live/overview.css',
        '/finish.js':'live/finish.js','/finish.css':'live/finish.css',
        '/benchmark':'results/final/benchmark.json','/audit':'results/final/audit.json',
        '/talk':'Presentation/Final.html','/PlanTrace.pptx':'Presentation/PlanTrace.pptx',
        '/PlanTrace-Report.pdf':'docs/Final-report.pdf','/final-run.zip':'notebooks/PlanTrace-Final-Run.zip','/guide':'docs/Presenter.html',
        '/final-inputs.zip':'notebooks/PlanTrace-Final-Data.zip',
        '/messages.csv':'results/final/messages.csv','/library':'data08/deck.json','/metrics':'results/10/metrics.json','/misses':'results/10/errors.json',
        '/study':'PlanTrace-Study.html','/experiment.csv':'results/10/predictions.csv',
        '/notebook.ipynb':'notebooks/10_PlanTrace.ipynb','/inputs.zip':'notebooks/PlanTrace-10-Data.zip',
        '/run.zip':'notebooks/PlanTrace-10-Run.zip','/review.pdf':'results/08/PlanTrace-08-Review.pdf',
        '/sample.txt':'docs/Example-chat.txt','/review.csv':'results/10/review-template.csv'
    }
    lookup={k:root/f for k,f in files.items()}
    for f in (root/'notebooks').glob('*.ipynb'):lookup['/'+f.name]=f
    if bundle:
        archive=root/bundle
        if archive.is_file() and archive.suffix=='.zip':lookup['/PlanTrace.zip']=archive
    return lookup

class Handler(Previous):
    def do_GET(self):
        if self.path == '/chat-status':
            chat = getattr(self.server, 'general', None)
            status = {'available': bool(chat), 'model': chat.name if chat else None}
            return self.send_bytes(json.dumps(status).encode(), 'application/json')
        return super().do_GET()

    def do_POST(self):
        if self.path == '/chat':
            return general_chat.respond(self)
        if self.path=='/minutes.docx':return super().do_POST()
        if self.path not in ('/analyze','/saved'):return self.send_error(404)
        try:
            length=int(self.headers.get('Content-Length','0'))
            if self.headers.get_content_type()!='application/json' or not 0<length<=240000:raise ValueError()
            payload=json.loads(self.rfile.read(length))
            if self.path=='/saved':
                result=workspace_store.process(payload)
                return self.send_bytes(json.dumps(result).encode(),'application/json')
            chat=serve.parse(payload)
            decisions=payload.get('decisions',{})
            if not isinstance(decisions,dict) or len(decisions)>180:raise ValueError()
            model=intelligence if payload.get('version')=='baseline' else final_engine
            data=model.replay(serve.WEIGHTS,chat,decisions=decisions)
            self.send_bytes(json.dumps(data,ensure_ascii=False).encode(),'application/json')
        except (ValueError,AttributeError,KeyError,IndexError,TypeError,OverflowError,sqlite3.Error,RecursionError):
            self.send_bytes(b'{"error":"Invalid input. Check messages and participants."}','application/json',code=400)
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--host',default='127.0.0.1')
    cli.add_argument('--port',type=int,default=8019)
    cli.add_argument('--no-browser',action='store_true')
    cli.add_argument('--bundle',help='Optional published project ZIP for this preview')
    cli.add_argument('--model', help='Optional local GGUF file for General chat')
    cli.add_argument('--runtime', action='append', default=[], help='Optional local Python package directory')
    args=cli.parse_args()
    general = None
    if args.model:
        sys.path[:0] = args.runtime
        try:
            general = general_chat.GeneralChat(args.model)
        except (ImportError, OSError, RuntimeError, ValueError) as exc:
            print('General chat unavailable:', exc, flush=True)
    with ThreadingHTTPServer((args.host,args.port),Handler) as server:
        server.general=general
        server.lookup=routes(args.bundle)
        url=f'http://{args.host}:{args.port}/'
        print('PlanTrace is ready at',url,flush=True)
        if not args.no_browser:threading.Timer(.6,webbrowser.open,args=(url,)).start()
        try:server.serve_forever()
        except KeyboardInterrupt:pass

