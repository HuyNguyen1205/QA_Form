"""Dung BO HTML giong trang phong ban QA tren portal -> thu muc QA-Portal-HTML/
   python _dev/build_portal.py
   QA-Portal-HTML/
     index.html, portal.css, portal.js   trang phong ban: thanh tren cung + hang tab + iframe (+ Quan ly tab)
     assets/ild-logo.png
     apps/qa-form/index.html             QA Form 1 file (tu public/ + lib/templates.js, API gia lap luu localStorage)
     apps/mau-luu/index.html             Quan ly mau luu (Quan-ly-mau-luu.html)
   Mo index.html bang trinh duyet (nhap dup) hoac dat ca thu muc len web tinh bat ky."""
import os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEV = os.path.join(ROOT, "_dev")
OUT = os.path.join(ROOT, "QA-Portal-HTML")

for s in ("build.py", "build_single.py"):                       # site/ -> QA-Form-1file.html (luon lay code moi nhat)
    subprocess.run([sys.executable, os.path.join(DEV, s)], check=True)

if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(os.path.join(OUT, "assets"))
for f in ("index.html", "portal.css", "portal.js"):
    shutil.copy(os.path.join(DEV, "portal", f), os.path.join(OUT, f))
shutil.copy(os.path.join(ROOT, "public", "img", "ild-logo.png"), os.path.join(OUT, "assets", "ild-logo.png"))


def app(slug, src):
    d = os.path.join(OUT, "apps", slug); os.makedirs(d)
    shutil.copy(src, os.path.join(d, "index.html"))


app("qa-form", os.path.join(ROOT, "QA-Form-1file.html"))
app("mau-luu", os.path.join(ROOT, "Quan-ly-mau-luu.html"))
n = sum(len(fs) for _, _, fs in os.walk(OUT))
print("Da tao", OUT, "-", n, "file")
