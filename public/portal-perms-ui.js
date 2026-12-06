/* portal-perms-ui.js — Giao dien quan ly nguoi dung DUNG CHUNG cho cac tab cong iLD (ban goc: QA\_portal_kit).
   Danh sach nguoi dung KE THUA TU TRANG HOME: goi /api/dept/<phong>/perms cua iLD-Home bang phien dang nhap trang chu
   (nguoi xem phai co quyen Quan ly tab), ghep voi danh sach tren may chu tab (/__pp/users). Admin chon vai tro, pham vi,
   truong rieng, chan; luu qua /__pp/set. Quyen hieu luc cua nguoi dang xem: PortalPerms.me().
   Dung:
     <script src="portal-perms-ui.js"></script>
     const me = await PortalPerms.me();                       // {role, roleLabel, canWrite, appAdmin, scope, extra, portalAdmin, ...}
     PortalPerms.mount(element, {                             // ve bang quan ly vao element (chi Admin)
       intro: "…",                                            // doan giai thich vai tro cua ung dung
       scopeOptions: { areas: () => [{ value, label }] },     // lua chon cho tung pham vi
       extraLists: { leaderName: () => ["Tên A", …] },        // goi y cho truong chu
       extraColumns: [{ key: "aliases", label: "Tên gọi khác", placeholder: "…", hint: u => "…",          // (tuy chon, 03/11/2026) truong chu hien thanh COT
                        options: u => [{ value, label, group }] }],   // options: o chon them gia tri (noi bang dau phay) vao o chu
                                                              //   ngay sau "Tên đăng nhập", sua truc tiep tren dong (ca dong Admin)
       onSaved: (username, row) => {} });
     PortalPerms.openOverlay(cfg)                             // mo bang quan ly dang cua so (ung dung khong co he thong tab) */
(function () {
  "use strict";
  if (window.PortalPerms) return;
  const BASE = typeof window.APP_BASE === "string" ? window.APP_BASE.replace(/\/+$/, "") : "";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LEVEL = { manage: "Quản lý tab", edit: "Sửa", view: "Xem" };
  let mePromise = null;
  async function api(path, body) {
    const r = await fetch(BASE + path, body ? { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : { credentials: "same-origin", cache: "no-store" });
    let j = null; try { j = await r.json(); } catch (e) { /* bo qua */ }
    if (!r.ok) throw Object.assign(new Error((j && j.error) || ("HTTP " + r.status)), { status: r.status });
    return j;
  }
  function css() {
    if (document.getElementById("pp-style")) return;
    const st = document.createElement("style"); st.id = "pp-style";
    st.textContent = `.pp-wrap{font:inherit;color:inherit}.pp-wrap h2{margin:0 0 4px}.pp-hint{font-size:12.5px;opacity:.8;margin:4px 0 10px;line-height:1.45}
.pp-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}.pp-bar input[type=search]{min-width:220px;padding:6px 9px;border:1px solid #c9d2d0;border-radius:7px;font:inherit}
.pp-btn{padding:6px 11px;border:1px solid #9aa9a6;border-radius:7px;background:#fff;color:#1e2b2a;cursor:pointer;font:inherit;font-size:12.5px}.pp-btn.pri{background:#0f6d5f;border-color:#0f6d5f;color:#fff}
.pp-btn:disabled{opacity:.5}.pp-tbl{width:100%;border-collapse:collapse;font-size:13px}.pp-tbl th{background:rgba(0,0,0,.05);text-align:left;padding:8px;border-bottom:2px solid rgba(0,0,0,.12)}
.pp-tbl td{padding:7px 8px;border-bottom:1px solid rgba(0,0,0,.08);vertical-align:top}.pp-tbl tr.pp-blk td{background:rgba(220,38,38,.07)}.pp-muted{opacity:.65;font-size:11.5px}
.pp-detail td{background:rgba(0,0,0,.03)}.pp-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.pp-chips label{padding:3px 8px;border:1px solid rgba(0,0,0,.15);border-radius:6px;background:#fff;color:#1e2b2a;font-size:12.5px}
.pp-wrap select,.pp-wrap input[type=text]{padding:5px 7px;border:1px solid #c9d2d0;border-radius:6px;font:inherit;font-size:12.5px;background:#fff;color:#1e2b2a}
.pp-ov{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto}
.pp-ov>.pp-wrap{background:#fff;color:#1e2b2a;border-radius:12px;max-width:1100px;width:100%;padding:16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.3)}`;
    document.head.appendChild(st);
  }
  async function homeList(me) {
    const r = await fetch("/api/dept/" + encodeURIComponent(me.dept || BASE.split("/")[1] || "") + "/perms", { credentials: "include", cache: "no-store", headers: { Accept: "application/json" } });
    let j = null; try { j = await r.json(); } catch (e) { /* bo qua */ }
    if (!r.ok || !j || !Array.isArray(j.users)) throw new Error((j && j.error) || ("HTTP " + r.status));
    const slug = me.slug || BASE.split("/").pop();
    const app = (j.apps || []).find(a => String(a.slug).toLowerCase() === String(slug).toLowerCase());
    return { appFound: !!app, slug, users: j.users.map(u => ({ username: String(u.username).toLowerCase(), name: u.fullName || "", deptName: u.deptName || "",
      level: u.isHead ? "manage" : (app && u.perms && u.perms[app.id]) || "" })) };
  }
  function mount(el, cfg) {
    cfg = cfg || {}; css();
    const S = { rows: [], conf: null, open: "", filter: "", showAll: false, me: null };
    const COLS = (cfg.extraColumns || []).filter(c => c && c.key), colKeys = COLS.map(c => c.key), NCOL = 7 + COLS.length;
    el.innerHTML = `<div class="pp-wrap"><h2>👥 Quản lý người dùng</h2><div class="pp-hint pp-info">Đang tải danh sách người dùng từ trang Home…</div>
      <div class="pp-hint">Danh sách và quyền vào tab (Xem / Sửa / Quản lý tab) <b>kế thừa từ trang Home</b>. Quản lý tab luôn là Admin; quyền Xem luôn chỉ xem.
      Tại đây phân quyền chi tiết cho người có quyền <b>Sửa</b> (phân quyền trước được cho người chưa mở tab). ${cfg.intro || ""} Máy chủ kiểm tra lại quyền khi ghi dữ liệu.</div>
      <div class="pp-bar"><input type="search" class="pp-q" placeholder="🔍 Tên / tên đăng nhập / phòng"><label style="font-size:12.5px"><input type="checkbox" class="pp-all"> Hiện cả tài khoản chưa có quyền vào tab</label>
      <button class="pp-btn pp-reload" type="button">🔄 Tải lại</button></div><div style="overflow-x:auto"><table class="pp-tbl"><thead><tr><th>Họ và tên</th><th>Tên đăng nhập</th>${COLS.map(c => `<th>${esc(c.label || c.key)}</th>`).join("")}<th>Quyền cổng</th><th>Vai trò trong tab</th><th>Chi tiết</th><th style="text-align:center">Chặn</th><th></th></tr></thead><tbody class="pp-body"></tbody></table></div></div>`;
    const $ = s => el.querySelector(s);
    const st = u => u._st;
    function stateOf(u) {
      const p = u.perm || {}, conf = S.conf;
      const scope = {}; conf.scopes.forEach(s => { const v = p.scope && p.scope[s.key]; scope[s.key] = Array.isArray(v) && v.length ? v : null; });
      const extra = {}; conf.extras.forEach(x => { const v = (p.extra && x.key in p.extra) ? p.extra[x.key] : (u.extra && u.extra[x.key]); extra[x.key] = x.type === "checkbox" ? !!v : (v || ""); });
      return { role: conf.assignable.includes(p.role) ? p.role : conf.defaultRole, scope, extra, blocked: !!p.blocked, note: p.note || "" };
    }
    const roleLabel = k => (S.conf.roles.find(r => r.key === k) || {}).label || k;
    function rowHtml(u) {
      const s = st(u), conf = S.conf, fixed = u.level === "manage" ? "admin" : u.level === "view" ? "viewer" : "";
      const role = fixed ? `<b>${esc(roleLabel(fixed))}</b> <span class="pp-muted">(theo cổng)</span>`
        : `<select data-k="role" data-u="${esc(u.username)}">${conf.assignable.map(r => `<option value="${r}" ${s.role === r ? "selected" : ""}>${esc(roleLabel(r))}</option>`).join("")}</select>`;
      const extrasD = conf.extras.filter(x => !colKeys.includes(x.key));   // truong rieng hien trong khung Chi tiet (khong phai cot)
      const parts = conf.scopes.map(sc => esc(sc.label) + ": " + (s.scope[sc.key] ? s.scope[sc.key].length : "tất cả"))
        .concat(extrasD.filter(x => s.extra[x.key]).map(x => esc(x.label) + (x.type === "checkbox" ? " ✔" : ": " + esc(s.extra[x.key]))));
      const canEdit = fixed !== "admin", me = S.me && u.username === String(S.me.username).toLowerCase();
      const hasDetail = canEdit && (conf.scopes.length || extrasD.length);
      const colEdit = COLS.length && conf.extras.some(x => colKeys.includes(x.key)), canSave = canEdit || colEdit;
      let h = `<tr class="${s.blocked ? "pp-blk" : ""}"><td><b>${esc(u.name || "")}</b>${me ? ' <span class="pp-muted">(bạn)</span>' : ""}${u.deptName ? `<div class="pp-muted">${esc(u.deptName)}</div>` : ""}</td>
        <td class="pp-muted">${esc(u.username)}${u.inHome ? "" : ' <span title="Không có trong danh sách trang Home (vd quản trị hệ thống) — thấy vì đã mở tab / đã phân quyền">*</span>'}</td>
        ${COLS.map(c => `<td>${colEdit ? `<input type="text" data-xcol="${esc(c.key)}" data-u="${esc(u.username)}" value="${esc(s.extra[c.key] || "")}" placeholder="${esc(c.placeholder || "")}" style="min-width:150px;width:100%">` : esc(s.extra[c.key] || "")}${colEdit && c.options ? (() => { const os = c.options(u) || [], gs = [...new Set(os.map(o => o.group || ""))];
          return os.length ? `<select data-xcol-add="${esc(c.key)}" data-u="${esc(u.username)}" style="width:100%;margin-top:4px"><option value="">＋ Chọn tên từ dữ liệu…</option>${gs.map(g => { const it = os.filter(o => (o.group || "") === g).map(o => `<option value="${esc(o.value)}">${esc(o.label || o.value)}</option>`).join(""); return g ? `<optgroup label="${esc(g)}">${it}</optgroup>` : it; }).join("")}</select>` : ""; })() : ""}${c.hint ? `<div class="pp-muted">${esc(c.hint(u) || "")}</div>` : ""}</td>`).join("")}
        <td>${LEVEL[u.level] || "—"}</td><td>${role}</td>
        <td>${hasDetail ? `<button class="pp-btn" type="button" data-open="${esc(u.username)}">${parts.join(" · ") || "Thiết lập"} ${S.open === u.username ? "▲" : "▼"}</button>` : (canEdit ? "" : "Toàn quyền")}</td>
        <td style="text-align:center">${canEdit && !me ? `<input type="checkbox" data-k="blocked" data-u="${esc(u.username)}" ${s.blocked ? "checked" : ""} title="Chặn vào tab này">` : ""}</td>
        <td style="text-align:right">${canSave ? `<button class="pp-btn pri" type="button" data-save="${esc(u.username)}">💾 Lưu</button>` : ""}</td></tr>`;
      if (S.open === u.username && hasDetail) {
        h += `<tr class="pp-detail"><td colspan="${NCOL}">` + conf.scopes.map(sc => {
          const opts = (cfg.scopeOptions && cfg.scopeOptions[sc.key] ? cfg.scopeOptions[sc.key]() : []) || [];
          const sel = s.scope[sc.key];
          return `<div><b>${esc(sc.label)}</b> <label style="margin-left:8px;font-size:12.5px"><input type="checkbox" data-scopeall="${sc.key}" ${sel ? "" : "checked"}> Tất cả</label></div>
            <div class="pp-chips">${opts.map(o => `<label><input type="checkbox" data-scope="${sc.key}" value="${esc(o.value)}" ${!sel || sel.includes(o.value) ? "checked" : ""} ${sel ? "" : "disabled"}> ${esc(o.label || o.value)}</label>`).join("") || '<span class="pp-muted">Chưa có danh mục</span>'}</div>`;
        }).join("") + extrasD.map(x => {
          const list = cfg.extraLists && cfg.extraLists[x.key] ? cfg.extraLists[x.key]() : [];
          return x.type === "checkbox"
            ? `<div style="margin:4px 0"><label><input type="checkbox" data-extra="${x.key}" ${s.extra[x.key] ? "checked" : ""}> ${esc(x.label)}</label></div>`
            : `<div style="margin:4px 0"><b>${esc(x.label)}</b> <input type="text" data-extra="${x.key}" value="${esc(s.extra[x.key])}" list="pp-dl-${x.key}" style="min-width:240px">
               <datalist id="pp-dl-${x.key}">${list.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>`;
        }).join("") + `<div class="pp-muted">Bấm 💾 Lưu ở dòng trên để áp dụng (người đó tải lại trang để thấy thay đổi).</div></td></tr>`;
      }
      return h;
    }
    function paint() {
      const q = S.filter.trim().toLowerCase();
      const rows = S.rows.filter(u => (S.showAll || u.level || u.perm || !u.inHome) && (!q || (u.username + " " + (u.name || "") + " " + (u.deptName || "")).toLowerCase().includes(q)));
      $(".pp-body").innerHTML = rows.map(rowHtml).join("") || `<tr><td colspan="${NCOL}" class="pp-muted" style="text-align:center;padding:16px">Không có người dùng</td></tr>`;
    }
    async function load() {
      $(".pp-info").textContent = "Đang tải danh sách người dùng từ trang Home…";
      try {
        S.me = await me();
        const [conf, home] = await Promise.all([api("/__pp/users"), homeList(S.me).catch(e => ({ error: e.message }))]);
        S.conf = conf;
        const map = new Map(conf.users.map(u => [u.username, { ...u, inHome: false }]));
        (home.users || []).forEach(h => { const x = map.get(h.username) || { username: h.username, name: "", perm: null };
          map.set(h.username, { ...x, name: h.name || x.name, deptName: h.deptName, level: h.level, inHome: true }); });
        S.rows = [...map.values()].map(u => ({ ...u, _st: null })).sort((a, b) => (a.name || a.username).localeCompare(b.name || b.username, "vi"));
        S.rows.forEach(u => { u._st = stateOf(u); });
        $(".pp-info").textContent = home.users
          ? "Kế thừa từ trang Home: " + home.users.length + " tài khoản, " + home.users.filter(h => h.level).length + " người có quyền vào tab này" +
            (home.appFound ? "" : ' (⚠ không thấy tab "' + home.slug + '" trong phòng — kiểm tra slug tab)') + ". * = không có trong danh sách trang Home."
          : "⚠ Không đọc được danh sách từ trang Home (" + home.error + ") — đang hiện người đã mở tab / đã phân quyền.";
        paint();
      } catch (e) { $(".pp-body").innerHTML = `<tr><td colspan="${NCOL}" style="color:#b91c1c;padding:14px">Lỗi: ${esc(e.message)}</td></tr>`; $(".pp-info").textContent = ""; }
    }
    const row = name => S.rows.find(u => u.username === name);
    el.addEventListener("input", e => { if (e.target.classList.contains("pp-q")) { S.filter = e.target.value; paint(); } });
    el.addEventListener("change", e => {
      const t = e.target, o = row(S.open);
      if (t.classList.contains("pp-all")) { S.showAll = t.checked; paint(); return; }
      if (t.dataset.k) { const u = row(t.dataset.u); if (u) u._st[t.dataset.k] = t.type === "checkbox" ? t.checked : t.value; return; }
      if (t.dataset.xcol) { const u = row(t.dataset.u); if (u) u._st.extra[t.dataset.xcol] = t.value; return; }
      if (t.dataset.xcolAdd) {   // them gia tri da chon vao o chu cung dong (khong trung)
        const u = row(t.dataset.u), inp = [...el.querySelectorAll("[data-xcol]")].find(x => x.dataset.xcol === t.dataset.xcolAdd && x.dataset.u === t.dataset.u);
        if (u && inp && t.value) { const cur = inp.value.split(",").map(x => x.trim()).filter(Boolean);
          if (!cur.some(x => x.toLowerCase() === t.value.toLowerCase())) cur.push(t.value);
          inp.value = cur.join(", "); u._st.extra[t.dataset.xcolAdd] = inp.value; }
        t.value = ""; return;
      }
      if (!o) return;
      if (t.dataset.scopeall) { o._st.scope[t.dataset.scopeall] = t.checked ? null : ((cfg.scopeOptions && cfg.scopeOptions[t.dataset.scopeall] ? cfg.scopeOptions[t.dataset.scopeall]() : []).map(x => x.value)); paint(); return; }
      if (t.dataset.scope) { o._st.scope[t.dataset.scope] = [...el.querySelectorAll(`[data-scope="${t.dataset.scope}"]`)].filter(x => x.checked).map(x => x.value); return; }
      if (t.dataset.extra) o._st.extra[t.dataset.extra] = t.type === "checkbox" ? t.checked : t.value;
    });
    el.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("pp-reload")) return load();
      if (b.dataset.open) { S.open = S.open === b.dataset.open ? "" : b.dataset.open; paint(); return; }
      if (b.dataset.save) {
        const u = row(b.dataset.save); if (!u) return;
        const bad = Object.entries(u._st.scope).find(([, v]) => v && !v.length);
        if (bad) { alert("Chọn ít nhất 1 mục cho \"" + (S.conf.scopes.find(s => s.key === bad[0]) || {}).label + "\" (hoặc tick \"Tất cả\")."); return; }
        b.disabled = true;
        try { await api("/__pp/set", { username: u.username, ...u._st }); u.perm = { ...u._st }; b.textContent = "✓ Đã lưu"; setTimeout(() => { b.textContent = "💾 Lưu"; }, 1500); if (cfg.onSaved) cfg.onSaved(u.username, u._st); }
        catch (err) { alert("Không lưu được: " + err.message); }
        finally { b.disabled = false; }
      }
    });
    load();
    return { reload: load };
  }
  function openOverlay(cfg) {
    css();
    const ov = document.createElement("div"); ov.className = "pp-ov";
    ov.innerHTML = '<div class="pp-wrap"><div style="text-align:right"><button class="pp-btn pp-close" type="button">✕ Đóng</button></div><div class="pp-in"></div></div>';
    document.body.appendChild(ov);
    ov.querySelector(".pp-close").onclick = () => ov.remove();
    ov.addEventListener("mousedown", e => { if (e.target === ov) ov.remove(); });
    mount(ov.querySelector(".pp-in"), cfg);
  }
  function me() { if (!mePromise) mePromise = api("/__pp/me").catch(e => { mePromise = null; throw e; }); return mePromise; }
  /* homeList(me?): danh sách người có quyền vào tab này trên trang Home (cho app có mô hình người dùng riêng). me = {dept, slug} (mặc định lấy từ APP_BASE) */
  window.PortalPerms = { me, mount, openOverlay, homeList: m => homeList(m || {}), enabled: !!BASE };
})();
