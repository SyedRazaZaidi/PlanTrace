"""PlanTrace 06. Put these files next to the trusted PlanTrace serve.py."""
from pathlib import Path
from http.server import ThreadingHTTPServer
from urllib.parse import urlsplit
import argparse
import sys

ROOT = Path(__file__).resolve().parent

def make(port=8016):
    if not (ROOT / "serve.py").is_file():
        raise FileNotFoundError("Extract this kit into the original PlanTrace folder beside serve.py.")
    sys.path.insert(0, str(ROOT))
    import serve
    class Handler(serve.Handler):
        def do_GET(self):
            route = urlsplit(self.path).path
            if route in ("/06", "/PlanTrace-06.html"):
                page = (ROOT / "PlanTrace-06.html").read_text(encoding="utf8")
                page = page.replace("<!--CONNECTION-->", "<script>window.PT_CONNECTED=true</script>")
                page = page.replace('<nav id="nav"', '<p style="margin:16px 0"><a href="/">Back to PlanTrace</a></p><nav id="nav"',1)
                return self.send_bytes(page.encode("utf8"), "text/html; charset=utf-8")
            if route == "/":
                page = (ROOT / "live/index.html").read_text(encoding="utf8")
                link = '<a class="btn lime" style="margin:8px auto" href="/06">AI Lab 06 &#8599;</a>'
                page = page.replace("</nav>", "</nav>"+link, 1)
                return self.send_bytes(page.encode("utf8"), "text/html; charset=utf-8")
            if route in ("/Review-06.html", "/06_PlanTrace.ipynb"):
                name = route[1:]
                return self.send_bytes((ROOT / name).read_bytes(), "application/octet-stream", name)
            return super().do_GET()
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.lookup = serve.files(ROOT)
    return server

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8016)
    with make(parser.parse_args().port) as server:
        print(f"PlanTrace 06 at http://127.0.0.1:{server.server_port}/06", flush=True)
        server.serve_forever()
