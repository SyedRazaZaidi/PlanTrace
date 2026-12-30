"""Local Windows launcher for PlanTrace 08. Keep the console open during use."""
import threading
import webbrowser
from http.server import ThreadingHTTPServer
from serve import Handler, ROOT, files
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',8014),Handler) as server:
        server.lookup=files(ROOT)
        url='http://127.0.0.1:8014/'
        print('PlanTrace 08 is running at',url,'\nPress Ctrl+C to stop.')
        threading.Timer(.4,webbrowser.open,args=(url,)).start()
        try:server.serve_forever()
        except KeyboardInterrupt:pass
