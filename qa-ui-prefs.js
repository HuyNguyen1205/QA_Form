/* cổng iLD — Tuỳ chỉnh giao diện theo từng người dùng (dùng chung cho mọi tab QA).
   Bản gốc: QA/_portal_kit/qa-ui-prefs.js (+ qa-ui-client.js). Sửa ở đây rồi chép sang thư mục gốc của mọi app.
   - Bảng qa_ui_prefs (username, prefs, updated_at) trong schema của tab. Quyền Xem vẫn được lưu giao diện của CHÍNH MÌNH
     (không phải dữ liệu nghiệp vụ).
   - inject(html): chèn vào <head> script __ui/boot.js (áp theme trước khi vẽ trang, theo đúng người đang đăng nhập)
     và __ui/qa-ui.js (nút + bảng "Tuỳ chỉnh giao diện").
   - handle(req, res, username, path) xử lý GET __ui/boot.js · GET __ui/qa-ui.js · GET/POST __ui/prefs; trả true nếu đã xử lý.
   Khởi tạo: const UI = require("./qa-ui-prefs")({ query: (sql, params) => rows, app: "<slug>", base: "/qa/<slug>" }); */
"use strict";
const fs = require("fs"), path = require("path");
const PGE = require("./pg-err");   // cổng iLD (27/10/2026): mã lỗi CSDL trong phản hồi 500

const PALETTES = ["coffee", "green", "blue", "moss", "slate"];
const ENUMS = { palette: PALETTES, appearance: ["light", "dark", "system"], contrast: ["standard", "high"], emphasis: ["light", "standard", "bold"], header: ["compact", "full"], menuView: ["grid", "pentagon"] };
const DEFAULTS = { palette: "coffee", appearance: "light", contrast: "standard", emphasis: "standard", header: "compact", menuView: "grid", pins: [], bg: "", t: 0 };

function clean(p) {
  const out = Object.assign({}, DEFAULTS);
  if (!p || typeof p !== "object") return out;
  for (const k of Object.keys(ENUMS)) if (ENUMS[k].includes(p[k])) out[k] = p[k];
  if (typeof p.bg === "string" && /^#[0-9a-fA-F]{6}$/.test(p.bg)) out.bg = p.bg.toUpperCase();
  out.pins = Array.isArray(p.pins) ? p.pins.filter(x => typeof x === "string" && x.length > 0 && x.length <= 80).slice(0, 24) : [];   // QA Workspace: công cụ đã ghim
  const t = Number(p.t); if (Number.isFinite(t) && t > 0) out.t = Math.min(Math.floor(t), Date.now() + 60000);
  return out;
}

module.exports = function qaUiPrefs(opts) {
  const query = opts && opts.query;
  const app = String((opts && opts.app) || "").toLowerCase();
  const base = String((opts && opts.base) || "").replace(/\/+$/, "");
  const mem = new Map();                                    // dự phòng khi không có CSDL (máy phát triển)
  let clientJs = null;

  async function init() {
    if (!query) return;
    await query("CREATE TABLE IF NOT EXISTS qa_ui_prefs (username text PRIMARY KEY, prefs jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())");
  }
  async function get(username) {
    try {
      if (query) { const r = await query("SELECT prefs FROM qa_ui_prefs WHERE username=$1", [username]); if (r && r[0]) return clean(r[0].prefs); }
    } catch (e) { console.error("qa_ui_prefs:", e.message); }
    return mem.has(username) ? mem.get(username) : null;
  }
  async function put(username, prefs) {
    const p = clean(prefs);
    if (!p.t) return (await get(username)) || p;               // chưa phải lựa chọn thật của người dùng (mặc định) → không lưu
    if (!query) { mem.set(username, p); return p; }
    await query(`INSERT INTO qa_ui_prefs (username, prefs, updated_at) VALUES ($1, $2::jsonb, now())
      ON CONFLICT (username) DO UPDATE SET prefs = EXCLUDED.prefs, updated_at = now()
      WHERE (qa_ui_prefs.prefs->>'t')::bigint IS NULL OR (qa_ui_prefs.prefs->>'t')::bigint <= $3`, [username, JSON.stringify(p), p.t]);
    return (await get(username)) || p;
  }

  /* Phiên bản theo nội dung file → trình duyệt không dùng bản CSS/JS cũ trong cache (tĩnh được cache 1 giờ). */
  function ver(file) { try { return require("crypto").createHash("md5").update(fs.readFileSync(file)).digest("hex").slice(0, 10); } catch (e) { return "0"; } }
  function inject(html) {
    let tags = '<script src="' + base + '/__ui/boot.js"></script><script src="' + base + '/__ui/qa-ui.js?v=' + ver(path.join(__dirname, "qa-ui-client.js")) + '" defer></script>';
    const cssV = ver(path.join(__dirname, "public", "qa-theme.css"));
    const dark = path.join(__dirname, "public", "qa-dark.css");      // lớp tối tự sinh (build-dark.js) cho app chưa có chế độ tối riêng
    if (fs.existsSync(dark)) tags += '<link rel="stylesheet" href="qa-dark.css?v=' + ver(dark) + '">';
    return html.replace(/<head>/i, m => m + tags)           // <head> ĐẦU TIÊN (thư viện nhúng có thể chứa chuỗi <head>)
      .replace(/qa-theme\.css\?v=[\w.-]*/g, () => "qa-theme.css?v=" + cssV);
  }

  function send(res, code, type, body) {
    const b = Buffer.from(body);
    res.writeHead(code, { "content-type": type, "cache-control": "no-store", "content-length": b.length });
    res.end(b);
  }
  function readJson(req) {
    return new Promise((resolve, reject) => {
      const parts = []; let n = 0;
      req.on("data", d => { n += d.length; if (n > 4096) { reject(Object.assign(new Error("Quá lớn"), { status: 413 })); req.destroy(); } else parts.push(d); });
      req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(parts).toString("utf8") || "{}")); } catch (e) { reject(Object.assign(new Error("JSON không hợp lệ"), { status: 400 })); } });
      req.on("error", reject);
    });
  }

  async function handle(req, res, username, p) {
    const i = String(p || "").indexOf("/__ui/");
    if (i < 0) return false;
    const route = p.slice(i + 6);
    const user = String(username || "").trim().toLowerCase();
    try {
      if (req.method === "GET" && route === "boot.js") {
        const saved = user ? await get(user) : null;
        const js = "window.QA_UI_BOOT=" + JSON.stringify({ user, app, base, saved, defaults: DEFAULTS }).replace(/</g, "\\u003c") + ";\n" + BOOT;
        send(res, 200, "text/javascript; charset=utf-8", js); return true;
      }
      if (req.method === "GET" && route === "qa-ui.js") {
        if (!clientJs) clientJs = fs.readFileSync(path.join(__dirname, "qa-ui-client.js"), "utf8");
        send(res, 200, "text/javascript; charset=utf-8", clientJs); return true;
      }
      if (route === "prefs") {
        if (!user) { send(res, 403, "application/json; charset=utf-8", '{"error":"Thiếu thông tin tài khoản"}'); return true; }
        if (req.method === "GET") { send(res, 200, "application/json; charset=utf-8", JSON.stringify({ prefs: await get(user) })); return true; }
        if (req.method === "POST") {
          if (req.headers["sec-fetch-site"] && !["same-origin", "none"].includes(req.headers["sec-fetch-site"])) { send(res, 403, "application/json; charset=utf-8", '{"error":"Yêu cầu từ trang khác bị từ chối"}'); return true; }
          const body = await readJson(req);
          send(res, 200, "application/json; charset=utf-8", JSON.stringify({ prefs: await put(user, body && body.prefs) })); return true;
        }
      }
      send(res, 404, "application/json; charset=utf-8", '{"error":"Không có chức năng này"}'); return true;
    } catch (e) {
      if (!e.status) console.error(new Date().toISOString(), "qa-ui", req.method, p, e.message + PGE.tag(e));
      if (!res.headersSent) send(res, e.status || 500, "application/json; charset=utf-8", JSON.stringify(e.status ? { error: e.message } : PGE.body(e, "Lỗi máy chủ")));
      return true;
    }
  }

  return { init, inject, handle, clean };
};

/* Chạy đồng bộ ở đầu <head>: chọn cấu hình mới nhất (máy chủ hoặc lựa chọn gần nhất của chính người này trên trình duyệt này,
   ở bất kỳ tab QA nào), đặt thuộc tính lên <html>, và ghi key cũ của MoC / Sensory / Startup để module theme riêng của các app
   đó đọc ra cùng một cấu hình. Lỗi localStorage không làm hỏng trang. */
const BOOT = `window.__qaApplyBg=function(r,bg,sc){
  var ps=['--qa-page','--qa-surface-soft','--qa-border-soft','--qa-soft'];
  if(sc!=='light'||!/^#[0-9a-fA-F]{6}$/.test(bg||'')){for(var i=0;i<ps.length;i++)r.style.removeProperty(ps[i]);return;}
  function c(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];}
  function mix(a,b,t){var x=c(a),y=c(b),o='#';for(var k=0;k<3;k++){var v=Math.round(x[k]+(y[k]-x[k])*t).toString(16);o+=v.length<2?'0'+v:v;}return o;}
  r.style.setProperty('--qa-page',bg);r.style.setProperty('--qa-surface-soft',mix(bg,'#2A2018',.05));
  r.style.setProperty('--qa-border-soft',mix(bg,'#2A2018',.15));r.style.setProperty('--qa-soft',mix(bg,'#2A2018',.08));
};
(function(){
  var B=window.QA_UI_BOOT||{},D=B.defaults||{},S=B.saved,L=null,K='qa-ui-last:'+(B.user||'');
  try{L=JSON.parse(localStorage.getItem(K)||'null');}catch(e){}
  var P=S||L||D;
  if(S&&L&&(L.t||0)>(S.t||0))P=L;
  var cfg={palette:P.palette||D.palette,appearance:P.appearance||D.appearance,contrast:P.contrast||D.contrast,emphasis:P.emphasis||D.emphasis,header:P.header||D.header,menuView:P.menuView||D.menuView,pins:Array.isArray(P.pins)?P.pins:[],bg:P.bg||'',t:P.t||0};
  B.prefs=cfg;B.pending=!!(L&&(L.t||0)>0&&(!S||(L.t||0)>(S.t||0)));
  window.QA_UI_BOOT=B;
  var dark=cfg.appearance==='dark'||(cfg.appearance==='system'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
  var r=document.documentElement,sc=dark?'dark':'light';
  r.setAttribute('data-qa-app',B.app||'');r.setAttribute('data-qa-palette',cfg.palette);
  var emb=false;try{emb=window.self!==window.top;}catch(e){emb=true;}
  B.embedded=emb;if(emb)r.setAttribute('data-qa-embed','');
  if(emb&&cfg.header!=='full')r.setAttribute('data-qa-compact','');
  r.setAttribute('data-ild-appearance',sc);r.setAttribute('data-ild-scheme',sc);
  r.setAttribute('data-ild-contrast',cfg.contrast);r.setAttribute('data-ild-emphasis',cfg.emphasis);
  window.__qaApplyBg(r,cfg.bg,sc);
  try{
    if(cfg.t>0)localStorage.setItem(K,JSON.stringify(cfg));
    localStorage.setItem('ild-crafted-appearance-v1',JSON.stringify({v:1,mode:cfg.appearance,appearance:cfg.appearance,contrast:cfg.contrast,emphasis:cfg.emphasis,bg:cfg.bg}));
    localStorage.setItem('ild_startup_checklist_theme_v1',JSON.stringify({appearance:cfg.appearance,contrast:cfg.contrast,emphasis:cfg.emphasis}));
  }catch(e){}
})();
`;
