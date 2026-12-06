"""Tao ban HTML TINH cua giao dien QA Form (API gia lap trong trinh duyet) -> thu muc site/
   python _dev/build.py
   Dung de dang len GitHub Pages / Cloudflare Pages (build command: python _dev/build.py, output: site).
   Khong co may chu, khong co CSDL: du lieu phieu thu luu trong trinh duyet cua tung nguoi."""
import os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "public")
DEV = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "site")


def rd(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def wr(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)


if os.path.isdir(OUT):
    shutil.rmtree(OUT)
shutil.copytree(PUB, OUT)

html = rd(os.path.join(PUB, "index.html"))
inj = '<script src="mock/templates.js"></script>\n  <script src="mock/mock.js" defer></script>\n  <script src="app.js'
html = html.replace('<script src="app.js', inj, 1).replace("<title>", "<title>[GIẢ LẬP] ", 1)
wr(os.path.join(OUT, "index.html"), html)
wr(os.path.join(OUT, "mock", "templates.js"),
   "(function(){var module={exports:{}},exports=module.exports;\n" + rd(os.path.join(ROOT, "lib", "templates.js")) + "\nwindow.QAT=module.exports;})();")
shutil.copy(os.path.join(DEV, "mock.js"), os.path.join(OUT, "mock", "mock.js"))
wr(os.path.join(OUT, "_headers"), "/*\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex\n")
print("Da tao", OUT)
