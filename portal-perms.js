/* portal-perms.js — Bo quan ly nguoi dung DUNG CHUNG cho cac tab Node.js tren cong iLD (ban goc: QA\_portal_kit).
   Nguyen tac (giong QA_GMP_Close_GAP):
   - Cong (iLD-Home) quyet dinh ai VAO duoc tab va o muc nao (header x-portal-level: view | edit | manage).
   - Trong tab, nguoi co quyen Quan ly tab (= Admin) phan quyen CHI TIET cho tung nguoi co quyen Sua:
       vai tro (theo tung ung dung), pham vi (vd khu vuc / nhom hang), truong rieng (vd ten Leader), chan vao tab.
     Quan ly tab luon la Admin (khong bi gioi han); Xem tren cong luon chi xem (khong nang duoc).
   - Danh sach nguoi dung do TRANG lay tu trang Home (API /api/dept/<phong>/perms bang phien dang nhap cua Admin),
     ghep voi nguoi da mo tab (pp_seen) + nguoi da duoc phan quyen (pp_perms). May chu tab KHONG doc CSDL cua cong.
   - Ten dang nhap cong khong phan biet hoa/thuong (luu chu thuong).
   Dung:
     const PP = require("./portal-perms")({ query, roles, defaultRole, scopes, extras, decorate, onSet });
       query(sql, params) -> Promise<rows>   (chay trong schema cua tab - search_path)
       roles: [{ key, label, write, admin, desc }]  - BAT BUOC co "admin" va "viewer"
       scopes: [{ key, label }]   - pham vi chon nhieu (vd areas); gia tri null = tat ca
       extras: [{ key, label, type: "text" | "checkbox" }] - truong rieng cua ung dung
       decorate(users) / onSet(username, row, actor): dong bo voi kho du lieu rieng cua ung dung (tuy chon)
     await PP.init();                       // tao bang pp_seen, pp_perms (IF NOT EXISTS)
     const eff = await PP.resolve(user);    // user = { username, name, level, admin } -> quyen hieu luc; nguoi bi chan -> throw {status:403}
     if (await PP.handle(req, res, user, pathname)) return;   // GET /__pp/me · GET /__pp/users · POST /__pp/set */
"use strict";
const PGE = require("./pg-err");   // cổng iLD (27/10/2026): mã lỗi CSDL trong phản hồi 500
module.exports = function portalPerms(opts) {
  const query = opts.query, roles = opts.roles || [], scopes = opts.scopes || [], extras = opts.extras || [];
  const defaultRole = opts.defaultRole || "user";
  const R = new Map(roles.map(r => [r.key, r]));
  if (!R.has("admin") || !R.has("viewer")) throw new Error("portal-perms: roles phai co 'admin' va 'viewer'");
  const assignable = roles.filter(r => r.key !== "admin").map(r => r.key);
  const err = (status, message) => Object.assign(new Error(message), { status });
  const str = (v, n) => (v === undefined || v === null) ? "" : String(v).slice(0, n || 200);

  async function init() {
    await query(`CREATE TABLE IF NOT EXISTS pp_seen (
        username text PRIMARY KEY, name text, level text, portal_admin boolean NOT NULL DEFAULT false,
        first_seen timestamptz NOT NULL DEFAULT now(), last_seen timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS pp_perms (
        username text PRIMARY KEY, role text, scope jsonb, extra jsonb, blocked boolean NOT NULL DEFAULT false, note text,
        updated_by text, updated_at timestamptz NOT NULL DEFAULT now())`);
  }
  const touched = new Map();
  async function touch(u) {
    const k = u.username.toLowerCase(), sig = [u.name, u.level, !!u.admin].join("|"), t = touched.get(k);
    if (t && t.sig === sig && Date.now() - t.at < 10 * 60e3) return;
    await query(`INSERT INTO pp_seen (username, name, level, portal_admin) VALUES ($1,$2,$3,$4)
      ON CONFLICT (username) DO UPDATE SET name=excluded.name, level=excluded.level, portal_admin=excluded.portal_admin, last_seen=now()`, [k, u.name, u.level, !!u.admin]);
    touched.set(k, { sig, at: Date.now() });
  }
  function shape(p) {
    const scope = {};
    for (const s of scopes) { const v = p && p.scope && p.scope[s.key]; scope[s.key] = Array.isArray(v) && v.length ? v : null; }
    return { scope, extra: (p && p.extra) || {} };
  }
  /* Quyen hieu luc. Ket qua: { role, roleLabel, canWrite, appAdmin, scope:{key:[..]|null}, extra:{}, level, portalAdmin } */
  async function resolve(u) {
    if (!u.admin && !["view", "edit", "manage"].includes(u.level)) throw new Error("portal-perms: user.level phai la view | edit | manage");   // thieu level = loi lap trinh, khong ngam ha quyen
    const k = u.username.toLowerCase();
    const p = (await query("SELECT role, scope, extra, blocked FROM pp_perms WHERE username=$1", [k]))[0];
    if (u.admin) { const s = shape(p); return { role: "admin", roleLabel: R.get("admin").label, canWrite: true, appAdmin: true, scope: Object.fromEntries(scopes.map(x => [x.key, null])), extra: s.extra, level: u.level, portalAdmin: true }; }
    if (p && p.blocked) throw err(403, "Tài khoản " + u.username + " đã bị Admin chặn ở tab này.");
    const role = u.level === "edit" ? (p && assignable.includes(p.role) ? p.role : defaultRole) : "viewer";
    const d = R.get(role) || R.get("viewer"), s = shape(p);
    return { role, roleLabel: d.label, canWrite: !!d.write, appAdmin: !!d.admin, scope: s.scope, extra: s.extra, level: u.level, portalAdmin: false };
  }
  const allowed = (eff, key, value) => !eff.scope || !eff.scope[key] || eff.scope[key].includes(value);

  function send(res, code, obj) {
    const b = Buffer.from(JSON.stringify(obj));
    res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-length": b.length });
    res.end(b);
  }
  function readJson(req) {
    return new Promise((resolve, reject) => {
      const parts = []; let n = 0;
      req.on("data", d => { n += d.length; if (n > 1e6) { reject(err(413, "Dữ liệu quá lớn")); req.destroy(); } else parts.push(d); });
      req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(parts).toString("utf8") || "{}")); } catch (e) { reject(err(400, "JSON không hợp lệ")); } });
      req.on("error", reject);
    });
  }
  const slugOf = () => (String(process.env.BASE_PATH || "").replace(/\/+$/, "").split("/").pop() || process.env.PORTAL_APP || "");
  /* Xu ly /__pp/*; tra ve true neu da tra loi. user = { username, name, level, admin, dept } */
  async function handle(req, res, user, pathname) {
    if (!pathname.startsWith("/__pp/")) return false;
    const route = pathname.slice(6);
    try {
      if (route === "me" && req.method === "GET") {
        try { await touch(user); } catch (e) { console.error("pp touch:", e.message); }
        const eff = await resolve(user);
        send(res, 200, { username: user.username.toLowerCase(), name: user.name, dept: user.dept || "", slug: slugOf(), ...eff }); return true;
      }
      if (!user.admin) throw err(403, "Chỉ người có quyền Quản lý tab mới quản lý người dùng.");
      if (route === "users" && req.method === "GET") {
        const seen = await query("SELECT username, name, level, portal_admin, last_seen FROM pp_seen");
        const perms = await query("SELECT username, role, scope, extra, blocked, note, updated_by, updated_at FROM pp_perms");
        const map = new Map();
        const get = k => { k = String(k).toLowerCase(); if (!map.has(k)) map.set(k, { username: k, name: "", level: "", lastSeen: null, perm: null }); return map.get(k); };
        seen.forEach(s => { const x = get(s.username); x.name = s.name || x.name; x.level = s.portal_admin ? "manage" : s.level; x.lastSeen = s.last_seen; });
        perms.forEach(p => { get(p.username).perm = { role: p.role, scope: p.scope, extra: p.extra, blocked: p.blocked, note: p.note, updatedBy: p.updated_by, updatedAt: p.updated_at }; });
        let users = [...map.values()];
        if (opts.decorate) users = (await opts.decorate(users)) || users;
        send(res, 200, { roles: roles.map(r => ({ key: r.key, label: r.label, desc: r.desc || "", write: !!r.write, admin: !!r.admin })), assignable, defaultRole,
          scopes: scopes.map(s => ({ key: s.key, label: s.label })), extras: extras.map(x => ({ key: x.key, label: x.label, type: x.type || "text" })), users });
        return true;
      }
      if (route === "set" && req.method === "POST") {
        const a = await readJson(req);
        const username = str(a.username, 120).trim().toLowerCase();
        if (!username) throw err(400, "Thiếu tên đăng nhập");
        if (username === user.username.toLowerCase() && a.blocked) throw err(400, "Không thể tự chặn chính mình");
        const role = assignable.includes(a.role) ? a.role : defaultRole;
        const scope = {};
        for (const s of scopes) { const v = a.scope && a.scope[s.key]; scope[s.key] = Array.isArray(v) ? [...new Set(v.map(x => str(x, 80)).filter(Boolean))].slice(0, 300) : null; }
        const extra = {};
        for (const x of extras) { const v = a.extra && a.extra[x.key]; extra[x.key] = x.type === "checkbox" ? !!v : str(v, 200).trim(); }
        const row = { username, role, scope, extra, blocked: !!a.blocked, note: str(a.note, 300) };
        await query(`INSERT INTO pp_perms (username, role, scope, extra, blocked, note, updated_by, updated_at) VALUES ($1,$2,$3::jsonb,$4::jsonb,$5,$6,$7,now())
          ON CONFLICT (username) DO UPDATE SET role=excluded.role, scope=excluded.scope, extra=excluded.extra, blocked=excluded.blocked,
            note=excluded.note, updated_by=excluded.updated_by, updated_at=now()`,
          [username, role, JSON.stringify(scope), JSON.stringify(extra), row.blocked, row.note, user.name]);
        if (opts.onSet) await opts.onSet(username, row, user);
        console.log(new Date().toISOString(), "Phan quyen", username, "->", role, row.blocked ? "(CHAN)" : "", "boi", user.username);
        send(res, 200, { ok: true }); return true;
      }
      throw err(404, "Không có chức năng này");
    } catch (e) {
      if (res.headersSent) { res.destroy(); return true; }
      if (!e.status) console.error(new Date().toISOString(), "portal-perms", req.method, pathname, e.message + PGE.tag(e));
      send(res, e.status || 500, e.status ? { error: e.message } : PGE.body(e, "Lỗi máy chủ"));
      if (!e.status) console.error("portal-perms:", e.message);
      return true;
    }
  }
  return { init, touch, resolve, allowed, handle, roles: R, assignable };
};
