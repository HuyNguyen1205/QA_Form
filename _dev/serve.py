"""Chay thu giao dien QA Form KHONG can Node.js / PostgreSQL / cong iLD.
   python _dev/serve.py [cong]   (mac dinh 4300) -> mo http://localhost:4300/
   - Phuc vu truc tiep thu muc public/ (sua file -> tai lai trang la thay).
   - API gia lap trong trinh duyet (_dev/mock.js), bieu mau doc tu lib/templates.js.
   - Chi de xem / sua giao dien; KHONG chep thu muc _dev len cong."""
import http.server, os, sys, mimetypes

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "public")
DEV = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("PORT", "4300"))


def read(p):
    with open(p, "rb") as f:
        return f.read()


class H(http.server.BaseHTTPRequestHandler):
    def send(self, body, ctype):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0].split("#")[0]
        if path in ("/", "/index.html"):
            html = read(os.path.join(PUB, "index.html")).decode("utf-8")
            inj = '<script src="__mock/templates.js"></script>\n  <script src="__mock/mock.js" defer></script>\n  <script src="app.js'
            html = html.replace('<script src="app.js', inj, 1).replace("<title>", "<title>[GIẢ LẬP] ", 1)
            return self.send(html.encode("utf-8"), "text/html; charset=utf-8")
        if path == "/__mock/templates.js":
            src = read(os.path.join(ROOT, "lib", "templates.js")).decode("utf-8")
            js = "(function(){var module={exports:{}},exports=module.exports;\n" + src + "\nwindow.QAT=module.exports;})();"
            return self.send(js.encode("utf-8"), "application/javascript; charset=utf-8")
        if path == "/__mock/mock.js":
            return self.send(read(os.path.join(DEV, "mock.js")), "application/javascript; charset=utf-8")
        if path.startswith("/api/") or path.startswith("/__ui/"):
            body = b'{"error":"gia lap: API chay trong trinh duyet"}'
            self.send_response(404); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(body))); self.end_headers()
            return self.wfile.write(body)
        f = os.path.normpath(os.path.join(PUB, path.lstrip("/")))
        if not f.startswith(PUB) or not os.path.isfile(f):
            self.send_error(404)
            return
        ctype = mimetypes.guess_type(f)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype.endswith("javascript"):
            ctype += "; charset=utf-8"
        self.send(read(f), ctype)

    def log_message(self, fmt, *a):
        sys.stdout.write("%s\n" % (fmt % a))
        sys.stdout.flush()


if __name__ == "__main__":
    print("QA Form GIA LAP chay tai http://localhost:%d/" % PORT, flush=True)
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
