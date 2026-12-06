/* cổng iLD — Bảng "Tuỳ chỉnh giao diện" dùng chung cho các tab QA (mẫu theo MoC Management).
   Bản gốc: QA/_portal_kit/qa-ui-client.js — máy chủ phát ở __ui/qa-ui.js (xem qa-ui-prefs.js).
   Cấu hình lưu theo từng người dùng trên máy chủ của tab (POST __ui/prefs) + bản gần nhất trên trình duyệt
   (localStorage "qa-ui-last:<user>", dùng chung cho mọi tab QA cùng trình duyệt). Không đụng dữ liệu nghiệp vụ. */
(function () {
  "use strict";
  if (window.__qaUiLoaded) return; window.__qaUiLoaded = true;
  var B = window.QA_UI_BOOT || {}, root = document.documentElement;
  var D = B.defaults || { palette: "coffee", appearance: "light", contrast: "standard", emphasis: "standard", header: "compact", bg: "" };
  var cur = Object.assign({}, D, B.prefs || {});
  var API = (B.base || window.APP_BASE || ".") + "/__ui/prefs";
  var LAST = "qa-ui-last:" + (B.user || "");

  var PALETTES = [
    { v: "coffee", label: "Cà phê", desc: "Nâu rang, điểm caramel", dots: ["#3A2418", "#C8792E", "#F6F3EE"] },
    { v: "green", label: "Xanh lá tươi", desc: "Tươi mát, năng động", dots: ["#15803D", "#84CC16", "#F2F8F1"] },
    { v: "blue", label: "Xanh dương", desc: "Rõ ràng, chuyên nghiệp", dots: ["#1D4ED8", "#38BDF8", "#F2F6FC"] },
    { v: "moss", label: "Xanh rêu", desc: "Phòng lab, dịu mắt", dots: ["#1F4A3A", "#B5652F", "#F2F5F2"] },
    { v: "slate", label: "Than chì", desc: "Trung tính, hiện đại", dots: ["#2B303A", "#D19A3E", "#F4F4F1"] }
  ];
  var PRESETS = [
    { id: "standard", label: "Tiêu chuẩn", desc: "Nền sáng, chữ rõ ràng", c: { appearance: "light", contrast: "standard", emphasis: "standard" } },
    { id: "bold", label: "Đậm", desc: "Chữ đậm hơn, dễ đọc", c: { appearance: "light", contrast: "standard", emphasis: "bold" } },
    { id: "dark", label: "Tối", desc: "Nền tối, dịu mắt ban đêm", c: { appearance: "dark", contrast: "standard", emphasis: "standard" } },
    { id: "contrast", label: "Tương phản cao", desc: "Độ tương phản tối đa", c: { appearance: "light", contrast: "high", emphasis: "bold" } }
  ];
  var GROUPS = {
    appearance: [["light", "Sáng"], ["dark", "Tối"], ["system", "Theo hệ thống"]],
    contrast: [["standard", "Tiêu chuẩn"], ["high", "Cao"]],
    emphasis: [["light", "Nhẹ"], ["standard", "Tiêu chuẩn"], ["bold", "Đậm"]],
    header: [["compact", "Gọn"], ["full", "Đầy đủ"]]
  };
  var BGS = [["", "Theo chủ đề"], ["#F4F5F7", "Xám nhạt"], ["#EEF3F9", "Xanh dương nhạt"], ["#EFF5EE", "Xanh lá nhạt"],
    ["#FAF5DC", "Vàng nhạt"], ["#FAEFEA", "Hồng đào"], ["#F2EFF8", "Tím nhạt"]];
  /* Nút "Giao diện" sẵn có trong vài app → mở bảng chung thay cho bảng riêng của app. */
  var OWN_BUTTONS = ["ild-theme-open-btn", "ild-theme-open", "ildThemeBtn"];
  /* Chỗ đặt nút theo app (selector vùng chứa, chèn cuối). Không có → nút tròn nổi góc dưới trái. */
  var SLOTS = Object.assign({
    qa_menu: { sel: "#qaWsBar .qaws-actions", before: "#qawsHelpBtn", icon: true },   // QA Workspace bố cục mới (_portal/workspace-v2.html)
    qa_operation_review: { sel: "#topbar", before: "#userChip", icon: true },
    qa_complaint_master: { sel: "header.topbar .topbar-actions", before: "#authBox" },
    qa_rca: { sel: "header.topbar .topbar-actions", before: "#authBox" },
    qa_internal_audit: { sel: ".topbar", before: "#userChip", icon: true },
    qa_shift_report: { sel: ".topbar", before: "#memberPill", icon: true },
    qa_gmp_close_gap: { sel: ".topbar", before: "#userChip", icon: true },
    qa_gmp_score: { sel: ".topbar", before: "#userChip", icon: true },
    qa_daily_gemba: { sel: ".topbar-row", before: "#adminBtn", icon: true },
    qa_stock_control: { sel: "header.topbar .topbar-right", before: ":scope > *" }
  }, window.QA_UI_SLOTS || {});

  function lum(hex) {
    return [1, 3, 5].map(function (i) { var v = parseInt(hex.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
      .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function scheme() { return cur.appearance === "dark" || (cur.appearance === "system" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light"; }

  function apply() {
    var sc = scheme();
    root.setAttribute("data-qa-palette", cur.palette);
    root.setAttribute("data-ild-appearance", sc); root.setAttribute("data-ild-scheme", sc);
    root.setAttribute("data-ild-contrast", cur.contrast); root.setAttribute("data-ild-emphasis", cur.emphasis);
    if (B.embedded && cur.header !== "full") root.setAttribute("data-qa-compact", ""); else root.removeAttribute("data-qa-compact");   // banner gọn khi chạy trong cổng
    if (window.__qaApplyBg) window.__qaApplyBg(root, cur.bg, sc);
    if (typeof window.__ildApplyBg === "function") { try { window.__ildApplyBg(root, cur.bg, sc); } catch (e) {} }   // MoC
    if (document.body && document.body.hasAttribute("data-theme") && document.body.dataset.theme !== sc) document.body.dataset.theme = sc;   // Sensory
  }
  function remember() {
    try {
      localStorage.setItem(LAST, JSON.stringify(cur));
      localStorage.setItem("ild-crafted-appearance-v1", JSON.stringify({ v: 1, mode: cur.appearance, appearance: cur.appearance, contrast: cur.contrast, emphasis: cur.emphasis, bg: cur.bg }));
      localStorage.setItem("ild_startup_checklist_theme_v1", JSON.stringify({ appearance: cur.appearance, contrast: cur.contrast, emphasis: cur.emphasis }));
    } catch (e) { /* lưu cục bộ lỗi → vẫn áp trong phiên */ }
  }
  var saveTimer = null;
  function pushServer() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!B.user) return;
      fetch(API, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefs: cur }) })
        .then(function (r) { setStatus(r.ok ? "Đã lưu cho tài khoản " + B.user : "Chưa lưu được lên máy chủ — vẫn dùng trên máy này"); })
        .catch(function () { setStatus("Chưa lưu được lên máy chủ — vẫn dùng trên máy này"); });
    }, 500);
  }
  function set(patch) {
    for (var k in patch) cur[k] = patch[k];
    cur.t = Date.now();
    apply(); remember(); pushServer(); refresh();
  }

  if (window.matchMedia) {
    var mq = matchMedia("(prefers-color-scheme: dark)");
    var onSys = function () { if (cur.appearance === "system") apply(); };
    if (mq.addEventListener) mq.addEventListener("change", onSys); else if (mq.addListener) mq.addListener(onSys);
  }
  if (B.pending) pushServer();            // lựa chọn mới hơn từ tab QA khác trên trình duyệt này → lưu cho tab này

  /* ---------- Giao diện bảng ---------- */
  var CSS = [
    ".qa-ui-fab{position:fixed;left:14px;bottom:14px;z-index:2147482000;width:40px;height:40px;border-radius:50%;border:1px solid var(--qa-control-border);background:var(--qa-surface);color:var(--qa-primary);box-shadow:var(--qa-shadow);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}",
    ".qa-ui-fab:hover{background:var(--qa-soft)}",
    ".qa-ui-slot-btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:8px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.10);color:inherit;font:inherit;font-size:13px;cursor:pointer;flex:none}",
    ".qa-ui-slot-btn:hover{background:rgba(255,255,255,.2)}",
    ".qa-ui-slot-btn.icon{width:32px;padding:0;justify-content:center;border-radius:50%}",
    "@media (max-width:700px){.qa-ui-slot-btn span{display:none}.qa-ui-slot-btn{width:32px;padding:0;justify-content:center}}",
    ".qa-ui-slot-btn.on-light{border-color:var(--qa-control-border);background:var(--qa-surface);color:var(--qa-ink)}",
    ".qa-ui-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(15,12,10,.45);display:none;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto}",
    ".qa-ui-ov.open{display:flex}",
    ".qa-ui-pn{width:min(520px,100%);background:var(--qa-surface);color:var(--qa-ink);border:1px solid var(--qa-border);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.25);font-family:'Segoe UI',-apple-system,Roboto,Arial,sans-serif;font-size:14px;font-weight:400;text-align:left}",
    ".qa-ui-hd{display:flex;align-items:center;gap:10px;padding:16px 18px 12px;border-bottom:1px solid var(--qa-border-soft)}",
    ".qa-ui-hd h2{margin:0;font-size:18px;font-weight:600;flex:1;color:var(--qa-ink)}",
    ".qa-ui-tag{font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px;background:var(--qa-soft);color:var(--qa-ink)}",
    ".qa-ui-bd{padding:6px 18px 8px;max-height:70vh;overflow:auto}",
    ".qa-ui-gt{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--qa-muted);margin:14px 0 8px}",
    ".qa-ui-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}",
    ".qa-ui-card{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid var(--qa-control-border);background:var(--qa-surface);color:var(--qa-ink);font:inherit;cursor:pointer}",
    ".qa-ui-card:hover{background:var(--qa-surface-soft)}",
    ".qa-ui-card.on{background:var(--qa-soft);border:2px solid var(--qa-primary);padding:9px 11px}",
    ".qa-ui-card b{font-weight:600;font-size:14px}.qa-ui-card small{font-size:12px;color:var(--qa-muted)}",
    ".qa-ui-dots{display:flex;gap:4px;margin-bottom:4px}.qa-ui-dots i{width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,.15);display:block}",
    ".qa-ui-row{display:flex;flex-wrap:wrap;gap:8px}",
    ".qa-ui-opt{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:9px;border:1px solid var(--qa-control-border);background:var(--qa-surface);color:var(--qa-ink);font:inherit;font-size:14px;cursor:pointer}",
    ".qa-ui-opt:hover{background:var(--qa-surface-soft)}",
    ".qa-ui-opt.on{background:var(--qa-soft);border-color:var(--qa-primary);font-weight:600}",
    ".qa-ui-opt[disabled]{opacity:.5;cursor:not-allowed}",
    ".qa-ui-radio{width:14px;height:14px;border-radius:50%;border:2px solid var(--qa-control-border);flex:none;box-sizing:border-box}",
    ".qa-ui-opt.on .qa-ui-radio{border:4px solid var(--qa-primary)}",
    ".qa-ui-sw{width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,.18);flex:none}",
    ".qa-ui-opt input[type=color]{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}",
    ".qa-ui-note{font-size:12px;color:var(--qa-muted);margin-top:6px;min-height:16px}",
    ".qa-ui-ft{display:flex;align-items:center;gap:8px;padding:12px 18px;border-top:1px solid var(--qa-border-soft)}",
    ".qa-ui-ft .st{flex:1;font-size:12px;color:var(--qa-muted)}",
    ".qa-ui-btn{height:34px;padding:0 14px;border-radius:8px;border:1px solid var(--qa-control-border);background:var(--qa-surface);color:var(--qa-ink);font:inherit;font-size:14px;cursor:pointer}",
    ".qa-ui-btn.pri{background:var(--qa-primary);border-color:var(--qa-primary);color:var(--qa-on-primary,#fff);font-weight:600}",
    ".qa-ui-pn button:focus-visible,.qa-ui-fab:focus-visible,.qa-ui-slot-btn:focus-visible{outline:2px solid #2563EB;outline-offset:2px}",
    "@media print{.qa-ui-fab,.qa-ui-ov,.qa-ui-slot-btn{display:none!important}}"
  ].join("\n");
  var ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c.9 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-7.9-9-7.9z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/></svg>';

  var ov, pn, statusEl, tagEl, noteEl, lastFocus;
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function setStatus(t) { if (statusEl) statusEl.textContent = t; }

  function build() {
    if (ov) return;
    var st = h("style"); st.textContent = CSS; document.head.appendChild(st);
    ov = h("div", "qa-ui-ov"); ov.setAttribute("aria-hidden", "true");
    pn = h("div", "qa-ui-pn"); pn.setAttribute("role", "dialog"); pn.setAttribute("aria-modal", "true"); pn.setAttribute("aria-labelledby", "qa-ui-title");
    var hd = h("div", "qa-ui-hd", '<h2 id="qa-ui-title">Tuỳ chỉnh giao diện</h2>'); tagEl = h("span", "qa-ui-tag"); hd.appendChild(tagEl);
    var bd = h("div", "qa-ui-bd");
    bd.appendChild(h("div", "qa-ui-gt", "Chủ đề màu"));
    var pg = h("div", "qa-ui-grid"); pg.setAttribute("data-g", "palette");
    PALETTES.forEach(function (p) {
      var b = h("button", "qa-ui-card", '<span class="qa-ui-dots">' + p.dots.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + "</span><b>" + esc(p.label) + "</b><small>" + esc(p.desc) + "</small>");
      b.type = "button"; b.setAttribute("data-v", p.v); b.onclick = function () { set({ palette: p.v }); }; pg.appendChild(b);
    });
    bd.appendChild(pg);
    bd.appendChild(h("div", "qa-ui-gt", "Cấu hình dựng sẵn"));
    var prg = h("div", "qa-ui-grid"); prg.setAttribute("data-g", "preset");
    PRESETS.forEach(function (p) {
      var b = h("button", "qa-ui-card", "<b>" + esc(p.label) + "</b><small>" + esc(p.desc) + "</small>");
      b.type = "button"; b.setAttribute("data-v", p.id); b.onclick = function () { set(p.c); }; prg.appendChild(b);
    });
    bd.appendChild(prg);
    [["header", "Thanh tiêu đề của app"], ["appearance", "Chế độ hiển thị"], ["bg", "Màu nền"], ["contrast", "Độ tương phản"], ["emphasis", "Độ đậm"]].forEach(function (g) {
      bd.appendChild(h("div", "qa-ui-gt", g[1]));
      var row = h("div", "qa-ui-row"); row.setAttribute("data-g", g[0]); row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", g[1]);
      if (g[0] === "bg") {
        BGS.forEach(function (o) {
          var b = h("button", "qa-ui-opt", '<span class="qa-ui-sw" style="background:' + (o[0] || "var(--qa-page)") + '"></span>' + esc(o[1]));
          b.type = "button"; b.setAttribute("data-v", o[0]); b.onclick = function () { noteEl.textContent = ""; set({ bg: o[0] }); }; row.appendChild(b);
        });
        var cb = h("label", "qa-ui-opt", '<span class="qa-ui-sw" style="background:conic-gradient(#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f87171)"></span>Màu khác…');
        cb.setAttribute("data-v", "custom"); cb.style.position = "relative";
        var pick = h("input"); pick.type = "color"; pick.setAttribute("aria-label", "Chọn màu nền khác"); cb.appendChild(pick);
        pick.addEventListener("input", function () {
          var v = pick.value.toUpperCase();
          if (lum(v) < 0.65) { noteEl.textContent = "Màu này quá đậm nên chữ sẽ khó đọc — hãy chọn màu nhạt hơn, hoặc dùng chế độ Tối."; return; }
          noteEl.textContent = ""; set({ bg: v });
        });
        row.appendChild(cb); bd.appendChild(row);
        noteEl = h("div", "qa-ui-note"); bd.appendChild(noteEl);
        return;
      }
      GROUPS[g[0]].forEach(function (o) {
        var b = h("button", "qa-ui-opt", '<span class="qa-ui-radio"></span>' + esc(o[1]));
        b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("data-v", o[0]);
        b.onclick = function () { var x = {}; x[g[0]] = o[0]; set(x); }; row.appendChild(b);
      });
      bd.appendChild(row);
      if (g[0] === "header") bd.appendChild(h("div", "qa-ui-note", B.embedded
        ? "Gọn: ẩn logo và dòng chữ trùng với banner của cổng, thu thấp thanh tiêu đề."
        : "Chỉ áp dụng khi app mở bên trong cổng iLD (trang hiện tại đang mở trực tiếp)."));
    });
    var ft = h("div", "qa-ui-ft");
    var rs = h("button", "qa-ui-btn", "Khôi phục mặc định"); rs.type = "button";
    rs.onclick = function () { noteEl.textContent = ""; set({ palette: D.palette, appearance: D.appearance, contrast: D.contrast, emphasis: D.emphasis, header: D.header, bg: "" }); };
    statusEl = h("span", "st", B.user ? "Lưu riêng cho tài khoản " + esc(B.user) : "");
    var cl = h("button", "qa-ui-btn pri", "Đóng"); cl.type = "button"; cl.onclick = close;
    ft.appendChild(rs); ft.appendChild(statusEl); ft.appendChild(cl);
    pn.appendChild(hd); pn.appendChild(bd); pn.appendChild(ft); ov.appendChild(pn); document.body.appendChild(ov);
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
    pn.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key === "Tab") {
        var f = pn.querySelectorAll("button:not([disabled]), input:not([disabled])"); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  function mark(g, v) {
    var items = pn.querySelectorAll('[data-g="' + g + '"] [data-v]');
    for (var i = 0; i < items.length; i++) {
      var on = items[i].getAttribute("data-v") === v;
      items[i].classList.toggle("on", on);
      if (items[i].getAttribute("role") === "radio") items[i].setAttribute("aria-checked", on ? "true" : "false");
      else if (items[i].tagName === "BUTTON") items[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function refresh() {
    if (!pn) return;
    mark("palette", cur.palette); mark("appearance", cur.appearance); mark("contrast", cur.contrast); mark("emphasis", cur.emphasis); mark("header", cur.header);
    var pid = ""; PRESETS.forEach(function (p) { if (p.c.appearance === cur.appearance && p.c.contrast === cur.contrast && p.c.emphasis === cur.emphasis) pid = p.id; });
    mark("preset", pid);
    var isPreset = BGS.some(function (o) { return o[0] === cur.bg; });
    mark("bg", isPreset ? cur.bg : "custom");
    var dark = scheme() !== "light", bgs = pn.querySelectorAll('[data-g="bg"] [data-v]');
    for (var i = 0; i < bgs.length; i++) { if (bgs[i].tagName === "BUTTON") bgs[i].disabled = dark; }
    var pick = pn.querySelector('[data-g="bg"] input[type=color]'); pick.disabled = dark; pick.value = cur.bg || "#F6F3EE";
    if (!isPreset && cur.bg) pn.querySelector('[data-v="custom"] .qa-ui-sw').style.background = cur.bg;
    if (dark) noteEl.textContent = "Màu nền chỉ áp dụng ở chế độ Sáng — chế độ Tối dùng nền tối riêng.";
    else if (noteEl.textContent.indexOf("chế độ Sáng") >= 0) noteEl.textContent = "";
    var pal = PALETTES.filter(function (p) { return p.v === cur.palette; })[0];
    var pre = PRESETS.filter(function (p) { return p.id === pid; })[0];
    tagEl.textContent = (pal ? pal.label : "") + " · " + (pre ? pre.label : "Tuỳ chỉnh");
  }
  function open() {
    build(); refresh();
    lastFocus = document.activeElement;
    ov.classList.add("open"); ov.setAttribute("aria-hidden", "false");
    var f = pn.querySelector(".qa-ui-card.on") || pn.querySelector("button"); if (f) f.focus();
  }
  function close() {
    if (!ov) return;
    ov.classList.remove("open"); ov.setAttribute("aria-hidden", "true");
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }
  window.QA_UI = { open: open, close: close, get: function () { return Object.assign({}, cur); }, set: set };

  function mount() {
    apply();
    var own = OWN_BUTTONS.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (own.length) {
      own.forEach(function (b) {
        b.addEventListener("click", function (e) { e.preventDefault(); e.stopImmediatePropagation(); open(); }, true);
        b.style.display = ""; b.hidden = false;
      });
      build();
      return;
    }
    build();
    var slot = SLOTS[B.app], host = null;
    if (slot) { try { host = document.querySelector(slot.sel); } catch (e) {} }
    if (host) {
      var sb = h("button", "qa-ui-slot-btn" + (slot.light ? " on-light" : "") + (slot.icon ? " icon" : ""), ICON + (slot.icon ? "" : "<span>Giao diện</span>"));
      sb.type = "button"; sb.title = "Tuỳ chỉnh giao diện"; sb.setAttribute("aria-label", "Tuỳ chỉnh giao diện"); sb.setAttribute("aria-haspopup", "dialog");
      sb.onclick = open;
      var ref = null; if (slot.before) { try { ref = host.querySelector(slot.before); } catch (e) {} }
      if (ref) ref.parentNode.insertBefore(sb, ref); else host.appendChild(sb);
      return;
    }
    var fab = h("button", "qa-ui-fab", ICON);
    fab.type = "button"; fab.title = "Tuỳ chỉnh giao diện"; fab.setAttribute("aria-label", "Tuỳ chỉnh giao diện"); fab.setAttribute("aria-haspopup", "dialog");
    fab.onclick = open; document.body.appendChild(fab);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();

/* ===== cổng iLD — Hàng tab thống nhất (Giai đoạn 2, 21/10/2026) =====
   Không sửa mã nghiệp vụ của app: nút tab GỐC giữ nguyên chỗ (app vẫn tự ẩn/hiện/sắp xếp/đổi số huy hiệu như cũ),
   tab ít dùng chỉ bị ẩn (class qa-tab-moved) và có mục tương ứng trong menu "Quản trị ▾" — bấm mục = bấm hộ nút gốc.
   Hướng dẫn chuyển thành nút "?" trên banner. Icon emoji → icon nét mảnh; vài tên tab được thống nhất (chỉ phần chữ hiển thị).
   Cấu hình theo app ở TABS. Kiểu dáng (Giai đoạn 1) nằm trong qa-theme.css, khối "Hàng tab thống nhất". */
(function () {
  "use strict";
  var B = window.QA_UI_BOOT || {};
  var P = {
    home: "M5 12H3l9-9 9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6h6v6",
    chart: "M4 20h16M7 16v-6M12 16V5M17 16v-4",
    list: "M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01",
    check: "M9 11l3 3 8-8M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9",
    ok: "M9 12l2 2 4-4M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18z",
    calendar: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16 3v4M8 3v4M4 11h16",
    flask: "M9 3h6M10 3v6L5 18a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3L14 9V3M7.5 14h9",
    users: "M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
    settings: "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1",
    book: "M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6v13M12 6v13M21 6v13",
    help: "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 17v.01M12 13.5a1.5 1.5 0 0 1 1-1.5a2.6 2.6 0 1 0-3-4",
    refresh: "M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4M4 13a8.1 8.1 0 0 0 15.5 2M20 19v-4h-4",
    clock: "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 7v5l3 3",
    mail: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l9 6 9-6",
    tool: "M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8z",
    edit: "M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4M13.5 6.5l4 4",
    database: "M4 6a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 6v6a8 3 0 0 0 16 0V6M4 12v6a8 3 0 0 0 16 0v-6",
    box: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5",
    plus: "M12 5v14M5 12h14",
    minus: "M5 12h14",
    clipboard: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 3h6v4H9zM9 12h6M9 16h6",
    alert: "M12 9v4M12 17v.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
    archive: "M3 4h18v4H3zM5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4",
    search: "M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6",
    camera: "M5 7h1a2 2 0 0 0 2-2a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M9 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
    star: "M12 17.8l-6.2 3.2 1.2-6.9-5-4.9 6.9-1L12 2l3.1 6.2 6.9 1-5 4.9 1.2 6.9z",
    file: "M14 3v4a1 1 0 0 0 1 1h4M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2zM9 13h6M9 17h6",
    briefcase: "M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18",
    coffee: "M3 14c.8 4 3 6 7 6s6.2-2 7-6zM17 14h1a3 3 0 0 1 0 6h-1M8 3c0 1-1 1.5-1 3s1 2 1 3M12 3c0 1-1 1.5-1 3s1 2 1 3",
    target: "M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0",
    link: "M9 15l6-6M11 6l.5-.5a5 5 0 0 1 7 7l-.5.5M13 18l-.4.5a5 5 0 0 1-7-7l.4-.5",
    sliders: "M4 6h8M16 6h4M4 12h2M10 12h10M4 18h11M19 18h1M14 4v4M8 10v4M17 16v4",
    receipt: "M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-3-2-2 2-2-2-2 2-2-2-3 2M9 7h6M9 11h6M9 15h4",
    meeting: "M3 4h18M4 4v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4M12 16v4M9 20h6M8 12l3-3 2 2 3-3",
    eye: "M10 12a2 2 0 1 0 4 0a2 2 0 0 0-4 0M21 12c-2.4 4-5.4 6-9 6s-6.6-2-9-6c2.4-4 5.4-6 9-6s6.6 2 9 6",
    layers: "M12 4L4 8l8 4 8-4-8-4M4 12l8 4 8-4M4 16l8 4 8-4",
    idcard: "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 8h2M15 12h2M7 16h10",
    swap: "M7 10h14l-4-4M17 14H3l4 4",
    tag: "M7.5 7.5h.01M3 6v5.2a2 2 0 0 0 .6 1.4l8.8 8.8a2 2 0 0 0 2.8 0l5.2-5.2a2 2 0 0 0 0-2.8L11.6 3.6A2 2 0 0 0 10.2 3H6a3 3 0 0 0-3 3z",
    admin: "M4 6h16M4 12h16M4 18h16"
  };
  function svg(name) { return '<svg class="qa-ti" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (P[name] || P.list) + '"/></svg>'; }

  var TABS = {
    qa_operation_review: { bar: "#tabbar", item: ".tab-btn", admin: ["settings"], guide: ["guide"], rename: { settings: "Đồng bộ & Cài đặt" },
      icons: { agenda: "meeting", actionplan: "check", dorkpi: "chart", prodplan: "calendar", trialmoc: "flask", clientvisit: "briefcase", attendant: "users", settings: "settings" } },
    qa_moc: { bar: "#sidebar nav", item: ".nav-item", attr: "view", admin: ["users", "settings"], guide: ["guide"], order: ["dashboard", "masterlist", "actionplan", "meeting"], rename: { dashboard: "Tổng quan" },
      icons: { dashboard: "home", masterlist: "list", actionplan: "check", meeting: "meeting", users: "users", settings: "settings" } },
    qa_complaint_master: { bar: "nav#tabs", item: ".tab-btn", admin: ["checks", "data", "settings", "guide"], guide: ["guide"],
      icons: { dashboard: "home", master: "list", rca: "target", actions: "check", defects: "tag", checks: "search", data: "database", settings: "settings", guide: "book" } },
    qa_rca: { bar: "nav.tabs", item: ".tab-btn", admin: ["data", "settings", "users"], guide: ["guide"],
      icons: { dashboard: "home", rca: "list", actions: "check", data: "database", settings: "settings", users: "shield" } },
    qa_internal_audit: { bar: "#tabsBar", item: ".tab", admin: ["sync", "settings", "log"], guide: ["guide"],
      rename: { dash: "Tổng quan", report: "Báo cáo", sync: "Đồng bộ", settings: "Cài đặt", log: "Nhật ký" },
      icons: { dash: "home", report: "chart", verlist: "eye", scoring: "edit", approve: "ok", actions: "tool", programme: "calendar", chkedit: "clipboard", master: "idcard", sections: "layers", sync: "refresh", settings: "settings", log: "clock" } },
    qa_sensory: { bar: "nav#sidebar", item: ".nav-item", admin: ["tab-settings", "tab-users"], guide: ["tab-guide"],
      icons: { "tab-scoring": "edit", "tab-setup": "flask", "tab-summary": "chart", "tab-lookup": "search", "tab-submissions": "database", "tab-panellist": "users", "tab-product": "box", "tab-items": "link", "tab-sensory": "coffee", "tab-settings": "settings", "tab-users": "shield" } },
    qa_shift_report: { bar: ".tabs[role=tablist]", item: ".tab", admin: ["datalog", "users", "settings"], guide: ["guide"], rename: { datalog: "Nhật ký nhập liệu" },
      icons: { input: "edit", report: "file", table: "list", itemcodelist: "link", clientlist: "briefcase", specs: "sliders", datalog: "clock", polist: "receipt", users: "shield", settings: "settings" } },
    qa_gmp_close_gap: { bar: "#tabsBar", item: ".tab", admin: ["log", "mail", "sync", "settings", "users"], guide: ["guide", "ownerguide"], rename: { log: "Nhật ký nhập liệu", users: "Người dùng" },
      icons: { dash: "home", action: "tool", add: "edit", confirm: "ok", list: "list", log: "clock", mail: "mail", sync: "refresh", settings: "settings", users: "users" } },
    qa_gmp_score: { bar: "#tabsBar", item: ".tab", admin: ["mail", "sync", "edit", "settings", "users"], guide: ["guide"], rename: { users: "Người dùng", edit: "Chỉnh sửa checklist" },
      icons: { stats: "chart", input: "edit", qa: "clipboard", capa: "tool", approve: "ok", mail: "mail", sync: "refresh", edit: "sliders", settings: "settings", users: "users", history: "clock" } },
    qa_daily_gemba: { bar: ".stickytop > .nav", item: "button", admin: ["checklist", "datalog", "settings", "users"], guide: ["guide"],
      rename: { input: "Chấm điểm", checklist: "Chỉnh sửa checklist", datalog: "Nhật ký nhập liệu", users: "Người dùng" },
      icons: { input: "edit", history: "clock", capa: "tool", stats: "chart", checklist: "sliders", datalog: "clock", settings: "settings", users: "users" } },
    qa_chem_lab: { bar: "#sidebar", item: ".sidebar__item", admin: ["users", "datalog", "settings"], guide: ["guide"], rename: { history: "Lịch sử & Tra cứu", spec: "Spec" },
      icons: { dashboard: "home", form: "edit", history: "search", itemcode: "tag", spec: "sliders", parameters: "list", repeatability: "target", users: "users", datalog: "clock", settings: "settings" } },
    qa_startup_checklist: { bar: ".tabs[role=tablist]", item: ".tab", admin: ["edit", "sync", "datalog", "settings", "users"], guide: ["guide"], rename: { edit: "Chỉnh sửa checklist", datalog: "Nhật ký nhập liệu" },
      icons: { check: "check", highlight: "star", evidence: "camera", history: "clock", retrieve: "search", edit: "sliders", sync: "refresh", datalog: "clock", settings: "settings", users: "users" } },
    qa_stock_control: { bar: "#sidebar .nav-list", item: "a", attr: "href", hideParent: true, admin: ["#/backup", "#/settings", "#"], guide: ["#/guide"],
      icons: { "#/dashboard": "home", "#/inventory": "box", "#/stock-in": "plus", "#/stock-out": "minus", "#/stock-take": "clipboard", "#/master-data": "tag", "#/transactions": "swap", "#/alerts": "alert", "#/reports": "chart", "#/backup": "archive", "#/settings": "settings", "#": "users" } }
  };
  var C = TABS[B.app];
  if (!C) return;
  var EMOJI = /^[\s‍️⃣\p{Extended_Pictographic}\p{Emoji_Presentation}]+/u;

  function keyOf(el) { return C.attr === "href" ? (el.getAttribute("href") || "") : (C.attr ? el.dataset[C.attr] : el.dataset.tab) || ""; }
  function hideEl(el) { return C.hideParent && el.parentElement && el.parentElement.tagName === "LI" ? el.parentElement : el; }
  function labelText(el) {
    var l = el.querySelector(".lbl, .nav-label, .qa-tl");
    if (l) return l.textContent.trim();
    var t = ""; el.childNodes.forEach(function (n) { if (n.nodeType === 3) t += n.textContent; else if (n.tagName === "SPAN" && !/badge|nav-icon|qa-ti|ic\b|icon|ico/i.test(n.className || "")) t += n.textContent; });
    return t.replace(EMOJI, "").trim();
  }
  function badgeOf(el) { return el.querySelector(".tab-badge, .tabBadge, .nav-badge"); }
  /* Icon + tên: chỉ thay phần chữ/emoji; giữ nguyên thẻ huy hiệu và mọi thuộc tính của nút. */
  function decorate(el) {
    if (el.__qaDone) return; el.__qaDone = true;
    var k = keyOf(el), ic = C.icons && C.icons[k], nm = C.rename && C.rename[k];
    var holder = el.querySelector(".ic, .icon, .nav-icon, .ico");
    if (ic) {
      if (holder) holder.innerHTML = svg(ic);
      else {
        var tn = null; for (var i = 0; i < el.childNodes.length; i++) { if (el.childNodes[i].nodeType === 3 && el.childNodes[i].textContent.trim()) { tn = el.childNodes[i]; break; } }
        var sp = document.createElement("span"); sp.className = "qa-tic"; sp.innerHTML = svg(ic);
        if (tn) { tn.textContent = tn.textContent.replace(EMOJI, ""); el.insertBefore(sp, tn); } else el.insertBefore(sp, el.firstChild);
      }
    }
    if (nm) {
      var lb = el.querySelector(".lbl, .nav-label") || (C.attr === "href" ? el.querySelector("span:not(.nav-icon):not(.nav-badge)") : null);
      if (lb) lb.textContent = nm;
      else { for (var j = 0; j < el.childNodes.length; j++) { var n = el.childNodes[j]; if (n.nodeType === 3 && n.textContent.trim()) { n.textContent = " " + nm + " "; break; } } }
    }
  }
  /* App có tự ẩn tab không (quyền/vai trò)? Tạm bỏ class ẩn của mình để đọc trạng thái thật. */
  function appVisible(el) {
    var he = hideEl(el), had = he.classList.contains("qa-tab-moved");
    if (had) he.classList.remove("qa-tab-moved");
    var vis = !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(he).display !== "none";
    if (had) he.classList.add("qa-tab-moved");
    return vis;
  }
  function isActive(el) { return el.classList.contains("active") || el.getAttribute("aria-selected") === "true" || el.classList.contains("is-active"); }

  var bar, trig, menu, qbtn, adminEls = [], guideEls = [];
  function closeMenu() { if (menu) { menu.remove(); menu = null; } if (trig) trig.setAttribute("aria-expanded", "false"); }
  function openMenu(anchor, els, title) {
    closeMenu();
    var vis = els.filter(appVisible); if (!vis.length) return;
    menu = document.createElement("div"); menu.className = "qa-tabmenu"; menu.setAttribute("role", "menu");
    if (title) { var hd = document.createElement("div"); hd.className = "qa-tabmenu-h"; hd.textContent = title; menu.appendChild(hd); }
    vis.forEach(function (el) {
      var k = keyOf(el), it = document.createElement("button"); it.type = "button"; it.className = "qa-tabmenu-i" + (isActive(el) ? " on" : ""); it.setAttribute("role", "menuitem");
      it.innerHTML = svg((C.icons && C.icons[k]) || (C.guide.indexOf(k) >= 0 ? "book" : "list")) + "<span></span>";
      it.querySelector("span").textContent = labelText(el);
      var bd = badgeOf(el); if (bd && bd.textContent.trim()) { var b2 = document.createElement("em"); b2.textContent = bd.textContent.trim(); it.appendChild(b2); }
      it.onclick = function () { closeMenu(); el.click(); };
      menu.appendChild(it);
    });
    document.body.appendChild(menu);
    var r = anchor.getBoundingClientRect(), mw = menu.offsetWidth;
    menu.style.top = Math.round(r.bottom + 4) + "px";
    menu.style.left = Math.round(Math.max(8, Math.min(r.right - mw, window.innerWidth - mw - 8))) + "px";
    var f = menu.querySelector(".qa-tabmenu-i"); if (f) f.focus();
    if (anchor === trig) trig.setAttribute("aria-expanded", "true");
  }
  document.addEventListener("mousedown", function (e) { if (menu && !menu.contains(e.target) && e.target !== trig && e.target !== qbtn && !(trig && trig.contains(e.target)) && !(qbtn && qbtn.contains(e.target))) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu) { closeMenu(); } });
  window.addEventListener("resize", closeMenu);

  function refresh() {
    if (!bar) return;
    /* chỉ ghi khi khác — tránh vòng lặp với MutationObserver */
    var anyVis = adminEls.some(appVisible), act = adminEls.filter(isActive)[0];
    var tw = C.hideParent ? trig.parentElement : trig, disp = anyVis ? "" : "none";
    if (tw.style.display !== disp) tw.style.display = disp;
    if (trig.classList.contains("qa-on") !== !!act) trig.classList.toggle("qa-on", !!act);
    var txt = act ? "Quản trị · " + labelText(act) : "Quản trị", tl = trig.querySelector(".qa-tl");
    if (tl.textContent !== txt) tl.textContent = txt;
    if (tw.parentElement === bar && bar.lastElementChild !== tw) bar.appendChild(tw);   // app tự sắp lại tab (Close GAP) → giữ "Quản trị" ở cuối
    if (qbtn) { var qd = guideEls.some(appVisible) ? "" : "none"; if (qbtn.style.display !== qd) qbtn.style.display = qd; }
  }
  var rt = null, mos = [];
  /* Tab do app thêm muộn (vd. "Người dùng" của bộ phân quyền) → trang trí + dồn vào menu như tab có sẵn */
  function scan() {
    if (!bar) return;
    Array.prototype.slice.call(bar.querySelectorAll(C.item)).forEach(function (el) {
      if (el.__qaDone || el.classList.contains("qa-tab-more") || el.closest(C.bar) !== bar) return;
      decorate(el); var k = keyOf(el);
      if (C.admin.indexOf(k) >= 0 && adminEls.indexOf(el) < 0) { adminEls.push(el); hideEl(el).classList.add("qa-tab-moved"); }
      if (C.guide.indexOf(k) >= 0 && guideEls.indexOf(el) < 0) { guideEls.push(el); hideEl(el).classList.add("qa-tab-moved"); }
    });
  }
  function run() { scan(); refresh(); mos.forEach(function (m) { m.takeRecords(); }); }   // bỏ các thay đổi do chính scan()/refresh() gây ra
  function soon() { clearTimeout(rt); rt = setTimeout(run, 60); }

  function setup() {
    bar = document.querySelector(C.bar); if (!bar) return;
    var items = Array.prototype.slice.call(bar.querySelectorAll(C.item)).filter(function (el) { return keyOf(el) !== undefined && el.closest(C.bar) === bar; });
    if (C.order) C.order.slice().reverse().forEach(function (k) { var el = items.filter(function (x) { return keyOf(x) === k; })[0]; if (el) { var he = hideEl(el); he.parentElement.insertBefore(he, he.parentElement.firstElementChild); } });
    items.forEach(decorate);
    adminEls = items.filter(function (el) { return C.admin.indexOf(keyOf(el)) >= 0; });
    guideEls = items.filter(function (el) { return C.guide.indexOf(keyOf(el)) >= 0; });
    adminEls.concat(guideEls).forEach(function (el) { hideEl(el).classList.add("qa-tab-moved"); });
    document.documentElement.setAttribute("data-qa-tabs", "");
    /* Nút "Quản trị ▾" — cùng kiểu với tab của app */
    var proto = items[0];
    trig = document.createElement(C.hideParent ? "a" : (proto && proto.tagName === "DIV" ? "div" : "button"));
    if (trig.tagName === "BUTTON") trig.type = "button"; else { trig.setAttribute("role", "button"); trig.tabIndex = 0; }
    if (C.hideParent) trig.href = "javascript:void 0";
    trig.className = (proto ? proto.className.replace(/\b(active|on|is-active|adminTab|admin-only|guestHideTab)\b/g, "") : "") + " qa-tab-more";
    trig.setAttribute("aria-haspopup", "menu"); trig.setAttribute("aria-expanded", "false");
    trig.innerHTML = '<span class="qa-tic">' + svg("settings") + '</span><span class="qa-tl">Quản trị</span><span class="qa-caret" aria-hidden="true">▾</span>';
    var tw = trig; if (C.hideParent) { tw = document.createElement("li"); tw.appendChild(trig); }
    bar.appendChild(tw);
    var toggle = function (e) { e.preventDefault(); e.stopPropagation(); if (menu && trig.getAttribute("aria-expanded") === "true") closeMenu(); else openMenu(trig, adminEls, "Quản trị"); };
    trig.addEventListener("click", toggle);
    trig.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") toggle(e); });
    /* Nút "?" Hướng dẫn cạnh nút Giao diện */
    if (guideEls.length) {
      var anchor = document.querySelector(".qa-ui-slot-btn, #ild-theme-open-btn, #ild-theme-open, #ildThemeBtn");
      qbtn = document.createElement("button"); qbtn.type = "button"; qbtn.className = "qa-ui-slot-btn icon qa-help-btn"; qbtn.title = "Hướng dẫn sử dụng"; qbtn.setAttribute("aria-label", "Hướng dẫn sử dụng");
      qbtn.innerHTML = svg("help");
      qbtn.onclick = function (e) { e.preventDefault(); var vis = guideEls.filter(appVisible); if (vis.length === 1) vis[0].click(); else openMenu(qbtn, guideEls, "Hướng dẫn"); };
      if (anchor) anchor.insertAdjacentElement("afterend", qbtn); else { qbtn.classList.add("qa-help-fab"); document.body.appendChild(qbtn); }
    }
    var m1 = new MutationObserver(soon); m1.observe(bar, { attributes: true, subtree: true, childList: true, attributeFilter: ["class", "style", "hidden", "aria-selected"] }); mos.push(m1);
    if (document.body) { var m2 = new MutationObserver(soon); m2.observe(document.body, { attributes: true, attributeFilter: ["class"] }); mos.push(m2); }   // vd. Sensory: body.is-admin
    run();
    openWanted();
  }
  /* 05/11/2026: mở thẳng 1 tab qua đường dẫn ?tab=<khoá tab> (QA Dashboard mở app ở Thống kê / KPI, nút ✎ Nhập mở tab nhập).
     App nạp quyền / dữ liệu xong có thể tự về tab mặc định → thử lại tới 8 giây, dừng ngay khi người dùng tự bấm / gõ.
     Tab bị app ẩn (không đủ quyền) thì bỏ qua — ở lại tab mặc định. */
  function openWanted() {
    var want = ""; try { want = new URLSearchParams(location.search).get("tab") || ""; } catch (e) { return; }
    if (!/^[a-z0-9#\/_-]{1,30}$/i.test(want)) return;
    var t0 = Date.now(), stop = false, tm = null;
    var quit = function () { stop = true; clearTimeout(tm); };
    ["pointerdown", "keydown"].forEach(function (ev) { document.addEventListener(ev, function h(e) { if (e.isTrusted) { quit(); document.removeEventListener(ev, h, true); } }, true); });
    (function tick() {
      if (stop || Date.now() - t0 > 8000) return;
      var el = Array.prototype.slice.call(bar.querySelectorAll(C.item)).filter(function (x) { return keyOf(x) === want; })[0];
      if (el && appVisible(el) && !isActive(el)) el.click();
      tm = setTimeout(tick, 400);
    })();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(setup, 0); }); else setTimeout(setup, 0);
})();
