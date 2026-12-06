/* =====================================================================
   QA Form - Bieu mau CHEM LAB / MICRO LAB co phe duyet dien tu (tab Node.js phong QA, 04/11/2026)
   Dung lai khung OP_Roasting v1.9.8 (template co phien ban, luong duyet, Phan vai, Excel theo mau giay).
   Chay duoi trang chu iLD: /qa/qa_form/
   - Danh tinh + muc quyen do trang chu gan qua header x-portal-* (khach khong gia duoc)
   - Quan ly nguoi dung (09/11/2026, thay Phan vai; bo dung chung portal-perms.js nhu cac tab QA khac), Quan tri -> Nguoi dung:
       admin   (Quan ly tab, truong phong, quan tri cong) : toan quyen, template, nguoi dung, ma tran quyen, huy / mo lai phieu
       input   (mac dinh cho muc "Sua")  : Technician          approve : Khong lap phieu (chi giam sat)
       viewer  (muc "Xem")               : Chi xem.   Admin chan duoc tung nguoi khoi tab.
     Moi nguoi co 2 pham vi: Khu lap phieu (Technician) va Khu giam sat (duyet) - xem khoi ROLES ben duoi; viec cu the = ma tran quyen.
   - Nguoi lap / nguoi gui khong duoc tu duyet phieu cua minh.
   CSDL: qa_db, schema = ma tab (PORTAL_APP, mac dinh qa_form), tai khoan qa_rw - bang tu tao luc khoi dong (schema.js).
   ===================================================================== */
"use strict";
// Ten schema = ma tab (dat truoc khi nap lib/store.js)
process.env.QA_FORM_SCHEMA = String(process.env.SCHEMA || process.env.PORTAL_APP || "qa_form").toLowerCase().replace(/-/g, "_");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { Pool } = require("pg");
const { createStore } = require("./lib/store");
const Core = require("./public/core");
const { makeExporter } = require("./lib/export-xlsx");
const PGE = require("./pg-err");
const { createSap, VERSION: SAP_VERSION } = require("./lib/sap");
const ddl = require("./schema");

const PORT = Number(process.env.PORT) || 4300;
const HOST = process.env.HOST || "127.0.0.1";
const SECRET = process.env.PORTAL_SECRET || "";
const PORTAL_APP = String(process.env.PORTAL_APP || "qa_form").toLowerCase();
const SCHEMA = String(process.env.SCHEMA || PORTAL_APP).toLowerCase().replace(/-/g, "_");
if (!/^[a-z][a-z0-9_]{0,40}$/.test(SCHEMA)) { console.error("Ten schema khong hop le: " + SCHEMA); process.exit(1); }
const BASE = String(process.env.BASE_PATH || "").replace(/\/+$/, "");
const fs = require("fs");
const PHOTO_MAX = 2 * 1024 * 1024, PHOTOS_PER_ITEM = 6;

const log = (...a) => console.log(new Date().toISOString(), ...a);

/* Quan ly nguoi dung (09/11/2026, thay Phan vai cua OP_Roasting): bo dung chung _portal_kit/portal-perms.js (bang pp_seen / pp_perms).
   Quan ly tab tren cong = Admin (luon) | Sua = vai Admin chon o Quan tri -> Nguoi dung (mac dinh Technician) | Xem = Chi xem.
   11/11/2026 (tinh gon): TACH 2 pham vi doc lap cho moi nguoi:
     scope.groups = Khu lap phieu (Technician; null = moi khu)        scope.sup = Khu giam sat (null / [] = khong giam sat khu nao)
   Vai (role): input = Technician (lap phieu) | approve = Khong lap phieu (chi giam sat / xem) | viewer = Chi xem.
   Giam sat KHONG con la vai rieng: ai co Khu giam sat thi duoc duyet / tra lai / sua sau duyet phieu cua khu do (vd Cam: Khu giam sat = CHEM LAB),
   va van la Technician moi khu neu vai = Technician. Ai cung xem duoc moi phieu. */
const ROLES = [
  { key: "admin", label: "Admin", write: true, admin: true, desc: "Quản lý tab trên cổng" },
  { key: "input", label: "Technician", write: true, desc: "Lập, điền, gửi duyệt phiếu" },
  { key: "approve", label: "Không lập phiếu", write: true, desc: "Chỉ giám sát (duyệt) khu được giao, xem" },
  { key: "viewer", label: "Chỉ xem", write: false, desc: "Xem, in, xuất Excel" }
];
/* Ma tran quyen: cot Technician (ap dung tren Khu lap phieu), Giam sat (ap dung tren Khu giam sat), Chi xem. Luu o app_settings.perms.
   Chi Admin (khong tick duoc): huy / xoa phieu da huy, mo lai phieu da duyet, sua template, nguoi dung, nhat ky. */
const PERM_KEYS = [
  ["create", "Lập / điền / gửi duyệt phiếu của mình"],
  ["approve", "Duyệt / trả lại phiếu của người khác"],
  ["editApproved", "Sửa phiếu đã duyệt (ghi lý do)"],
  ["copy", "Sao chép phiếu (cần quyền Lập)"],
  ["removeDraft", "Xóa bản nháp chưa gửi của mình (cần quyền Lập)"],
  ["export", "Xuất Excel / CSV"]
];
const PERM_ROLES = ["input", "approve", "viewer"];                 // cot ma tran: Technician / Giam sat / Chi xem
const PERM_LABEL = { input: "Technician", approve: "Giám sát", viewer: "Chỉ xem" };
const VIEWER_PERMS = ["export"];                                  // Chi xem: chi tick duoc quyen khong ghi du lieu
const PERM_DEFAULT = {
  input: { create: true, copy: true, removeDraft: true, export: true },
  approve: { approve: true, editApproved: true, export: true },
  viewer: { export: true }
};
const permNormalize = m => Object.fromEntries(PERM_ROLES.map(r => [r, Object.fromEntries(PERM_KEYS.map(([k]) =>
  [k, (r !== "viewer" || VIEWER_PERMS.includes(k)) && !!(m && m[r] ? m[r][k] : PERM_DEFAULT[r][k])]))]));

async function createApp(pool) {
  const q = (sql, p) => pool.query(sql, p);
  const T = await createStore().load(pool);                 // template chuan tu CSDL
  const { buildWorkbook } = makeExporter(T.refCached);
  const seenAt = new Map();
  // Quan ly nguoi dung (bo dung chung portal-perms): bang pp_seen / pp_perms trong schema cua tab
  const PP = require("./portal-perms")({
    query: (s, p) => q(s.replace(/\bpp_(seen|perms)\b/g, SCHEMA + ".pp_$1"), p || []).then(r => r.rows),
    roles: ROLES, defaultRole: "input",
    scopes: [{ key: "groups", label: "Khu lập phiếu" }, { key: "sup", label: "Khu giám sát" }],
    async onSet(username, row, actor) {
      await q(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_id, actor_name, detail) VALUES ('user_perm', $1, $2, $3, $4)`,
        [username, actor.id, actor.name, JSON.stringify({ role: row.role, scope: row.scope, blocked: row.blocked })]);
    }
  });
  await PP.init();
  // Chuyen vai cu cua Phan vai (user_roles: input / approve) sang pp_perms - chi 1 lan, khi pp_perms con trong
  if (!(await q(`SELECT count(*)::int AS n FROM ${SCHEMA}.pp_perms`)).rows[0].n) {
    const old = (await q(`SELECT lower(username) AS username, role FROM ${SCHEMA}.user_roles WHERE role IN ('input', 'approve') AND coalesce(username, '') <> ''`)).rows;
    for (const o of old) await q(`INSERT INTO ${SCHEMA}.pp_perms (username, role, scope, extra, blocked, note, updated_by) VALUES ($1, $2, $3, '{}'::jsonb, false, 'Chuyển từ Phân vai', 'Hệ thống')
                                  ON CONFLICT (username) DO NOTHING`, [o.username, o.role, JSON.stringify({ groups: null, sup: o.role === "approve" ? (T.GROUPS || []).map(g => g.id) : null })]);   // User approve cu = giam sat moi khu
    if (old.length) {
      await q(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_name, detail) VALUES ('user_perm', 'Chuyển từ Phân vai', 'Hệ thống', $1)`, [JSON.stringify({ migrated: old.map(o => o.username + ": " + o.role) })]);
      log("Da chuyen " + old.length + " vai cu (Phan vai) sang Quan ly nguoi dung.");
    }
  }
  // Ma tran quyen (app_settings.perms) - giu trong bo nho, doc lai khi Admin luu
  let matrix = permNormalize(null);
  let tplManagers = [];                                                       // 18/11/2026: Manager duyet bieu mau (usernames)
  { const r = (await q(`SELECT value FROM ${SCHEMA}.app_settings WHERE key = 'tpl_managers'`)).rows[0]; if (r && Array.isArray(r.value)) tplManagers = r.value; }
  const loadMatrix = async () => { const r = (await q(`SELECT value FROM ${SCHEMA}.app_settings WHERE key = 'perms'`)).rows[0]; matrix = permNormalize(r && r.value); };
  await loadMatrix();
  const groupOf = code => ((T.active(code) || {}).group || "");
  const GIDS = () => (T.GROUPS || []).map(g => g.id);
  /* Quyen theo bieu mau: Technician tren Khu lap phieu, Giam sat tren Khu giam sat (cot tuong ung cua ma tran). Khong truyen code = bat ky khu nao. */
  function can(u, key, code) {
    if (u.isAdmin) return true;
    const g = code ? groupOf(code) : null;
    if (u.tech && matrix.input[key] && (!g || !u.scope.groups || u.scope.groups.includes(g))) return true;
    if (u.sup.length && matrix.approve[key] && (!g || u.sup.includes(g))) return true;
    return !u.tech && !u.sup.length && !!matrix.viewer[key];
  }
  const inScope = (u, code) => can(u, "create", code) || can(u, "approve", code);       // co viec voi bieu mau nay (khong thi chi xem)
  const supCodes = u => (u.isAdmin ? null : T.FORMS.filter(f => u.sup.includes(f.group)).map(f => f.code));
  function applyPerms(u, eff) {
    u.isAdmin = !!eff.appAdmin;
    const sc = eff.scope || {};
    u.role = u.isAdmin ? "admin" : eff.role === "viewer" ? "viewer" : eff.role === "approve" ? "approve" : "input";   // vai cu "both" = Technician
    u.tech = !u.isAdmin && u.role === "input";
    u.sup = u.isAdmin || u.role === "viewer" ? [] : (Array.isArray(sc.sup) ? sc.sup.filter(g => GIDS().includes(g)) : []);
    u.scope = { groups: u.tech ? sc.groups || null : null, sup: u.sup };
    const gl = id => ((T.GROUPS || []).find(g => g.id === id) || {}).vi || id;
    u.roleLabel = u.isAdmin ? "Admin" : [u.tech ? "Technician" : null, u.sup.length ? "Giám sát " + u.sup.map(gl).join(", ") : null].filter(Boolean).join(" · ")
      || (u.role === "approve" ? "Không lập phiếu" : "Chỉ xem");
    u.roleLocked = u.isAdmin || u.level === "view";                        // vai theo cong (khong chon duoc trong tab)
    u.canEdit = can(u, "create");                                          // lap / dien / gui duyet (it nhat 1 khu)
    u.canApprove = can(u, "approve");                                      // duyet, tra lai (it nhat 1 khu)
    u.canEditApproved = can(u, "editApproved");
    u.canCopy = can(u, "copy") && u.canEdit;
    u.canRemove = can(u, "removeDraft") && u.canEdit;
    u.canExport = can(u, "export");
    u.canView = true;                                                      // v1.9.8: moi user xem duoc tat ca cac tab (Cho duyet / Da duyet / Da huy)
    u.canReopen = u.isAdmin;
    u.isManager = tplManagers.length ? tplManagers.includes(String(u.user || "").toLowerCase()) : u.prole === "head";   // Manager duyet bieu mau
    u.limited = !u.isAdmin && (!!u.scope.groups || (u.sup.length > 0 && u.sup.length < GIDS().length));
  }
  // Tuy chinh giao dien theo tung nguoi dung (bo dung chung cac tab QA: _portal_kit/qa-ui-prefs.js)
  const UI = require("./qa-ui-prefs")({ query: (s, p) => pool.query(s, p || []).then(r => r.rows), app: PORTAL_APP, base: BASE });
  try { await UI.init(); } catch (e) { log("Khong tao duoc bang qa_ui_prefs:", e.message); }
  let pageCache = null;
  const pageHtml = () => {
    if (!pageCache) {
      const PUB = path.join(__dirname, "public");
      const raw = fs.readFileSync(path.join(PUB, "index.html"), "utf8").replace(/(app\.js|app\.css|core\.js|export-xlsx\.js|portal-perms-ui\.js)\?v=\w+/g,
        (m, f) => f + "?v=" + crypto.createHash("md5").update(fs.readFileSync(path.join(PUB, f))).digest("hex").slice(0, 10));
      pageCache = UI.inject(raw).replace(/<head>/i, () => "<head><script>window.APP_BASE=" + JSON.stringify(BASE) + ";</script>");
    }
    return pageCache;
  };
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", false);

  /* ---------- 1. Chi nhan yeu cau tu cong trang chu ---------- */
  app.use((req, res, next) => {
    const got = Buffer.from(String(req.headers["x-portal-secret"] || ""));
    const want = Buffer.from(SECRET);
    if (!SECRET || got.length !== want.length || !crypto.timingSafeEqual(got, want))
      return res.status(403).type("text/plain; charset=utf-8").send("Chỉ truy cập qua trang chủ iLD.");
    const dec = v => { try { return decodeURIComponent(String(v || "")); } catch (e) { return ""; } };
    const level = String(req.headers["x-portal-level"] || "");
    const role = String(req.headers["x-portal-role"] || "member");
    const id = Number(req.headers["x-portal-user-id"]);
    if (!["view", "edit", "manage"].includes(level) || !Number.isInteger(id))
      return res.status(403).type("text/plain; charset=utf-8").send("Không có quyền mở ứng dụng này.");
    const u = { id, user: dec(req.headers["x-portal-user"]), name: dec(req.headers["x-portal-name"]) || dec(req.headers["x-portal-user"]), level, prole: role };
    if (!u.user) return res.status(403).type("text/plain; charset=utf-8").send("Không có quyền mở ứng dụng này.");
    // Quan ly tab (truong phong, quan tri) = Admin | Sua = vai trong Quan tri -> Nguoi dung (mac dinh Nguoi nhap) | Xem = Chi xem
    const pu = { id, username: u.user, name: u.name, level, admin: level === "manage" || role === "head" || role === "admin", dept: dec(req.headers["x-portal-dept"]) || "qa" };
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    PP.resolve(pu).then(eff => {
      applyPerms(u, eff);
      req.u = u; req.pu = pu;
      if ((seenAt.get(id) || 0) < Date.now() - 600000) {                   // ghi nhan nguoi dung da mo ung dung (toi da 10 phut / lan)
        seenAt.set(id, Date.now());
        PP.touch(pu).catch(e => log("Loi ghi pp_seen:", e.message));
        q(`INSERT INTO ${SCHEMA}.user_roles (user_id, username, full_name, portal_level, portal_role) VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (user_id) DO UPDATE SET username = EXCLUDED.username, full_name = EXCLUDED.full_name, portal_level = EXCLUDED.portal_level,
             portal_role = EXCLUDED.portal_role, last_seen = now(), first_seen = COALESCE(${SCHEMA}.user_roles.first_seen, now())`, [id, u.user, u.name, level, role]).catch(e => log("Loi ghi user_roles:", e.message));
      }
      next();
    }, e => {
      if (e.status !== 403) return next(e);
      if (req.path.startsWith("/api/") || req.path.startsWith("/__pp/")) return res.status(403).json({ error: e.message, blocked: true });
      res.status(403).type("html").send(`<!doctype html><meta charset="utf-8"><title>QA Form</title><body style="font-family:system-ui,sans-serif;padding:40px;color:#7f1d1d">
        <h2>Không vào được QA Form</h2><p>${e.message.replace(/[<>&]/g, "")}</p><p>Liên hệ người Quản lý tab QA Form để được mở lại.</p></body>`);
    });
  });

  app.use((req, res, next) => {                                            // /__pp/me | users | set (bo dung chung portal-perms; doc body rieng)
    if (!req.path.startsWith("/__pp/")) return next();
    Promise.resolve(PP.handle(req, res, req.pu, req.path)).then(done => { if (!done) next(); }).catch(next);
  });

  app.use((req, res, next) => {                                            // __ui/boot.js, __ui/qa-ui.js, __ui/prefs
    if (!req.path.startsWith("/__ui/")) return next();
    Promise.resolve(UI.handle(req, res, req.u.user, req.path)).then(done => { if (!done) next(); }).catch(next);
  });
  app.use(express.json({ limit: "8mb" }));

  /* ---------- Giao dien ---------- */
  app.get(["/", "/index.html"], (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.type("html").send(pageHtml());
  });
  app.use(express.static(path.join(__dirname, "public"), {
    index: false,
    setHeaders: (res, file) => res.setHeader("Cache-Control", /\.(html|js|css)$/.test(file) ? "no-cache" : "private, max-age=86400")
  }));

  const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const fail = (res, status, error, extra) => res.status(status).json(Object.assign({ error }, extra || {}));
  const ip = req => String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || null;

  async function event(c, sid, u, action, comment, detail, req) {
    await c.query(`INSERT INTO ${SCHEMA}.events (submission_id, action, actor_id, actor_user, actor_name, comment, detail, ip)
                   VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [sid, action, u.id, u.user, u.name, comment || null, detail ? JSON.stringify(detail) : null, req ? ip(req) : null]);
  }
  async function tx(fn) {
    const c = await pool.connect();
    try { await c.query("BEGIN"); const r = await fn(c); await c.query("COMMIT"); return r; }
    catch (e) { try { await c.query("ROLLBACK"); } catch (e2) { /* bo qua */ } throw e; }
    finally { c.release(); }
  }

  const formOf = s => T.get(s.form_code, s.form_version);
  const editable = (s, u) => (s.status === "draft" || s.status === "returned") && can(u, "create", s.form_code) && (s.created_by === u.id || u.isAdmin);
  const visible = (s, u) => s && (s.created_by === u.id || (u.canView && (s.status !== "draft" || u.isAdmin)));   // input: chi phieu cua minh
  const canDecide = (s, u) => s.status === "submitted" && can(u, "approve", s.form_code) && u.id !== s.submitted_by && u.id !== s.created_by;
  const perms = (s, u) => ({
    edit: editable(s, u), submit: editable(s, u), decide: canDecide(s, u),
    reopen: s.status === "approved" && u.canReopen,
    editApproved: canRequestEdit(s, u),
    pendingEdit: canPendingEdit(s, u),                              // 20/11/2026: sua phieu dang Cho duyet (nguoi lap / gui, Admin)                              // 18/11/2026: chi GUI YEU CAU sua phieu da duyet (Giam sat / Admin khac duyet)
    copy: can(u, "copy", s.form_code) && can(u, "create", s.form_code),
    cancel: u.isAdmin && s.status !== "cancelled",                   // chi Admin huy phieu (moi trang thai)
    remove: s.status === "draft" && !s.submitted_at && can(u, "removeDraft", s.form_code) && can(u, "create", s.form_code) && (s.created_by === u.id || u.isAdmin),
    export: s.status === "approved" && u.canExport,
    selfBlocked: s.status === "submitted" && can(u, "approve", s.form_code) && (u.id === s.submitted_by || u.id === s.created_by),
    outScope: !inScope(u, s.form_code)                               // ngoai pham vi duoc giao: chi xem
  });

  /* HUY PHIEU dung nguyen cau truc CSDL cu - KHONG can chay them SQL (giong OP_FD):
     phieu da huy = phieu co deleted_at (xoa mem) + su kien 'delete' mang detail.cancel = true (comment = ly do, detail.from_status = trang thai truoc khi huy).
     Moi truy van cu deu loc deleted_at IS NULL nen phieu da huy tu dong ra khoi danh sach, so me theo PO, han dinh ky, Excel / CSV.
     API tra ve status = 'cancelled' (ao) kem nguoi huy, thoi diem, ly do. */
  const CANCEL_EV = `(EXISTS (SELECT 1 FROM ${SCHEMA}.events e WHERE e.submission_id = s.id AND e.action = 'delete' AND (e.detail->>'cancel') = 'true')
                      AND NOT EXISTS (SELECT 1 FROM ${SCHEMA}.events e WHERE e.submission_id = s.id AND e.action = 'delete' AND (e.detail->>'purge') = 'true'))`;   // da xoa khoi tab Da huy (purge) thi khong hien nua
  const CANCEL_INFO = `(SELECT jsonb_build_object('by', e.actor_name, 'at', e.at, 'reason', e.comment) FROM ${SCHEMA}.events e
                        WHERE e.submission_id = s.id AND e.action = 'delete' AND (e.detail->>'cancel') = 'true' ORDER BY e.at DESC, e.id DESC LIMIT 1) AS cancel_info`;
  const asCancelled = s => {
    if (!s) return s;
    if (s.deleted_at && s.cancel_info) {
      const ci = s.cancel_info;
      Object.assign(s, { status: "cancelled", cancelled_by_name: ci.by || null, cancelled_at: ci.at || s.deleted_at, cancel_reason: ci.reason || null });
    }
    delete s.cancel_info; delete s.deleted_at;
    return s;
  }
  // Xem phieu: cho phep ca phieu da huy (phieu nhap da xoa van an)
  async function loadViewable(c, id) {
    if (!/^\d{1,15}$/.test(String(id))) return null;
    const r = await c.query(`SELECT s.*, ${CANCEL_INFO} FROM ${SCHEMA}.submissions s WHERE s.id = $1 AND (s.deleted_at IS NULL OR ${CANCEL_EV})`, [id]);
    return asCancelled(r.rows[0] || null);
  }
  async function loadSub(c, id, lock) {
    if (!/^\d{1,15}$/.test(String(id))) return null;
    const r = await c.query(`SELECT * FROM ${SCHEMA}.submissions WHERE id = $1 AND deleted_at IS NULL${lock ? " FOR UPDATE" : ""}`, [id]);
    return r.rows[0] || null;
  }
  async function photoKeys(c, sid) {
    const r = await c.query(`SELECT DISTINCT item_key FROM ${SCHEMA}.photos WHERE submission_id = $1 AND deleted_at IS NULL`, [sid]);
    return r.rows.map(x => x.item_key);
  }

  // So thu tu me rang noi tiep theo PO (1): lay so me cuoi cung cua cac phieu ca truoc cung PO (khong tinh phieu da huy)
  const shiftIdx = x => Math.max(0, T.SHIFTS.indexOf(String(x)));
  async function startNoFor(c, form, header, id) {
    const po = String((header || {}).po1 || "").trim().toLowerCase();
    if (form.kind !== "record" || !po || !header.date) return 0;
    const r = await c.query(`SELECT coalesce(max(coalesce((result->>'endNo')::int, (result->'sum'->>'batches')::int)), 0)::int AS n
        FROM ${SCHEMA}.submissions
       WHERE form_code = $1 AND deleted_at IS NULL AND status <> 'cancelled' AND lower(btrim(coalesce(header->>'po1', ''))) = $2
         AND ($5::bigint IS NULL OR id <> $5::bigint)
         AND (work_date, coalesce(shift, ''), id) < ($3::date, $4::text, coalesce($5::bigint, 9223372036854775807))`,
      [form.code, po, header.date, String(header.shift || ""), id || null]);
    return r.rows[0].n;
  }

  // Lam sach du lieu tu trinh duyet: chi giu truong cua bieu mau, gioi han do dai
  const str = (v, n) => String(v === undefined || v === null ? "" : v).slice(0, n || 500);
  const BIG = 200000;                                                    // v1.9.8: ghi chu / y kien / hanh dong xu ly: khong gioi han thuc te (giu tran de chan du lieu rac)
  const FREE_K = /^(note|issue|action)$/;
  /* 12/11/2026: bieu mau QA khong co o Date / Shift o dau phieu (noHead, dung nhu ban giay). header chi con date = ngay lap phieu (dung cho so phieu),
     shift = "". Ngay cua phieu (work_date: danh sach, loc, truy xuat) = ngay ghi trong phieu: o thong tin docDate (vd Sampling date, Inspection Date),
     Month / Year (docMonth), hoac ngay som nhat cua cot docDate trong bang (vd Ngay thuc hien tung mau); khong co thi = ngay lap. */
  const dstr = v => (v instanceof Date ? v.getFullYear() + "-" + String(v.getMonth() + 1).padStart(2, "0") + "-" + String(v.getDate()).padStart(2, "0") : String(v || "").slice(0, 10));
  const todayISO = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  /* 18/11/2026 (audit): o ngay trong phieu phai la ngay that dd/mm/yyyy (nhan ca dd/mm/yy cu) - tra ve danh sach o sai */
  function badDates(f, data) {
    const out = [], chk = (v, where) => { v = String(v === undefined || v === null ? "" : v).trim(); if (v && !parseD(v)) out.push(where + " “" + v + "”"); };
    for (const t of f.tables || []) for (const c of t.cols || []) if (c.type === "date")
      (data[t.key] || []).forEach((r, i) => { for (const k of Object.keys(r || {})) if (k === c.k || k.startsWith(c.k + "__")) chk(r[k], (t.rowLabel || "Dòng") + " " + (i + 1) + " · " + c.vi); });
    for (const x of f.fields || []) if (x.type === "date") chk(((data || {}).extra || {})[x.k], x.vi);
    return out;
  }
  function parseD(v) {
    v = String(v === undefined || v === null ? "" : v).trim();
    const real = iso => { const t = Date.parse(iso); return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === iso; };   // 18/11/2026: chan 31/02...
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return real(v) ? v : null;
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(v);
    if (!m) return null;
    const iso = (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
    return real(iso) ? iso : null;
  }
  /* Moi ngay ghi trong phieu + vi tri (phieu dung cho nhieu ngay: so theo doi, bang mau nhieu ngay...): o docDate, cot docDate tung dong,
     Month / Year (docMonth) + cot ngay trong thang (docDay, vd tu dong IN04: moi dong co so lieu = 1 ngay). */
  function docDates(form, data) {
    const ex = (data || {}).extra || {}, out = [];
    let ym = null;
    for (const fl of form.fields || []) {
      if (fl.docDate) { const d = parseD(ex[fl.k]); if (d) out.push({ d, where: fl.vi }); }
      if (fl.docMonth) { const mo = Number(ex[fl.k]), y = Number(ex[fl.docMonth]); if (mo >= 1 && mo <= 12 && y >= 2000 && y <= 2100) ym = [y, mo]; }
    }
    for (const t of form.tables || []) {
      const lbl = t.rowLabel || "Dòng", dayCol = t.cols.find(c => c.docDay);
      ((data || {})[t.key] || []).forEach((r, i) => {
        if (!r) return;
        for (const c of t.cols) if (c.docDate) { const d = parseD(r[c.k]); if (d) out.push({ d, where: lbl + " " + (i + 1) + " · " + c.vi }); }
        if (ym && dayCol && Core.rowFilled(t, r)) {
          const dd = Number(r[dayCol.k]), iso = ym[0] + "-" + String(ym[1]).padStart(2, "0") + "-" + String(dd).padStart(2, "0");
          if (dd >= 1 && dd <= 31 && parseD(iso)) out.push({ d: iso, where: lbl + " " + dd + "/" + ym[1] + "/" + ym[0] });
        }
      });
    }
    if (ym && !out.length) out.push({ d: ym[0] + "-" + String(ym[1]).padStart(2, "0") + "-01", where: "Month / Year" });
    return out;
  }
  const dateSpan = (form, header, data) => {               // [tu, den] cua phieu; khong co ngay trong phieu = ngay lap
    if (!form.noHead) return [header.date, header.date];
    const ds = docDates(form, data).map(x => x.d).sort();
    return ds.length ? [ds[0], ds[ds.length - 1]] : [header.date, header.date];
  };
  const workDate = (form, header, data) => dateSpan(form, header, data)[0];
  function cleanHeader(form, h) {
    if (form.noHead) {                                     // khong co o Date / Shift: giu ngay lap phieu
      const d = String((h || {}).date || "");
      return { date: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayISO(), shift: "" };
    }
    const out = {};
    for (const f of form.header) out[f.key] = str((h || {})[f.key], /product/.test(f.key) ? 200 : 120).trim();
    if (out.date && !/^\d{4}-\d{2}-\d{2}$/.test(out.date)) out.date = "";
    if (out.shift && !T.SHIFTS.includes(out.shift)) out.shift = "";
    return out;
  }
  // Bang Stocking (F.007 ban 3): chi nguoi duyet / Admin sua duoc; nguoi khac gui len thi giu nguyen gia tri da luu
  const canStock = u => !!(u.canEdit || u.canApprove || u.isAdmin);                 // nhap qua luu phieu: nguoi nhap / duyet / Admin
  const canStockSide = u => !!(u.canApprove || u.isAdmin);                          // luu rieng bang Stocking khi phieu da gui: chi nguoi duyet / Admin
  function cleanStock(form, d) {
    const cfg = form.stock, st = d || {}, t = (v, n) => str(v, n).replace(",", ".").trim();
    return { gc: Array.from({ length: cfg.gcSilos }, (_, i) => { const x = (st.gc || [])[i] || {}; return { code: str(x.code, 40).trim(), begin: t(x.begin, 14), tip: t(x.tip, 14) }; }),
             rc: Array.from({ length: cfg.rcSilos }, (_, i) => { const x = (st.rc || [])[i] || {}; return { begin: t(x.begin, 14), use: t(x.use, 14) }; }) };
  }
  function cleanData(form, d, startNo, stockOpt) {
    d = d || {};
    if (form.kind === "record") {
      const sv = v => str(v, 12).replace(",", ".").trim(), st = d.std || {};
      const row = (cols, r) => { const o = {}; for (const c of cols) o[c.k] = str((r || {})[c.k], FREE_K.test(c.k) ? BIG : c.k === "product" ? 200 : 160); return o; };
      const rows = Array.isArray(d.rows) ? d.rows.slice(0, 200) : [];
      const qrows = Array.isArray(d.qrows) ? d.qrows.slice(0, 200) : [];
      const e = d.extra || {};
      return { rows: rows.map(r => row(form.batchCols.filter(c => c.type !== "calc"), r)),
               qrows: qrows.map(r => row(form.qualityCols.filter(c => c.type !== "calc"), r)),
               std: { acnTarget: sv(st.acnTarget), acnTol: sv(st.acnTol), acnDiff: sv(st.acnDiff), moistMax: sv(st.moistMax), moistDiff: sv(st.moistDiff) },
               startNo: Math.max(0, Math.min(99999, Math.floor(Number(startNo !== undefined ? startNo : d.startNo) || 0))),
               extra: { chaff: str(e.chaff, 20), stone: str(e.stone, 20), note: str(e.note, BIG) },
               ...(form.stock ? { stock: cleanStock(form, stockOpt && stockOpt.allow ? d.stock : (stockOpt && stockOpt.prev) || {}) } : {}) };
    }
    if (form.kind === "grid") {
      const out = { extra: { note: str((d.extra || {}).note, BIG) } };
      const e = d.extra || {};
      for (const t of form.tables) {
        const rows = Array.isArray(d[t.key]) ? d[t.key].slice(0, t.maxRows || 60) : [];
        out[t.key] = rows.map(r => {
          r = r || {};
          const o = {};
          if (/^[a-z0-9]{1,12}$/.test(String(r._id || ""))) o._id = String(r._id);          // ma dong (anh cua mau)
          for (const c of t.cols) for (const k of Core.colKeys(t, c)) {
            const v = r[k];
            if (c.type === "chk") { o[k] = v ? "1" : ""; continue; }
            let s = str(v, FREE_K.test(c.k) ? BIG : c.k === "product" ? 200 : 160).trim();
            if (c.type === "sel" && s && Array.isArray(c.options) && c.options.length && !c.options.includes(s)
                && !(c.optList && optAllowed(c.optList).includes(s))) s = "";                       // 29/11/2026: cot optList nhan lua chon trong Danh muc chon
            o[k] = s;
          }
          return o;
        });
      }
      for (const f of form.fields || []) {
        let s = str(e[f.k], f.wide ? BIG : 80).trim();
        if (f.type === "sel" && s && Array.isArray(f.options) && !f.options.includes(s)) s = "";
        out.extra[f.k] = s;
      }
      return out;
    }
    const values = {};
    for (const it of form.items) {
      const v = (d.values || {})[it.k];
      if (!v) continue;
      values[it.k] = { r: ["ok", "ng", "na"].includes(v.r) ? v.r : "", v: str(v.v, 30), note: str(v.note, BIG) };
    }
    return { values, extra: { note: str((d.extra || {}).note, BIG) } };
  }

  /* =================== API =================== */
  app.get("/api/me", wrap(async (req, res) => {
    const sg = (await q(`SELECT sig_id, use_rca, position FROM ${SCHEMA}.signers WHERE username = $1`, [String(req.u.user).toLowerCase()])).rows[0] || null;
    res.json({ user: req.u, shifts: T.SHIFTS, sap: false, groups: T.GROUPS, app: "qa_form", mySig: sg });
  }));

  // Tu khoa tim kiem cua bieu mau: ten cot / o thong tin / chi tieu co san / tan suat (de tim "conductivity", "tủ đông", "UD-001"...)
  const kwCache = new Map();
  function kwOf(f) {
    const k = f.code + "@" + f.version;
    if (!kwCache.has(k)) {
      const opt = x => (x.options ? " " + x.options.join(" ") : "");                 // lua chon cua o chon (vd UD-001 … UD-008)
      const w = new Set([f.freq && f.freq.vi, f.freq && f.freq.en, ...(f.fields || []).map(x => x.vi + opt(x)), ...(f.items || []).map(x => x.vi + " " + (x.en || ""))]);
      for (const t of f.tables || []) { if (t.title) w.add(t.title); for (const c of t.cols) w.add(c.vi + (c.grp ? " " + c.grp : "") + opt(c)); for (const p of t.preset || []) w.add(Object.values(p).join(" ")); }
      kwCache.set(k, [...w].filter(Boolean).join(" · ").slice(0, 1500));
    }
    return kwCache.get(k);
  }
  app.get("/api/forms", wrap(async (req, res) => {
    const last = await q(`SELECT form_code, max(work_date)::text AS last FROM ${SCHEMA}.submissions
                          WHERE status = 'approved' AND deleted_at IS NULL GROUP BY form_code`);
    const lastBy = new Map(last.rows.map(r => [r.form_code, r.last]));
    // 11/11/2026: bieu mau nguoi nay hay dung (phieu tu lap 180 ngay gan nhat, ke ca nhap da xoa) -> o "Hay dung" + uu tien khi tim
    const used = await q(`SELECT form_code, count(*)::int AS n, max(created_at) AS at FROM ${SCHEMA}.submissions
                          WHERE created_by = $1 AND created_at > now() - interval '180 days' GROUP BY form_code`, [req.u.id]);
    const useBy = new Map(used.rows.map(r => [r.form_code, { n: r.n, at: r.at }]));
    const today = new Date(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) + "T00:00:00Z");   // ngay hom nay theo gio Viet Nam
    res.json({ forms: T.FORMS.map(f => {
      const l = lastBy.get(f.code);
      let due = null;
      if (f.periodDays) {
        if (!l) due = { state: "never" };
        else {
          const d = new Date(l + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + f.periodDays);
          const days = Math.round((d - today) / 86400000);
          due = { state: days < 0 ? "overdue" : days <= 7 ? "soon" : "ok", date: d.toISOString().slice(0, 10), days };
        }
      }
      return { code: f.code, short: f.short, version: f.version, effective: f.effective, vi: f.vi, en: f.en, freq: f.freq, group: f.group || "",
               kind: f.kind, canCreate: can(req.u, "create", f.code), canApprove: can(req.u, "approve", f.code), count: f.items ? f.items.length : null, last: l || null, due,
               use: useBy.get(f.code) || null, kw: kwOf(f), noHead: !!f.noHead };
    }) });
  }));

  /* Giam sat / Technician theo khu (11/11/2026): Giam sat = Khu giam sat (scope.sup); Technician = vai Technician + Khu lap phieu (scope.groups, null = moi khu).
     Nguoi co quyen Sua tren cong chua tung chinh = Technician moi khu. Bo qua nguoi bi chan, quyen Xem, Quan ly tab (Admin duyet thay moi khu). */
  app.get("/api/supervisors", wrap(async (req, res) => {
    const seen = new Map((await q(`SELECT username, name, level, portal_admin FROM ${SCHEMA}.pp_seen`)).rows.map(r => [r.username, r]));
    const perms = (await q(`SELECT username, role, scope, blocked FROM ${SCHEMA}.pp_perms`)).rows;
    const people = new Map();
    for (const s of seen.values()) if (s.level === "edit" && !s.portal_admin) people.set(s.username, { username: s.username, role: "input", scope: null });
    for (const p of perms) {
      const s = seen.get(p.username);
      if (p.blocked || (s && (s.level === "view" || s.level === "manage" || s.portal_admin))) { people.delete(p.username); continue; }
      people.set(p.username, { username: p.username, role: p.role === "approve" || p.role === "viewer" ? p.role : "input", scope: p.scope || null });
    }
    const groups = (T.GROUPS || []).map(g => ({ id: g.id, vi: g.vi, supervisors: [], technicians: [] }));
    for (const x of people.values()) {
      const sc = x.scope || {}, gs = Array.isArray(sc.groups) && sc.groups.length ? sc.groups : null, sup = Array.isArray(sc.sup) ? sc.sup : [];
      const one = { username: x.username, name: (seen.get(x.username) || {}).name || x.username };
      for (const g of groups) {
        if (x.role !== "viewer" && sup.includes(g.id) && matrix.approve.approve) g.supervisors.push(one);
        if (x.role === "input" && (!gs || gs.includes(g.id)) && matrix.input.create) g.technicians.push(one);
      }
    }
    for (const g of groups) for (const k of ["supervisors", "technicians"]) g[k].sort((a, b) => a.name.localeCompare(b.name, "vi"));
    res.json({ groups });
  }));

  app.get("/api/forms/:code/:version", (req, res) => {
    const f = T.get(req.params.code, Number(req.params.version));
    return f ? res.json({ form: f }) : fail(res, 404, "Không tìm thấy biểu mẫu.");
  });

  app.get("/api/submissions", wrap(async (req, res) => {
    const qs = req.query, cancelled = qs.status === "cancelled";
    const u = req.u, w = [cancelled ? `deleted_at IS NOT NULL AND ${CANCEL_EV.replace(/\bs\./g, "submissions.")}` : "deleted_at IS NULL"], p = [];
    const add = (sql, v) => { p.push(v); w.push(sql.replace("?", "$" + p.length)); };
    if (qs.form) add("form_code = ?", str(qs.form, 40));
    if (qs.group && !qs.form) { const codes = T.FORMS.filter(f => f.group === qs.group).map(f => f.code); p.push(codes); w.push("form_code = ANY($" + p.length + ")"); }
    if (qs.status && ["draft", "submitted", "returned", "approved"].includes(qs.status)) add("status = ?", qs.status);
    if (qs.status === "open") w.push("status IN ('draft', 'returned')");          // phieu dang soan / bi tra lai
    if (qs.shift && T.SHIFTS.includes(qs.shift)) add("shift = ?", qs.shift);
    if (/^\d{4}-\d{2}-\d{2}$/.test(qs.from || "")) add("coalesce(date_to, work_date) >= ?", qs.from);      // phieu nhieu ngay: khoang ngay cua phieu giao voi khoang loc
    if (/^\d{4}-\d{2}-\d{2}$/.test(qs.to || "")) add("work_date <= ?", qs.to);
    if (qs.mine === "1") add("created_by = ?", u.id);
    const myCodes = supCodes(u);                                                     // bieu mau thuoc khu giam sat (null = Admin, moi khu)
    if (qs.area === "mine" && myCodes && u.sup.length < GIDS().length) { p.push(myCodes); w.push("form_code = ANY($" + p.length + ")"); }   // Cho duyet: chi khu toi giam sat
    if (qs.ng === "1") w.push("ng_count > 0");
    if (qs.q) { const s = "%" + str(qs.q, 60).replace(/[\\%_]/g, m => "\\" + m) + "%";
      add("(doc_no ILIKE ? OR header->>'product' ILIKE $X OR header->>'po1' ILIKE $X OR header->>'po2' ILIKE $X OR created_by_name ILIKE $X OR data::text ILIKE $X)".replace(/\$X/g, "$" + (p.length + 1)), s); }
    // User input: chi thay phieu cua minh. Ban nhap cua nguoi khac chi Admin thay.
    if (!u.canView) { p.push(u.id); w.push(`created_by = $${p.length}`); }
    else if (!u.isAdmin) { p.push(u.id); w.push(`(status <> 'draft' OR created_by = $${p.length})`); }
    const size = 30, page = Math.max(1, Math.min(1000, Number(qs.page) || 1));
    const where = w.join(" AND ");
    const total = (await q(`SELECT count(*)::int AS n FROM ${SCHEMA}.submissions WHERE ${where}`, p)).rows[0].n;
    const rows = (await q(`SELECT id, doc_no, form_code, form_version, work_date::text, date_to::text, shift, header, status, ng_count, she_ng_count, revision,
                            created_by, created_by_name, created_at, submitted_at, submitted_by, submitted_by_name, approved_by_name, approved_at,
                            returned_by_name, returned_at, return_reason, deleted_at,
                            coalesce(data->'rows'->0->>'desc', data->'rows'->0->>'point', data->'rows'->0->>'name', data->'rows'->0->>'media', data->'rows'->0->>'lab', '') AS first_sample,
                            (SELECT count(*) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(data->'rows') = 'array' THEN data->'rows' ELSE '[]'::jsonb END) x
                              WHERE coalesce(x->>'desc', x->>'point', x->>'name', x->>'media', '') <> '')::int AS n_samples, ${cancelled ? CANCEL_INFO.replace(/\bs\./g, "submissions.") : "NULL AS cancel_info"}, edit_count, last_edit_by_name, last_edit_at, (result->>'total')::int AS total, (result->>'done')::int AS done
                           FROM ${SCHEMA}.submissions WHERE ${where}
                           ORDER BY ${qs.status === "submitted" ? "submitted_at ASC, id ASC" : cancelled ? "deleted_at DESC, id DESC" : "work_date DESC, id DESC"} LIMIT ${size} OFFSET ${(page - 1) * size}`, p)).rows.map(asCancelled);
    const k = (await q(`SELECT
        count(*) FILTER (WHERE status = 'submitted')::int AS pending,
        count(*) FILTER (WHERE status = 'submitted' AND created_by <> $1 AND coalesce(submitted_by, 0) <> $1 AND $2::boolean
                           AND ($3::text[] IS NULL OR form_code = ANY($3::text[])))::int AS to_me,
        count(*) FILTER (WHERE status = 'returned' AND created_by = $1)::int AS returned_mine,
        count(*) FILTER (WHERE status = 'draft' AND created_by = $1)::int AS drafts_mine,
        count(*) FILTER (WHERE status = 'approved' AND date_trunc('month', approved_at) = date_trunc('month', now()))::int AS approved_month,
        count(*) FILTER (WHERE ng_count > 0 AND work_date >= current_date - 30 AND status NOT IN ('draft', 'cancelled'))::int AS ng_30d
      FROM ${SCHEMA}.submissions WHERE deleted_at IS NULL`, [u.id, !!u.canApprove, myCodes])).rows[0];   // to_me: chi phieu khu toi giam sat
    await extraKpi(u, k);
    res.json({ rows: rows.map(r => Object.assign(r, { perms: perms(r, u) })), meta: { page, size, total }, kpi: k });
  }));

  app.post("/api/submissions", wrap(async (req, res) => {
    const u = req.u;
    if (!u.canEdit) return fail(res, 403, "Vai trò của bạn không được lập phiếu.");
    const f = T.active(str((req.body || {}).form, 40));
    if (!f) return fail(res, 400, "Biểu mẫu không hợp lệ.");
    if (!can(u, "create", f.code)) return fail(res, 403, "Biểu mẫu " + f.short + " nằm ngoài khu lập phiếu của bạn (Quản trị → Người dùng).");
    const header = cleanHeader(f, (req.body || {}).header);
    if (!header.date) header.date = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);   // gio Viet Nam
    if (!header.shift && !f.noHead) return fail(res, 400, "Chọn ca làm việc.");
    const row = await tx(async c => {
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [SCHEMA + ":" + f.short + header.date]);
      const pre = f.short + "-" + header.date.slice(2).replace(/-/g, "") + "-";
      const n = (await c.query(`SELECT count(*)::int AS n FROM ${SCHEMA}.submissions WHERE doc_no LIKE $1`, [pre + "%"])).rows[0].n;
      const sd = f.std ? { acnTarget: String(f.std.acnTarget), acnTol: String(f.std.acnTol), acnDiff: "2", moistMax: String(f.std.moistMax), moistDiff: "0.1" } : {};
      const data = f.kind === "record" ? { rows: [{}], qrows: [{}], std: sd, startNo: 0, extra: {}, ...(f.stock ? { stock: cleanStock(f, {}) } : {}) }
        : f.kind === "grid" ? Core.blankGrid(f) : { values: {}, extra: {} };
      const result = Core.evaluate(f, Object.assign({ header }, data), []);
      const r = await c.query(`INSERT INTO ${SCHEMA}.submissions (doc_no, form_code, form_version, work_date, shift, header, data, result,
                                created_by, created_by_user, created_by_name, updated_by, updated_by_name)
                               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$9,$11) RETURNING id, doc_no`,
        [pre + String(n + 1).padStart(2, "0"), f.code, f.version, header.date, header.shift, header, data, result, u.id, u.user, u.name]);
      await event(c, r.rows[0].id, u, "create", null, { form: f.code }, req);
      return r.rows[0];
    });
    res.status(201).json(row);
  }));

  // So me da co cua cac ca truoc cung PO (1) -> me dau tien cua phieu nay se la start + 1
  app.get("/api/po-batches", wrap(async (req, res) => {
    const f = T.active(str(req.query.form, 40));
    if (!f || f.kind !== "record") return fail(res, 400, "Biểu mẫu không hợp lệ.");
    const header = { po1: str(req.query.po, 120), date: /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || "") ? req.query.date : "", shift: str(req.query.shift, 3) };
    const id = /^\d{1,15}$/.test(String(req.query.id || "")) ? req.query.id : null;
    res.json({ start: await startNoFor(pool, f, header, id) });
  }));

  // Ten san pham theo PO: lay tu phieu gan nhat cung PO (1) (dung cho F.017 tu dien Product name)
  app.get("/api/po-product", wrap(async (req, res) => {
    const po = str(req.query.po, 120).trim();
    if (!po) return res.json({ product: "" });
    const r = await pool.query(`SELECT header->>'product' AS product FROM ${SCHEMA}.submissions WHERE deleted_at IS NULL AND lower(btrim(header->>'po1')) = lower($1) AND coalesce(btrim(header->>'product'), '') <> '' ORDER BY id DESC LIMIT 1`, [po]);
    res.json({ product: r.rows[0] ? r.rows[0].product : "" });
  }));

  // Huy phieu: chi User admin; huy duoc moi trang thai; khong khoi phuc. Ho tro huy nhieu phieu cung luc.
  async function cancelDocs(req, res, ids) {
    const u = req.u, reason = str((req.body || {}).reason, BIG).trim();
    if (!u.isAdmin) return fail(res, 403, "Chỉ User admin được hủy phiếu.");
    if (reason.length < 5) return fail(res, 400, "Ghi rõ lý do hủy phiếu (tối thiểu 5 ký tự).");
    ids = [...new Set(ids.map(String).filter(x => /^\d{1,15}$/.test(x)))];
    if (!ids.length || ids.length > 100) return fail(res, 400, "Chọn từ 1 đến 100 phiếu.");
    const out = await tx(async c => {
      const done = [], skipped = [];
      for (const id of ids) {
        const s = (await c.query(`SELECT s.*, ${CANCEL_EV} AS was_cancelled FROM ${SCHEMA}.submissions s WHERE s.id = $1 FOR UPDATE`, [id])).rows[0];
        if (!s || (s.deleted_at && !s.was_cancelled)) { skipped.push({ id: Number(id), why: "Không tìm thấy phiếu." }); continue; }
        if (s.deleted_at) { skipped.push({ id: s.id, doc_no: s.doc_no, why: "Phiếu đã hủy trước đó." }); continue; }
        await c.query(`UPDATE ${SCHEMA}.submissions SET deleted_at = now(), deleted_by = $2, revision = revision + 1, updated_at = now() WHERE id = $1`, [s.id, u.id]);
        await event(c, s.id, u, "delete", reason, { cancel: true, from_status: s.status }, req);
        done.push({ id: s.id, doc_no: s.doc_no });
      }
      return { cancelled: done.length, done, skipped };
    });
    res.json(out);
  }
  // XOA phieu da huy khoi tab Da huy (chi User admin): xoa tung phieu da chon hoac xoa toan bo.
  // Khong can them quyen DELETE cho qa_rw: phieu duoc danh dau da xoa (su kien 'delete' + detail.purge) nen bien mat khoi moi man hinh / API;
  // du lieu goc va nhat ky (ai xoa, luc nao) van con trong CSDL de doi soat (xoa han bang SQL neu can).
  async function purgeDocs(req, res, ids, all) {
    const u = req.u;
    if (!u.isAdmin) return fail(res, 403, "Chỉ User admin được xóa phiếu đã hủy.");
    if (!all) {
      ids = [...new Set(ids.map(String).filter(x => /^\d{1,15}$/.test(x)))];
      if (!ids.length || ids.length > 500) return fail(res, 400, "Chọn từ 1 đến 500 phiếu.");
    }
    const out = await tx(async c => {
      const rows = (await c.query(`SELECT s.id, s.doc_no FROM ${SCHEMA}.submissions s WHERE s.deleted_at IS NOT NULL AND ${CANCEL_EV}${all ? "" : " AND s.id = ANY($1::bigint[])"} ORDER BY s.id FOR UPDATE OF s`, all ? [] : [ids])).rows;
      for (const s of rows) await event(c, s.id, u, "delete", "Xóa phiếu đã hủy", { purge: true }, req);
      return { deleted: rows.length, skipped: all ? 0 : ids.length - rows.length };
    });
    res.json(out);
  }
  app.post("/api/submissions/purge", wrap((req, res) => purgeDocs(req, res, Array.isArray((req.body || {}).ids) ? req.body.ids : [], false)));
  app.post("/api/submissions/purge-all", wrap((req, res) => purgeDocs(req, res, [], true)));
  app.post("/api/submissions/cancel", wrap((req, res) => cancelDocs(req, res, Array.isArray((req.body || {}).ids) ? req.body.ids : [])));
  app.post("/api/submissions/:id/cancel", wrap((req, res) => cancelDocs(req, res, [req.params.id])));

  app.get("/api/submissions/:id", wrap(async (req, res) => {
    const s = await loadViewable(pool, req.params.id);
    if (!visible(s, req.u)) return fail(res, 404, "Không tìm thấy phiếu.");
    const ph = await q(`SELECT id, item_key, uploaded_by_name, created_at FROM ${SCHEMA}.photos WHERE submission_id = $1 AND deleted_at IS NULL ORDER BY id`, [s.id]);
    const ev = await q(`SELECT CASE WHEN action = 'delete' AND (detail->>'cancel') = 'true' THEN 'cancel' ELSE action END AS action, actor_name, comment, at, CASE WHEN action IN ('edit_approved', 'edit_request', 'edit_pending') THEN detail->'changes' WHEN action = 'copy' THEN detail WHEN action = 'delete' AND (detail->>'cancel') = 'true' THEN detail END AS detail
                        FROM ${SCHEMA}.events WHERE submission_id = $1 AND action NOT IN ('save', 'photo_add', 'photo_del') ORDER BY at, id`, [s.id]);
    s.work_date = (formOf(s) || {}).noHead ? dstr(s.work_date) : s.header.date || s.work_date;   // noHead: ngay ghi trong phieu
    const per = perms(s, req.u);
    const er = s.status === "approved" ? await pendingReq(pool, s.id) : null;                       // yeu cau sua dang cho duyet
    if (er) { per.editApproved = false; er.canDecide = canDecideEdit(s, req.u, er); er.canWithdraw = er.requested_by === req.u.id || req.u.isAdmin; delete er.data; delete er.header; }
    res.json({ sub: s, form: formOf(s), photos: ph.rows, events: ev.rows, perms: per, editReq: er });
  }));

  // Luu nhap (draft / returned)
  app.put("/api/submissions/:id", wrap(async (req, res) => {
    const u = req.u, b = req.body || {};
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (!editable(s, u)) return [403, s.status === "submitted" ? "Phiếu đang chờ duyệt, không sửa được." : s.status === "approved" ? "Phiếu đã duyệt, không sửa được." : "Bạn không được sửa phiếu này."];
      if (Number(b.revision) !== s.revision) return [409, "Phiếu vừa được người khác cập nhật. Tải lại trang để xem bản mới nhất."];
      const f = formOf(s);
      const header = cleanHeader(f, f.noHead ? s.header : b.header);
      if (!header.date || (!header.shift && !f.noHead)) return [400, "Ngày và ca là bắt buộc."];
      const data = cleanData(f, b.data, await startNoFor(c, f, header, s.id), { allow: canStock(u), prev: (s.data || {}).stock });
      const result = Core.evaluate(f, Object.assign({ header }, data), await photoKeys(c, s.id));
      const r = await c.query(`UPDATE ${SCHEMA}.submissions SET header = $2, data = $3, result = $4, ng_count = $5, she_ng_count = $6,
                                 work_date = $7, shift = $8, revision = revision + 1, updated_by = $9, updated_by_name = $10, updated_at = now(), date_to = $11
                               WHERE id = $1 RETURNING revision`,
        [s.id, header, data, result, result.ng, result.she_ng, workDate(f, header, data), header.shift, u.id, u.name, dateSpan(f, header, data)[1]]);
      await event(c, s.id, u, "save", null, null, req);
      return [200, { revision: r.rows[0].revision, result, startNo: data.startNo }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));

  app.post("/api/submissions/:id/submit", wrap(async (req, res) => {
    const u = req.u, b = req.body || {};
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (!editable(s, u)) return [403, "Bạn không được gửi duyệt phiếu này."];
      if (Number(b.revision) !== s.revision) return [409, "Phiếu vừa được người khác cập nhật. Tải lại trang."];
      const result = Core.evaluate(formOf(s), Object.assign({ header: s.header }, s.data), await photoKeys(c, s.id));
      if (result.missing.length) return [400, "Phiếu chưa đủ thông tin.", { missing: result.missing }];
      const bad = badDates(formOf(s), s.data || {});
      if (bad.length) return [400, "Ngày không hợp lệ (dd/mm/yyyy): " + bad.slice(0, 5).join("; ") + (bad.length > 5 ? " … (" + bad.length + " ô)" : "")];
      missCache.at = 0;                                                                  // danh sach Thieu ho so tinh lai
      await c.query(`UPDATE ${SCHEMA}.submissions SET status = 'submitted', result = $2, ng_count = $3, she_ng_count = $4,
                       submitted_by = $5, submitted_by_name = $6, submitted_at = now(), revision = revision + 1, updated_at = now(), submit_sig = $7
                     WHERE id = $1`, [s.id, result, result.ng, result.she_ng, u.id, u.name, await sigNow(c, u.user)]);   // chu ky nguoi gui (chup lai)
      await event(c, s.id, u, "submit", str(b.comment, BIG) || null, { ng: result.ng, she_ng: result.she_ng }, req);
      return [200, { ok: true }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1], out[2]);
  }));

  app.post("/api/submissions/:id/approve", wrap(async (req, res) => {
    const u = req.u, comment = str((req.body || {}).comment, BIG).trim();
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (s.status !== "submitted") return [409, "Phiếu không ở trạng thái chờ duyệt."];
      if ((req.body || {}).revision !== undefined && Number(req.body.revision) !== s.revision) return [409, "Phiếu vừa được người lập sửa sau khi bạn mở — tải lại trang (F5) để xem bản mới rồi mới duyệt."];
      if (!u.canApprove) return [403, "Bạn không giám sát khu nào (Admin gán ở Quản trị → Người dùng)."];
      if (!can(u, "approve", s.form_code)) return [403, "Biểu mẫu này không thuộc khu bạn giám sát."];
      if (u.id === s.submitted_by || u.id === s.created_by) return [403, "Không được tự phê duyệt phiếu do mình lập hoặc gửi."];
      if ((await c.query(`SELECT 1 FROM ${SCHEMA}.events WHERE submission_id = $1 AND action = 'edit_pending' AND actor_id = $2 AND at > coalesce($3, '-infinity'::timestamptz) LIMIT 1`, [s.id, u.id, s.submitted_at])).rows.length)
        return [403, "Bạn đã sửa phiếu này khi đang chờ duyệt — cần Giám sát / Admin khác duyệt."];
      if ((s.ng_count > 0 || s.she_ng_count > 0) && comment.length < 5) return [400, "Phiếu có hạng mục Không đạt: ghi ý kiến / hành động xử lý trước khi duyệt."];
      await c.query(`UPDATE ${SCHEMA}.submissions SET status = 'approved', approved_by = $2, approved_by_name = $3, approved_at = now(),
                       approve_comment = $4, revision = revision + 1, updated_at = now(), approve_sig = $5 WHERE id = $1`, [s.id, u.id, u.name, comment || null, await sigNow(c, u.user)]);
      await event(c, s.id, u, "approve", comment || null, { ng: s.ng_count }, req);
      return [200, { ok: true }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));

  app.post("/api/submissions/:id/return", wrap(async (req, res) => {
    const u = req.u, reason = str((req.body || {}).reason, BIG).trim();
    if (reason.length < 5) return fail(res, 400, "Ghi rõ lý do trả lại (tối thiểu 5 ký tự).");
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (s.status !== "submitted") return [409, "Phiếu không ở trạng thái chờ duyệt."];
      if (!canDecide(s, u)) return [403, !u.canApprove ? "Bạn không có quyền phê duyệt." : !can(u, "approve", s.form_code) ? "Biểu mẫu này không thuộc khu bạn giám sát." : "Không được tự xử lý phiếu do mình lập hoặc gửi."];
      await c.query(`UPDATE ${SCHEMA}.submissions SET status = 'returned', returned_by = $2, returned_by_name = $3, returned_at = now(),
                       return_reason = $4, revision = revision + 1, updated_at = now() WHERE id = $1`, [s.id, u.id, u.name, reason]);
      await event(c, s.id, u, "return", reason, null, req);
      return [200, { ok: true }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));

  // Mo lai phieu da duyet (truong phong / quan tri) - phieu ve trang thai Tra lai de sua va duyet lai
  app.post("/api/submissions/:id/reopen", wrap(async (req, res) => {
    const u = req.u, reason = str((req.body || {}).reason, BIG).trim();
    if (!u.canReopen) return fail(res, 403, "Chỉ User admin được mở lại phiếu đã duyệt.");
    if (reason.length < 5) return fail(res, 400, "Ghi rõ lý do mở lại.");
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (s.status !== "approved") return [409, "Chỉ mở lại được phiếu đã duyệt."];
      await c.query(`UPDATE ${SCHEMA}.submissions SET status = 'returned', returned_by = $2, returned_by_name = $3, returned_at = now(),
                       return_reason = $4, approved_by = NULL, approved_by_name = NULL, approved_at = NULL, approve_comment = NULL, approve_sig = NULL,
                       revision = revision + 1, updated_at = now() WHERE id = $1`, [s.id, u.id, u.name, "Mở lại: " + reason]);
      await event(c, s.id, u, "reopen", reason, { approved_by: s.approved_by_name, approved_at: s.approved_at }, req);
      return [200, { ok: true }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));

  // So sanh truoc / sau de ghi vao nhat ky khi sua phieu da duyet
  function diffDoc(f, before, after) {
    const out = [], RES = { ok: "Đạt", ng: "Không đạt", na: "N/A", "": "(trống)" };
    for (const h of f.header) {
      const a = String((before.header || {})[h.key] || ""), b = String((after.header || {})[h.key] || "");
      if (a !== b) out.push({ k: "h:" + h.key, label: h.vi, from: a || "(trống)", to: b || "(trống)" });
    }
    if (f.kind === "record") {
      const show = r => (r || []).filter(x => x && Object.values(x).some(v => String(v || "").trim())).map(x => JSON.stringify(x));
      const pairs = [["rows", "Bảng mẻ rang", "Mẻ"], ["qrows", "Bảng kiểm tra chất lượng", "Mẫu"]];
      for (const [key, label, unit] of pairs) {
        const A = show(before.data[key]), B = show(after.data[key]);
        if (A.join("|") !== B.join("|")) {
          const n = Math.max(A.length, B.length), changed = [];
          for (let i = 0; i < n; i++) if (A[i] !== B[i]) changed.push(unit + " " + (i + 1));
          out.push({ k: key, label, from: A.length + " dòng", to: B.length + " dòng", detail: changed.slice(0, 20).join(", ") });
        }
      }
      if (f.stock) {
        const A = JSON.stringify((before.data || {}).stock || {}), B = JSON.stringify((after.data || {}).stock || {});
        if (A !== B) out.push({ k: "stock", label: "Bảng Stocking", from: "(trước khi sửa)", to: "(đã chỉnh)" });
      }
      for (const k of ["chaff", "stone"]) {
        const a = String((before.data.extra || {})[k] || ""), b = String((after.data.extra || {})[k] || "");
        if (a !== b) out.push({ k: "extra:" + k, label: k === "chaff" ? "Impurities – Chaff" : "Impurities – Stone", from: a || "(trống)", to: b || "(trống)" });
      }
    } else if (f.kind === "grid") {
      /* 18/11/2026 (tab History changes): so tung O cua bang - "Bang · Dong n · Cot: truoc -> sau"; toi da 60 o / bang, con lai gom 1 dong */
      const v = x => String(x === undefined || x === null ? "" : x).trim();
      const has = x => x && Object.keys(x).some(k => k !== "_id" && v(x[k]));
      for (const t of f.tables) {
        const A = (before.data[t.key] || []).map(x => (has(x) ? x : null)), B = (after.data[t.key] || []).map(x => (has(x) ? x : null));   // so theo vi tri dong (dong trong = khong co)
        const tl = t.title ? t.title + " · " : "", rl = t.rowLabel || "Dòng", cells = [];
        const colOf = k => { const m = /^(.*)__(\d+)$/.exec(k), c = t.cols.find(x => x.k === (m ? m[1] : k));
          return c ? c.vi + (m ? " (" + ((t.repLabels || [])[Number(m[2]) - 1] || "lần " + m[2]) + ")" : "") : k; };
        const sum = r => Object.keys(r).filter(k => k !== "_id" && v(r[k])).map(k => colOf(k) + " " + v(r[k])).join(" · ").slice(0, 300);
        const n = Math.max(A.length, B.length);
        for (let i = 0; i < n; i++) {
          const a = A[i] || {}, b = B[i] || {};
          if (!A[i] && !B[i]) continue;
          if (!A[i] || !B[i]) { cells.push({ k: t.key + ":" + i, label: tl + rl + " " + (i + 1), from: A[i] ? sum(A[i]) : "(không có)", to: B[i] ? "thêm: " + sum(B[i]) : "(xóa dòng)" }); continue; }
          for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
            if (k === "_id" || v(a[k]) === v(b[k])) continue;
            cells.push({ k: t.key + ":" + i + ":" + k, label: tl + rl + " " + (i + 1) + " · " + colOf(k), from: v(a[k]) || "(trống)", to: v(b[k]) || "(trống)" });
          }
        }
        if (cells.length > 60) { const more = cells.length - 60; cells.length = 60; cells.push({ k: t.key + ":more", label: t.title || "Bảng", from: "…", to: "…", detail: "còn " + more + " ô khác thay đổi" }); }
        out.push(...cells);
      }
      for (const fl of f.fields || []) {
        const a = String((before.data.extra || {})[fl.k] || ""), b = String((after.data.extra || {})[fl.k] || "");
        if (a !== b) out.push({ k: "extra:" + fl.k, label: fl.vi, from: a || "(trống)", to: b || "(trống)" });
      }
    } else {
      for (const it of f.items) {
        const A = (before.data.values || {})[it.k] || {}, B = (after.data.values || {})[it.k] || {};
        const fa = it.t === "num" ? (A.r === "na" ? "N/A" : A.v || "(trống)") : RES[A.r || ""];
        const fb = it.t === "num" ? (B.r === "na" ? "N/A" : B.v || "(trống)") : RES[B.r || ""];
        if (fa !== fb) out.push({ k: it.k, label: "Mục " + (it.group ? it.group + " " : "") + it.no, from: fa, to: fb });
        if (String(A.note || "") !== String(B.note || "")) out.push({ k: it.k, label: "Ghi chú mục " + (it.group ? it.group + " " : "") + it.no, from: A.note || "(trống)", to: B.note || "(trống)" });
      }
    }
    const na = String((before.data.extra || {}).note || ""), nb = String((after.data.extra || {}).note || "");
    if (na !== nb) out.push({ k: "note", label: "Ghi chú chung", from: na || "(trống)", to: nb || "(trống)" });
    return out;
  }

  // Sua phieu DA DUYET: Supervisor/Leadman, truong phong, quan tri. Bat buoc ly do; luu ban truoc khi sua + danh sach thay doi.
  // Phieu van o trang thai Da duyet, them dau "Sua sau duyet (lan n)".
  // Chinh rieng bang Stocking (F.007 ban 3) khi phieu dang soan / bi tra lai / cho duyet: chi User approve hoac User admin.
  // Phieu da duyet: dung "Sua sau duyet" (co ly do + nhat ky truoc / sau). Khong doi revision de khong chan nguoi lap dang luu.
  app.put("/api/submissions/:id/stock", wrap(async (req, res) => {
    const u = req.u;
    if (!canStockSide(u)) return fail(res, 403, "Chỉ Giám sát hoặc Admin được chỉnh riêng bảng Stocking của phiếu đã gửi.");
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (!can(u, "approve", s.form_code)) return [403, "Biểu mẫu này không thuộc khu bạn giám sát."];
      const f = formOf(s);
      if (!f.stock) return [400, "Biểu mẫu này không có bảng Stocking."];
      if (s.status === "approved") return [409, "Phiếu đã duyệt: dùng chức năng Sửa sau duyệt (có ghi lý do)."];
      const data = Object.assign({}, s.data, { stock: cleanStock(f, (req.body || {}).stock) });
      const result = Core.evaluate(f, Object.assign({ header: s.header }, data), await photoKeys(c, s.id));
      await c.query(`UPDATE ${SCHEMA}.submissions SET data = $2, result = $3, updated_by = $4, updated_by_name = $5, updated_at = now() WHERE id = $1`, [s.id, data, result, u.id, u.name]);
      await event(c, s.id, u, "save", "Chỉnh bảng Stocking", { stock: true }, req);
      return [200, { ok: true, stock: data.stock, result }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));
  /* 18/11/2026 (audit): sua phieu DA DUYET = YEU CAU SUA -> Giam sat khu / Admin (khac nguoi yeu cau, khac nguoi lap/gui) duyet moi ap dung.
     Trong luc cho, ban da duyet van la ban hieu luc. Duyet: ap gia tri moi, edit_count + 1 (Rev), chu ky duyet moi, luu ban truoc + o da sua (edit_marks, to xanh). */
  // KPI them (18/11/2026): yeu cau sua cho toi duyet, bieu mau cho Manager duyet, phieu con thieu theo tan suat
  async function extraKpi(u, k) {
    const er = (await q(`SELECT er.requested_by, s.form_code, s.submitted_by FROM ${SCHEMA}.edit_requests er JOIN ${SCHEMA}.submissions s ON s.id = er.submission_id
                          WHERE er.status = 'pending' AND s.deleted_at IS NULL`)).rows;
    k.edit_req = er.filter(x => can(u, "editApproved", x.form_code) && x.requested_by !== u.id && x.submitted_by !== u.id).length;
    k.tpl_review = u.isManager ? (await q(`SELECT count(*)::int AS n FROM ${SCHEMA}.templates WHERE status = 'draft' AND review_status = 'pending' AND coalesce(submitted_by, 0) <> $1`, [u.id])).rows[0].n : 0;
    try { k.missing = (await missingFor(u)).length; } catch (e) { k.missing = 0; }
  }
  /* 20/11/2026: SUA PHIEU DANG CHO DUYET - nguoi lap / nguoi gui (con quyen Lap khu do) hoac Admin. Phieu van Cho duyet; luu "truoc -> sau" (event edit_pending);
     nguoi duyet dang mo ban cu se bi chan duyet (kiem revision) va phai tai lai. */
  const canPendingEdit = (s, u) => s.status === "submitted" && (u.isAdmin || ((s.created_by === u.id || s.submitted_by === u.id) && can(u, "create", s.form_code)));
  app.put("/api/submissions/:id/pending-edit", wrap(async (req, res) => {
    const u = req.u, b = req.body || {}, note = str(b.reason, BIG).trim();
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (s.status !== "submitted") return [409, "Phiếu không còn ở trạng thái Chờ duyệt (có thể vừa được duyệt / trả lại). Tải lại trang."];
      if (!canPendingEdit(s, u)) return [403, "Chỉ người lập / gửi phiếu hoặc Admin được sửa phiếu đang chờ duyệt."];
      if (Number(b.revision) !== s.revision) return [409, "Phiếu vừa được người khác cập nhật. Tải lại trang."];
      const f = formOf(s);
      const header = cleanHeader(f, f.noHead ? s.header : b.header);
      if (!header.date || (!header.shift && !f.noHead)) return [400, "Ngày và ca là bắt buộc."];
      const data = cleanData(f, b.data, (s.data || {}).startNo || 0, { allow: canStock(u), prev: (s.data || {}).stock });
      const result = Core.evaluate(f, Object.assign({ header }, data), await photoKeys(c, s.id));
      if (result.missing.length) return [400, "Phiếu đang chờ duyệt vẫn phải đầy đủ.", { missing: result.missing }];
      const bad = badDates(f, data);
      if (bad.length) return [400, "Ngày không hợp lệ (dd/mm/yyyy): " + bad.slice(0, 5).join("; ")];
      const changes = diffDoc(f, { header: s.header, data: s.data }, { header, data });
      if (!changes.length) return [400, "Không có thay đổi nào."];
      const r = await c.query(`UPDATE ${SCHEMA}.submissions SET header = $2, data = $3, result = $4, ng_count = $5, she_ng_count = $6, work_date = $7, shift = $8,
                                 revision = revision + 1, updated_by = $9, updated_by_name = $10, updated_at = now(), date_to = $11 WHERE id = $1 RETURNING revision`,
        [s.id, header, data, result, result.ng, result.she_ng, workDate(f, header, data), header.shift, u.id, u.name, dateSpan(f, header, data)[1]]);
      await event(c, s.id, u, "edit_pending", note || null, { changes, before: { header: s.header, data: s.data } }, req);
      missCache.at = 0;
      return [200, { revision: r.rows[0].revision, changes }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1], out[2]);
  }));
  const canRequestEdit = (s, u) => s.status === "approved" && (can(u, "editApproved", s.form_code) || (s.created_by === u.id && can(u, "create", s.form_code)));
  const canDecideEdit = (s, u, er) => can(u, "editApproved", s.form_code) && u.id !== er.requested_by && u.id !== s.submitted_by;
  const pendingReq = async (c, sid) => (await c.query(`SELECT * FROM ${SCHEMA}.edit_requests WHERE submission_id = $1 AND status = 'pending'`, [sid])).rows[0] || null;
  app.put("/api/submissions/:id/approved-edit", (req, res) => fail(res, 410, "Bản mới: sửa phiếu đã duyệt phải gửi Yêu cầu sửa để Giám sát / Admin duyệt. Tải lại trang (F5)."));
  app.post("/api/submissions/:id/edit-request", wrap(async (req, res) => {
    const u = req.u, b = req.body || {}, reason = str(b.reason, BIG).trim();
    if (reason.length < 5) return fail(res, 400, "Ghi rõ lý do sửa (tối thiểu 5 ký tự).");
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (s.status !== "approved") return [409, "Chỉ gửi yêu cầu sửa cho phiếu đã duyệt."];
      if (!canRequestEdit(s, u)) return [403, "Bạn không được yêu cầu sửa phiếu này (người lập phiếu hoặc giám sát khu của phiếu)."];
      if (Number(b.revision) !== s.revision) return [409, "Phiếu vừa được người khác cập nhật. Tải lại trang."];
      if (await pendingReq(c, s.id)) return [409, "Phiếu đang có một yêu cầu sửa chờ duyệt. Chờ duyệt xong hoặc rút yêu cầu đó."];
      const f = formOf(s);
      const header = cleanHeader(f, f.noHead ? s.header : b.header);
      if (!header.date || (!header.shift && !f.noHead)) return [400, "Ngày và ca là bắt buộc."];
      const data = cleanData(f, b.data, (s.data || {}).startNo || 0, { allow: canStock(u), prev: (s.data || {}).stock });
      const result = Core.evaluate(f, Object.assign({ header }, data), await photoKeys(c, s.id));
      if (result.missing.length) return [400, "Phiếu sau khi sửa vẫn phải đầy đủ.", { missing: result.missing }];
      const bad = badDates(f, data);
      if (bad.length) return [400, "Ngày không hợp lệ (dd/mm/yyyy): " + bad.slice(0, 5).join("; ")];
      const changes = diffDoc(f, { header: s.header, data: s.data }, { header, data });
      if (!changes.length) return [400, "Không có thay đổi nào."];
      const r = await c.query(`INSERT INTO ${SCHEMA}.edit_requests (submission_id, base_revision, header, data, changes, reason, requested_by, requested_by_user, requested_by_name)
                               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`, [s.id, s.revision, header, data, JSON.stringify(changes), reason, u.id, u.user, u.name]);
      await event(c, s.id, u, "edit_request", reason, { request: r.rows[0].id, changes }, req);
      return [200, { id: r.rows[0].id, changes }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1], out[2]);
  }));
  async function decideEdit(req, res, action) {
    const u = req.u, comment = str((req.body || {}).comment, BIG).trim();
    if (action === "reject" && comment.length < 5) return fail(res, 400, "Ghi rõ lý do từ chối (tối thiểu 5 ký tự).");
    const out = await tx(async c => {
      const er = (await c.query(`SELECT * FROM ${SCHEMA}.edit_requests WHERE id = $1 FOR UPDATE`, [Number(req.params.rid) || 0])).rows[0];
      if (!er) return [404, "Không tìm thấy yêu cầu sửa."];
      if (er.status !== "pending") return [409, "Yêu cầu này đã được xử lý."];
      const s = await loadSub(c, er.submission_id, true);
      if (!s || s.status !== "approved") return [409, "Phiếu không còn ở trạng thái Đã duyệt."];
      if (action === "withdraw") {
        if (er.requested_by !== u.id && !u.isAdmin) return [403, "Chỉ người gửi yêu cầu được rút."];
        await c.query(`UPDATE ${SCHEMA}.edit_requests SET status = 'withdrawn', decided_by = $2, decided_by_name = $3, decided_at = now() WHERE id = $1`, [er.id, u.id, u.name]);
        await event(c, s.id, u, "edit_withdraw", null, { request: er.id }, req);
        return [200, { ok: true }];
      }
      if (!can(u, "editApproved", s.form_code)) return [403, "Biểu mẫu này không thuộc khu bạn giám sát."];
      if (u.id === er.requested_by) return [403, "Không được tự duyệt yêu cầu sửa do mình gửi — cần Giám sát / Admin khác."];
      if (u.id === s.submitted_by) return [403, "Bạn là người gửi phiếu này nên không duyệt được yêu cầu sửa — cần Giám sát / Admin khác."];
      if (action === "reject") {
        await c.query(`UPDATE ${SCHEMA}.edit_requests SET status = 'rejected', decided_by = $2, decided_by_name = $3, decided_at = now(), decide_comment = $4 WHERE id = $1`, [er.id, u.id, u.name, comment]);
        await event(c, s.id, u, "edit_reject", comment, { request: er.id, by: er.requested_by_name }, req);
        return [200, { ok: true }];
      }
      if (s.revision !== er.base_revision) return [409, "Phiếu đã thay đổi sau khi gửi yêu cầu — từ chối yêu cầu này và gửi yêu cầu mới."];
      const f = formOf(s), header = er.header, data = er.data;
      const result = Core.evaluate(f, Object.assign({ header }, data), await photoKeys(c, s.id));
      const rev = (s.edit_count || 0) + 1, at = new Date().toISOString();
      const marks = Object.assign({}, s.edit_marks || {});
      for (const ch of er.changes || []) if (ch && ch.k && !/:more$/.test(ch.k)) marks[ch.k] = { from: ch.from, to: ch.to, rev, by: er.requested_by_name, ok: u.name, at };
      const r = await c.query(`UPDATE ${SCHEMA}.submissions SET header = $2, data = $3, result = $4, ng_count = $5, she_ng_count = $6,
                                 work_date = $7, shift = $8, revision = revision + 1, updated_by = $9, updated_by_name = $10, updated_at = now(),
                                 edit_count = $11, last_edit_by = $12, last_edit_by_name = $13, last_edit_at = now(), last_edit_reason = $14, date_to = $15,
                                 approved_by = $9, approved_by_name = $10, approved_at = now(), approve_comment = $16, approve_sig = $17, edit_marks = $18
                               WHERE id = $1 RETURNING revision, edit_count`,
        [s.id, header, data, result, result.ng, result.she_ng, workDate(f, header, data), header.shift, u.id, u.name, rev, er.requested_by, er.requested_by_name, er.reason,
         dateSpan(f, header, data)[1], "Duyệt sửa Rev " + rev + (comment ? ": " + comment : ""), await sigNow(c, u.user), JSON.stringify(marks)]);
      await c.query(`UPDATE ${SCHEMA}.edit_requests SET status = 'approved', decided_by = $2, decided_by_name = $3, decided_at = now(), decide_comment = $4 WHERE id = $1`, [er.id, u.id, u.name, comment || null]);
      await event(c, s.id, u, "edit_approved", er.reason, { changes: er.changes, request: er.id, requested_by: er.requested_by_name, rev,
        before: { header: s.header, data: s.data, approved_by: s.approved_by_name, approved_at: s.approved_at } }, req);
      return [200, { revision: r.rows[0].revision, edit_count: r.rows[0].edit_count }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1], out[2]);
  }
  app.post("/api/edit-requests/:rid/approve", wrap((req, res) => decideEdit(req, res, "approve")));
  app.post("/api/edit-requests/:rid/reject", wrap((req, res) => decideEdit(req, res, "reject")));
  app.post("/api/edit-requests/:rid/withdraw", wrap((req, res) => decideEdit(req, res, "withdraw")));
  // Danh sach yeu cau sua cho duyet (cho Giam sat / Admin: khu minh giam sat; nguoi khac: yeu cau cua minh)
  app.get("/api/edit-requests", wrap(async (req, res) => {
    const u = req.u;
    const r = await q(`SELECT er.id, er.submission_id AS sid, er.reason, er.changes, er.requested_by, er.requested_by_name, er.requested_at,
                              s.doc_no, s.form_code, s.work_date, s.date_to, s.submitted_by, s.created_by, s.status
                         FROM ${SCHEMA}.edit_requests er JOIN ${SCHEMA}.submissions s ON s.id = er.submission_id
                        WHERE er.status = 'pending' AND s.deleted_at IS NULL ORDER BY er.requested_at`);
    const rows = r.rows.filter(x => can(u, "editApproved", x.form_code) || x.requested_by === u.id).map(x => Object.assign(x, {
      short: (T.active(x.form_code) || {}).short || x.form_code, work_date: dstr(x.work_date), date_to: x.date_to ? dstr(x.date_to) : "",
      canDecide: can(u, "editApproved", x.form_code) && u.id !== x.requested_by && u.id !== x.submitted_by }));
    res.json({ rows, to_me: rows.filter(x => x.canDecide).length });
  }));

  // Sao chep phieu: tao ban nhap moi cung bieu mau, chep ket qua / ghi chu (khong chep anh). Ngay + ca do nguoi dung chon.
  app.post("/api/submissions/:id/copy", wrap(async (req, res) => {
    const u = req.u, b = req.body || {};
    if (!u.canCopy) return fail(res, 403, "Vai trò của bạn không được sao chép phiếu.");
    const src = await loadViewable(pool, req.params.id);
    if (!visible(src, u)) return fail(res, 404, "Không tìm thấy phiếu.");
    const f = T.active(src.form_code);
    if (!f) return fail(res, 400, "Biểu mẫu này không còn sử dụng.");
    if (!can(u, "create", f.code)) return fail(res, 403, "Biểu mẫu " + f.short + " nằm ngoài khu lập phiếu của bạn.");
    const header = f.noHead ? cleanHeader(f, {}) : cleanHeader(f, Object.assign({}, src.header, b.header || {}));   // noHead: ngay lap = hom nay
    if (!header.date) header.date = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    if (!header.shift && !f.noHead) return fail(res, 400, "Chọn ca làm việc.");
    const data = cleanData(f, src.data, undefined, { allow: canStock(u), prev: {} });                       // chi giu cac hang muc co trong phien ban dang dung
    const row = await tx(async c => {
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [SCHEMA + ":" + f.short + header.date]);
      const pre = f.short + "-" + header.date.slice(2).replace(/-/g, "") + "-";
      const n = (await c.query(`SELECT count(*)::int AS n FROM ${SCHEMA}.submissions WHERE doc_no LIKE $1`, [pre + "%"])).rows[0].n;
      if (f.kind === "record") data.startNo = await startNoFor(c, f, header, null);
      const result = Core.evaluate(f, Object.assign({ header }, data), []);
      const r = await c.query(`INSERT INTO ${SCHEMA}.submissions (doc_no, form_code, form_version, work_date, shift, header, data, result, ng_count, she_ng_count,
                                created_by, created_by_user, created_by_name, updated_by, updated_by_name, copied_from, date_to)
                               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$11,$13,$14,$15) RETURNING id, doc_no`,
        [pre + String(n + 1).padStart(2, "0"), f.code, f.version, workDate(f, header, data), header.shift, header, data, result, result.ng, result.she_ng, u.id, u.user, u.name, src.id, dateSpan(f, header, data)[1]]);
      await event(c, r.rows[0].id, u, "copy", null, { from: src.doc_no }, req);
      return r.rows[0];
    });
    res.status(201).json(row);
  }));

  app.delete("/api/submissions/:id", wrap(async (req, res) => {
    const u = req.u;
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (!perms(s, u).remove) return [403, "Chỉ xóa được bản nháp chưa từng gửi duyệt."];
      await c.query(`UPDATE ${SCHEMA}.submissions SET deleted_at = now(), deleted_by = $2 WHERE id = $1`, [s.id, u.id]);
      await event(c, s.id, u, "delete", null, null, req);
      return [200, { ok: true }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));

  /* ---------- Anh hien trang ---------- */
  const MAGIC = [["image/jpeg", [0xff, 0xd8, 0xff]], ["image/png", [0x89, 0x50, 0x4e, 0x47]], ["image/webp", [0x52, 0x49, 0x46, 0x46]]];

  /* ---------- Chu ky nguoi dung (11/11/2026) ----------
     signers(username): chuc vu, sig_id (anh rieng hien hanh) hoac use_rca = dung chung chu ky trong Nhom ky cua app RCA (schema qa_rca, chi DOC,
     giong V&V Plan). Khi gui duyet / phe duyet: sigNow() chup anh hien hanh thanh 1 dong sig_images bat bien (anh RCA cung duoc chep sang) ->
     doi chu ky sau nay khong doi phieu da ky. Admin sua chu ky moi nguoi; moi nguoi tu sua chu ky cua minh. */
  const RCA_SCHEMA = String(process.env.RCA_SCHEMA || "qa_rca").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const VV_SCHEMA = String(process.env.VV_SCHEMA || "qa_validation_plan").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const EXT = { rca: { schema: RCA_SCHEMA, label: "RCA" }, vv: { schema: VV_SCHEMA, label: "V&V Plan" } };
  const SIG_MAX = 500 * 1024;
  const parseImg = dataUrl => {
    const m = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
    if (!m) return null;
    const buf = Buffer.from(m[2], "base64"), kind = MAGIC.find(([, sig]) => sig.every((x, i) => buf[i] === x));
    return kind && kind[0] === m[1] && buf.length <= SIG_MAX ? { mime: m[1], buf } : null;
  };
  /* Anh chu ky hien hanh cua 1 tai khoan trong Nhom ky cua app khac (records: signer/<username>.sigKey -> sig/<key>.img), chi DOC.
     app = "rca" | "vv" (V&V Plan; nguoi ky V&V "dung chung RCA" -> lay ben RCA). null neu chua co / khong doc duoc schema. */
  async function extSig(c, username, app) {
    const E = EXT[app]; if (!E) return null;
    const own = !c; if (own) c = await pool.connect();
    try {
      if (!own) await c.query("SAVEPOINT ext_sig");
      const r = (await c.query(`SELECT s.data->>'sigFrom' AS sfrom, g.data->>'img' AS img FROM ${E.schema}.records s
                                  LEFT JOIN ${E.schema}.records g ON g.collection = 'sig' AND g.key = s.data->>'sigKey' AND NOT g.deleted
                                  WHERE s.collection = 'signer' AND lower(s.key) = $1 AND NOT s.deleted`, [username])).rows[0];
      if (!own) await c.query("RELEASE SAVEPOINT ext_sig");
      if (r && !r.img && r.sfrom === "rca" && app === "vv") return extSig(own ? null : c, username, "rca");
      return r && r.img ? parseImg(r.img) : null;
    } catch (e) { if (!own) await c.query("ROLLBACK TO SAVEPOINT ext_sig").catch(() => {}); return null; }
    finally { if (own) c.release(); }
  }
  const rcaSig = (c, username) => extSig(c, username, "rca");
  async function extSigners(app) {                          // tai khoan co chu ky ben app khac (cho nut "lay cho nguoi chua co")
    const E = EXT[app]; if (!E) return [];
    try { return (await q(`SELECT DISTINCT lower(key) AS u FROM ${E.schema}.records WHERE collection = 'signer' AND NOT deleted
                            AND (coalesce(data->>'sigKey', '') <> '' OR data->>'sigFrom' = 'rca')`)).rows.map(r => r.u); }
    catch (e) { return []; }
  }
  async function sigNow(c, user) {                        // id anh chu ky de gan vao phieu (null = chua co chu ky)
    const un = String(user || "").toLowerCase();
    const sg = (await c.query(`SELECT sig_id, use_rca FROM ${SCHEMA}.signers WHERE username = $1`, [un])).rows[0];
    if (!sg) return null;
    if (!sg.use_rca) return sg.sig_id || null;
    const im = await rcaSig(c, un);
    if (!im) return sg.sig_id || null;                    // RCA khong doc duoc: dung anh rieng neu co
    const last = (await c.query(`SELECT id, bytes FROM ${SCHEMA}.sig_images WHERE username = $1 AND source = 'rca' ORDER BY id DESC LIMIT 1`, [un])).rows[0];
    if (last && Buffer.compare(last.bytes, im.buf) === 0) return last.id;
    return (await c.query(`INSERT INTO ${SCHEMA}.sig_images (username, mime, bytes, size, source, created_by_name) VALUES ($1,$2,$3,$4,'rca','RCA') RETURNING id`,
      [un, im.mime, im.buf, im.buf.length])).rows[0].id;
  }
  const mayEditSig = (u, un) => u.isAdmin || String(u.user).toLowerCase() === un;
  app.get("/api/sig/:id", wrap(async (req, res) => {       // anh chu ky (moi nguoi xem duoc - in tren phieu)
    if (!/^\d{1,15}$/.test(req.params.id)) return fail(res, 404, "Không tìm thấy chữ ký.");
    const r = (await q(`SELECT mime, bytes FROM ${SCHEMA}.sig_images WHERE id = $1`, [req.params.id])).rows[0];
    if (!r) return fail(res, 404, "Không tìm thấy chữ ký.");
    res.setHeader("Content-Type", r.mime); res.setHeader("Cache-Control", "private, max-age=604800, immutable");
    res.setHeader("Content-Security-Policy", "default-src 'none'");
    res.end(r.bytes);
  }));
  const sendExt = app => wrap(async (req, res) => {        // xem truoc / lay chu ky ben RCA hoac V&V Plan
    const un = str(req.params.username, 120).toLowerCase(), a = app || String(req.query.app || "rca");
    if (!EXT[a]) return fail(res, 400, "Nguồn chữ ký không hợp lệ.");
    if (!mayEditSig(req.u, un)) return fail(res, 403, "Không có quyền.");
    const im = await extSig(null, un, a);
    if (!im) return fail(res, 404, "Tài khoản này chưa có chữ ký trong Nhóm ký của " + EXT[a].label + " (hoặc không đọc được app đó).");
    res.setHeader("Content-Type", im.mime); res.setHeader("Cache-Control", "no-store"); res.end(im.buf);
  });
  app.get("/api/rca-sig/:username", sendExt("rca"));
  app.get("/api/ext-sig/:username", sendExt());
  // Admin: chep chu ky tu RCA / V&V cho moi nguoi CHUA co chu ky o QA Form (thanh anh rieng, khong lien ket)
  app.post("/api/signers/import", wrap(async (req, res) => {
    if (!req.u.isAdmin) return fail(res, 403, "Chỉ Admin.");
    const order = ["rca", "vv"], cand = new Map();
    for (const a of order) for (const un of await extSigners(a)) if (!cand.has(un)) cand.set(un, a);
    const have = new Set((await q(`SELECT username FROM ${SCHEMA}.signers WHERE sig_id IS NOT NULL OR use_rca`)).rows.map(r => r.username));
    const done = [], skipped = [];
    for (const [un, first] of cand) {
      if (have.has(un)) continue;
      let im = null, from = first;
      for (const a of [first].concat(order.filter(x => x !== first))) { im = await extSig(null, un, a); if (im) { from = a; break; } }
      if (!im) { skipped.push(un); continue; }
      await tx(async c => {
        const id = (await c.query(`INSERT INTO ${SCHEMA}.sig_images (username, mime, bytes, size, source, created_by_name) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
          [un, im.mime, im.buf, im.buf.length, from, req.u.name])).rows[0].id;
        await c.query(`INSERT INTO ${SCHEMA}.signers (username, sig_id, use_rca, updated_by_name, updated_at) VALUES ($1,$2,false,$3,now())
                       ON CONFLICT (username) DO UPDATE SET sig_id = EXCLUDED.sig_id, use_rca = false, updated_by_name = EXCLUDED.updated_by_name, updated_at = now()`, [un, id, req.u.name]);
      });
      done.push(un + " (" + EXT[from].label + ")");
    }
    if (done.length) await q(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_id, actor_name, detail, ip) VALUES ('signature', 'Lấy từ RCA / V&V', $1, $2, $3, $4)`,
      [req.u.id, req.u.name, JSON.stringify({ changes: ["chép " + done.length + ": " + done.join(", ")] }), ip(req)]);
    res.json({ ok: true, copied: done.length, done, skipped, sources: { rca: (await extSigners("rca")).length, vv: (await extSigners("vv")).length } });
  }));
  app.get("/api/signers", wrap(async (req, res) => {        // Admin: tat ca; nguoi khac: chi cua minh
    const me = String(req.u.user).toLowerCase();
    const rows = (await q(`SELECT username, position, sig_id, use_rca, updated_by_name, updated_at FROM ${SCHEMA}.signers${req.u.isAdmin ? "" : " WHERE username = $1"}`, req.u.isAdmin ? [] : [me])).rows;
    res.json({ signers: rows, rcaSchema: RCA_SCHEMA });
  }));
  app.put("/api/signers/:username", wrap(async (req, res) => {
    const un = str(req.params.username, 120).toLowerCase().trim(), b = req.body || {};
    if (!/^[a-z0-9._@-]{1,60}$/.test(un)) return fail(res, 400, "Tên đăng nhập không hợp lệ.");
    if (!mayEditSig(req.u, un)) return fail(res, 403, "Chỉ Admin hoặc chính người đó được sửa chữ ký.");
    const out = await tx(async c => {
      const cur = (await c.query(`SELECT * FROM ${SCHEMA}.signers WHERE username = $1 FOR UPDATE`, [un])).rows[0] || { sig_id: null, use_rca: false, position: null };
      let sigId = cur.sig_id, what = [];
      if (b.remove) { sigId = null; what.push("xoá ảnh"); }
      else if (b.img) {
        const im = parseImg(b.img);
        if (!im) return [400, "Ảnh chữ ký không hợp lệ (PNG / JPG, tối đa 500 KB)."];
        const from = EXT[b.from] ? b.from : "own";            // "rca" / "vv" = anh chep tu app khac (nut Lay tu ...)
        sigId = (await c.query(`INSERT INTO ${SCHEMA}.sig_images (username, mime, bytes, size, source, created_by_name) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
          [un, im.mime, im.buf, im.buf.length, from, req.u.name])).rows[0].id;
        what.push(from === "own" ? "ảnh mới" : "chép từ " + EXT[from].label);
      }
      const useRca = b.useRca === undefined ? cur.use_rca : !!b.useRca;
      if (useRca && !(await rcaSig(c, un))) return [400, "Tài khoản này chưa có chữ ký trong Nhóm ký của RCA (hoặc không đọc được RCA) — dùng ảnh riêng."];
      if (useRca !== cur.use_rca) what.push(useRca ? "dùng chung RCA" : "dùng ảnh riêng");
      const position = b.position === undefined ? cur.position : str(b.position, 80).trim() || null;
      if (position !== cur.position) what.push("chức vụ");
      await c.query(`INSERT INTO ${SCHEMA}.signers (username, position, sig_id, use_rca, updated_by_name, updated_at) VALUES ($1,$2,$3,$4,$5,now())
                     ON CONFLICT (username) DO UPDATE SET position = EXCLUDED.position, sig_id = EXCLUDED.sig_id, use_rca = EXCLUDED.use_rca,
                       updated_by_name = EXCLUDED.updated_by_name, updated_at = now()`, [un, position, sigId, useRca, req.u.name]);
      if (what.length) await c.query(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_id, actor_name, detail, ip) VALUES ('signature', $1, $2, $3, $4, $5)`,
        [un, req.u.id, req.u.name, JSON.stringify({ changes: what }), ip(req)]);
      return [200, { ok: true, sig_id: sigId, use_rca: useRca, position }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));
  app.post("/api/submissions/:id/photos", wrap(async (req, res) => {
    const u = req.u, b = req.body || {};
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ""));
    if (!m) return fail(res, 400, "Ảnh không hợp lệ (chỉ JPG, PNG, WEBP).");
    const buf = Buffer.from(m[2], "base64");
    const kind = MAGIC.find(([, sig]) => sig.every((x, i) => buf[i] === x));
    if (!kind || kind[0] !== m[1] || (kind[0] === "image/webp" && buf.slice(8, 12).toString() !== "WEBP")) return fail(res, 400, "Tệp không phải ảnh hợp lệ.");
    if (buf.length > PHOTO_MAX) return fail(res, 413, "Ảnh quá lớn (tối đa 2 MB).");
    const out = await tx(async c => {
      const s = await loadSub(c, req.params.id, true);
      if (!s) return [404, "Không tìm thấy phiếu."];
      if (!editable(s, u)) return [403, "Phiếu không ở trạng thái sửa được."];
      const f = formOf(s), key = str(b.item, 64);
      const gm = /^g:([a-z0-9_]{1,20}):([a-z0-9]{1,12}):([a-z0-9_]{1,20})$/.exec(key);   // anh cua 1 mau trong bang (QA Form)
      const okGrid = gm && f.kind === "grid" && f.tables.some(t => t.key === gm[1] && t.cols.some(c => c.k === gm[3] && c.type === "photo")
        && Array.isArray((s.data || {})[t.key]) && s.data[t.key].some(r => r && r._id === gm[2]));
      if (!okGrid && (f.kind !== "check" || !f.items.some(i => i.k === key))) return [400, "Hạng mục không hợp lệ (lưu phiếu rồi thử lại)."];
      const n = (await c.query(`SELECT count(*)::int AS n FROM ${SCHEMA}.photos WHERE submission_id = $1 AND item_key = $2 AND deleted_at IS NULL`, [s.id, key])).rows[0].n;
      if (n >= PHOTOS_PER_ITEM) return [400, "Tối đa " + PHOTOS_PER_ITEM + " ảnh cho mỗi hạng mục."];
      const r = await c.query(`INSERT INTO ${SCHEMA}.photos (submission_id, item_key, mime, bytes, size, uploaded_by, uploaded_by_name)
                               VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, item_key, uploaded_by_name, created_at`, [s.id, key, kind[0], buf, buf.length, u.id, u.name]);
      await event(c, s.id, u, "photo_add", null, { item: key, photo: r.rows[0].id }, req);
      return [201, r.rows[0]];
    });
    return out[0] === 201 ? res.status(201).json(out[1]) : fail(res, out[0], out[1]);
  }));

  app.get("/api/photos/:pid", wrap(async (req, res) => {
    if (!/^\d{1,15}$/.test(req.params.pid)) return fail(res, 404, "Không tìm thấy ảnh.");
    const r = await q(`SELECT p.mime, p.bytes, s.status, s.created_by FROM ${SCHEMA}.photos p JOIN ${SCHEMA}.submissions s ON s.id = p.submission_id
                       WHERE p.id = $1 AND p.deleted_at IS NULL AND s.deleted_at IS NULL`, [req.params.pid]);
    const p = r.rows[0];
    if (!p || !visible(p, req.u)) return fail(res, 404, "Không tìm thấy ảnh.");
    res.setHeader("Content-Type", p.mime);
    res.setHeader("Cache-Control", "private, max-age=86400");
    res.setHeader("Content-Security-Policy", "default-src 'none'");
    res.end(p.bytes);
  }));

  app.delete("/api/photos/:pid", wrap(async (req, res) => {
    const u = req.u;
    if (!/^\d{1,15}$/.test(req.params.pid)) return fail(res, 404, "Không tìm thấy ảnh.");
    const out = await tx(async c => {
      const p = (await c.query(`SELECT id, submission_id, item_key FROM ${SCHEMA}.photos WHERE id = $1 AND deleted_at IS NULL`, [req.params.pid])).rows[0];
      if (!p) return [404, "Không tìm thấy ảnh."];
      const s = await loadSub(c, p.submission_id, true);
      if (!s || !editable(s, u)) return [403, "Phiếu không ở trạng thái sửa được."];
      await c.query(`UPDATE ${SCHEMA}.photos SET deleted_at = now() WHERE id = $1`, [p.id]);
      await event(c, s.id, u, "photo_del", null, { item: p.item_key, photo: p.id }, req);
      return [200, { ok: true }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));

  /* ---------- SAP (13/11/2026) ----------
     Bang du lieu SAP theo mau SAP TEMPLATE.xlsx: ITEMCODE, ITEMNAME, BATCH, PO, SSCC, QTY, DOCDATE, DOCTIME, MNFDATE, EXPDATE.
     Nap: (1) file Excel dung mau (dong tieu de co ITEMCODE o bat ky dong nao); (2) "Tai tu SAP" = may chu GET SAP_FEED_URL (JSON: mang dong hoac
     {value|rows|data: [...]}, ten truong nhu mau, khong phan biet hoa thuong; SAP_FEED_AUTH = gia tri header Authorization neu can).
     ITEMCODE + PO bat buoc (co ngay khi tao BOM); cac cot khac co the trong va duoc bo sung o lan nap sau. Trung SSCC -> cap nhat.
     Xem: moi nguoi. Nap: Admin va Giam sat. */
  const ExcelJS = require("exceljs");
  const SAP_COLS = ["ITEMCODE", "ITEMNAME", "BATCH", "PO", "PO STATUS", "SSCC", "QTY", "DOCDATE", "DOCTIME", "MNFDATE", "EXPDATE"];
  /* Loc / sap xep kieu Excel: cf = JSON {COT: [gia tri da chon]} ("" = o trong); sort + dir = sap xep theo cot. Dung chung cho bang, danh sach gia tri cua cot va xuat Excel. */
  const SAP_X = { ITEMCODE: "itemcode", ITEMNAME: "itemname", BATCH: "batch", PO: "po", "PO STATUS": "po_status", SSCC: "sscc", QTY: "qty", DOCDATE: "docdate", DOCTIME: "doctime", MNFDATE: "mnfdate", EXPDATE: "expdate" };
  const sapColSql = c => c === "QTY" ? "coalesce(qty::float8::text, '')" : /DATE$/.test(c) ? "coalesce(" + SAP_X[c] + "::text, '')" : "coalesce(" + SAP_X[c] + ", '')";
  function sapWhere(qs, skipCol) {
    const p = [], w = ["true"], add = (sql, v) => { p.push(v); w.push(sql.split("?").join("$" + p.length)); };
    if (qs.q) add("(itemcode ILIKE ? OR itemname ILIKE ? OR batch ILIKE ? OR po ILIKE ? OR sscc ILIKE ?)", "%" + str(qs.q, 60).trim().replace(/[\\%_]/g, m => "\\" + m) + "%");
    if (/^\d{4}-\d{2}-\d{2}$/.test(qs.from || "")) add("docdate >= ?", qs.from);
    if (/^\d{4}-\d{2}-\d{2}$/.test(qs.to || "")) add("docdate <= ?", qs.to);
    let cf = {}; try { const t = String(qs.cf || ""); if (t && t.length <= 60000) cf = JSON.parse(t) || {}; } catch (e) { cf = {}; }
    for (const c of SAP_COLS) {
      if (c === skipCol || !Array.isArray(cf[c])) continue;
      const vals = cf[c].slice(0, 2000).map(v => String(v === null || v === undefined ? "" : v).slice(0, 300));
      p.push(vals); w.push(sapColSql(c) + " = ANY($" + p.length + "::text[])");
    }
    return { p, where: w.join(" AND ") };
  }
  function sapOrder(qs) {
    const c = SAP_COLS.includes(String(qs.sort || "")) ? qs.sort : "", dir = String(qs.dir) === "desc" ? "DESC" : "ASC";
    if (c === "DOCDATE" || c === "DOCTIME") return "docdate " + dir + " NULLS LAST, doctime " + dir + " NULLS LAST, id DESC";          // ngay + gio di cung nhau
    return c ? SAP_X[c] + " " + dir + " NULLS LAST, id DESC" : "docdate DESC NULLS LAST, doctime DESC NULLS LAST, id DESC";          // mac dinh: DOCDATE + DOCTIME moi nhat o tren dau
  }
  const SAP_FEED = String(process.env.SAP_FEED_URL || "").trim(), SAP_AUTH = String(process.env.SAP_FEED_AUTH || "");
  const sap = createSap();                                                  // 12/11/2026: SAP B1 Service Layer (chi doc); khong cau hinh -> tat
  log(sap.enabled ? "SAP: bat (" + sap.config.url + ", " + sap.config.company + ", user " + sap.config.user + "; PO Open = " + sap.config.poStatusField + " in [" + sap.config.poOpenValues.map(v => v === "" ? "(trong)" : v).join(", ") + "]; pallet: " + sap.config.palletSource + ")"
    : "SAP: tat (chua co sap.config.json" + (SAP_FEED ? "; dung SAP_FEED_URL" : "") + ")");
  const sapCanLoad = u => u.isAdmin || u.canApprove;                       // Nhap Excel: Admin / Giam sat
  const sapCanPull = u => sapCanLoad(u) || u.canEdit;                       // 20/11/2026: Tai tu SAP (chi doc SAP, gop theo SSCC) - them Technician
  const p2 = n => String(n).padStart(2, "0");
  const sapText = v => { if (v === null || v === undefined) return ""; if (v instanceof Date) return v.toISOString(); if (typeof v === "object") v = v.result !== undefined ? v.result : v.text !== undefined ? v.text : (v.richText || []).map(x => x.text).join(""); return typeof v === "number" ? (Number.isInteger(v) ? String(v) : String(v)) : String(v === null || v === undefined ? "" : v).trim(); };
  const sapDate = v => {
    if (v && typeof v === "object" && !(v instanceof Date) && v.result !== undefined) v = v.result;
    if (v instanceof Date) return isNaN(v) ? null : v.getUTCFullYear() + "-" + p2(v.getUTCMonth() + 1) + "-" + p2(v.getUTCDate());
    const t = sapText(v); if (!t) return null;
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t); if (m) return parseD(m[1] + "-" + m[2] + "-" + m[3]);
    m = /^(\d{4})(\d{2})(\d{2})$/.exec(t); if (m) return parseD(m[1] + "-" + m[2] + "-" + m[3]);
    return parseD(t.split(" ")[0]);
  };
  const sapTime = v => {
    if (v && typeof v === "object" && !(v instanceof Date) && v.result !== undefined) v = v.result;
    if (v instanceof Date) return isNaN(v) ? "" : p2(v.getUTCHours()) + ":" + p2(v.getUTCMinutes());
    if (typeof v === "number") { if (v > 0 && v < 1) { const mi = Math.round(v * 1440); return p2(Math.floor(mi / 60) % 24) + ":" + p2(mi % 60); } v = String(Math.round(v)); }   // phan ngay cua Excel / 354 = 03:54 (SAP B1)
    const t = sapText(v); if (!t) return "";
    let m = /(\d{1,2}):(\d{2})/.exec(t); if (m) return p2(m[1]) + ":" + m[2];
    m = /^(\d{1,2})(\d{2})$/.exec(t); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? p2(m[1]) + ":" + m[2] : t.slice(0, 8);
  };
  function sapNorm(o) {                                    // o: {TEN COT: gia tri} (khong phan biet hoa thuong)
    const g = {}; for (const k of Object.keys(o || {})) g[String(k).toUpperCase().replace(/[^A-Z]/g, "")] = o[k];
    const qn = Number(String(sapText(g.QTY)).replace(",", "."));
    const r = { itemcode: sapText(g.ITEMCODE).slice(0, 40), itemname: sapText(g.ITEMNAME).slice(0, 200), batch: sapText(g.BATCH).slice(0, 60), po: sapText(g.PO).slice(0, 40),
      postatus: sapText(g.POSTATUS).slice(0, 40), sscc: sapText(g.SSCC).slice(0, 40), qty: sapText(g.QTY) !== "" && Number.isFinite(qn) ? qn : null, docdate: sapDate(g.DOCDATE), doctime: sapTime(g.DOCTIME), mnfdate: sapDate(g.MNFDATE), expdate: sapDate(g.EXPDATE) };
    if (!Object.values(r).some(x => x !== "" && x !== null)) return null;                   // dong trong
    if (!r.itemcode || !r.po) return { error: "thiếu " + (!r.itemcode ? "ITEMCODE" : "PO") };
    r.rkey = r.sscc ? "S:" + r.sscc : "P:" + r.po + "|" + r.itemcode + "|" + r.batch;
    return r;
  }
  async function sapUpsert(rows, source, u, req) {
    const out = { total: rows.length, inserted: 0, updated: 0, skipped: 0, errors: [] }, seen = new Map();
    rows.forEach((o, i) => { const r = sapNorm(o.data); if (!r) return; if (r.error) { out.skipped++; if (out.errors.length < 20) out.errors.push("Dòng " + o.line + ": " + r.error); return; } seen.set(r.rkey, r); });
    out.total = seen.size + out.skipped;
    await tx(async c => {
      for (const r of seen.values()) {
        const x = (await c.query(`INSERT INTO ${SCHEMA}.sap_rows (rkey, itemcode, itemname, batch, po, sscc, qty, docdate, doctime, mnfdate, expdate, source, loaded_by_name, po_status)
                                  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
                                  ON CONFLICT (rkey) DO UPDATE SET itemcode = EXCLUDED.itemcode, itemname = coalesce(nullif(EXCLUDED.itemname, ''), ${SCHEMA}.sap_rows.itemname),
                                    batch = coalesce(nullif(EXCLUDED.batch, ''), ${SCHEMA}.sap_rows.batch), po = EXCLUDED.po, po_status = coalesce(nullif(EXCLUDED.po_status, ''), ${SCHEMA}.sap_rows.po_status), qty = coalesce(EXCLUDED.qty, ${SCHEMA}.sap_rows.qty),
                                    docdate = coalesce(EXCLUDED.docdate, ${SCHEMA}.sap_rows.docdate), doctime = coalesce(nullif(EXCLUDED.doctime, ''), ${SCHEMA}.sap_rows.doctime),
                                    mnfdate = coalesce(EXCLUDED.mnfdate, ${SCHEMA}.sap_rows.mnfdate), expdate = coalesce(EXCLUDED.expdate, ${SCHEMA}.sap_rows.expdate),
                                    source = EXCLUDED.source, loaded_by_name = EXCLUDED.loaded_by_name, updated_at = now()
                                  RETURNING (loaded_at = updated_at) AS ins`,
          [r.rkey, r.itemcode, r.itemname, r.batch, r.po, r.sscc, r.qty, r.docdate, r.doctime, r.mnfdate, r.expdate, source, u.name, r.postatus || null])).rows[0];
        if (x && x.ins) out.inserted++; else out.updated++;
        // da co dong pallet (SSCC) cua PO + ITEMCODE nay -> bo dong "moi tao BOM" (chi co ITEM CODE + PO)
        if (r.sscc || r.batch) await c.query(`DELETE FROM ${SCHEMA}.sap_rows WHERE po = $1 AND itemcode = $2 AND coalesce(sscc, '') = '' AND coalesce(batch, '') = ''`, [r.po, r.itemcode]);
      }
      await c.query(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_id, actor_name, detail, ip) VALUES ('sap_load', $1, $2, $3, $4, $5)`,
        [source, u.id, u.name, JSON.stringify({ inserted: out.inserted, updated: out.updated, skipped: out.skipped }), req ? ip(req) : null]);
    });
    return out;
  }
  app.get("/api/sap", wrap(async (req, res) => {
    const qs = req.query, { p, where } = sapWhere(qs);
    const size = 100, page = Math.max(1, Math.min(5000, Number(qs.page) || 1));
    const tot = (await q(`SELECT count(*)::int AS n, coalesce(sum(qty), 0)::float8 AS qty, count(DISTINCT po)::int AS pos, count(DISTINCT nullif(batch, ''))::int AS batches FROM ${SCHEMA}.sap_rows WHERE ${where}`, p)).rows[0];
    const rows = (await q(`SELECT id, itemcode, itemname, batch, po, po_status, sscc, qty::float8 AS qty, docdate::text, doctime, mnfdate::text, expdate::text, source, loaded_at
                           FROM ${SCHEMA}.sap_rows WHERE ${where} ORDER BY ${sapOrder(qs)} LIMIT ${size} OFFSET ${(page - 1) * size}`, p)).rows;
    const last = (await q(`SELECT source, loaded_by_name, updated_at FROM ${SCHEMA}.sap_rows ORDER BY updated_at DESC LIMIT 1`)).rows[0] || null;
    res.json({ rows, meta: { page, size, total: tot.n, qty: Number(tot.qty), pos: tot.pos, batches: tot.batches }, cols: SAP_COLS, canLoad: sapCanLoad(req.u), canPull: sapCanPull(req.u), feed: sap.enabled || !!SAP_FEED, last, version: SAP_VERSION });
  }));
  app.get("/api/sap/values", wrap(async (req, res) => {               // gia tri khac nhau cua 1 cot (kieu Excel), ap dung cac bo loc cua cot khac
    const col = String(req.query.col || ""); if (!SAP_COLS.includes(col)) return fail(res, 400, "Cột không hợp lệ.");
    const { p, where } = sapWhere(req.query, col), t = sapColSql(col);
    const rows = (await q(`SELECT ${t} AS v, count(*)::int AS n FROM ${SCHEMA}.sap_rows WHERE ${where} GROUP BY 1 ORDER BY min(${SAP_X[col]}) ASC NULLS FIRST, 1 LIMIT 1001`, p)).rows;
    res.json({ values: rows.slice(0, 1000), truncated: rows.length > 1000 });
  }));
  app.post("/api/sap/import", wrap(async (req, res) => {
    if (!sapCanLoad(req.u)) return fail(res, 403, "Chỉ Admin hoặc Giám sát được nạp dữ liệu SAP.");
    const m = /^(?:data:[^;]*;base64,)?([A-Za-z0-9+/=\s]+)$/.exec(String((req.body || {}).file || ""));
    if (!m) return fail(res, 400, "Chọn file Excel (.xlsx) theo mẫu SAP.");
    const buf = Buffer.from(m[1], "base64");
    if (buf.length > 5 * 1024 * 1024) return fail(res, 413, "File quá lớn (tối đa 5 MB).");
    const wb = new ExcelJS.Workbook();
    try { await wb.xlsx.load(buf); } catch (e) { return fail(res, 400, "Không đọc được file — cần file .xlsx theo mẫu SAP."); }
    const rows = []; let found = false;
    for (const ws of wb.worksheets) {
      let head = null, hrow = 0;
      ws.eachRow({ includeEmpty: false }, (row, n) => {
        const vals = row.values;                                              // vals[1] = cot A
        if (!head) { const names = vals.map(v => sapText(v).toUpperCase().replace(/[^A-Z]/g, "")); if (names.includes("ITEMCODE") && names.includes("PO")) { head = names; hrow = n; } return; }
        const o = {}; head.forEach((h, i) => { if (h && SAP_COLS.includes(h)) o[h] = vals[i]; });
        rows.push({ line: n, data: o });
      });
      if (head) { found = true; break; }
    }
    if (!found) return fail(res, 400, "Không thấy dòng tiêu đề có ITEMCODE và PO — dùng đúng mẫu SAP (nút Tải mẫu).");
    if (rows.length > 20000) return fail(res, 400, "Tối đa 20 000 dòng mỗi lần nạp.");
    res.json(Object.assign({ ok: true }, await sapUpsert(rows, "Excel: " + str((req.body || {}).name, 80), req.u, req)));
  }));
  app.post("/api/sap/pull", wrap(async (req, res) => {
    if (!sapCanPull(req.u)) return fail(res, 403, "Chỉ Technician, Giám sát hoặc Admin được tải dữ liệu từ SAP.");
    if (sap.enabled) {                                      // SAP B1 Service Layer: PO con Open (UDF) + pallet da nhap kho
      let g;
      try { g = await sap.pull({ from: (req.body || {}).from, to: (req.body || {}).to }); } catch (e) {
        log("SAP loi:", e.code || "", e.message);
        const own = ["SAP_LOGIN", "SAP_CFG", "SAP_TIMEOUT", "SAP_ERR", "SAP_PERM"].includes(e.code);
        return fail(res, 502, own ? e.message : "Không lấy được dữ liệu từ SAP lúc này: " + (e.message || e));
      }
      const o = await sapUpsert(g.rows.map((d, i) => ({ line: i + 1, data: d })), "SAP B1", req.u, req);
      o.errors = (g.warnings || []).concat(o.errors); o.range = g.range; o.openPos = g.openPos; o.pallets = g.pallets;
      return res.json(Object.assign({ ok: true }, o));
    }
    if (!SAP_FEED) return fail(res, 400, "Chưa cấu hình kết nối SAP (sap.config.json cạnh server.js, hoặc biến SAP_FEED_URL). Tạm thời dùng Nhập Excel.");
    let j;
    try {
      const r = await fetch(SAP_FEED, { headers: Object.assign({ Accept: "application/json" }, SAP_AUTH ? { Authorization: SAP_AUTH } : {}), signal: AbortSignal.timeout(30000) });
      if (!r.ok) return fail(res, 502, "SAP trả lỗi " + r.status + ".");
      j = await r.json();
    } catch (e) { return fail(res, 502, "Không kết nối được SAP: " + (e && e.name === "TimeoutError" ? "quá 30 giây không phản hồi" : (e && e.cause && e.cause.code) || (e && e.message) || e)); }
    const list = Array.isArray(j) ? j : (j && (j.value || j.rows || j.data)) || null;
    if (!Array.isArray(list)) return fail(res, 502, "Dữ liệu SAP không đúng dạng (cần mảng dòng JSON).");
    if (list.length > 20000) return fail(res, 400, "SAP trả quá 20 000 dòng — thu hẹp khoảng ngày ở phía SAP.");
    res.json(Object.assign({ ok: true }, await sapUpsert(list.map((d, i) => ({ line: i + 1, data: d })), "SAP", req.u, req)));
  }));
  app.get("/api/sap/diag", wrap(async (req, res) => {        // Admin: doi chieu ten truong UDF / phieu nhap kho voi cau hinh (khong tra mat khau)
    if (!req.u.isAdmin) return fail(res, 403, "Chỉ Admin.");
    if (!sap.enabled) return fail(res, 400, "Chưa cấu hình kết nối SAP (sap.config.json).");
    res.json(await sap.diag());
  }));
  const sapBook = (rows, withStatus) => {                    // mau tai ve giu dung 10 cot cua SAP_TEMPLATE.xlsx; ban xuat co them cot PO STATUS sau PO
    const COLS = withStatus ? SAP_COLS : SAP_COLS.filter(c => c !== "PO STATUS"), WID = withStatus ? [12, 52, 14, 12, 12, 18, 8, 12, 9, 12, 12] : [12, 52, 14, 12, 18, 8, 12, 9, 12, 12], DT = withStatus ? [8, 10, 11] : [7, 9, 10];
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Sheet1");
    ws.getCell("A1").value = "Yêu cầu: "; ws.getCell("B1").value = "ITEM CODE & PO phải có ngay khi đã tạo BOM";
    ws.getRow(3).values = COLS; ws.getRow(3).font = { bold: true };
    const dt = v => (v ? new Date(v + "T00:00:00Z") : null);
    for (const r of rows) { const x = ws.addRow((withStatus ? [r.itemcode, r.itemname, r.batch, r.po, r.po_status, r.sscc, r.qty, dt(r.docdate), r.doctime, dt(r.mnfdate), dt(r.expdate)] : [r.itemcode, r.itemname, r.batch, r.po, r.sscc, r.qty, dt(r.docdate), r.doctime, dt(r.mnfdate), dt(r.expdate)])); DT.forEach(i => { x.getCell(i).numFmt = "dd/mm/yyyy"; }); }
    WID.forEach((wd, i) => { ws.getColumn(i + 1).width = wd; });
    return wb;
  };
  const sendBook = async (res, wb, name) => { res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${name}"`); res.setHeader("Cache-Control", "no-store"); await wb.xlsx.write(res); res.end(); };
  /* 29/11/2026: DANH MUC CHON do Admin sua (Quan tri -> Danh muc chon). app_settings.opt_lists = { <khoa>: [{ v, ptype, sap }] }.
     Cot sel co optList: <khoa> lay danh sach tu day (thay options goc cua template); ptype = Loai mau chuan tu dien; sap = loc batch tab SAP (powder / liquid / oil / all). */
  const OPT_DEF = {
    f033_point: { title: "QA.F.033 · Sampling point", form: "QA.F.033", ptypes: ["FGs", "Liquid FGs", "Process"],
      items: [{ v: "FG Powder", ptype: "FGs", sap: "powder" }, { v: "FG Liquid", ptype: "Liquid FGs", sap: "liquid" }, { v: "FG Oil", ptype: "", sap: "oil" }, { v: "Semi FGs", ptype: "Process", sap: "all" }] }
  };
  let optLists = {};
  { const r = (await q(`SELECT value FROM ${SCHEMA}.app_settings WHERE key = 'opt_lists'`)).rows[0]; if (r && r.value && typeof r.value === "object") optLists = r.value; }
  const optAllowed = k => ((optLists[k] || (OPT_DEF[k] || {}).items) || []).map(x => x.v);
  const optOut = () => Object.fromEntries(Object.entries(OPT_DEF).map(([k, d]) => [k, { title: d.title, form: d.form, ptypes: d.ptypes, items: optLists[k] || d.items, custom: !!optLists[k] }]));
  app.get("/api/options", (req, res) => res.json({ lists: optOut() }));
  app.put("/api/admin/options/:key", wrap(async (req, res) => {
    if (!req.u.isAdmin) return fail(res, 403, "Chỉ Admin sửa danh mục chọn.");
    const k = str(req.params.key, 40), d = OPT_DEF[k]; if (!d) return fail(res, 404, "Không có danh mục này.");
    if ((req.body || {}).reset) { delete optLists[k]; }
    else {
      const items = [], seen = new Set();
      for (const x of Array.isArray((req.body || {}).items) ? req.body.items : []) {
        const v = str(x && x.v, 60).trim(); if (!v || seen.has(v.toLowerCase())) continue; seen.add(v.toLowerCase());
        items.push({ v, ptype: d.ptypes.includes(x.ptype) ? x.ptype : "", sap: ["powder", "liquid", "oil", "all"].includes(x.sap) ? x.sap : "all" });
      }
      if (!items.length) return fail(res, 400, "Danh mục phải có ít nhất 1 lựa chọn.");
      if (items.length > 50) return fail(res, 400, "Tối đa 50 lựa chọn.");
      optLists[k] = items;
    }
    await tx(async c => {
      await c.query(`INSERT INTO ${SCHEMA}.app_settings (key, value, updated_by_name, updated_at) VALUES ('opt_lists', $1, $2, now())
                     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by_name = EXCLUDED.updated_by_name, updated_at = now()`, [JSON.stringify(optLists), req.u.name]);
      await adminLog(c, req.u, "opt_list", d.title, { items: (optLists[k] || d.items).map(x => x.v + (x.ptype ? " → " + x.ptype : "")), reset: !!(req.body || {}).reset }, req);
    });
    res.json({ lists: optOut() });
  }));
  /* 29/11/2026: chon mau vi sinh tu du lieu tab SAP (F033 "Chon tu SAP").
     ?point=powder|liquid|oil|semi&near=yyyy-mm-dd -> danh sach batch gan ngay nhat (theo MNFDATE / DOCDATE), loc loai theo hau to batch (F / L / O)
     ?po=...                                   -> moi SSCC cua PO theo thu tu SSCC (so SSCC chay lien tuc qua cac batch cua cung PO) */
  app.get("/api/sap/pick", wrap(async (req, res) => {
    if (req.query.po) {
      const r = await q(`SELECT sscc, batch, itemcode, itemname, qty::float8 AS qty, docdate::text AS docdate, doctime, mnfdate::text AS mnfdate FROM ${SCHEMA}.sap_rows
                          WHERE po = $1 AND coalesce(sscc, '') <> '' ORDER BY sscc LIMIT 3000`, [str(req.query.po, 40)]);
      return res.json({ rows: r.rows });
    }
    const near = /^\d{4}-\d{2}-\d{2}$/.test(req.query.near || "") ? req.query.near : todayISO(), pt = String(req.query.point || "");
    const r = await q(`SELECT batch, min(itemcode) AS item, min(itemname) AS name, min(po) AS po, count(sscc)::int AS n, min(coalesce(mnfdate, docdate))::text AS d,
                              min(sscc) AS first, max(sscc) AS last
                         FROM ${SCHEMA}.sap_rows WHERE coalesce(batch, '') <> '' AND coalesce(sscc, '') <> ''
                          AND coalesce(mnfdate, docdate) BETWEEN $1::date - 120 AND $1::date + 30 GROUP BY batch`, [near]);
    const suf = { powder: "F", liquid: "L", oil: "O" }[pt];
    const typeOk = b => { if (!suf) return true; const m = /\d([A-Z]+)\d*$/i.exec(b || ""); return !!m && m[1].toUpperCase().startsWith(suf); };
    const day = d => Date.parse(d + "T00:00:00Z") / 86400000, n0 = day(near);
    const rows = r.rows.filter(x => typeOk(x.batch)).map(x => Object.assign(x, { gap: x.d ? day(x.d) - n0 : 9999 }))
      .sort((a, b) => (Math.abs(a.gap) - Math.abs(b.gap)) || (b.gap - a.gap) || String(b.batch).localeCompare(String(a.batch))).slice(0, 40);
    res.json({ near, rows });
  }));
  app.get("/api/sap/template.xlsx", wrap((req, res) => sendBook(res, sapBook([]), "SAP_TEMPLATE.xlsx")));
  app.get("/api/sap/export.xlsx", wrap(async (req, res) => {
    const { p, where } = sapWhere(req.query);
    const rows = (await q(`SELECT itemcode, itemname, batch, po, po_status, sscc, qty::float8 AS qty, docdate::text, doctime, mnfdate::text, expdate::text FROM ${SCHEMA}.sap_rows
                           WHERE ${where} ORDER BY ${sapOrder(req.query)} LIMIT 20000`, p)).rows;
    await sendBook(res, sapBook(rows, true), "SAP_" + todayISO() + ".xlsx");
  }));

  /* ---------- Truy xuat (12/11/2026) ----------
     Tim moi phieu DA DUYET (moi khu) theo Batch No. hoac theo PO + ngay + ca. Gia tri Batch / PO nam o nhieu cho khac nhau tuy bieu mau
     (cot Batch code cua bang mau, o "So me / Batch Code" cua phieu Release, Batch / MFG cua F156, ...) -> do MOI o cua phieu
     (dau phieu, o thong tin, tung dong bang) va tra ve vi tri khop ("Mau 2 · Batch code = ..."). Ai xem duoc phieu deu dung duoc. */
  const fold = x => String(x === undefined || x === null ? "" : x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/\s+/g, "");
  function traceHits(sub, term) {
    const fm = T.get(sub.form_code, sub.form_version) || T.active(sub.form_code) || {}, out = [], t = fold(term);
    // 06/12/2026: o nhieu dong (vd Batch code "SSCC: 033" / "63400140F1") -> so tung dong: tra Batch ra dung lo, khong phu thuoc dong SSCC
    const hit = (where, v) => { const x = fold(v); if (!x || !x.includes(t)) return;
      const lines = String(v).split(/\r?\n/).map(fold).filter(Boolean);
      if (lines.length > 1 && !lines.some(l => l.includes(t))) return;            // chi khop khi noi 2 dong (vd duoi SSCC + dau Batch) -> bo
      out.push({ where, value: String(v).replace(/\s*\r?\n\s*/g, " · ").slice(0, 80), exact: x === t || lines.some(l => l === t || l.replace(/^sscc:?/, "") === t) }); };
    for (const hd of fm.header || []) if (!["date", "shift"].includes(hd.key)) hit(hd.vi, (sub.header || {})[hd.key]);
    const ex = (sub.data || {}).extra || {};
    for (const fl of fm.fields || []) hit(fl.vi, ex[fl.k]);
    for (const tb of fm.tables || []) {
      const lbl = tb.rowLabel || "Dòng", rows = (sub.data || {})[tb.key] || [];
      rows.forEach((r, i) => {
        if (!r) return;
        for (const c of tb.cols) {
          for (const key of Core.colKeys(tb, c)) {
            const j = Core.repOfKey(key);
            hit(lbl + " " + (i + 1) + " · " + c.vi + (Core.isRepCol(tb, c) ? " (" + ((tb.repLabels || [])[j - 1] || "lần " + j) + ")" : ""), r[key]);
          }
        }
      });
    }
    for (const it of fm.items || []) { const v = ((sub.data || {}).values || {})[it.k]; if (v) hit("Mục " + it.no + " · ghi chú", v.note); }
    return out.sort((a, b) => b.exact - a.exact).slice(0, 12);
  }
  // O ghi ca trong phieu: "Ca 3", "Shift 2", "C2"; ca Hanh chinh: "HC", "Hành chính"
  function shiftHits(sub, shift) {
    const re = shift === "HC" ? /(^|[^a-z])(hc|hanh chinh|office)([^a-z]|$)/ : new RegExp("(^|[^a-z0-9])(ca|shift|c)\\s*0?" + shift + "([^0-9]|$)");
    const out = [], fm = T.get(sub.form_code, sub.form_version) || T.active(sub.form_code) || {};
    const chk = (where, v) => { const x = fold(v); if (x && re.test(String(v).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"))) out.push({ where, value: String(v).slice(0, 40), shift: true }); };
    const ex = (sub.data || {}).extra || {};
    for (const fl of fm.fields || []) if (fl.type !== "num" && fl.type !== "date") chk(fl.vi, ex[fl.k]);
    for (const tb of fm.tables || []) ((sub.data || {})[tb.key] || []).forEach((r, i) => { if (r) for (const c of tb.cols) if (["text", "sel"].includes(c.type || "text")) chk((tb.rowLabel || "Dòng") + " " + (i + 1) + " · " + c.vi, r[c.k]); });
    return out.slice(0, 6);
  }
  /* Phieu co khop dieu kien truy xuat khong; tra ve danh sach vi tri khop (null = khong khop).
     term: Batch / PO (moi o) · lo..hi: it nhat 1 ngay ghi trong phieu nam trong khoang (phieu nhieu ngay) · shift: o ghi ca trong phieu. */
  function traceMatch(sub, o) {
    const hits = o.term ? traceHits(sub, o.term) : [];
    if (o.term && !hits.length) return null;               // khop o JSON nhung khong phai o du lieu (vd ten khoa) -> bo
    if (o.lo) {
      const fm0 = T.get(sub.form_code, sub.form_version) || T.active(sub.form_code) || {};
      const ds = fm0.noHead ? docDates(fm0, sub.data) : [];
      if (ds.length) {
        const inR = ds.filter(x => x.d >= o.lo && x.d <= o.hi);
        if (!inR.length) return null;
        hits.push(...inR.slice(0, 6).map(x => ({ where: x.where, value: x.d.slice(8, 10) + "/" + x.d.slice(5, 7) + "/" + x.d.slice(0, 4), date: true })));
      } else { const wd = dstr(sub.work_date); if (wd < o.lo || wd > o.hi) return null; }
    }
    if (o.shift) {                                          // ca: o phieu ghi ca (vd cot Time / Ca = "Ca 3") hoac ca cua phieu (bieu mau co o Shift)
      const sh = shiftHits(sub, o.shift);
      if (!sh.length && sub.shift !== o.shift) return null;
      hits.push(...sh);
    }
    return hits;
  }
  /* ================= PRODUCT RELEASE (28/11/2026) — so hoa MASTER DATA RELEASE INSPECTION 2026.xlsm =================
     Danh sach batch theo loai (Powder / Liquid / Oil) + ket qua + tieu chuan CodeLink -> tu cham; nhap ket qua SAP THU CONG (dan / file);
     "Lap phieu" -> tao phieu QA.F.142 / 151 / 143 dien san (duyet, ky, Excel, truy xuat nhu moi phieu). */
  const REL = require("./lib/release");
  const relType = t => (REL.TYPES[t] ? t : "powder");
  const relEdit = (u, t) => u.isAdmin || can(u, "create", REL.TYPES[t].form) || can(u, "approve", REL.TYPES[t].form);   // khu LINE (lap / giam sat) + Admin
  const relAdmin = u => u.isAdmin || u.canApprove;                                                                   // nap file MASTER DATA / CodeLink
  const relLog = (c, batch, action, u, detail) => c.query(`INSERT INTO ${SCHEMA}.release_log (batch, action, actor_name, detail) VALUES ($1,$2,$3,$4)`, [batch, action, u.name, detail ? JSON.stringify(detail) : null]);
  const relSpecs = async (items) => {
    const r = await q(`SELECT * FROM ${SCHEMA}.release_specs WHERE item = ANY($1::text[])`, [[...new Set(items.filter(Boolean))]]);
    return new Map(r.rows.map(x => [x.item, x]));
  };
  const relRow = m => Object.assign({}, m, { mfg: m.mfg ? dstr(m.mfg) : "", exp: m.exp ? dstr(m.exp) : "", qty: m.qty === null || m.qty === undefined ? null : Number(m.qty) });
  const isoOrNull = v => { const d = parseD(v); return d || null; };
  // 29/11/2026: cong iLD chan duong dan co "|" (%7C) -> tra 404 cua cong. Duong dan dung BATCH-ITEM (batch chi chu / so, khong co "-"); van nhan BATCH|ITEM.
  const relKey = p => { const v = str(p, 120); return v.includes("|") ? v : v.replace("-", "|"); };
  const rkeyOf = (batch, item) => String(batch || "").trim().toUpperCase() + "|" + String(item || "").trim();
  app.get("/api/release", wrap(async (req, res) => {
    const t = relType(req.query.type);
    const ms = (await q(`SELECT m.*, s.doc_no AS sub_doc, s.status AS sub_status FROM ${SCHEMA}.release_master m
                           LEFT JOIN ${SCHEMA}.submissions s ON s.id = m.sub_id AND s.deleted_at IS NULL
                          WHERE m.ptype = $1 ORDER BY m.mfg DESC NULLS LAST, m.batch DESC`, [t])).rows.map(relRow);
    const sp = await relSpecs(ms.map(m => m.item));
    const rows = ms.map(m => { const e = REL.evaluate(m, sp.get(m.item) || {});
      return { rkey: m.rkey, batch: m.batch, item: m.item, name: m.name, po: m.po, qty: m.qty, recipe: m.recipe, mfg: m.mfg, exp: m.exp, client: m.client, remark: m.remark,
        status: e.status, bad: e.bad, missing: e.missing, noSpec: !sp.get(m.item), sub_id: m.sub_id, sub_doc: m.sub_doc, sub_status: m.sub_status }; });
    const cnt = (await q(`SELECT ptype, count(*)::int AS n FROM ${SCHEMA}.release_master GROUP BY ptype`)).rows;
    const specN = (await q(`SELECT count(*)::int AS n, max(updated_at) AS at FROM ${SCHEMA}.release_specs`)).rows[0];
    res.json({ type: t, rows, counts: Object.fromEntries(cnt.map(x => [x.ptype, x.n])), specs: specN, canEdit: relEdit(req.u, t), canImport: relAdmin(req.u),
      types: Object.values(REL.TYPES).map(x => ({ id: x.id, vi: x.vi, title: x.title, form: x.form })) });
  }));
  app.get("/api/release/item/:rkey", wrap(async (req, res) => {
    const m0 = (await q(`SELECT m.*, s.doc_no AS sub_doc, s.status AS sub_status FROM ${SCHEMA}.release_master m
                           LEFT JOIN ${SCHEMA}.submissions s ON s.id = m.sub_id AND s.deleted_at IS NULL WHERE m.rkey = $1`, [relKey(req.params.rkey)])).rows[0];
    if (!m0) return fail(res, 404, "Không tìm thấy batch.");
    const m = relRow(m0), sp = (await relSpecs([m.item])).get(m.item) || null, e = REL.evaluate(m, sp || {});
    const log = (await q(`SELECT action, actor_name, detail, at FROM ${SCHEMA}.release_log WHERE batch = $1 ORDER BY at DESC, id DESC LIMIT 30`, [m.rkey])).rows;
    res.json({ m, spec: sp, ev: e, keys: REL.INPUT_KEYS[m.ptype], labels: REL.RES_LABEL, choices: REL.CHOICES, log, canEdit: relEdit(req.u, m.ptype),
      form: REL.TYPES[m.ptype].form, canForm: can(req.u, "create", REL.TYPES[m.ptype].form) && req.u.canEdit });
  }));
  const HEAD_KEYS = ["item", "name", "po", "qty", "recipe", "mfg", "exp", "client", "remark"];
  const cleanHead = (b, cur) => {
    const o = {};
    for (const k of HEAD_KEYS) if (b[k] !== undefined) o[k] = k === "qty" ? (REL.numOf(b[k]) === null ? null : REL.numOf(b[k])) : k === "mfg" || k === "exp" ? isoOrNull(b[k]) : str(b[k], k === "name" || k === "remark" ? 300 : 80).trim();
    if (o.mfg && !o.exp && !(cur && cur.exp)) { const d = new Date(o.mfg + "T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + 24); o.exp = d.toISOString().slice(0, 10); }   // EXP = MFG + 24 thang (nhu file Excel)
    return o;
  };
  // Them batch thu cong
  app.post("/api/release", wrap(async (req, res) => {
    const b = req.body || {}, batch = str(b.batch, 60).trim().toUpperCase();
    if (!/^[0-9A-Z]{6,30}$/.test(batch)) return fail(res, 400, "Batch không hợp lệ (chữ / số, 6–30 ký tự).");
    const t = REL.TYPES[b.type] ? b.type : REL.typeOf(batch, b.name);
    if (!relEdit(req.u, t)) return fail(res, 403, "Bạn không có quyền nhập dữ liệu release " + REL.TYPES[t].vi + ".");
    const h = cleanHead(b);
    const out = await tx(async c => {
      const rk = rkeyOf(batch, h.item);
      if ((await c.query(`SELECT 1 FROM ${SCHEMA}.release_master WHERE rkey = $1`, [rk])).rows.length) return [409, "Batch " + batch + " (mã " + (h.item || "") + ") đã có."];
      if (h.item && !h.recipe) { const s = (await c.query(`SELECT recipe FROM ${SCHEMA}.release_specs WHERE item = $1`, [h.item])).rows[0]; if (s) h.recipe = s.recipe; }
      await c.query(`INSERT INTO ${SCHEMA}.release_master (rkey, batch, ptype, item, name, po, qty, recipe, mfg, exp, client, remark, source, updated_by_name)
                     VALUES ($13,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'manual',$12)`, [batch, t, h.item || null, h.name || null, h.po || null, h.qty ?? null, h.recipe || null, h.mfg || null, h.exp || null, h.client || null, h.remark || null, req.u.name, rk]);
      await relLog(c, rk, "create", req.u, { head: h });
      return [200, { batch, rkey: rk, type: t }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));
  // Sua thong tin / ket qua cua batch
  app.put("/api/release/item/:rkey", wrap(async (req, res) => {
    const b = req.body || {}, batch = relKey(req.params.rkey);
    const out = await tx(async c => {
      const m = (await c.query(`SELECT * FROM ${SCHEMA}.release_master WHERE rkey = $1 FOR UPDATE`, [batch])).rows[0];
      if (!m) return [404, "Không tìm thấy batch."];
      if (!relEdit(req.u, m.ptype)) return [403, "Bạn không có quyền sửa dữ liệu release " + REL.TYPES[m.ptype].vi + "."];
      const h = cleanHead(b.head || {}, m), r = Object.assign({}, m.res), keys = REL.INPUT_KEYS[m.ptype], changes = [];
      delete h.item;                                                                     // ma hang = mot phan khoa BATCH|item, khong sua
      for (const k of keys) if (b.res && b.res[k] !== undefined) { const v = str(b.res[k], 60).trim(); if (String(r[k] || "") !== v) { changes.push({ k, from: r[k] || "", to: v }); if (v) r[k] = v; else delete r[k]; } }
      for (const k of Object.keys(h)) { const a = m[k] instanceof Date ? dstr(m[k]) : m[k] === null || m[k] === undefined ? "" : String(m[k]); if (a !== String(h[k] ?? "")) changes.push({ k, from: a, to: h[k] ?? "" }); }
      if (!changes.length) return [400, "Không có thay đổi."];
      const sets = Object.keys(h).map((k, i) => k + " = $" + (i + 3));
      await c.query(`UPDATE ${SCHEMA}.release_master SET res = $2${sets.length ? ", " + sets.join(", ") : ""}, updated_at = now(), updated_by_name = $${sets.length + 3} WHERE rkey = $1`,
        [batch, r, ...Object.keys(h).map(k => h[k] === "" ? null : h[k]), req.u.name]);
      await relLog(c, m.rkey, "edit", req.u, { changes });
      return [200, { ok: true, changes: changes.length }];
    });
    return out[0] === 200 ? res.json(out[1]) : fail(res, out[0], out[1]);
  }));
  // Nhap ket qua SAP THU CONG cho 1 batch: dan bang (Tab) hoac file Excel co khoi "Characteristic Name" (mau sheet SAP)
  app.post("/api/release/item/:rkey/sap", wrap(async (req, res) => {
    const b = req.body || {}, batch = relKey(req.params.rkey);
    const m = (await q(`SELECT * FROM ${SCHEMA}.release_master WHERE rkey = $1`, [batch])).rows[0];
    if (!m) return fail(res, 404, "Không tìm thấy batch.");
    if (!relEdit(req.u, m.ptype)) return fail(res, 403, "Bạn không có quyền nhập kết quả SAP " + REL.TYPES[m.ptype].vi + ".");
    let blocks;
    try {
      if (b.file) {
        const mm = /^(?:data:[^;]*;base64,)?([A-Za-z0-9+/=\s]+)$/.exec(String(b.file));
        if (!mm) return fail(res, 400, "File không hợp lệ.");
        const buf = Buffer.from(mm[1], "base64"); if (buf.length > 8 * 1024 * 1024) return fail(res, 413, "File quá lớn (tối đa 8 MB).");
        blocks = await REL.readSapFile(buf);
      } else blocks = REL.sapBlocks(REL.gridOfText(str(b.text, 200000)));
    } catch (e) { return fail(res, 400, "Không đọc được dữ liệu SAP: " + e.message); }
    if (!blocks.length) return fail(res, 400, "Không thấy cột \"Characteristic Name\" — dán / tải bảng kết quả kiểm SAP (có dòng tiêu đề Characteristic Name, Value Type, Actual (Boolean), Actual (Number)…).");
    const blk = blocks.find(x => REL.blockType(x.title) === m.ptype) || (blocks.length === 1 ? blocks[0] : null);
    if (!blk) return fail(res, 400, "File có " + blocks.length + " khối kết quả nhưng không khối nào là " + REL.TYPES[m.ptype].title + ".");
    const a = REL.applySap(m.ptype, blk.rows, m.res);
    if (!a.applied.length) return fail(res, 400, "Không khớp được chỉ tiêu nào với " + REL.TYPES[m.ptype].vi + ".", { unknown: a.unknown });
    const before = {}; for (const x of a.applied) before[x.key] = (m.res || {})[x.key] ?? "";
    if (b.dry) return res.json({ preview: true, applied: a.applied, before, unknown: a.unknown, skipped: a.skipped, title: blk.title });
    await tx(async c => {
      await c.query(`UPDATE ${SCHEMA}.release_master SET res = $2, updated_at = now(), updated_by_name = $3 WHERE rkey = $1`, [batch, a.res, req.u.name]);
      await relLog(c, m.rkey, "sap", req.u, { applied: a.applied.length, unknown: a.unknown, before, source: b.file ? "file " + str(b.name, 120) : "dán" });
    });
    res.json({ ok: true, applied: a.applied, before, unknown: a.unknown, skipped: a.skipped });
  }));
  // Nap file MASTER DATA RELEASE (.xlsm / .xlsx): sheet MASTER DATA (batch) + CodeLink (tieu chuan). Trung batch: ghi de o co gia tri trong file.
  app.post("/api/release/import", wrap(async (req, res) => {
    if (!relAdmin(req.u)) return fail(res, 403, "Chỉ Admin / Giám sát được nạp file MASTER DATA.");
    const mm = /^(?:data:[^;]*;base64,)?([A-Za-z0-9+/=\s]+)$/.exec(String((req.body || {}).file || ""));
    if (!mm) return fail(res, 400, "Chọn file Excel MASTER DATA RELEASE (.xlsm / .xlsx).");
    const buf = Buffer.from(mm[1], "base64"); if (buf.length > 20 * 1024 * 1024) return fail(res, 413, "File quá lớn (tối đa 20 MB).");
    let ms, sp;
    try { const wb = await REL.loadBook(buf); ms = REL.readMaster(wb); sp = REL.readSpecs(wb); } catch (e) { return fail(res, 400, "Không đọc được file: " + e.message); }
    if (!ms && !sp) return fail(res, 400, "File không có sheet MASTER DATA hoặc CodeLink.");
    const st = { inserted: 0, updated: 0, specs: 0 };
    await tx(async c => {
      for (const s of sp || []) {
        await c.query(`INSERT INTO ${SCHEMA}.release_specs (item, name, recipe, color, density, acidity, tpc, net, tare, updated_by_name) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
                       ON CONFLICT (item) DO UPDATE SET name = EXCLUDED.name, recipe = EXCLUDED.recipe, color = EXCLUDED.color, density = EXCLUDED.density, acidity = EXCLUDED.acidity,
                         tpc = EXCLUDED.tpc, net = EXCLUDED.net, tare = EXCLUDED.tare, updated_at = now(), updated_by_name = EXCLUDED.updated_by_name`,
          [s.item.slice(0, 40), s.name.slice(0, 300), s.recipe.slice(0, 40), s.color.slice(0, 60), s.density.slice(0, 60), s.acidity.slice(0, 60), s.tpc.slice(0, 60), s.net.slice(0, 60), s.tare.slice(0, 60), req.u.name]);
        st.specs++;
      }
      for (const m of ms || []) {
        const rk = rkeyOf(m.batch.slice(0, 60), m.item);
        const cur = (await c.query(`SELECT rkey, res FROM ${SCHEMA}.release_master WHERE rkey = $1 FOR UPDATE`, [rk])).rows[0];
        const vals = [m.item, m.name, m.po, m.qty, m.recipe, m.mfg, m.exp, m.client, m.remark].map(v => (v === "" || v === undefined ? null : v));
        if (!cur) {
          await c.query(`INSERT INTO ${SCHEMA}.release_master (rkey, batch, ptype, item, name, po, qty, recipe, mfg, exp, client, remark, res, source, updated_by_name)
                         VALUES ($14,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'excel',$13)`, [m.batch.slice(0, 60).toUpperCase(), m.ptype, ...vals, m.res, req.u.name, rk]);
          st.inserted++;
        } else {
          await c.query(`UPDATE ${SCHEMA}.release_master SET item = coalesce($2, item), name = coalesce($3, name), po = coalesce($4, po), qty = coalesce($5, qty), recipe = coalesce($6, recipe),
                           mfg = coalesce($7, mfg), exp = coalesce($8, exp), client = coalesce($9, client), remark = coalesce($10, remark), res = $11, updated_at = now(), updated_by_name = $12 WHERE rkey = $1`,
            [rk, ...vals, Object.assign({}, cur.res, m.res), req.u.name]);
          st.updated++;
        }
      }
      await relLog(c, null, "import", req.u, Object.assign({ name: str((req.body || {}).name, 120) }, st));
    });
    res.json(Object.assign({ ok: true }, st));
  }));
  // 29/11/2026: file mau MASTER DATA + CodeLink (dung bo cuc de Nap lai) · ?export=1 = xuat du lieu hien co (loc theo ?type=, bo trong = ca 3 loai)
  app.get("/api/release/template.xlsx", wrap(async (req, res) => {
    const ex = req.query.export === "1";
    if (ex && !req.u.canExport) return fail(res, 403, "Vai trò của bạn không được xuất Excel.");
    let data = {};
    if (ex) {
      const t = REL.TYPES[req.query.type] ? req.query.type : null;
      const master = (await q(`SELECT * FROM ${SCHEMA}.release_master ${t ? "WHERE ptype = $1" : ""} ORDER BY mfg NULLS LAST, batch`, t ? [t] : [])).rows.map(relRow);
      const specs = (await q(`SELECT * FROM ${SCHEMA}.release_specs ORDER BY item`)).rows;
      data = { master, specs };
    }
    const d = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10).replace(/-/g, "");
    await sendBook(res, REL.templateBook(ExcelJS, data), ex ? "MASTER_DATA_RELEASE_" + (REL.TYPES[req.query.type] ? req.query.type + "_" : "") + d + ".xlsx" : "MASTER_DATA_RELEASE_TEMPLATE.xlsx");
  }));
  // Lay batch moi tu tab SAP (du lieu nhap kho: ITEMCODE / ITEMNAME / BATCH / PO / QTY / MNFDATE / EXPDATE), chua co trong danh sach release
  app.post("/api/release/from-sap", wrap(async (req, res) => {
    const t = relType((req.body || {}).type);
    if (!relEdit(req.u, t)) return fail(res, 403, "Bạn không có quyền nhập dữ liệu release " + REL.TYPES[t].vi + ".");
    const g = (await q(`SELECT batch, min(itemcode) AS item, min(itemname) AS name, min(po) AS po, sum(qty) AS qty, min(mnfdate) AS mfg, max(expdate) AS exp
                          FROM ${SCHEMA}.sap_rows sr WHERE coalesce(batch, '') <> ''
                           AND NOT EXISTS (SELECT 1 FROM ${SCHEMA}.release_master rm WHERE rm.rkey = upper(sr.batch) || '|' || sr.itemcode)
                         GROUP BY batch, itemcode ORDER BY min(mnfdate) DESC NULLS LAST LIMIT 2000`)).rows.filter(x => REL.typeOf(x.batch, x.name) === t);
    const sp = await relSpecs(g.map(x => x.item));
    await tx(async c => {
      for (const x of g) await c.query(`INSERT INTO ${SCHEMA}.release_master (rkey, batch, ptype, item, name, po, qty, recipe, mfg, exp, source, updated_by_name)
                                        VALUES ($11,$1,$2,$3,$4,$5,$6,$7,$8,$9,'sap',$10) ON CONFLICT (rkey) DO NOTHING`,
        [x.batch.toUpperCase(), t, x.item, x.name, x.po, x.qty, (sp.get(x.item) || {}).recipe || null, x.mfg, x.exp, req.u.name, rkeyOf(x.batch, x.item)]);
      if (g.length) await relLog(c, null, "from_sap", req.u, { type: t, added: g.map(x => x.batch).slice(0, 200), n: g.length });
    });
    res.json({ ok: true, added: g.length, batches: g.map(x => x.batch).slice(0, 50) });
  }));
  // Lap phieu release QA.F.142 / 151 / 143 dien san tu batch (phieu nhap, nguoi lap kiem tra roi gui duyet)
  app.post("/api/release/item/:rkey/form", wrap(async (req, res) => {
    const u = req.u, batch = relKey(req.params.rkey);
    const m0 = (await q(`SELECT m.*, s.status AS sub_status, s.doc_no AS sub_doc FROM ${SCHEMA}.release_master m LEFT JOIN ${SCHEMA}.submissions s ON s.id = m.sub_id AND s.deleted_at IS NULL
                         WHERE m.rkey = $1`, [batch])).rows[0];
    if (!m0) return fail(res, 404, "Không tìm thấy batch.");
    const f = T.active(REL.TYPES[m0.ptype].form);
    if (!f) return fail(res, 400, "Biểu mẫu " + REL.TYPES[m0.ptype].form + " không còn dùng.");
    if (!u.canEdit || !can(u, "create", f.code)) return fail(res, 403, "Biểu mẫu " + f.short + " nằm ngoài khu lập phiếu của bạn.");
    if (m0.sub_id && m0.sub_status && m0.sub_status !== "cancelled") return res.json({ id: m0.sub_id, doc_no: m0.sub_doc, existing: true });
    const m = relRow(m0), sp = (await relSpecs([m.item])).get(m.item) || {}, e = REL.evaluate(m, sp);
    const data = Core.blankGrid(f), ex = data.extra = data.extra || {}, dmy = iso => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "");
    Object.assign(ex, { idate: dmy(m.mfg), pcode: m.item || "", pname: m.name || "", po: m.po || "", batch: m.batch, qty: m.qty === null ? "" : String(m.qty) });
    if ((f.fields || []).some(x => x.k === "client")) ex.client = m.client || "";
    if (e.status === "ok") ex.ud = "UD-001 – Pass Unrestricted";
    if (m.remark) ex.remark = m.remark;
    const t0 = (f.tables || [])[0], rows = data[t0.key] || [];
    for (const r of rows) {
      const hit = e.rows.find(x => x.char === r.char);
      if (!hit) continue;
      r.spec = hit.spec.startsWith("(") ? "" : hit.spec; r.weigh = hit.weigh; r.res = hit.res;
      if (hit.eval) r.eval = hit.eval === "Not OK" ? "NOT OK" : hit.eval;
      if (!r.code && hit.code) r.code = hit.code;
    }
    const header = { date: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10), shift: "" };
    const row = await tx(async c => {
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [SCHEMA + ":" + f.short + header.date]);
      const pre = f.short + "-" + header.date.slice(2).replace(/-/g, "") + "-";
      const n = (await c.query(`SELECT count(*)::int AS n FROM ${SCHEMA}.submissions WHERE doc_no LIKE $1`, [pre + "%"])).rows[0].n;
      const clean = cleanData(f, data, 0, { allow: false, prev: {} });
      const result = Core.evaluate(f, Object.assign({ header }, clean), []);
      const r = await c.query(`INSERT INTO ${SCHEMA}.submissions (doc_no, form_code, form_version, work_date, shift, header, data, result, ng_count, she_ng_count,
                                created_by, created_by_user, created_by_name, updated_by, updated_by_name, date_to)
                               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$11,$13,$14) RETURNING id, doc_no`,
        [pre + String(n + 1).padStart(2, "0"), f.code, f.version, workDate(f, header, clean), "", header, clean, result, result.ng, result.she_ng, u.id, u.user, u.name, dateSpan(f, header, clean)[1]]);
      await event(c, r.rows[0].id, u, "create", "Lập từ Product Release · batch " + m.batch, { form: f.code, release: m.batch }, req);
      await c.query(`UPDATE ${SCHEMA}.release_master SET sub_id = $2, updated_at = now() WHERE rkey = $1`, [m.rkey, r.rows[0].id]);
      await relLog(c, m.rkey, "form", u, { doc_no: r.rows[0].doc_no, status: e.status });
      return r.rows[0];
    });
    res.status(201).json(row);
  }));

  /* 18/11/2026: tab History changes - (1) sua thong tin phieu: sua sau duyet (truoc -> sau), mo lai, tra lai, huy phieu;
     (2) sua bieu mau: nap / nang cap template goc, luu nhap, ban hanh (tang version), huy nhap. Loc tu ngay / den ngay (gio VN) + bieu mau. */
  app.get("/api/history", wrap(async (req, res) => {
    const qs = req.query, kind = qs.kind === "form" ? "form" : "record", u = req.u;
    const from = /^\d{4}-\d{2}-\d{2}$/.test(qs.from || "") ? qs.from : "", to = /^\d{4}-\d{2}-\d{2}$/.test(qs.to || "") ? qs.to : "";
    const fcode = str(qs.form, 40), f = fcode ? T.active(fcode) : null;
    const p = [], w = [], add = (sql, v) => { p.push(v); w.push(sql.replace("?", "$" + p.length)); };
    const vday = col => "((" + col + " AT TIME ZONE 'UTC') + interval '7 hours')::date";
    if (kind === "record") {
      w.push("(e.action IN ('edit_approved', 'edit_request', 'edit_reject', 'edit_withdraw', 'edit_pending', 'reopen', 'return') OR (e.action = 'delete' AND (e.detail->>'cancel') = 'true'))");
      if (from) add(vday("e.at") + " >= ?::date", from);
      if (to) add(vday("e.at") + " <= ?::date", to);
      if (fcode) add("s.form_code = ?", fcode);
      if (!u.canView) add("s.created_by = ?", u.id);
      const r = await q(`SELECT e.id, e.at, CASE WHEN e.action = 'delete' THEN 'cancel' ELSE e.action END AS action, e.actor_name, e.comment,
                              CASE WHEN e.action IN ('edit_approved', 'edit_request', 'edit_pending') THEN e.detail->'changes' END AS changes, e.detail->>'requested_by' AS requested_by, e.detail->>'by' AS req_by,
                              s.id AS sid, s.doc_no, s.form_code, s.work_date, s.date_to, s.status, s.created_by
                         FROM ${SCHEMA}.events e JOIN ${SCHEMA}.submissions s ON s.id = e.submission_id
                        WHERE ${w.join(" AND ")} ORDER BY e.at DESC, e.id DESC LIMIT 500`, p);
      const rows = r.rows.filter(x => visible(x, u)).map(x => {
        const fm = T.active(x.form_code) || {};
        return { at: x.at, action: x.action, actor: x.actor_name, comment: x.comment, changes: x.changes || null, requester: x.requested_by || x.req_by || "", sid: x.sid, doc_no: x.doc_no,
          form: x.form_code, short: fm.short || x.form_code, work_date: dstr(x.work_date), date_to: x.date_to ? dstr(x.date_to) : "", status: x.status };
      });
      return res.json({ kind, rows, more: r.rows.length >= 500 });
    }
    w.push("action IN ('template_seed', 'template_draft', 'template_publish', 'template_discard', 'template_submit', 'template_withdraw', 'template_reject')");
    if (from) add(vday("at") + " >= ?::date", from);
    if (to) add(vday("at") + " <= ?::date", to);
    if (fcode) { p.push(fcode, "%" + ((f && f.short) || fcode) + " v%"); w.push("(target = $" + (p.length - 1) + " OR (action = 'template_seed' AND detail::text LIKE $" + p.length + "))"); }
    const r = await q(`SELECT id, at, action, target, actor_name, detail FROM ${SCHEMA}.admin_log WHERE ${w.join(" AND ")} ORDER BY at DESC, id DESC LIMIT 500`, p);
    res.json({ kind, rows: r.rows.map(x => ({ at: x.at, action: x.action, target: x.target, actor: x.actor_name, detail: x.detail,
      short: (T.active(x.target) || {}).short || "" })), more: r.rows.length >= 500 });
  }));

  app.get("/api/trace", wrap(async (req, res) => {
    const qs = req.query, batch = str(qs.batch, 80).trim(), po = str(qs.po, 80).trim();
    const from = /^\d{4}-\d{2}-\d{2}$/.test(qs.from || "") ? qs.from : "", to = /^\d{4}-\d{2}-\d{2}$/.test(qs.to || "") ? qs.to : "";
    const shift = T.SHIFTS.includes(qs.shift) ? qs.shift : "", mode = qs.mode === "po" ? "po" : "batch";
    const term = mode === "batch" ? batch : po;
    if (mode === "batch" && term.length < 3) return fail(res, 400, "Nhập Batch No. (ít nhất 3 ký tự).");
    if (mode === "po" && !po && !from && !to && !shift) return fail(res, 400, "Nhập PO, chọn ngày hoặc ca.");
    if (term && term.length < 3) return fail(res, 400, "PO cần ít nhất 3 ký tự.");
    const p = [], w = ["deleted_at IS NULL", "status = 'approved'"];
    const add = (sql, v) => { p.push(v); w.push(sql.replace("?", "$" + p.length)); };
    if (mode === "po") {
      if (from) add("coalesce(date_to, work_date) >= ?", from);   // phieu nhieu ngay: khoang ngay cua phieu giao voi khoang tim
      if (to || from) add("work_date <= ?", to || from);
    }
    if (term) {                                              // loc tho bang SQL, do chinh xac tung o bang traceHits
      const like = "%" + term.replace(/[\\%_]/g, m => "\\" + m) + "%";
      add("(header::text ILIKE ? OR data::text ILIKE $X)".replace("$X", "$" + (p.length + 1)), like);
    }
    if (qs.group) { const codes = T.FORMS.filter(x => x.group === qs.group).map(x => x.code); p.push(codes); w.push("form_code = ANY($" + p.length + ")"); }
    const LIM = 300;
    const subs = (await q(`SELECT id, doc_no, form_code, form_version, work_date::text, date_to::text, shift, header, data, ng_count, submitted_by_name, approved_by_name, approved_at, edit_count
                          FROM ${SCHEMA}.submissions WHERE ${w.join(" AND ")} ORDER BY work_date DESC, form_code, id DESC LIMIT ${LIM + 1}`, p)).rows;
    const rows = [];
    for (const sub of subs.slice(0, LIM)) {
      const hits = traceMatch(sub, { term, lo: mode === "po" ? from : "", hi: mode === "po" ? to || from : "", shift: mode === "po" ? shift : "" });
      if (!hits) continue;
      const fm = T.get(sub.form_code, sub.form_version) || T.active(sub.form_code) || {};
      rows.push({ id: sub.id, doc_no: sub.doc_no, form_code: sub.form_code, short: fm.short || "", vi: fm.vi || "", en: fm.en || "", group: fm.group || "",
        work_date: sub.work_date, date_to: sub.date_to, shift: sub.shift, ng_count: sub.ng_count, submitted_by_name: sub.submitted_by_name, approved_by_name: sub.approved_by_name,
        approved_at: sub.approved_at, edit_count: sub.edit_count, hits });
    }
    res.json({ rows, truncated: subs.length > LIM, mode, term, from, to: to || from, shift });
  }));
  /* ---------- Xuat JSON truy vet cho app QA_Traceability (11/11/2026) ----------
     Phieu DA DUYET trong khoang ngay (mac dinh 180 ngay gan nhat) + template dung phien ban cua tung phieu -> app Traceability (mo file:// offline)
     chay lai cung logic traceHits / shiftHits / docDates. Khong kem anh / chu ky. Toi da 5000 phieu / lan. */
  /* 29/11/2026: HO SO TRUY XUAT - Admin tick bieu mau nao duoc app QA Traceability tai / tra cuu (Quan tri -> Template chuan, cot "Ho so truy xuat").
     app_settings.trace_forms = { codes: [...] }; chua thiet dat = MOI bieu mau (nhu truoc). Bieu mau khong tick chi luu o QA Form, khong xuat sang Traceability.
     Traceability tren cong doc thang bang nay (trace-src.js); ban offline nhan file api/trace-export.json da loc. */
  let traceForms = null;
  { const r = (await q(`SELECT value FROM ${SCHEMA}.app_settings WHERE key = 'trace_forms'`)).rows[0]; if (r && r.value && Array.isArray(r.value.codes)) traceForms = r.value.codes; }
  const traceOn = code => !traceForms || traceForms.includes(code);
  app.put("/api/admin/trace-forms", wrap(async (req, res) => {
    if (!req.u.isAdmin) return fail(res, 403, "Chỉ Admin đặt Hồ sơ truy xuất.");
    const b = req.body || {}, all = T.FORMS.map(f => f.code);
    let next = traceForms ? traceForms.slice() : all.slice();
    if (Array.isArray(b.codes)) next = b.codes.map(x => str(x, 40)).filter(x => all.includes(x));
    else if (all.includes(b.code)) { next = next.filter(x => x !== b.code); if (b.on) next.push(b.code); }
    else return fail(res, 400, "Thiếu biểu mẫu.");
    next = all.filter(x => next.includes(x));
    const before = new Set(traceForms || all), added = next.filter(x => !before.has(x)), removed = [...before].filter(x => !next.includes(x));
    await tx(async c => {
      await c.query(`INSERT INTO ${SCHEMA}.app_settings (key, value, updated_by_name, updated_at) VALUES ('trace_forms', $1, $2, now())
                     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by_name = EXCLUDED.updated_by_name, updated_at = now()`, [JSON.stringify({ codes: next }), req.u.name]);
      if (added.length || removed.length) await adminLog(c, req.u, "trace_forms", "Hồ sơ truy xuất", { added: added.map(x => (T.active(x) || {}).short || x), removed: removed.map(x => (T.active(x) || {}).short || x), n: next.length }, req);
    });
    traceForms = next;
    res.json({ ok: true, codes: next });
  }));
  app.get("/api/trace-export.json", wrap(async (req, res) => {
    if (!req.u.canExport) return fail(res, 403, "Vai trò của bạn không được xuất dữ liệu.");
    const qs = req.query, isD = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
    const to = isD(qs.to) ? qs.to : todayISO();
    const from = isD(qs.from) ? qs.from : new Date(Date.parse(to) - 180 * 864e5).toISOString().slice(0, 10);
    const p = [from, to], w = ["deleted_at IS NULL", "status = 'approved'", "coalesce(date_to, work_date) >= $1", "work_date <= $2"];
    if (qs.group) { p.push(T.FORMS.filter(x => x.group === qs.group).map(x => x.code)); w.push("form_code = ANY($" + p.length + ")"); }
    if (traceForms) { p.push(traceForms); w.push("form_code = ANY($" + p.length + ")"); }                 // 29/11/2026: chi bieu mau tick "Ho so truy xuat"
    const LIM = 5000;
    const subs = (await q(`SELECT id, doc_no, form_code, form_version, work_date::text, date_to::text, shift, header, data, ng_count, submitted_by_name, approved_by_name, approved_at, edit_count
                          FROM ${SCHEMA}.submissions WHERE ${w.join(" AND ")} ORDER BY work_date DESC, form_code, id DESC LIMIT ${LIM + 1}`, p)).rows;
    const forms = {};
    for (const s of subs.slice(0, LIM)) {
      const k = s.form_code + "@" + s.form_version;
      if (forms[k]) continue;
      const fm = T.get(s.form_code, s.form_version) || T.active(s.form_code);
      if (fm) forms[k] = { code: fm.code, version: fm.version, short: fm.short, vi: fm.vi, en: fm.en, group: fm.group, noHead: !!fm.noHead,
        fieldsTitle: fm.fieldsTitle || "",
        header: fm.header || [], fields: fm.fields || [], tables: fm.tables || [], items: fm.items || [] };
    }
    const name = "qa_form_tra_cuu_" + from + "_" + to + ".json";
    res.setHeader("Content-Disposition", "attachment; filename=\"" + name + "\"");
    res.json({ kind: "qa_form_trace", version: 1, exported_at: new Date().toISOString(), exported_by: req.u.name || req.u.user || "", from, to,
      group: qs.group || "", truncated: subs.length > LIM, groups: T.GROUPS, shifts: T.SHIFTS, forms, subs: subs.slice(0, LIM) });
  }));

  /* ---------- Xuat Excel dung bo cuc mau (chi phieu DA DUYET) ---------- */
  app.get("/api/export.xlsx", wrap(async (req, res) => {
    if (!req.u.canExport) return fail(res, 403, "Vai trò của bạn không được xuất Excel.");
    const qs = req.query, p = [], w = ["deleted_at IS NULL", "status = 'approved'"];
    const add = (sql, v) => { p.push(v); w.push(sql.replace("?", "$" + p.length)); };
    if (qs.ids) {
      const ids = String(qs.ids).split(",").map(x => x.trim()).filter(x => /^\d{1,15}$/.test(x));
      if (!ids.length || ids.length > 100) return fail(res, 400, "Chọn từ 1 đến 100 phiếu.");
      add("id = ANY(?::bigint[])", ids);
    } else {
      if (qs.form) add("form_code = ?", str(qs.form, 40));
    if (qs.group && !qs.form) { const codes = T.FORMS.filter(f => f.group === qs.group).map(f => f.code); p.push(codes); w.push("form_code = ANY($" + p.length + ")"); }
      if (qs.shift && T.SHIFTS.includes(qs.shift)) add("shift = ?", qs.shift);
      if (/^\d{4}-\d{2}-\d{2}$/.test(qs.from || "")) add("coalesce(date_to, work_date) >= ?", qs.from);
      if (/^\d{4}-\d{2}-\d{2}$/.test(qs.to || "")) add("work_date <= ?", qs.to);
      if (qs.q) { const t = "%" + str(qs.q, 60).replace(/[\\%_]/g, m => "\\" + m) + "%";
        add("(doc_no ILIKE ? OR header->>'product' ILIKE $X OR header->>'po1' ILIKE $X OR header->>'po2' ILIKE $X OR created_by_name ILIKE $X OR data::text ILIKE $X)".replace(/\$X/g, "$" + (p.length + 1)), t); }
    }
    const subs = (await q(`SELECT * FROM ${SCHEMA}.submissions WHERE ${w.join(" AND ")} ORDER BY form_code, work_date, shift, id LIMIT 101`, p)).rows;
    if (!subs.length) return fail(res, 404, "Không có phiếu đã duyệt nào để xuất.");
    if (subs.length > 100) return fail(res, 400, "Quá 100 phiếu. Thu hẹp bộ lọc hoặc chọn phiếu.");
    const ph = await q(`SELECT submission_id, item_key, mime, bytes FROM ${SCHEMA}.photos WHERE submission_id = ANY($1::bigint[]) AND deleted_at IS NULL ORDER BY id`, [subs.map(x => x.id)]);
    const photos = {};
    for (const r of ph.rows) ((photos[r.submission_id] = photos[r.submission_id] || {})[r.item_key] = photos[r.submission_id][r.item_key] || []).push(r);
    for (const sub of subs) sub.header.date = sub.header.date || (sub.work_date instanceof Date ? sub.work_date.toISOString().slice(0, 10) : String(sub.work_date));
    await T.preloadRefs(pool, subs.map(x => T.get(x.form_code, x.form_version)).filter(Boolean));
    const sigIds = [...new Set([].concat(...subs.map(x => [x.submit_sig, x.approve_sig])).filter(Boolean))];
    const sigs = new Map(sigIds.length ? (await q(`SELECT id, mime, bytes FROM ${SCHEMA}.sig_images WHERE id = ANY($1::bigint[])`, [sigIds])).rows.map(r => [String(r.id), r]) : []);
    for (const sub of subs) sub.sigImgs = { submit: sigs.get(String(sub.submit_sig)) || null, approve: sigs.get(String(sub.approve_sig)) || null };
    const wb = await buildWorkbook(subs, T.get, photos);
    if (qs.trace) {                                          // 12/11/2026: tai tu tab Truy xuat -> sheet tong hop dat dau file
      const tr = str(qs.trace, 200), ws = wb.addWorksheet("Truy xuất", { views: [{ state: "frozen", ySplit: 3 }] });
      ws.orderNo = 0;
      ws.getCell("A1").value = "TRUY XUẤT — " + tr; ws.getCell("A1").font = { bold: true, size: 13 };
      ws.getCell("A2").value = "Xuất lúc " + new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 16).replace("T", " ") + " · " + subs.length + " phiếu đã duyệt · mỗi phiếu 1 sheet phía sau";
      ws.getCell("A2").font = { italic: true, size: 10, color: { argb: "FF555555" } };
      const H = ["Khu", "Số phiếu", "Biểu mẫu", "Tên biểu mẫu", "Ngày", "Ca", "Vị trí khớp", "Người thực hiện", "Người duyệt", "Duyệt lúc"];
      ws.addRow([]); ws.getRow(3).values = H; ws.getRow(3).font = { bold: true }; ws.getRow(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF3F6" } };
      const term = str(qs.term, 80).trim(), gname = id => ((T.GROUPS || []).find(g => g.id === id) || {}).vi || "";
      for (const sub of subs) {
        const fm = T.get(sub.form_code, sub.form_version) || {};
        const df = /^\d{4}-\d{2}-\d{2}$/.test(qs.dfrom || "") ? qs.dfrom : "", dt = /^\d{4}-\d{2}-\d{2}$/.test(qs.dto || "") ? qs.dto : df;
        const hits = (traceMatch(sub, { term, lo: df, hi: dt, shift: T.SHIFTS.includes(qs.dshift) ? qs.dshift : "" }) || []).map(x => x.where + " = " + x.value).join("\n");
        const r = ws.addRow([gname(fm.group), sub.doc_no, sub.form_code + " v" + sub.form_version, fm.vi || "", dstr(sub.work_date), !sub.shift ? "" : sub.shift === "HC" ? "Hành chính" : "Ca " + sub.shift,
          hits, sub.submitted_by_name || "", sub.approved_by_name || "", sub.approved_at ? new Date(new Date(sub.approved_at).getTime() + 7 * 3600000).toISOString().slice(0, 16).replace("T", " ") : ""]);
        r.alignment = { vertical: "top", wrapText: true };
      }
      [12, 18, 16, 40, 11, 10, 46, 20, 20, 16].forEach((wd, i) => { ws.getColumn(i + 1).width = wd; });
      wb.views = [{ activeTab: 0 }];
    }
    const name = qs.trace ? "QA_Form_TruyXuat_" + str(qs.term || qs.trace, 40).replace(/[^A-Za-z0-9_-]+/g, "_") + "_" + new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) + ".xlsx"
      : subs.length === 1 ? subs[0].doc_no + ".xlsx" : "QA_Form_DaDuyet_" + new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) + ".xlsx";
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
    res.setHeader("Cache-Control", "no-store");
    await wb.xlsx.write(res);
    res.end();
  }));

  /* ---------- Xuat CSV (mo bang Excel) ---------- */
  app.get("/api/export.csv", wrap(async (req, res) => {
    if (!req.u.canExport) return fail(res, 403, "Vai trò của bạn không được xuất dữ liệu.");
    const f = T.active(str(req.query.form, 40));
    if (!f) return fail(res, 400, "Chọn biểu mẫu để xuất.");
    const p = [f.code], w = ["form_code = $1", "deleted_at IS NULL", "status NOT IN ('draft', 'cancelled')"];
    if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.from || "")) { p.push(req.query.from); w.push("work_date >= $" + p.length); }
    if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.to || "")) { p.push(req.query.to); w.push("work_date <= $" + p.length); }
    const rows = (await q(`SELECT * FROM ${SCHEMA}.submissions WHERE ${w.join(" AND ")} ORDER BY work_date, id LIMIT 5000`, p)).rows;
    const cell = v => { let s = String(v === null || v === undefined ? "" : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const STAT = { submitted: "Chờ duyệt", returned: "Trả lại", approved: "Đã duyệt" };
    const RES = { ok: "Đạt", ng: "Không đạt", na: "N/A" };
    const base = s => [s.doc_no, s.form_code + " v" + s.form_version, s.header.date, s.shift, s.header.product || s.header.from_product || "", STAT[s.status] || s.status,
      s.submitted_by_name || "", s.submitted_at ? new Date(s.submitted_at).toISOString() : "", s.approved_by_name || "", s.approved_at ? new Date(s.approved_at).toISOString() : "", s.approve_comment || ""];
    const head = ["Số phiếu", "Biểu mẫu", "Ngày", "Ca", "Sản phẩm", "Trạng thái", "Người gửi", "Gửi lúc (UTC)", "Người duyệt", "Duyệt lúc (UTC)", "Ý kiến duyệt"];
    const lines = [];
    if (f.kind === "record") {
      const cols = f.batchCols;
      lines.push(head.concat(["Mẻ"], cols.map(c => c.vi + (c.unit ? " (" + c.unit + ")" : ""))));
      for (const s of rows) {
        const fs = T.get(s.form_code, s.form_version) || f;
        (s.data.rows || []).forEach((r, i) => lines.push(base(s).concat([(s.data.startNo || 0) + i + 1], fs.batchCols.map(c => c.type === "calc" ? Core.calcBatch(r)[c.k] : r[c.k]))));
      }
    } else if (f.kind === "grid") {
      const t = f.tables[0], colName = c => c.vi + (c.unit ? " (" + c.unit + ")" : "");
      lines.push(head.concat([(t.noLabel || ["Stt"])[0]], t.cols.map(colName), (f.fields || []).map(x => x.vi), (f.totals || []).map(colName)));
      for (const s of rows) {
        const fs = T.get(s.form_code, s.form_version) || f, ft = fs.tables[0], ex = s.data.extra || {};
        const rr = (s.data[ft.key] || []).filter(Core.rowNonEmpty), tots = (s.result && s.result.totals) || {};
        rr.forEach((r, i) => { const cv = Core.calcRow(fs, ft.key, r);
          lines.push(base(s).concat([i + 1], ft.cols.map(c => c.type === "calc" ? cv[c.k] : c.type === "chk" ? (r[c.k] ? "x" : "") : r[c.k]),
            i === 0 ? (fs.fields || []).map(x => ex[x.k]) : (fs.fields || []).map(() => ""), i === 0 ? (fs.totals || []).map(x => tots[x.k]) : (fs.totals || []).map(() => ""))); });
      }
    } else {
      lines.push(head.concat(["STT", "Khu vực", "Hạng mục", "Kết quả", "Giá trị", "Ghi chú"]));
      for (const s of rows) {
        const fs = T.get(s.form_code, s.form_version) || f;
        for (const it of fs.items) {
          const v = (s.data.values || {})[it.k] || {};
          const r = Core.itemResult(it, v, s.header.date);
          lines.push(base(s).concat([(it.group ? it.group + " " : "") + it.no, it.a, it.vi, r.auto ? "Chưa đến kỳ" : RES[r.res] || "", v.v || "", v.note || ""]));
        }
      }
    }
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${f.short}_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send("﻿" + lines.map(l => l.map(cell).join(",")).join("\r\n"));
  }));

  /* =================== QUAN TRI (User admin) =================== */
  const adminOnly = (req, res, next) => (req.u.isAdmin ? next() : fail(res, 403, "Chỉ User admin được dùng chức năng này."));
  async function adminLog(c, u, action, target, detail, req) {
    await c.query(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_id, actor_name, detail, ip) VALUES ($1,$2,$3,$4,$5,$6)`,
      [action, target, u.id, u.name, detail ? JSON.stringify(detail) : null, ip(req)]);
  }
  /* ================= TAN SUAT BIEU MAU + BAO THIEU HO SO (18/11/2026, audit) =================
     app_settings.freq = { <ma bieu mau>: { type: "day" | "week" | "month" | "event" | "none", min: so phieu / so lan ghi toi thieu moi ky, start: "yyyy-mm-dd" } }
     Dem: moi ngay ghi trong phieu (cot / o ngay - so theo doi nhieu ngay tinh tung dong) = 1 lan; phieu khong co ngay = ngay lap. Chi tinh phieu Cho duyet / Da duyet.
     Chi xet cac ky DA KET THUC (ngay: den hom qua; tuan T2-CN; thang), toi da 14 ngay / 8 tuan / 3 thang gan nhat, khong truoc ngay bat dau theo doi. */
  const FREQ_TYPES = ["day", "week", "month", "event", "none"];
  let freqConf = {};
  { const r = (await q(`SELECT value FROM ${SCHEMA}.app_settings WHERE key = 'freq'`)).rows[0]; if (r && r.value && typeof r.value === "object") freqConf = r.value; }
  const freqDefault = f => {                                         // goi y tu dong chu "Tan suat" cua ban giay (chua bat theo doi)
    const t = ((f.freq || {}).vi || "").toLowerCase();
    return /theo ca|each shift/.test(t) ? { type: "day", min: 3 } : /hằng ngày|hàng ngày|daily|mỗi ngày/.test(t) ? { type: "day", min: 1 }
      : /hằng tuần|weekly|mỗi tuần/.test(t) && !/start up/.test(t) ? { type: "week", min: 1 } : /hằng tháng|monthly|mỗi tháng/.test(t) && !/start up/.test(t) ? { type: "month", min: 1 }
      : /mỗi lần|mỗi lô|each|lot|po/.test(t) ? { type: "event", min: 1 } : { type: "none", min: 1 };
  };
  const freqOf = code => freqConf[code] || null;
  const isoD = d => d.toISOString().slice(0, 10);
  const addD = (iso, n) => isoD(new Date(Date.parse(iso + "T00:00:00Z") + n * 86400000));
  function periodsFor(cf, today) {
    const out = [], start = cf.start || "2000-01-01";
    if (cf.type === "day") for (let i = 14; i >= 1; i--) { const d = addD(today, -i); if (d >= start) out.push({ from: d, to: d, label: d }); }
    if (cf.type === "week") {
      const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7, mon = addD(today, -dow);          // thu 2 cua tuan nay
      for (let i = 8; i >= 1; i--) { const f = addD(mon, -7 * i), t = addD(f, 6); if (t >= start) out.push({ from: f < start ? start : f, to: t, label: "Tuần " + f + " → " + t }); }
    }
    if (cf.type === "month") {
      const [y, m] = today.split("-").map(Number);
      for (let i = 3; i >= 1; i--) {
        const d = new Date(Date.UTC(y, m - 1 - i, 1)), f = isoD(d), t = isoD(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
        if (t >= start) out.push({ from: f < start ? start : f, to: t, label: "Tháng " + f.slice(5, 7) + "/" + f.slice(0, 4) });
      }
    }
    return out;
  }
  let missCache = { at: 0, list: [] };
  async function missingAll() {
    if (Date.now() - missCache.at < 60000) return missCache.list;
    const today = todayISO(), list = [];
    const forms = T.FORMS.filter(f => { const c = freqOf(f.code); return c && ["day", "week", "month"].includes(c.type); });
    if (forms.length) {
      const subs = (await q(`SELECT form_code, form_version, work_date, data FROM ${SCHEMA}.submissions
                              WHERE deleted_at IS NULL AND status IN ('submitted', 'approved') AND form_code = ANY($1::text[]) AND coalesce(date_to, work_date) >= $2::date`,
        [forms.map(f => f.code), addD(today, -100)])).rows;
      for (const f of forms) {
        const cf = freqOf(f.code), cnt = new Map();
        for (const s of subs.filter(x => x.form_code === f.code)) {
          const fm = T.get(s.form_code, s.form_version) || f, ds = docDates(fm, s.data).map(x => x.d);
          for (const d of ds.length ? ds : [dstr(s.work_date)]) cnt.set(d, (cnt.get(d) || 0) + 1);
        }
        for (const p of periodsFor(cf, today)) {
          let n = 0; for (const [d, c] of cnt) if (d >= p.from && d <= p.to) n += c;
          const need = Math.max(1, Number(cf.min) || 1);
          if (n < need) list.push({ code: f.code, short: f.short, vi: f.vi, group: f.group || "", type: cf.type, from: p.from, to: p.to, label: p.label, have: n, need });
        }
      }
    }
    missCache = { at: Date.now(), list };
    return list;
  }
  // Ai thay canh bao: Technician khu lap phieu cua bieu mau, Giam sat khu, Admin
  const missingFor = async u => (await missingAll()).filter(m => u.isAdmin || can(u, "create", m.code) || can(u, "approve", m.code));
  app.get("/api/missing", wrap(async (req, res) => { res.json({ rows: await missingFor(req.u) }); }));
  app.get("/api/admin/freq", adminOnly, (req, res) => {
    res.json({ rows: T.FORMS.map(f => ({ code: f.code, short: f.short, vi: f.vi, group: f.group || "", paper: (f.freq || {}).vi || "", conf: freqOf(f.code), suggest: freqDefault(f) })) });
  });
  app.put("/api/admin/freq", adminOnly, wrap(async (req, res) => {
    const inp = (req.body || {}).conf || {}, next = {}, changes = [];
    for (const f of T.FORMS) {
      const x = inp[f.code]; if (!x || !FREQ_TYPES.includes(x.type)) continue;
      const min = Math.min(50, Math.max(1, Math.floor(Number(x.min) || 1)));
      const old = freqOf(f.code);
      const start = /^\d{4}-\d{2}-\d{2}$/.test(x.start || "") ? x.start : old && old.type === x.type && old.start ? old.start : todayISO();   // moi bat: tinh tu hom nay
      next[f.code] = { type: x.type, min, start };
      if (!old || old.type !== x.type || old.min !== min || old.start !== start) changes.push(f.short + ": " + x.type + (["day", "week", "month"].includes(x.type) ? " ≥" + min + " từ " + start : ""));
    }
    await tx(async c => {
      await c.query(`INSERT INTO ${SCHEMA}.app_settings (key, value, updated_by_name, updated_at) VALUES ('freq', $1, $2, now())
                     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by_name = EXCLUDED.updated_by_name, updated_at = now()`, [JSON.stringify(next), req.u.name]);
      if (changes.length) await adminLog(c, req.u, "freq_set", "Tần suất biểu mẫu", { changes }, req);
    });
    freqConf = next; missCache.at = 0;
    res.json({ ok: true, changed: changes.length });
  }));

  const bareForm = f => { const o = JSON.parse(JSON.stringify(f)); for (const k of ["active", "status", "draft_id", "updated_at", "updated_by_name", "version", "code", "review", "changes", "approved_by_name", "approved_at"]) delete o[k]; return o; };

  // Anh tieu chuan tai len (moi vai tro deu xem duoc vi nam tren to phieu)
  app.get("/api/ref-images/:id", wrap(async (req, res) => {
    if (!/^\d{1,15}$/.test(req.params.id)) return fail(res, 404, "Không tìm thấy ảnh.");
    const x = await T.refImage(pool, req.params.id);
    if (!x) return fail(res, 404, "Không tìm thấy ảnh.");
    res.setHeader("Content-Type", x.mime); res.setHeader("Cache-Control", "private, max-age=604800, immutable");
    res.setHeader("Content-Security-Policy", "default-src 'none'");
    res.end(x.bytes);
  }));

  // Danh sach checklist + phien ban
  app.get("/api/admin/templates", adminOnly, (req, res) => {
    res.json({ templates: T.FORMS.map(f => ({ code: f.code, short: f.short, kind: f.kind, vi: f.vi, en: f.en, version: f.version, effective: f.effective,
      trace: traceOn(f.code), draft: !!T.draft(f.code), review: (T.draft(f.code) || {}).review || null, versions: T.versions(f.code) })), colKeys: T.COL_KEYS, headerKeys: T.HEADER_KEYS, headerDef: T.HEADER_DEF });
  });
  app.get("/api/admin/templates/:code", adminOnly, (req, res) => {
    const a = T.active(req.params.code);
    if (!a) return fail(res, 404, "Không tìm thấy checklist.");
    const d = T.draft(a.code);
    res.json({ active: a, draft: d || null, versions: T.versions(a.code) });
  });
  app.get("/api/admin/templates/:code/v/:version", adminOnly, (req, res) => {
    const f = T.get(req.params.code, Number(req.params.version));
    return f ? res.json({ form: f }) : fail(res, 404, "Không tìm thấy phiên bản.");
  });
  // Luu ban nhap (kiem tra hop le, chua anh huong phieu dang dien)
  app.put("/api/admin/templates/:code/draft", adminOnly, wrap(async (req, res) => {
    const u = req.u, a = T.active(req.params.code);
    if (!a) return fail(res, 404, "Không tìm thấy checklist.");
    const { form, errs } = T.validate((req.body || {}).data, a);
    if (errs.length) return fail(res, 400, "Template chưa hợp lệ.", { errors: errs.slice(0, 50) });
    const out = await tx(async c => {
      const maxv = (await c.query(`SELECT max(version)::int AS v FROM ${SCHEMA}.templates WHERE code = $1`, [a.code])).rows[0].v;
      const cur = (await c.query(`SELECT id, version, review_status FROM ${SCHEMA}.templates WHERE code = $1 AND status = 'draft' FOR UPDATE`, [a.code])).rows[0];
      if (cur && cur.review_status === "pending") return "pending";
      if (cur) await c.query(`UPDATE ${SCHEMA}.templates SET data = $2, updated_by = $3, updated_by_name = $4, updated_at = now(), review_status = NULL WHERE id = $1`, [cur.id, form, u.id, u.name]);
      else await c.query(`INSERT INTO ${SCHEMA}.templates (code, version, status, data, created_by, created_by_name, updated_by, updated_by_name)
                          VALUES ($1, $2, 'draft', $3, $4, $5, $4, $5)`, [a.code, maxv + 1, form, u.id, u.name]);
      await adminLog(c, u, "template_draft", a.code, { items: (form.items || []).length }, req);
      return true;
    });
    if (out === "pending") return fail(res, 409, "Bản nháp đang chờ Manager duyệt — bấm Rút yêu cầu duyệt rồi mới sửa tiếp.");
    await T.load(pool);
    res.json({ ok: out, draft: T.draft(a.code) });
  }));
  app.delete("/api/admin/templates/:code/draft", adminOnly, wrap(async (req, res) => {
    const a = T.active(req.params.code);
    if (!a) return fail(res, 404, "Không tìm thấy checklist.");
    if (((T.draft(a.code) || {}).review || {}).status === "pending") return fail(res, 409, "Bản nháp đang chờ Manager duyệt — rút yêu cầu duyệt trước.");
    await tx(async c => {
      await c.query(`DELETE FROM ${SCHEMA}.templates WHERE code = $1 AND status = 'draft'`, [a.code]);
      await adminLog(c, req.u, "template_discard", a.code, null, req);
    });
    await T.load(pool);
    res.json({ ok: true });
  }));
  /* 18/11/2026 (audit): NANG VERSION BIEU MAU = Admin soan ban nhap -> "Gui duyet" -> Manager "Duyet & ban hanh" (khac nguoi gui) hoac "Tu choi".
     Ngay hieu luc (Effective date) = ngay Manager duyet. Phan thay doi (Core.tplDiff) luu vao phien ban moi -> to xanh tren phieu 30 ngay dau. */
  app.post("/api/admin/templates/:code/publish", (req, res) => fail(res, 410, "Bản mới: biểu mẫu phải Gửi duyệt và được Manager duyệt mới ban hành. Tải lại trang (F5)."));
  const managerOnly = (req, res, next) => (req.u.isManager ? next() : fail(res, 403, "Chỉ Manager (người duyệt biểu mẫu) được dùng chức năng này."));
  const draftRow = async (c, code) => (await c.query(`SELECT * FROM ${SCHEMA}.templates WHERE code = $1 AND status = 'draft' FOR UPDATE`, [code])).rows[0] || null;
  app.post("/api/admin/templates/:code/submit", adminOnly, wrap(async (req, res) => {
    const u = req.u, a = T.active(req.params.code), note = str((req.body || {}).note, 400).trim();
    if (!a) return fail(res, 404, "Không tìm thấy biểu mẫu.");
    if (note.length < 5) return fail(res, 400, "Ghi rõ nội dung thay đổi (tối thiểu 5 ký tự).");
    const r = await tx(async c => {
      const d = await draftRow(c, a.code);
      if (!d) return [409, "Chưa có bản nháp — sửa rồi Lưu nháp trước."];
      if (d.review_status === "pending") return [409, "Bản nháp đang chờ Manager duyệt."];
      const { errs } = T.validate(d.data, Object.assign({}, a, d.data, { code: a.code, short: a.short, kind: a.kind }));
      if (errs.length) return [400, "Bản nháp chưa hợp lệ: " + errs[0]];
      const changes = Core.tplDiff(a, d.data);
      if (!changes.length) return [400, "Bản nháp giống hệt phiên bản đang dùng — không có gì để duyệt."];
      await c.query(`UPDATE ${SCHEMA}.templates SET review_status = 'pending', submitted_by = $2, submitted_by_name = $3, submitted_at = now(), submit_note = $4,
                       reject_reason = NULL, reviewed_by_name = NULL, reviewed_at = NULL WHERE id = $1`, [d.id, u.id, u.name, note]);
      await adminLog(c, u, "template_submit", a.code, { note, changes: changes.length }, req);
      return [200, { ok: true, changes: changes.length }];
    });
    if (r[0] !== 200) return fail(res, r[0], r[1]);
    await T.load(pool); res.json(r[1]);
  }));
  app.post("/api/admin/templates/:code/withdraw", adminOnly, wrap(async (req, res) => {
    const a = T.active(req.params.code);
    if (!a) return fail(res, 404, "Không tìm thấy biểu mẫu.");
    const r = await tx(async c => {
      const d = await draftRow(c, a.code);
      if (!d || d.review_status !== "pending") return [409, "Không có bản nháp đang chờ duyệt."];
      await c.query(`UPDATE ${SCHEMA}.templates SET review_status = NULL WHERE id = $1`, [d.id]);
      await adminLog(c, req.u, "template_withdraw", a.code, null, req);
      return [200, { ok: true }];
    });
    if (r[0] !== 200) return fail(res, r[0], r[1]);
    await T.load(pool); res.json(r[1]);
  }));
  // Danh sach / chi tiet ban nhap cho duyet (Manager + Admin xem)
  const reviewView = d => ({ code: d.code, short: d.short, vi: d.vi, version: (T.active(d.code) || {}).version, review: d.review, draft_at: d.updated_at, draft_by: d.updated_by_name });
  app.get("/api/tpl-review", wrap(async (req, res) => {
    if (!req.u.isManager && !req.u.isAdmin) return fail(res, 403, "Chỉ Manager / Admin.");
    const rows = T.FORMS.map(f => T.draft(f.code)).filter(d => d && d.review && d.review.status === "pending").map(d => Object.assign(reviewView(d),
      { changes: Core.tplDiff(T.active(d.code), d).length, canDecide: req.u.isManager && d.review.by !== req.u.id }));
    res.json({ rows, managers: tplManagers, isManager: !!req.u.isManager });
  }));
  app.get("/api/tpl-review/:code", wrap(async (req, res) => {
    if (!req.u.isManager && !req.u.isAdmin) return fail(res, 403, "Chỉ Manager / Admin.");
    const a = T.active(req.params.code), d = a && T.draft(a.code);
    if (!d) return fail(res, 404, "Không có bản nháp của biểu mẫu này.");
    res.json(Object.assign(reviewView(d), { active: a, draft: d, changes: Core.tplDiff(a, d), canDecide: req.u.isManager && d.review && d.review.status === "pending" && d.review.by !== req.u.id }));
  }));
  app.post("/api/tpl-review/:code/approve", managerOnly, wrap(async (req, res) => {
    const u = req.u, a = T.active(req.params.code), comment = str((req.body || {}).comment, 400).trim();
    if (!a) return fail(res, 404, "Không tìm thấy biểu mẫu.");
    const r = await tx(async c => {
      const d = await draftRow(c, a.code);
      if (!d || d.review_status !== "pending") return [409, "Không có bản nháp đang chờ duyệt."];
      if (d.submitted_by === u.id) return [403, "Không được tự duyệt bản nháp do mình gửi — cần Manager khác."];
      const eff = todayISO();
      // 29/11/2026 SUA LOI: kiem tra theo CAU TRUC CUA BAN NHAP (khong phai ban dang dung) - truoc day validate(…, a) lay cau truc ban cu
      // nen moi thay doi cau truc do He thong de xuat (cot moi, kieu cot, nut Chon tu SAP…) bi bo mat khi duyet. Ban nhap Admin da bi gioi han luc Luu nhap.
      const base = Object.assign({}, a, d.data, { code: a.code, short: a.short, kind: a.kind });
      const { form, errs } = T.validate(Object.assign({}, d.data, { effective: eff }), base);
      if (errs.length) return [400, "Bản nháp chưa hợp lệ: " + errs[0]];
      const changes = Core.tplDiff(a, form);
      const maxv = (await c.query(`SELECT max(version)::int AS v FROM ${SCHEMA}.templates WHERE code = $1 AND status <> 'draft'`, [a.code])).rows[0].v;
      const note = d.submit_note + (comment ? " · Manager: " + comment : "");
      await c.query(`UPDATE ${SCHEMA}.templates SET status = 'retired', updated_at = now() WHERE code = $1 AND status = 'active'`, [a.code]);
      await c.query(`UPDATE ${SCHEMA}.templates SET status = 'active', version = $2, data = $3, note = $4, published_by = $5, published_by_name = $6, published_at = now(), updated_at = now(),
                       review_status = 'approved', reviewed_by_name = $6, reviewed_at = now(), changes = $7 WHERE id = $1`,
        [d.id, maxv + 1, form, note, u.id, u.name, JSON.stringify(changes)]);
      await adminLog(c, u, "template_publish", a.code, { from: a.version, to: maxv + 1, note, effective: eff, submitted_by: d.submitted_by_name, changes: changes.length }, req);
      return [200, { version: maxv + 1, effective: eff }];
    });
    if (r[0] !== 200) return fail(res, r[0], r[1]);
    await T.load(pool); res.json(Object.assign({ ok: true }, r[1]));
  }));
  app.post("/api/tpl-review/:code/reject", managerOnly, wrap(async (req, res) => {
    const u = req.u, a = T.active(req.params.code), reason = str((req.body || {}).reason, 400).trim();
    if (!a) return fail(res, 404, "Không tìm thấy biểu mẫu.");
    if (reason.length < 5) return fail(res, 400, "Ghi rõ lý do từ chối (tối thiểu 5 ký tự).");
    const r = await tx(async c => {
      const d = await draftRow(c, a.code);
      if (!d || d.review_status !== "pending") return [409, "Không có bản nháp đang chờ duyệt."];
      if (d.submitted_by === u.id) return [403, "Không được tự xử lý bản nháp do mình gửi."];
      await c.query(`UPDATE ${SCHEMA}.templates SET review_status = 'rejected', reviewed_by_name = $2, reviewed_at = now(), reject_reason = $3 WHERE id = $1`, [d.id, u.name, reason]);
      await adminLog(c, u, "template_reject", a.code, { reason, submitted_by: d.submitted_by_name }, req);
      return [200, { ok: true }];
    });
    if (r[0] !== 200) return fail(res, r[0], r[1]);
    await T.load(pool); res.json(r[1]);
  }));
  // Danh sach Manager (Admin chon trong tab Nguoi dung). Trong = Truong phong (vai head cua cong).
  app.put("/api/admin/tpl-managers", adminOnly, wrap(async (req, res) => {
    const list = [...new Set((Array.isArray((req.body || {}).users) ? req.body.users : []).map(x => str(x, 80).trim().toLowerCase()).filter(Boolean))].slice(0, 20);
    await tx(async c => {
      await c.query(`INSERT INTO ${SCHEMA}.app_settings (key, value, updated_by_name, updated_at) VALUES ('tpl_managers', $1, $2, now())
                     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by_name = EXCLUDED.updated_by_name, updated_at = now()`, [JSON.stringify(list), req.u.name]);
      await adminLog(c, req.u, "tpl_managers", "Manager duyệt biểu mẫu", { users: list }, req);
    });
    tplManagers = list;
    res.json({ ok: true, managers: list });
  }));
  // Anh tieu chuan moi cho template
  app.post("/api/admin/ref-images", adminOnly, wrap(async (req, res) => {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String((req.body || {}).data || ""));
    if (!m) return fail(res, 400, "Ảnh không hợp lệ (chỉ JPG, PNG, WEBP).");
    const buf = Buffer.from(m[2], "base64");
    const kind = MAGIC.find(([, sig]) => sig.every((x, i) => buf[i] === x));
    if (!kind || kind[0] !== m[1]) return fail(res, 400, "Tệp không phải ảnh hợp lệ.");
    if (buf.length > PHOTO_MAX) return fail(res, 413, "Ảnh quá lớn (tối đa 2 MB).");
    const id = await tx(async c => {
      const r = await c.query(`INSERT INTO ${SCHEMA}.ref_images (mime, bytes, size, uploaded_by, uploaded_by_name) VALUES ($1,$2,$3,$4,$5) RETURNING id`, [kind[0], buf, buf.length, req.u.id, req.u.name]);
      await adminLog(c, req.u, "ref_image_add", String(r.rows[0].id), { size: buf.length }, req);
      return r.rows[0].id;
    });
    res.status(201).json({ id, ref: "api/ref-images/" + id });
  }));
  /* ---------- Ma tran quyen theo vai tro (danh sach nguoi dung + vai + pham vi: /__pp/*) ---------- */
  app.get("/api/admin/perms", adminOnly, (req, res) => {
    res.json({ keys: PERM_KEYS.map(([k, label]) => ({ k, label })), roles: PERM_ROLES.map(k => ({ key: k, label: PERM_LABEL[k] })),
      viewerKeys: VIEWER_PERMS, matrix, defaults: permNormalize(null) });
  });
  app.put("/api/admin/perms", adminOnly, wrap(async (req, res) => {
    const next = permNormalize((req.body || {}).matrix), changes = [];
    for (const r of PERM_ROLES) for (const [k, label] of PERM_KEYS)
      if (next[r][k] !== matrix[r][k]) changes.push(PERM_LABEL[r] + " · " + label + ": " + (next[r][k] ? "có" : "không"));
    if (!changes.length) return res.json({ ok: true, changed: 0, matrix });
    await tx(async c => {
      await c.query(`INSERT INTO ${SCHEMA}.app_settings (key, value, updated_by_name, updated_at) VALUES ('perms', $1, $2, now())
                     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by_name = EXCLUDED.updated_by_name, updated_at = now()`, [JSON.stringify(next), req.u.name]);
      await adminLog(c, req.u, "perm_matrix", "Ma trận quyền", { changes }, req);
    });
    await loadMatrix();
    res.json({ ok: true, changed: changes.length, matrix });
  }));
  app.get("/api/admin/log", adminOnly, wrap(async (req, res) => {
    res.json({ log: (await q(`SELECT action, target, actor_name, detail, at FROM ${SCHEMA}.admin_log ORDER BY at DESC, id DESC LIMIT 100`)).rows });
  }));

  app.use("/api", (req, res) => fail(res, 404, "Không có chức năng này."));
  app.use((err, req, res, next) => {   // eslint-disable-line no-unused-vars
    if (err && err.type === "entity.too.large") return fail(res, 413, "Dữ liệu gửi lên quá lớn.");
    if (err && err.type === "entity.parse.failed") return fail(res, 400, "Dữ liệu không hợp lệ.");
    log("Loi:", err && (err.stack || err.message || err));
    if (err && err.code === "42P01") return fail(res, 503, "Chưa tạo bảng dữ liệu (schema " + SCHEMA + "). Khởi động lại dịch vụ; nếu vẫn lỗi báo IT chạy CAP-QUYEN-CSDL.sql trên qa_db.", { code: err.code });
    if (err && err.code === "23514" && /sod/.test(err.constraint || "")) return fail(res, 403, "Không được tự phê duyệt phiếu do mình gửi.");
    if (err && (err.code === "23502" || err.code === "42703" || err.code === "23514"))
      return fail(res, 503, "CSDL qa_db chưa cập nhật đủ cho bản này. Khởi động lại dịch vụ (ứng dụng tự cập nhật bảng) rồi thử lại. [Chi tiết kỹ thuật: " + [err.code, err.constraint, err.column, err.message].filter(Boolean).join(" | ").slice(0, 200) + "]");
    if (err && err.code === "42501") return fail(res, 503, "Tài khoản qa_rw thiếu quyền trên CSDL. Báo IT chạy CAP-QUYEN-CSDL.sql trên qa_db.", { code: err.code });
    res.status(500).json(PGE.body(err, "Lỗi hệ thống, thử lại hoặc báo IT"));
  });
  return app;
}

module.exports = { createApp };

if (require.main === module) {
  if (!SECRET) log("CANH BAO: chua co PORTAL_SECRET - moi yeu cau se bi tu choi. Cai ung dung bang CAI-DAT-UNG-DUNG.ps1 cua trang chu.");
  const pool = new Pool({ max: 8, idleTimeoutMillis: 30000, options: "-c search_path=" + SCHEMA + ",public", ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : undefined });
  pool.on("error", e => log("Loi ket noi PostgreSQL:", e.message));
  pool.query(ddl(SCHEMA))
    .then(() => pool.query(`SELECT count(*)::int AS n FROM ${SCHEMA}.submissions`))
    .then(r => log(`PostgreSQL OK: ${process.env.PGUSER}@${process.env.PGHOST}/${process.env.PGDATABASE} schema ${SCHEMA} - ${r.rows[0].n} phieu`))
    .then(() => createApp(pool))
    .then(app => app.listen(PORT, HOST, () => log(`QA Form chay tai http://${HOST}:${PORT}  (BASE_PATH=${process.env.BASE_PATH || "-"})`)))
    .catch(e => { log("KHONG KHOI DONG DUOC:", e.message); process.exit(1); });   // Task Scheduler tu chay lai sau 1 phut
}
