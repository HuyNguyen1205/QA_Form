/* QA Form (tu OP_Roasting) - giao dien: Lap phieu (2 nhom CHEM LAB / MICRO LAB) / Cho duyet / Da duyet / Da huy / Quan tri.
   Form dien ve theo dung bo cuc phieu giay (dau phieu, bang ke o, o gop khu vuc, chu ky, ma bieu mau).
   Khong dung innerHTML voi du lieu nguoi dung; moi phan tu tao bang h(). */
(function () {
  "use strict";
  const Core = window.ChkCore;
  const $ = (s, el) => (el || document).querySelector(s);

  /* ---------------- DOM helper ---------------- */
  function h(tag, attrs) {
    if (tag === "input" && attrs && attrs.type === "date") return dateBox.apply(null, Array.prototype.slice.call(arguments, 1));   // 18/11/2026: o ngay dd/mm/yyyy (khong theo ngon ngu trinh duyet)
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "value") el.value = v;
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
    for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(x => add(el, x));
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  function fill(el) { el.replaceChildren(); for (let i = 1; i < arguments.length; i++) add(el, arguments[i]); return el; }
  const ICONS = {
    clock: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z", cal: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
    plus: "M12 5v14M5 12h14", back: "M15 18l-6-6 6-6", camera: "M3 8h3l2-3h8l2 3h3v12H3zM12 17a4 4 0 100-8 4 4 0 000 8z",
    x: "M18 6L6 18M6 6l12 12", check: "M20 6L9 17l-5-5", undo: "M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3", send: "M22 2L11 13M22 2l-7 20-4-9-9-4z",
    print: "M6 9V2h12v7M6 18H4v-6h16v6h-2M6 14h12v8H6z", save: "M19 21H5V3h11l3 3zM7 3v5h8M7 21v-7h10v7", trash: "M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15",
    unlock: "M5 11h14v10H5zM8 11V7a4 4 0 017.5-2", download: "M12 3v12M7 10l5 5 5-5M5 21h14", shield: "M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z",
    alert: "M12 3l10 18H2zM12 10v5M12 18h.01", edit: "M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z", inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v7H2v-7z",
    archive: "M3 4h18v4H3zM5 8v12h14V8M10 12h4", copy: "M9 9h11v11H9zM5 15H4V4h11v1", xls: "M4 3h11l5 5v13H4zM14 3v6h6M8 12l5 6M13 12l-5 6", refresh: "M21 12a9 9 0 11-3-6.7L21 8M21 3v5h-5", database: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6", upload: "M12 16V4M7 9l5-5 5 5M5 20h14", users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M16 3.5a4 4 0 010 7.5M22 21v-1a6 6 0 00-4-5.6", pen: "M3 21l3-1 11-11-2-2L4 18zM14 6l2-2 4 4-2 2", search: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5", book: "M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z"
  };
  function icon(n) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "i"); s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", ICONS[n]); s.appendChild(p);
    return s;
  }

  /* ---------------- API ---------------- */
  async function api(method, url, body) {
    if (window.ChkMock) return window.ChkMock.call(method, url, body);
    const r = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" });
    let j = null;
    try { j = await r.json(); } catch (e) { /* khong phai JSON */ }
    if (r.status === 401) { sessionLost(); const e = new Error("Phiên đăng nhập trang chủ đã hết. Đăng nhập lại rồi bấm lại thao tác — dữ liệu trên màn hình vẫn còn."); e.status = 401; throw e; }
    if (!r.ok) { const e = new Error((j && j.error) || (r.status === 403 ? "Không có quyền." : "Lỗi " + r.status)); e.status = r.status; e.data = j; throw e; }
    return j;
  }
  /* Trang chu giu phien dang nhap trong bo nho: khoi dong lai trang chu hoac qua SESSION_HOURS thi moi lenh tra 401 "Can dang nhap".
     Mo trang dang nhap o TAB MOI de khong mat du lieu dang dien / dang duyet tren tab nay. */
  let lostShown = false;
  function sessionLost() {
    if (lostShown) return; lostShown = true;
    const here = location.pathname + location.search + location.hash;
    const url = location.pathname.split("/").filter(Boolean).length >= 2 ? "/?dang-nhap=" + encodeURIComponent(here) : "/_p/login.html?next=" + encodeURIComponent(here);
    const md = h("div", { class: "modal" }, h("div", { class: "dlg", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "lostT" },
      h("header", null, h("h2", { id: "lostT" }, "Phiên đăng nhập đã hết")),
      h("div", { class: "body" }, h("p", null, "Trang chủ iLD yêu cầu đăng nhập lại (trang chủ vừa khởi động lại hoặc đã quá thời gian phiên). ",
        h("b", null, "Dữ liệu trên màn hình này vẫn còn."), " Bấm Đăng nhập lại — trang đăng nhập mở ở tab mới; đăng nhập xong quay lại tab này và bấm lại thao tác vừa rồi (Lưu, Gửi duyệt, Phê duyệt…).")),
      h("footer", null,
        h("button", { class: "btn", type: "button", onclick: () => { md.remove(); lostShown = false; } }, "Đã đăng nhập, quay lại"),
        h("a", { class: "btn btn-primary", href: url, target: "_blank", rel: "noopener" }, "Đăng nhập lại"))));
    document.body.appendChild(md);
  }
  const photoUrl = id => (window.ChkMock ? window.ChkMock.photoUrl(id) : "api/photos/" + id);

  /* ---------------- Tien ich ---------------- */
  const pad = n => String(n).padStart(2, "0");
  /* 18/11/2026 (audit): ngay luon dd/mm/yyyy. normDate: "1/2/26" -> "01/02/2026", "2026-02-01" -> "01/02/2026"; isoOf: dd/mm/yy(yy) -> yyyy-mm-dd | null (ngay that) */
  const isoOf = v => {
    v = String(v || "").trim(); let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v), iso = null;
    if (m) iso = v; else if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(v))) iso = (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
    if (!iso) return null; const t = Date.parse(iso); return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === iso ? iso : null;
  };
  const normDate = v => { const iso = isoOf(v); return iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : v; };
  const dispUnit = u => String(u || "").replace(/^dd\/mm\/yy$/, "dd/mm/yyyy");
  // O ngay thay <input type=date>: hien dd/mm/yyyy, gia tri (.value) van la yyyy-mm-dd nhu cu; nut lich mo bo chon ngay cua trinh duyet
  function dateBox(attrs) {
    const a = Object.assign({}, attrs), init = a.value || "";
    const own = { id: a.id, "aria-label": a["aria-label"], required: a.required, title: a.title };
    for (const k of ["type", "value", "id", "aria-label", "required", "title", "placeholder", "min", "max"]) delete a[k];
    const box = h("span", Object.assign({}, a, { class: "dbox" + (a.class ? " " + a.class : "") }));
    const t = h("input", Object.assign({ type: "text", inputmode: "numeric", maxlength: "10", placeholder: "dd/mm/yyyy", autocomplete: "off" }, own));
    const pk = h("input", { type: "text", class: "dbox-pk", tabindex: "-1", "aria-hidden": "true" }); pk.type = "date";
    const btn = h("button", { type: "button", class: "dbox-btn", tabindex: "-1", title: "Chọn ngày", "aria-label": "Chọn ngày" }, icon("cal"));
    let iso = init;
    const show = () => { t.value = iso ? fmtD(iso) : ""; pk.value = iso; t.classList.remove("bad"); };
    const fire = () => { box.dispatchEvent(new Event("input")); box.dispatchEvent(new Event("change")); };
    const commit = () => {
      const v = t.value.trim(), x = v ? isoOf(v) : "";
      if (x === null) { t.classList.add("bad"); t.title = "Ngày không hợp lệ — nhập dd/mm/yyyy"; return; }
      t.title = own.title || ""; if (x !== iso) { iso = x; show(); fire(); } else show();
    };
    for (const ev of ["input", "change"]) { t.addEventListener(ev, e => e.stopPropagation()); pk.addEventListener(ev, e => e.stopPropagation()); }
    t.addEventListener("change", commit);
    t.addEventListener("keydown", e => { if (e.key === "Enter") commit(); });
    pk.addEventListener("change", () => { iso = pk.value || ""; show(); fire(); });
    btn.addEventListener("click", () => { try { pk.showPicker(); } catch (e) { t.focus(); } });
    Object.defineProperty(box, "value", { get: () => iso, set: v => { iso = isoOf(v) || ""; show(); } });
    Object.defineProperty(box, "disabled", { get: () => t.disabled, set: v => { t.disabled = btn.disabled = !!v; } });
    box.focus = () => t.focus();
    if (attrs.disabled) box.disabled = true;
    show(); box.append(t, btn, pk);
    for (let i = 1; i < arguments.length; i++) add(box, arguments[i]);
    return box;
  }
  const fmtD = s => { if (!s) return ""; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s)); return m ? m[3] + "/" + m[2] + "/" + m[1] : s; };
  const fmtDT = s => { if (!s) return ""; const d = new Date(s); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const nowVN = () => new Date(Date.now() + 7 * 3600000).toISOString();          // gio VN (UTC+7) dang ISO "yyyy-mm-ddThh:mm..."
  const todayVN = () => nowVN().slice(0, 10);
  // 18/11/2026: bam vao o ngay / gio dang trong -> tu dien ngay (dd/mm/yy) / gio (hh:mm) hien tai, boi den de go de neu can sua
  function autoNow(inp, type) {
    if (type !== "date" && type !== "hhmm") return;
    inp.addEventListener("click", () => {
      if (inp.disabled || inp.readOnly || String(inp.value).trim()) return;
      const s = nowVN();
      inp.value = type === "date" ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : s.slice(11, 16);
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.select();
    });
    if (!inp.title) inp.title = type === "date" ? "Bấm để lấy ngày hôm nay (sửa được) · dd/mm/yyyy" : "Bấm để lấy giờ hiện tại (sửa được)";
    if (type === "date") {
      const chk = () => { const v = String(inp.value).trim(); inp.classList.toggle("bad-date", !!v && !isoOf(v)); };
      const n = normDate(inp.value); if (n !== inp.value) inp.value = n;                      // chi hien thi; du lieu cu giu nguyen den khi sua o
      inp.addEventListener("change", () => { const v = normDate(inp.value); if (v !== inp.value) { inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); } chk(); });
      chk();
    }
  }
  const STATUS = { draft: ["Bản nháp", "b-neu"], submitted: ["Chờ duyệt", "b-warn"], returned: ["Bị trả lại", "b-bad"], approved: ["Đã duyệt", "b-ok"], cancelled: ["Đã hủy", "b-neu"] };
  const statusBadge = s => h("span", { class: "badge " + STATUS[s][1] }, STATUS[s][0]);
  const ACTION = { create: "Lập phiếu", submit: "Gửi duyệt", return: "Trả lại", approve: "Phê duyệt", reopen: "Mở lại phiếu đã duyệt", delete: "Xóa",
    edit_approved: "Duyệt sửa (sau duyệt)", copy: "Sao chép", cancel: "Hủy phiếu", edit_request: "Yêu cầu sửa phiếu đã duyệt", edit_reject: "Từ chối yêu cầu sửa", edit_pending: "Sửa khi chờ duyệt",
    edit_withdraw: "Rút yêu cầu sửa" };
  /* 18/11/2026 (audit): o da sua sau duyet (edit_marks) va phan doi cua phien ban bieu mau moi (30 ngay dau) -> to xanh */
  const editMark = k => (D && D.sub && D.sub.edit_marks && D.sub.edit_marks[k]) || null;
  const markTitle = m => "Sửa lần " + m.rev + ": " + m.from + " → " + m.to + " · yêu cầu: " + (m.by || "") + " · duyệt: " + (m.ok || "") + " · " + fmtDT(m.at);
  function paintMark(td, ...keys) {
    for (const k of keys) { const m = editMark(k); if (m) { td.classList.add("edited"); td.title = markTitle(m); return; } }
  }
  const NEW_DAYS = 30;
  function newSetOf(f) {
    if (!f || !Array.isArray(f.changes) || !f.changes.length || !f.effective) return null;
    const age = (Date.parse(todayVN()) - Date.parse(f.effective)) / 86400000;
    return age >= 0 && age <= NEW_DAYS ? new Set(f.changes.map(c => c.k)) : null;
  }
  const isNew = k => !!(D && D.newSet && D.newSet.has(k));
  const formByCode = c => S.forms.find(f => f.code === c) || {};

  let toastT;
  function toast(msg, bad) {
    let t = $(".toast"); if (t) t.remove();
    t = h("div", { class: "toast" + (bad ? " bad" : ""), role: bad ? "alert" : "status" }, msg);
    document.body.appendChild(t);
    clearTimeout(toastT); toastT = setTimeout(() => t.remove(), bad ? 6000 : 3200);
  }
  function viewer(src) {
    const v = h("div", { class: "viewer", role: "dialog", "aria-label": "Xem ảnh", tabindex: "-1", onclick: () => v.remove(), onkeydown: e => { if (e.key === "Escape") v.remove(); } },
      h("img", { src, alt: "Ảnh phóng to" }));
    document.body.appendChild(v); v.focus();
  }

  /* Hop thoai: fields = [{key,label,type,req,value,options}] -> Promise<values|null> */
  function dialog({ title, intro, fields, ok, okClass, validate }) {
    return new Promise(resolve => {
      const prev = document.activeElement;
      const inputs = {};
      const err = h("p", { class: "ferr", role: "alert" });
      const body = h("div", { class: "body" }, intro ? h("p", { class: "muted" }, intro) : null,
        (fields || []).map(f => {
          let inp;
          if (f.type === "select") inp = h("select", { id: "f_" + f.key }, f.options.map(o => h("option", { value: o[0] }, o[1])));
          else if (f.type === "textarea") inp = h("textarea", { id: "f_" + f.key, rows: "3", placeholder: f.placeholder || "" });
          else inp = h("input", { id: "f_" + f.key, type: f.type || "text", maxlength: "120", placeholder: f.placeholder || "" });
          if (f.value !== undefined) inp.value = f.value;
          inputs[f.key] = inp;
          return h("label", { class: "field", for: "f_" + f.key }, h("span", null, f.label, f.req ? h("i", null, " *") : null), inp);
        }), err);
      const close = v => { m.remove(); document.removeEventListener("keydown", esc); if (prev && prev.focus) prev.focus(); resolve(v); };
      const esc = e => { if (e.key === "Escape") close(null); };
      const okBtn = h("button", { class: "btn " + (okClass || "btn-primary"), type: "submit" }, ok || "Đồng ý");
      const form = h("form", { class: "dlg", role: "dialog", "aria-modal": "true", "aria-labelledby": "dlgT", onsubmit: e => {
        e.preventDefault();
        const vals = {};
        for (const f of fields || []) {
          vals[f.key] = inputs[f.key].value.trim();
          if (f.req && !vals[f.key]) { err.textContent = "Chưa nhập " + f.label.toLowerCase() + "."; inputs[f.key].focus(); return; }
        }
        const msg = validate && validate(vals);
        if (msg) { err.textContent = msg; return; }
        close(vals);
      } },
        h("header", null, h("h2", { id: "dlgT" }, title)), body,
        h("footer", null, h("button", { class: "btn", type: "button", onclick: () => close(null) }, "Hủy"), okBtn));
      const m = h("div", { class: "modal", onclick: e => { if (e.target === m) close(null); } }, form);
      document.body.appendChild(m);
      document.addEventListener("keydown", esc);
      const first = Object.values(inputs)[0];
      (first || okBtn).focus();
    });
  }

  /* ---------------- Trang thai chung ---------------- */
  const S = { me: null, shifts: ["1", "2", "3"], forms: [], kpi: {}, fullForms: {},
    filt: { pending: { form: "", shift: "", from: "", to: "", page: 1 }, approved: { form: "", shift: "", from: "", to: "", q: "", page: 1 }, cancelled: { form: "", shift: "", from: "", to: "", q: "", page: 1 } } };
  try { S.kq = JSON.parse(sessionStorage.getItem("qaf_kq") || "null"); } catch (e) { S.kq = null; }   // 06/12/2026: lo dang "Nhap ket qua" tu app Quan ly mau luu
  try { const f = JSON.parse(sessionStorage.getItem("qaf_filt") || "null"); if (f) { Object.assign(S.filt.pending, f.pending, { page: 1 }); Object.assign(S.filt.approved, f.approved, { page: 1 }); Object.assign(S.filt.cancelled, f.cancelled, { page: 1 }); } } catch (e) { /* bo qua */ }
  const keepFilt = () => { try { sessionStorage.setItem("qaf_filt", JSON.stringify(S.filt)); } catch (e) { /* bo qua */ } };
  let D = null;   // phieu dang mo

  const main = () => $("#main");
  const bar = () => $("#bar");
  function setMain(...nodes) { fill(main(), nodes); bar().replaceChildren(); }
  async function fullForm(code, version) {
    const k = code + "@" + version;
    if (!S.fullForms[k]) S.fullForms[k] = (await api("GET", "api/forms/" + encodeURIComponent(code) + "/" + version)).form;
    return S.fullForms[k];
  }

  async function boot() {
    try {
      const me = await api("GET", "api/me");
      S.me = me.user; S.shifts = me.shifts || S.shifts; S.sap = !!me.sap; S.groups = me.groups || [];
      S.forms = (await api("GET", "api/forms")).forms;
      try { S.opts = (await api("GET", "api/options")).lists || {}; } catch (e) { S.opts = {}; }      // 29/11/2026: danh muc chon (Quan tri -> Danh muc chon)
      try { S.sups = (await api("GET", "api/supervisors")).groups; } catch (e) { S.sups = []; }      // giam sat theo khu (ghi tren phieu)
      if (supLimited() && S.filt.pending.area === undefined) S.filt.pending.area = "mine";   // giam sat theo khu: mac dinh chi khu minh
      $("#who").replaceChildren(h("b", null, S.me.name), h("span", { class: "lvl" }, (S.me.roleLabel || S.me.role) + (lapText() ? " · lập: " + lapText() : "")));
      S.mySig = me.mySig || null;
      if (S.me.canEdit || S.me.canApprove) $("#who").appendChild(h("button", { type: "button", class: "btn btn-sm btn-mysig", title: "Chữ ký của tôi (in lên phiếu khi gửi / duyệt)",
        onclick: () => sigDialog(String(S.me.user).toLowerCase(), S.me.name, S.mySig, x => { S.mySig = x; }) }, "✍ Chữ ký"));
    } catch (e) {
      return setMain(h("div", { class: "alert alert-bad" }, h("h3", null, "Không mở được ứng dụng"), e.message));
    }
    window.addEventListener("hashchange", route);
    window.addEventListener("beforeunload", e => { if (D && D.dirty) { e.preventDefault(); e.returnValue = ""; } });   // ca khi dang sua sau duyet
    route();
  }

  async function route() {
    const sb = $(".selbar"); if (sb) sb.remove();
    if (D && D.dirty && !D.approvedEdit) await saveNow();
    D = null;
    const hs = location.hash;
    let m;
    if ((m = /^#\/s\/(\d+)$/.exec(hs))) return openDoc(m[1]);
    // v1.9.8: moi user xem duoc cac tab Lap biểu mẫu / Cho duyet / Da duyet / Da huy; Quan tri chi admin
    const allow = tabsFor();
    if (/^#\/admin/.test(hs)) return allow.includes("admin") ? adminRoute(hs) : (location.hash = "#/" + (allow[0] === "new" ? "new" : allow[0]));
    if (hs === "#/pending" && allow.includes("pending")) return listTab("pending");
    if (hs === "#/approved" && allow.includes("approved")) return listTab("approved");
    if (hs === "#/cancelled" && allow.includes("cancelled")) return listTab("cancelled");
    if (hs === "#/guide") return guideTab();
    if (hs === "#/trace") return traceTab();
    if (hs === "#/sap") return sapTab();
    if ((m = /^#\/release(?:\/(powder|liquid|oil))?(?:\/([^/]+))?$/.exec(hs))) return releaseTab(m[1], m[2] ? decodeURIComponent(m[2]) : null);   // 28/11/2026: Product Release
    if (hs === "#/history") return historyTab();
    if (hs === "#/missing") return missingTab();
    if ((m = /^#\/tpl-review(?:\/([^/]+))?$/.exec(hs))) return S.me.isManager || S.me.isAdmin ? (m[1] ? tplReview(decodeURIComponent(m[1])) : tplReviewList()) : (location.hash = "#/pending");
    if (hs === "#/users" || hs === "#/admin/users") return allow.includes("users") ? usersPage() : (location.hash = "#/new");
    if ((m = /^#\/kq\?(.*)$/.exec(hs))) return kqStart(m[1]);
    if (!S.me.canEdit && !/^#\/new/.test(hs)) { if (location.hash !== "#/pending") location.hash = "#/pending"; else listTab("pending"); return; }   // chi xem / approve: mac dinh vao Cho duyet
    if ((m = /^#\/new\/([A-Z]{1,3}\d{2,3})$/.exec(hs))) return newTab(m[1]);   // F035... va IN01... (INCOME chua co ma QA.F)
    return newTab(null);
  }

  /* ---------------- Thanh tab ---------------- */
  async function refreshKpi() {
    try { S.kpi = (await api("GET", "api/submissions?status=submitted&page=1")).kpi; } catch (e) { /* bo qua */ }
  }
  function tabsFor() {
    return S.me.isAdmin ? ["new", "pending", "approved", "cancelled", "users", "admin"] : ["new", "pending", "approved", "cancelled"];   // 11/11/2026: Nguoi dung = tab rieng (Admin)   // v1.9.8: moi user xem het cac tab (Quan tri chi admin)
  }
  // Pham vi (Quan tri -> Nguoi dung, 11/11/2026): Khu lap phieu (null = moi khu) va Khu giam sat
  const gNames = ids => (ids || []).map(id => ((S.groups || []).find(x => x.id === id) || {}).vi || id).join(", ");
  const lapText = () => (S.me.scope && S.me.scope.groups ? gNames(S.me.scope.groups) : "");
  const supText = () => gNames((S.me.scope || {}).sup);
  const supLimited = () => S.me.canApprove && !S.me.isAdmin && ((S.me.scope || {}).sup || []).length < (S.groups || []).length;
  function scopeText() {
    return [S.me.canEdit ? "lập phiếu: " + (lapText() || "mọi khu") : null, supText() ? "giám sát: " + supText() : null].filter(Boolean).join(" · ");
  }
  function tabbar(active) {
    const k = S.kpi || {}, allow = tabsFor();
    const t = (id, href, ic, label, count, hot) => h("a", { class: "tab" + (active === id ? " on" : ""), href, "aria-current": active === id ? "page" : null },
      icon(ic), label, count ? h("span", { class: "cnt" + (hot ? " hot" : "") }, String(count)) : null);
    const nav = h("nav", { class: "tabs", "aria-label": "Chức năng" },
      allow.includes("new") ? t("new", "#/new", "edit", "Lập phiếu", (k.drafts_mine || 0) + (k.returned_mine || 0), k.returned_mine > 0) : null,
      k.missing ? h("a", { class: "tab miss-tab" + (active === "missing" ? " on" : ""), href: "#/missing", title: "Thiếu hồ sơ theo tần suất" }, icon("alert"), h("span", { class: "cnt hot" }, String(k.missing))) : null,
      allow.includes("pending") ? t("pending", "#/pending", "inbox", "Chờ duyệt", (k.pending || 0) + (k.edit_req || 0) + (k.tpl_review || 0), (S.me.canApprove && k.to_me > 0) || k.edit_req > 0 || k.tpl_review > 0) : null,
      allow.includes("approved") ? t("approved", "#/approved", "archive", "Đã duyệt", 0) : null,
      allow.includes("cancelled") ? t("cancelled", "#/cancelled", "x", "Đã hủy", 0) : null,
      t("trace", "#/trace", "search", "Truy xuất", 0),
      t("release", "#/release", "check", "Product Release", 0),                                 // 28/11/2026
      t("sap", "#/sap", "database", "SAP", 0),                                                  // 13/11/2026: du lieu SAP (moi nguoi xem)                                         // 12/11/2026: moi nguoi deu thay
      t("history", "#/history", "clock", "History changes", 0),                           // 18/11/2026: lich su sua phieu + sua bieu mau
      t("guide", "#/guide", "book", "Hướng dẫn", 0),                                          // 10/11/2026: moi nguoi deu thay
      allow.includes("users") ? t("users", "#/users", "users", "Người dùng", 0) : null,
      allow.includes("admin") ? t("admin", "#/admin", "shield", "Quản trị", 0) : null);
    return nav;
  }

  /* ================= HISTORY CHANGES (18/11/2026) =================
     2 muc: "Sua thong tin phieu (record)" = sua sau duyet (truoc -> sau), mo lai, tra lai, huy phieu;
     "Sua bieu mau (form)" = nap / nang cap template goc, luu nhap, ban hanh (tang version), huy nhap. Loc Tu ngay / Den ngay / Bieu mau. */
  async function historyTab() {
    await refreshKpi();
    const H = S.hist = S.hist || { kind: "record", from: "", to: "", form: "" };
    const box = h("div", { "aria-live": "polite" }, h("p", { class: "loading" }, "Đang tải…"));
    const kindBtn = (k, label) => h("button", { type: "button", class: "seg" + (H.kind === k ? " on" : ""), "aria-pressed": String(H.kind === k), onclick: () => { H.kind = k; historyTab(); } }, label);
    const dateIn = key => h("input", { id: "hi_" + key, type: "date", value: H[key], onchange: e => { H[key] = e.target.value; load(); } });
    const formSel = h("select", { id: "hi_form", onchange: e => { H.form = e.target.value; load(); } },
      h("option", { value: "" }, "Tất cả biểu mẫu"), (S.forms || []).map(f => h("option", { value: f.code }, f.short + " · " + (f.vi || f.code))));
    formSel.value = H.form;
    const REC = { edit_approved: ["Duyệt sửa sau duyệt", "b-info"], edit_request: ["Yêu cầu sửa", "b-warn"], edit_reject: ["Từ chối sửa", "b-bad"], edit_withdraw: ["Rút yêu cầu sửa", "b-neu"], edit_pending: ["Sửa khi chờ duyệt", "b-warn"],
      reopen: ["Mở lại", "b-warn"], return: ["Trả lại", "b-bad"], cancel: ["Hủy phiếu", "b-neu"] };
    const FRM = { template_seed: ["Nạp / nâng cấp template gốc", "b-neu"], template_draft: ["Lưu nháp", "b-warn"], template_submit: ["Gửi Manager duyệt", "b-info"], template_withdraw: ["Rút yêu cầu duyệt", "b-neu"],
      template_reject: ["Manager từ chối", "b-bad"], template_publish: ["Manager duyệt & ban hành", "b-ok"], template_discard: ["Hủy nháp", "b-bad"] };
    const badge = (M, a) => h("span", { class: "badge " + ((M[a] || [])[1] || "b-neu") }, (M[a] || [a])[0]);
    const dspan = x => fmtD(x.work_date) + (x.date_to && x.date_to !== x.work_date ? " – " + fmtD(x.date_to) : "");
    const recWhat = x => h("div", null,
      x.requester && x.action === "edit_approved" ? h("div", { class: "muted small" }, "Người yêu cầu: " + x.requester) : null,
      x.comment ? h("div", null, (x.action === "edit_reject" ? "Lý do từ chối: " : "Lý do: ") + x.comment) : null,
      Array.isArray(x.changes) && x.changes.length ? h("ul", { class: "chg" }, x.changes.map(c => h("li", null, h("b", null, c.label + ": "),
        h("del", null, c.from), " → ", h("ins", null, c.to), c.detail ? " (" + c.detail + ")" : null))) : null);
    const frmWhat = x => {
      const d = x.detail || {};
      if (x.action === "template_publish") return "v" + d.from + " → v" + d.to + (d.note ? ": " + d.note : "") + (d.effective ? " · hiệu lực " + fmtD(d.effective) : "") + (d.submitted_by ? " · gửi: " + d.submitted_by : "");
      if (x.action === "template_submit") return (d.system ? "Hệ thống đề xuất: " : "") + (d.note || "") + (d.changes ? " (" + d.changes + " thay đổi)" : "");
      if (x.action === "template_reject") return "Lý do: " + (d.reason || "") + (d.submitted_by ? " · gửi: " + d.submitted_by : "");
      if (x.action === "template_withdraw") return "Rút lại bản nháp đã gửi duyệt";
      if (x.action === "template_seed") return x.target === "all" ? "Nạp " + (d.count || "") + " biểu mẫu gốc (lần đầu)"
        : x.target === "refresh" ? "Cập nhật nội dung theo bản gốc: " + (d.refreshed || []).join(", ")
        : "Nâng cấp: " + (d.added || []).join(", ");
      if (x.action === "template_draft") return "Lưu bản nháp sửa biểu mẫu";
      if (x.action === "template_discard") return "Hủy bản nháp sửa biểu mẫu";
      return "";
    };
    const frmName = x => x.action === "template_seed" ? "Template gốc" : x.target || "";
    async function load() {
      fill(box, h("p", { class: "loading" }, "Đang tải…"));
      let r; try { r = await api("GET", "api/history?" + qs({ kind: H.kind, from: H.from, to: H.to, form: H.form })); }
      catch (e) { return fill(box, h("div", { class: "alert alert-bad" }, e.message)); }
      if (!r.rows.length) return fill(box, h("p", { class: "empty" }, "Chưa có thay đổi nào khớp bộ lọc."));
      const rec = H.kind === "record";
      fill(box, h("div", { class: "card tbl-scroll" }, h("table", { class: "list hist-t" },
        h("thead", null, h("tr", null, (rec ? ["Thời gian", "Phiếu", "Hành động", "Người thực hiện", "Lý do / nội dung thay đổi"]
          : ["Thời gian", "Biểu mẫu", "Sự kiện", "Người thực hiện", "Nội dung"]).map(t => h("th", { scope: "col" }, t)))),
        h("tbody", null, r.rows.map(x => h("tr", null,
          h("td", { "data-l": "Thời gian", class: "nowrap" }, fmtDT(x.at)),
          rec ? h("td", { "data-l": "Phiếu" }, h("a", { href: "#/s/" + x.sid, class: "doc-link" }, x.doc_no), h("span", { class: "en" }, x.short + " · " + dspan(x)))
            : h("td", { "data-l": "Biểu mẫu" }, h("b", null, frmName(x)), x.short ? h("span", { class: "en" }, x.short) : null,
              x.action === "template_submit" && x.target && S.me.isManager ? h("a", { class: "small", href: "#/tpl-review/" + encodeURIComponent(x.target) }, "Xem so sánh") : null),
          h("td", { "data-l": rec ? "Hành động" : "Sự kiện" }, badge(rec ? REC : FRM, x.action)),
          h("td", { "data-l": "Người thực hiện" }, x.actor || ""),
          h("td", { "data-l": rec ? "Nội dung" : "Nội dung" }, rec ? recWhat(x) : frmWhat(x))))))),
        r.more ? h("p", { class: "muted small" }, "Chỉ hiện 500 dòng mới nhất — thu hẹp khoảng ngày để xem thêm.") : null);
    }
    const rec = H.kind === "record";
    setMain(tabbar("history"),
      h("div", { class: "seg-row hist-kind", role: "group", "aria-label": "Loại lịch sử" }, kindBtn("record", "Sửa thông tin phiếu (record)"), kindBtn("form", "Sửa biểu mẫu (form)")),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, rec ? "Lịch sử sửa thông tin phiếu" : "Lịch sử sửa biểu mẫu"),
        h("p", { class: "muted" }, rec ? "Sửa phiếu khi chờ duyệt và sau khi đã duyệt (giá trị trước → sau), mở lại, trả lại, hủy phiếu — kèm người thực hiện và lý do."
          : "Lưu nháp, gửi Manager duyệt, Manager duyệt & ban hành (tự nâng version, ngày hiệu lực = ngày duyệt) / từ chối, nạp biểu mẫu gốc."))),
      h("div", { class: "filters hist-f" }, h("label", { for: "hi_from" }, "Từ ngày", dateIn("from")), h("label", { for: "hi_to" }, "Đến ngày", dateIn("to")),
        h("label", { for: "hi_form" }, "Biểu mẫu", formSel),
        H.from || H.to || H.form ? h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => { H.from = H.to = H.form = ""; historyTab(); } }, icon("x"), "Xóa lọc") : null),
      box);
    load();
  }

  /* ================= PRODUCT RELEASE (28/11/2026) =================
     So hoa file MASTER DATA RELEASE INSPECTION 2026.xlsm: 3 loai Powder / Liquid / Oil; moi batch: thong tin lo + ket qua (nhap ket qua SAP THU CONG: dan / file)
     + tieu chuan CodeLink -> tu cham OK / Not OK, goi y UD -> "Lap phieu" QA.F.142 / 151 / 143 dien san. */
  const REL_ST = { ok: ["Đủ – OK", "b-ok"], ng: ["Có Not OK", "b-bad"], missing: ["Thiếu kết quả", "b-warn"] };
  const relBadge = st => h("span", { class: "badge " + (REL_ST[st] || ["", "b-neu"])[1] }, (REL_ST[st] || [st])[0]);
  const evBadge = v => v === "OK" ? h("span", { class: "badge b-ok" }, "OK") : v === "Not OK" ? h("span", { class: "badge b-bad" }, "Not OK")
    : v === "NA" ? h("span", { class: "badge b-neu" }, "NA") : h("span", { class: "badge b-warn" }, "Chưa có");
  const relId = k => encodeURIComponent(String(k || "").replace("|", "-"));   // 29/11/2026: cong chan "|" trong duong dan
  const fileB64 = fl => new Promise((ok, no) => { const rd = new FileReader(); rd.onload = () => ok(rd.result); rd.onerror = () => no(new Error("Không đọc được file")); rd.readAsDataURL(fl); });
  async function releaseTab(type, batch) {
    await refreshKpi();
    if (batch) return releaseItem(type, batch);
    const T0 = S.rel = S.rel || { type: "powder", st: {}, show: 100 };
    if (type) T0.type = type;
    const st = T0.st[T0.type] = T0.st[T0.type] || { sort: null, dir: "asc", cf: {} };
    setMain(tabbar("release"), h("p", { class: "loading" }, "Đang tải…"));
    let r; try { r = await api("GET", "api/release?" + qs({ type: T0.type })); } catch (e) { return setMain(tabbar("release"), h("div", { class: "alert alert-bad" }, e.message)); }
    const tyBtn = t => h("a", { class: "seg" + (T0.type === t.id ? " on" : ""), href: "#/release/" + t.id, "aria-current": T0.type === t.id ? "page" : null },
      t.vi, h("span", { class: "muted small" }, " · " + (r.counts[t.id] || 0)));
    const SUBST = { "": "—", draft: "Nháp", submitted: "Chờ duyệt", returned: "Bị trả lại", approved: "Đã duyệt", cancelled: "Đã hủy" };
    const cols = [
      { k: "batch", label: "Batch", get: x => x.batch },
      { k: "item", label: "Item", get: x => x.item || "" },
      { k: "name", label: "Tên hàng", get: x => x.name || "" },
      { k: "po", label: "PO", get: x => x.po || "" },
      { k: "qty", label: "Qty (kg)", get: x => (x.qty === null ? "" : String(x.qty)), sort: x => (x.qty === null ? "" : x.qty), kind: "num", cls: "r" },
      { k: "mfg", label: "MFG", get: x => fmtD(x.mfg), sort: x => x.mfg || "", kind: "date" },
      { k: "client", label: "Client", get: x => x.client || "" },
      { k: "status", label: "Kết quả", get: x => (REL_ST[x.status] || [x.status])[0] },
      { k: "sub", label: "Phiếu release", get: x => (x.sub_doc ? SUBST[x.sub_status || ""] || "" : "Chưa lập"), sort: x => x.sub_doc || "" }];
    const tb = h("tbody"), thr = h("tr"), barBox = h("div"), more = h("div");
    const paint = () => {
      const rows = colFilter(r.rows, cols, st), shown = rows.slice(0, T0.show);
      fill(thr, cols.map(c => colHead(c, r.rows, cols, st, paint)));
      fill(barBox, colFiltBar(st, rows.length, r.rows.length, paint));
      fill(tb, shown.length ? shown.map(x => h("tr", { tabindex: "0", class: "rel-row", onclick: () => { location.hash = "#/release/" + T0.type + "/" + relId(x.rkey); },
        onkeydown: e => { if (e.key === "Enter") location.hash = "#/release/" + T0.type + "/" + relId(x.rkey); } },
        h("td", { "data-l": "Batch" }, h("b", null, x.batch)), h("td", { "data-l": "Item" }, x.item || ""), h("td", { "data-l": "Tên hàng", class: "nm" }, x.name || ""),
        h("td", { "data-l": "PO" }, x.po || ""), h("td", { "data-l": "Qty", class: "r" }, x.qty === null ? "" : Number(x.qty).toLocaleString("en-US")),
        h("td", { "data-l": "MFG" }, fmtD(x.mfg)), h("td", { "data-l": "Client", class: "nm" }, x.client || ""),
        h("td", { "data-l": "Kết quả" }, relBadge(x.status), x.status === "ng" ? h("span", { class: "muted small" }, " " + x.bad) : x.status === "missing" ? h("span", { class: "muted small" }, " thiếu " + x.missing) : null,
          x.noSpec && T0.type === "powder" ? h("span", { class: "muted small", title: "Mã hàng chưa có trong CodeLink — thiếu tiêu chuẩn Color / Density / Acidity…" }, " ⚠ CodeLink") : null),
        h("td", { "data-l": "Phiếu" }, x.sub_doc ? h("span", null, x.sub_doc, h("span", { class: "en" }, SUBST[x.sub_status || ""] || "")) : h("span", { class: "muted" }, "Chưa lập"))))
        : h("tr", null, h("td", { colspan: String(cols.length), class: "empty" }, r.rows.length ? "Không có batch nào khớp bộ lọc." : "Chưa có batch " + T0.type + " — nạp file MASTER DATA, lấy từ tab SAP hoặc thêm batch.")));
      fill(more, rows.length > T0.show ? h("p", { class: "pager" }, h("button", { class: "btn btn-sm", type: "button", onclick: () => { T0.show += 200; paint(); } }, "Hiện thêm (" + (rows.length - T0.show) + " batch)")) : null);
    };
    paint();
    const cnt = k => r.rows.filter(x => x.status === k).length;
    const fileIn = h("input", { type: "file", accept: ".xlsm,.xlsx", class: "vh", onchange: async e => {
      const fl = e.target.files[0]; e.target.value = ""; if (!fl) return;
      try { toast("Đang đọc " + fl.name + "…"); const x = await api("POST", "api/release/import", { file: await fileB64(fl), name: fl.name });
        toast("Đã nạp: " + x.inserted + " batch mới, cập nhật " + x.updated + ", " + x.specs + " mã hàng CodeLink"); releaseTab(T0.type); } catch (er) { toast(er.message, true); } } });
    const acts = h("div", { class: "exportbox" },
      r.canEdit ? h("button", { class: "btn btn-sm", type: "button", title: "Tạo batch từ dữ liệu nhập kho ở tab SAP (ITEMCODE, BATCH, PO, QTY, MNFDATE) chưa có trong danh sách",
        onclick: async () => { try { const x = await api("POST", "api/release/from-sap", { type: T0.type }); toast(x.added ? "Đã thêm " + x.added + " batch từ tab SAP" : "Tab SAP không có batch " + T0.type + " mới"); if (x.added) releaseTab(T0.type); } catch (e) { toast(e.message, true); } } },
        icon("database"), "Lấy batch mới từ tab SAP") : null,
      r.canEdit ? h("button", { class: "btn btn-sm", type: "button", onclick: () => relNew(T0.type) }, icon("plus"), "Thêm batch") : null,
      r.canImport ? h("label", { class: "btn btn-sm", title: "Nạp sheet MASTER DATA (batch + kết quả) và CodeLink (tiêu chuẩn theo mã hàng) từ file MASTER DATA RELEASE INSPECTION (.xlsm / .xlsx)" }, icon("upload"), "Nạp file MASTER DATA", fileIn) : null,
      h("a", { class: "btn btn-sm", href: "api/release/template.xlsx", title: "File mẫu trống: sheet Hướng dẫn + MASTER DATA (cột A–AM như file gốc) + CodeLink — điền rồi Nạp file MASTER DATA" }, icon("download"), "Tải mẫu MASTER DATA"),
      S.me.canExport ? h("a", { class: "btn btn-sm", href: "api/release/template.xlsx?" + qs({ export: "1", type: T0.type }), title: "Xuất batch " + T0.type + " + CodeLink đang có theo đúng mẫu (sửa rồi nạp lại được)" }, icon("xls"), "Xuất Excel") : null);
    const ty = r.types.find(x => x.id === T0.type);
    setMain(tabbar("release"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Product Release"),
        h("p", { class: "muted" }, "Kiểm tra release thành phẩm theo batch: kết quả (nhập kết quả SAP thủ công) so với tiêu chuẩn CodeLink → tự chấm OK / Not OK, gợi ý quyết định → ",
          h("b", null, "Lập phiếu " + (ty ? ty.form : "")), " để gửi duyệt, ký, xuất Excel như các phiếu khác. ",
          r.specs && r.specs.n ? "CodeLink: " + r.specs.n + " mã hàng (cập nhật " + fmtDT(r.specs.at) + ")." : "Chưa có CodeLink — nạp file MASTER DATA để có tiêu chuẩn theo mã hàng.")), acts),
      h("nav", { class: "seg-row rel-types", "aria-label": "Loại sản phẩm" }, r.types.map(tyBtn)),
      h("p", { class: "rel-sum" }, ty ? h("b", null, ty.title + " (" + ty.form + ")") : null, " · ", r.rows.length + " batch · ",
        relBadge("ok"), " " + cnt("ok") + " · ", relBadge("ng"), " " + cnt("ng") + " · ", relBadge("missing"), " " + cnt("missing") + " · đã lập phiếu " + r.rows.filter(x => x.sub_doc).length),
      barBox, h("section", { class: "card" }, h("div", { class: "tbl-scroll" }, h("table", { class: "list cf-tbl rel-tbl" }, h("thead", null, thr), tb)), more));
  }
  async function relNew(type) {
    const v = await dialog({ title: "Thêm batch " + type, intro: "Thông tin lô như dòng MASTER DATA. Recipe lấy theo CodeLink; EXP = MFG + 24 tháng nếu để trống.",
      fields: [{ key: "batch", label: "Batch", req: true, placeholder: "VD 63200133F1" }, { key: "item", label: "Item (mã sản phẩm)", req: true }, { key: "name", label: "Tên sản phẩm", req: true },
        { key: "po", label: "PO" }, { key: "qty", label: "Quantity (kg)" }, { key: "mfg", label: "MFG (dd/mm/yyyy)", req: true }, { key: "client", label: "Client" }],
      validate: x => (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x.mfg) ? "MFG nhập dạng dd/mm/yyyy." : null), ok: "Thêm batch" });
    if (!v) return;
    try { const x = await api("POST", "api/release", Object.assign({ type }, v)); toast("Đã thêm batch " + x.batch); location.hash = "#/release/" + x.type + "/" + relId(x.rkey); }
    catch (e) { toast(e.message, true); }
  }
  async function releaseItem(type, batch) {
    setMain(tabbar("release"), h("p", { class: "loading" }, "Đang tải…"));
    let r; try { r = await api("GET", "api/release/item/" + relId(batch)); } catch (e) { return setMain(tabbar("release"), h("a", { class: "back", href: "#/release/" + (type || "") }, icon("back"), "Product Release"), h("div", { class: "alert alert-bad" }, e.message)); }
    const m = r.m, e = r.ev, ty = m.ptype, edit = S.relEdit === batch && r.canEdit, E = edit ? (S.relE = S.relE || { head: {}, res: {} }) : null;
    const back = h("a", { class: "back", href: "#/release/" + ty }, icon("back"), "Product Release · " + ty);
    const inp = (obj, k, v, attrs) => { const x = h("input", Object.assign({ type: "text", value: v === null || v === undefined ? "" : String(v), maxlength: "80" }, attrs || {})); x.addEventListener("input", () => { obj[k] = x.value; }); return x; };
    const hv = (k, label, val) => h("div", { class: "rel-h" }, h("span", { class: "tl" }, label), edit && k ? inp(E.head, k, k === "mfg" ? fmtD(m.mfg) : m[k], k === "mfg" ? { placeholder: "dd/mm/yyyy" } : null) : h("b", null, val || "—"));
    const head = h("section", { class: "card pad rel-head" },
      hv("mfg", "Ngày kiểm tra (MFG) / Inspection Date", fmtD(m.mfg)), hv("item", "Mã sản phẩm / Product code", m.item), hv("po", "Số PO / PO Number", m.po), hv("client", "Khách hàng / Client", m.client),
      hv("qty", "Số lượng / Quantity (kg)", m.qty === null ? "" : Number(m.qty).toLocaleString("en-US")), hv("name", "Tên sản phẩm / Product name", m.name), hv(null, "Số mẻ / Batch Code", m.batch),
      hv("recipe", "Recipe", m.recipe), hv(null, "EXP", fmtD(m.exp)), hv("remark", "Remark", m.remark));
    // o nhap ket qua khi sua: theo khoa (Solubility = 2 o Hot / Cold)
    const resCell = row => {
      if (!edit) return row.res || h("span", { class: "muted" }, "—");
      const one = k => { const cur = E.res[k] !== undefined ? E.res[k] : (m.res || {})[k] || "";
        if (r.choices[k]) { const s = h("select", { "aria-label": r.labels[k] || k }, h("option", { value: "" }, "–"), r.choices[k].map(o => h("option", { value: o }, o))); s.value = cur; s.addEventListener("change", () => { E.res[k] = s.value; }); return s; }
        return inp(E.res, k, cur, { "aria-label": r.labels[k] || k, class: "rel-in" }); };
      return row.key === "sol" ? h("span", { class: "rel-two" }, "Hot ", one("hotsol"), " Cold ", one("coldsol")) : row.key && r.keys.includes(row.key) ? one(row.key) : row.res;
    };
    const tbl = h("table", { class: "list rel-rep" }, h("thead", null, h("tr", null, ["Code", "Inspection Characteristic", "Specification limits", "Weighing", "Measurement results", "Evaluation"].map(t => h("th", { scope: "col" }, t)))),
      h("tbody", null, e.rows.map(x => h("tr", { class: x.eval === "Not OK" ? "rel-ng" : x.eval === null ? "rel-miss" : null },
        h("td", null, x.code), h("td", null, x.char), h("td", { class: "nm" }, x.spec), h("td", null, x.weigh), h("td", null, resCell(x)), h("td", null, evBadge(x.eval))))));
    const dec = h("div", { class: "alert " + (e.status === "ok" ? "alert-info" : e.status === "ng" ? "alert-bad" : "alert-warn") },
      h("h3", null, "DECISION — gợi ý: " + (e.suggest || "chưa đủ kết quả (" + e.missing + " chỉ tiêu)")),
      e.status === "ng" ? h("div", null, e.bad + " chỉ tiêu Not OK: " + e.rows.filter(x => x.eval === "Not OK").map(x => x.char).join(", ") + ". Không chọn được UD-001; QA quyết định UD-002 / Block / Partial release trên phiếu.") : null,
      !r.spec && ty === "powder" ? h("div", null, "⚠ Mã " + (m.item || "") + " chưa có trong CodeLink — thiếu tiêu chuẩn Color / Density / Acidity / TPC / Net content (nạp lại file MASTER DATA có sheet CodeLink).") : null);
    // Nhap ket qua SAP (thu cong)
    const sapBox = h("details", { class: "card pad rel-sap", open: S.relSapOpen === batch || null }, h("summary", null, h("b", null, "Nhập kết quả SAP"), h("span", { class: "muted small" }, " — dán bảng kết quả kiểm (copy từ SAP / sheet SAP) hoặc tải file Excel")));
    if (r.canEdit && !edit) {
      const ta = h("textarea", { rows: "6", class: "rel-ta", placeholder: "Dán bảng có dòng tiêu đề: Characteristic Name | Operator | Value Type | Min | Max | Actual (Boolean) | Actual (Number) | Result …" });
      const prev = h("div", { "aria-live": "polite" });
      let payload = null;
      const run = async dry => {
        if (!payload) return toast("Dán bảng hoặc chọn file trước.", true);
        try {
          const x = await api("POST", "api/release/item/" + relId(batch) + "/sap", Object.assign({ dry }, payload));
          if (!dry) { S.relSapOpen = null; toast("Đã ghi " + x.applied.length + " kết quả SAP vào batch " + m.batch); return releaseItem(ty, batch); }
          fill(prev, h("p", null, h("b", null, x.applied.length + " giá trị"), " sẽ ghi vào batch " + m.batch + (x.title ? " (khối \"" + x.title + "\")" : "") + ":"),
            h("table", { class: "mini" }, h("thead", null, h("tr", null, ["Characteristic (SAP)", "Mục", "Hiện tại", "Mới"].map(t => h("th", null, t)))),
              h("tbody", null, x.applied.map(a => h("tr", { class: String(x.before[a.key] || "") !== a.value ? "rel-chg" : null }, h("td", null, a.name), h("td", null, r.labels[a.key] || a.key), h("td", null, x.before[a.key] || "—"), h("td", null, a.value))))),
            x.unknown.length ? h("p", { class: "muted small" }, "Không nhận ra (bỏ qua): " + x.unknown.join(", ")) : null,
            x.skipped.length ? h("p", { class: "muted small" }, "Chưa có giá trị (bỏ qua): " + x.skipped.join(", ")) : null,
            h("button", { class: "btn btn-primary btn-sm", type: "button", onclick: () => run(false) }, icon("check"), "Ghi vào batch"));
        } catch (er) { fill(prev, h("div", { class: "alert alert-bad" }, er.message, er.data && er.data.unknown && er.data.unknown.length ? h("div", { class: "small" }, "Không nhận ra: " + er.data.unknown.join(", ")) : null)); }
      };
      ta.addEventListener("input", () => { payload = ta.value.trim() ? { text: ta.value } : null; });
      const fl = h("input", { type: "file", accept: ".xlsx,.xlsm,.xls", class: "vh", onchange: async ev => { const f = ev.target.files[0]; ev.target.value = ""; if (!f) return; payload = { file: await fileB64(f), name: f.name }; ta.value = ""; toast("Đã chọn " + f.name); run(true); } });
      sapBox.append(ta, h("div", { class: "exportbox" }, h("button", { class: "btn btn-sm", type: "button", onclick: () => run(true) }, icon("search"), "Xem trước"),
        h("label", { class: "btn btn-sm" }, icon("upload"), "Tải file Excel kết quả SAP", fl),
        h("span", { class: "muted small" }, "QN lấy Actual (Number); QL lấy Actual (Boolean) / Result (OK / NOT OK). Vi sinh 0 → <10, OTA 0 → Not Detected, Foreign matter OK → Absent.")), prev);
      sapBox.addEventListener("toggle", () => { S.relSapOpen = sapBox.open ? batch : null; });
    } else sapBox.append(h("p", { class: "muted" }, edit ? "Lưu / hủy sửa trước khi nhập SAP." : "Bạn chỉ xem — người lập phiếu / giám sát khu LINE nhập kết quả."));
    const log = r.log.length ? h("details", { class: "card pad" }, h("summary", null, "Nhật ký batch (" + r.log.length + ")"),
      h("ul", { class: "guide-ul" }, r.log.map(x => h("li", null, fmtDT(x.at) + " · " + (x.actor_name || "") + " · " + ({ create: "Thêm batch", edit: "Sửa", sap: "Nhập kết quả SAP", import: "Nạp file", from_sap: "Lấy từ tab SAP", form: "Lập phiếu" }[x.action] || x.action) +
        (x.detail && x.detail.changes ? ": " + x.detail.changes.map(c => (r.labels[c.k] || c.k) + " " + (c.from || "–") + " → " + (c.to || "–")).join("; ") : x.detail && x.detail.applied !== undefined && x.action === "sap" ? ": " + (Array.isArray(x.detail.applied) ? x.detail.applied.length : x.detail.applied) + " giá trị (" + (x.detail.source || "") + ")" : x.detail && x.detail.doc_no ? ": " + x.detail.doc_no : ""))))) : null;
    setMain(tabbar("release"), back,
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Batch " + m.batch + " · " + ({ powder: "FG Instant Coffee", liquid: "FG Frozen Liquid Coffee", oil: "Coffee Oil" }[ty]) + " release"),
        h("p", { class: "muted" }, "Phiếu: " + r.form + (m.sub_doc ? " · đã lập " + m.sub_doc : " · chưa lập") + (m.updated_by_name ? " · cập nhật " + fmtDT(m.updated_at) + " bởi " + m.updated_by_name : "")))),
      head, dec, h("section", { class: "card" }, h("div", { class: "tbl-scroll" }, tbl)), sapBox, log);
    const items = [h("span", { class: "sp" })];
    if (edit) items.push(h("button", { class: "btn", type: "button", onclick: () => { S.relEdit = null; S.relE = null; releaseItem(ty, batch); } }, icon("x"), "Hủy"),
      h("button", { class: "btn btn-primary", type: "button", onclick: async () => {
        try { const x = await api("PUT", "api/release/item/" + relId(batch), { head: E.head, res: E.res }); S.relEdit = null; S.relE = null; toast("Đã lưu " + x.changes + " thay đổi"); releaseItem(ty, batch); }
        catch (er) { toast(er.message, true); } } }, icon("save"), "Lưu"));
    else {
      if (r.canEdit) items.push(h("button", { class: "btn", type: "button", onclick: () => { S.relEdit = batch; S.relE = { head: {}, res: {} }; releaseItem(ty, batch); } }, icon("edit"), "Sửa kết quả"));
      if (m.sub_id && m.sub_status !== "cancelled") items.push(h("a", { class: "btn btn-primary", href: "#/s/" + m.sub_id }, icon("inbox"), "Mở phiếu " + (m.sub_doc || "")));
      else if (r.canForm) items.push(h("button", { class: "btn btn-primary", type: "button", onclick: async () => {
        if (e.status === "missing" && !(await dialog({ title: "Batch còn thiếu " + e.missing + " kết quả", intro: "Vẫn lập phiếu? Các chỉ tiêu còn thiếu phải nhập trên phiếu trước khi gửi duyệt.", ok: "Vẫn lập phiếu" }))) return;
        try { const x = await api("POST", "api/release/item/" + relId(batch) + "/form", {}); toast(x.existing ? "Phiếu đã có: " + x.doc_no : "Đã lập phiếu " + x.doc_no + " — kiểm tra rồi gửi duyệt"); location.hash = "#/s/" + x.id; }
        catch (er) { toast(er.message, true); } } }, icon("edit"), "Lập phiếu " + r.form.replace("QA.F.", "F")));
    }
    bar().replaceChildren(h("div", { class: "actionbar" }, h("div", { class: "wrap" }, items)));
  }

  /* ================= SAP (13/11/2026) =================
     Bang du lieu SAP dung 10 cot cua SAP TEMPLATE.xlsx (moi dong = 1 pallet / SSCC). Nap: "Tai tu SAP" (khi dich vu da cau hinh SAP_FEED_URL)
     hoac "Nhap Excel" theo mau. Xem + xuat: moi nguoi; nap: Admin, Giam sat. */
  async function sapTab() {
    await refreshKpi();
    const F = S.sapF = S.sapF || { q: "", from: "", to: "", page: 1 };
    F.cf = F.cf || {}; if (!F.sort) { F.sort = "DOCDATE"; F.dir = "desc"; }                    // mac dinh: DOCDATE + DOCTIME moi nhat o tren dau
    const isDef = () => F.sort === "DOCDATE" && F.dir === "desc";
    const sq = (extra) => qs(Object.assign({ q: F.q, from: F.from, to: F.to, page: F.page, sort: F.sort, dir: F.dir, cf: Object.keys(F.cf).length ? JSON.stringify(F.cf) : "" }, extra || {}));
    setMain(tabbar("sap"), h("p", { class: "loading" }, "Đang tải…"));
    let R; try { R = await api("GET", "api/sap?" + sq()); } catch (e) { return setMain(tabbar("sap"), h("div", { class: "alert alert-bad" }, e.message)); }
    const apply = () => { F.page = 1; sapTab(); };
    const msg = h("div", { "aria-live": "polite" });
    const report = (x, what) => fill(msg, h("div", { class: "alert " + (x.skipped || (x.errors && x.errors.length) ? "alert-warn" : "alert-info") }, h("b", null, what + ": "),
      (x.openPos !== undefined ? "PO ngày " + (x.range ? x.range.from + " → " + x.range.to + ": " : "") + x.openPos + " PO, " + x.pallets + " pallet đã nhập kho. " : "") + "Thêm " + x.inserted + " dòng, cập nhật " + x.updated + (x.skipped ? ", bỏ qua " + x.skipped : "") + ".",
      x.errors && x.errors.length ? h("ul", null, x.errors.map(e => h("li", null, e))) : null));
    const busy = (bt, on) => { bt.disabled = on; };
    const file = h("input", { type: "file", accept: ".xlsx", hidden: true, onchange: e => {
      const fl = e.target.files[0]; if (!fl) return;
      if (fl.size > 5 * 1024 * 1024) return toast("File quá lớn (tối đa 5 MB).", true);
      const rd = new FileReader();
      rd.onload = async () => { try { const x = await api("POST", "api/sap/import", { file: rd.result, name: fl.name }); S.sapMsg = [x, "Nhập " + fl.name]; F.page = 1; sapTab(); } catch (er) { toast(er.message, true); } };
      rd.readAsDataURL(fl); e.target.value = "";
    } });
    const td = new Date(), iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (!S.sapPF) { S.sapPT = iso(td); S.sapPF = S.sapPT.slice(0, 8) + "01"; }                 // mac dinh: thang hien tai
    const pf = h("input", { id: "sap_pf", type: "date", value: S.sapPF, onchange: e => { S.sapPF = e.target.value; } });
    const pt = h("input", { id: "sap_pt", type: "date", value: S.sapPT, onchange: e => { S.sapPT = e.target.value; } });
    const pullBtn = h("button", { class: "btn btn-primary btn-sm", type: "button", disabled: !R.feed || null,
      title: R.feed ? "Lấy từ SAP toàn bộ PO (mọi trạng thái) trong khoảng Posting date đã chọn (tối đa 1 tháng), kèm Batch / SSCC đã nhập kho" : "Chưa cấu hình kết nối SAP (sap.config.json) — tạm dùng Nhập Excel",
      onclick: async () => { if (!pf.value || !pt.value) return toast("Chọn khoảng Posting date của PO.", true); if (pf.value > pt.value) return toast("Từ ngày phải ≤ đến ngày.", true); if ((Date.parse(pt.value) - Date.parse(pf.value)) / 864e5 > 31) return toast("Khoảng ngày PO tối đa 1 tháng (31 ngày).", true); busy(pullBtn, true); try { const x = await api("POST", "api/sap/pull", { from: pf.value, to: pt.value }); S.sapMsg = [x, "Tải từ SAP"]; F.page = 1; sapTab(); } catch (er) { toast(er.message, true); busy(pullBtn, false); } } }, icon("refresh"), "Tải từ SAP");
    const acts = h("div", { class: "exportbox" },
      R.canPull ? h("label", { for: "sap_pf", title: "Posting date của PO — tối đa 1 tháng" }, "PO (Posting date) từ", pf) : null,
      R.canPull ? h("label", { for: "sap_pt" }, "đến", pt) : null,
      R.canPull ? pullBtn : null,                                                       // 20/11/2026: Technician cung Tai tu SAP; Nhap Excel van Admin / Giam sat
      R.canLoad ? h("label", { class: "btn btn-sm", title: "Nạp file Excel theo mẫu SAP; trùng SSCC thì cập nhật" }, icon("upload"), "Nhập Excel", file) : null,
      h("a", { class: "btn btn-sm", href: "api/sap/template.xlsx" }, icon("download"), "Tải mẫu"),
      S.me.canExport ? h("a", { class: "btn btn-sm", href: "api/sap/export.xlsx?" + sq({ page: "" }) }, icon("xls"), "Xuất Excel") : null);
    let t;
    const filters = h("div", { class: "filters" },
      h("label", { class: "grow", for: "sap_q" }, "Tìm Item code, tên hàng, Batch, PO, SSCC",
        h("input", { id: "sap_q", type: "search", value: F.q, oninput: e => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value.trim(); apply(); }, 450); } })),
      h("label", { for: "sap_f" }, "DOCDATE từ", h("input", { id: "sap_f", type: "date", value: F.from, onchange: e => { F.from = e.target.value; apply(); } })),
      h("label", { for: "sap_t" }, "đến", h("input", { id: "sap_t", type: "date", value: F.to, onchange: e => { F.to = e.target.value; apply(); } })),
      F.q || F.from || F.to || !isDef() || Object.keys(F.cf).length ? h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => { Object.assign(F, { q: "", from: "", to: "", sort: "DOCDATE", dir: "desc", cf: {} }); apply(); } }, "Xóa lọc") : null);
    const cols = R.cols;                                                                  // tab SAP hien du 10 cot theo SAP_TEMPLATE.xlsx
    /* Loc / sap xep kieu Excel: bam tieu de cot -> sap xep, tim gia tri, tick chon gia tri (ap dung cho toan bo du lieu, ca khi xuat Excel) */
    function colMenu(c, btn) {
      document.getElementById("sap-colmenu")?.remove();
      const num = c === "QTY" || /DATE$/.test(c), lab = c === "QTY" ? ["Nhỏ → lớn", "Lớn → nhỏ"] : /DATE$/.test(c) ? ["Cũ → mới", "Mới → cũ"] : ["A → Z", "Z → A"];
      const box = h("div", { id: "sap-colmenu", class: "sap-menu", role: "dialog", "aria-label": "Lọc cột " + c }), r = btn.getBoundingClientRect();
      box.style.left = Math.max(8, Math.min(window.innerWidth - 270, r.left)) + "px"; box.style.top = Math.min(window.innerHeight - 360, r.bottom + 4) + "px";
      const close = () => { box.remove(); document.removeEventListener("mousedown", away, true); document.removeEventListener("keydown", esc, true); };
      const away = e => { if (!box.contains(e.target) && !btn.contains(e.target)) close(); }, esc = e => { if (e.key === "Escape") close(); };
      const sortBtn = (dir, text) => h("button", { type: "button", class: "sap-mi" + (F.sort === c && F.dir === dir ? " on" : ""), onclick: () => { F.sort = c; F.dir = dir; F.page = 1; close(); sapTab(); } }, "Sắp xếp " + text);
      const list = h("div", { class: "sap-vals" }, h("p", { class: "muted" }, "Đang tải…")), find = h("input", { type: "search", placeholder: "Tìm giá trị…", "aria-label": "Tìm giá trị" });
      const cur = F.cf[c] ? new Set(F.cf[c]) : null, picked = new Set(); let all = [], shown = [];
      const draw = () => {
        const k = find.value.trim().toLowerCase(); shown = all.filter(x => !k || String(x.v || "(Trống)").toLowerCase().includes(k));
        const allOn = shown.length && shown.every(x => picked.has(x.v));
        list.replaceChildren(h("label", { class: "sap-v" }, h("input", { type: "checkbox", checked: allOn, onchange: e => { shown.forEach(x => e.target.checked ? picked.add(x.v) : picked.delete(x.v)); draw(); } }), "(Chọn tất cả" + (k ? " kết quả tìm" : "") + ")"),
          ...shown.map(x => h("label", { class: "sap-v" }, h("input", { type: "checkbox", checked: picked.has(x.v), onchange: e => { e.target.checked ? picked.add(x.v) : picked.delete(x.v); draw(); } }), h("span", { class: "sap-vt" }, x.v === "" ? "(Trống)" : x.v), h("span", { class: "muted" }, x.n))));
      };
      find.addEventListener("input", draw);
      const ok = h("button", { type: "button", class: "btn btn-primary btn-sm", onclick: () => {
        if (!all.length || all.every(x => picked.has(x.v))) delete F.cf[c]; else F.cf[c] = all.filter(x => picked.has(x.v)).map(x => x.v);
        F.page = 1; close(); sapTab(); } }, "OK");
      box.append(...[sortBtn("asc", lab[0]), sortBtn("desc", lab[1]),
        !isDef() ? h("button", { type: "button", class: "sap-mi", onclick: () => { F.sort = "DOCDATE"; F.dir = "desc"; F.page = 1; close(); sapTab(); } }, "Về mặc định (ngày giờ mới nhất trước)") : null,
        F.cf[c] ? h("button", { type: "button", class: "sap-mi", onclick: () => { delete F.cf[c]; F.page = 1; close(); sapTab(); } }, "Xóa lọc cột này") : null,
        h("hr"), find, list, h("div", { class: "sap-act" }, h("button", { type: "button", class: "btn btn-sm", onclick: close }, "Hủy"), ok)].filter(Boolean));
      document.body.append(box); document.addEventListener("mousedown", away, true); document.addEventListener("keydown", esc, true); find.focus();
      const o = Object.assign({}, { q: F.q, from: F.from, to: F.to, col: c, cf: Object.keys(F.cf).length ? JSON.stringify(F.cf) : "" });
      api("GET", "api/sap/values?" + qs(o)).then(x => { all = x.values || []; all.forEach(v => { if (!cur || cur.has(v.v)) picked.add(v.v); }); draw();
        if (x.truncated) list.append(h("p", { class: "muted" }, "Hiện 1000 giá trị đầu — dùng ô tìm để thu hẹp.")); }).catch(e => { list.replaceChildren(h("p", { class: "alert alert-bad" }, e.message)); });
    }
    const m = R.meta, pages = Math.max(1, Math.ceil(m.total / m.size)), go = p => { F.page = p; sapTab(); };
    const num = v => (v === null || v === undefined ? "" : Number(v).toLocaleString("en-US", { maximumFractionDigits: 3 }));
    const cell = { ITEMCODE: r => r.itemcode, ITEMNAME: r => r.itemname, BATCH: r => r.batch, PO: r => r.po, "PO STATUS": r => r.po_status || "", SSCC: r => r.sscc, QTY: r => num(r.qty),
      DOCDATE: r => fmtD(r.docdate), DOCTIME: r => r.doctime || "", MNFDATE: r => fmtD(r.mnfdate), EXPDATE: r => fmtD(r.expdate) };
    setMain(tabbar("sap"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Dữ liệu SAP"),
        h("p", { class: "muted" }, "Mỗi dòng là một pallet (SSCC) lấy từ SAP. Tải từ SAP lấy toàn bộ PO (mọi trạng thái) trong khoảng Posting date đã chọn (tối đa 1 tháng, mặc định tháng hiện tại). ITEM CODE và PO có ngay khi tạo BOM; Batch, SSCC, số lượng, ngày được bổ sung khi SAP ghi nhận. ",
          R.version ? "[Bản " + R.version + "] " : "", R.last ? "Cập nhật gần nhất: " + fmtDT(R.last.updated_at) + " · " + (R.last.source || "") + " · " + (R.last.loaded_by_name || "") + "."
            : "Chưa có dữ liệu — " + (R.canLoad ? "bấm Tải từ SAP hoặc Nhập Excel." : R.canPull ? "bấm Tải từ SAP." : "Technician / Giám sát / Admin tải dữ liệu."))), acts),
      msg,
      h("section", { class: "card" }, filters,
        h("div", { class: "sap-sum" }, h("b", null, num(m.total) + " dòng"), " · " + num(m.pos) + " PO · " + num(m.batches) + " batch · tổng QTY " + num(m.qty)),
        R.rows.length ? h("div", { class: "tbl-wrap" }, h("table", { class: "sap-tbl" },
          h("thead", null, h("tr", null, cols.map(c => h("th", { scope: "col", class: c === "QTY" ? "r" : null },
            h("button", { type: "button", class: "sap-hd" + (F.cf[c] || F.sort === c ? " on" : ""), title: "Lọc / sắp xếp cột " + c, onclick: e => colMenu(c, e.currentTarget) }, c, F.sort === c ? (F.dir === "desc" ? " ▼" : " ▲") : "", h("span", { class: "sap-fn" }, F.cf[c] ? "⏷" : "▾")))))),
          h("tbody", null, R.rows.map(r => h("tr", null, cols.map(c => h("td", { class: c === "QTY" ? "r" : c === "ITEMNAME" ? "nm" : null }, cell[c](r))))))))
          : h("p", { class: "empty" }, F.q || F.from || F.to || Object.keys(F.cf).length ? "Không có dòng nào khớp bộ lọc." : "Chưa có dữ liệu SAP."),
        h("div", { class: "pager" }, num(m.total) + " dòng",
          pages > 1 ? [h("button", { class: "btn btn-sm", type: "button", disabled: m.page <= 1, onclick: () => go(m.page - 1) }, "Trước"),
            "Trang " + m.page + "/" + pages, h("button", { class: "btn btn-sm", type: "button", disabled: m.page >= pages, onclick: () => go(m.page + 1) }, "Sau")] : null)));
    if (S.sapMsg) { report(S.sapMsg[0], S.sapMsg[1]); S.sapMsg = null; }
    if (F.q) { const i = document.getElementById("sap_q"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }

  /* ================= TRUY XUAT (12/11/2026) =================
     Theo Batch No. hoac theo PO · Ngay · Ca: moi phieu DA DUYET o moi khu co thong tin trung, nhom theo khu, kem vi tri khop.
     Tai ve = Excel theo mau (sheet "Truy xuat" tong hop o dau + moi phieu 1 sheet, toi da 100 phieu). Lan tim gan nhat giu trong phien. */
  async function traceTab() {
    await refreshKpi();
    const T0 = S.trace = S.trace || { mode: "batch", batch: "", po: "", from: "", to: "", shift: "", group: "", res: null, err: "" };
    const resBox = h("div", { class: "trace-res", "aria-live": "polite" });
    const inp = (key, attrs) => h("input", Object.assign({ value: T0[key] || "", oninput: e => { T0[key] = e.target.value.trim(); }, onkeydown: e => { if (e.key === "Enter") run(); } }, attrs));
    const lab = (label, el, cls) => h("label", { class: cls || null }, label, el);
    const modeBtn = (m, label) => h("button", { type: "button", class: "seg" + (T0.mode === m ? " on" : ""), "aria-pressed": String(T0.mode === m), onclick: () => { T0.mode = m; T0.res = null; T0.err = ""; traceTab(); } }, label);
    const shiftSel = h("select", { onchange: e => { T0.shift = e.target.value; } }, [h("option", { value: "" }, "Tất cả ca")].concat(S.shifts.map(x => h("option", { value: x }, shiftLbl(x) + (x === "HC" ? "" : "")))));
    shiftSel.value = T0.shift;
    const grpSel = h("select", { onchange: e => { T0.group = e.target.value; } }, [h("option", { value: "" }, "Tất cả khu")].concat((S.groups || []).map(g => h("option", { value: g.id }, g.vi))));
    grpSel.value = T0.group;
    const fields = T0.mode === "batch"
      ? [lab("Batch No.", inp("batch", { type: "search", class: "trace-main", placeholder: "vd 43450072F1", autocomplete: "off", "aria-describedby": "traceHelp" }), "grow"), lab("Khu", grpSel)]
      : [lab("PO", inp("po", { type: "search", class: "trace-main", placeholder: "vd PO-26-1001 (có thể bỏ trống)", autocomplete: "off" }), "grow"),
         lab("Từ ngày", inp("from", { type: "date", onchange: e => { T0.from = e.target.value; if (!T0.to || T0.to < T0.from) { T0.to = T0.from; toEl.value = T0.from; } } })),
         lab("Đến ngày", (toEl = inp("to", { type: "date", onchange: e => { T0.to = e.target.value; } }))), lab("Ca", shiftSel), lab("Khu", grpSel)];
    var toEl;
    async function run() {
      T0.err = "";
      const q = T0.mode === "batch" ? { mode: "batch", batch: T0.batch, group: T0.group } : { mode: "po", po: T0.po, from: T0.from, to: T0.to || T0.from, shift: T0.shift, group: T0.group };
      fill(resBox, h("p", { class: "loading" }, "Đang tìm…"));
      try { T0.res = await api("GET", "api/trace?" + qs(q)); }
      catch (e) { T0.res = null; T0.err = e.message; }
      paint();
    }
    const hl = (txt, term) => {                               // to dam phan trung (khong phan biet hoa thuong)
      const i = term ? String(txt).toLowerCase().indexOf(term.toLowerCase()) : -1;
      return i < 0 ? txt : [txt.slice(0, i), h("mark", null, txt.slice(i, i + term.length)), txt.slice(i + term.length)];
    };
    function paint() {
      const R = T0.res;
      if (T0.err) return fill(resBox, h("div", { class: "alert alert-warn" }, T0.err));
      if (!R) return fill(resBox, h("p", { class: "muted trace-empty" }, T0.mode === "batch" ? "Nhập Batch No. rồi bấm Tìm — mọi biểu mẫu đã duyệt ở các khu có Batch này sẽ hiện ra."
        : "Chọn ngày và / hoặc ca, nhập PO nếu có, rồi bấm Tìm. Phiếu ghi nhiều ngày / nhiều ca / nhiều PO vẫn được tìm ra nếu có ít nhất 1 dòng khớp."));
      const term = R.term || "", G = (S.groups || []).map(g => [g, R.rows.filter(r => r.group === g.id)]).filter(x => x[1].length);
      const other = R.rows.filter(r => !(S.groups || []).some(g => g.id === r.group));
      if (other.length) G.push([{ id: "", vi: "Khác" }, other]);
      const crit = R.mode === "batch" ? "Batch " + term : [term ? "PO " + term : null, R.from ? (R.from === R.to ? fmtD(R.from) : fmtD(R.from) + " – " + fmtD(R.to)) : null, R.shift ? shiftLbl(R.shift) : null].filter(Boolean).join(" · ");
      const ids = R.rows.slice(0, 100).map(r => r.id);
      const dl = S.me.canExport && R.rows.length ? h("button", { class: "btn btn-primary btn-sm", type: "button", onclick: () => {
          if (R.rows.length > 100) toast("Tải 100 phiếu đầu (tối đa 100 phiếu / lần) — thu hẹp ngày hoặc khu để tải phần còn lại.");
          location.href = "api/export.xlsx?" + qs({ ids: ids.join(","), trace: crit, term, dfrom: R.mode === "po" ? R.from : "", dto: R.mode === "po" ? R.to : "", dshift: R.mode === "po" ? R.shift : "" }); } }, icon("download"), "Tải về Excel (" + Math.min(100, R.rows.length) + " phiếu)") : null;
      fill(resBox,
        h("div", { class: "trace-sum" }, h("div", null, h("b", null, R.rows.length + " phiếu đã duyệt"), " · " + crit + (R.truncated ? " · (chỉ hiện 300 phiếu mới nhất — thu hẹp điều kiện)" : ""),
          G.length ? h("div", { class: "trace-chips" }, G.map(([g, list]) => h("a", { class: "badge b-out", href: "#trace-" + (g.id || "other"), onclick: e => { e.preventDefault(); const el = document.getElementById("trace-" + (g.id || "other")); if (el) el.scrollIntoView({ behavior: "smooth" }); } }, g.vi + " · " + list.length))) : null), dl),
        R.rows.length ? G.map(([g, list]) => h("section", { class: "card trace-g", id: "trace-" + (g.id || "other") }, h("h3", null, g.vi, h("span", { class: "muted small" }, " · " + list.length + " phiếu")),
          h("div", { class: "tbl-wrap" }, h("table", { class: "list trace-tbl" },
            h("thead", null, h("tr", null, ["Số phiếu", "Biểu mẫu", "Ngày", R.rows.some(x => x.hits.length) ? "Khớp ở" : "Kết quả", "Người duyệt"].map(t => h("th", { scope: "col" }, t)))),
            h("tbody", null, list.map(r => h("tr", { tabindex: "0", onclick: () => { S.fromTrace = r.id; location.hash = "#/s/" + r.id; }, onkeydown: e => { if (e.key === "Enter") { S.fromTrace = r.id; location.hash = "#/s/" + r.id; } } },
              h("td", { "data-l": "Số phiếu" }, h("span", { class: "docno" }, r.doc_no), r.edit_count ? h("span", { class: "badge b-warn" }, "sửa sau duyệt") : null),
              h("td", { "data-l": "Biểu mẫu" }, h("b", null, r.short), " · " + r.en, h("span", { class: "en" }, r.vi)),
              h("td", { "data-l": "Ngày" }, dayShift(r)),
              h("td", { "data-l": r.hits.length ? "Khớp ở" : "Kết quả" }, r.hits.length ? h("ul", { class: "trace-hits" }, r.hits.slice(0, 4).map(x => h("li", null, h("span", { class: "muted" }, x.where + ": "), x.date || x.shift ? h("mark", null, x.value) : hl(x.value, term))),
                  r.hits.length > 4 ? h("li", { class: "muted" }, "+" + (r.hits.length - 4) + " vị trí khác") : null)
                : (r.ng_count ? h("span", { class: "badge b-bad" }, r.ng_count + " Không đạt") : h("span", { class: "badge b-ok" }, "Đạt"))),
              h("td", { "data-l": "Người duyệt" }, r.approved_by_name || "", h("span", { class: "en" }, r.approved_at ? fmtDT(r.approved_at) : "")))))))))
          : h("p", { class: "empty" }, "Không có biểu mẫu đã duyệt nào khớp."));
    }
    setMain(tabbar("trace"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Truy xuất"),
        h("p", { class: "muted", id: "traceHelp" }, "Tìm mọi biểu mẫu ĐÃ DUYỆT ở các khu (CHEM LAB, MICRO LAB, LINE, INCOME) có cùng Batch No. hoặc cùng PO · ngày. Ngày = ngày ghi trong phiếu (cột / ô ngày như bản giấy). Bấm một dòng để xem phiếu."))),
      h("section", { class: "card trace-form" },
        h("div", { class: "seg-row", role: "group", "aria-label": "Cách truy xuất" }, modeBtn("batch", "Theo Batch No."), modeBtn("po", "Theo PO · Ngày · Ca")),
        h("div", { class: "filters trace-f" }, fields, h("button", { class: "btn btn-primary", type: "button", onclick: run }, icon("search"), "Tìm"))),
      S.me.canExport ? h("p", { class: "muted small" }, "Dùng cho tab ", h("b", null, "Tra cứu"), " của app QA Traceability (mở file offline): ",
        h("button", { class: "btn btn-sm", type: "button", title: "Phiếu đã duyệt trong khoảng Từ – Đến ngày ở chế độ PO · Ngày · Ca (bỏ trống = 180 ngày gần nhất), theo Khu đang chọn",
          onclick: () => { location.href = "api/trace-export.json?" + qs({ from: T0.from, to: T0.to || T0.from, group: T0.group }); } }, icon("download"), "Xuất JSON tra cứu"),
        " — file gồm phiếu đã duyệt + biểu mẫu, tối đa 5000 phiếu, không kèm ảnh / chữ ký.") : null,
      resBox);
    paint();
    const first = document.querySelector(".trace-main"); if (first && !T0.res && matchMedia("(pointer: fine)").matches) first.focus();
  }

  /* ================= HUONG DAN NGAN (10/11/2026): Technician + Giam sat; phan cua vai dang dung hien truoc ================= */
  function guideTab() {
    const ol = items => h("ol", { class: "guide-ol" }, items.map(x => h("li", null, x)));
    const ul = items => h("ul", { class: "guide-ul" }, items.map(x => h("li", null, x)));
    const b = x => h("b", null, x);
    const blue = x => h("span", { class: "edited-chip" }, x);
    const tech = h("section", { class: "card guide" }, h("h2", null, "Technician — lập & gửi phiếu"), ol([
      ["Tab ", b("Lập phiếu"), " → gõ vào ô ", b("Tìm biểu mẫu"), " (mã như 39, tên như \"độ ẩm\", chỉ tiêu như pH — không cần dấu; ↓ Enter để mở) hoặc bấm biểu mẫu ở hàng ", b("Hay dùng"),
        ". Cũng có thể chọn khu → chọn biểu mẫu. Phiếu trống hiện ngay bên dưới."],
      ["Điền kết quả và ", b("ngày"), " ở đúng cột / ô ngày của biểu mẫu (như bản giấy). ", b("Bấm vào ô ngày / giờ trống"), " = tự lấy hôm nay / giờ hiện tại, gõ đè để sửa. ",
        "Ngày luôn dạng ", b("dd/mm/yyyy"), " (gõ 1/11/26 tự thành 01/11/2026; ngày sai bị tô đỏ). Phiếu ", b("tự lưu"), "; ô tính (xám) app tự tính."],
      ["Ô ", b("đỏ"), " = ngoài tiêu chuẩn → phải ghi ", b("Ghi chú / Remark"), " của dòng đó."],
      ["Bấm ", b("Submit – Gửi duyệt"), ". Còn thiếu gì (hoặc ngày sai) app liệt kê, bấm vào dòng để nhảy tới chỗ thiếu."],
      ["Phiếu ", b("bị trả lại"), " quay về tab Lập phiếu (mục \"Phiếu của tôi…\") kèm lý do → sửa → gửi lại."],
      ["Phiếu ", b("đang chờ duyệt"), " cần sửa: mở phiếu → ", b("Sửa phiếu"), " → sửa → ", b("Lưu thay đổi"), ". Phiếu vẫn chờ duyệt, giám sát thấy ghi chú \"đã sửa sau khi gửi\" và giá trị trước → sau."],
      ["Phiếu ", b("đã duyệt"), " cần sửa: mở phiếu → ", b("Yêu cầu sửa"), " → sửa ô → ", b("Gửi yêu cầu sửa"), " (ghi lý do). Chỉ có hiệu lực khi Giám sát / Admin duyệt; trong lúc chờ có thể ", b("Rút yêu cầu"), "."],
      ["Tab ", b("⚠ số"), " (nếu có) = phiếu ", b("còn thiếu"), " theo tần suất của biểu mẫu → bấm để xem ngày / tuần / tháng nào thiếu → ", b("Lập phiếu"), " bổ sung."]]),
      h("p", { class: "guide-tip" }, b("Chữ ký: "), "bấm ", b("✍ Chữ ký"), " trên đầu trang để vẽ / tải ảnh chữ ký — tự in lên phiếu khi bạn gửi duyệt hoặc phê duyệt."),
      h("p", { class: "guide-tip" }, b("F033 vi sinh thành phẩm: "), "bấm ", b("Chọn từ SAP"), " dưới bảng → chọn Sampling point → chọn batch (gần ngày lấy mẫu nhất ở trên) → SSCC đầu + bước nhảy (mặc định 3) + số mẫu → xem trước → ", b("Điền vào bảng"), ". SSCC chạy tiếp sang batch kế tiếp cùng PO."),
      h("p", { class: "guide-tip" }, b("Mẹo: "), "Sao chép phiếu cũ (nút Sao chép) · dán nhiều ô từ Excel bằng Ctrl+V · thêm mẫu / dòng bằng nút ", b("Thêm"),
        " · phiếu Release: chỉ tiêu không kiểm chọn ", b("NA"), ", có NOT OK thì không chọn được UD-001."));
    const sup = h("section", { class: "card guide" }, h("h2", null, "Giám sát — duyệt phiếu của khu"), ol([
      ["Tab ", b("Chờ duyệt"), ": số đỏ = việc cần bạn xử lý (phiếu chờ duyệt + yêu cầu sửa). Ô ", b("Chỉ khu tôi giám sát"), " đang tick (bỏ tick để xem mọi khu). Phiếu cũ nhất ở trên."],
      ["Mở phiếu → xem các ô đỏ và ghi chú → cuối trang bấm ", b("Phê duyệt"), " hoặc ", b("Trả lại"), " (ghi lý do ≥ 5 ký tự)."],
      ["Phiếu có mục ", b("Không đạt"), ": phải ghi ý kiến / hành động xử lý khi phê duyệt."],
      ["Không duyệt được phiếu do chính mình lập / gửi / đã sửa khi chờ duyệt — cần giám sát khác hoặc Admin."],
      ["Phiếu có cảnh báo ", b("đã sửa sau khi gửi duyệt"), ": xem Nhật ký phê duyệt cuối trang (trước → sau). Nếu bạn đang mở bản cũ mà người lập vừa sửa, app chặn duyệt và tải lại bản mới."],
      ["Mục ", b("Yêu cầu sửa phiếu đã duyệt"), " (đầu tab Chờ duyệt) → ", b("Xem & duyệt"), ": đọc danh sách cũ → mới + lý do → ", b("Duyệt sửa"), " hoặc ", b("Từ chối"),
        " (ghi lý do). Không duyệt được yêu cầu do chính mình gửi. Bạn cũng có thể tự gửi ", b("Yêu cầu sửa"), " — một giám sát / Admin khác sẽ duyệt."],
      ["Tab ", b("⚠"), ": kiểm tra phiếu còn thiếu của khu mình, nhắc Technician lập bổ sung."]]),
      h("p", { class: "guide-tip" }, b("Xuất Excel: "), "tab Đã duyệt → lọc / tick phiếu → ", b("Xuất Excel theo mẫu"), " (bố cục như bản giấy)."),
      h("p", { class: "guide-tip" }, b("Truy xuất: "), "tab ", b("Truy xuất"), " → nhập Batch No. (hoặc PO · ngày · ca) → Tìm: hiện mọi phiếu đã duyệt ở các khu → ", b("Tải về Excel"), " (sheet tổng hợp + từng phiếu)."),
      h("p", { class: "guide-tip" }, b("Product Release: "), "tab ", b("Product Release"), " → chọn Powder / Liquid / Oil → mở batch → ", b("Nhập kết quả SAP"),
        " (dán bảng kết quả kiểm hoặc tải file Excel) → xem trước → Ghi vào batch → app chấm OK / Not OK theo tiêu chuẩn CodeLink → ", b("Lập phiếu F142 / F151 / F143"),
        " (điền sẵn) → kiểm tra, chọn DECISION → gửi duyệt. Batch mới: ", b("Lấy batch mới từ tab SAP"), " hoặc ", b("Thêm batch"), "."));
    const mgr = h("section", { class: "card guide" }, h("h2", null, "Admin & Manager — biểu mẫu, tần suất"), ol([
      [b("Admin"), " sửa biểu mẫu: ", b("Quản trị → Template chuẩn"), " → chọn biểu mẫu → sửa (tên cột, đơn vị, bắt buộc, tiêu chuẩn min – max…) → ", b("Lưu nháp"), " → ", b("Xem trước"),
        " → ", b("Gửi Manager duyệt"), " (ghi nội dung thay đổi). Bản nháp bị khóa đến khi Manager xử lý; cần sửa tiếp thì ", b("Rút yêu cầu duyệt"), "."],
      [b("Manager"), ": tab ", b("Chờ duyệt"), " → mục ", b("Biểu mẫu chờ Manager duyệt"), " → xem bảng so sánh (phần đề nghị ", blue("tô xanh"), ") → ", b("Duyệt & ban hành"),
        " (tăng version, ", b("ngày hiệu lực = ngày duyệt"), ") hoặc ", b("Từ chối"), " (ghi lý do). Không duyệt được bản do chính mình gửi."],
      ["Ai là Manager: Admin chọn ở tab ", b("Người dùng"), " → thẻ ", b("Manager duyệt biểu mẫu"), " (để trống = Trưởng phòng)."],
      [b("Admin"), " đặt tần suất: ", b("Quản trị → Tần suất biểu mẫu"), " → mỗi biểu mẫu chọn Hằng ngày / Hằng tuần / Hằng tháng / Theo sự kiện / Không theo dõi + số phiếu tối thiểu mỗi kỳ (\"mỗi ca\" = Hằng ngày, 3) → ",
        b("Lưu tần suất"), ". Kỳ đã qua mà thiếu → tab ⚠ cho Technician & Giám sát khu."]]));
    const me = S.me, isSup = me.canApprove && !me.isAdmin, isTech = me.canEdit && !me.isAdmin;
    const order = me.isAdmin || me.isManager ? [mgr, sup, tech] : isSup && !isTech ? [sup, tech] : [tech, sup];
    const who = h("div", { class: "alert alert-info" }, "Bạn đang là ", b(me.roleLabel || me.role), me.isAdmin ? " (toàn quyền)" : [" · ", b(scopeText() || "chỉ xem")],
      me.isManager ? [" · ", b("Manager duyệt biểu mẫu")] : null,
      ". Mỗi phiếu ghi \"Giám sát khu …\" để biết ai duyệt. Cần thêm quyền / đổi khu: liên hệ người Quản lý tab QA Form.");
    const common = h("section", { class: "card guide" }, h("h2", null, "Trạng thái, tô xanh, lịch sử, in"), ul([
      [statusBadge("draft"), " đang soạn (tự lưu) → ", statusBadge("submitted"), " đã gửi, chờ giám sát → ", statusBadge("approved"), " đã duyệt, khóa phiếu (sửa chỉ qua Yêu cầu sửa)."],
      [statusBadge("returned"), " giám sát trả lại, technician sửa và gửi lại · ", statusBadge("cancelled"), " Admin hủy, chỉ để tra cứu."],
      [blue("Ô tô xanh"), " trên phiếu đã duyệt = ô đã sửa sau duyệt (rê chuột: giá trị cũ, người yêu cầu, người duyệt). ", blue("Cột / ô tiêu đề xanh"),
        " trên phiếu mới = phần biểu mẫu vừa đổi ở version mới (30 ngày đầu)."],
      ["Tab ", b("History changes"), ": ", b("Sửa thông tin phiếu"), " (yêu cầu sửa, duyệt / từ chối sửa, mở lại, trả lại, hủy) và ", b("Sửa biểu mẫu"),
        " (gửi duyệt, Manager duyệt & ban hành / từ chối) — lọc theo ngày, biểu mẫu."],
      [b("In / Excel"), ": mỗi trang có chân trang ", b("mã biểu mẫu · Ver · Effective date · số phiếu"), " và ", b("Trang x/y"), " (in bằng Chrome / Edge)."]]));
    setMain(tabbar("guide"), who, ...order, common);
  }

  /* ================= TAB 1: LAP CHECKLIST ================= */
  /* ---------- Tim bieu mau thong minh + "Hay dung" (11/11/2026) ----------
     Go ma (39, F039, QA.F.039), ten VN / EN, khong dau ("do am", "can ky thuat"), ten cot / chi tieu ("conductivity", "tu dong", "UD-001").
     Diem: trung ma > dau tu cua ten > chua trong ten > nhom > tu khoa; cong them theo so lan chinh nguoi do da lap (may chu dem 180 ngay). */
  const fold = x => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const gVi = id => ((S.groups || []).find(g => g.id === id) || {}).vi || "";
  const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function useScore(x) {                                   // hay dung: so lan, giam dan theo do cu (30 ngay ~ giam 1/2)
    if (!x.use) return 0;
    const days = Math.max(0, (Date.now() - new Date(x.use.at).getTime()) / 864e5);
    return x.use.n / (1 + days / 30);
  }
  const frequent = n => S.forms.filter(x => x.use && x.canCreate !== false).sort((a, b) => useScore(b) - useScore(a)).slice(0, n || 6);
  function searchForms(q) {
    const toks = fold(q).split(/[\s,;/]+/).filter(Boolean);
    if (!toks.length) return [];
    const out = [];
    for (const x of S.forms) {
      const id = fold(x.code + " " + x.short), name = fold(x.vi + " " + x.en), grp = fold(gVi(x.group)), kw = fold(x.kw);
      const num = Number((/\d+/.exec(x.short) || [])[0]);
      let sc = 0, hit = null, all = true;
      for (const t of toks) {
        let p = 0;
        if (/^\d+$/.test(t) && Number(t) === num) p = 100;
        else if (id.includes(t)) p = 60;
        else if (new RegExp("(^|[^a-z0-9])" + esc(t) + "($|[^a-z0-9])").test(name)) p = 35;   // trung ca tu (vd "ph" -> pH, khong phai "phuong phap")
        else if (new RegExp("(^|[^a-z0-9])" + esc(t)).test(name)) p = 25;
        else if (name.includes(t)) p = 12;
        else if (grp.includes(t)) p = 8;
        else if (kw.includes(t)) { p = 5; if (!hit) hit = (x.kw || "").split(" · ").find(seg => fold(seg).includes(t)) || null; }
        if (!p) { all = false; break; }
        sc += p;
      }
      if (all) out.push({ x, sc: sc + Math.min(20, useScore(x) * 3) - (x.canCreate === false ? 5 : 0), hit });
    }
    return out.sort((a, b) => b.sc - a.sc).slice(0, 8);
  }
  function finder(cur) {
    const box = h("div", { class: "finder" });
    const list = h("ul", { class: "finder-list", id: "finderList", role: "listbox", hidden: true });
    let items = [], act = -1;
    const go = x => { location.hash = "#/new/" + x.short; };
    const paintList = (rows, title) => {
      items = rows; act = rows.length ? 0 : -1;
      fill(list, title ? h("li", { class: "finder-h", role: "presentation" }, title) : null,
        rows.length ? rows.map((r, i) => h("li", { role: "option", id: "fo" + i, class: "finder-it" + (i === act ? " on" : ""), "aria-selected": String(i === act),
          onmousedown: e => { e.preventDefault(); go(r.x); } },
          h("span", { class: "finder-code" }, r.x.short),
          h("span", { class: "finder-txt" }, h("b", null, r.x.en), h("small", null, r.x.vi + (r.hit ? " · khớp: " + r.hit.slice(0, 60) : ""))),
          h("span", { class: "finder-tags" }, gVi(r.x.group) ? h("span", { class: "badge b-out" }, gVi(r.x.group)) : null,
            r.x.use ? h("span", { class: "badge b-info", title: "Bạn đã lập " + r.x.use.n + " phiếu trong 180 ngày" }, "đã dùng " + r.x.use.n) : null,
            S.me.canEdit && r.x.canCreate === false ? h("span", { class: "badge b-neu" }, "chỉ xem") : null)))
          : h("li", { class: "finder-empty", role: "presentation" }, "Không tìm thấy biểu mẫu phù hợp — thử mã số (vd 39) hoặc tên khác."));
      list.hidden = false; inp.setAttribute("aria-expanded", "true");
      inp.setAttribute("aria-activedescendant", act >= 0 ? "fo" + act : "");
    };
    const mark = () => { list.querySelectorAll(".finder-it").forEach((li, i) => { li.classList.toggle("on", i === act); li.setAttribute("aria-selected", String(i === act)); });
      inp.setAttribute("aria-activedescendant", act >= 0 ? "fo" + act : ""); const el = list.querySelector(".finder-it.on"); if (el) el.scrollIntoView({ block: "nearest" }); };
    const update = () => {
      const q = inp.value.trim();
      if (q) return paintList(searchForms(q));
      const fr = frequent(6).map(x => ({ x }));
      if (fr.length) paintList(fr, "Bạn hay dùng"); else { list.hidden = true; inp.setAttribute("aria-expanded", "false"); }
    };
    const inp = h("input", { type: "search", id: "formFind", class: "finder-in", role: "combobox", "aria-autocomplete": "list", "aria-controls": "finderList", "aria-expanded": "false",
      placeholder: "Tìm biểu mẫu: mã (39, F158), tên (độ ẩm, cân, release…), chỉ tiêu (pH, conductivity)", autocomplete: "off",
      oninput: update, onfocus: update, onblur: () => setTimeout(() => { list.hidden = true; inp.setAttribute("aria-expanded", "false"); }, 120),
      onkeydown: e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (list.hidden) update(); if (!items.length) return; e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length; mark(); }
        else if (e.key === "Enter") { if (items[act]) { e.preventDefault(); go(items[act].x); } }
        else if (e.key === "Escape") { inp.value = ""; list.hidden = true; inp.setAttribute("aria-expanded", "false"); }
      } });
    const fr = frequent(5);
    const freqRow = fr.length ? h("div", { class: "freq-row", role: "group", "aria-label": "Biểu mẫu bạn hay dùng" }, h("span", { class: "freq-l" }, "Hay dùng:"),
      fr.map(x => h("a", { class: "freq-chip" + (cur && cur.short === x.short ? " on" : ""), href: "#/new/" + x.short, title: x.code + " · " + x.vi + " — đã lập " + x.use.n + " phiếu" },
        h("b", null, x.short), " ", x.en))) : null;
    return fill(box, h("div", { class: "finder-wrap" }, icon("search"), inp, list), freqRow);
  }

  /* ---- 06/12/2026: "Nhập kết quả" từ app Quản lý mẫu lưu ----
     Link: #/kq?lab=chem|micro|line|income&batch=&pdate=dd/mm/yyyy&d=dd/mm/yyyy&wk=&desc=FD-452&code=&name=&recipe=
     -> chon san nhom Lab; moi phieu MOI lap (khi con banner) duoc dien dong dau: Tuan, Ngay thuc hien, Mo ta mau, Batch code, Ngay san xuat */
  function kqStart(qsStr) {
    const p = new URLSearchParams(qsStr), q = {};
    ["lab", "batch", "sscc", "po", "pdate", "d", "wk", "desc", "code", "name", "recipe"].forEach(k => { q[k] = (p.get(k) || "").trim(); });
    S.kq = q.batch ? q : null;
    if (S.kq) sessionStorage.setItem("qaf_kq", JSON.stringify(S.kq)); else sessionStorage.removeItem("qaf_kq");
    if (S.kq && (S.groups || []).some(g => g.id === q.lab)) S.grp = q.lab;
    history.replaceState(null, "", "#/new");
    return newTab(null);
  }
  function kqClear() { S.kq = null; sessionStorage.removeItem("qaf_kq"); route(); }
  function kqBanner() {
    const q = S.kq; if (!q) return null;
    const g = ((S.groups || []).find(x => x.id === q.lab) || {}).vi || q.lab;
    return h("div", { class: "alert alert-info kq-banner" },
      h("div", null, h("b", null, "Nhập kết quả lô " + q.batch), q.sscc ? " (SSCC " + q.sscc + ")" : "", " · ", g,
        h("div", { class: "muted" }, ["Mô tả mẫu: " + (q.desc || "—"), "PO: " + (q.po || "—"), "Ngày sản xuất: " + (q.pdate || "—"), "Ngày thực hiện: " + q.d, "Tuần " + q.wk].join(" · ")),
        h("div", { class: "muted" }, "Chọn biểu mẫu bên trên — phiếu mới sẽ tự điền các thông tin này vào dòng đầu.")),
      h("button", { class: "btn btn-sm", type: "button", onclick: kqClear }, icon("x"), "Bỏ"));
  }
  /* 09/12/2026: o tu suy ra trong "Thong tin mau":
     custOf: Customer theo PO (bat dau 7 = INS, 6 = LDC; chi ghi de khi o trong / dang la gia tri tu dong)
     ssccOf: SSCC = PO + 5 so — go 1 / 01 / 001 roi roi o -> PO00001; doi PO thi SSCC doi theo (giu 5 so cuoi) */
  function infoDerive(form, ex, srcK, done) {
    const digits = v => String(v || "").replace(/\D/g, "");
    for (const y of form.fields || []) {
      if (y.custOf && (!srcK || srcK === y.custOf)) {
        const po = String(ex[y.custOf] || "").trim(), c = /^7/.test(po) ? "INS" : /^6/.test(po) ? "LDC" : "", cur = String(ex[y.k] || "").trim();
        if (!cur || cur === "INS" || cur === "LDC") ex[y.k] = c;
      }
      if (y.ssccOf) {
        const po = digits(ex[y.ssccOf]), s = String(ex[y.k] || "").trim();
        if (!po || !s) continue;
        if (/^\d{1,5}$/.test(s) && done && (!srcK || srcK === y.k || srcK === y.ssccOf)) ex[y.k] = po + s.padStart(5, "0");
        else if (srcK === y.ssccOf && /^\d{6,}$/.test(s)) ex[y.k] = po + s.slice(-5);
      }
    }
  }
  function kqFill(doc) {
    const q = S.kq; if (!q || doc.form.kind !== "grid") return 0;
    const V = { wk: q.wk, d: q.d, desc: q.desc, po: q.po, batch: q.sscc ? "SSCC: " + q.sscc + "\n" + q.batch : q.batch, pdate: q.pdate, mfg: q.pdate, lot: q.batch };   // Batch code: dong SSCC mau luu o tren
    if (q.lab === "micro") {                                 // 06/12/2026: Micro (F033 / F171): Sample Name = tien to + Recipe nhu Chem Lab; SSCC / Time de nguoi dung nhap
      V.name = q.desc; V.sdate = q.pdate;                    // Sampling date = MFG cua mau luu; PO lay nhu Chem Lab
    }
    let n = 0;
    const ex = doc.data.extra = doc.data.extra || {};
    for (const f of doc.form.fields || []) {
      if (ex[f.k]) continue;
      if (f.kq && q[f.kq]) { ex[f.k] = q[f.kq]; n++; }                       // 09/12/2026: o "Thong tin mau" (Full Report) lay tu lo mau luu
      else if (f.k === "batch" && f.type !== "date") { ex[f.k] = q.batch; n++; }
    }
    infoDerive(doc.form, ex, null, true);
    const t0 = (doc.form.tables || [])[0], r0 = t0 && (doc.data[t0.key] || [])[0];
    if (r0) for (const c of t0.cols) {
      const v = V[c.k]; if (!v || c.rep || String(r0[c.k] || "").trim()) continue;
      if (!["text", "date", "num"].includes(c.type) && !(c.type === "sel" && (c.options || []).includes(v))) continue;
      r0[c.k] = v; n++;
    }
    return n;
  }

  async function newTab(short) {
    await refreshKpi();
    if (!short) { try { S.forms = (await api("GET", "api/forms")).forms; } catch (e) { /* giu danh sach cu */ } }   // cap nhat "Hay dung"
    const f = short ? S.forms.find(x => x.short === short) : null;
    const GROUPS = (S.groups || []).map(g => { const list = S.forms.filter(x => x.group === g.id).map(x => x.short);
      return [g.id, g.vi, list.length + " biểu mẫu · " + (g.en || ""), list]; });
    const grpOf = short => (GROUPS.find(g => g[3].includes(short)) || ["other"])[0];
    if (f) S.grp = grpOf(f.short);                                   // mo phieu thi nhom tu nhay theo phieu
    const opt = x => h("option", { value: x.short }, x.code + " · " + x.en + " — " + x.vi + (S.me.canEdit && x.canCreate === false ? " (ngoài phạm vi — chỉ xem)" : ""));
    const other = S.forms.filter(x => !GROUPS.some(g => g[3].includes(x.short)));
    const sel = h("select", { id: "formSel", class: "form-select", "aria-describedby": "formHint",
      onchange: e => { location.hash = e.target.value ? "#/new/" + e.target.value : "#/new"; } },
      h("option", { value: "" }, "— Chọn biểu mẫu cần điền —"));
    const fillSel = () => {
      const keep = sel.value; while (sel.options.length > 1) sel.remove(1);
      const add = (label, list) => { if (!list.length) return; const og = h("optgroup", { label }, list.map(opt)); sel.appendChild(og); };
      if (S.grp && S.grp !== "other") { const g = GROUPS.find(x => x[0] === S.grp); S.forms.filter(x => g[3].includes(x.short)).forEach(x => sel.appendChild(opt(x))); }
      else { GROUPS.forEach(g => add(g[1], S.forms.filter(x => g[3].includes(x.short)))); add("Khác", other); }
      sel.value = keep && [...sel.options].some(o => o.value === keep) ? keep : "";
    };
    const chips = h("div", { class: "grp-row", role: "group", "aria-label": "Nhóm biểu mẫu" },
      [["", "Tất cả", ""]].concat(GROUPS.map(g => [g[0], g[1], g[2]])).map(g => h("button", { type: "button", class: "grp-chip" + ((S.grp || "") === g[0] ? " on" : ""), "aria-pressed": String((S.grp || "") === g[0]),
        onclick: () => { S.grp = g[0]; chips.querySelectorAll(".grp-chip").forEach(c => { const on = c.dataset.g === g[0]; c.classList.toggle("on", on); c.setAttribute("aria-pressed", String(on)); }); fillSel(); } },
        h("b", null, g[1]), g[2] ? h("small", null, g[2]) : null)));
    chips.querySelectorAll(".grp-chip").forEach((c, i) => { c.dataset.g = i === 0 ? "" : GROUPS[i - 1][0]; });
    fillSel();
    sel.value = f ? f.short : "";
    const DUE = { never: ["Chưa có phiếu duyệt", "b-warn"], overdue: ["Quá hạn", "b-bad"], soon: ["Sắp đến hạn", "b-warn"], ok: ["Trong hạn", "b-ok"] };
    const meta = f ? h("div", { class: "selmeta", id: "formHint" },
      h("span", { class: "badge b-out" }, f.code + " · v" + f.version), h("span", { class: "badge b-out" }, "Tần suất: " + f.freq.vi),
      f.due ? h("span", { class: "badge " + DUE[f.due.state][1] }, DUE[f.due.state][0] + (f.due.date ? " · hạn " + fmtD(f.due.date) : "")) : null,
      f.last ? h("span", { class: "muted" }, "Duyệt gần nhất " + fmtD(f.last)) : null)
      : h("p", { class: "muted", id: "formHint" }, S.me.canEdit ? "Chọn một biểu mẫu, phiếu trống sẽ hiện ngay bên dưới để điền." + (lapText() ? " Bạn được lập phiếu khu: " + lapText() + "." : "") : "Bạn không có quyền lập phiếu: chọn biểu mẫu để xem phiếu trống, hoặc mở tab Chờ duyệt / Đã duyệt để xem phiếu đã lập.");

    const picker = h("section", { class: "card picker" },
      h("label", { for: "formFind", class: "picker-l" }, "Biểu mẫu", h("small", null, "Gõ để tìm, hoặc chọn nhóm rồi chọn phiếu")), h("div", { class: "picker-r" }, finder(f), chips, sel, meta));

    if (!f) {
      setMain(tabbar("new"), picker, kqBanner(), S.me.canEdit ? await openList() : null);
      return;
    }
    const form = await fullForm(f.code, f.version);
    D = newDoc(form);
    if (!S.me.canEdit || f.canCreate === false) {     // v1.9.8: chi xem (hoac bieu mau ngoai pham vi duoc giao) — xem phieu trong, khong nhap / khong luu
      Object.assign(D, { edit: false, preview: { blank: true, back: "#/new", label: f.code + " v" + f.version }, perms: {} });
      setMain(tabbar("new"), picker, h("div", { class: "alert alert-info" }, S.me.canEdit
        ? "Biểu mẫu " + f.short + " nằm ngoài khu lập phiếu của bạn (" + lapText() + ") — đây là phiếu trống để tham khảo, không nhập / không lưu được."
        : "Vai trò của bạn (" + (S.me.roleLabel || "Chỉ xem") + ") không lập phiếu — đây là phiếu trống để tham khảo, không nhập / không lưu được."));
      renderDoc();
      return;
    }
    const nKq = kqFill(D);
    setMain(tabbar("new"), picker, kqBanner());
    renderDoc();
    if (nKq) { dirty(); toast("Đã điền sẵn " + nKq + " ô cho lô " + S.kq.batch); }
  }

  // Phieu dang soan / bi tra lai cua toi
  async function openList() {
    let r;
    try { r = await api("GET", "api/submissions?status=open&mine=1"); } catch (e) { return h("div", { class: "alert alert-bad" }, e.message); }
    if (!r.rows.length) return null;
    return h("section", { class: "card mt" }, h("h2", { class: "card-h" }, "Phiếu của tôi chưa gửi duyệt / bị trả lại"),
      listTable(r.rows, ["doc", "date", "product", "prog", "status", "note"]));
  }

  // STD mac dinh lay tu template; nguoi dung sua truc tiep tren phieu (data.std). Phieu cu chua co std -> dien mac dinh.
  const stdDefault = form => { const t = form.std || {}; return { acnTarget: String(t.acnTarget ?? ""), acnTol: String(t.acnTol ?? ""), acnDiff: "2", moistMax: String(t.moistMax ?? ""), moistDiff: "0.1" }; };
  function recDefaults(d, form) {
    d.std = d.std || stdDefault(form); d.startNo = Number(d.startNo) || 0;
    if (form.stock) { const st = d.stock = d.stock || {}; st.gc = st.gc || []; st.rc = st.rc || [];
      for (let i = 0; i < form.stock.gcSilos; i++) st.gc[i] = st.gc[i] || {}; for (let i = 0; i < form.stock.rcSilos; i++) st.rc[i] = st.rc[i] || {}; }
  }
  function newDoc(form) {
    const header = { date: todayVN(), shift: form.noHead ? "" : S.shifts[0] };
    const blank = n => Array.from({ length: n }, () => ({}));   // nhu ban giay: san cac dong trong
    const data = form.kind === "record" ? Object.assign({ rows: blank(5), qrows: blank(3), extra: {}, std: stdDefault(form), startNo: 0 }, form.stock ? { stock: {} } : {})
      : form.kind === "grid" ? Core.blankGrid(form) : { values: {}, extra: {} };
    if (form.kind === "record") recDefaults(data, form);
    return { id: null, isNew: true, form, header, data, photos: [], events: [], rev: 0, dirty: false, saving: null, timer: null, newSet: newSetOf(form),
      sub: { status: "draft", doc_no: null, created_by_name: S.me.name },
      perms: { edit: true, submit: true, decide: false, reopen: false, remove: false }, edit: true };
  }

  /* ================= TAB 2 + 3: DANH SACH ================= */
  async function listTab(kind) {
    await refreshKpi();
    const F = S.filt[kind];
    setMain(tabbar(kind), h("p", { class: "loading" }, "Đang tải…"));
    let r;
    try { r = await api("GET", "api/submissions?" + qs(Object.assign({ status: { pending: "submitted", approved: "approved", cancelled: "cancelled" }[kind] }, F))); }
    catch (e) { return setMain(tabbar(kind), h("div", { class: "alert alert-bad" }, e.message)); }
    const apply = () => { F.page = 1; keepFilt(); listTab(kind); };
    const sel = (key, label, opts) => { const s = h("select", { id: "fl_" + key, onchange: e => { F[key] = e.target.value; apply(); } }, opts.map(o => h("option", { value: o[0] }, o[1]))); s.value = F[key] || ""; return h("label", { for: "fl_" + key }, label, s); };
    const date = (key, label) => h("label", { for: "fl_" + key }, label, h("input", { id: "fl_" + key, type: "date", value: F[key] || "", onchange: e => { F[key] = e.target.value; apply(); } }));
    let t;
    const filters = h("div", { class: "filters" },
      date("from", "Từ ngày"), date("to", "Đến ngày"),
      hasShift() ? sel("shift", "Ca", [["", "Tất cả ca"]].concat(S.shifts.map(s => [s, shiftLbl(s)]))) : null,
      (S.groups || []).length ? sel("group", "Nhóm", [["", "Tất cả nhóm"]].concat(S.groups.map(g => [g.id, g.vi]))) : null,
      kind === "pending" && supLimited() ? h("label", { class: "chk-inline" },
        h("input", { type: "checkbox", checked: F.area === "mine" || null, onchange: e => { F.area = e.target.checked ? "mine" : ""; apply(); } }), " Chỉ khu tôi giám sát (" + supText() + ")") : null,
      sel("form", "Loại biểu mẫu", [["", "Tất cả biểu mẫu"]].concat(S.forms.filter(f => !F.group || f.group === F.group).map(f => [f.code, f.code + " · " + f.en]))),
      kind !== "pending" ? h("label", { class: "grow", for: "fl_q" }, "Tìm số phiếu, mẫu, batch, người lập",
        h("input", { id: "fl_q", type: "search", value: F.q || "", oninput: e => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value; apply(); }, 400); } })) : null,
      (F.from || F.to || F.shift || F.form || F.q || F.group) ? h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => { Object.assign(F, { from: "", to: "", shift: "", form: "", q: "", group: "" }); apply(); } }, "Xóa lọc") : null);

    const isAdm = S.me.isAdmin;
    S.sel = new Set([...(S.sel || [])].filter(id => r.rows.some(x => x.id === id)));
    S.paintExport = null;
    const head = kind === "pending"
      ? h("div", { class: "section-h" }, h("div", null, h("h2", null, "Biểu mẫu chờ kiểm duyệt"),
          h("p", { class: "muted" }, S.me.canApprove ? "Phiếu cũ nhất ở trên cùng. Mở phiếu để Phê duyệt hoặc Trả lại." : "Phiếu đã gửi, đang chờ Người kiểm tra duyệt.")),
          isAdm ? cancelBtn(r) : null)
      : kind === "cancelled"
        ? h("div", { class: "section-h" }, h("div", null, h("h2", null, "Phiếu đã hủy"), h("p", { class: "muted" }, "Phiếu bị Admin hủy được giữ lại để tra cứu; không tính vào thống kê, không xuất Excel."),
          isAdm ? h("div", { class: "exportbox" }, purgeBtns(r)) : null))
        : h("div", { class: "section-h" }, h("div", null, h("h2", null, "Biểu mẫu đã duyệt"), h("p", { class: "muted" }, "Lọc theo ngày, ca và loại biểu mẫu. Bấm vào phiếu để xem bản đầy đủ.")),
          h("div", { class: "exportbox" }, S.me.canExport ? exportBox(F, r) : null, isAdm ? cancelBtn(r) : null));

    const cols = kind === "pending" ? (isAdm ? ["sel", "doc", "date", "product", "prog", "by", "sentAt", "action"] : ["doc", "date", "product", "prog", "by", "sentAt", "action"])
      : kind === "cancelled" ? (isAdm ? ["sel", "doc", "date", "product", "by", "cancel"] : ["doc", "date", "product", "by", "cancel"]) : ["sel", "doc", "date", "product", "prog", "by", "appr"];
    const m = r.meta, pages = Math.max(1, Math.ceil(m.total / m.size));
    const go = p => { F.page = p; listTab(kind); };
    const extraBox = kind === "pending" ? h("div", null) : null;
    if (extraBox) pendingExtras(extraBox);
    setMain(tabbar(kind), head, extraBox, h("section", { class: "card" }, filters,
      r.rows.length ? listTable(r.rows, cols) : h("p", { class: "empty" }, kind === "pending" ? "Không có biểu mẫu nào đang chờ duyệt." : kind === "cancelled" ? "Chưa có phiếu nào bị hủy." : "Không có biểu mẫu đã duyệt khớp bộ lọc."),
      h("div", { class: "pager" }, m.total + " phiếu",
        pages > 1 ? [h("button", { class: "btn btn-sm", type: "button", disabled: m.page <= 1, onclick: () => go(m.page - 1) }, "Trước"),
          "Trang " + m.page + "/" + pages, h("button", { class: "btn btn-sm", type: "button", disabled: m.page >= pages, onclick: () => go(m.page + 1) }, "Sau")] : null)));
  }
  const qs = o => Object.entries(o).filter(([, v]) => v !== "" && v !== undefined && v !== null).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");

  function exportBox(F, r) {
    const n = () => (S.sel ? S.sel.size : 0);
    const lbl = h("span");
    const paint = () => { lbl.textContent = n() ? "Xuất Excel theo mẫu (" + n() + " phiếu đã chọn)" : "Xuất Excel theo mẫu (" + r.meta.total + " phiếu theo bộ lọc)"; };
    paint(); S.paintExport = () => { paint(); if (S.paintCancel) S.paintCancel(); };
    return h("span", { class: "exportbox" },
      h("button", { class: "btn btn-primary btn-sm", type: "button", disabled: !r.meta.total, onclick: async () => {
        if (n()) return exportXlsx([...S.sel]);
        if (r.meta.total > 100) return toast("Tối đa 100 phiếu mỗi lần xuất. Thu hẹp bộ lọc hoặc tick chọn phiếu.", true);
        exportXlsx(null, Object.assign({ status: "approved" }, F));
      } }, icon("xls"), lbl),
      exportBtn(F));
  }
  // Huy phieu hang loat (chi User admin): tick chon phieu o cot dau roi bam nut
  function cancelBtn(r) {
    const b = h("button", { class: "btn btn-sm btn-danger-o", type: "button", onclick: () => cancelDocs([...S.sel]) }, icon("x"), "Hủy phiếu đã chọn");
    const paint = () => { const n = S.sel ? S.sel.size : 0; b.disabled = !n; b.lastChild.textContent = n ? "Hủy phiếu đã chọn (" + n + ")" : "Hủy phiếu đã chọn"; b.title = n ? "" : "Tick chọn phiếu ở cột đầu tiên"; };
    paint(); S.paintCancel = paint; if (!S.paintExport) S.paintExport = paint;
    return b;
  }
  // Xoa phieu da huy (chi User admin): xoa cac phieu da tick hoac xoa toan bo tab Da huy
  function purgeBtns(r) {
    const b = h("button", { class: "btn btn-sm btn-danger-o", type: "button", onclick: () => purgeDocs([...S.sel], false, r.meta.total) }, icon("trash"), "Xóa phiếu đã chọn");
    const all = h("button", { class: "btn btn-sm btn-danger", type: "button", disabled: !r.meta.total, onclick: () => purgeDocs([], true, r.meta.total) }, icon("trash"), "Xóa toàn bộ");
    const paint = () => { const n = S.sel ? S.sel.size : 0; b.disabled = !n; b.lastChild.textContent = n ? "Xóa phiếu đã chọn (" + n + ")" : "Xóa phiếu đã chọn"; b.title = n ? "" : "Tick chọn phiếu ở cột đầu tiên"; };
    paint(); S.paintExport = paint;
    return [b, all];
  }
  async function purgeDocs(ids, all, total) {
    const n = all ? total : ids.length; if (!n) return;   // toan bo: moi phieu da huy, khong phu thuoc bo loc
    const v = await dialog({ title: all ? "Xóa toàn bộ phiếu đã hủy?" : "Xóa " + n + " phiếu đã chọn?",
      intro: (all ? "Xóa TẤT CẢ phiếu trong tab Đã hủy, kể cả phiếu không hiện do bộ lọc / trang khác. " : "") + "Phiếu sẽ biến mất khỏi tab Đã hủy và không xem lại được trên ứng dụng. Thao tác không hoàn tác được. Hệ thống vẫn lưu vết người xóa trong cơ sở dữ liệu.",
      fields: [{ key: "ok", label: "Gõ XOA để xác nhận", type: "text", req: true, placeholder: "XOA" }],
      validate: x => (x.ok.toUpperCase() !== "XOA" ? "Gõ chữ XOA để xác nhận." : null), ok: all ? "Xóa toàn bộ" : "Xóa phiếu", okClass: "btn-danger" });
    if (!v) return;
    try {
      const r = await api("POST", all ? "api/submissions/purge-all" : "api/submissions/purge", all ? {} : { ids });
      S.sel = new Set(); toast("Đã xóa " + r.deleted + " phiếu đã hủy" + (r.skipped ? " (bỏ qua " + r.skipped + ")" : ""), false);
      route();
    } catch (e) { toast(e.message, true); }
  }
  async function cancelDocs(ids) {
    if (!ids.length) return;
    const v = await dialog({ title: "Hủy " + ids.length + " phiếu đã chọn?",
      intro: "Phiếu bị hủy không còn tính vào thống kê, không xuất Excel. Thao tác không hoàn tác được; phiếu vẫn được giữ trong tab Đã hủy cùng lý do và người hủy.",
      fields: [{ key: "reason", label: "Lý do hủy", type: "textarea", req: true, placeholder: "VD: Nhập nhầm PO, lập trùng phiếu" }],
      validate: x => (x.reason.length < 5 ? "Ghi rõ lý do (tối thiểu 5 ký tự)." : null), ok: "Hủy phiếu", okClass: "btn-danger" });
    if (!v) return;
    try {
      const r = await api("POST", "api/submissions/cancel", { ids, reason: v.reason });
      S.sel = new Set();
      toast("Đã hủy " + r.cancelled + " phiếu" + (r.skipped && r.skipped.length ? " (bỏ qua " + r.skipped.length + ")" : ""), false);
      if (D && ids.includes(D.id)) { const id = D.id; D = null; return openDoc(id); }
      route();
    } catch (e) { toast(e.message, true); }
  }
  function exportBtn(F) {
    return h("button", { class: "btn btn-sm", type: "button", disabled: !F.form, title: F.form ? "" : "Chọn một loại biểu mẫu để xuất", onclick: () => {
      if (window.ChkMock) return toast("Bản xem thử không xuất được tệp.");
      location.href = "api/export.csv?" + qs({ form: F.form, from: F.from, to: F.to });
    } }, icon("download"), F.form ? "Dữ liệu CSV" : "Dữ liệu CSV (chọn loại biểu mẫu)");
  }

  function listTable(rows, cols) {
    const C = {
      sel: ["", r => h("input", { type: "checkbox", class: "rowsel", "aria-label": "Chọn " + r.doc_no, checked: S.sel && S.sel.has(r.id) ? true : null,
        onclick: e => { e.stopPropagation(); if (e.target.checked) S.sel.add(r.id); else S.sel.delete(r.id); if (S.paintExport) S.paintExport(); } })],
      doc: ["Số phiếu", r => [h("span", { class: "docno" }, r.doc_no), h("span", { class: "en" }, formByCode(r.form_code).short + " · " + (formByCode(r.form_code).en || ""))]],
      date: [hasShift() ? "Ngày / Ca" : "Ngày", dayShift],
      product: ["Mẫu", r => [r.first_sample || r.header.product || "–", r.n_samples > 1 ? h("span", { class: "en" }, r.n_samples + " mẫu") : null]],
      prog: ["Kết quả", r => [formByCode(r.form_code).kind === "record" ? "" : r.total ? r.total + " mẫu có kết quả " : "", r.ng_count ? h("span", { class: "badge b-bad" }, r.ng_count + " Không đạt")
        : r.status !== "draft" && r.status !== "returned" ? h("span", { class: "badge b-ok" }, "Tất cả Đạt") : null]],
      status: ["Trạng thái", r => [statusBadge(r.status), r.status === "returned" && r.return_reason ? h("span", { class: "en" }, r.return_reason) : null]],
      by: ["Người thực hiện", r => r.submitted_by_name || r.created_by_name],
      sentAt: ["Gửi lúc", r => fmtDT(r.submitted_at)],
      cancel: ["Hủy bởi", r => [r.cancelled_by_name, h("span", { class: "en" }, fmtDT(r.cancelled_at)), h("span", { class: "en" }, r.cancel_reason || "")]],
      appr: ["Phê duyệt", r => [r.approved_by_name, h("span", { class: "en" }, fmtDT(r.approved_at)), r.edit_count ? h("span", { class: "badge b-warn" }, "Đã sửa " + r.edit_count + " lần") : null]],
      note: ["", r => h("span", { class: "muted" }, r.status === "returned" ? "Sửa & gửi lại" : "Điền tiếp")],
      action: ["", r => r.perms.decide ? h("span", { class: "badge b-info" }, "Cần bạn duyệt") : r.perms.selfBlocked ? h("span", { class: "muted" }, "Phiếu của bạn") : h("span", { class: "muted" }, "Xem")]
    };
    return h("div", { class: "tbl-scroll" }, h("table", { class: "list" },
      h("thead", null, h("tr", null, cols.map(c => c === "sel" ? h("th", { class: "selcol" }, h("input", { type: "checkbox", "aria-label": "Chọn tất cả phiếu trang này",
        onclick: e => { const on = e.target.checked; rows.forEach(r => (on ? S.sel.add(r.id) : S.sel.delete(r.id))); document.querySelectorAll(".rowsel").forEach(x => { x.checked = on; }); if (S.paintExport) S.paintExport(); } })) : h("th", { scope: "col" }, C[c][0])))),
      h("tbody", null, rows.map(r => h("tr", { tabindex: "0", onclick: () => { location.hash = "#/s/" + r.id; }, onkeydown: e => { if (e.key === "Enter") location.hash = "#/s/" + r.id; } },
        cols.map(c => h("td", { "data-l": C[c][0] || null }, C[c][1](r))))))));
  }

  /* ================= MO PHIEU DA CO ================= */
  async function openDoc(id) {
    await refreshKpi();
    setMain(tabbar(""), h("p", { class: "loading" }, "Đang tải phiếu…"));
    let r;
    try { r = await api("GET", "api/submissions/" + id); } catch (e) {
      return setMain(tabbar(""), h("div", { class: "alert alert-bad" }, e.message));
    }
    D = {
      id: Number(id), sub: r.sub, form: r.form, photos: r.photos, events: r.events, perms: r.perms, editReq: r.editReq || null, newSet: newSetOf(r.form),
      header: Object.assign({}, r.sub.header), data: JSON.parse(JSON.stringify(r.sub.data || {})),
      rev: r.sub.revision, dirty: false, saving: null, timer: null
    };
    if (D.form.kind === "check") D.data.values = D.data.values || {};
    else if (D.form.kind === "grid") D.form.tables.forEach(t => {
      if (!Array.isArray(D.data[t.key]) || !D.data[t.key].length) D.data[t.key] = [Core.newRow(t)];
      D.data[t.key].forEach(r => { if (r && !r._id) r._id = Math.random().toString(36).slice(2, 10); });   // ma dong (gan anh cua mau)
    });
    else { D.data.rows = D.data.rows && D.data.rows.length ? D.data.rows : [{}]; D.data.qrows = D.data.qrows && D.data.qrows.length ? D.data.qrows : [{}]; recDefaults(D.data, D.form); }
    D.data.extra = D.data.extra || {};
    D.edit = D.perms.edit;
    redrawDoc();
  }
  function redrawDoc() {
    let tab = { submitted: "pending", approved: "approved", cancelled: "cancelled" }[D.sub.status] || "new";
    if (!tabsFor().includes(tab)) tab = tabsFor()[0];
    if (D.preview && !D.preview.blank) tab = "admin";
    if (S.fromTrace === D.id) tab = "trace";
    if (D.preview && D.preview.blank) { renderDoc(); return; }
    const back = D.preview ? [D.preview.back, "trình sửa template"] : { trace: ["#/trace", "Truy xuất"], pending: ["#/pending", "Chờ duyệt"], approved: ["#/approved", "Đã duyệt"], cancelled: ["#/cancelled", "Đã hủy"], new: ["#/new", "Lập phiếu"] }[tab];
    setMain(tabbar(tab), h("a", { class: "back", href: back[0] }, icon("back"), "Về " + back[1]),
      D.preview ? h("div", { class: "alert alert-info" }, h("h3", null, "Xem trước template — " + D.preview.label), "Tờ phiếu hiển thị đúng như Người thực hiện sẽ thấy. Không lưu dữ liệu.") : null);
    renderDoc();
  }
  const canPhoto = () => false;   // v1.9.7: bo chuc nang dinh anh hien trang (anh cu cua phieu da lap van xem duoc)

  const photoKeys = () => D.photos.map(p => p.item_key);
  const evalNow = () => Core.evaluate(D.form, Object.assign({ header: D.header }, D.data), photoKeys());

  /* ================= TO PHIEU (giong ban giay) ================= */
  /* 18/11/2026 (audit): chan trang khi IN tu trinh duyet - ma Form · Ver · Effective date (ngay Manager duyet) · so phieu | Trang x/y (Chrome / Edge) */
  function setPrintFoot(f, s) {
    let st = document.getElementById("printFoot");
    if (!st) { st = document.createElement("style"); st.id = "printFoot"; document.head.appendChild(st); }
    const q = v => '"' + String(v || "").replace(/["\\\n]/g, " ") + '"';
    const left = f.code + " · Ver " + f.version + " · Effective date: " + fmtD(f.effective) + (s && s.doc_no ? " · " + s.doc_no : "");
    st.textContent = "@media print { @page { margin: 8mm 8mm 12mm 8mm; " +
      "@bottom-left { content: " + q(left) + "; font: 8pt Arial, sans-serif; color: #333; } " +
      "@bottom-right { content: \"Trang \" counter(page) \"/\" counter(pages); font: 8pt Arial, sans-serif; color: #333; } } }";
  }
  function renderDoc() {
    const s = D.sub, f = D.form;
    setPrintFoot(f, s);
    D.result = evalNow();
    const alerts = [];
    const subAt = s.submitted_at ? Date.parse(s.submitted_at) : 0;
    const pEdits = s.status === "submitted" ? (D.events || []).filter(e => e.action === "edit_pending" && Date.parse(e.at) >= subAt) : [];
    if (pEdits.length && !D.approvedEdit) alerts.push(h("div", { class: "alert alert-warn", role: "status" }, h("h3", null, "Phiếu đã được sửa sau khi gửi duyệt (" + pEdits.length + " lần)"),
      "Lần gần nhất: " + pEdits[pEdits.length - 1].actor_name + " · " + fmtDT(pEdits[pEdits.length - 1].at) + ". Giá trị trước → sau ở ", h("b", null, "Nhật ký phê duyệt"), " cuối trang."));
    if (D.approvedEdit && D.editKind === "pending") alerts.push(h("div", { class: "alert alert-warn", role: "status" }, h("h3", null, "Đang sửa phiếu chờ duyệt"),
      "Sửa các ô cần thay đổi rồi bấm Lưu thay đổi. Phiếu vẫn ở trạng thái Chờ duyệt; giá trị trước → sau được lưu vào nhật ký để Giám sát xem khi duyệt."));
    if (D.approvedEdit && D.editKind !== "pending") alerts.push(h("div", { class: "alert alert-warn", role: "status" }, h("h3", null, "Đang soạn yêu cầu sửa phiếu đã duyệt"),
      "Sửa các ô cần thay đổi rồi bấm Gửi yêu cầu sửa (ghi lý do). Thay đổi CHỈ có hiệu lực khi Giám sát khu / Admin khác duyệt; trong lúc chờ, phiếu giữ nguyên bản đã duyệt."));
    if (D.editReq && !D.approvedEdit) alerts.push(editReqBox(D.editReq));
    if (s.edit_count && Object.keys(s.edit_marks || {}).length) alerts.push(h("div", { class: "alert alert-info no-print" },
      "Phiếu đã sửa sau duyệt " + s.edit_count + " lần. Ô ", h("span", { class: "edited-chip" }, "tô xanh"), " là ô đã sửa — rê chuột để xem giá trị cũ, người yêu cầu, người duyệt."));
    if (D.newSet && !D.preview) alerts.push(h("div", { class: "alert alert-info no-print" }, "Biểu mẫu " + f.short + " vừa nâng lên v" + f.version + " (hiệu lực " + fmtD(f.effective) + "). Phần ",
      h("span", { class: "tpl-new-chip" }, "tô xanh"), " là phần thay đổi so với phiên bản trước."));
    if (s.status === "cancelled") alerts.push(h("div", { class: "alert alert-bad", role: "alert" }, h("h3", null, "Phiếu đã bị hủy bởi " + (s.cancelled_by_name || "") + " · " + fmtDT(s.cancelled_at)), "Lý do: " + (s.cancel_reason || "")));
    if (s.status === "returned") alerts.push(h("div", { class: "alert alert-bad", role: "alert" }, h("h3", null, "Phiếu bị trả lại bởi " + (s.returned_by_name || "") + " · " + fmtDT(s.returned_at)), s.return_reason || ""));
    if (D.perms.decide) alerts.push(h("div", { class: "alert alert-info" }, h("h3", null, "Phiếu chờ bạn phê duyệt"), "Kiểm tra từng dòng, đặc biệt các dòng Không đạt, rồi bấm Phê duyệt hoặc Trả lại ở cuối trang."));
    if (D.perms.selfBlocked) alerts.push(h("div", { class: "alert alert-warn" }, "Bạn là người lập/gửi phiếu này nên không tự phê duyệt được. Phiếu cần Người kiểm tra khác duyệt."));
    if (D.perms.outScope && !S.me.isAdmin && (S.me.canEdit || S.me.canApprove) && !D.preview && s.status !== "cancelled") alerts.push(h("div", { class: "alert alert-info no-print" },
      "Biểu mẫu này không thuộc khu bạn lập phiếu / giám sát (" + scopeText() + ") — bạn chỉ xem được phiếu."));
    if (!D.preview && ["draft", "returned", "submitted"].includes(s.status)) {          // ai giam sat khu cua bieu mau nay
      const g = (S.sups || []).find(x => x.id === f.group), sv = g ? g.supervisors.filter(p => !p.forms || p.forms.includes(f.code)) : [];
      if (g) alerts.push(h("p", { class: "sup-line no-print" + (sv.length ? "" : " warn") }, icon("shield"), " Giám sát khu " + g.vi + ": ",
        sv.length ? h("b", null, sv.map(p => p.name).join(", ")) : "chưa có — Admin duyệt thay (Quản trị → Người dùng để gán)"));
    }
    if (f.note && D.edit) alerts.push(h("div", { class: "alert alert-info" }, f.note));
    if (f.effNote && S.me.isAdmin && !D.preview) alerts.push(h("div", { class: "alert alert-warn no-print" }, h("h3", null, "Cần QA xác nhận (chỉ Admin thấy)"), f.effNote,
      " Sửa ngày hiệu lực / phiên bản ở Quản trị → Template."));
    const checks = (f.items || []).filter(i => i.check);
    if (checks.length && D.edit) alerts.push(h("div", { class: "alert alert-warn" }, h("h3", null, "Nội dung cần QA xác nhận lại với bản giấy"),
      h("ul", null, checks.map(i => h("li", null, (i.group ? i.group + " " : "Mục ") + i.no + ": " + i.check)))));
    D.missingBox = h("div", { "aria-live": "polite" });
    D.progressEl = h("span", { class: "progress" });
    D.docNoEl = h("b", null, s.doc_no || "Chưa lưu");

    const status = h("div", { class: "statusrow" }, statusBadge(s.status),
      s.edit_count ? h("span", { class: "badge b-warn", title: "Lần sửa gần nhất: " + (s.last_edit_by_name || "") + " · " + fmtDT(s.last_edit_at) }, "Đã sửa sau duyệt (" + s.edit_count + " lần)") : null,
      h("span", null, "Số phiếu ", D.docNoEl), D.progressEl);

    const sheet = h("article", { class: "sheet", "aria-label": f.en },
      sheetHead(),
      f.kind === "record" ? recordBody() : f.kind === "grid" ? gridBody() : checkTable(),
      f.signLast ? null : sheetSign());
    const foot = h("div", { class: "sheet-foot" },
      h("span", null, "Code: " + f.code + "   Version: " + f.version + "   Confidentiality level: Yellow"),
      h("span", null, "Effective Date: " + fmtD(f.effective) + " APPROVED"));

    const note = h("label", { class: "field" }, h("span", null, "Ghi chú chung / Note"),
      h("textarea", { id: "gnote", rows: "2", disabled: !D.edit, oninput: e => { D.data.extra.note = e.target.value; dirty(); growTa(e.target); } }));
    $("textarea", note).value = D.data.extra.note || ""; growLater($("textarea", note));

    const timeline = D.events && D.events.length ? h("section", { class: "card no-print mt" }, h("h2", { class: "card-h" }, "Nhật ký phê duyệt"),
      h("ol", { class: "timeline" }, D.events.map(e => h("li", { class: "t-" + e.action }, h("b", null, ACTION[e.action] || e.action), " · " + e.actor_name, h("time", null, fmtDT(e.at)),
        e.comment ? h("span", { class: "c" }, (e.action === "edit_approved" ? "Lý do: " : "") + "“" + e.comment + "”") : null,
        e.action === "copy" && e.detail && e.detail.from ? h("span", { class: "c" }, "Sao chép từ phiếu " + e.detail.from) : null,
        (e.action === "edit_approved" || e.action === "edit_request" || e.action === "edit_pending") && Array.isArray(e.detail) ? h("ul", { class: "chg" }, e.detail.map(c => h("li", null, h("b", null, c.label + ": "),
          h("del", null, c.from), " → ", h("ins", null, c.to), c.detail ? " (" + c.detail + ")" : null))) : null)))) : null;

    add(main(), [status, alerts, D.missingBox, h("div", { class: "sheet-scroll" }, sheet), foot, h("div", { class: "card pad mt" }, note), f.signLast ? h("article", { class: "sheet mt", "aria-label": "Ký duyệt" }, sheetSign()) : null, timeline]);
    renderBar();
    updateProgress();
    if (f.kind === "record") { updateNoNote(); refreshStartNo(); }
  }

  /* ---------- So thu tu me noi tiep theo PO (1) cua ca truoc ---------- */
  function updateNoNote() {
    if (!D || !D.noteStart) return;
    const po = String(D.header.po1 || "").trim(), n = Number(D.data.startNo) || 0;
    D.noteStart.textContent = !po ? "Nhập PO (1) để số thứ tự mẻ tự nối tiếp từ ca trước cùng PO."
      : n ? "Số thứ tự mẻ nối tiếp theo PO " + po + ": các ca trước đã rang đến mẻ " + n + " → phiếu này bắt đầu từ mẻ " + (n + 1) + "."
        : "PO " + po + ": chưa có ca trước → số thứ tự mẻ bắt đầu từ 1.";
  }
  function applyStartNo(n) {
    n = Math.max(0, Number(n) || 0);
    const changed = n !== (Number(D.data.startNo) || 0);
    D.data.startNo = n;
    document.querySelectorAll("table.rec td[data-no]").forEach(td => {
      const v = n + Number(td.dataset.row) + 1; td.textContent = String(v); td.parentNode.dataset.k = "Mẻ " + v; });
    updateNoNote();
    return changed;
  }
  async function refreshStartNo() {
    const doc = D;
    if (!doc || doc.form.kind !== "record" || !doc.edit || doc.approvedEdit || doc.preview) return;
    const po = String(doc.header.po1 || "").trim();
    try {
      const r = po ? await api("GET", "api/po-batches?" + qs({ form: doc.form.code, po, date: doc.header.date, shift: doc.header.shift, id: doc.id || "" })) : { start: 0 };
      if (D !== doc || String(doc.header.po1 || "").trim() !== po) return;
      if (applyStartNo(r.start)) dirty();
    } catch (e) { /* khong chan thao tac: may chu se tinh lai khi luu */ }
  }

  // Dau phieu: logo | tieu de | o thong tin (Date, Shift, Product, PO...) - nhu ban giay
  function sheetHead() {
    const f = D.form;
    const LBL = { date: "Date", shift: "Shift", product: "Product", product_code: "Product code", po1: "PO (1)", po2: "PO (2)", from_product: "From Product", to_product: "To Product", batch_gc: "Batch GC" };
    const rows = f.header.map(x => {
      let inp;
      const id = "h_" + x.key;
      const on = e => {
        D.header[x.key] = e.target.value; dirty();
        if (f.kind === "record" && ["po1", "date", "shift"].includes(x.key)) { updateNoNote(); clearTimeout(D.snTimer); D.snTimer = setTimeout(refreshStartNo, 500); }
        if (x.key === "date" && f.kind === "check" && f.items.some(i => i.freq && i.freq !== "S")) redrawTable();   // doi thang -> hang muc den ky thay doi
      };
      if (x.type === "date") inp = h("input", { id, type: "date", onchange: on });
      else if (x.type === "shift") inp = h("select", { id, onchange: on }, S.shifts.map(v => h("option", { value: v }, shiftLbl(v))));
      else if ((x.key === "po1" || x.key === "po2") && S.sap && f.header.some(y => y.key === "product_code")) {
        inp = h("input", { id, type: "text", maxlength: "120", oninput: on, onchange: e => sapLookup(x.key, e.target.value), inputmode: "numeric", placeholder: "Nhập số lệnh SX → tự điền từ SAP" });
      }
      else if (x.key === "product_code" && S.sap && nameKey(f)) {
        inp = h("input", { id, type: "text", maxlength: "120", oninput: on, onchange: e => sapItem(e.target.value), placeholder: "Chưa có PO: nhập mã → tự điền tên từ SAP" });
      }
      else if (["product", "from_product", "to_product"].includes(x.key)) {              // ten san pham dai: xuong dong, o tu gian chieu cao
        inp = h("textarea", { id, rows: "1", maxlength: "200", class: "autogrow", oninput: e => { on(e); growTa(e.target); } });
        inp.addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault(); });
        setTimeout(() => growTa(inp), 0);
      }
      else inp = h("input", { id, type: "text", maxlength: "120", oninput: on });
      inp.value = D.header[x.key] || "";
      inp.disabled = !D.edit;
      return h("div", { class: "hrow", "data-k": "h:" + x.key }, h("label", { for: id }, (x.key === "po1" && x.en === "PO" ? "PO" : LBL[x.key] || x.en) + ":", x.req ? h("i", { "aria-hidden": "true" }, "*") : null, h("span", { class: "vh" }, x.vi)), inp);
    });
    if (f.freq && (f.short === "F009" || f.short === "F004")) rows.push(h("div", { class: "hrow" }, h("span", { class: "lbl" }, "Frequency:"), h("span", { class: "val" }, f.freq.en)));
    return h("header", { class: "sh-head" + (rows.length ? "" : " nohead") },
      h("div", { class: "sh-logo" }, h("div", { class: "ild" }, h("img", { src: LOGO, alt: "iLD", width: "101", height: "59" })), h("div", { class: "co" }, "ILD COFFEE VIETNAM"), h("div", { class: "dept" }, "QA LAB")),
      h("div", { class: "sh-title" }, h("h2", null, titleLines(f.en)), h("p", null, f.vi)),
      rows.length ? h("div", { class: "sh-info" }, rows) : null);       // 12/11/2026: bieu mau QA khong co o Date / Shift (dung ban giay)
  }
  /* SAP B1: (1) co so lenh san xuat (PO) -> dien Ma + Ten hang lay tu lenh;
             (2) chua co PO -> nhap Ma hang -> dien Ten hang tu danh muc hang hoa (Item Master Data).
     Loi / khong thay -> bao ro, van nhap tay duoc. */
  const nameKey = f => f.header.some(y => y.key === "product") ? "product" : f.header.some(y => y.key === "to_product") ? "to_product" : null;
  const setHeader = (k, v) => { D.header[k] = v; const el = document.getElementById("h_" + k); if (el) { el.value = v; if (el.classList.contains("autogrow")) growTa(el); } };
  function growTa(t) { if (!t) return; t.style.height = "auto"; t.style.height = Math.max(30, t.scrollHeight) + "px"; }
  // v1.9.8: o text tu gian chieu cao (wrap); Enter khong xuong dong de giu 1 dong logic nhu cu
  function autoTa(attrs, extra) {
    const t = h("textarea", Object.assign({ rows: "1", class: "autogrow" }, attrs));
    t.addEventListener("input", () => growTa(t));
    t.addEventListener("keydown", e => { if (e.key === "Enter" && !(extra && extra.nl)) e.preventDefault(); });
    return t;
  }
  const growLater = t => setTimeout(() => growTa(t), 0);
  const FREE_COL = c => c.type === "text" && /^(note|issue|action|product|batch|desc)$/.test(c.k);   // 06/12/2026: batch / desc tu xuong dong (Batch code co the kem dong SSCC)
  const shiftLbl = v => (!v ? "" : v === "HC" ? "Hành chính" : "Ca " + v);
  const hasShift = () => S.forms.some(f => !f.noHead);           // 12/11/2026: bieu mau QA khong co ca -> an loc / cot Ca
  const dayShift = r => fmtD(r.work_date) + (r.date_to && r.date_to !== r.work_date ? " – " + fmtD(r.date_to) : "") + (r.shift ? " · " + shiftLbl(r.shift) : "");   // phieu nhieu ngay: tu – den
  async function sapLookup(key, val) {
    val = String(val || "").trim();
    if (!val) return;
    if (!/^\d{1,12}$/.test(val)) { toast("Số lệnh sản xuất chỉ gồm chữ số — không tra được SAP.", true); return; }
    const f = D.form, nk = nameKey(f), hasCode = f.header.some(y => y.key === "product_code");
    try {
      const v = await api("GET", "api/sap/po/" + val);
      const had = D.header.product_code || (nk && D.header[nk]);
      if (key === "po1" || !had) {                       // PO (1) quyet dinh san pham; PO (2) chi dien khi con trong
        if (hasCode) setHeader("product_code", v.itemCode);
        if (nk) setHeader(nk, v.itemName);
        toast("SAP: " + v.itemCode + " — " + v.itemName);
      } else if (v.itemCode && D.header.product_code && v.itemCode.toLowerCase() !== String(D.header.product_code).toLowerCase()) {
        toast("Lưu ý: PO " + val + " là " + v.itemCode + " — " + v.itemName + ", khác sản phẩm đang điền (" + D.header.product_code + ").", true);
      } else toast("SAP: PO " + val + " — " + v.itemCode + " (khớp sản phẩm đang điền)");
      dirty();
    } catch (e) {
      if (e.data && e.data.code === "NOT_FOUND") toast("PO " + val + " chưa có trong SAP — nhập Mã sản phẩm, tên sẽ tự điền từ danh mục hàng hóa SAP.", true);
      else toast(e.message || "Không tra được SAP — nhập tay.", true);
    }
  }
  async function sapItem(val) {
    val = String(val || "").trim();
    if (!val) return;
    const nk = nameKey(D.form);
    try {
      const v = await api("GET", "api/sap/item/" + encodeURIComponent(val));
      setHeader("product_code", v.itemCode);
      if (nk) setHeader(nk, v.itemName);
      toast("SAP: " + v.itemCode + " — " + v.itemName);
      dirty();
    } catch (e) { toast(e.message || "Không tra được SAP — nhập tay.", true); }
  }
  const titleLines = en => en.toUpperCase();
  const LOGO = window.ChkLogo || "img/ild-logo.png";

  // Chan phieu: Người thực hiện / Người kiểm tra (nhu dong ky cuoi phieu giay)
  function sheetSign() {
    const s = D.sub;
    return h("footer", { class: "sh-sign" },
      h("div", null, s.submit_sig ? h("img", { class: "sig-on", src: "api/sig/" + s.submit_sig, alt: "Chữ ký người thực hiện" }) : null,
        h("span", { class: "lbl" }, "Người thực hiện:"), " ", h("b", null, s.submitted_by_name || (s.submitted_at ? "" : s.created_by_name || "")),
        s.submitted_at ? h("small", null, " · " + fmtDT(s.submitted_at)) : h("small", { class: "muted" }, " (chưa gửi)")),
      h("div", null, s.status === "approved" && s.approve_sig ? h("img", { class: "sig-on", src: "api/sig/" + s.approve_sig, alt: "Chữ ký người kiểm tra" }) : null,
        h("span", { class: "lbl" }, "Người kiểm tra:"), " ",
        s.status === "approved" ? [h("b", null, s.approved_by_name), h("small", null, " · " + fmtDT(s.approved_at)), " ", h("span", { class: "stamp" }, icon("check"), "APPROVED")]
          : h("small", { class: "muted" }, s.status === "submitted" ? "đang chờ duyệt" : ""),
        s.approve_comment ? h("div", { class: "cmt" }, "Ý kiến: " + s.approve_comment) : null,
        s.edit_count ? h("div", { class: "cmt" }, "Sửa sau duyệt: " + (s.last_edit_by_name || "") + " · " + fmtDT(s.last_edit_at) + (s.last_edit_reason ? " — " + s.last_edit_reason : "")) : null));
  }

  /* ---------- Cot theo tung bieu mau (dung thu tu cua ban giay) ---------- */
  const COLS = {
    F001: ["no", "area", "desc", "status", "note"], F002: ["no", "area", "desc", "status", "note"],
    F003: ["no", "area", "desc", "freq", "status", "note"], F004: ["no", "area", "desc", "mat", "qty", "status", "note"],
    F005: ["no", "area", "desc", "ref", "status", "note"], F006: ["no", "desc", "ref", "std", "unit", "status", "note"],
    F009: ["no", "area", "desc", "ref", "status"]
  };
  const HEAD = {
    no: ["Stt", "No."], area: ["Khu vực/Thiết bị", "Area/Equipment"], desc: ["Hoạt động/Tiêu chuẩn", "Activities/Standard"],
    freq: ["Tần suất", "Frequency"], mat: ["Loại vật liệu", "Material type"], qty: ["Số lượng", "Quantity"],
    ref: ["Hình ảnh", "Picture"], photo: ["Hình ảnh hiện tại", "Current Picture"], std: ["Tiêu chuẩn", "Standard"], unit: ["Đơn vị", "Unit"],
    status: ["Trạng thái/Giá trị", "Status/Value"], note: ["Ghi chú", "Note"]
  };
  const HEAD_BY = {
    F004: { area: ["Khu vực", "Area"], desc: ["Thiết bị", "Equipment"], status: ["Tình trạng", "Status"] },
    F005: { area: ["Thiết bị", "Devices"], desc: ["Mô tả", "Description"] },
    F006: { desc: ["Vị trí", "Position"] },
    F009: { area: ["Vị trí", "Position"], desc: ["Tiêu chuẩn", "Standard"], ref: ["Hình ảnh tiêu chuẩn", "Standard Picture"], status: ["Trạng thái", "Status"] },
    F002: { status: ["Trạng thái", "Status"] }, F003: { status: ["Trạng thái", "Status"] }
  };

  function checkTable() {
    D.tableWrap = h("div", { class: "tbl-paper" });
    redrawTable();
    return D.tableWrap;
  }
  function redrawTable() {
    const f = D.form, cols = (f.cols && f.cols.length ? f.cols : COLS[f.short]) || COLS.F001, hb = Object.assign({}, HEAD_BY[f.short] || {}, f.heads || {});
    D.cols = cols; D.rowEls = {};
    // gop o khu vuc lien tiep (rowspan) nhu ban giay
    D.span = {};
    for (let i = 0; i < f.items.length;) {
      let j = i;
      while (j < f.items.length && f.items[j].a === f.items[i].a && f.items[j].group === f.items[i].group) j++;
      D.span[f.items[i].k] = j - i;
      for (let x = i + 1; x < j; x++) D.span[f.items[x].k] = 0;
      i = j;
    }
    const body = h("tbody");
    let group = null;
    for (const it of f.items) {
      if (it.group && it.group !== group) { group = it.group; body.appendChild(h("tr", { class: "grp" }, h("th", { colspan: String(cols.length), scope: "rowgroup" }, it.group))); }
      const tr = rowEl(it);
      D.rowEls[it.k] = tr;
      body.appendChild(tr);
    }
    fill(D.tableWrap, h("table", { class: "paper paper-" + f.short },
      h("thead", null, h("tr", null, cols.map(c => { const t = hb[c] || HEAD[c]; return h("th", { scope: "col", class: "c-" + c }, t[0], h("span", { class: "en" }, t[1])); }))),
      body));
  }

  function rowEl(it) {
    const v = D.data.values[it.k] || {};
    const r = Core.itemResult(it, v, D.header.date);
    const state = r.auto ? "is-auto" : r.res ? "is-" + r.res : "";
    const span = D.span[it.k];
    const tr = h("tr", { id: "it-" + it.k, "data-k": it.k, class: state + (span ? " first" : "") + (inSel(it) ? " sel" : ""), "data-area": it.a });
    const noteIn = autoTa({ class: "note-in autogrow", disabled: !D.edit, id: "n_" + it.k,
      "aria-label": "Ghi chú mục " + it.no, oninput: e => setVal(it.k, { note: e.target.value }), onpaste: e => pasteDown(e, it, "note") });
    noteIn.value = v.note || ""; growLater(noteIn);
    const setPh = res => { noteIn.placeholder = !D.edit ? "" : res === "ng" ? "Bắt buộc: tình trạng / hành động" : res === "na" ? "Bắt buộc: lý do N/A" : ""; noteIn.classList.toggle("req", res === "ng" || res === "na"); };
    setPh(r.res);
    const tag = h("span", { class: "rtag" });
    const paintTag = res => fill(tag, res === "ok" ? h("span", { class: "badge b-ok" }, "Đạt") : res === "ng" ? h("span", { class: "badge b-bad" }, "Không đạt") : null);

    const cell = {
      no: () => h("td", { class: "c-no" + (D.edit && !r.auto ? " pick" : ""), title: D.edit && !r.auto ? "Bấm để chọn dòng · Shift+bấm chọn vùng · Ctrl+D điền xuống" : null,
        onclick: D.edit && !r.auto ? e => { if (D.cdragMoved) return; pickRow(it, e.shiftKey); } : null }, it.no),
      area: () => span ? h("td", { class: "c-area", rowspan: span > 1 ? String(span) : null }, it.a) : null,
      desc: () => h("td", { class: "c-desc" }, h("span", { class: "vi" }, it.vi), h("span", { class: "en" }, it.en),
        it.she ? h("span", { class: "she", title: "Hạng mục An toàn / Môi trường" }, icon("shield"), "SHE") : null,
        it.hint ? h("span", { class: "hint" }, it.hint) : null),
      freq: () => h("td", { class: "c-freq" }, it.freq === "S" ? "Shutdown" : it.freq === "Y" ? "Yearly (T12)" : "Every 3 months (T3,6,9,12)"),
      mat: () => h("td", { class: "c-mat" }, it.mat),
      qty: () => h("td", { class: "c-qty" }, String(it.qty)),
      ref: () => h("td", { class: "c-ref" }, it.ref ? h("img", { src: it.ref, alt: "Ảnh tiêu chuẩn mục " + it.no, loading: "lazy", onclick: () => viewer(it.ref) }) : null),
      photo: () => h("td", { class: "c-photo" }, photoCell(it)),
      std: () => h("td", { class: "c-std" }, it.t === "num" ? (it.min !== undefined && it.max !== undefined ? it.min + "-" + it.max : it.max !== undefined ? "≤ " + it.max : it.std || "") : (it.std || "")),
      unit: () => h("td", { class: "c-unit" }, it.unit || "N/A"),
      status: () => {
        const td = h("td", { class: "c-status" });
        if (r.auto) { td.appendChild(h("span", { class: "muted small" }, "Chưa đến kỳ")); return td; }
        if (it.t === "num") {
          const inp = h("input", { class: "num-in", type: "text", inputmode: "decimal", maxlength: "12", disabled: !D.edit || v.r === "na", id: "v_" + it.k,
            "aria-label": "Giá trị " + it.vi });
          inp.value = v.r === "na" ? "" : v.v || "";
          inp.addEventListener("paste", e => pasteDown(e, it, "v"));
          inp.addEventListener("input", () => {
            setVal(it.k, { v: inp.value.replace(",", ".") });
            const rr = Core.itemResult(it, D.data.values[it.k], D.header.date);
            tr.className = (rr.res ? "is-" + rr.res : "") + (span ? " first" : "") + (inSel(it) ? " sel" : "");
            paintTag(rr.res); setPh(rr.res);
          });
          paintTag(r.res);
          td.appendChild(h("div", { class: "numwrap" }, inp, h("span", { class: "unit" }, it.unit || ""),
            D.edit ? h("button", { class: "tg tg-na" + (v.r === "na" ? " on" : ""), type: "button", "aria-pressed": v.r === "na" ? "true" : "false",
              onclick: () => { setVal(it.k, { r: v.r === "na" ? "" : "na" }); rerender(it, v.r !== "na"); } }, "N/A") : v.r === "na" ? h("span", { class: "badge b-neu" }, "N/A") : null,
            tag));
        } else {
          td.appendChild(h("div", { class: "tgs", role: "group", "aria-label": "Kết quả mục " + it.no },
            [["ok", "Đạt", "OK"], ["ng", "Không đạt", "NG"], ["na", "N/A", "N/A"]].map(([k, t, en]) => h("button", { type: "button", class: "tg tg-" + k + (v.r === k ? " on" : ""),
              "aria-pressed": v.r === k ? "true" : "false", disabled: !D.edit, title: en, onclick: () => { setVal(it.k, { r: v.r === k ? "" : k }); rerender(it, k === "ng" || k === "na"); } }, t))));
        }
        if (!D.cols.includes("note")) {
          if (D.edit) { noteIn.hidden = !(r.res === "ng" || r.res === "na" || v.note); td.appendChild(noteIn); }
          else if (v.note) td.appendChild(h("div", { class: "note-ro" }, v.note));
        }
        return td;
      },
      note: () => {
        const list = D.photos.filter(p => p.item_key === it.k);
        return h("td", { class: "c-note" }, r.auto ? null : D.edit ? h("div", { class: "notewrap" }, noteIn, canPhoto() ? photoBtn(it, true) : null) : h("span", { class: "note-ro" }, v.note || ""),
          list.length ? thumbs(it, list) : null);
      }
    };
    D.cols.forEach(c => add(tr, cell[c]()));
    return tr;
  }

  function thumbs(it, list) {
    return h("div", { class: "photos" }, list.map(p => h("div", { class: "ph" },
      h("img", { src: photoUrl(p.id), alt: "Ảnh hiện trạng mục " + it.no, loading: "lazy", onclick: () => viewer(photoUrl(p.id)) }),
      canPhoto() ? h("button", { type: "button", "aria-label": "Xóa ảnh", onclick: () => delPhoto(it, p) }, icon("x")) : null)));
  }
  function photoCell(it) {
    const list = D.photos.filter(p => p.item_key === it.k);
    return [list.length ? thumbs(it, list) : (canPhoto() ? null : h("span", { class: "muted small" }, "Chưa có ảnh")), canPhoto() ? photoBtn(it, false) : null];
  }
  function photoBtn(it, small) {
    const has = D.photos.some(p => p.item_key === it.k);
    const file = h("input", { type: "file", accept: "image/*", capture: "environment", onchange: e => { const fl = e.target.files[0]; e.target.value = ""; if (fl) addPhoto(it, fl); } });
    if (small) return h("label", { class: "camb", title: "Thêm ảnh hiện trạng", "aria-label": "Thêm ảnh mục " + it.no }, icon("camera"), file);
    return h("label", { class: "btn btn-sm addph" + (it.photo === "req" && !has ? " btn-bad" : "") }, icon("camera"), has ? "Thêm ảnh" : "Chụp ảnh", file);
  }

  // Dan tu Excel: nhieu dong -> dien lan luot xuong cac muc ben duoi cung cot (bo qua muc chua den ky / khong cung kieu)
  function pasteDown(e, it, field) {
    const text = (e.clipboardData || window.clipboardData).getData("text");
    if (!/[\r\n\t]/.test(text.trim())) return;
    e.preventDefault();
    const lines = text.replace(/\r/g, "").replace(/\n+$/, "").split("\n").map(l => l.split("\t")[0].trim());
    const items = D.form.items, start = items.indexOf(it);
    let n = 0, i = start;
    for (const val of lines) {
      while (i < items.length && (Core.itemResult(items[i], {}, D.header.date).auto || (field === "v" && items[i].t !== "num"))) i++;
      if (i >= items.length) break;
      const tgt = items[i];
      if (field === "v") setVal(tgt.k, { v: val.replace(",", "."), r: "" }); else setVal(tgt.k, { note: val });
      rerender(tgt); n++; i++;
    }
    toast("Đã dán " + n + " dòng");
  }
  /* ===== Chon vung + Ctrl+D (dien xuong nhu Excel) + Ctrl+C / Ctrl+V tren phieu ===== */
  const fillable = it => !Core.itemResult(it, {}, D.header.date).auto;
  const idxOf = it => D.form.items.indexOf(it);
  function inSel(it) {
    if (!D.csel) return false;
    const i = idxOf(it), a = Math.min(D.csel.a, D.csel.b), b = Math.max(D.csel.a, D.csel.b);
    return i >= a && i <= b && fillable(it) && (!D.csel.group || it.group === D.csel.group);
  }
  function selItems() { return D.csel ? D.form.items.filter(inSel) : []; }
  function paintSel() {
    for (const it of D.form.items || []) { const tr = D.rowEls && D.rowEls[it.k]; if (tr) tr.classList.toggle("sel", inSel(it)); }
    document.querySelectorAll("table.rec td.rsel").forEach(x => x.classList.remove("rsel"));
    if (rmulti()) {
      const R = rr();
      document.querySelectorAll('table.rec td[data-tbl="' + R.tbl + '"]').forEach(td => {
        const i = Number(td.dataset.row), c = Number(td.dataset.ci);
        if (c < 0) { if (R.c1 === 0 && R.c2 === recCols(R.tbl).length - 1 && i >= R.r1 && i <= R.r2) td.classList.add("rsel"); return; }   // o So dong: chi sang khi chon ca dong
        if (i >= R.r1 && i <= R.r2 && c >= R.c1 && c <= R.c2) td.classList.add("rsel");
      });
    }
    selBar();
  }
  /* ===== Vung chon hinh chu nhat o bang F.007: D.rsel = { tbl, ar, ac (o neo), fr, fc (o cuoi) } ===== */
  const recCols = tbl => (Core.tablesOf(D.form).find(t => t.key === tbl) || { cols: [] }).cols;
  /* 06/12/2026: bang co dong con (lan 1 / lan 2...): 1 o chon = 1 mau x 1 cot; cot do lap gom moi dong con (k, k__2...) */
  const selKeys = (tbl, col) => { if (!col) return []; const t = Core.tablesOf(D.form).find(x => x.key === tbl); return t && D.form.kind === "grid" ? Core.colKeys(t, col) : col.type === "calc" ? [] : [col.k]; };
  const SUBSEP = " / ";
  const rr = (s0 = D.rsel) => ({ tbl: s0.tbl, r1: Math.min(s0.ar, s0.fr), r2: Math.max(s0.ar, s0.fr), c1: Math.min(s0.ac, s0.fc), c2: Math.max(s0.ac, s0.fc) });
  const rmulti = () => !!(D && D.rsel && (D.rsel.ar !== D.rsel.fr || D.rsel.ac !== D.rsel.fc));
  const rcount = () => { if (!rmulti()) return 0; const R = rr(); return (R.r2 - R.r1 + 1) * (R.c2 - R.c1 + 1); };
  const cellEl = (tbl, i, c) => document.querySelector('table.rec td[data-tbl="' + tbl + '"][data-row="' + i + '"][data-ci="' + c + '"] input, table.rec td[data-tbl="' + tbl + '"][data-row="' + i + '"][data-ci="' + c + '"] textarea, table.rec td[data-tbl="' + tbl + '"][data-row="' + i + '"][data-ci="' + c + '"] select');
  const convVal = (c, v) => { v = String(v === undefined || v === null ? "" : v).trim();
    return c.type === "num" ? v.replace(",", ".") : c.type === "chk" ? (/^(1|true|x|y|yes|có|ok|đạt|✓|✔)$/i.test(v) ? "1" : "") : c.type === "yn" ? (/^(y|yes|có|ok|đạt)$/i.test(v) ? "Y" : /^(n|no|không)$/i.test(v) ? "N" : "") : v; };
  const ensureRows = (tbl, n) => { while (D.data[tbl].length < n) D.data[tbl].push({}); };
  function pickRow(it, shift) {
    const i = idxOf(it);
    D.rsel = null;
    if (shift && D.csel) D.csel.b = i;
    else if (D.csel && D.csel.a === i && D.csel.b === i) D.csel = null;          // bam lai: bo chon
    else D.csel = { a: i, b: i, group: it.group };
    paintSel();
  }
  function clearSel() { D.csel = null; D.rsel = null; paintSel(); }
  // Gia tri "o" cua mot muc: ket qua / so do (+ ghi chu khi copy)
  function applyCell(src, tgt, withNote) {
    const sv = D.data.values[src.k] || {}, patch = {};
    if (sv.r === "na") patch.r = "na";
    else if (src.t === "num" && tgt.t === "num") { patch.v = sv.v || ""; patch.r = ""; }
    else if (src.t !== "num" && tgt.t !== "num") patch.r = sv.r || "";
    else return false;                                                             // khac kieu (so do <-> Dat/Khong dat): bo qua
    if (withNote) patch.note = sv.note || "";
    setVal(tgt.k, patch); rerender(tgt);
    return true;
  }
  function fillDown(field) {
    if (Core.isRec(D.form)) return fillDownRecord();
    const items = selItems();
    if (items.length > 1) {                                                        // vung da chon: lay dong dau dien xuong cac dong con lai
      let n = 0;
      for (const t of items.slice(1)) {
        if (field === "note") { setVal(t.k, { note: (D.data.values[items[0].k] || {}).note || "" }); rerender(t); n++; }
        else if (applyCell(items[0], t, false)) n++;
      }
      const she = items.slice(1).filter(t => t.she).length;
      paintSel(); return toast("Đã điền xuống " + n + " dòng" + (n < items.length - 1 ? " (bỏ qua dòng khác kiểu)" : "") + (she ? ". Có " + she + " mục SHE (LOTO / an toàn): xác nhận đã kiểm tra thực tế từng mục." : ""));
    }
    const tr = document.activeElement && document.activeElement.closest && document.activeElement.closest("tr[data-k]");
    const it = tr && D.form.items.find(x => x.k === tr.dataset.k);
    if (!it) return toast("Chọn dòng (bấm ô Stt) hoặc đặt con trỏ vào một dòng rồi bấm Ctrl+D.", true);
    let j = idxOf(it) - 1;
    while (j >= 0 && (!fillable(D.form.items[j]) || (field !== "note" && (D.form.items[j].t === "num") !== (it.t === "num")))) j--;
    if (j < 0) return toast("Không có dòng phía trên để chép.", true);
    const src = D.form.items[j];
    if (field === "note") { setVal(it.k, { note: (D.data.values[src.k] || {}).note || "" }); rerender(it); }
    else applyCell(src, it, false);
    const n = $(field === "note" ? ".note-in" : ".num-in, .tg", D.rowEls[it.k]); if (n) n.focus();
  }
  function fillDownRecord() {
    const el = document.activeElement;
    if (rmulti()) {
      const R = rr(), cols = recCols(R.tbl);
      if (R.r2 === R.r1) return toast("Chọn từ 2 dòng trở lên để điền xuống.", true);
      ensureRows(R.tbl, R.r2 + 1);
      for (let c = R.c1; c <= R.c2; c++) {
        for (const k of selKeys(R.tbl, cols[c])) {
          const v = (D.data[R.tbl][R.r1] || {})[k] || "";
          for (let i = R.r1 + 1; i <= R.r2; i++) D.data[R.tbl][i][k] = v;
        }
      }
      dirty(); D.redraws[R.tbl](); paintSel();
      return toast("Đã điền xuống " + (R.r2 - R.r1) + " dòng × " + (R.c2 - R.c1 + 1) + " cột");
    }
    if (!el || !el.dataset || !el.dataset.tbl) return toast("Đặt con trỏ vào ô cần điền rồi bấm Ctrl+D.", true);
    const tbl = el.dataset.tbl, i = Number(el.dataset.row), col = el.dataset.col;
    if (i === 0) return toast("Không có dòng phía trên để chép.", true);
    D.data[tbl][i][col] = (D.data[tbl][i - 1] || {})[col] || "";
    el.value = D.data[tbl][i][col]; dirty(); recalc();
  }
  async function copySel() {
    if (Core.isRec(D.form) && D.rsel) {
      const R = rr(), cols = recCols(R.tbl), lines = [];
      for (let i = R.r1; i <= R.r2; i++) {
        const row = D.data[R.tbl][i] || {}, calc = Core.calcRow(D.form, R.tbl, row), cells = [];
        for (let c = R.c1; c <= R.c2; c++) { const col = cols[c], ks = selKeys(R.tbl, col); cells.push(!col ? "" : col.type === "calc" ? (calc[col.k] ?? "") : col.type === "chk" ? (row[col.k] ? "TRUE" : "FALSE") : ks.length > 1 ? ks.map(k => row[k] || "").join(SUBSEP) : row[col.k] || ""); }
        lines.push(cells.join("\t"));
      }
      const text = lines.join("\n");
      S.clip = { kind: "grid", text };
      const ok = await copyText(text);
      return toast((ok ? "Đã copy " : "Đã ghi nhớ ") + lines.length + " dòng × " + (R.c2 - R.c1 + 1) + " cột" + (ok ? " — dán sang Excel hoặc ô khác bằng Ctrl+V" : ""));
    }
    const items = selItems();
    if (!items.length) return false;
    S.clip = { kind: "rows", vals: items.map(it => Object.assign({ t: it.t }, D.data.values[it.k] || {})) };
    const RES = { ok: "Đạt", ng: "Không đạt", na: "N/A" };
    await copyText(items.map(it => { const v = D.data.values[it.k] || {}; return [it.no, it.vi, it.t === "num" ? (v.r === "na" ? "N/A" : v.v || "") : RES[v.r] || "", v.note || ""].join("\t"); }).join("\n"));
    toast("Đã copy " + items.length + " dòng — chọn dòng đích rồi Ctrl+V");
    return true;
  }
  function pasteSel() {
    if (!S.clip) return false;
    if (S.clip.kind === "rows") {
      const items = selItems();
      if (!items.length) return false;
      let n = 0;
      items.forEach((it, i) => {
        const v = S.clip.vals[i % S.clip.vals.length], patch = { note: v.note || "" };
        if (v.r === "na") patch.r = "na";
        else if (v.t === "num" && it.t === "num") { patch.v = v.v || ""; patch.r = ""; }
        else if (v.t !== "num" && it.t !== "num") patch.r = v.r || "";
        else return;
        setVal(it.k, patch); rerender(it); n++;
      });
      paintSel(); toast("Đã dán vào " + n + " dòng"); return true;
    }
    if (S.clip.kind === "grid" && D.rsel) return pasteText(S.clip.text);
    return false;
  }
  // Thanh cong cu khi dang chon (dung duoc tren dien thoai, khong can phim)
  function selBar() {
    let b = $(".selbar");
    const rec = D && D.form && Core.isRec(D.form);
    const n = D && D.edit ? (rec ? rcount() : selItems().length) : 0;
    if (!n || (rec && n < 2)) { if (b) b.remove(); return; }   // bang F.007: chi hien khi chon tu 2 o
    if (!b) { b = h("div", { class: "selbar", role: "toolbar", "aria-label": "Thao tác trên vùng chọn" }); document.body.appendChild(b); }
    const R = rec ? rr() : null;
    fill(b, h("span", null, "Đã chọn " + n + (rec ? " ô (" + (R.r2 - R.r1 + 1) + "×" + (R.c2 - R.c1 + 1) + ")" : " dòng")),
      h("button", { class: "btn btn-sm", type: "button", disabled: rec ? R.r2 === R.r1 : n < 2, onclick: () => fillDown() }, "Điền xuống (Ctrl+D)"),
      D.form.kind === "check" ? h("button", { class: "btn btn-sm", type: "button", disabled: n < 2, onclick: () => fillDown("note") }, "Điền ghi chú") : null,
      h("button", { class: "btn btn-sm", type: "button", onclick: copySel }, "Copy (Ctrl+C)"),
      h("button", { class: "btn btn-sm", type: "button", onclick: pasteBtn }, "Dán (Ctrl+V)"),
      rec ? h("button", { class: "btn btn-sm", type: "button", onclick: clearCells }, "Xóa ô (Del)") : null,
      h("button", { class: "btn btn-sm btn-ghost", type: "button", onclick: clearSel, "aria-label": "Bỏ chọn" }, icon("x")));
  }
  async function pasteBtn() {
    let t = null;
    try { t = await navigator.clipboard.readText(); } catch (e) { /* bi chan: dung ban copy noi bo */ }
    if (t === null || t === "") t = S.clip && S.clip.kind === "grid" ? S.clip.text : null;
    if (t !== null && Core.isRec(D.form) && D.rsel) return pasteText(t);
    if (!pasteSel()) toast("Chưa có gì để dán — hãy Copy trước (hoặc dùng Ctrl+V).", true);
  }
  function clearCells() {
    if (!D.rsel) return;
    const R = rr(), cols = recCols(R.tbl); ensureRows(R.tbl, R.r2 + 1);
    for (let i = R.r1; i <= R.r2; i++) for (let c = R.c1; c <= R.c2; c++) for (const k of selKeys(R.tbl, cols[c])) D.data[R.tbl][i][k] = "";
    dirty(); D.redraws[R.tbl](); paintSel(); toast("Đã xóa " + rcount() + " ô");
  }
  // Dan van ban (tab / xuong dong) vao bang F.007: o 1x1 dan vao ca vung chon; luoi nhieu o dan tu goc tren-trai cua vung chon
  const putCell = (tbl, i, col, v) => { const ks = selKeys(tbl, col); if (!ks.length) return;
    const parts = ks.length > 1 && String(v).includes(SUBSEP) ? String(v).split(SUBSEP).map(x => x.trim()) : null;   // "a / b" -> lan 1, lan 2
    ks.forEach((k, j) => { D.data[tbl][i][k] = convVal(col, parts ? parts[j] ?? "" : v); }); };
  function pasteText(text, tbl, r0, c0) {
    const rect = rmulti() && (!tbl || D.rsel.tbl === tbl) ? rr() : null;
    if (rect) { tbl = rect.tbl; r0 = rect.r1; c0 = rect.c1; }
    else if (!tbl && D.rsel) { const R = rr(); tbl = R.tbl; r0 = R.r1; c0 = R.c1; }
    if (!tbl) return false;
    const cols = recCols(tbl);
    const grid = String(text).replace(/\r/g, "").replace(/\n+$/, "").split("\n").map(l => l.split("\t"));
    const one = grid.length === 1 && grid[0].length === 1;
    let nr, nc;
    if (one && rect) {                                            // 1 gia tri -> dien day vung chon
      nr = rect.r2 - rect.r1 + 1; nc = rect.c2 - rect.c1 + 1;
      ensureRows(tbl, rect.r2 + 1);
      for (let i = rect.r1; i <= rect.r2; i++) for (let c = rect.c1; c <= rect.c2; c++) putCell(tbl, i, cols[c], grid[0][0]);
    } else {
      if (r0 + grid.length > 200) { toast("Tối đa 200 dòng.", true); return true; }
      nr = grid.length; nc = Math.max(...grid.map(g => g.length));
      ensureRows(tbl, r0 + nr);
      grid.forEach((cells, r) => cells.forEach((v, j) => putCell(tbl, r0 + r, cols[c0 + j], v)));
      D.rsel = nr * Math.min(nc, cols.length - c0) > 1 ? { tbl, ar: r0, fr: r0 + nr - 1, ac: c0, fc: Math.min(cols.length - 1, c0 + nc - 1) } : D.rsel;
    }
    dirty(); D.redraws[tbl](); paintSel();
    toast("Đã dán " + nr + " dòng × " + nc + " cột");
    return true;
  }
  /* Chon vung bang chuot (keo qua nhieu o), Shift+bam, Shift+mui ten; bam so dong de chon ca dong */
  let drag = null;
  const tdAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest("table.rec td[data-tbl]") : null; };
  document.addEventListener("mousedown", e => {
    if (!D || !D.edit || e.button !== 0) return;
    const t = e.target;
    const no = t.closest && t.closest("td.c-no.pick");      // phieu biểu mẫu: keo tren cot Stt de chon nhieu dong
    if (no) { const tr = no.closest("tr[data-k]"), it = tr && D.form.items.find(x => x.k === tr.dataset.k); if (it) D.cdrag = { idx: idxOf(it), group: it.group, moved: false }; return; }
    const td = t.closest && t.closest("table.rec td[data-tbl]");
    if (!td) { if (D.rsel && !(t.closest && t.closest(".selbar, .modal"))) { D.rsel = null; paintSel(); } return; }
    const tbl = td.dataset.tbl, i = Number(td.dataset.row), c = Number(td.dataset.ci), last = recCols(tbl).length - 1, isNo = c < 0;
    D.csel = null;
    if (e.shiftKey && D.rsel && D.rsel.tbl === tbl) { e.preventDefault(); D.rsel.fr = i; D.rsel.fc = isNo ? last : Math.max(0, c); if (isNo) D.rsel.ac = 0; paintSel(); drag = { tbl, isNo, moved: true }; return; }
    D.rsel = isNo ? { tbl, ar: i, fr: i, ac: 0, fc: last } : { tbl, ar: i, fr: i, ac: c, fc: c };
    drag = { tbl, isNo, moved: false };
    paintSel();
  });
  document.addEventListener("mousemove", e => {
    if (!(e.buttons & 1)) { drag = null; if (D) D.cdrag = null; return; }
    if (D && D.cdrag) {
      const el = document.elementFromPoint(e.clientX, e.clientY), tr = el && el.closest && el.closest("tr[data-k]"), it = tr && D.form.items.find(x => x.k === tr.dataset.k);
      if (it && idxOf(it) !== D.csel_last) {
        D.csel_last = idxOf(it);
        if (idxOf(it) !== D.cdrag.idx || D.cdrag.moved) { D.cdrag.moved = true; D.cdragMoved = true; D.rsel = null; D.csel = { a: D.cdrag.idx, b: idxOf(it), group: D.cdrag.group }; paintSel(); }
      }
      return;
    }
    if (!drag || !D || !D.rsel) return;
    const td = tdAt(e.clientX, e.clientY);
    if (!td || td.dataset.tbl !== drag.tbl) return;
    const i = Number(td.dataset.row), c = Math.max(0, Number(td.dataset.ci)), S0 = D.rsel;
    const fc = drag.isNo ? S0.fc : c;
    if (i === S0.fr && fc === S0.fc) return;
    if (!drag.moved) {
      drag.moved = true; document.body.classList.add("selecting");
      const a = document.activeElement; if (a && a.setSelectionRange) { try { a.setSelectionRange(a.value.length, a.value.length); } catch (x) { /* */ } }
      if (window.getSelection) window.getSelection().removeAllRanges();
    }
    S0.fr = i; S0.fc = fc; paintSel();
  });
  document.addEventListener("mouseup", () => {
    drag = null; document.body.classList.remove("selecting");
    if (D && D.cdrag) { D.cdrag = null; D.csel_last = null; setTimeout(() => { D.cdragMoved = false; }, 0); }
  });
  document.addEventListener("keydown", e => {
    if (!D || !D.edit || $(".modal")) return;
    const t = e.target, mod = e.ctrlKey || e.metaKey, inRec = t.dataset && t.dataset.tbl;
    const arrows = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] };
    if (inRec && e.shiftKey && !mod && arrows[e.key]) {
      const [dr, dc] = arrows[e.key], tbl = t.dataset.tbl, cols = recCols(tbl);
      const caretOk = dc === 0 || rmulti() || t.tagName === "SELECT" || (dc < 0 ? (t.selectionStart === 0 && t.selectionEnd === 0) : (t.selectionStart === t.value.length && t.selectionEnd === t.value.length));
      if (!caretOk) return;                                   // Shift+trai/phai trong o dang go chu: giu hanh vi chon chu
      e.preventDefault();
      const ci = cols.findIndex(c => c.k === String(t.dataset.col).replace(/__\d+$/, ""));
      if (!D.rsel || D.rsel.tbl !== tbl) D.rsel = { tbl, ar: Number(t.dataset.row), fr: Number(t.dataset.row), ac: ci, fc: ci };
      D.rsel.fr = Math.max(0, Math.min(D.data[tbl].length - 1, D.rsel.fr + dr));
      D.rsel.fc = Math.max(0, Math.min(cols.length - 1, D.rsel.fc + dc));
      const nx = cellEl(tbl, D.rsel.fr, D.rsel.fc); if (nx) nx.focus({ preventScroll: false });
      return paintSel();
    }
    if (!mod) {
      if (e.key === "Escape" && (D.csel || D.rsel)) clearSel();
      else if ((e.key === "Delete" || e.key === "Backspace") && rmulti() && Core.isRec(D.form)) { e.preventDefault(); clearCells(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (k === "d") { e.preventDefault(); fillDown(t.classList && t.classList.contains("note-in") ? "note" : undefined); return; }
    const multi = (D.csel && selItems().length) || rmulti();
    const inText = t.tagName === "INPUT" || t.tagName === "TEXTAREA";
    if (k === "c" && multi && !(inText && t.selectionStart !== t.selectionEnd && !rmulti())) { e.preventDefault(); copySel(); }
    if (k === "v" && D.csel && selItems().length && S.clip && S.clip.kind === "rows") { e.preventDefault(); pasteSel(); }
  });
  // Dan (Ctrl+V) khi dang chon vung nhieu o ma con tro khong nam trong o nhap (vd bam so dong)
  document.addEventListener("paste", e => {
    if (!D || !D.edit || !rmulti() || $(".modal")) return;
    const t = e.target;
    if (t && t.dataset && t.dataset.tbl) return;              // o nhap tu xu ly (pasteGrid)
    const text = (e.clipboardData || window.clipboardData).getData("text");
    if (text) { e.preventDefault(); pasteText(text); }
  });
  function rerender(it, focusNote) {
    const old = D.rowEls[it.k], el = rowEl(it);
    old.replaceWith(el); D.rowEls[it.k] = el;
    if (focusNote) { const n = $(".note-in", el); if (n && !n.value) n.focus(); }
  }
  function setVal(k, patch) {
    D.data.values[k] = Object.assign({}, D.data.values[k] || {}, patch);
    dirty();
  }

  async function shrink(file) {   // nen anh tren may: canh dai toi da 1600px, JPEG 0.8
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Không đọc được ảnh.")); i.src = url; });
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.8);
    } finally { URL.revokeObjectURL(url); }
  }
  async function addPhoto(it, file) {
    try {
      if (!(await ensureCreated())) return;
      toast("Đang tải ảnh lên…");
      const data = await shrink(file);
      const p = await api("POST", "api/submissions/" + D.id + "/photos", { item: it.k, data });
      D.photos.push(p);
      rerender(it); updateProgress();
      toast("Đã thêm ảnh mục " + it.no);
    } catch (e) { toast(e.message, true); }
  }
  async function delPhoto(it, p) {
    const ok = await dialog({ title: "Xóa ảnh?", intro: "Ảnh hiện trạng mục " + it.no + " sẽ bị xóa khỏi phiếu.", ok: "Xóa ảnh", okClass: "btn-danger" });
    if (!ok) return;
    try { await api("DELETE", "api/photos/" + p.id); D.photos = D.photos.filter(x => x.id !== p.id); rerender(it); updateProgress(); }
    catch (e) { toast(e.message, true); }
  }

  /* ---------- Bang nhap lieu dung chung (F.007 + cac bieu mau kind "grid") ---------- */
  // 06/12/2026: th co class col-<khoa> de CSS dat do rong tung cot
  const recTh = c => h("th", { scope: "col", class: ["col-" + c.k, isNew("col:" + D.thTbl + ":" + c.k) ? "tpl-new" : ""].join(" ").trim(), title: isNew("col:" + D.thTbl + ":" + c.k) ? "Thay đổi ở phiên bản v" + D.form.version + " (hiệu lực " + fmtD(D.form.effective) + ")" : null },
    c.vi.replace(/^.* – /, ""), c.unit ? h("span", { class: "en" }, "(" + dispUnit(c.unit) + ")") : null);
  const hasNoCol = key => !(key === "qrows" && D.form.qBatch);            // F007 v2: cot "No." cua bang chat luong = Batch nhap tay
  function recTable(key, cols, groups) {
    const f = D.form, grid = f.kind === "grid", tdef = grid ? f.tables.find(t => t.key === key) : null;
    const noTxt = grid ? (tdef.noLabel || ["Stt"])[0] : "No.", noCol = hasNoCol(key);
    if (grid && !groups && cols.some(c => c.grp)) {            // nhom cot theo c.grp: cac cot lien tiep cung nhom gop 1 o tren
      groups = []; let i = 0;
      while (i < cols.length) {
        const c = cols[i];
        if (!c.grp) { groups.push([[c.vi, c.unit ? h("span", { class: "en" }, "(" + c.unit + ")") : null], 1, true, c.k]); i++; continue; }
        let n = 1; while (i + n < cols.length && cols[i + n].grp === c.grp) n++;
        groups.push([c.grp, n]); i += n;
      }
    }
    const tb = h("tbody");
    const draw = () => { D.calcEls[key] = []; fill(tb, D.data[key].map((row, i) => (grid ? gridRow(key, cols, row, i, draw) : recRow(key, cols, row, i, draw)))); recalc(); };
    (D.redraws = D.redraws || {})[key] = draw;
    draw();
    const delTh = rs => (D.edit ? h("th", { rowspan: rs }, h("span", { class: "vh" }, "Xóa")) : null);
    D.thTbl = key;
    const top = groups ? h("tr", null, noCol ? h("th", { rowspan: "2" }, noTxt) : null, groups.map(g => h("th", { colspan: g[1] > 1 ? String(g[1]) : null, rowspan: g[1] === 1 && g[2] ? "2" : null, class: g[3] ? "col-" + g[3] : null }, g[0])), delTh("2")) : null;
    const sub = groups ? h("tr", null, cols.filter((c, i) => !colIsSingle(groups, i)).map(recTh)) : h("tr", null, noCol ? h("th", null, noTxt) : null, cols.map(recTh), delTh());
    const maxRows = grid ? (tdef.maxRows || 30) : 200;
    const addLbl = grid ? "Thêm " + (tdef.rowLabel || "dòng").toLowerCase() : key === "rows" ? "Thêm mẻ rang" : "Thêm mẫu kiểm tra";
    return [h("div", { class: "tbl-paper" }, h("table", { class: "paper rec" + (grid ? " grid" : "") + (grid && Core.repN(tdef) > 1 ? " repgrid" : "") }, h("thead", null, top, sub), tb)),
      h("p", { class: "addrow no-print" },
        D.edit ? h("button", { class: "btn btn-sm", type: "button", onclick: () => { if (D.data[key].length >= maxRows) return toast("Tối đa " + maxRows + " dòng.", true); D.data[key].push(grid ? Core.newRow(tdef) : {}); dirty(); draw(); const rowsEl = tb.querySelectorAll('tr[data-k]'); const lastK = rowsEl.length ? rowsEl[rowsEl.length - 1].dataset.k : null; const i = lastK ? tb.querySelector('tr[data-k="' + lastK + '"] input, tr[data-k="' + lastK + '"] textarea, tr[data-k="' + lastK + '"] select') : null; if (i) i.focus(); } },
          icon("plus"), grid ? addLbl + " (trống)" : addLbl) : null,
        // 06/12/2026: Nhan ban = them dong moi, chep thong tin mau cua dong cuoi (Sample Name, PO, Batch, SSCC, ngay...) — khong chep ket qua
        D.edit && grid ? h("button", { class: "btn btn-sm", type: "button", title: "Thêm dòng mới, sao chép thông tin mẫu của dòng trên cùng (không chép kết quả)", onclick: () => {
          const rows = D.data[key]; if (rows.length >= maxRows) return toast("Tối đa " + maxRows + " dòng.", true);
          const src = rows[rows.length - 1] || {}, r = Core.newRow(tdef);
          for (const c of tdef.cols) {
            if (c.rep || c.k === tdef.noteCol || c.k === "note" || c.formula || c.expr) continue;
            const info = ["text", "date", undefined].includes(c.type) || (c.type === "sel" && !(c.bad && c.bad.length));
            if (info && String(src[c.k] || "").trim()) r[c.k] = src[c.k];
          }
          rows.push(r); dirty(); draw(); toast("Đã nhân bản dòng " + (rows.length - 1) + " → dòng " + rows.length);
        } }, icon("copy"), "Nhân bản") : null,
        D.edit && grid && tdef.sapPick ? h("button", { class: "btn btn-sm", type: "button", title: "Chọn Batch + SSCC đầu từ tab SAP, bước nhảy SSCC → tự điền các mẫu", onclick: () => sapPickDlg(key, tdef) }, icon("database"), "Chọn từ SAP") : null,
        h("button", { class: "btn btn-sm btn-ghost", type: "button", onclick: () => copyGrid(key, cols) }, icon("copy"), "Copy bảng"),
        D.edit ? h("span", { class: "muted small" }, grid && Core.repN(tdef) > 1 ? "Mỗi mẫu có " + Core.repN(tdef) + " dòng con (" + ((tdef.repLabels || []).join(" / ") || "lần đo 1 / lần đo 2") + "); ô gộp dòng là thông tin chung của mẫu."
          : "Mẹo: chọn vùng ô trong Excel, Ctrl+C rồi bấm vào ô đầu tiên ở đây và Ctrl+V.") : null)];
  }

  /* ---------- Bang Stocking duoi bien ban rang (F.007 ban 3) ---------- */
  function stockBody() {
    const f = D.form, cfg = f.stock;
    if (!D.data.stock) recDefaults(D.data, f);
    const st = D.data.stock, canS = !!(S.me.canEdit || S.me.canApprove || S.me.isAdmin);
    const direct = D.edit && canS;                                                                    // di theo luu tu dong cua phieu
    const side = !D.edit && !!(S.me.canApprove || S.me.isAdmin) && !!D.id && !D.preview && ["draft", "returned", "submitted"].includes(D.sub.status);   // User approve / admin chinh rieng bang nay
    const enabled = direct || side;
    D.stockEls = { gc: [], rc: [], warn: h("div", { class: "stock-warn no-print", role: "status" }) };
    const grid = { gc: [], rc: [] };                                                                  // grid[bang][dong][cot nhap] = { obj, k, x } de dan nhieu o tu Excel
    const changed = () => { if (direct) dirty(); else { D.stockDirty = true; paintStockBtn(); } recalc(); };
    const inp = (obj, k, g, row, col) => {
      const x = h("input", { type: "text", inputmode: k === "code" ? "text" : "decimal", maxlength: k === "code" ? "40" : "14", disabled: !enabled, "aria-label": k });
      x.value = obj[k] || "";
      x.addEventListener("input", () => { obj[k] = k === "code" ? x.value : x.value.replace(",", "."); changed(); });
      (grid[g][row] = grid[g][row] || [])[col] = { obj, k, x };
      x.addEventListener("paste", e => {                                                              // dan vung o tu Excel (tab / xuong dong): tu dong vao cac o vang, bo qua cot tu tinh
        if (!enabled) return;
        const text = (e.clipboardData || window.clipboardData).getData("text");
        if (!/[\t\n]/.test(text.replace(/\r?\n$/, ""))) return;
        e.preventDefault(); pasteStock(grid, g, row, col, text, changed);
      });
      return h("td", { class: enabled ? "yel" : null }, x);
    };
    const calc = () => h("td", { class: "calc" }, "0");
    const th = t => h("th", { scope: "col" }, t);
    const gc = h("tbody"), rc = h("tbody");
    for (let i = 0; i < cfg.gcSilos; i++) { const use = calc(), end = calc(); D.stockEls.gc[i] = { use, end };
      gc.appendChild(h("tr", null, h("td", { class: "c-no" }, String(i + 1)), inp(st.gc[i], "code", "gc", i, 0), inp(st.gc[i], "begin", "gc", i, 1), inp(st.gc[i], "tip", "gc", i, 2), use, end)); }
    for (let i = 0; i < cfg.rcSilos; i++) { const made = calc(), end = calc(); D.stockEls.rc[i] = { made, end };
      rc.appendChild(h("tr", null, h("td", { class: "c-no" }, String(i + 1)), inp(st.rc[i], "begin", "rc", i, 0), made, inp(st.rc[i], "use", "rc", i, 1), end)); }
    D.stockBtn = h("p", { class: "addrow no-print" });
    paintStockBtn();
    const copyBar = h("p", { class: "addrow no-print" },
      h("button", { class: "btn btn-sm btn-ghost", type: "button", onclick: () => copyStock("gc") }, icon("copy"), "Copy bảng Green coffee"),
      h("button", { class: "btn btn-sm btn-ghost", type: "button", onclick: () => copyStock("rc") }, icon("copy"), "Copy bảng Roasted coffee"),
      enabled ? h("span", { class: "muted small" }, "Mẹo: chọn vùng ô trong Excel, Ctrl+C rồi bấm vào ô vàng đầu tiên ở đây và Ctrl+V — có thể dán nhiều ô / nhiều dòng.") : null);
    const out = h("div", { class: "stock" },
      h("div", { class: "stock-wrap" },
        h("div", { class: "tbl-paper" }, h("table", { class: "paper stock-t" }, h("thead", null,
          h("tr", null, h("th", { colspan: "6" }, "Green coffee")),
          h("tr", null, th("GC silo"), th("Batch Code"), th("GC beginning stock (kg)"), th("GC tipping more (kg)"), th("GC Use in shift (kg)"), th("GC end stock (kg)"))), gc)),
        h("div", { class: "tbl-paper" }, h("table", { class: "paper stock-t" }, h("thead", null,
          h("tr", null, h("th", { colspan: "5" }, "Roasted coffee")),
          h("tr", null, th("RC silo"), th("RC beginning stock (kg)"), th("RC Roasted in shift (kg)"), th("RC Use in shift (kg)"), th("RC end stock (kg)"))), rc))),
      h("p", { class: "formula" }, "GC Use in shift = tổng Green Coffee Weight + GC Mixing Weight của các mẻ có cùng số silo (trừ vào silo GC)   ·   RC Roasted in shift = tổng RC weight của các mẻ có cùng RC Silo (cộng vào silo RC)   ·   End stock = beginning ± in shift"),
      h("p", { class: "muted small no-print" }, enabled ? "Ô vàng: nhập tay. Các ô còn lại tự tính theo số silo ở bảng mẻ rang." : "Ô vàng do người lập phiếu (khi phiếu đang soạn) hoặc Người duyệt / Admin nhập; các cột dùng / rang trong ca tự tính theo số silo ở bảng mẻ rang."),
      copyBar, D.stockBtn, D.stockEls.warn);
    D.stockGrid = grid; D.stockChanged = changed; D.stockEnabled = enabled; D.stockSel = null;
    stockSelect({ gc, rc });
    const doc = D; setTimeout(() => { if (D === doc) recalc(); }, 0);
    return out;
  }
  /* Quet chon nhieu o trong bang Stocking (giu chuot keo qua cac o, nhu Excel): Ctrl+C chep vung chon, Delete xoa cac o vang,
     Ctrl+V dan vao vung chon (1 gia tri -> dien het vung; nhieu o -> dan tu o tren-trai). Esc / bam ra ngoai de bo chon. */
  const STOCK_IN = { gc: [-1, 0, 1, 2, -1, -1], rc: [-1, 0, -1, 1, -1] };                              // cot bang -> vi tri o nhap (-1: cot so silo / tu tinh)
  function stockCell(el) { const td = el && el.closest ? el.closest("td") : null; const tr = td && td.parentNode, tb = tr && tr.parentNode;
    if (!td || !tb || !tb.dataset.sg) return null; return { g: tb.dataset.sg, r: [...tb.children].indexOf(tr), c: [...tr.children].indexOf(td), td }; }
  function paintStockSel() {
    document.querySelectorAll("td.ssel").forEach(x => x.classList.remove("ssel"));
    const q = D && D.stockSel; if (!q) return;
    const tb = document.querySelector('tbody[data-sg="' + q.g + '"]'); if (!tb) return;
    for (let r = q.r1; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) { const td = tb.children[r] && tb.children[r].children[c]; if (td) td.classList.add("ssel"); }
  }
  function stockSelect(tbs) {
    tbs.gc.dataset.sg = "gc"; tbs.rc.dataset.sg = "rc";
    let drag = null;
    const range = (a, b) => ({ g: a.g, r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r), c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c) });
    for (const tb of [tbs.gc, tbs.rc]) {
      tb.addEventListener("mousedown", e => {
        if (e.button !== 0) return;
        const c = stockCell(e.target); if (!c) return;
        drag = { a: c, moved: false };
        if (e.shiftKey && D.stockSel && D.stockSel.g === c.g && D.stockSel.anchor) { e.preventDefault(); D.stockSel = Object.assign(range(D.stockSel.anchor, c), { anchor: D.stockSel.anchor }); paintStockSel(); drag = null; }
      });
      tb.addEventListener("mouseover", e => {
        if (!drag) return;
        const c = stockCell(e.target); if (!c || c.g !== drag.a.g) return;
        if (!drag.moved && c.r === drag.a.r && c.c === drag.a.c) return;
        drag.moved = true; document.body.classList.add("ssel-drag");
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        D.stockSel = Object.assign(range(drag.a, c), { anchor: drag.a }); paintStockSel();
      });
    }
    const up = () => { if (drag) { document.body.classList.remove("ssel-drag"); if (!drag.moved) { D.stockSel = null; paintStockSel(); } drag = null; } };
    document.addEventListener("mouseup", up);
    if (window.__stockSelBound) return; window.__stockSelBound = true;
    document.addEventListener("mousedown", e => { if (D && D.stockSel && !stockCell(e.target)) { D.stockSel = null; paintStockSel(); } });
    document.addEventListener("keydown", e => {
      const q = D && D.stockSel; if (!q) return;
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (k === "escape") { D.stockSel = null; paintStockSel(); return; }
      if (mod && k === "c") { e.preventDefault(); stockSelCopy(); }
      else if ((k === "delete" || k === "backspace") && D.stockEnabled) { e.preventDefault(); stockSelFill(""); }
    });
    document.addEventListener("paste", e => {
      const q = D && D.stockSel; if (!q || !D.stockEnabled) return;
      const text = (e.clipboardData || window.clipboardData).getData("text"); if (!text) return;
      e.preventDefault();
      const body = text.replace(/\r?\n$/, "");
      if (!/[\t\n]/.test(body)) return stockSelFill(body);                                            // 1 gia tri -> dien het vung chon
      let c0 = q.c1; while (c0 <= q.c2 && STOCK_IN[q.g][c0] < 0) c0++;
      if (c0 > q.c2) return toast("Vùng chọn không có ô nhập tay.", true);
      pasteStock(D.stockGrid, q.g, q.r1, STOCK_IN[q.g][c0], text, D.stockChanged);
    });
  }
  function stockSelFill(val) {
    const q = D.stockSel; let n = 0;
    for (let r = q.r1; r <= q.r2; r++) for (let c = q.c1; c <= q.c2; c++) {
      const ci = STOCK_IN[q.g][c]; const cell = ci >= 0 && D.stockGrid[q.g][r] && D.stockGrid[q.g][r][ci]; if (!cell) continue;
      const v = cell.k === "code" ? String(val).trim() : cleanNum(val);
      if (cell.k !== "code" && !/^-?\d*\.?\d*$/.test(v)) continue;
      cell.obj[cell.k] = v; cell.x.value = v; n++;
    }
    D.stockChanged(); toast(val === "" ? "Đã xóa " + n + " ô" : "Đã điền " + n + " ô", false);
  }
  async function stockSelCopy() {
    const q = D.stockSel, R = calcStockNow(); if (!R) return;
    const st = D.data.stock, v = (o, k) => (o && o[k] !== undefined ? o[k] : "");
    const row = q.g === "gc" ? i => [i + 1, v(st.gc[i], "code"), v(st.gc[i], "begin"), v(st.gc[i], "tip"), R.gc[i].use, R.gc[i].end] : i => [i + 1, v(st.rc[i], "begin"), R.rc[i].made, v(st.rc[i], "use"), R.rc[i].end];
    const lines = []; for (let r = q.r1; r <= q.r2; r++) lines.push(row(r).slice(q.c1, q.c2 + 1).join("\t"));
    toast((await copyText(lines.join("\n"))) ? "Đã sao chép " + lines.length + " dòng — dán vào Excel bằng Ctrl+V" : "Trình duyệt chặn sao chép.", false);
  }
  // Lam sach so dan tu Excel: bo khoang trang, dau phay ngan nghin, doi phay thap phan thanh cham
  function cleanNum(v) {
    v = String(v || "").replace(/\u00a0/g, " ").replace(/\s+/g, "");
    if (!v) return "";
    if (v.includes(",") && v.includes(".")) v = v.lastIndexOf(",") > v.lastIndexOf(".") ? v.replace(/\./g, "").replace(",", ".") : v.replace(/,/g, "");   // dau cuoi cung la dau thap phan
    else if (/^-?\d{1,3}(,\d{3})+$/.test(v)) v = v.replace(/,/g, "");
    else v = v.replace(",", ".");
    return v;
  }
  // Dan khoi o tu Excel vao bang Stocking, bat dau tu o dang chon. Cot tu tinh (Use / End stock) va cot so silo bi bo qua:
  // dan nguyen ca bang (GC: 6 cot, RC: 5 cot) thi tu nhan dien; dan rieng cac cot nhap thi dien lan luot vao o vang.
  function pasteStock(grid, g, row, col, text, changed) {
    let lines = text.replace(/\r/g, "").replace(/\n$/, "").split("\n").map(l => l.split("\t"));
    const rowsMax = grid[g].length, nIn = (grid[g][0] || []).length, full = g === "gc" ? 6 : 5;
    const map = g === "gc" ? [-1, 0, 1, 2, -1, -1] : [-1, 0, -1, 1, -1];                              // vi tri o nhap cua tung cot khi dan nguyen bang
    if (lines.length > 1 && /silo/i.test(lines[0][0] || "")) lines.shift();                          // bo dong tieu de neu dan ca bang kem tieu de
    // Excel gop o theo chieu doc (moi dong bang = 2-3 dong Excel): khi copy, dong thu 2.. cua o gop la dong trong -> gop lai thanh 1 dong
    const blank = l => l.every(c => !String(c || "").trim());
    for (const k of [2, 3, 4]) {
      if (lines.length > k && lines.some((l, i) => i % k === 0 && !blank(l)) && lines.every((l, i) => i % k === 0 || blank(l))) { lines = lines.filter((l, i) => i % k === 0); break; }
    }
    const width = Math.max(...lines.map(l => l.length));
    let n = 0;
    lines.forEach((cells, r) => {
      const ri = row + r; if (ri >= rowsMax) return;
      cells.forEach((v, c) => {
        const ci = width === full && col === 0 ? map[c] : col + c;
        if (ci < 0 || ci >= nIn) return;
        const cell = grid[g][ri][ci]; if (!cell) return;
        const val = cell.k === "code" ? String(v || "").trim() : cleanNum(v);
        if (cell.k !== "code" && !/^-?\d*\.?\d*$/.test(val)) return;                                  // khong phai so -> bo qua
        cell.obj[cell.k] = val; cell.x.value = val; n++;
      });
    });
    changed();
    toast("Đã dán " + n + " ô vào bảng Stocking" + (lines.length + row > rowsMax ? " (bỏ qua dòng vượt quá " + rowsMax + " silo)" : ""), false);
  }
  async function copyStock(g) {
    const R = calcStockNow(); if (!R) return;
    const st = D.data.stock, val = (o, k) => (o && o[k] !== undefined ? o[k] : "");
    const lines = g === "gc"
      ? [["GC silo", "Batch Code", "GC beginning stock (kg)", "GC tipping more (kg)", "GC Use in shift (kg)", "GC end stock (kg)"]].concat(R.gc.map((x, i) => [i + 1, val(st.gc[i], "code"), val(st.gc[i], "begin"), val(st.gc[i], "tip"), x.use, x.end]))
      : [["RC silo", "RC beginning stock (kg)", "RC Roasted in shift (kg)", "RC Use in shift (kg)", "RC end stock (kg)"]].concat(R.rc.map((x, i) => [i + 1, val(st.rc[i], "begin"), x.made, val(st.rc[i], "use"), x.end]));
    toast((await copyText(lines.map(l => l.join("\t")).join("\n"))) ? "Đã sao chép bảng " + (g === "gc" ? "Green coffee" : "Roasted coffee") + " — dán vào Excel bằng Ctrl+V" : "Trình duyệt chặn sao chép.", false);
  }
  const calcStockNow = () => { try { return Core.calcStock(D.form, Object.assign({ header: D.header }, D.data)); } catch (e) { return null; } };
  function paintStockBtn() {
    if (!D.stockBtn) return;
    const doc = D;
    const side = !D.edit && !!D.id && !D.preview && (S.me.canApprove || S.me.isAdmin) && ["draft", "returned", "submitted"].includes(D.sub.status);
    fill(D.stockBtn, side ? [h("button", { class: "btn btn-sm btn-primary", type: "button", disabled: !D.stockDirty, onclick: async () => {
      try { await api("PUT", "api/submissions/" + doc.id + "/stock", { stock: doc.data.stock }); doc.stockDirty = false; paintStockBtn(); toast("Đã lưu bảng Stocking"); }
      catch (e) { toast(e.message, true); } } }, icon("save"), "Lưu bảng Stocking"), D.stockDirty ? h("span", { class: "muted small" }, " Có thay đổi chưa lưu") : null] : null);
  }
  function paintStock(R) {
    if (!D.stockEls || !R.stock) return;
    const fmt = v => Number(v).toLocaleString("en-US", { maximumFractionDigits: 3, useGrouping: false });
    R.stock.gc.forEach((g, i) => { const e = D.stockEls.gc[i]; if (!e) return; e.use.textContent = fmt(g.use); e.end.textContent = fmt(g.end); e.end.classList.toggle("ng", g.end < 0); });
    R.stock.rc.forEach((g, i) => { const e = D.stockEls.rc[i]; if (!e) return; e.made.textContent = fmt(g.made); e.end.textContent = fmt(g.end); e.end.classList.toggle("ng", g.end < 0); });
    fill(D.stockEls.warn, R.stock.warn.length ? h("div", { class: "alert alert-warn" }, h("b", null, "Lưu ý bảng Stocking"), h("ul", null, R.stock.warn.map(x => h("li", null, x)))) : null);
  }

  /* ---------- Bien ban rang F.007 (bang nhu ban giay) ---------- */
  function recordBody() {
    const f = D.form;
    D.calcEls = { rows: [], qrows: [] };
    const table = (key, cols, groups) => recTable(key, cols, groups);
    // Nhom cot nhu ban giay: Green Coffee / GC Mixing / Total time
    const G = [["GC Batch Code", 1, true], [["GC weight (kg)", h("span", { class: "en" }, "= GC + Mixing")], 1, true], ["Green Coffee", 2], ["GC Mixing", 2], ["Total time (s)", 3], ["Final Roasting temp. (°C)", 1, true],
      ["Quen. water (lit)", 1, true], ["Roasted Coffee weight (kg)", 1, true], ["Roasting Loss (%)", 1, true], ["Cooling Time (s)", 1, true], ["RC SILO", 1, true]];
    D.sumEl = h("tbody");
    const sIn = (k, lbl) => { const x = h("input", { type: "text", inputmode: "decimal", class: "std-in", maxlength: "8", disabled: !D.edit, "aria-label": lbl, value: D.data.std[k] || "" });
      x.addEventListener("input", () => { D.data.std[k] = x.value.replace(",", "."); dirty(); recalc(); }); return x; };
    D.noteStart = h("p", { class: "startno muted small" });
    return h("div", { class: "rec-wrap" },
      table("rows", f.batchCols, G),
      h("div", { class: "tbl-paper" }, h("table", { class: "paper sum" },
        h("thead", null, h("tr", null, ["Total RC Batch", "Total GCU (kg)", "Total GC Mix (kg)", "Mixed Rate (%)", "Average RL (%)", "Total RC (kg)", "Impurities – Chaff (kg)", "Impurities – Stone (kg)", "Total RC sample (kg)"].map(t => h("th", { scope: "col" }, t)))),
        D.sumEl)),
      D.noteStart,
      h("div", { class: "std-line", "data-k": "std" },
        h("span", null, "STD of Color (ACN): "), sIn("acnTarget", "ACN chuẩn"), " ± ", sIn("acnTol", "Dung sai ACN"), h("span", null, " (diff: "), sIn("acnDiff", "ACN diff"), ")",
        h("span", { class: "sep" }, "·"),
        h("span", null, "STD of Moisture: max "), sIn("moistMax", "Độ ẩm tối đa"), " % (diff: ", sIn("moistDiff", "Moisture diff"), ")"),
      table("qrows", f.qualityCols, null),
      f.stock ? stockBody() : null,
      h("p", { class: "formula" }, "Roasting Loss = (GC − RC) / GC × 100   ·   Mixed Rate = Total GC Mix / Total GCU × 100"));
  }
  function colIsSingle(groups, idx) {   // cot nam trong nhom 1 cot (rowspan 2) -> khong co o o hang duoi
    let i = 0;
    for (const g of groups) { if (idx < i + g[1]) return g[1] === 1 && g[2]; i += g[1]; }
    return false;
  }
  function recRow(key, cols, row, i, redraw) {
    const calcs = {}, grid = D.form.kind === "grid";
    const tdef = grid ? D.form.tables.find(t => t.key === key) : null;
    const no0 = key === "rows" && !grid ? (Number(D.data.startNo) || 0) : 0;
    const tdA = ci => ({ "data-tbl": key, "data-row": String(i), "data-ci": String(ci) });
    const label = grid ? (tdef.rowLabel || "Dòng") + " " + (i + 1) : (key === "rows" ? "Mẻ " : "Mẫu ") + (no0 + i + 1);
    const noTd = hasNoCol(key) ? h("td", Object.assign({ class: "c-no", title: D.edit ? "Bấm để chọn cả dòng · kéo / Shift+bấm để chọn nhiều dòng" : null }, tdA(-1), key === "rows" && !grid ? { "data-no": "1" } : {}), String(no0 + i + 1)) : null;
    const tr = h("tr", { "data-k": label }, noTd, cols.map((c, ci) => {
      if (c.type === "calc") { const td = h("td", Object.assign({ class: "calc" }, tdA(ci))); calcs[c.k] = td; return td; }
      let inp;
      if (c.type === "yn") inp = h("select", { "aria-label": c.vi }, [["", "–"], ["Y", "Y"], ["N", "N"]].map(o => h("option", { value: o[0] }, o[1])));
      else if (c.type === "chk") inp = h("input", { type: "checkbox", class: "tick", "aria-label": c.vi + " dòng " + (i + 1) });
      else if (FREE_COL(c)) inp = autoTa({ "aria-label": c.vi + " dòng " + (i + 1), maxlength: c.k === "product" ? "200" : null, placeholder: !D.edit ? "" : c.ph ? c.ph.replace("{r}", String(i + 1)) : "" });
      else inp = h("input", { type: "text", inputmode: c.type === "num" ? "decimal" : c.type === "text" ? "text" : "numeric", "aria-label": c.vi + " dòng " + (i + 1),
        placeholder: c.ph && D.edit ? c.ph.replace("{r}", String(i + 1)) : !D.edit ? "" : c.type === "mmss" ? "mm:ss" : c.type === "hhmm" ? "hh:mm" : c.type === "date" ? "dd/mm/yyyy" : "", maxlength: "40" });
      if (c.type === "chk") inp.checked = !!row[c.k]; else inp.value = row[c.k] || "";
      if (inp.tagName === "TEXTAREA") growLater(inp);
      inp.disabled = !D.edit;
      inp.dataset.tbl = key; inp.dataset.row = String(i); inp.dataset.col = c.k;
      if (c.w) inp.classList.add("wide");
      inp.addEventListener(c.type === "yn" || c.type === "chk" ? "change" : "input", () => {
        row[c.k] = c.type === "num" ? inp.value.replace(",", ".") : c.type === "chk" ? (inp.checked ? "1" : "") : inp.value; dirty(); recalc(); });
      inp.addEventListener("paste", e => pasteGrid(e, key, cols, i, c.k, redraw));
      if (inp.tagName === "INPUT") autoNow(inp, c.type);
      if (c.linkProduct) inp.addEventListener("change", async () => {            // PO -> Product name (giong phieu F.007: san pham theo PO)
        const po = inp.value.trim(); if (!po || String(row[c.linkProduct] || "").trim()) return;
        try { const r = await api("GET", "api/po-product?" + qs({ po })); if (!r.product || String(row[c.linkProduct] || "").trim()) return;
          row[c.linkProduct] = r.product; const t = inp.closest("tr").querySelector('[data-col="' + c.linkProduct + '"]'); if (t) { t.value = r.product; if (t.tagName === "TEXTAREA") growTa(t); } dirty(); recalc(); } catch (e) { /* khong co goi y */ } });
      return h("td", tdA(ci), inp);
    }), D.edit ? h("td", { class: "del" }, h("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Xóa dòng " + (i + 1), onclick: () => {
      D.data[key].splice(i, 1); if (!D.data[key].length) D.data[key].push({}); dirty(); redraw(); } }, icon("trash"))) : null);
    D.calcEls[key][i] = calcs;
    return tr;
  }

  /* ---------- QA Form: 1 mau = 1 dong du lieu, ve thanh n dong con (do lap); cot chung gop dong (rowspan) nhu ban giay ---------- */
  function gridRow(key, cols, row, i, redraw) {
    const t = D.form.tables.find(x => x.key === key), n = Core.repN(t), multi = n > 1, calcs = {};
    const label = (t.rowLabel || "Dòng") + " " + (i + 1), rs = multi ? String(n) : null;
    const tdA = ci => ({ "data-tbl": key, "data-row": String(i), "data-ci": String(ci) });   // 06/12/2026: ca bang co dong con cung keo chon duoc
    const trs = Array.from({ length: n }, (_, q) => h("tr", { "data-k": label, class: multi ? "rep rep-" + (q + 1) : null }));
    trs[0].appendChild(h("td", Object.assign({ class: "c-no", rowspan: rs, title: D.edit ? "Bấm để chọn cả dòng · kéo / Shift+bấm để chọn nhiều dòng" : null }, tdA(-1)), String(i + 1)));
    cols.forEach((c, ci) => {
      const rep = Core.isRepCol(t, c), js = rep ? Array.from({ length: n }, (_, q) => q + 1) : [1];
      for (const j of js) {
        const tr = trs[j - 1], k = rep ? Core.cellKey(c.k, j) : c.k, at = Object.assign({ rowspan: rep ? null : rs }, tdA(ci));
        if (c.type === "replabel") { tr.appendChild(h("td", Object.assign({ class: "replbl" }, at), (t.repLabels || [])[j - 1] || "Lần " + j)); continue; }
        const sub = rep && Core.isRepCalcRow(t, j);
        if (c.type === "calc" || sub) {
          const td = h("td", Object.assign({ class: "calc", "data-dg": String(sub ? (t.repCalc[j].digits ?? 2) : (c.digits ?? 2)) }, at));
          calcs[k] = td; tr.appendChild(td); continue;
        }
        if (c.type === "photo") { tr.appendChild(h("td", Object.assign({ class: "c-photo" }, at), gridPhotoCell(key, row, c, redraw))); continue; }
        const gtd = h("td", at, gridInput(key, t, c, row, k, i, j, redraw, multi));
        paintMark(gtd, key + ":" + i + ":" + k, key + ":" + i);
        tr.appendChild(gtd);
      }
    });
    if (D.edit) trs[0].appendChild(h("td", { class: "del", rowspan: rs }, h("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Xóa " + label, onclick: () => {
      D.data[key].splice(i, 1); if (!D.data[key].length) D.data[key].push(Core.newRow(t)); dirty(); redraw(); } }, icon("trash"))));
    D.calcEls[key][i] = calcs;
    return trs;
  }
  // 29/11/2026: cot co optList -> lay lua chon tu Quan tri -> Danh muc chon; ban do tu dien Loai mau theo danh muc
  const optItems = c => (c.optList && S.opts && S.opts[c.optList] ? S.opts[c.optList].items : null);
  const optsOf = c => { const it = optItems(c); return it ? it.map(x => x.v) : (c.options || []).slice(); };
  const fillMapOf = c => { const it = optItems(c); if (!c.fill) return {}; if (!it) return c.fill.map || {}; const m = {}; it.forEach(x => { if (x.ptype) m[x.v] = x.ptype; }); return m; };
  /* 29/11/2026: CHON MAU TU TAB SAP (F033 - bang co sapPick {point, lot, sscc}): chon Sampling point -> batch gan ngay lay mau nhat -> SSCC dau
     + buoc nhay (mac dinh cach 3) + so mau -> xem truoc -> dien vao cac dong trong (thieu thi them dong). SSCC chay lien tuc theo PO nen
     day mau tu sang batch ke tiep cung PO (tru khi tick "Chi trong batch nay"); moi mau ghi dung batch cua SSCC do. */
  async function sapPickDlg(key, t) {
    const P = t.sapPick, ex = D.data.extra || {}, rows = D.data[key] || [];
    const pcol0 = t.cols.find(c => c.k === t.sapPick.point) || {};
    const PT = (optItems(pcol0) || [{ v: "FG Powder", sap: "powder" }, { v: "FG Liquid", sap: "liquid" }, { v: "FG Oil", sap: "oil" }, { v: "Semi FGs", sap: "all" }]).map(x => [x.v, x.sap]);
    const pcol = t.cols.find(c => c.k === P.point) || {};
    const isEmpty = r => !String(r[P.lot] || "").trim() && !String(r[P.sscc] || "").trim();
    const freeRows = rows.filter(isEmpty).length;
    const St = { point: (rows.find(r => r[P.point]) || {})[P.point] || "FG Powder", near: isoOf(ex.sdate) || isoOf(ex.adate) || todayVN(), batches: [], batch: null, ssccs: [], start: "", step: 3, n: Math.max(1, Math.min(20, freeRows || 5)), only: false };
    const prev = document.activeElement, err = h("p", { class: "ferr", role: "alert" });
    const ptSel = h("select", { id: "sp_pt" }, PT.map(x => h("option", { value: x[0] }, x[0]))); ptSel.value = PT.some(x => x[0] === St.point) ? St.point : (PT[0] || [""])[0];
    const nearIn = h("input", { type: "date", id: "sp_near", value: St.near });
    const bList = h("div", { class: "sp-batches", role: "listbox", "aria-label": "Batch gần ngày nhất" });
    const stSel = h("select", { id: "sp_start", disabled: true });
    const stepIn = h("input", { type: "number", id: "sp_step", min: "1", max: "50", value: String(St.step), class: "num-s" });
    const nIn = h("input", { type: "number", id: "sp_n", min: "1", max: "100", value: String(St.n), class: "num-s" });
    const onlyCb = h("input", { type: "checkbox", id: "sp_only" });
    const pv = h("div", { class: "sp-prev", "aria-live": "polite" });
    const okBtn = h("button", { class: "btn btn-primary", type: "submit", disabled: true }, "Điền vào bảng");
    let picks = [];
    const close = v => { m.remove(); document.removeEventListener("keydown", esc); if (prev && prev.focus) prev.focus(); };
    const esc = e => { if (e.key === "Escape") close(); };
    const calc = () => {
      picks = []; err.textContent = "";
      const step = Math.max(1, Math.floor(Number(stepIn.value) || 1)), n = Math.max(1, Math.min(100, Math.floor(Number(nIn.value) || 1)));
      const list = onlyCb.checked && St.batch ? St.ssccs.filter(x => x.batch === St.batch.batch) : St.ssccs;
      const i0 = list.findIndex(x => x.sscc === stSel.value);
      if (i0 >= 0) for (let i = i0; i < list.length && picks.length < n; i += step) picks.push(list[i]);
      fill(pv, !St.batch ? h("p", { class: "muted small" }, "Chọn batch ở trên.") : !picks.length ? h("p", { class: "muted small" }, "Chọn SSCC đầu.") :
        [h("table", { class: "mini" }, h("thead", null, h("tr", null, ["Mẫu", "Batch lot", "SSCC", "Ngày"].map(x => h("th", null, x)))),
          h("tbody", null, picks.map((x, i) => h("tr", { class: St.batch && x.batch !== St.batch.batch ? "sp-next" : null }, h("td", null, String(i + 1)), h("td", null, x.batch), h("td", null, x.sscc), h("td", null, fmtD(x.mnfdate || x.docdate)))))),
          picks.length < n ? h("p", { class: "muted small" }, "Chỉ đủ " + picks.length + " / " + n + " mẫu với bước " + step + (onlyCb.checked ? " trong batch này" : " trong PO " + (St.batch.po || "")) + ".") : null,
          picks.some(x => x.batch !== St.batch.batch) ? h("p", { class: "muted small" }, "Dòng tô nhạt: SSCC thuộc batch kế tiếp cùng PO.") : null,
          h("p", { class: "muted small" }, "Điền vào " + Math.min(picks.length, freeRows) + " dòng trống" + (picks.length > freeRows ? " + thêm " + (picks.length - freeRows) + " dòng" : "") + ".")]);
      okBtn.disabled = !picks.length;
    };
    const loadSscc = async b => {
      St.batch = b; stSel.disabled = true; fill(stSel, h("option", null, "Đang tải…"));
      try {
        St.ssccs = (await api("GET", "api/sap/pick?" + qs({ po: b.po }))).rows;
        const mine = St.ssccs.filter(x => x.batch === b.batch);
        fill(stSel, mine.map(x => h("option", { value: x.sscc }, x.sscc + (x.doctime ? " · " + x.doctime : ""))));
        stSel.value = (mine[0] || {}).sscc || ""; stSel.disabled = false;
      } catch (e) { err.textContent = e.message; }
      paintB(); calc();
    };
    const paintB = () => fill(bList, St.batches.length ? St.batches.map(b => h("button", { type: "button", role: "option", "aria-selected": String(!!St.batch && St.batch.batch === b.batch),
      class: "sp-b" + (St.batch && St.batch.batch === b.batch ? " on" : ""), onclick: () => loadSscc(b) },
      h("b", null, b.batch), " · " + (b.name || b.item || "") + " · ", h("span", { class: "muted" }, b.n + " SSCC · " + fmtD(b.d) + (b.gap ? " (" + (b.gap > 0 ? "+" : "") + b.gap + " ngày)" : " (đúng ngày)"))))
      : h("p", { class: "muted small" }, "Không có batch " + ptSel.value + " trong tab SAP quanh ngày này (−120 … +30 ngày). Tải dữ liệu ở tab SAP trước."));
    const loadB = async () => {
      St.batch = null; St.ssccs = []; fill(stSel); stSel.disabled = true; fill(bList, h("p", { class: "loading" }, "Đang tải…"));
      try { St.batches = (await api("GET", "api/sap/pick?" + qs({ point: (PT.find(x => x[0] === ptSel.value) || [])[1], near: nearIn.value }))).rows; } catch (e) { St.batches = []; err.textContent = e.message; }
      paintB(); calc();
    };
    ptSel.addEventListener("change", loadB); nearIn.addEventListener("change", loadB);
    [stSel, stepIn, nIn, onlyCb].forEach(x => x.addEventListener(x === stepIn || x === nIn ? "input" : "change", calc));
    const lab = (id, text, el) => h("label", { class: "field", for: id }, h("span", null, text), el);
    const form = h("form", { class: "dlg dlg-wide", role: "dialog", "aria-modal": "true", "aria-labelledby": "spT", onsubmit: e => {
      e.preventDefault(); if (!picks.length) return;
      const tt = D.form.tables.find(x => x.key === key);
      let pi = 0;
      for (const r of rows) { if (pi >= picks.length) break; if (!isEmpty(r)) continue; put(r, picks[pi++]); }
      while (pi < picks.length && rows.length < (tt.maxRows || 100)) { const r = Core.newRow(tt); r._id = Math.random().toString(36).slice(2, 10); rows.push(r); put(r, picks[pi++]); }
      D.data[key] = rows; dirty(); close(); if (D.redraws && D.redraws[key]) D.redraws[key](); else redrawDoc();
      toast("Đã điền " + pi + " mẫu từ SAP" + (pi < picks.length ? " (đủ " + (tt.maxRows || 100) + " dòng tối đa)" : ""));
    } },
      h("header", null, h("h2", { id: "spT" }, "Chọn mẫu từ dữ liệu SAP")),
      h("div", { class: "body" },
        h("div", { class: "sp-row" }, lab("sp_pt", "Sampling point", ptSel), lab("sp_near", "Gần ngày (lấy mẫu)", nearIn)),
        h("p", { class: "muted small" }, "Batch gần ngày nhất ở trên cùng. Bấm chọn 1 batch:"), bList,
        h("div", { class: "sp-row" }, lab("sp_start", "SSCC đầu", stSel), lab("sp_step", "Bước nhảy (cách n SSCC)", stepIn), lab("sp_n", "Số mẫu", nIn)),
        h("label", { class: "sp-cb", for: "sp_only" }, onlyCb, " Chỉ trong batch này (không sang batch kế tiếp cùng PO)"),
        pv, err),
      h("footer", null, h("button", { class: "btn", type: "button", onclick: () => close() }, "Hủy"), okBtn));
    function put(r, x) {
      r[P.lot] = x.batch; r[P.sscc] = x.sscc; r[P.point] = ptSel.value;
      if (pcol.fill && fillMapOf(pcol)[ptSel.value] && !String(r[pcol.fill.col] || "").trim()) r[pcol.fill.col] = fillMapOf(pcol)[ptSel.value];
    }
    const m = h("div", { class: "modal", onclick: e => { if (e.target === m) close(); } }, form);
    document.body.appendChild(m); document.addEventListener("keydown", esc); ptSel.focus();
    loadB();
  }

  /* 06/12/2026: Chem Lab — o "SSCC / Batch Code" chia 2 hang: SSCC mau luu (tren) / Batch (duoi).
     Van luu 1 gia tri "SSCC: 033\n63400140F1" (in, xuat Excel, keo chon giu nguyen); Truy xuat so tung dong nen tra Batch khong phu thuoc SSCC. */
  const splitSB = v => { const s = String(v || ""), m = /^\s*SSCC:?\s*([^\n]*)\n([\s\S]*)$/i.exec(s); return m ? [m[1].trim(), m[2].trim()] : ["", s.trim()]; };
  function ssccBatchInput(key, t, c, row, k, i, lbl, redraw, multi) {
    const [s0, b0] = splitSB(row[k]);
    const mk = (part, v, ph) => { const x = h("input", { type: "text", maxlength: "60", "aria-label": (part === "s" ? "SSCC" : "Batch Code") + " – " + (t.rowLabel || "dòng") + " " + (i + 1),
      placeholder: D.edit ? ph : "", class: "sb-" + part }); x.value = v; x.disabled = !D.edit;
      x.dataset.tbl = key; x.dataset.row = String(i); x.dataset.col = k; x.dataset.gk = key; x.dataset.ri = String(i); return x; };
    const s = mk("s", s0, "SSCC"), b = mk("b", b0, "Batch");
    const sync = () => { const sv = s.value.trim(), bv = b.value.trim(); row[k] = sv ? "SSCC: " + sv.replace(/^SSCC:?\s*/i, "") + "\n" + bv : bv; dirty(); recalc(); };
    s.addEventListener("input", sync); b.addEventListener("input", sync);
    if (!multi) b.addEventListener("paste", e => pasteGrid(e, key, t.cols, i, c.k, redraw));
    return h("div", { class: "sb-cell" }, s, b);
  }
  /* 06/12/2026: Micro — CFU/g tu tinh khi nhap Colonies counted (hoac Dilution factor): cot cfu co auto {n, d}.
     CFU/g = Colonies counted x 10^(-dilution): hang -1 -> x10, hang -2 -> x100; Colonies = 0 -> "<10" / "<100". Van sua tay duoc. */
  function cfuOf(n, d) {
    const nn = String(n ?? "").trim().replace(",", "."), dd = String(d ?? "").trim().replace(",", ".").replace(/^10\^/, "");
    if (nn === "" || isNaN(+nn) || dd === "" || isNaN(+dd)) return null;
    const f = Math.pow(10, Math.abs(+dd));
    return +nn === 0 ? "<" + f : String(Math.round(+nn * f * 1000) / 1000);
  }
  function autoCfu(key, t, row, i, c, k) {
    const suf = k.slice(c.k.length);
    for (const cc of t.cols) {
      if (cc.type !== "cfu" || !cc.auto || (cc.auto.n !== c.k && cc.auto.d !== c.k)) continue;
      const v = cfuOf(row[cc.auto.n + suf], row[cc.auto.d + suf]); if (v === null) continue;
      const tk = cc.k + suf; row[tk] = v;
      const el = document.querySelector('[data-tbl="' + key + '"][data-row="' + i + '"][data-col="' + tk + '"]'); if (el) el.value = v;
    }
  }
  function gridInput(key, t, c, row, k, i, j, redraw, multi) {
    const lbl = c.vi + (multi && c.rep ? " (" + ((t.repLabels || [])[j - 1] || "lần " + j) + ")" : "") + " – " + (t.rowLabel || "dòng") + " " + (i + 1);
    if (c.k === "batch" && /^SSCC/.test(c.vi)) return ssccBatchInput(key, t, c, row, k, i, lbl, redraw, multi);
    let inp;
    if (c.type === "yn") inp = h("select", { "aria-label": lbl }, [["", "–"], ["Y", "Y"], ["N", "N"]].map(o => h("option", { value: o[0] }, o[1])));
    else if (c.type === "sel") {
      const opts = optsOf(c); if (row[k] && !opts.includes(row[k])) opts.push(row[k]);
      inp = h("select", { "aria-label": lbl, title: c.hint || null }, [h("option", { value: "" }, "–")].concat(opts.map(o => h("option", { value: o }, o))));
    }
    else if (c.type === "chk") inp = h("input", { type: "checkbox", class: "tick", "aria-label": lbl });
    else if (FREE_COL(c)) { inp = autoTa({ "aria-label": lbl, placeholder: "" }, { nl: c.k === "batch" }); if (c.k === "batch") { inp.classList.add("ml"); const two = () => inp.classList.toggle("two", /\n\s*\S/.test(inp.value)); inp.addEventListener("input", two); setTimeout(two, 0); } }
    else inp = h("input", { type: "text", inputmode: c.type === "num" ? "decimal" : "text", "aria-label": lbl, title: c.hint || null, maxlength: "60",
      placeholder: !D.edit ? "" : c.ph ? c.ph.replace("{r}", String(i + 1)) : c.type === "hhmm" ? "hh:mm" : c.type === "date" ? "dd/mm/yyyy" : c.type === "cfu" ? "số, <10, -" : "" });
    if (c.type === "chk") inp.checked = !!row[k]; else inp.value = row[k] || "";
    if (inp.tagName === "TEXTAREA") growLater(inp);
    inp.disabled = !D.edit;
    inp.dataset.tbl = key; inp.dataset.row = String(i);
    inp.dataset.col = k; inp.dataset.gk = key; inp.dataset.ri = String(i);
    if (c.w) inp.classList.add("wide");
    if (c.type === "cfu") inp.classList.add("cfu");
    inp.addEventListener(c.type === "yn" || c.type === "chk" || c.type === "sel" ? "change" : "input", () => {
      row[k] = c.type === "num" ? inp.value.replace(",", ".") : c.type === "chk" ? (inp.checked ? "1" : "") : inp.value;
      // 29/11/2026: c.fill {col, map}: chon gia tri -> dien san o khac cung dong neu dang trong (vd Sampling point -> Loai mau chuan)
      if (c.fill && fillMapOf(c)[inp.value] && !String(row[c.fill.col] || "").trim()) {
        row[c.fill.col] = fillMapOf(c)[inp.value];
        const o = inp.closest("tr") && inp.closest("tr").querySelector('[data-col="' + c.fill.col + '"]'); if (o) o.value = row[c.fill.col];
      }
      autoCfu(key, t, row, i, c, k);
      dirty(); recalc(); });
    if (!multi) inp.addEventListener("paste", e => pasteGrid(e, key, t.cols, i, c.k, redraw));
    if (inp.tagName === "INPUT") autoNow(inp, c.type);
    return inp;
  }
  // Anh cua mau (vd giay loc Sediment): khoa anh = g:<bang>:<ma dong>:<cot>
  const gridPhotoKey = (key, row, c) => "g:" + key + ":" + row._id + ":" + c.k;
  function gridPhotoCell(key, row, c, redraw) {
    const ik = gridPhotoKey(key, row, c), list = D.photos.filter(p => p.item_key === ik);
    const can = D.edit && !D.preview && !D.approvedEdit;
    const file = can ? h("input", { type: "file", accept: "image/*", capture: "environment", onchange: async e => {
      const fl = e.target.files[0]; e.target.value = ""; if (!fl) return;
      try {
        if (!(await ensureCreated())) return;
        if (D.dirty) await saveNow();
        toast("Đang tải ảnh lên…");
        const p = await api("POST", "api/submissions/" + D.id + "/photos", { item: ik, data: await shrink(fl) });
        D.photos.push(p); redraw(); toast("Đã thêm ảnh");
      } catch (err) { toast(err.message, true); }
    } }) : null;
    return h("div", { class: "gphotos" }, list.map(p => h("div", { class: "ph" },
      h("img", { src: photoUrl(p.id), alt: c.vi, loading: "lazy", onclick: () => viewer(photoUrl(p.id)) }),
      can ? h("button", { type: "button", "aria-label": "Xóa ảnh", onclick: async () => {
        if (!(await dialog({ title: "Xóa ảnh?", intro: "Ảnh sẽ bị xóa khỏi phiếu.", ok: "Xóa ảnh", okClass: "btn-danger" }))) return;
        try { await api("DELETE", "api/photos/" + p.id); D.photos = D.photos.filter(x => x.id !== p.id); redraw(); } catch (err) { toast(err.message, true); }
      } }, icon("x")) : null)),
      can ? h("label", { class: "btn btn-sm addph", title: "Chụp / chọn ảnh" }, icon("camera"), list.length ? "Thêm" : "Ảnh", file) : (list.length ? null : h("span", { class: "muted small" }, "–")));
  }

  /* ---------- Bieu mau dang bang co cong thuc (kind "grid") ---------- */
  function gridBody() {
    const f = D.form, ex = D.data.extra = D.data.extra || {};
    D.calcEls = {}; D.totEls = {};
    f.tables.forEach(t => { if (!Array.isArray(D.data[t.key]) || !D.data[t.key].length) D.data[t.key] = [Core.newRow(t)]; });
    const fmtU = (v, u) => v === null || v === undefined ? "–" : Number(v).toLocaleString("en-US", { maximumFractionDigits: 3, useGrouping: false }) + (u ? " " + u : "");
    const tables = f.tables.map(t => [h("div", { class: "grid-sec" }, t.title ? h("h4", { class: "grid-title" }, t.title) : null, ...recTable(t.key, t.cols, null))]);
    const tot = (f.totals || []).map(t => { const v = h("b", { class: "tot-v" }, "–"); D.totEls[t.k] = [v, t]; return h("div", { class: "tot", title: t.formula || null }, h("span", { class: "tl" }, t.vi + (t.unit ? " (" + t.unit + ")" : "") + ":"), v); });
    if (D.edit) for (const y of f.fields || []) if (y.today && !ex[y.k]) {        // 09/12/2026: Ngay phan tich = ngay mo phieu (sua duoc)
      const d = new Date(); ex[y.k] = String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear(); }
    const showDerived = () => { for (const y of f.fields || []) if (y.custOf || y.ssccOf) { const el = document.querySelector('[data-fk="' + y.k + '"]'); if (el && el.value !== (ex[y.k] || "")) el.value = ex[y.k] || ""; } };
    const fld = (x, bare) => {
      if (x.type === "sel") {
        const s = h("select", { disabled: !D.edit, "aria-label": x.vi }, [h("option", { value: "" }, "–")].concat((x.options || []).map(o => h("option", { value: o }, o))));
        s.value = ex[x.k] || ""; s.addEventListener("change", () => { ex[x.k] = s.value; dirty(); recalc(); });
        return h("label", { class: "gf", "data-k": "f:" + x.k }, h("span", { class: "tl" }, x.vi + ":"), s);
      }
      const inp = x.wide ? autoTa({ disabled: !D.edit, "aria-label": x.vi, class: "autogrow wide" })
        : h("input", { type: "text", inputmode: x.type === "num" ? "decimal" : "text", maxlength: x.type === "text" || !x.type ? "80" : "30", disabled: !D.edit, "aria-label": x.vi,
        placeholder: x.type === "date" ? "dd/mm/yyyy" : x.type === "hhmm" ? "hh:mm" : "", class: "" });
      inp.value = ex[x.k] || ""; if (x.wide) growLater(inp);
      inp.addEventListener("input", () => { ex[x.k] = x.type === "num" ? inp.value.replace(",", ".") : inp.value; plusDaysFrom(x.k); infoDerive(f, ex, x.k, false); showDerived(); dirty(); recalc(); });
      if ((f.fields || []).some(y => y.ssccOf === x.k || y.k === x.k && y.ssccOf))
        inp.addEventListener("change", () => { ex[x.k] = inp.value; infoDerive(f, ex, x.k, true); showDerived(); dirty(); });
      if (!x.wide) autoNow(inp, x.type);
      inp.dataset.fk = x.k;
      if (x.media || bare) return inp;
      const lb = h("label", { class: "gf" + (x.wide ? " gf-wide" : ""), "data-k": "f:" + x.k }, h("span", { class: "tl" + (isNew("field:" + x.k) ? " tpl-new" : "") }, x.vi + (x.unit ? " (" + dispUnit(x.unit) + ")" : "") + ":"), inp);
      paintMark(lb, "extra:" + x.k);
      return lb;
    };
    const doc = D; setTimeout(() => { if (D === doc) recalc(); }, 0);                 // cac o tong chi co sau khi bang da gan vao trang
    /* 06/12/2026: o plusDays {from, days} (vd Report Date = Analysis Date + 5): doi o nguon -> tu dien lai (van sua tay duoc) */
    function plusDaysFrom(srcK) {
      for (const y of f.fields || []) {
        if (!y.plusDays || y.plusDays.from !== srcK) continue;
        const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(ex[srcK] || "").trim()); if (!m) continue;
        const d = new Date(+m[3], +m[2] - 1, +m[1] + (y.plusDays.days || 0));
        ex[y.k] = String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
        const el = document.querySelector('[data-fk="' + y.k + '"]'); if (el) el.value = ex[y.k];
      }
    }
    // o media {row, col}: muc "Analytical medium" — moi o: nhan + 1 o batch, xep theo hang / cot (2 cot nhu file Excel)
    const mediaF = (f.fields || []).filter(x => x.media), normalF = (f.fields || []).filter(x => !x.media);
    const mediaTbl = mediaF.length ? (() => {
      const nrow = Math.max(...mediaF.map(x => x.media.row)), ncol = Math.max(...mediaF.map(x => x.media.col));
      const at = (r, c, lbl) => mediaF.find(x => x.media.row === r && x.media.col === c && (x.media.part === "label") === !!lbl);
      return h("table", { class: "paper media-tbl" },
        h("thead", null, h("tr", null, h("th", { colspan: String(ncol * 2) }, "Analytical medium"))),
        h("tbody", null, Array.from({ length: nrow }, (_, i) => h("tr", null, [].concat(...Array.from({ length: ncol }, (_, j) => {
          const x = at(i + 1, j + 1), xl = at(i + 1, j + 1, true);      // xl: o ten moi truong do nguoi dung tu ghi
          return [h("th", { scope: "row", class: xl ? "free" : null }, xl ? fld(xl) : x ? x.vi + ":" : ""), h("td", null, x ? fld(x) : null)];
        }))))));
    })() : null;
    if (ex.adate && !ex.rdate) plusDaysFrom("adate");
    // 09/12/2026: o info:true -> bang "Thong tin mau" co dinh infoCols cap (nhan | o nhap) moi hang, nhu file Excel Full Report
    // titleSide: o nam cung hang voi tieu de muc (vd Analysis Date canh "Analytical information")
    const infoF = normalF.filter(x => x.info), sideF = normalF.filter(x => x.titleSide), restF = normalF.filter(x => !x.info && !x.titleSide), ic = f.infoCols || 3;
    const infoTbl = infoF.length ? h("table", { class: "paper info-tbl" }, h("tbody", null,
      Array.from({ length: Math.ceil(infoF.length / ic) }, (_, i) => h("tr", null, [].concat(...infoF.slice(i * ic, i * ic + ic).map(x =>
        [h("th", { scope: "row", "data-k": "f:" + x.k }, x.vi + ":"), h("td", null, fld(x, true))])))))) : null;
    const flds = f.fields && f.fields.length ? h("div", { class: "gfields" + (mediaTbl ? " has-media" : "") + (infoTbl ? " has-info" : "") }, f.fieldsTitle ? (sideF.length ? h("div", { class: "gft-row" }, h("b", { class: "gft" }, f.fieldsTitle), sideF.map(x => fld(x))) : h("b", { class: "gft" }, f.fieldsTitle)) : null, infoTbl, restF.map(x => fld(x)), mediaTbl) : null;
    // 09/12/2026: "Tom tat ket qua" (Full Report): Chi tieu | Ket qua | Range | Trang thai + dong Ket luan; cap nhat trong recalcGrid
    D.sumRows = null;
    const sumTbl = f.summary && f.summary.length ? (() => {
      D.sumRows = f.summary.map(s => ({ s, val: h("td", { class: "sum-v" }, "–"), st: h("td", { class: "sum-st" }, "–") }));
      D.sumHead = h("span", null, ""); D.sumCon = h("td", { class: "sum-st", colspan: "3" }, "–");
      return h("div", { class: "grid-sec sum-sec" }, h("h4", { class: "grid-title" }, "Tóm tắt kết quả", D.sumHead),
        h("table", { class: "paper sum-tbl" },
          h("thead", null, h("tr", null, h("th", null, "Chỉ tiêu"), h("th", null, "Kết quả"), h("th", null, "Range (ngưỡng)"), h("th", null, "Trạng thái"))),
          h("tbody", null, D.sumRows.map(x => h("tr", null, h("th", { scope: "row" }, x.s.vi), x.val, h("td", { class: "sum-r" }, x.s.range || ""), x.st)),
            h("tr", { class: "sum-con" }, h("th", { scope: "row" }, "Kết luận"), D.sumCon))));
    })() : null;
    return h("div", { class: "rec-wrap grid-wrap" }, f.fieldsTop ? h("div", { class: "grid-foot grid-top" }, flds) : null, sumTbl,
      sumTbl ? h("h3", { class: "grid-detail-h" }, "Số liệu chi tiết") : null, tables,   // fieldsTop: thong tin san pham o tren bang (Release)
      h("div", { class: "grid-foot" }, tot.length ? h("div", { class: "tots" }, tot) : null, f.fieldsTop ? null : flds),
      f.footNote ? h("div", { class: "foot-note" }, f.footNote.map(x => h("p", null, x))) : null,
      (f.totals || []).some(t => t.formula) || f.tables.some(t => t.cols.some(c => c.formula))
        ? h("p", { class: "formula" }, [].concat(...f.tables.map(t => t.cols.filter(c => c.formula).map(c => c.vi + " " + c.formula)), (f.totals || []).filter(t => t.formula).map(t => t.vi + " " + t.formula)).join("   ·   ")) : null,
      f.formulaNote ? h("p", { class: "formula" }, f.formulaNote) : null);
  }
  function recalcGrid() {
    const R = evalNow(); D.result = R;
    const fmt = (v, d) => v === null || v === undefined ? "–" : Number(v).toLocaleString("en-US", { maximumFractionDigits: d === undefined ? 2 : d, useGrouping: false });
    D.form.tables.forEach(t => {
      (D.data[t.key] || []).forEach((r, i) => {
        const c = (D.calcEls[t.key] || [])[i]; if (!c) return;
        const ck = Core.rowCheck(D.form, t, r), v = ck.calc;
        for (const kk in c) { c[kk].textContent = fmt(v[kk], Number(c[kk].dataset.dg || 2)); c[kk].classList.toggle("ng", ck.ng.includes(kk)); }
        document.querySelectorAll('table.rec [data-gk="' + t.key + '"][data-ri="' + i + '"]').forEach(inp => inp.classList.toggle("ng", ck.ng.includes(inp.dataset.col)));
      });
    });
    for (const k in D.totEls) { const [el, t] = D.totEls[k]; el.textContent = fmt(R.totals[k], t.digits); }
    if (D.sumRows) {                                                   // 09/12/2026: Tom tat ket qua (Full Report)
      let ok = 0, ng = 0;
      for (const x of D.sumRows) {
        const t = D.form.tables.find(y => y.key === x.s.t), r = t && (D.data[t.key] || [])[0];
        const ck = r ? Core.rowCheck(D.form, t, r) : { calc: {}, ng: [], measured: false };
        const get = k => { const v = k in ck.calc ? ck.calc[k] : r ? r[k] : null; return v === null || v === undefined || v === "" ? null : v; };
        const show = k => { const v = get(k); return v === null ? "–" : typeof v === "number" ? fmt(v, 2) : String(v); };
        const keys = [].concat(x.s.v), anyV = keys.some(k => get(k) !== null);
        x.val.textContent = !anyV ? "–" : Array.isArray(x.s.v) ? keys.map((k, i) => (x.s.labels || [])[i] + ": " + show(k)).join(" · ") : show(keys[0]) + (x.s.unit ? " " + x.s.unit : "");
        const st = !ck.measured || !keys.every(k => get(k) !== null) ? "" : ck.ng.length ? "Không đạt" : "Đạt";
        if (st === "Đạt") ok++; else if (st) ng++;
        x.st.textContent = st || "–"; x.st.className = "sum-st" + (st === "Đạt" ? " ok" : st ? " ng" : "");
      }
      const n = D.sumRows.length, con = ng ? "Không đạt" : ok === n ? "Đạt" : "Chưa đủ";
      D.sumHead.textContent = " — đã nhập " + (ok + ng) + "/" + n + " chỉ tiêu";
      D.sumCon.textContent = con; D.sumCon.className = "sum-st" + (con === "Đạt" ? " ok" : con === "Không đạt" ? " ng" : "");
    }
  }
  // Dan vung o tu Excel (tab / xuong dong) vao bang me rang hoac bang mau, bat dau tu o dang chon; tu them dong
  function pasteGrid(e, key, cols, rowIdx, colKey, redraw) {
    const text = (e.clipboardData || window.clipboardData).getData("text");
    const multi = rmulti() && D.rsel.tbl === key;
    if (!multi && !/[\t\n]/.test(text.replace(/\r?\n$/, ""))) return;     // 1 gia tri vao 1 o: de trinh duyet tu dan
    e.preventDefault();
    pasteText(text, key, rowIdx, cols.findIndex(c => c.k === colKey));
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const t = h("textarea", { class: "vh" }); t.value = text; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (x) { /* */ } t.remove(); return ok;
    }
  }
  async function copyGrid(key, cols) {
    const rows = D.data[key].filter(r => Core.rowNonEmpty(r));
    const t = D.form.kind === "grid" ? D.form.tables.find(x => x.key === key) : null, n = t ? Core.repN(t) : 1;
    const lines = [cols.map(c => c.vi + (c.unit ? " (" + c.unit + ")" : "")).join("\t")];
    rows.forEach(r => {
      const cv = Core.calcRow(D.form, key, r);
      for (let j = 1; j <= n; j++) lines.push(cols.map(c => {
        const rep = t && Core.isRepCol(t, c), k = rep ? Core.cellKey(c.k, j) : c.k;
        if (!rep && j > 1) return "";
        if (c.type === "replabel") return (t.repLabels || [])[j - 1] || "";
        if (c.type === "photo") return "";
        return k in cv ? cv[k] ?? "" : r[k] || "";
      }).join("\t"));
    });
    toast((await copyText(lines.join("\n"))) ? "Đã sao chép " + rows.length + " dòng — dán vào Excel bằng Ctrl+V" : "Trình duyệt chặn sao chép; hãy chọn bảng và bấm Ctrl+C.", false);
  }
  function recalc() {
    if (D.form.kind === "grid" && D.calcEls) return recalcGrid();
    if (D.form.kind !== "record" || !D.calcEls || !D.sumEl) return;
    const R = evalNow();
    D.result = R;
    const fmt = (v, d) => v === null || v === undefined ? "–" : Number(v).toLocaleString("en-US", { maximumFractionDigits: d === undefined ? 2 : d, useGrouping: false });
    D.data.rows.forEach((r, i) => { const c = D.calcEls.rows[i]; if (!c) return; const v = Core.calcBatch(r); for (const k in c) c[k].textContent = fmt(v[k]); });
    D.data.qrows.forEach((r, i) => {
      const c = D.calcEls.qrows[i]; if (!c) return;
      const q = Core.calcQuality(r), s = Core.stdOf(D.data);      // ket qua link toi STD nhap tren phieu
      if (c.acn) { c.acn.textContent = fmt(q.acn); c.acn.classList.toggle("ng", q.acn !== null && s.lo !== null && (q.acn < s.lo || q.acn > s.hi)); }
      if (c.m) { c.m.textContent = fmt(q.m); c.m.classList.toggle("ng", q.m !== null && s.moistMax !== null && q.m > s.moistMax); }
    });
    paintStock(R);
    const S2 = R.sum;
    if (!D.sumInputs) {
      const mk = key => { const inp = h("input", { type: "text", inputmode: "decimal", disabled: !D.edit, "aria-label": key === "chaff" ? "Impurities chaff (kg)" : "Impurities stone (kg)", maxlength: "12" });
        inp.value = D.data.extra[key] || ""; inp.addEventListener("input", () => { D.data.extra[key] = inp.value.replace(",", "."); dirty(); }); return h("td", null, inp); };
      D.sumInputs = [mk("chaff"), mk("stone")];
    }
    const c = v => h("td", { class: "calc" }, v);
    fill(D.sumEl, h("tr", null, c(fmt(S2.batches, 0)), c(fmt(S2.gc)), c(fmt(S2.mix)), c(fmt(S2.mixRate)), c(fmt(S2.rlAvg)), c(fmt(S2.rc)), D.sumInputs, c(fmt(S2.sample))));
  }

  /* ---------- Luu (phieu moi chi duoc tao khi bat dau dien) ---------- */
  async function ensureCreated() {
    if (!D || D.id) return true;
    if (D.creating) return D.creating;
    const doc = D;
    doc.creating = api("POST", "api/submissions", { form: doc.form.code, header: doc.header })
      .then(r => {
        doc.id = r.id; doc.isNew = false; doc.sub.doc_no = r.doc_no;
        if (doc.docNoEl) doc.docNoEl.textContent = r.doc_no;
        if (D === doc) history.replaceState(null, "", "#/s/" + r.id);
        doc.perms.remove = true;
        if (D === doc) renderBar();
        return true;
      })
      .catch(e => { toast(e.message, true); return false; })
      .finally(() => { doc.creating = null; });
    return doc.creating;
  }

  function dirty() {
    D.dirty = true;
    if (D.form.kind === "check") { D.result = evalNow(); updateProgress(); }
    if (D.approvedEdit) { setSave(D.editKind === "pending" ? "Có thay đổi — bấm Lưu thay đổi" : "Có thay đổi — bấm Gửi yêu cầu sửa"); return; }
    setSave("Chưa lưu…");
    clearTimeout(D.timer);
    D.timer = setTimeout(saveNow, 1500);
  }
  function setSave(t, err) { if (D && D.saveEl) { D.saveEl.textContent = t; D.saveEl.className = "savest" + (err ? " err" : ""); } }

  async function saveNow() {
    if (!D || !D.edit || D.approvedEdit) return true;
    clearTimeout(D.timer);
    if (D.saving) await D.saving;
    if (!D.dirty) return true;
    const doc = D;
    if (!(await ensureCreated())) return false;
    doc.dirty = false;
    setSave("Đang lưu…");
    doc.saving = api("PUT", "api/submissions/" + doc.id, { revision: doc.rev, header: doc.header, data: doc.data })
      .then(r => { doc.rev = r.revision; doc.result = r.result; if (D === doc && r.startNo !== undefined && !doc.dirty) applyStartNo(r.startNo); if (D === doc) { setSave("Đã lưu " + fmtDT(new Date()).slice(11)); updateProgress(); } return true; })
      .catch(e => {
        doc.dirty = true;
        if (D === doc) setSave(e.status === 409 ? "Xung đột: tải lại trang" : "Chưa lưu được: " + e.message, true);
        if (e.status === 409) dialog({ title: "Phiếu đã thay đổi", intro: e.message, ok: "Tải lại phiếu" }).then(v => { if (v) { doc.dirty = false; openDoc(doc.id); } });
        return false;
      })
      .finally(() => { doc.saving = null; });
    return doc.saving;
  }

  function updateProgress() {
    if (!D || !D.progressEl) return;
    const R = D.result = D.form.kind === "check" ? evalNow() : D.result || evalNow();
    const pct = R.total ? Math.round(R.done / R.total * 100) : 0;
    fill(D.progressEl,
      R.total ? [h("span", { class: "pbar", role: "progressbar", "aria-valuenow": String(pct), "aria-valuemin": "0", "aria-valuemax": "100" }, h("i")), R.done + "/" + R.total + " mục"] : null,
      R.ng ? h("span", { class: "badge b-bad" }, R.ng + " Không đạt") : null,
      R.she_ng ? h("span", { class: "badge b-she" }, icon("shield"), R.she_ng + " SHE") : null,
      R.na ? h("span", { class: "badge b-neu" }, R.na + " N/A") : null);
    const bi = $(".pbar i", D.progressEl); if (bi) bi.style.width = pct + "%";
  }

  function renderBar() {
    if (D.preview) { bar().replaceChildren(); return; }
    const p = D.perms, s = D.sub;
    const items = [];
    D.saveEl = h("span", { class: "savest", role: "status" }, D.edit ? (D.id ? "Tự động lưu khi điền" : "Phiếu tự lưu khi bạn bắt đầu điền") : "");
    items.push(D.saveEl, h("span", { class: "sp" }));
    if (!window.ChkMock && D.id) items.push(h("button", { class: "btn btn-ghost", type: "button", onclick: async () => { await saveNow(); window.print(); } }, icon("print"), "In"));
    if (p.remove && D.id) items.push(h("button", { class: "btn btn-ghost", type: "button", onclick: doDelete }, icon("trash"), "Xóa nháp"));
    if (p.edit) items.push(h("button", { class: "btn", type: "button", onclick: async () => { D.dirty = true; if (await saveNow()) toast("Đã lưu " + (D.sub.doc_no || "")); } }, icon("save"), "Lưu nháp"),
      h("button", { class: "btn btn-primary", type: "button", onclick: doSubmit }, icon("send"), s.status === "returned" ? "Gửi duyệt lại" : "Submit — Gửi duyệt"));
    if (p.decide) items.push(h("button", { class: "btn btn-bad", type: "button", onclick: doReturn }, icon("undo"), "Trả lại"),
      h("button", { class: "btn btn-ok", type: "button", onclick: doApprove }, icon("check"), "Phê duyệt"));
    if (D.approvedEdit) {
      items.length = 0;
      D.saveEl = h("span", { class: "savest", role: "status" }, D.editKind === "pending" ? "Đang sửa phiếu chờ duyệt" : "Đang sửa phiếu đã duyệt");
      items.push(D.saveEl, h("span", { class: "sp" }),
        h("button", { class: "btn", type: "button", onclick: cancelApprovedEdit }, icon("x"), "Hủy"),
        D.editKind === "pending" ? h("button", { class: "btn btn-primary", type: "button", onclick: saveApprovedEdit }, icon("save"), "Lưu thay đổi")
          : h("button", { class: "btn btn-primary", type: "button", onclick: saveApprovedEdit }, icon("send"), "Gửi yêu cầu sửa"));
    } else {
      if (D.id && p.copy) items.splice(2, 0, h("button", { class: "btn btn-ghost", type: "button", onclick: doCopy }, icon("copy"), "Sao chép"));
      if (s.status === "approved" && p.export) items.push(h("button", { class: "btn", type: "button", onclick: () => exportXlsx([D.id]) }, icon("xls"), "Xuất Excel"));
      if (p.editApproved) items.push(h("button", { class: "btn btn-primary", type: "button", onclick: () => startApprovedEdit("approved") }, icon("edit"), "Yêu cầu sửa"));
      if (p.pendingEdit) items.push(h("button", { class: "btn", type: "button", onclick: () => startApprovedEdit("pending") }, icon("edit"), "Sửa phiếu"));
      if (p.cancel) items.push(h("button", { class: "btn btn-ghost", type: "button", onclick: () => cancelDocs([D.id]) }, icon("x"), "Hủy phiếu"));
      if (p.reopen) items.push(h("button", { class: "btn", type: "button", onclick: doReopen }, icon("unlock"), "Mở lại phiếu"));
    }
    bar().replaceChildren(h("div", { class: "actionbar" }, h("div", { class: "wrap" }, items)));
  }

  function showMissing(list) {
    D.missingBox.replaceChildren();
    if (!list || !list.length) return;
    D.missingBox.appendChild(h("div", { class: "alert alert-bad", role: "alert", tabindex: "-1" },
      h("h3", null, "Chưa gửi được: còn " + list.length + " điểm cần hoàn thiện"),
      h("ul", null, list.map(m => h("li", null, h("a", { href: "#", onclick: e => { e.preventDefault(); jump(m.k); } }, (/^\d+$|^[BS]\d+$/.test(m.k) ? "Mục " + itemNo(m.k) + ": " : "") + m.why))))));
    D.missingBox.firstChild.scrollIntoView({ behavior: "smooth", block: "center" });
    D.missingBox.firstChild.focus({ preventScroll: true });
  }
  const itemNo = k => { const it = (D.form.items || []).find(i => i.k === k); return it ? (it.group ? it.group + " " : "") + it.no : k; };
  function jump(k) {
    const el = document.querySelector('[data-k="' + CSS.escape(k) + '"]');
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    const f = $("input:not([hidden]):not([disabled]), select, button.tg", el); if (f) setTimeout(() => f.focus({ preventScroll: true }), 300);
  }

  async function doSubmit() {
    const R = evalNow();
    if (R.missing.length) return showMissing(R.missing);
    if (!(await saveNow())) return toast("Chưa lưu được phiếu, thử lại.", true);
    const v = await dialog({ title: "Gửi duyệt phiếu " + D.sub.doc_no + "?",
      intro: R.ng ? "Phiếu có " + R.ng + " hạng mục Không đạt" + (R.she_ng ? " (" + R.she_ng + " mục SHE)" : "") + ". Người kiểm tra sẽ xem ghi chú của bạn." : "Sau khi gửi, phiếu chuyển sang tab Chờ duyệt và bạn không sửa được nữa trừ khi bị trả lại.",
      fields: [{ key: "comment", label: "Lời nhắn cho người duyệt (không bắt buộc)", type: "textarea" }], ok: "Gửi duyệt" });
    if (!v) return;
    try { await api("POST", "api/submissions/" + D.id + "/submit", { revision: D.rev, comment: v.comment }); toast("Đã gửi " + D.sub.doc_no + " sang Chờ duyệt"); D = null; location.hash = "#/pending"; }
    catch (e) { if (e.data && e.data.missing) showMissing(e.data.missing); else toast(e.message, true); }
  }
  async function doApprove() {
    const s = D.sub, needC = s.ng_count > 0 || s.she_ng_count > 0;
    const v = await dialog({ title: "Phê duyệt phiếu " + s.doc_no,
      intro: needC ? "Phiếu có " + s.ng_count + " hạng mục Không đạt. Ghi ý kiến / hành động xử lý đã xác nhận trước khi duyệt." : "Xác nhận bạn đã kiểm tra phiếu. Phiếu sẽ chuyển sang tab Đã duyệt và bị khóa.",
      fields: [{ key: "comment", label: needC ? "Ý kiến / hành động xử lý" : "Ý kiến (không bắt buộc)", type: "textarea", req: needC }],
      validate: x => (needC && x.comment.length < 5 ? "Ghi rõ ý kiến (tối thiểu 5 ký tự)." : null), ok: "Phê duyệt", okClass: "btn-ok" });
    if (!v) return;
    try { await api("POST", "api/submissions/" + D.id + "/approve", { comment: v.comment, revision: D.rev }); toast("Đã phê duyệt " + s.doc_no); location.hash = "#/pending"; }
    catch (e) { toast(e.message, true); if (e.status === 409 || /tải lại/i.test(e.message)) openDoc(D.id); }
  }
  async function doReturn() {
    const v = await dialog({ title: "Trả lại phiếu " + D.sub.doc_no, intro: "Người lập sẽ thấy lý do trong tab Lập phiếu và sửa lại phiếu.",
      fields: [{ key: "reason", label: "Lý do trả lại", type: "textarea", req: true, placeholder: "VD: Mục 2 ghi rõ số đo sau khi xử lý" }],
      validate: x => (x.reason.length < 5 ? "Ghi rõ lý do (tối thiểu 5 ký tự)." : null), ok: "Trả lại", okClass: "btn-danger" });
    if (!v) return;
    try { await api("POST", "api/submissions/" + D.id + "/return", v); toast("Đã trả lại " + D.sub.doc_no); location.hash = "#/pending"; }
    catch (e) { toast(e.message, true); }
  }
  async function doReopen() {
    const v = await dialog({ title: "Mở lại phiếu đã duyệt?", intro: "Phiếu chuyển về trạng thái Bị trả lại để sửa và phải duyệt lại. Thao tác được ghi nhật ký.",
      fields: [{ key: "reason", label: "Lý do mở lại", type: "textarea", req: true }], validate: x => (x.reason.length < 5 ? "Ghi rõ lý do." : null), ok: "Mở lại", okClass: "btn-danger" });
    if (!v) return;
    try { await api("POST", "api/submissions/" + D.id + "/reopen", v); toast("Đã mở lại phiếu"); openDoc(D.id); }
    catch (e) { toast(e.message, true); }
  }
  function editReqBox(er) {
    const go = async (act, body) => {
      try { await api("POST", "api/edit-requests/" + er.id + "/" + act, body || {}); toast(act === "approve" ? "Đã duyệt yêu cầu sửa" : act === "reject" ? "Đã từ chối yêu cầu sửa" : "Đã rút yêu cầu sửa"); openDoc(D.id); }
      catch (e) { toast(e.message, true); }
    };
    return h("div", { class: "alert alert-warn edit-req", role: "status" },
      h("h3", null, "Yêu cầu sửa đang chờ duyệt — " + er.requested_by_name + " · " + fmtDT(er.requested_at)),
      h("div", null, "Lý do: " + er.reason),
      h("ul", { class: "chg" }, (er.changes || []).map(c => h("li", null, h("b", null, c.label + ": "), h("del", null, c.from), " → ", h("ins", null, c.to), c.detail ? " (" + c.detail + ")" : null))),
      h("p", { class: "muted small" }, "Bảng phía dưới vẫn là bản ĐÃ DUYỆT hiện hành; giá trị mới chỉ áp dụng khi được duyệt."),
      h("div", { class: "edit-req-act no-print" },
        er.canDecide ? h("button", { class: "btn btn-ok", type: "button", onclick: async () => {
          const v = await dialog({ title: "Duyệt yêu cầu sửa " + D.sub.doc_no + "?", intro: "Áp dụng " + (er.changes || []).length + " thay đổi. Chữ ký duyệt của bạn thay chữ ký duyệt cũ; ô đã sửa được tô xanh.",
            fields: [{ key: "comment", label: "Ý kiến (không bắt buộc)", type: "textarea" }], ok: "Duyệt sửa" });
          if (v) go("approve", { comment: v.comment }); } }, icon("check"), "Duyệt sửa") : null,
        er.canDecide ? h("button", { class: "btn btn-bad", type: "button", onclick: async () => {
          const v = await dialog({ title: "Từ chối yêu cầu sửa?", fields: [{ key: "comment", label: "Lý do từ chối", type: "textarea", req: true }],
            validate: x => (x.comment.length < 5 ? "Ghi rõ lý do (tối thiểu 5 ký tự)." : null), ok: "Từ chối", okClass: "btn-danger" });
          if (v) go("reject", { comment: v.comment }); } }, icon("x"), "Từ chối") : null,
        er.canWithdraw ? h("button", { class: "btn btn-ghost", type: "button", onclick: () => go("withdraw") }, icon("undo"), "Rút yêu cầu") : null,
        !er.canDecide ? h("span", { class: "muted small" }, "Người duyệt: Giám sát khu / Admin khác người yêu cầu và người gửi phiếu.") : null));
  }
  function startApprovedEdit(kind) {
    D.editKind = kind === "pending" ? "pending" : "approved";
    D.approvedEdit = true; D.edit = true; D.dirty = false; D.sumInputs = null;
    D.snapshot = JSON.stringify({ header: D.header, data: D.data });
    redrawDoc();
    toast(D.editKind === "pending" ? "Sửa các ô cần thay đổi rồi bấm Lưu thay đổi" : "Sửa các ô cần thay đổi rồi bấm Gửi yêu cầu sửa");
  }
  async function cancelApprovedEdit() {
    if (D.dirty) {
      const v = await dialog({ title: "Bỏ các thay đổi?", intro: "Các thay đổi chưa lưu sẽ bị bỏ, phiếu giữ nguyên như đã duyệt.", ok: "Bỏ thay đổi", okClass: "btn-danger" });
      if (!v) return;
    }
    const snap = JSON.parse(D.snapshot);
    Object.assign(D, { header: snap.header, data: snap.data, approvedEdit: false, edit: false, dirty: false });
    D.sumInputs = null;
    redrawDoc();
  }
  async function saveApprovedEdit() {
    const R = evalNow();
    if (R.missing.length) return showMissing(R.missing);
    if (!D.dirty) return toast("Chưa có thay đổi nào.", true);
    if (D.editKind === "pending") {
      const w = await dialog({ title: "Lưu thay đổi phiếu " + D.sub.doc_no, intro: "Phiếu vẫn Chờ duyệt. Giá trị trước → sau được lưu vào nhật ký; Giám sát thấy cảnh báo \"đã sửa sau khi gửi\" khi mở phiếu.",
        fields: [{ key: "reason", label: "Ghi chú sửa (không bắt buộc)", type: "textarea", placeholder: "VD: Bổ sung kết quả lần 2" }], ok: "Lưu thay đổi" });
      if (!w) return;
      try {
        const r = await api("PUT", "api/submissions/" + D.id + "/pending-edit", { revision: D.rev, header: D.header, data: D.data, reason: w.reason });
        D.dirty = false; toast("Đã lưu " + r.changes.length + " thay đổi — phiếu vẫn chờ duyệt"); openDoc(D.id);
      } catch (e) { if (e.data && e.data.missing) showMissing(e.data.missing); else toast(e.message, true); }
      return;
    }
    const v = await dialog({ title: "Gửi yêu cầu sửa phiếu " + D.sub.doc_no,
      intro: "Phiếu đã được " + (D.sub.approved_by_name || "") + " duyệt. Yêu cầu sửa sẽ chờ Giám sát khu / Admin KHÁC bạn duyệt; khi được duyệt, giá trị mới thay giá trị cũ, ô đã sửa tô xanh và lưu lịch sử trước → sau.",
      fields: [{ key: "reason", label: "Lý do sửa", type: "textarea", req: true, placeholder: "VD: Ghi nhầm nhiệt độ lần 1, đúng là 24.5 °C theo nhiệt kế" }],
      validate: x => (x.reason.length < 5 ? "Ghi rõ lý do (tối thiểu 5 ký tự)." : null), ok: "Gửi yêu cầu" });
    if (!v) return;
    try {
      const r = await api("POST", "api/submissions/" + D.id + "/edit-request", { revision: D.rev, header: D.header, data: D.data, reason: v.reason });
      D.dirty = false;
      toast("Đã gửi yêu cầu sửa (" + r.changes.length + " thay đổi) — chờ duyệt");
      openDoc(D.id);
    } catch (e) { if (e.data && e.data.missing) showMissing(e.data.missing); else toast(e.message, true); }
  }
  async function doCopy() {
    if (D.dirty) await saveNow();
    const v = await dialog({ title: "Sao chép phiếu " + D.sub.doc_no,
      intro: "Tạo phiếu nháp mới cùng biểu mẫu, chép sẵn kết quả, giá trị và ghi chú để bạn kiểm tra lại. Ảnh hiện trạng không được chép.",
      fields: D.form.noHead ? [] : [{ key: "date", label: "Ngày", type: "date", req: true, value: todayVN() }, { key: "shift", label: "Ca", type: "select", req: true, options: S.shifts.map(x => [x, shiftLbl(x)]), value: D.header.shift }],
      ok: "Sao chép" });
    if (!v) return;
    try { const r = await api("POST", "api/submissions/" + D.id + "/copy", { header: D.form.noHead ? {} : v }); toast("Đã tạo " + r.doc_no + " từ " + D.sub.doc_no); D = null; location.hash = "#/s/" + r.id; }
    catch (e) { toast(e.message, true); }
  }
  function exportXlsx(ids, filters) {
    if (window.ChkMock) {                                                        // ban xem thu: dung file ngay trong trinh duyet
      toast("Đang tạo file Excel…");
      return window.ChkMock.exportXlsx(ids, filters).then(m => toast(m)).catch(e => toast(e.message || String(e), true));
    }
    location.href = "api/export.xlsx?" + qs(ids ? { ids: ids.join(",") } : Object.assign({}, filters, { page: "" }));
  }
  async function doDelete() {
    const v = await dialog({ title: "Xóa bản nháp " + D.sub.doc_no + "?", intro: "Bản nháp chưa gửi duyệt sẽ bị xóa.", ok: "Xóa", okClass: "btn-danger" });
    if (!v) return;
    try { clearTimeout(D.timer); D.dirty = false; await api("DELETE", "api/submissions/" + D.id); toast("Đã xóa bản nháp"); D = null; location.hash = "#/new"; }
    catch (e) { toast(e.message, true); }
  }


  /* ================= TAB QUAN TRI (User admin) ================= */
  const RLABEL = { none: "Không có quyền", view: "Chỉ xem", input: "User input", approve: "User approve", admin: "User admin" };
  async function adminRoute(hs) {
    await refreshKpi();
    let m;
    if ((m = /^#\/admin\/tpl\/([^/]+)\/preview$/.exec(hs))) return tplPreview(decodeURIComponent(m[1]));
    if ((m = /^#\/admin\/tpl\/([^/]+)\/v\/(\d+)$/.exec(hs))) return tplPreview(decodeURIComponent(m[1]), Number(m[2]));
    if ((m = /^#\/admin\/tpl\/([^/]+)$/.exec(hs))) return tplEditor(decodeURIComponent(m[1]));
    if (hs === "#/admin/log") return logPage();
    if (hs === "#/admin/freq") return freqPage();
    if (hs === "#/admin/opts") return optsPage();
    return tplList();
  }
  const subnav = cur => h("nav", { class: "subnav", "aria-label": "Quản trị" },
    [["#/admin", "Template chuẩn", "tpl"], ["#/admin/freq", "Tần suất biểu mẫu", "freq"], ["#/admin/opts", "Danh mục chọn", "opts"], ["#/admin/log", "Nhật ký quản trị", "log"]]
      .map(([href, t, k]) => h("a", { href, class: cur === k ? "on" : "", "aria-current": cur === k ? "page" : null }, t)));

  /* 19/11/2026: LOC / SAP XEP TAI TIEU DE COT (giong tab SAP, nhung loc ngay tren trinh duyet - bang nho).
     cols: [{ k, label, get: row => gia tri hien thi (de loc), sort: row => gia tri sap xep, kind: "num" | "date" | "text", cls }]
     st: { sort, dir, cf: { k: [gia tri duoc chon] } } - giu trong S de quay lai trang van con. */
  function colFilter(rows, cols, st) {
    let out = rows.filter(r => cols.every(c => !st.cf[c.k] || st.cf[c.k].includes(String(c.get(r)))));
    const c = cols.find(x => x.k === st.sort);
    if (c) {
      const sv = c.sort || c.get, m = st.dir === "desc" ? -1 : 1;
      out = out.slice().sort((a, b) => {
        const x = sv(a), y = sv(b);
        if (x === y) return 0; if (x === "" || x === null || x === undefined) return 1; if (y === "" || y === null || y === undefined) return -1;
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "vi", { numeric: true })) * m;
      });
    }
    return out;
  }
  function colHead(c, rows, cols, st, redraw) {
    const on = !!st.cf[c.k] || st.sort === c.k;
    const btn = h("button", { type: "button", class: "sap-hd" + (on ? " on" : ""), title: "Lọc / sắp xếp cột " + c.label, "aria-haspopup": "dialog",
      onclick: e => colMenuLocal(c, rows, cols, st, redraw, e.currentTarget) },
      c.label, st.sort === c.k ? (st.dir === "desc" ? " ▼" : " ▲") : "", h("span", { class: "sap-fn", "aria-hidden": "true" }, st.cf[c.k] ? "⏷" : "▾"));
    return h("th", { scope: "col", class: c.cls || null, "aria-sort": st.sort === c.k ? (st.dir === "desc" ? "descending" : "ascending") : null }, btn);
  }
  function colMenuLocal(c, rows, cols, st, redraw, btn) {
    document.getElementById("sap-colmenu")?.remove();
    const lab = c.kind === "num" ? ["Nhỏ → lớn", "Lớn → nhỏ"] : c.kind === "date" ? ["Cũ → mới", "Mới → cũ"] : ["A → Z", "Z → A"];
    const box = h("div", { id: "sap-colmenu", class: "sap-menu", role: "dialog", "aria-label": "Lọc cột " + c.label }), r = btn.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(window.innerWidth - 270, r.left)) + "px"; box.style.top = Math.max(8, Math.min(window.innerHeight - 360, r.bottom + 4)) + "px";
    const close = () => { box.remove(); document.removeEventListener("mousedown", away, true); document.removeEventListener("keydown", esc, true); };
    const away = e => { if (!box.contains(e.target) && !btn.contains(e.target)) close(); }, esc = e => { if (e.key === "Escape") { close(); btn.focus(); } };
    const done = () => { close(); redraw(); };
    const sortBtn = (dir, text) => h("button", { type: "button", class: "sap-mi" + (st.sort === c.k && st.dir === dir ? " on" : ""), onclick: () => { st.sort = c.k; st.dir = dir; done(); } }, "Sắp xếp " + text);
    // gia tri cua cot tren cac dong da qua loc CAC COT KHAC (giong Excel)
    const others = Object.assign({}, st, { cf: Object.assign({}, st.cf), sort: null }); delete others.cf[c.k];
    const cnt = new Map(); colFilter(rows, cols, others).forEach(x => { const v = String(c.get(x)); cnt.set(v, (cnt.get(v) || 0) + 1); });
    const sv = c.sort || c.get, firstRow = new Map(); rows.forEach(x => { const v = String(c.get(x)); if (!firstRow.has(v)) firstRow.set(v, sv(x)); });
    const all = [...cnt.keys()].sort((a, b) => { const x = firstRow.get(a), y = firstRow.get(b); return typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "vi", { numeric: true }); });
    const picked = new Set(st.cf[c.k] ? all.filter(v => st.cf[c.k].includes(v)) : all);
    const list = h("div", { class: "sap-vals" }), find = h("input", { type: "search", placeholder: "Tìm giá trị…", "aria-label": "Tìm giá trị" });
    const draw = () => {
      const k = find.value.trim().toLowerCase(), shown = all.filter(v => !k || (v || "(Trống)").toLowerCase().includes(k));
      const allOn = shown.length && shown.every(v => picked.has(v));
      list.replaceChildren(h("label", { class: "sap-v" }, h("input", { type: "checkbox", checked: allOn, onchange: e => { shown.forEach(v => e.target.checked ? picked.add(v) : picked.delete(v)); draw(); } }), "(Chọn tất cả" + (k ? " kết quả tìm" : "") + ")"),
        ...shown.map(v => h("label", { class: "sap-v" }, h("input", { type: "checkbox", checked: picked.has(v), onchange: e => { e.target.checked ? picked.add(v) : picked.delete(v); draw(); } }),
          h("span", { class: "sap-vt" }, v === "" ? "(Trống)" : v), h("span", { class: "muted" }, String(cnt.get(v))))));
    };
    find.addEventListener("input", draw); draw();
    const ok = h("button", { type: "button", class: "btn btn-primary btn-sm", onclick: () => {
      if (all.every(v => picked.has(v))) delete st.cf[c.k]; else st.cf[c.k] = all.filter(v => picked.has(v));
      done(); } }, "OK");
    box.append(...[sortBtn("asc", lab[0]), sortBtn("desc", lab[1]),
      st.sort === c.k ? h("button", { type: "button", class: "sap-mi", onclick: () => { st.sort = null; done(); } }, "Bỏ sắp xếp") : null,
      st.cf[c.k] ? h("button", { type: "button", class: "sap-mi", onclick: () => { delete st.cf[c.k]; done(); } }, "Xóa lọc cột này") : null,
      h("hr"), find, list, h("div", { class: "sap-act" }, h("button", { type: "button", class: "btn btn-sm", onclick: close }, "Hủy"), ok)].filter(Boolean));
    document.body.append(box); document.addEventListener("mousedown", away, true); document.addEventListener("keydown", esc, true); find.focus();
  }
  // Dong "Dang loc ... · Xoa loc" dung chung
  const colFiltBar = (st, shown, total, redraw) => (Object.keys(st.cf).length || st.sort) ? h("div", { class: "cf-bar" },
    h("span", { class: "muted small" }, "Hiện " + shown + " / " + total + " dòng" + (Object.keys(st.cf).length ? " · đang lọc " + Object.keys(st.cf).length + " cột" : "") + (st.sort ? " · đã sắp xếp" : "")),
    h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => { st.cf = {}; st.sort = null; redraw(); } }, icon("x"), "Xóa lọc / sắp xếp")) : null;

  async function tplList() {
    setMain(tabbar("admin"), subnav("tpl"), h("p", { class: "loading" }, "Đang tải…"));
    let r; try { r = await api("GET", "api/admin/templates"); } catch (e) { return setMain(tabbar("admin"), subnav("tpl"), h("div", { class: "alert alert-bad" }, e.message)); }
    S.adminMeta = r;
    const st = S.tplF = S.tplF || { sort: null, dir: "asc", cf: {} };
    const draftTxt = t => !t.draft ? "—" : t.review && t.review.status === "pending" ? "Chờ Manager duyệt" : t.review && t.review.status === "rejected" ? "Bị từ chối" : "Bản nháp chưa gửi duyệt";
    const cols = [
      { k: "form", label: "Biểu mẫu", get: t => t.short + " · " + t.en, sort: t => t.short },
      { k: "group", label: "Khu", get: t => ((S.groups || []).find(g => g.id === ((S.forms || []).find(f => f.code === t.code) || {}).group) || {}).vi || "" },
      { k: "ver", label: "Phiên bản đang dùng", get: t => "v" + t.version, sort: t => t.version, kind: "num" },
      { k: "eff", label: "Hiệu lực", get: t => fmtD(t.effective), sort: t => t.effective || "", kind: "date" },
      { k: "draft", label: "Bản nháp", get: draftTxt },
      { k: "trace", label: "Hồ sơ truy xuất", get: t => (t.trace ? "Có" : "Không"), cls: "ctr" }];
    // 29/11/2026: cot tick "Ho so truy xuat" - bieu mau duoc app QA Traceability tai / tra cuu (luu ngay khi tick, Admin)
    const setTrace = async (body, okMsg) => {
      try { const x = await api("PUT", "api/admin/trace-forms", body); r.templates.forEach(t => { t.trace = x.codes.includes(t.code); }); paint(); toast(okMsg(x)); }
      catch (e) { toast(e.message, true); paint(); } };
    const traceCell = t => h("td", { "data-l": "Hồ sơ truy xuất", class: "ctr", onclick: e => e.stopPropagation(), onkeydown: e => e.stopPropagation() },
      h("input", { type: "checkbox", class: "tick", checked: t.trace ? true : null, "aria-label": "Hồ sơ truy xuất " + t.short,
        title: "Tick: app QA Traceability tải và tra cứu phiếu đã duyệt của " + t.short + ". Bỏ tick: chỉ lưu ở QA Form.",
        onchange: e => setTrace({ code: t.code, on: e.target.checked }, x => t.short + (e.target.checked ? ": đưa vào" : ": bỏ khỏi") + " Hồ sơ truy xuất (" + x.codes.length + " biểu mẫu)") }));
    const tb = h("tbody"), thr = h("tr"), barBox = h("div");
    const paint = () => {
      const rows = colFilter(r.templates, cols, st);
      fill(thr, cols.map(c => colHead(c, r.templates, cols, st, paint)), h("th", { scope: "col" }, h("span", { class: "vh" }, "Thao tác")));
      fill(barBox, colFiltBar(st, rows.length, r.templates.length, paint));
      fill(tb, rows.length ? rows.map(t => h("tr", { tabindex: "0", onclick: () => { location.hash = "#/admin/tpl/" + encodeURIComponent(t.code); }, onkeydown: e => { if (e.key === "Enter") location.hash = "#/admin/tpl/" + encodeURIComponent(t.code); } },
          h("td", null, h("span", { class: "docno" }, t.short + " · " + t.en), h("span", { class: "en" }, t.code + " — " + t.vi)),
          h("td", { "data-l": "Khu" }, cols[1].get(t)),
          h("td", { "data-l": "Phiên bản" }, "v" + t.version + (t.versions.length > 1 ? " (" + t.versions.length + " phiên bản)" : "")),
          h("td", { "data-l": "Hiệu lực" }, fmtD(t.effective)),
          h("td", { "data-l": "Bản nháp" }, !t.draft ? h("span", { class: "muted" }, "—") : t.review && t.review.status === "pending" ? h("span", { class: "badge b-info" }, "Chờ Manager duyệt")
            : t.review && t.review.status === "rejected" ? h("span", { class: "badge b-bad" }, "Bị từ chối") : h("span", { class: "badge b-warn" }, "Bản nháp chưa gửi duyệt")),
          traceCell(t),
          h("td", null, h("span", { class: "btn btn-sm" }, icon("edit"), "Sửa template")))) : h("tr", null, h("td", { colspan: "7", class: "empty" }, "Không có biểu mẫu nào khớp bộ lọc.")));
      const nOn = r.templates.filter(t => t.trace).length;
      fill(traceBar, h("span", { class: "muted small" }, "Hồ sơ truy xuất: " + nOn + " / " + r.templates.length + " biểu mẫu được app QA Traceability tải và tra cứu."),
        h("button", { class: "btn btn-ghost btn-sm", type: "button", disabled: nOn === r.templates.length || null, onclick: () => setTrace({ codes: r.templates.map(t => t.code) }, () => "Đã tick tất cả") }, "Tick tất cả"),
        h("button", { class: "btn btn-ghost btn-sm", type: "button", disabled: nOn === 0 || null, onclick: () => setTrace({ codes: [] }, () => "Đã bỏ tick tất cả") }, "Bỏ tick tất cả"));
    };
    const traceBar = h("div", { class: "trace-bar" });
    paint();
    setMain(tabbar("admin"), subnav("tpl"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Template chuẩn"),
        h("p", { class: "muted" }, "Sửa nội dung biểu mẫu → Gửi Manager duyệt → Manager duyệt mới ban hành phiên bản mới; phiếu đã lập vẫn giữ đúng phiên bản cũ. Bấm tiêu đề cột để lọc / sắp xếp."))),
      traceBar, barBox, h("div", { class: "card" }, h("table", { class: "list cf-tbl" }, h("thead", null, thr), tb)));
  }

  /* 18/11/2026 (audit): Thieu ho so theo tan suat (Quan tri -> Tan suat bieu mau) */
  async function missingTab() {
    await refreshKpi();
    setMain(tabbar("missing"), h("p", { class: "loading" }, "Đang tải…"));
    let r; try { r = await api("GET", "api/missing"); } catch (e) { return setMain(tabbar("missing"), h("div", { class: "alert alert-bad" }, e.message)); }
    const TY = { day: "Ngày", week: "Tuần", month: "Tháng" };
    setMain(tabbar("missing"), h("div", { class: "section-h" }, h("div", null, h("h2", null, "⚠ Thiếu hồ sơ (" + r.rows.length + ")"),
      h("p", { class: "muted" }, "Kỳ đã qua mà số lần ghi (phiếu Chờ duyệt / Đã duyệt) chưa đủ theo tần suất Admin đặt. Lập bổ sung hoặc gửi duyệt phiếu còn nháp."))),
      r.rows.length ? h("section", { class: "card" }, h("table", { class: "list" },
        h("thead", null, h("tr", null, ["Biểu mẫu", "Kỳ", "Đã có / cần", ""].map(t => h("th", { scope: "col" }, t)))),
        h("tbody", null, r.rows.map(x => h("tr", null, h("td", { "data-l": "Biểu mẫu" }, h("b", null, x.short), h("span", { class: "en" }, x.vi)),
          h("td", { "data-l": "Kỳ" }, (TY[x.type] || "") + " " + (x.from === x.to ? fmtD(x.from) : fmtD(x.from) + " – " + fmtD(x.to))),
          h("td", { "data-l": "Đã có / cần" }, h("span", { class: "badge b-bad" }, x.have + " / " + x.need)),
          h("td", null, S.me.canEdit ? h("a", { class: "btn btn-sm", href: "#/new/" + x.short }, icon("plus"), "Lập phiếu") : null)))))) : h("p", { class: "empty" }, "Không thiếu hồ sơ nào."));
  }

  /* 18/11/2026 (audit): tren tab Cho duyet - yeu cau sua phieu da duyet + bieu mau cho Manager duyet */
  async function pendingExtras(box) {
    const k = S.kpi || {}, parts = [];
    try {
      const er = await api("GET", "api/edit-requests");
      if (er.rows.length) parts.push(h("section", { class: "card pad mb" }, h("h3", { class: "card-h" }, "Yêu cầu sửa phiếu đã duyệt (" + er.rows.length + ")"),
        h("table", { class: "list" }, h("thead", null, h("tr", null, ["Phiếu", "Người yêu cầu", "Lý do", "Số thay đổi", ""].map(t => h("th", { scope: "col" }, t)))),
          h("tbody", null, er.rows.map(x => h("tr", null,
            h("td", { "data-l": "Phiếu" }, h("a", { href: "#/s/" + x.sid }, x.doc_no), h("span", { class: "en" }, x.short + " · " + fmtD(x.work_date))),
            h("td", { "data-l": "Người yêu cầu" }, x.requested_by_name, h("span", { class: "en" }, fmtDT(x.requested_at))),
            h("td", { "data-l": "Lý do" }, x.reason), h("td", { "data-l": "Thay đổi" }, String((x.changes || []).length)),
            h("td", null, x.canDecide ? h("a", { class: "btn btn-sm btn-primary", href: "#/s/" + x.sid }, "Xem & duyệt") : h("span", { class: "muted small" }, "Chờ người khác duyệt"))))))));
    } catch (e) { /* bo qua */ }
    if (S.me.isManager || (S.me.isAdmin && k.tpl_review !== undefined)) {
      try {
        const tr = await api("GET", "api/tpl-review");
        if (tr.rows.length) parts.push(h("section", { class: "card pad mb" }, h("h3", { class: "card-h" }, "Biểu mẫu chờ Manager duyệt (" + tr.rows.length + ")"),
          h("table", { class: "list" }, h("thead", null, h("tr", null, ["Biểu mẫu", "Gửi bởi", "Nội dung thay đổi", "Số thay đổi", ""].map(t => h("th", { scope: "col" }, t)))),
            h("tbody", null, tr.rows.map(x => h("tr", null,
              h("td", { "data-l": "Biểu mẫu" }, h("b", null, x.short), " v" + x.version + " → v" + (x.version + 1), h("span", { class: "en" }, x.vi)),
              h("td", { "data-l": "Gửi bởi" }, x.review.by_name || "", h("span", { class: "en" }, fmtDT(x.review.at))),
              h("td", { "data-l": "Nội dung" }, x.review.note || ""), h("td", { "data-l": "Thay đổi" }, String(x.changes)),
              h("td", null, h("a", { class: "btn btn-sm" + (x.canDecide ? " btn-primary" : ""), href: "#/tpl-review/" + encodeURIComponent(x.code) }, x.canDecide ? "Xem & duyệt" : "Xem"))))))));
      } catch (e) { /* bo qua */ }
    }
    fill(box, parts);
  }

  /* ---------- Manager duyet bieu mau (18/11/2026): so sanh phien ban dang dung -> ban nhap, phan doi to xanh ---------- */
  function diffTable(changes) {
    const KIND = { add: ["Thêm", "b-info"], del: ["Bỏ", "b-bad"], chg: ["Sửa", "b-warn"] };
    return h("table", { class: "list tpl-diff" }, h("thead", null, h("tr", null, ["", "Hạng mục", "Phiên bản đang dùng", "Bản đề nghị"].map(t => h("th", { scope: "col" }, t)))),
      h("tbody", null, changes.map(c => h("tr", null, h("td", null, h("span", { class: "badge " + KIND[c.kind][1] }, KIND[c.kind][0])), h("td", null, c.label),
        h("td", null, h("del", null, c.from)), h("td", { class: "tpl-new" }, c.to)))));
  }
  async function tplReviewList() {
    await refreshKpi();
    setMain(tabbar("pending"), h("p", { class: "loading" }, "Đang tải…"));
    const box = h("div"); await pendingExtras(box);
    setMain(tabbar("pending"), h("a", { class: "back", href: "#/pending" }, icon("back"), "Chờ duyệt"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Biểu mẫu chờ Manager duyệt"))), box.childNodes.length ? box : h("p", { class: "empty" }, "Không có biểu mẫu nào chờ duyệt."));
  }
  async function tplReview(code) {
    await refreshKpi();
    setMain(tabbar("pending"), h("p", { class: "loading" }, "Đang tải…"));
    let r; try { r = await api("GET", "api/tpl-review/" + encodeURIComponent(code)); } catch (e) { return setMain(tabbar("pending"), h("div", { class: "alert alert-bad" }, e.message)); }
    const rv = r.review || {}, nv = r.version + 1, pend = rv.status === "pending";
    const act = async (path, body, msg) => { try { const x = await api("POST", "api/tpl-review/" + encodeURIComponent(code) + "/" + path, body); toast(msg(x)); S.forms = (await api("GET", "api/forms")).forms; S.fullForms = {}; tplReview(code); } catch (e) { toast(e.message, true); } };
    setMain(tabbar("pending"), h("a", { class: "back", href: "#/pending" }, icon("back"), "Chờ duyệt"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Duyệt biểu mẫu " + r.short + " · v" + r.version + " → v" + nv),
        h("p", { class: "muted" }, r.vi))),
      h("div", { class: "alert " + (pend ? "alert-warn" : rv.status === "rejected" ? "alert-bad" : "alert-info") },
        h("h3", null, pend ? "Chờ Manager duyệt" : rv.status === "rejected" ? "Đã từ chối — " + (rv.reviewed_by_name || "") + " · " + fmtDT(rv.reviewed_at) : "Bản nháp (chưa gửi duyệt)"),
        rv.by_name ? h("div", null, "Gửi bởi " + rv.by_name + " · " + fmtDT(rv.at)) : null, rv.note ? h("div", null, "Nội dung thay đổi: " + rv.note) : null,
        rv.reject_reason ? h("div", null, "Lý do từ chối: " + rv.reject_reason) : null,
        h("div", { class: "muted small" }, "Khi duyệt: ban hành v" + nv + ", ngày hiệu lực = hôm nay (" + fmtD(todayVN()) + "); phiếu lập mới dùng v" + nv + ", phần thay đổi tô xanh trên phiếu " + NEW_DAYS + " ngày đầu.")),
      h("section", { class: "card pad" }, h("h3", { class: "card-h" }, r.changes.length + " thay đổi so với v" + r.version), r.changes.length ? diffTable(r.changes) : h("p", { class: "empty" }, "Không có thay đổi.")),
      h("p", null, h("a", { href: "#/admin/tpl/" + encodeURIComponent(code) + "/preview" }, S.me.isAdmin ? "Xem trước tờ phiếu theo bản đề nghị" : null)));
    bar().replaceChildren(h("div", { class: "actionbar" }, h("div", { class: "wrap" }, h("span", { class: "sp" }),
      r.canDecide ? h("button", { class: "btn btn-bad", type: "button", onclick: async () => {
        const v = await dialog({ title: "Từ chối bản nháp " + r.short + "?", fields: [{ key: "reason", label: "Lý do từ chối", type: "textarea", req: true }],
          validate: x => (x.reason.length < 5 ? "Ghi rõ lý do (tối thiểu 5 ký tự)." : null), ok: "Từ chối", okClass: "btn-danger" });
        if (v) act("reject", v, () => "Đã từ chối bản nháp"); } }, icon("x"), "Từ chối") : null,
      r.canDecide ? h("button", { class: "btn btn-ok", type: "button", onclick: async () => {
        const v = await dialog({ title: "Duyệt & ban hành " + r.short + " v" + nv + "?", intro: "Ngày hiệu lực = " + fmtD(todayVN()) + ". Phiếu đã lập theo v" + r.version + " giữ nguyên.",
          fields: [{ key: "comment", label: "Ý kiến Manager (không bắt buộc)", type: "textarea" }], ok: "Duyệt & ban hành v" + nv });
        if (v) act("approve", v, x => "Đã ban hành " + r.short + " v" + x.version + " · hiệu lực " + fmtD(x.effective)); } }, icon("check"), "Duyệt & ban hành") : null,
      pend && !r.canDecide ? h("span", { class: "muted small" }, S.me.isManager ? "Bạn là người gửi bản nháp này — cần Manager khác duyệt." : "Chỉ Manager được duyệt.") : null)));
  }

  /* ---------- Trinh sua template ---------- */
  async function tplEditor(code) {
    setMain(tabbar("admin"), subnav("tpl"), h("p", { class: "loading" }, "Đang tải template…"));
    let r; try { r = await api("GET", "api/admin/templates/" + encodeURIComponent(code)); if (!S.adminMeta) S.adminMeta = await api("GET", "api/admin/templates"); }
    catch (e) { return setMain(tabbar("admin"), subnav("tpl"), h("div", { class: "alert alert-bad" }, e.message)); }
    S.tplEdit = S.tplEdit || {};
    // Giu noi dung dang sua khi qua lai trang xem truoc; neu khong thi lay ban nhap (neu co) hoac ban dang dung
    let E = S.tplEdit[code];
    if (!E) E = S.tplEdit[code] = { data: JSON.parse(JSON.stringify(r.draft || r.active)), dirty: false };
    E.active = r.active; E.versions = r.versions; E.hasDraft = !!r.draft; E.draftAt = r.draft && r.draft.updated_at; E.draftBy = r.draft && r.draft.updated_by_name;
    const d = E.data, A = r.active, meta = S.adminMeta, RV = (r.draft && r.draft.review) || {};
    const mark = () => { E.dirty = true; st.textContent = "Có thay đổi chưa lưu nháp"; st.className = "savest err"; };
    const st = h("span", { class: "savest" }, E.dirty ? "Có thay đổi chưa lưu nháp" : E.hasDraft ? "Bản nháp lưu " + fmtDT(E.draftAt) + " bởi " + (E.draftBy || "") : "Đang hiển thị phiên bản v" + A.version + " (chưa có bản nháp)");
    if (E.dirty) st.className = "savest err";
    const inp = (obj, key, attrs) => { const x = h("input", Object.assign({ type: "text" }, attrs || {})); x.value = obj[key] === undefined || obj[key] === null ? "" : obj[key];
      x.addEventListener("input", () => { obj[key] = x.type === "number" ? (x.value === "" ? undefined : Number(x.value)) : x.value; mark(); }); return x; };
    const fld = (label, el, wide) => h("label", { class: "field" + (wide ? " wide" : "") }, h("span", null, label), el);

    // 1. Thong tin chung
    d.freq = d.freq || { vi: "", en: "" };
    const general = h("section", { class: "card pad tpl-sec" }, h("h3", null, "1. Thông tin chung"),
      h("div", { class: "tpl-grid" },
        fld("Mã biểu mẫu", h("input", { type: "text", value: A.code, disabled: true })),
        fld("Tên biểu mẫu (tiếng Anh, in trên tiêu đề)", inp(d, "en", { maxlength: "160" }), true),
        fld("Tên biểu mẫu (tiếng Việt)", inp(d, "vi", { maxlength: "160" }), true),
        fld("Ngày hiệu lực", inp(d, "effective", { type: "date" })),
        fld("Tần suất (VN)", inp(d.freq, "vi", { maxlength: "80" })), fld("Tần suất (EN)", inp(d.freq, "en", { maxlength: "80" })),
        fld("Chu kỳ theo dõi hạn (ngày, để trống = không)", inp(d, "periodDays", { type: "number", min: "1", max: "3660" })),
        fld("Ghi chú hiển thị cho người điền", inp(d, "note", { maxlength: "400" }), true)));

    // 2. Dau phieu
    const HK = meta.headerKeys, HD = meta.headerDef;
    const hdrRows = HK.map(k => {
      const cur = () => d.header.find(x => x.key === k);
      const fixed = k === "date" || k === "shift";
      const show = h("input", { type: "checkbox", checked: !!cur() || null, disabled: fixed || null, "aria-label": "Hiển thị " + HD[k].en });
      const req = h("input", { type: "checkbox", checked: !!(cur() && cur().req) || null, disabled: fixed || !cur() || null, "aria-label": "Bắt buộc " + HD[k].en });
      show.addEventListener("change", () => {
        if (show.checked) { d.header.push({ key: k, vi: HD[k].vi, en: HD[k].en }); d.header.sort((a, b) => HK.indexOf(a.key) - HK.indexOf(b.key)); req.disabled = false; }
        else { d.header = d.header.filter(x => x.key !== k); req.checked = false; req.disabled = true; }
        mark();
      });
      req.addEventListener("change", () => { const c = cur(); if (c) { if (req.checked) c.req = true; else delete c.req; mark(); } });
      return h("tr", null, h("td", null, HD[k].en + " — " + HD[k].vi), h("td", { class: "ctr" }, show), h("td", { class: "ctr" }, req));
    });
    const header = h("section", { class: "card pad tpl-sec" }, h("h3", null, "2. Ô thông tin đầu phiếu"),
      h("p", { class: "muted small" }, "Date và Shift luôn có và bắt buộc. Tick “Bắt buộc” thì Người thực hiện phải nhập mới Submit được."),
      h("table", { class: "mini" }, h("thead", null, h("tr", null, h("th", null, "Ô"), h("th", null, "Hiển thị"), h("th", null, "Bắt buộc"))), h("tbody", null, hdrRows)));

    const secs = [general, header];
    if (A.kind === "record") secs.push(recordEditor(d, mark));
    else if (A.kind === "grid") secs.push(gridEditor(d, mark));
    else secs.push(colsEditor(d, meta, mark), itemsEditor(d, mark));

    const versions = h("section", { class: "card pad tpl-sec" }, h("h3", null, "Lịch sử phiên bản"),
      h("table", { class: "mini" }, h("thead", null, h("tr", null, ["Phiên bản", "Trạng thái", "Hiệu lực", "Nội dung thay đổi", "Ban hành", ""].map(t => h("th", null, t)))),
        h("tbody", null, E.versions.map(v => h("tr", null, h("td", null, "v" + v.version),
          h("td", null, v.status === "active" ? h("span", { class: "badge b-ok" }, "Đang dùng") : h("span", { class: "badge b-neu" }, "Đã thay thế")),
          h("td", null, fmtD(v.effective)), h("td", null, v.note || ""), h("td", null, (v.published_by_name || "") + " · " + fmtDT(v.published_at)),
          h("td", null, h("a", { href: "#/admin/tpl/" + encodeURIComponent(A.code) + "/v/" + v.version }, "Xem")))))));

    setMain(tabbar("admin"), subnav("tpl"), h("a", { class: "back", href: "#/admin" }, icon("back"), "Danh sách template"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, A.short + " · " + A.en),
        h("p", { class: "muted" }, "Đang dùng v" + A.version + " · hiệu lực " + fmtD(A.effective) + ". Sửa bên dưới → Lưu nháp → Xem trước → Gửi Manager duyệt → Manager duyệt mới ban hành v" + (Math.max(...E.versions.map(v => v.version)) + 1) + " (ngày hiệu lực = ngày duyệt)."))),
      RV.status ? h("div", { class: "alert " + (RV.status === "pending" ? "alert-warn" : "alert-bad") },
        h("h3", null, RV.status === "pending" ? "Bản nháp đang chờ Manager duyệt — không sửa được" : "Manager đã từ chối bản nháp — " + (RV.reviewed_by_name || "") + " · " + fmtDT(RV.reviewed_at)),
        RV.status === "pending" ? h("div", null, "Gửi bởi " + (RV.by_name || "") + " · " + fmtDT(RV.at) + " · " + (RV.note || "")) : h("div", null, "Lý do: " + (RV.reject_reason || "") + " — sửa tiếp rồi gửi duyệt lại."),
        h("a", { href: "#/tpl-review/" + encodeURIComponent(A.code) }, "Xem bảng so sánh thay đổi")) : null,
      E.errBox = h("div", { "aria-live": "polite" }), secs, versions);

    const save = async () => {
      try {
        const x = await api("PUT", "api/admin/templates/" + encodeURIComponent(A.code) + "/draft", { data: d });
        E.data = JSON.parse(JSON.stringify(x.draft)); E.dirty = false; E.hasDraft = true; E.draftAt = x.draft.updated_at; E.draftBy = x.draft.updated_by_name;
        E.errBox.replaceChildren(); toast("Đã lưu bản nháp"); return true;
      } catch (e) {
        E.errBox.replaceChildren(h("div", { class: "alert alert-bad", role: "alert" }, h("h3", null, e.message), e.data && e.data.errors ? h("ul", null, e.data.errors.map(x => h("li", null, x))) : null));
        E.errBox.scrollIntoView({ behavior: "smooth", block: "center" }); return false;
      }
    };
    if (RV.status === "pending") return bar().replaceChildren(h("div", { class: "actionbar" }, h("div", { class: "wrap" }, h("span", { class: "savest" }, "Chờ Manager duyệt"), h("span", { class: "sp" }),
      h("button", { class: "btn", type: "button", onclick: () => { location.hash = "#/admin/tpl/" + encodeURIComponent(A.code) + "/preview"; } }, icon("inbox"), "Xem trước"),
      h("button", { class: "btn", type: "button", onclick: async () => {
        try { await api("POST", "api/admin/templates/" + encodeURIComponent(A.code) + "/withdraw", {}); delete S.tplEdit[A.code]; toast("Đã rút yêu cầu duyệt"); tplEditor(A.code); } catch (e) { toast(e.message, true); }
      } }, icon("undo"), "Rút yêu cầu duyệt"))));
    bar().replaceChildren(h("div", { class: "actionbar" }, h("div", { class: "wrap" }, st, h("span", { class: "sp" }),
      E.hasDraft ? h("button", { class: "btn btn-ghost", type: "button", onclick: async () => {
        const v = await dialog({ title: "Hủy bản nháp?", intro: "Các thay đổi chưa ban hành sẽ bị bỏ. Phiên bản v" + A.version + " vẫn được dùng.", ok: "Hủy bản nháp", okClass: "btn-danger" });
        if (!v) return;
        try { await api("DELETE", "api/admin/templates/" + encodeURIComponent(A.code) + "/draft"); delete S.tplEdit[A.code]; toast("Đã hủy bản nháp"); tplEditor(A.code); } catch (e) { toast(e.message, true); }
      } }, icon("trash"), "Hủy nháp") : null,
      h("button", { class: "btn", type: "button", onclick: () => { location.hash = "#/admin/tpl/" + encodeURIComponent(A.code) + "/preview"; } }, icon("inbox"), "Xem trước"),
      h("button", { class: "btn", type: "button", onclick: async () => { if (await save()) tplEditor(A.code); } }, icon("save"), "Lưu nháp"),
      h("button", { class: "btn btn-primary", type: "button", onclick: async () => {
        if ((E.dirty || !E.hasDraft) && !(await save())) return;
        const nv = Math.max(...E.versions.map(v => v.version)) + 1;
        const v = await dialog({ title: "Gửi Manager duyệt " + A.short + " v" + nv + "?",
          intro: "Bản nháp chuyển sang Chờ Manager duyệt (không sửa được cho đến khi rút lại). Manager khác bạn duyệt thì mới ban hành v" + nv + "; ngày hiệu lực = ngày duyệt.",
          fields: [{ key: "note", label: "Nội dung thay đổi", type: "textarea", req: true, placeholder: "VD: Thêm cột Tuần; siết tiêu chuẩn nhiệt độ phòng 22–27 °C" }],
          validate: x => (x.note.length < 5 ? "Ghi rõ nội dung thay đổi (tối thiểu 5 ký tự)." : null), ok: "Gửi duyệt" });
        if (!v) return;
        try { const x = await api("POST", "api/admin/templates/" + encodeURIComponent(A.code) + "/submit", v); delete S.tplEdit[A.code];
          toast("Đã gửi Manager duyệt (" + x.changes + " thay đổi)"); tplEditor(A.code); }
        catch (e) { toast(e.message, true); }
      } }, icon("send"), "Gửi Manager duyệt"))));
  }

  // Cot hien thi tren to phieu + ten cot
  function colsEditor(d, meta, mark) {
    const NAMES = { no: "Stt", area: "Khu vực / Thiết bị", desc: "Nội dung / Tiêu chuẩn", freq: "Tần suất", mat: "Loại vật liệu", qty: "Số lượng", ref: "Ảnh tiêu chuẩn",
      photo: "Ảnh hiện tại (chụp)", std: "Tiêu chuẩn (cột riêng)", unit: "Đơn vị", status: "Trạng thái / Giá trị", note: "Ghi chú" };
    const DEF = { no: ["Stt", "No."], area: ["Khu vực/Thiết bị", "Area/Equipment"], desc: ["Hoạt động/Tiêu chuẩn", "Activities/Standard"], freq: ["Tần suất", "Frequency"],
      mat: ["Loại vật liệu", "Material type"], qty: ["Số lượng", "Quantity"], ref: ["Hình ảnh", "Picture"], photo: ["Hình ảnh hiện tại", "Current Picture"], std: ["Tiêu chuẩn", "Standard"],
      unit: ["Đơn vị", "Unit"], status: ["Trạng thái/Giá trị", "Status/Value"], note: ["Ghi chú", "Note"] };
    d.cols = d.cols || []; d.heads = d.heads || {};
    const rows = meta.colKeys.map(k => {
      const fixed = ["no", "desc", "status"].includes(k);
      const on = h("input", { type: "checkbox", checked: d.cols.includes(k) || null, disabled: fixed || null, "aria-label": "Hiển thị cột " + NAMES[k] });
      on.addEventListener("change", () => { if (on.checked) d.cols.push(k); else d.cols = d.cols.filter(x => x !== k); d.cols.sort((a, b) => meta.colKeys.indexOf(a) - meta.colKeys.indexOf(b)); mark(); });
      const hv = (d.heads[k] || DEF[k]);
      const vi = h("input", { type: "text", maxlength: "40", value: hv[0], "aria-label": "Tên cột tiếng Việt " + NAMES[k] });
      const en = h("input", { type: "text", maxlength: "40", value: hv[1], "aria-label": "Tên cột tiếng Anh " + NAMES[k] });
      const upd = () => { d.heads[k] = [vi.value, en.value]; mark(); };
      vi.addEventListener("input", upd); en.addEventListener("input", upd);
      return h("tr", null, h("td", null, NAMES[k]), h("td", { class: "ctr" }, on), h("td", null, vi), h("td", null, en));
    });
    return h("section", { class: "card pad tpl-sec" }, h("h3", null, "3. Cột trên tờ phiếu"),
      h("p", { class: "muted small" }, "Thứ tự cột cố định theo mẫu giấy. Stt, Nội dung, Trạng thái luôn có."),
      h("table", { class: "mini" }, h("thead", null, h("tr", null, h("th", null, "Cột"), h("th", null, "Hiển thị"), h("th", null, "Tiêu đề (VN)"), h("th", null, "Tiêu đề (EN)"))), h("tbody", null, rows)));
  }

  // Bang hang muc: sua truc tiep, them / xoa / nhan ban / doi thu tu
  function itemsEditor(d, mark) {
    const box = h("div", { class: "tpl-items" });
    const has = c => (d.cols || []).includes(c);
    const showGroup = () => d.items.some(i => i.group) || has("mat");
    const draw = () => {
      const tb = h("tbody");
      d.items.forEach((it, i) => {
        const cell = (key, attrs) => { const x = h("input", Object.assign({ type: "text" }, attrs || {})); x.value = it[key] === undefined ? "" : it[key];
          x.addEventListener("input", () => { if (x.value === "") delete it[key]; else it[key] = attrs && attrs.type === "number" ? Number(x.value) : x.value; mark(); }); return x; };
        const sel = (key, opts, onch) => { const x = h("select", null, opts.map(o => h("option", { value: o[0] }, o[1]))); x.value = it[key] || ""; x.addEventListener("change", () => { if (x.value) it[key] = x.value; else delete it[key]; mark(); if (onch) onch(); }); return x; };
        const chk = (key, val) => { const x = h("input", { type: "checkbox", checked: it[key] ? true : null }); x.addEventListener("change", () => { if (x.checked) it[key] = val; else delete it[key]; mark(); }); return x; };
        const num = it.t === "num";
        const ta = (key, lbl) => { const x = h("textarea", { rows: "2", maxlength: "400", "aria-label": lbl }); x.value = it[key] || ""; x.addEventListener("input", () => { it[key] = x.value; mark(); }); return x; };
        const refCell = h("td", { class: "refc" },
          it.ref ? h("img", { src: it.ref, alt: "Ảnh tiêu chuẩn", onclick: () => viewer(it.ref) }) : null,
          h("label", { class: "btn btn-sm btn-ghost", title: "Tải ảnh tiêu chuẩn" }, icon("camera"), it.ref ? "Đổi" : "Ảnh",
            h("input", { type: "file", accept: "image/*", class: "vh", onchange: async e => {
              const fl = e.target.files[0]; e.target.value = ""; if (!fl) return;
              try { toast("Đang tải ảnh…"); const r = await api("POST", "api/admin/ref-images", { data: await shrink(fl) }); it.ref = r.ref; mark(); draw(); toast("Đã gắn ảnh tiêu chuẩn"); } catch (x) { toast(x.message, true); }
            } })),
          it.ref ? h("button", { class: "btn btn-sm btn-ghost", type: "button", "aria-label": "Bỏ ảnh", onclick: () => { delete it.ref; mark(); draw(); } }, icon("x")) : null);
        tb.appendChild(h("tr", null,
          h("td", { class: "ctr" }, String(i + 1)),
          showGroup() ? h("td", null, cell("group", { maxlength: "30", placeholder: "BRITTLE…", "aria-label": "Nhóm" })) : null,
          h("td", null, cell("a", { maxlength: "60", "aria-label": "Khu vực" })),
          h("td", null, ta("vi", "Nội dung tiếng Việt")), h("td", null, ta("en", "Nội dung tiếng Anh")),
          h("td", null, sel("t", [["ok", "Đạt / Không đạt"], ["num", "Số đo"]], draw)),
          h("td", null, num ? cell("min", { type: "number", step: "any", "aria-label": "Min" }) : h("span", { class: "muted" }, "—")),
          h("td", null, num ? cell("max", { type: "number", step: "any", "aria-label": "Max" }) : h("span", { class: "muted" }, "—")),
          h("td", null, cell("unit", { maxlength: "12", "aria-label": "Đơn vị" })),
          h("td", null, cell("std", { maxlength: "120", "aria-label": "Tiêu chuẩn" })),
          has("freq") ? h("td", null, sel("freq", [["", "—"], ["S", "Shutdown"], ["Q", "3 tháng"], ["Y", "Hằng năm"]])) : null,
          has("mat") ? h("td", null, cell("mat", { maxlength: "30", "aria-label": "Vật liệu" })) : null,
          has("qty") ? h("td", null, cell("qty", { type: "number", min: "0", "aria-label": "Số lượng" })) : null,
          h("td", { class: "ctr" }, chk("she", true)), h("td", { class: "ctr" }, chk("photo", "req")),
          has("ref") ? refCell : null,
          h("td", null, cell("hint", { maxlength: "200", "aria-label": "Lưu ý", placeholder: "Lưu ý hiển thị" })),
          h("td", { class: "acts" },
            h("button", { class: "btn btn-sm btn-ghost", type: "button", title: "Lên", "aria-label": "Lên", disabled: i === 0 || null, onclick: () => { [d.items[i - 1], d.items[i]] = [d.items[i], d.items[i - 1]]; mark(); draw(); } }, "↑"),
            h("button", { class: "btn btn-sm btn-ghost", type: "button", title: "Xuống", "aria-label": "Xuống", disabled: i === d.items.length - 1 || null, onclick: () => { [d.items[i + 1], d.items[i]] = [d.items[i], d.items[i + 1]]; mark(); draw(); } }, "↓"),
            h("button", { class: "btn btn-sm btn-ghost", type: "button", title: "Nhân bản", "aria-label": "Nhân bản", onclick: () => { const c = JSON.parse(JSON.stringify(it)); delete c.k; d.items.splice(i + 1, 0, c); mark(); draw(); } }, icon("copy")),
            h("button", { class: "btn btn-sm btn-ghost", type: "button", title: "Thêm dòng bên dưới", "aria-label": "Thêm dòng bên dưới", onclick: () => { d.items.splice(i + 1, 0, { a: it.a, t: "ok", vi: "", en: "", group: it.group }); mark(); draw(); } }, icon("plus")),
            h("button", { class: "btn btn-sm btn-ghost danger", type: "button", title: "Xóa", "aria-label": "Xóa hạng mục " + (i + 1), onclick: async () => {
              const v = await dialog({ title: "Xóa hạng mục " + (i + 1) + "?", intro: (it.vi || "") + " — chỉ áp dụng khi ban hành phiên bản mới.", ok: "Xóa", okClass: "btn-danger" });
              if (v) { d.items.splice(i, 1); mark(); draw(); } } }, icon("trash")))));
      });
      fill(box, h("div", { class: "tbl-scroll" }, h("table", { class: "mini tpl-tbl" },
        h("thead", null, h("tr", null, h("th", null, "#"), showGroup() ? h("th", null, "Nhóm") : null, h("th", null, "Khu vực / Thiết bị"), h("th", null, "Nội dung (VN)"), h("th", null, "Nội dung (EN)"),
          h("th", null, "Kiểu"), h("th", null, "Min"), h("th", null, "Max"), h("th", null, "Đơn vị"), h("th", null, "Tiêu chuẩn"), has("freq") ? h("th", null, "Tần suất") : null,
          has("mat") ? h("th", null, "Vật liệu") : null, has("qty") ? h("th", null, "SL") : null, h("th", { title: "Hạng mục An toàn / Môi trường" }, "SHE"), h("th", { title: "Bắt buộc chụp ảnh hiện trạng" }, "Ảnh HT"),
          has("ref") ? h("th", null, "Ảnh tiêu chuẩn") : null, h("th", null, "Lưu ý"), h("th", null, ""))), tb)),
        h("p", null, h("button", { class: "btn btn-sm", type: "button", onclick: () => { const last = d.items[d.items.length - 1] || {}; d.items.push({ a: last.a || "", t: "ok", vi: "", en: "", group: last.group }); mark(); draw(); } }, icon("plus"), "Thêm hạng mục cuối")));
    };
    draw();
    return h("section", { class: "card pad tpl-sec" }, h("h3", null, "4. Hạng mục kiểm tra (" + d.items.length + ")"),
      h("p", { class: "muted small" }, "Khu vực giống nhau liền kề sẽ gộp ô như bản giấy. Số đo có Min/Max thì hệ thống tự chấm Đạt / Không đạt. SHE: không đạt thì người duyệt phải ghi ý kiến. Ảnh HT: bắt buộc chụp ảnh hiện trạng."), box);
  }

  // Bien ban rang: cot co dinh (cong thuc), chi doi ten / don vi / bat buoc + tieu chuan ACN, do am
  function recordEditor(d, mark) {
    d.std = d.std || {};
    const sinp = (k, lbl) => { const x = h("input", { type: "number", step: "any", value: d.std[k] }); x.addEventListener("input", () => { d.std[k] = x.value === "" ? "" : Number(x.value); mark(); }); return h("label", { class: "field" }, h("span", null, lbl), x); };
    const table = (name, title) => h("div", null, h("h4", null, title), h("div", { class: "tbl-scroll" }, h("table", { class: "mini" },
      h("thead", null, h("tr", null, ["Cột", "Tên cột", "Đơn vị", "Bắt buộc", "Ghi chú"].map(t => h("th", null, t)))),
      h("tbody", null, d[name].map(c => {
        const nm = h("input", { type: "text", maxlength: "60", value: c.vi }); nm.addEventListener("input", () => { c.vi = nm.value; mark(); });
        const un = h("input", { type: "text", maxlength: "12", value: c.unit || "", disabled: c.type === "calc" || null }); un.addEventListener("input", () => { c.unit = un.value; mark(); });
        const rq = h("input", { type: "checkbox", checked: c.req ? true : null, disabled: c.type === "calc" || null }); rq.addEventListener("change", () => { c.req = rq.checked; mark(); });
        return h("tr", null, h("td", null, h("code", null, c.k)), h("td", null, nm), h("td", null, un), h("td", { class: "ctr" }, rq),
          h("td", { class: "muted small" }, c.type === "calc" ? "Tự tính " + (c.formula || "") : { num: "Số", text: "Chữ", hhmm: "hh:mm", yn: "Y/N" }[c.type] || ""));
      })))));
    return h("section", { class: "card pad tpl-sec" }, h("h3", null, "3. Bảng biên bản rang"),
      h("p", { class: "muted small" }, "Cấu trúc cột cố định vì có công thức (GC weight, Roasting Loss, ACN / Moisture trung bình, tổng). Sửa được tên cột, đơn vị, bắt buộc và tiêu chuẩn."),
      h("div", { class: "tpl-grid" }, sinp("acnTarget", "ACN chuẩn"), sinp("acnTol", "Dung sai ACN (±)"), sinp("moistMax", "Độ ẩm tối đa (%)")),
      table("batchCols", "Bảng mẻ rang"), table("qualityCols", "Bảng kiểm tra chất lượng"));
  }

  // Bieu mau dang bang co cong thuc: chi sua ten cot / don vi / bat buoc, ten o tong, ten o nhap rieng (cong thuc co dinh)
  function gridEditor(d, mark) {
    const txt = (o, k, w) => { const x = h("input", { type: "text", maxlength: w || "60", value: o[k] || "" }); x.addEventListener("input", () => { o[k] = x.value; mark(); }); return x; };
    const colTable = t => h("div", null, h("h4", null, "Bảng: " + t.key), h("div", { class: "tbl-scroll" }, h("table", { class: "mini" },
      h("thead", null, h("tr", null, ["Cột", "Tên cột", "Đơn vị", "Bắt buộc", "Tiêu chuẩn min – max", "Ghi chú"].map(x => h("th", null, x)))),
      h("tbody", null, t.cols.map(c => {
        const rq = h("input", { type: "checkbox", checked: c.req ? true : null, disabled: c.type === "calc" || c.type === "chk" || null }); rq.addEventListener("change", () => { c.req = rq.checked; mark(); });
        const limIn = k => { const x = h("input", { type: "text", inputmode: "decimal", class: "num-s", placeholder: k, "aria-label": k + " " + c.vi, value: c.lim && c.lim[k] !== undefined ? String(c.lim[k]) : "" });
          x.addEventListener("input", () => { c.lim = Object.assign({}, c.lim || {}); const v = x.value.trim().replace(",", "."); if (v === "") delete c.lim[k]; else c.lim[k] = v; mark(); }); return x; };
        return h("tr", null, h("td", null, h("code", null, c.k)), h("td", null, txt(c, "vi")), h("td", null, c.type === "calc" ? "" : txt(c, "unit", "12")), h("td", { class: "ctr" }, rq),
          h("td", { class: "nowrap" }, c.type === "num" || c.type === "cfu" ? [limIn("min"), " – ", limIn("max")] : ""),
          h("td", { class: "muted small" }, c.type === "calc" ? "Tự tính " + (c.formula || "") : c.lim ? "Tiêu chuẩn: " + [c.lim.min !== undefined ? "≥ " + c.lim.min : "", c.lim.max !== undefined ? "≤ " + c.lim.max : "", c.lim.lt !== undefined ? "< " + c.lim.lt : ""].filter(Boolean).join(", ") : { num: "Số", text: "Chữ", hhmm: "hh:mm", date: "dd/mm/yyyy", yn: "Y/N", chk: "Tick" }[c.type] || ""));
      })))));
    const list = (arr, title) => arr && arr.length ? h("div", null, h("h4", null, title), h("table", { class: "mini" }, h("thead", null, h("tr", null, ["Mã", "Tên hiển thị", "Ghi chú"].map(x => h("th", null, x)))),
      h("tbody", null, arr.map(o => h("tr", null, h("td", null, h("code", null, o.k)), h("td", null, txt(o, "vi")), h("td", { class: "muted small" }, o.formula || o.expr ? "Tự tính " + (o.formula || o.expr) : ""))))) ) : null;
    return h("section", { class: "card pad tpl-sec" }, h("h3", null, "3. Bảng ghi chép"),
      h("p", { class: "muted small" }, "Cấu trúc cột và công thức cố định (Roasting Loss, Oil Quantity, các ô tổng...). Sửa được tên cột, đơn vị, bắt buộc, tiêu chuẩn min – max của cột số và tên các ô tổng. Cần đổi cấu trúc hoặc công thức: liên hệ quản trị hệ thống."),
      d.tables.map(colTable), list(d.totals, "Các ô tổng"), list(d.fields, "Ô nhập riêng"));
  }

  // Xem truoc: ve to phieu tu noi dung dang sua (hoac 1 phien ban cu)
  async function tplPreview(code, version) {
    let form, label;
    try {
      if (version) { form = (await api("GET", "api/admin/templates/" + encodeURIComponent(code) + "/v/" + version)).form; label = "v" + version; }
      else {
        const E = S.tplEdit && S.tplEdit[code];
        if (E) { form = Object.assign({}, E.active, JSON.parse(JSON.stringify(E.data)), { code: E.active.code, short: E.active.short, kind: E.active.kind }); label = "bản đang sửa (chưa ban hành)"; }
        else { const r = await api("GET", "api/admin/templates/" + encodeURIComponent(code)); form = r.draft || r.active; label = r.draft ? "bản nháp" : "v" + r.active.version; }
        if (form.items) { const cnt = {}; for (const it of form.items) { const g = it.group || ""; cnt[g] = (cnt[g] || 0) + 1; it.no = String(cnt[g]); if (!it.k) it.k = "p" + Math.random().toString(36).slice(2, 8); } }
      }
    } catch (e) { return setMain(tabbar("admin"), h("div", { class: "alert alert-bad" }, e.message)); }
    D = newDoc(form);
    Object.assign(D, { edit: false, preview: { back: "#/admin/tpl/" + encodeURIComponent(code), label }, perms: {} });
    redrawDoc();
  }

  /* ---------- Phan quyen ---------- */
  /* ---------- NGUOI DUNG (11/11/2026, tinh gon) ----------
     1) Giam sat theo khu: moi khu 1 dong, chon / go nguoi giam sat ngay tai dong.
     2) Nguoi dung: vai (Technician / Khong lap phieu / Chi xem), Khu lap phieu, Khu giam sat, Chan - doi la tu luu (POST /__pp/set).
     3) Nang cao (gap): ma tran quyen. Danh sach nguoi dung ke thua trang Home (PortalPerms.homeList) + nguoi da mo tab (/__pp/users). */
  const UROLE = { input: "Technician", approve: "Không lập phiếu", viewer: "Chỉ xem" };
  const LEVEL = { manage: "Quản lý tab", edit: "Sửa", view: "Xem" };
  /* 18/11/2026 (audit): Manager duyet nang version bieu mau (ban hanh). Trong = Truong phong (vai head tren cong). */
  async function mgrCard(box) {
    let r; try { r = await api("GET", "api/tpl-review"); } catch (e) { return fill(box, h("p", { class: "muted" }, e.message)); }
    let list = (r.managers || []).slice();
    const inp = h("input", { type: "text", placeholder: "Tên đăng nhập (vd binh.dang)", "aria-label": "Thêm Manager", maxlength: "80" });
    const save = async () => { try { const x = await api("PUT", "api/admin/tpl-managers", { users: list }); list = x.managers.slice(); toast("Đã lưu Manager duyệt biểu mẫu"); paint(); } catch (e) { toast(e.message, true); } };
    const paint = () => fill(box, h("h3", { class: "card-h" }, "Manager duyệt biểu mẫu (nâng version)"),
      h("p", { class: "muted small" }, "Admin soạn bản nháp → Gửi duyệt → Manager (khác người gửi) Duyệt & ban hành. Ngày hiệu lực = ngày Manager duyệt. ",
        list.length ? "" : "Chưa chọn ai: mặc định Trưởng phòng (vai trò head trên cổng)."),
      h("div", { class: "um-chips" }, list.map(u => h("span", { class: "chip" }, u, h("button", { type: "button", class: "chip-x", "aria-label": "Bỏ " + u, onclick: () => { list = list.filter(x => x !== u); save(); } }, "×"))),
        inp, h("button", { class: "btn btn-sm", type: "button", onclick: () => { const v = inp.value.trim().toLowerCase(); if (!v) return; if (!list.includes(v)) list.push(v); inp.value = ""; save(); } }, icon("plus"), "Thêm")));
    paint();
  }
  async function usersPage() {
    const supBox = h("section", { class: "card um" }), userBox = h("section", { class: "card um mt" }), mgrBox = h("section", { class: "card um mt pad" });
    const matBox = h("div"), adv = h("details", { class: "card um mt um-adv" }, h("summary", null, "Nâng cao: ma trận quyền theo vai trò"), matBox);
    setMain(tabbar("users"),
      h("p", { class: "muted um-intro" }, "Người có quyền ", h("b", null, "Sửa"), " trên cổng tự là ", h("b", null, "Technician"), " (lập phiếu mọi khu). ",
        "Chỉ cần chọn ", h("b", null, "Giám sát cho từng khu"), " ở bảng dưới. Quyền vào tab (Xem / Sửa / Quản lý tab) cấp trên trang chủ; Quản lý tab là Admin, duyệt thay được mọi khu."),
      supBox, mgrBox, userBox, adv);
    mgrCard(mgrBox);
    adv.addEventListener("toggle", () => { if (adv.open && !matBox.firstChild) renderMatrix(matBox); }, { once: false });
    fill(supBox, h("p", { class: "loading" }, "Đang tải người dùng…"));
    const U = { rows: [], q: "", all: false, homeErr: "", open: new Set() };   // open: dong dang mo chon Khu lap phieu
    const G = S.groups || [], gName = id => (G.find(g => g.id === id) || {}).vi || id;
    try {
      const [conf, sg, home] = await Promise.all([api("GET", "__pp/users"), api("GET", "api/signers").catch(() => ({ signers: [] })), window.PortalPerms ? PortalPerms.homeList({}).catch(e => ({ error: e.message })) : { error: "thiếu portal-perms-ui.js" }]);
      const map = new Map(conf.users.map(u => [u.username, Object.assign({}, u, { inHome: false })]));
      (home.users || []).forEach(x => { const o = map.get(x.username) || { username: x.username, name: "", perm: null };
        map.set(x.username, Object.assign(o, { name: x.name || o.name, dept: x.deptName, level: x.level || o.level, inHome: true })); });
      U.homeErr = home.error || "";
      U.sigs = new Map((sg.signers || []).map(x => [x.username, x]));
      U.rows = [...map.values()].map(u => {
        const p = u.perm || {}, sc = p.scope || {};
        return Object.assign(u, { st: { role: ["input", "approve", "viewer"].includes(p.role) ? p.role : "input", groups: Array.isArray(sc.groups) && sc.groups.length ? sc.groups : null,
          sup: Array.isArray(sc.sup) ? sc.sup : [], blocked: !!p.blocked, note: p.note || "" } });
      }).sort((a, b) => (a.name || a.username).localeCompare(b.name || b.username, "vi"));
    } catch (e) { return fill(supBox, h("div", { class: "alert alert-bad" }, "Không tải được danh sách người dùng: " + e.message)); }
    const editable = u => u.level === "edit";                                  // chi nguoi co quyen Sua tren cong moi gan vai / khu
    const isMe = u => S.me && String(S.me.user || "").toLowerCase() === u.username;
    async function save(u, patch) {
      const prev = JSON.parse(JSON.stringify(u.st));
      Object.assign(u.st, patch);
      try {
        await api("POST", "__pp/set", { username: u.username, role: u.st.role, scope: { groups: u.st.groups, sup: u.st.sup }, extra: {}, blocked: u.st.blocked, note: u.st.note });
        u.perm = { role: u.st.role, scope: { groups: u.st.groups, sup: u.st.sup }, blocked: u.st.blocked };
        toast("Đã lưu: " + (u.name || u.username));
        try { S.sups = (await api("GET", "api/supervisors")).groups; } catch (e) { /* bo qua */ }
      } catch (e) { u.st = prev; toast("Không lưu được: " + e.message, true); }
      paint();
    }
    // Chip khu bat / tat (dung cho Khu lap phieu va Khu giam sat)
    const chips = (on, onToggle, dis) => h("span", { class: "um-chips" }, G.map(g => h("button", { type: "button", class: "um-chip" + (on(g.id) ? " on" : ""),
      "aria-pressed": String(on(g.id)), disabled: dis || null, onclick: () => onToggle(g.id) }, g.vi)));
    function paintSup() {
      const cand = U.rows.filter(u => editable(u) && !u.st.blocked && u.st.role !== "viewer");
      fill(supBox, h("h2", null, "Giám sát theo khu"),
        h("p", { class: "muted small" }, "Giám sát duyệt / trả lại / sửa sau duyệt phiếu của khu. Một khu có thể nhiều người; một người có thể giám sát nhiều khu và vẫn lập phiếu được."),
        h("div", { class: "um-sup" }, G.map(g => {
          const sv = U.rows.filter(u => editable(u) && !u.st.blocked && u.st.role !== "viewer" && u.st.sup.includes(g.id));
          const add = h("select", { class: "um-add", "aria-label": "Thêm giám sát cho " + g.vi,
            onchange: e => { const u = U.rows.find(x => x.username === e.target.value); if (u) save(u, { sup: u.st.sup.concat(g.id) }); } },
            h("option", { value: "" }, "+ Thêm giám sát…"), cand.filter(u => !u.st.sup.includes(g.id)).map(u => h("option", { value: u.username }, (u.name || u.username) + (u.dept ? " · " + u.dept : ""))));
          return h("div", { class: "um-sup-row" + (sv.length ? "" : " empty") },
            h("div", { class: "um-khu" }, h("b", null, g.vi), h("small", null, g.en || "")),
            h("div", { class: "um-people" }, sv.length ? sv.map(u => h("span", { class: "um-person" }, u.name || u.username,
              h("button", { type: "button", class: "um-x", title: "Gỡ " + (u.name || u.username) + " khỏi giám sát " + g.vi, "aria-label": "Gỡ " + (u.name || u.username) + " khỏi giám sát " + g.vi,
                onclick: () => save(u, { sup: u.st.sup.filter(x => x !== g.id) }) }, "×")))
              : h("span", { class: "um-none" }, "Chưa có giám sát — Admin duyệt thay"), add));
        })));
    }
    function paintUsers() {
      const q = U.q.trim().toLowerCase();
      const list = U.rows.filter(u => (U.all || u.level || u.perm || !u.inHome) && (!q || (u.username + " " + (u.name || "") + " " + (u.dept || "")).toLowerCase().includes(q)));
      const row = u => {
        const fixed = u.level === "manage" ? "Admin · toàn quyền" : u.level === "view" ? "Chỉ xem (theo cổng)" : !u.level ? "Chưa có quyền vào tab" : "";
        const st = u.st, tech = st.role === "input";
        const role = fixed ? h("span", { class: "muted" }, fixed) : h("select", { "aria-label": "Vai của " + (u.name || u.username), onchange: e => save(u, { role: e.target.value }) },
          Object.entries(UROLE).map(([k, v]) => h("option", { value: k, selected: st.role === k || null }, v)));
        // Khu lap phieu: mac dinh "Moi khu" + nut Gioi han (mo chip); da gioi han thi hien chip + nut ve Moi khu
        const lap = fixed || !tech ? h("span", { class: "muted" }, "—")
          : !st.groups && !U.open.has(u.username) ? h("span", { class: "um-lap" }, "Mọi khu ", h("button", { type: "button", class: "btn-link", onclick: () => { U.open.add(u.username); paintUsers(); } }, "Giới hạn…"))
          : h("span", { class: "um-lap" }, chips(id => !st.groups || st.groups.includes(id), id => {
              const cur = st.groups || G.map(g => g.id), next = cur.includes(id) ? cur.filter(x => x !== id) : cur.concat(id);
              if (!next.length) return toast("Chọn ít nhất 1 khu lập phiếu, hoặc đổi vai sang \"Không lập phiếu\".", true);
              save(u, { groups: next.length === G.length ? null : next });
            }), h("button", { type: "button", class: "btn-link", onclick: () => { U.open.delete(u.username); if (st.groups) save(u, { groups: null }); else paintUsers(); } }, "Mọi khu"));
        // Khu giam sat: chi doc - sua o bang "Giam sat theo khu" phia tren (1 noi sua duy nhat)
        const gs = fixed || st.role === "viewer" ? h("span", { class: "muted" }, "—")
          : st.sup.length ? h("span", { class: "um-suptxt" }, st.sup.map(gName).join(", ")) : h("span", { class: "muted" }, "—");
        const sgr = U.sigs.get(u.username), sigCell = u.level ? h("span", { class: "um-sig" },
          sigThumb(sgr), h("button", { type: "button", class: "btn btn-sm", title: "Vẽ / tải ảnh chữ ký", onclick: () => sigDialog(u.username, u.name || u.username, sgr, x => { U.sigs.set(u.username, Object.assign({ username: u.username }, x)); paintUsers(); }) }, icon("pen"), sgr && (sgr.sig_id || sgr.use_rca) ? "Sửa" : "Thêm"))
          : h("span", { class: "muted" }, "—");
        return h("tr", { class: st.blocked ? "um-blk" : null },
          h("td", null, h("b", null, u.name || u.username), isMe(u) ? h("span", { class: "muted small" }, " (bạn)") : null,
            h("div", { class: "muted small" }, u.username + (u.dept ? " · " + u.dept : "") + (u.inHome ? "" : " · không có trong trang Home"))),
          h("td", { "data-l": "Quyền cổng" }, LEVEL[u.level] || "—"), h("td", { "data-l": "Vai" }, role),
          h("td", { "data-l": "Khu lập phiếu" }, lap), h("td", { "data-l": "Khu giám sát" }, gs), h("td", { "data-l": "Chữ ký" }, sigCell),
          h("td", { class: "c", "data-l": "Chặn" }, fixed === "Admin · toàn quyền" || isMe(u) ? null
            : h("input", { type: "checkbox", checked: st.blocked || null, title: "Chặn vào tab QA Form", "aria-label": "Chặn " + (u.name || u.username),
              onchange: e => save(u, { blocked: e.target.checked }) })));
      };
      const search = h("input", { type: "search", class: "um-q", placeholder: "Tìm tên / tên đăng nhập / phòng", value: U.q,
        oninput: e => { U.q = e.target.value; const pos = e.target.selectionStart; paintUsers(); const n = userBox.querySelector(".um-q"); n.focus(); n.setSelectionRange(pos, pos); } });
      fill(userBox, h("h2", null, "Người dùng"),
        h("p", { class: "muted small" }, "Đổi là tự lưu (người đó tải lại trang để thấy). ", h("b", null, "Khu lập phiếu"), ": mặc định mọi khu, bấm Giới hạn… nếu Technician chỉ làm một số khu. ",
          h("b", null, "Khu giám sát"), " sửa ở bảng Giám sát theo khu phía trên. ", h("b", null, "Chữ ký"),
          ": in lên dòng ký khi người đó gửi duyệt / phê duyệt (mỗi người cũng tự cập nhật được ở nút ✍ trên đầu trang)."),
        U.homeErr ? h("div", { class: "alert alert-warn" }, "Không đọc được danh sách trang Home (" + U.homeErr + ") — đang hiện người đã mở tab / đã phân quyền.") : null,
        h("div", { class: "um-bar" }, search, h("button", { type: "button", class: "btn btn-sm", title: "Chép chữ ký trong Nhóm ký của RCA (ưu tiên) hoặc V&V Plan cho mọi người chưa có chữ ký ở QA Form",
            onclick: async e => { const bt = e.currentTarget; bt.disabled = true;
              try { const x = await api("POST", "api/signers/import");
                const sg = await api("GET", "api/signers"); U.sigs = new Map((sg.signers || []).map(y => [y.username, y]));
                toast(x.copied ? "Đã lấy " + x.copied + " chữ ký: " + x.done.join(", ") : "Không còn ai có chữ ký bên RCA / V&V mà chưa có ở QA Form (RCA: " + x.sources.rca + ", V&V: " + x.sources.vv + " người có chữ ký).");
                paintUsers(); }
              catch (er) { toast(er.message, true); bt.disabled = false; } } }, "📥 Lấy chữ ký từ RCA / V&V cho người chưa có"),
          h("label", { class: "chk-inline" }, h("input", { type: "checkbox", checked: U.all || null, onchange: e => { U.all = e.target.checked; paintUsers(); } }),
          " Hiện cả tài khoản chưa có quyền vào tab")),
        h("div", { class: "tbl-wrap" }, h("table", { class: "perm-matrix um-tbl" },
          h("thead", null, h("tr", null, ["Người dùng", "Quyền cổng", "Vai", "Khu lập phiếu", "Khu giám sát", "Chữ ký", "Chặn"].map(t => h("th", { scope: "col", class: t === "Chặn" ? "c" : null }, t)))),
          h("tbody", null, list.length ? list.map(row) : h("tr", null, h("td", { colspan: "7", class: "muted" }, "Không có người dùng"))))));
    }
    const paint = () => { paintSup(); paintUsers(); };
    paint();
  }
  /* ---------- Chu ky (11/11/2026) ----------
     Anh rieng (ve tren khung hoac tai anh PNG/JPG, tu thu nho ~ 600 x 200) hoac dung chung chu ky trong Nhom ky cua app RCA.
     Gui duyet / phe duyet chup lai chu ky hien hanh -> phieu da ky khong doi khi doi chu ky sau nay. */
  const sigThumb = sg => sg && sg.use_rca ? h("span", { class: "badge b-info", title: "Dùng chung chữ ký trong Nhóm ký của RCA" }, "🔗 RCA")
    : sg && sg.sig_id ? h("img", { class: "sig-thumb", src: "api/sig/" + sg.sig_id, alt: "Chữ ký" }) : h("span", { class: "muted small" }, "Chưa có");
  function shrinkSig(src) {                                  // anh / canvas -> PNG toi da 600 x 200, giu ty le
    return new Promise((ok, bad) => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 600 / im.width, 200 / im.height), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/png")); }; im.onerror = () => bad(new Error("Không đọc được ảnh")); im.src = src; });
  }
  function sigDialog(username, name, cur, onSaved) {
    if (document.querySelector(".modal.sigdlg")) return;
    cur = cur || {};
    let img = null, removed = false, drawn = false, from = "";
    const pad = h("canvas", { class: "sig-pad", width: "560", height: "180", "aria-label": "Khung ký: dùng chuột, bút hoặc ngón tay" });
    const ctx = pad.getContext("2d"); ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0b1f4d";
    let down = false;
    const pt = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    pad.addEventListener("pointerdown", e => { down = true; pad.setPointerCapture(e.pointerId); const [x, y] = pt(e); ctx.beginPath(); ctx.moveTo(x, y); e.preventDefault(); });
    pad.addEventListener("pointermove", e => { if (!down) return; const [x, y] = pt(e); ctx.lineTo(x, y); ctx.stroke(); drawn = true; removed = false; img = null; prevBox(); });
    pad.addEventListener("pointerup", () => { down = false; });
    const prev = h("div", { class: "sig-prev" });
    const prevBox = () => fill(prev, img ? [h("img", { src: img, alt: "Chữ ký mới" }), from ? h("span", { class: "muted small" }, " — lấy từ " + (from === "rca" ? "RCA" : "V&V Plan") + ", bấm Lưu để dùng") : null] : drawn ? h("span", { class: "muted small" }, "Đang dùng chữ ký vừa vẽ ở khung dưới")
      : removed ? h("span", { class: "muted small" }, "Sẽ xoá ảnh chữ ký") : cur.sig_id ? h("img", { src: "api/sig/" + cur.sig_id, alt: "Chữ ký hiện tại" }) : h("span", { class: "muted small" }, "Chưa có ảnh chữ ký"));
    prevBox();
    const file = h("input", { type: "file", accept: "image/png,image/jpeg", hidden: true, onchange: async e => {
      const fl = e.target.files[0]; if (!fl) return;
      const rd = new FileReader(); rd.onload = async () => { try { img = await shrinkSig(rd.result); from = ""; drawn = false; removed = false; ctx.clearRect(0, 0, pad.width, pad.height); prevBox(); } catch (x) { toast(x.message, true); } }; rd.readAsDataURL(fl); } });
    const rcaChk = h("input", { type: "checkbox", checked: cur.use_rca || null, onchange: () => { own.hidden = rcaChk.checked; rcaPrev(); } });
    const rcaBox = h("div", { class: "sig-rca" });
    const rcaPrev = () => fill(rcaBox, rcaChk.checked ? h("img", { src: "api/rca-sig/" + encodeURIComponent(username) + "?t=" + Date.now(), alt: "Chữ ký bên RCA",
      onerror: e => { e.target.replaceWith(h("span", { class: "warn small" }, "Tài khoản này chưa có chữ ký trong Nhóm ký của RCA (hoặc không đọc được RCA).")); } }) : null);
    const pos = h("input", { type: "text", maxlength: "80", value: cur.position || "", placeholder: "vd QA Supervisor, Lab Technician" });
    const pull = app => async () => {                         // chep chu ky dang co ben RCA / V&V Plan cua chinh tai khoan nay
      try {
        const r = await fetch("api/ext-sig/" + encodeURIComponent(username) + "?app=" + app, { credentials: "same-origin", cache: "no-store" });
        if (!r.ok) { let j = null; try { j = await r.json(); } catch (e) { /* */ } throw new Error((j && j.error) || "Không lấy được chữ ký (" + r.status + ")"); }
        const blob = await r.blob();
        img = await shrinkSig(await new Promise((ok, bad) => { const rd = new FileReader(); rd.onload = () => ok(rd.result); rd.onerror = bad; rd.readAsDataURL(blob); }));
        from = app; drawn = false; removed = false; ctx.clearRect(0, 0, pad.width, pad.height); prevBox();
      } catch (e) { toast(e.message, true); }
    };
    const own = h("div", null, h("div", { class: "toolbar" }, h("label", { class: "btn btn-sm" }, "📁 Tải ảnh (PNG / JPG)", file),
        h("button", { type: "button", class: "btn btn-sm", title: "Chép chữ ký trong Nhóm ký của app RCA về QA Form", onclick: pull("rca") }, "📥 Lấy từ RCA"),
        h("button", { type: "button", class: "btn btn-sm", title: "Chép chữ ký trong Nhóm ký của app V&V Plan về QA Form", onclick: pull("vv") }, "📥 Lấy từ V&V"),
        h("button", { type: "button", class: "btn btn-sm", onclick: () => { ctx.clearRect(0, 0, pad.width, pad.height); drawn = false; prevBox(); } }, icon("undo"), "Xoá khung ký"),
        cur.sig_id ? h("button", { type: "button", class: "btn btn-sm btn-danger-o", onclick: () => { removed = true; img = null; drawn = false; ctx.clearRect(0, 0, pad.width, pad.height); prevBox(); } }, icon("trash"), "Xoá ảnh chữ ký") : null),
      pad, h("p", { class: "muted small" }, "Ký trực tiếp vào khung (chuột / bút / ngón tay), tải ảnh nền trắng, hoặc lấy chữ ký đã có bên RCA / V&V Plan (chép thành bản riêng của QA Form)."));
    own.hidden = !!cur.use_rca;
    const close = () => { md.remove(); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    const save = async () => {
      const body = { position: pos.value, useRca: rcaChk.checked };
      if (!rcaChk.checked) { if (drawn) body.img = await shrinkSig(pad.toDataURL("image/png")); else if (img) { body.img = img; if (from) body.from = from; } else if (removed) body.remove = true; }
      try { const x = await api("PUT", "api/signers/" + encodeURIComponent(username), body); toast("Đã lưu chữ ký: " + name); close(); if (onSaved) onSaved(x); }
      catch (e) { toast(e.message, true); }
    };
    const md = h("div", { class: "modal sigdlg", onclick: e => { if (e.target === md) close(); } },
      h("div", { class: "dlg", role: "dialog", "aria-modal": "true", "aria-labelledby": "sigT" },
        h("header", null, h("h2", { id: "sigT" }, "Chữ ký — " + name),
          h("p", { class: "muted small" }, "In lên dòng ký của phiếu khi gửi duyệt (Người thực hiện) và khi phê duyệt (Người kiểm tra). Đổi chữ ký không làm đổi phiếu đã ký.")),
        h("div", { class: "body" },
          h("label", { class: "sig-f" }, h("b", null, "Chức vụ"), pos),
          h("b", null, "Chữ ký hiện tại / mới"), prev,
          h("label", { class: "chk-inline" }, rcaChk, " 🔗 Dùng chung chữ ký trong Nhóm ký của app RCA (đổi bên RCA thì tự dùng chữ ký mới)"), rcaBox, own),
        h("footer", null, h("button", { class: "btn", type: "button", onclick: close }, "Đóng"), h("button", { class: "btn btn-primary", type: "button", onclick: save }, icon("save"), "Lưu"))));
    document.body.appendChild(md); document.addEventListener("keydown", esc); rcaPrev();
  }
  // Ma tran quyen (Nang cao): cot Technician (tren Khu lap phieu) · Giam sat (tren Khu giam sat) · Chi xem
  async function renderMatrix(box) {
    fill(box, h("p", { class: "loading" }, "Đang tải ma trận quyền…"));
    let r; try { r = await api("GET", "api/admin/perms"); } catch (e) { return fill(box, h("div", { class: "alert alert-bad" }, e.message)); }
    let M = JSON.parse(JSON.stringify(r.matrix));
    const msg = h("span", { class: "muted small", role: "status" });
    const fixed = (role, k) => role === "viewer" && !r.viewerKeys.includes(k);
    const body = h("tbody");
    const paint = () => fill(body, r.keys.map(k => h("tr", null, h("th", { scope: "row" }, k.label),
      r.roles.map(ro => h("td", { class: "c" }, fixed(ro.key, k.k) ? h("span", { class: "muted", title: "Chỉ xem không ghi được dữ liệu" }, "—")
        : h("input", { type: "checkbox", "aria-label": ro.label + " — " + k.label, checked: M[ro.key][k.k] ? true : null, onchange: e => { M[ro.key][k.k] = e.target.checked; } }))),
      h("td", { class: "c" }, "✔"))));
    paint();
    fill(box, h("p", { class: "muted small" }, "Mặc định đã đúng cho phòng Lab — chỉ đổi khi cần. Cột Technician áp dụng trên Khu lập phiếu, cột Giám sát trên Khu giám sát. ",
        "Chỉ Admin: hủy / xóa phiếu đã hủy, mở lại phiếu đã duyệt, sửa template, người dùng. Không ai tự duyệt phiếu do mình lập hoặc gửi."),
      h("div", { class: "tbl-wrap" }, h("table", { class: "perm-matrix" },
        h("thead", null, h("tr", null, h("th", { scope: "col" }, "Quyền"), r.roles.map(ro => h("th", { scope: "col", class: "c" }, ro.label)), h("th", { scope: "col", class: "c" }, "Admin"))), body)),
      h("div", { class: "toolbar mt" },
        h("button", { class: "btn btn-primary btn-sm", type: "button", onclick: async () => {
          try { const x = await api("PUT", "api/admin/perms", { matrix: M }); M = JSON.parse(JSON.stringify(x.matrix)); r.matrix = x.matrix; paint();
            msg.textContent = x.changed ? "Đã lưu " + x.changed + " thay đổi." : "Không có thay đổi."; toast("Đã lưu ma trận quyền"); }
          catch (e) { toast(e.message, true); } } }, icon("save"), "Lưu ma trận"),
        h("button", { class: "btn btn-sm", type: "button", onclick: () => { M = JSON.parse(JSON.stringify(r.defaults)); paint(); msg.textContent = "Đã đưa về mặc định — bấm Lưu để áp dụng."; } }, icon("undo"), "Về mặc định"),
        msg));
  }

  /* 18/11/2026 (audit): tan suat tung bieu mau -> bao "Thieu ho so" khi ky da qua ma chua du phieu (Cho duyet / Da duyet) */
  async function freqPage() {
    setMain(tabbar("admin"), subnav("freq"), h("p", { class: "loading" }, "Đang tải…"));
    let r; try { r = await api("GET", "api/admin/freq"); } catch (e) { return setMain(tabbar("admin"), subnav("freq"), h("div", { class: "alert alert-bad" }, e.message)); }
    const TY = [["none", "Không theo dõi"], ["day", "Hằng ngày"], ["week", "Hằng tuần (T2–CN)"], ["month", "Hằng tháng"], ["event", "Theo sự kiện / lô (không báo)"]];
    const conf = {}; r.rows.forEach(x => { conf[x.code] = Object.assign({ type: "none", min: 1 }, x.conf || {}); });
    const msg = h("span", { class: "muted small", "aria-live": "polite" });
    const G = S.groups || [];
    const rowOf = x => {
      const c = conf[x.code];
      const ty = h("select", { "aria-label": "Tần suất " + x.short, onchange: e => { c.type = e.target.value; mn.disabled = st.disabled = !["day", "week", "month"].includes(c.type); } }, TY.map(o => h("option", { value: o[0] }, o[1])));
      ty.value = c.type;
      const mn = h("input", { type: "number", min: "1", max: "50", value: String(c.min || 1), class: "num-s", "aria-label": "Số tối thiểu " + x.short, oninput: e => { c.min = Number(e.target.value) || 1; } });
      const st = h("input", { type: "date", value: c.start || "", "aria-label": "Theo dõi từ ngày " + x.short, onchange: e => { c.start = e.target.value; } });
      mn.disabled = st.disabled = !["day", "week", "month"].includes(c.type);
      const sug = x.suggest && x.suggest.type !== "none" && !x.conf ? h("button", { class: "btn btn-ghost btn-sm", type: "button", title: "Áp gợi ý theo chữ Tần suất trên bản giấy",
        onclick: () => { c.type = x.suggest.type; c.min = x.suggest.min; ty.value = c.type; mn.value = String(c.min); mn.disabled = st.disabled = !["day", "week", "month"].includes(c.type); } }, "Gợi ý: " + (TY.find(o => o[0] === x.suggest.type) || [])[1] + (x.suggest.min > 1 ? " ≥" + x.suggest.min : "")) : null;
      return h("tr", null, h("td", { "data-l": "Biểu mẫu" }, h("b", null, x.short), h("span", { class: "en" }, x.vi)), h("td", { "data-l": "Khu" }, (G.find(g => g.id === x.group) || {}).vi || x.group),
        h("td", { "data-l": "Bản giấy ghi" }, x.paper || "—", sug), h("td", { "data-l": "Tần suất" }, ty), h("td", { "data-l": "Tối thiểu / kỳ" }, mn), h("td", { "data-l": "Theo dõi từ" }, st));
    };
    const st = S.freqF = S.freqF || { sort: null, dir: "asc", cf: {} };
    const tyName = k => (TY.find(o => o[0] === k) || [k, k])[1];
    const isOn = x => ["day", "week", "month"].includes(conf[x.code].type);
    const cols = [
      { k: "form", label: "Biểu mẫu", get: x => x.short + " · " + x.vi, sort: x => x.short },
      { k: "group", label: "Khu", get: x => (G.find(g => g.id === x.group) || {}).vi || x.group },
      { k: "paper", label: "Bản giấy ghi", get: x => x.paper || "—" },
      { k: "type", label: "Tần suất", get: x => tyName(conf[x.code].type), sort: x => TY.findIndex(o => o[0] === conf[x.code].type) },
      { k: "min", label: "Tối thiểu / kỳ", get: x => (isOn(x) ? String(conf[x.code].min || 1) : "—"), sort: x => (isOn(x) ? Number(conf[x.code].min || 1) : ""), kind: "num" },
      { k: "start", label: "Theo dõi từ", get: x => (isOn(x) && conf[x.code].start ? fmtD(conf[x.code].start) : "—"), sort: x => (isOn(x) ? conf[x.code].start || "" : ""), kind: "date" }];
    const tb = h("tbody"), thr = h("tr"), barBox = h("div");
    const paint = () => {
      const rows = colFilter(r.rows, cols, st);
      fill(thr, cols.map(c => colHead(c, r.rows, cols, st, paint)));
      fill(barBox, colFiltBar(st, rows.length, r.rows.length, paint));
      fill(tb, rows.length ? rows.map(rowOf) : h("tr", null, h("td", { colspan: "6", class: "empty" }, "Không có biểu mẫu nào khớp bộ lọc.")));
    };
    paint();
    setMain(tabbar("admin"), subnav("freq"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Tần suất biểu mẫu"),
        h("p", { class: "muted" }, "Đặt tần suất cho từng biểu mẫu. Khi một kỳ đã qua (ngày: đến hôm qua; tuần T2–CN; tháng) mà số lần ghi < tối thiểu, Technician và Giám sát khu thấy cảnh báo ⚠ Thiếu hồ sơ. ",
          "Đếm theo ngày ghi trong phiếu (sổ theo dõi nhiều ngày: mỗi dòng có ngày = 1 lần), chỉ phiếu Chờ duyệt / Đã duyệt. “Mỗi ca” = Hằng ngày, tối thiểu 3. Bấm tiêu đề cột để lọc / sắp xếp (lọc theo giá trị đang chọn, kể cả chưa lưu)."))),
      barBox, h("section", { class: "card" }, h("div", { class: "tbl-scroll" }, h("table", { class: "list freq-t cf-tbl" }, h("thead", null, thr), tb))));
    bar().replaceChildren(h("div", { class: "actionbar" }, h("div", { class: "wrap" }, msg, h("span", { class: "sp" }),
      h("button", { class: "btn btn-primary", type: "button", onclick: async () => {
        try { const x = await api("PUT", "api/admin/freq", { conf }); msg.textContent = x.changed ? "Đã lưu " + x.changed + " thay đổi." : "Không có thay đổi."; toast("Đã lưu tần suất"); refreshKpi(); }
        catch (e) { toast(e.message, true); } } }, icon("save"), "Lưu tần suất"))));
  }
  /* 29/11/2026: DANH MUC CHON - Admin sua lua chon cua cac cot chon (vd F033 Sampling point) khong can sua template */
  async function optsPage() {
    setMain(tabbar("admin"), subnav("opts"), h("p", { class: "loading" }, "Đang tải…"));
    let L; try { L = (await api("GET", "api/options")).lists; } catch (e) { return setMain(tabbar("admin"), subnav("opts"), h("div", { class: "alert alert-bad" }, e.message)); }
    const SAPN = [["powder", "Powder (batch …F)"], ["liquid", "Liquid (batch …L)"], ["oil", "Oil (batch …O)"], ["all", "Tất cả batch"]];
    const cards = Object.entries(L).map(([key, d]) => {
      let items = d.items.map(x => Object.assign({}, x));
      const tb = h("tbody"), msg = h("span", { class: "muted small", "aria-live": "polite" });
      const paint = () => fill(tb, items.map((x, i) => {
        const v = h("input", { type: "text", value: x.v, maxlength: "60", "aria-label": "Lựa chọn " + (i + 1), oninput: e => { x.v = e.target.value; } });
        const pt = h("select", { "aria-label": "Loại mẫu chuẩn " + (i + 1), onchange: e => { x.ptype = e.target.value; } }, h("option", { value: "" }, "— (người nhập chọn)"), d.ptypes.map(o => h("option", { value: o }, o))); pt.value = x.ptype || "";
        const sp = h("select", { "aria-label": "Lọc SAP " + (i + 1), onchange: e => { x.sap = e.target.value; } }, SAPN.map(o => h("option", { value: o[0] }, o[1]))); sp.value = x.sap || "all";
        const mv = (dlt) => { const j = i + dlt; if (j < 0 || j >= items.length) return; [items[i], items[j]] = [items[j], items[i]]; paint(); };
        return h("tr", null, h("td", null, String(i + 1)), h("td", null, v), h("td", null, pt), h("td", null, sp),
          h("td", { class: "nowrap" }, h("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Lên", disabled: i === 0 || null, onclick: () => mv(-1) }, "↑"),
            h("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Xuống", disabled: i === items.length - 1 || null, onclick: () => mv(1) }, "↓"),
            h("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Xóa lựa chọn " + x.v, onclick: () => { items.splice(i, 1); paint(); } }, icon("trash"))));
      }));
      paint();
      const save = async body => {
        try { const r = await api("PUT", "api/admin/options/" + encodeURIComponent(key), body); S.opts = r.lists; toast("Đã lưu danh mục " + d.title); optsPage(); }
        catch (e) { toast(e.message, true); } };
      return h("section", { class: "card pad mb" }, h("h3", { class: "card-h" }, d.title, d.custom ? h("span", { class: "badge b-info" }, " đã chỉnh") : h("span", { class: "badge b-neu" }, " mặc định")),
        h("p", { class: "muted small" }, "Lựa chọn của cột trên phiếu " + d.form + ". Loại mẫu chuẩn: tự điền khi chọn (để trống = người nhập tự chọn). Lọc SAP: loại batch hiện trong nút “Chọn từ SAP”. Phiếu đã lập giữ nguyên giá trị cũ."),
        h("div", { class: "tbl-scroll" }, h("table", { class: "list opt-t" }, h("thead", null, h("tr", null, ["#", "Lựa chọn", "Loại mẫu chuẩn (tự điền)", "Lọc batch tab SAP", ""].map(x => h("th", { scope: "col" }, x)))), tb)),
        h("div", { class: "exportbox" },
          h("button", { class: "btn btn-sm", type: "button", onclick: () => { items.push({ v: "", ptype: "", sap: "all" }); paint(); const ins = tb.querySelectorAll("input"); if (ins.length) ins[ins.length - 1].focus(); } }, icon("plus"), "Thêm lựa chọn"),
          h("button", { class: "btn btn-primary btn-sm", type: "button", onclick: () => save({ items }) }, icon("save"), "Lưu"),
          d.custom ? h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => save({ reset: true }) }, icon("undo"), "Về mặc định") : null, msg));
    });
    setMain(tabbar("admin"), subnav("opts"),
      h("div", { class: "section-h" }, h("div", null, h("h2", null, "Danh mục chọn"),
        h("p", { class: "muted" }, "Sửa danh sách lựa chọn của các cột chọn trên phiếu mà không cần sửa template / Manager duyệt. Thay đổi ghi vào Nhật ký quản trị."))),
      cards);
  }
  async function logPage() {
    setMain(tabbar("admin"), subnav("log"), h("p", { class: "loading" }, "Đang tải…"));
    let r; try { r = await api("GET", "api/admin/log"); } catch (e) { return setMain(tabbar("admin"), subnav("log"), h("div", { class: "alert alert-bad" }, e.message)); }
    const A = { template_seed: "Nạp template gốc", template_draft: "Lưu nháp template", template_publish: "Ban hành template", template_discard: "Hủy nháp template", sap_load: "Nạp dữ liệu SAP", role_set: "Phân vai (bản cũ)", ref_image_add: "Tải ảnh tiêu chuẩn",
      user_perm: "Phân quyền người dùng", perm_matrix: "Đổi ma trận quyền", signature: "Chữ ký", template_submit: "Gửi Manager duyệt", template_withdraw: "Rút yêu cầu duyệt",
      template_reject: "Manager từ chối", tpl_managers: "Manager duyệt biểu mẫu", freq_set: "Tần suất biểu mẫu", opt_list: "Danh mục chọn" };
    const PR = { input: "Technician", approve: "Không lập phiếu", both: "Technician + Giám sát", viewer: "Chỉ xem" };
    const scopeOf = sc => [sc && sc.groups ? " · lập: " + gNames(sc.groups) : "", sc && Array.isArray(sc.sup) && sc.sup.length ? " · giám sát: " + gNames(sc.sup) : "",
      sc && sc.forms ? " · biểu mẫu: " + sc.forms.join(", ") : ""].join("");
    const det = x => !x.detail ? "" : x.action === "template_publish" ? "v" + x.detail.from + " → v" + x.detail.to + ": " + x.detail.note
      : x.action === "user_perm" ? (x.detail.migrated ? "Chuyển " + x.detail.migrated.length + " vai cũ: " + x.detail.migrated.join(", ")
        : (PR[x.detail.role] || x.detail.role || "") + scopeOf(x.detail.scope) + (x.detail.blocked ? " · CHẶN vào tab" : ""))
      : x.action === "perm_matrix" || x.action === "signature" || x.action === "freq_set" ? (x.detail.changes || []).join("; ")
      : x.action === "tpl_managers" ? (x.detail.users || []).join(", ") || "(mặc định Trưởng phòng)"
      : x.action === "opt_list" ? (x.detail.reset ? "Về mặc định: " : "") + (x.detail.items || []).join(" · ")
      : x.action === "template_submit" || x.action === "template_reject" ? (x.detail.note || x.detail.reason || "")
      : x.action === "sap_load" ? "thêm " + x.detail.inserted + ", cập nhật " + x.detail.updated + (x.detail.skipped ? ", bỏ qua " + x.detail.skipped : "")
      : x.action === "role_set" ? (x.detail.added ? [["Thêm", x.detail.added], ["Đổi", x.detail.changed], ["Gỡ", x.detail.removed]].filter(a => a[1] && a[1].length).map(a => a[0] + ": " + a[1].join(", ")).join(" · ")
        : (RLABEL[x.detail.from] || "Mặc định") + " → " + (RLABEL[x.detail.to] || "Mặc định")) : x.action === "template_draft" ? x.detail.items + " hạng mục" : "";
    setMain(tabbar("admin"), subnav("log"), h("div", { class: "card" }, h("table", { class: "list" },
      h("thead", null, h("tr", null, ["Thời gian", "Người thực hiện", "Hành động", "Đối tượng", "Chi tiết"].map(t => h("th", { scope: "col" }, t)))),
      h("tbody", null, r.log.map(x => h("tr", null, h("td", null, fmtDT(x.at)), h("td", null, x.actor_name || ""), h("td", null, A[x.action] || x.action),
        h("td", null, x.target || ""), h("td", null, det(x))))))));
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
