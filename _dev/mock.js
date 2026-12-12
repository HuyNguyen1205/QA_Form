/* Gia lap API QA Form ngay trong trinh duyet (chi de xem / sua giao dien, KHONG dung that).
   Tren https://qa-form.pages.dev: phieu luu ONLINE (Cloudflare D1 qua /api/qaf/, xem _dev/_worker.js) -> moi may deu thay.
   Khong co may chu (mo file local, _dev/serve.py, chua gan D1): luu localStorage "qaf_mock" nhu cu.
   Doi nguoi dung bang o chon o giua phia tren. */
(function () {
  "use strict";
  const T = window.QAT, Core = window.ChkCore;
  const KEY = "qaf_mock";
  const USERS = {
    tech: { id: 1, user: "tech", name: "Kỹ thuật viên (thử)", role: "input", tech: true, sup: [] },
    sup: { id: 2, user: "sup", name: "Giám sát (thử)", role: "approve", tech: false, sup: T.GROUPS.map(g => g.id) },
    admin: { id: 3, user: "admin", name: "Admin (thử)", role: "admin", tech: false, sup: [], isAdmin: true }
  };
  const who = localStorage.getItem("qaf_mock_user") || "admin";
  const U0 = USERS[who] || USERS.admin;
  const u = Object.assign({}, U0, {
    isAdmin: !!U0.isAdmin, scope: { groups: null, sup: U0.sup },
    roleLabel: U0.isAdmin ? "Admin" : U0.tech ? "Technician" : "Giám sát",
    canEdit: U0.isAdmin || U0.tech, canApprove: U0.isAdmin || U0.sup.length > 0, canEditApproved: true, canCopy: U0.isAdmin || U0.tech,
    canRemove: U0.isAdmin || U0.tech, canExport: true, canView: true, canReopen: !!U0.isAdmin, isManager: !!U0.isAdmin, limited: false, roleLocked: !!U0.isAdmin
  });
  const canCreate = () => u.isAdmin || u.tech;
  const canAppr = () => u.isAdmin || u.sup.length > 0;

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { seq: 0, subs: [] }; } catch (e) { return { seq: 0, subs: [] }; } };
  const save = db => localStorage.setItem(KEY, JSON.stringify(db));
  const now = () => new Date().toISOString();
  const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const active = code => T.FORMS.find(f => f.code === code && f.active) || T.FORMS.filter(f => f.code === code).pop() || null;
  const formOf = s => T.get(s.form_code, s.form_version) || active(s.form_code);
  const err = (status, msg, data) => { const e = new Error(msg); e.status = status; e.data = data || null; throw e; };
  const editable = s => (s.status === "draft" || s.status === "returned") && canCreate() && (s.created_by === u.id || u.isAdmin);
  const decide = s => s.status === "submitted" && canAppr() && u.id !== s.submitted_by && u.id !== s.created_by;
  const perms = s => ({ edit: editable(s), submit: editable(s), decide: decide(s), reopen: s.status === "approved" && u.canReopen,
    editApproved: false, pendingEdit: false, copy: canCreate(), cancel: u.isAdmin && s.status !== "cancelled",
    remove: s.status === "draft" && !s.submitted_at && canCreate(), export: s.status === "approved",
    selfBlocked: s.status === "submitted" && canAppr() && (u.id === s.submitted_by || u.id === s.created_by), outScope: false });
  const ev = (s, action, comment) => { s.events = s.events || []; s.events.push({ action, actor_name: u.name, comment: comment || null, at: now(), detail: null }); };
  const evalOf = s => { try { return Core.evaluate(formOf(s), Object.assign({ header: s.header }, s.data), []); } catch (e) { console.warn("evaluate", e); return { ng: 0, she_ng: 0, missing: [] }; } };
  const row = s => {
    const r0 = ((s.data || {}).rows || [])[0] || {};
    return Object.assign({}, s, { data: undefined, events: undefined, first_sample: r0.desc || r0.point || r0.name || r0.media || r0.lab || "",
      n_samples: ((s.data || {}).rows || []).filter(x => x && (x.desc || x.point || x.name || x.media)).length, perms: perms(s),
      total: s.result && s.result.total, done: s.result && s.result.done });
  };

  /* ---- Luu online: cache phieu trong may, moi lenh tai phan thay doi (since=ver) roi ghi phieu bi doi ---- */
  const API = "api/qaf/", CK = "qaf_online_cache";
  let mode = null, cache = null, modePromise = null;
  const loadCache = () => { try { const c = JSON.parse(localStorage.getItem(CK)); if (c && c.subs) return c; } catch (e) { /* bo qua */ } return { ver: 0, subs: {} }; };
  const saveCache = () => { try { localStorage.setItem(CK, JSON.stringify(cache)); } catch (e) { /* day bo nho: lan sau tai lai tu may chu */ } };
  async function sync() {
    let r, j = null;
    try { r = await fetch(API + "subs?since=" + cache.ver, { cache: "no-store" }); } catch (e) { const x = new Error("Mất kết nối mạng — chưa tải / lưu được phiếu. Kiểm tra mạng rồi thử lại."); x.status = 0; x.net = true; throw x; }
    try { j = await r.json(); } catch (e) { /* khong phai JSON */ }
    if (!r.ok || !j || !Array.isArray(j.rows)) { const x = new Error((j && (j.message || j.error)) || "Máy chủ lưu phiếu lỗi " + r.status); x.status = r.status; x.noServer = !j || j.error === "no-db"; throw x; }
    if (j.max < cache.ver) { cache = { ver: 0, subs: {} }; return sync(); }      // du lieu tren may chu da bi xoa / lam lai
    for (const x of j.rows) cache.subs[x.id] = { ver: x.ver, s: JSON.parse(x.body) };
    cache.ver = Math.max(cache.ver, j.max); saveCache();
  }
  function detect() {
    return modePromise || (modePromise = (async () => {
      cache = loadCache();
      try { await sync(); mode = "online"; }
      catch (e) { if (e.noServer || location.protocol === "file:") mode = "local"; else { modePromise = null; throw e; } }
      showMode(); return mode;
    })());
  }
  async function callOnline(m, p, qs, b) {
    for (let i = 0; i < 4; i++) {
      await sync();
      const list = Object.values(cache.subs).map(x => x.s);
      const db = JSON.parse(JSON.stringify({ seq: list.reduce((a, s) => Math.max(a, s.id || 0), 0), subs: list }));
      const before = m === "GET" ? null : new Map(db.subs.map(s => [s.id, JSON.stringify(s)]));
      const out = route(m, p, qs, b, db);
      if (!before) return out;
      let conflict = false;
      for (const s of db.subs) {
        const body = JSON.stringify(s);
        if (before.get(s.id) === body) continue;
        const base = cache.subs[s.id] ? cache.subs[s.id].ver : 0;
        let r, j = null;
        try { r = await fetch(API + "commit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: s.id, base, body }) }); }
        catch (e) { err(0, "Mất kết nối mạng — phiếu CHƯA được lưu. Kiểm tra mạng rồi bấm lại."); }
        try { j = await r.json(); } catch (e) { /* khong phai JSON */ }
        if (r.status === 409) { conflict = true; break; }
        if (!r.ok) err(r.status, (j && j.error) || "Không lưu được lên máy chủ (lỗi " + r.status + ").");
        cache.subs[s.id] = { ver: j.ver, s: JSON.parse(body) };
      }
      if (!conflict) { saveCache(); return out; }
    }
    err(409, "Phiếu vừa được người khác cập nhật. Tải lại trang để xem bản mới nhất.");
  }

  async function call(method, url, body) {
    const [path, qs0] = String(url).split("?");
    const qs = Object.fromEntries(new URLSearchParams(qs0 || ""));
    const p = path.replace(/^\/?api\//, "").split("/").map(decodeURIComponent);
    let out;
    if ((await detect()) === "online") out = await callOnline(method, p, qs, body || {});
    else { out = route(method, p, qs, body || {}, load()); await new Promise(r => setTimeout(r, 60)); }
    return JSON.parse(JSON.stringify(out === undefined ? {} : out));
  }

  function route(m, p, qs, b, db) {
    const [a, id, act] = p;
    const find = () => { const s = db.subs.find(x => String(x.id) === String(id) && !x.deleted_at); if (!s) err(404, "Không tìm thấy phiếu."); return s; };
    if (m === "GET" && a === "me") return { user: u, shifts: T.SHIFTS, sap: false, groups: T.GROUPS, app: "qa_form", mySig: null };
    if (m === "GET" && a === "forms" && !id) return { forms: T.FORMS.map(f => ({ code: f.code, short: f.short, version: f.version, effective: f.effective, vi: f.vi, en: f.en,
      freq: f.freq, group: f.group || "", kind: f.kind, canCreate: canCreate(), canApprove: canAppr(), count: f.items ? f.items.length : null, last: null, due: null, use: null,
      kw: [f.vi, f.en, ...(f.tables || []).flatMap(t => t.cols.map(c => c.vi))].filter(Boolean).join(" · "), noHead: !!f.noHead })) };
    if (m === "GET" && a === "forms") { const f = T.get(id, Number(act)); if (!f) err(404, "Không tìm thấy biểu mẫu."); return { form: f }; }
    if (m === "GET" && a === "options") return { lists: {} };
    if (m === "GET" && a === "supervisors") return { groups: T.GROUPS.map(g => ({ id: g.id, vi: g.vi, supervisors: [], technicians: [] })) };
    if (a === "submissions" && !id && m === "GET") {
      let L = db.subs.filter(s => qs.status === "cancelled" ? s.deleted_at : !s.deleted_at);
      if (qs.form) L = L.filter(s => s.form_code === qs.form);
      if (qs.group && !qs.form) L = L.filter(s => (active(s.form_code) || {}).group === qs.group);
      if (qs.status === "open") L = L.filter(s => s.status === "draft" || s.status === "returned");
      else if (["draft", "submitted", "returned", "approved"].includes(qs.status)) L = L.filter(s => s.status === qs.status);
      if (qs.mine === "1") L = L.filter(s => s.created_by === u.id);
      if (!u.isAdmin) L = L.filter(s => s.status !== "draft" || s.created_by === u.id);
      L.sort((x, y) => (y.work_date || "").localeCompare(x.work_date || "") || y.id - x.id);
      const all = db.subs.filter(s => !s.deleted_at);
      const kpi = { pending: all.filter(s => s.status === "submitted").length, to_me: all.filter(decide).length,
        returned_mine: all.filter(s => s.status === "returned" && s.created_by === u.id).length, drafts_mine: all.filter(s => s.status === "draft" && s.created_by === u.id).length,
        approved_month: all.filter(s => s.status === "approved").length, ng_30d: all.filter(s => s.ng_count > 0).length, edit_req: 0, tpl_review: 0 };
      return { rows: L.slice(0, 30).map(row), meta: { page: 1, size: 30, total: L.length }, kpi };
    }
    if (a === "submissions" && !id && m === "POST") {
      if (!canCreate()) err(403, "Vai trò của bạn không được lập phiếu.");
      const f = active(b.form); if (!f) err(400, "Biểu mẫu không hợp lệ.");
      const header = Object.assign({}, b.header || {}); if (!header.date) header.date = today();
      const pre = f.short + "-" + header.date.slice(2).replace(/-/g, "") + "-";
      const n = db.subs.filter(s => s.doc_no.startsWith(pre)).length;
      const data = f.kind === "grid" ? Core.blankGrid(f) : f.kind === "record" ? { rows: [{}], qrows: [{}], std: {}, startNo: 0, extra: {} } : { values: {}, extra: {} };
      const s = { id: ++db.seq, doc_no: pre + String(n + 1).padStart(2, "0"), form_code: f.code, form_version: f.version, work_date: header.date, date_to: null, shift: header.shift || null,
        header, data, status: "draft", revision: 0, ng_count: 0, she_ng_count: 0, created_by: u.id, created_by_name: u.name, created_at: now(), edit_count: 0 };
      s.result = evalOf(s); ev(s, "create"); db.subs.push(s); save(db);
      return { id: s.id, doc_no: s.doc_no };
    }
    if (a === "submissions" && id && !act && m === "GET") {
      const s = find(), f = formOf(s);
      return { sub: Object.assign({}, s, { events: undefined }), form: f, photos: [], events: s.events || [], perms: perms(s), editReq: null };
    }
    if (a === "submissions" && id && !act && m === "PUT") {
      const s = find(); if (!editable(s)) err(403, "Bạn không được sửa phiếu này.");
      if (Number(b.revision) !== s.revision) err(409, "Phiếu vừa được người khác cập nhật. Tải lại trang để xem bản mới nhất.");
      if (b.data) s.data = b.data; if (b.header && !formOf(s).noHead) s.header = b.header;
      s.result = evalOf(s); s.ng_count = s.result.ng || 0; s.revision++; s.updated_at = now(); save(db);
      return { revision: s.revision, result: s.result, startNo: (s.data || {}).startNo };
    }
    if (a === "submissions" && id && !act && m === "DELETE") { const s = find(); s.deleted_at = now(); s.purged = true; save(db); return { ok: true }; }
    if (a === "submissions" && id && m === "POST") {
      const s = find();
      if (act === "submit") {
        if (!editable(s)) err(403, "Bạn không được gửi duyệt phiếu này.");
        const r = evalOf(s); if (r.missing && r.missing.length) err(400, "Phiếu chưa đủ thông tin.", { missing: r.missing });
        Object.assign(s, { status: "submitted", result: r, ng_count: r.ng || 0, submitted_by: u.id, submitted_by_name: u.name, submitted_at: now() }); s.revision++; ev(s, "submit", b.comment);
      } else if (act === "approve") {
        if (!decide(s)) err(403, "Bạn không được duyệt phiếu này (không tự duyệt phiếu mình lập / gửi — đổi người dùng ở ô Người dùng phía trên).");
        Object.assign(s, { status: "approved", approved_by_name: u.name, approved_at: now() }); s.revision++; ev(s, "approve", b.comment);
      } else if (act === "return") {
        if (!decide(s)) err(403, "Bạn không được trả lại phiếu này.");
        Object.assign(s, { status: "returned", returned_by_name: u.name, returned_at: now(), return_reason: b.reason || b.comment || "" }); s.revision++; ev(s, "return", b.reason || b.comment);
      } else if (act === "reopen") { Object.assign(s, { status: "draft" }); s.revision++; ev(s, "reopen", b.reason);
      } else if (act === "cancel") { s.deleted_at = now(); s.status_before = s.status; ev(s, "cancel", b.reason);
      } else if (act === "copy") {
        const c = JSON.parse(JSON.stringify(s)); Object.assign(c, { id: ++db.seq, doc_no: s.doc_no + "-C" + db.seq, status: "draft", revision: 0, created_by: u.id, created_by_name: u.name,
          created_at: now(), submitted_by: null, submitted_at: null, approved_at: null, events: [] }); ev(c, "copy"); db.subs.push(c); save(db); return { id: c.id, doc_no: c.doc_no };
      } else err(501, "Bản giả lập chưa hỗ trợ: " + act);
      save(db); return { ok: true };
    }
    if (m === "GET") {                                   // cac tab khac (SAP, Release, Truy xuat, Quan tri...) -> du lieu rong
      console.info("[mock] GET rỗng:", p.join("/"));
      return { rows: [], items: [], list: [], forms: [], users: [], groups: [], log: [], meta: { page: 1, size: 30, total: 0 }, counts: {}, types: [], lists: {}, kpi: {} };
    }
    err(501, "Bản giả lập chưa hỗ trợ thao tác này: " + m + " " + p.join("/"));
  }

  let showMode = () => {};
  window.ChkMock = { call, photoUrl: () => "data:," };

  // O chon nguoi dung + xoa du lieu thu
  addEventListener("DOMContentLoaded", () => {
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:9999;background:#fff8d6;border:1px solid #d6b84a;border-radius:6px;padding:4px 8px;font:12px sans-serif;box-shadow:0 1px 4px #0003";
    const sel = document.createElement("select");
    for (const [k, v] of Object.entries(USERS)) { const o = document.createElement("option"); o.value = k; o.textContent = v.name; if (k === who) o.selected = true; sel.appendChild(o); }
    sel.onchange = () => { localStorage.setItem("qaf_mock_user", sel.value); location.reload(); };
    const clr = document.createElement("button"); clr.textContent = "Xóa dữ liệu thử"; clr.style.marginLeft = "6px"; clr.hidden = true;
    clr.onclick = () => { if (confirm("Xóa mọi phiếu thử trong trình duyệt này?")) { localStorage.removeItem(KEY); location.hash = "#/"; location.reload(); } };
    const st = document.createElement("span"); st.style.marginLeft = "6px"; st.textContent = "…";
    box.append("Người dùng: ", sel, st, clr);
    document.body.appendChild(box);
    showMode = () => {
      const on = mode === "online";
      st.textContent = on ? "● Lưu online" : "● Chỉ lưu trên máy này";
      st.style.color = on ? "#1a7f37" : "#b35900"; st.style.fontWeight = "600";
      st.title = on ? "Phiếu lưu trên máy chủ — mở trên máy / điện thoại khác đều thấy." : "Không có máy chủ lưu phiếu: phiếu chỉ nằm trong trình duyệt này.";
      clr.hidden = on;
    };
    if (mode) showMode();
    detect().catch(e => { st.textContent = "● " + e.message; st.style.color = "#c62828"; });
  });
})();
