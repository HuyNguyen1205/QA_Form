"""Gop ban HTML TINH cua QA Form (site/) thanh 1 file HTML doc lap -> QA-Form-1file.html
   python _dev/build.py          (tao site/ truoc)
   python _dev/build_single.py
   File ket qua: mo truc tiep bang trinh duyet (file://) hoac dat len bat ky web tinh nao.
   Khong may chu, khong CSDL: phieu luu localStorage cua trinh duyet (key "qaf_mock")."""
import base64, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
OUT = os.path.join(ROOT, "QA-Form-1file.html")


def rd(rel):
    with open(os.path.join(SITE, rel), encoding="utf-8") as f:
        return f.read()


logo = "data:image/png;base64," + base64.b64encode(open(os.path.join(SITE, "img", "ild-logo.png"), "rb").read()).decode()


def js(rel):
    s = rd(rel).replace('"img/ild-logo.png"', '"' + logo + '"')
    return s.replace("</script", "<\\/script")          # khong de dong the script giua chung


html = rd("index.html")


# "defer" chi co tac dung voi file ngoai: script nhung co defer duoc dat cuoi body (giu dung thu tu chay)
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">',
              lambda m: "<style>\n" + rd(m.group(1).split("?")[0]).replace("</style", "<\\/style") + "\n</style>", html)
order = []
for m in re.finditer(r'<script src="([^"]+)"( defer)?></script>', html):
    order.append((m.group(1).split("?")[0], bool(m.group(2))))
html = re.sub(r'\s*<script src="[^"]+"( defer)?></script>', "", html)

head_js = "".join("<script>/* " + s + " */\n" + js(s) + "\n</script>\n" for s, d in order if not d)
body_js = "".join("<script>/* " + s + " */\n" + js(s) + "\n</script>\n" for s, d in order if d)
html = html.replace("</head>", head_js + "</head>", 1).replace("</body>", body_js + "</body>", 1)
html = html.replace("[GIẢ LẬP] ", "", 1)

with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write(html)
print("Da tao", OUT, round(len(html.encode("utf-8")) / 1024), "KB; script:", [s for s, _ in order])
