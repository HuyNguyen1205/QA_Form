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
# Giu duoi .html tren link (Pages mac dinh bo .html) - xem _dev/_worker.js
shutil.copy(os.path.join(DEV, "_worker.js"), os.path.join(OUT, "_worker.js"))

# Trang phong ban kieu portal -> site/portal/ (https://qa-form.pages.dev/portal/)
# Ban web: tab QA Form = chinh trang nay (thu muc goc), tab Mau luu = https://fgs-mau-luu.pages.dev (du lieu dung chung).
PORTAL = os.path.join(DEV, "portal")
if os.path.isdir(PORTAL):
    P = os.path.join(OUT, "portal")
    os.makedirs(os.path.join(P, "assets"), exist_ok=True)
    for f in ("index.html", "portal.css"):
        shutil.copy(os.path.join(PORTAL, f), os.path.join(P, f))
    shutil.copy(os.path.join(PUB, "img", "ild-logo.png"), os.path.join(P, "assets", "ild-logo.png"))
    js = rd(os.path.join(PORTAL, "portal.js"))
    js = js.replace('src: "apps/qa-form/index.html"', 'src: "../index.html"').replace('src: "apps/mau-luu/index.html"', 'src: "https://fgs-mau-luu.pages.dev/index.html"')
    assert '"../index.html"' in js and "fgs-mau-luu.pages.dev" in js, "portal.js: khong thay danh sach TABS de doi duong dan"
    wr(os.path.join(P, "portal.js"), js)
print("Da tao", OUT)
