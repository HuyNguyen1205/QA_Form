/* Kho template QA Form (tu OP_Roasting): template chuan nam trong CSDL (<schema>.templates), giu trong bo nho de tra cuu nhanh.
   - Lan dau (bang trong): nap cac bieu mau goc CHEM LAB / MICRO LAB tu lib/templates.js.
   - Admin sua BAN NHAP (draft) roi BAN HANH -> phien ban moi (version + 1); ban cu chuyen 'retired'.
   - Phieu da dien luon hien theo dung phien ban luc lap (get(code, version)). */
"use strict";
const SEED = require("./templates");
const SCHEMA = process.env.QA_FORM_SCHEMA || "qa_form";

// Cot hien thi cua tung bieu mau goc (dung thu tu ban giay) + tieu de rieng. Admin doi duoc trong trinh sua template.
const CHK = { cols: ["no", "area", "desc", "status", "note"], heads: { area: ["Nguồn tham khảo", "Reference Source"], desc: ["Hoạt động/Tiêu chuẩn", "Activities/Standard"], status: ["Trạng thái/Giá trị", "Status/Value"] } };
const SEED_LAYOUT = {
  F001: { cols: ["no", "area", "desc", "status", "note"] },
  F002: { cols: ["no", "area", "desc", "status", "note"], heads: { status: ["Trạng thái", "Status"] } },
  F003: { cols: ["no", "area", "desc", "freq", "status", "note"], heads: { status: ["Trạng thái", "Status"] } },
  F004: { cols: ["no", "area", "desc", "mat", "qty", "status", "note"], heads: { area: ["Khu vực", "Area"], desc: ["Thiết bị", "Equipment"], status: ["Tình trạng", "Status"] } },
  F005: { cols: ["no", "area", "desc", "ref", "status", "note"], heads: { area: ["Thiết bị", "Devices"], desc: ["Mô tả", "Description"] } },
  F006: { cols: ["no", "desc", "ref", "std", "unit", "status", "note"], heads: { desc: ["Vị trí", "Position"] } },
  F011: CHK, F013: CHK, F014: CHK, F016: CHK,
  F009: { cols: ["no", "area", "desc", "ref", "status"], heads: { area: ["Vị trí", "Position"], desc: ["Tiêu chuẩn", "Standard"], ref: ["Hình ảnh tiêu chuẩn", "Standard Picture"], status: ["Trạng thái", "Status"] } }
};
const COL_KEYS = ["no", "area", "desc", "freq", "mat", "qty", "ref", "photo", "std", "unit", "status", "note"];
const HEADER_KEYS = ["date", "shift", "product", "product_code", "po1", "po2", "from_product", "to_product", "batch_gc"];
const HEADER_DEF = {
  date: { vi: "Ngày", en: "Date", type: "date" }, shift: { vi: "Ca", en: "Shift", type: "shift" },
  product: { vi: "Sản phẩm", en: "Product" }, product_code: { vi: "Mã sản phẩm", en: "Product code" },
  po1: { vi: "PO (1)", en: "PO (1)" }, po2: { vi: "PO (2)", en: "PO (2)" },
  from_product: { vi: "Từ sản phẩm", en: "From product" }, to_product: { vi: "Sang sản phẩm", en: "To product" }, batch_gc: { vi: "Batch GC", en: "Batch GC" }
};

const clone = o => JSON.parse(JSON.stringify(o));
const S = (v, n) => String(v === undefined || v === null ? "" : v).trim().slice(0, n);
const numOrU = v => (v === "" || v === null || v === undefined ? undefined : Number(v));

// Danh so thu tu hien thi: nhom (BRITTLE / SLEEVE) dem rieng
function renumber(items) {
  const cnt = {};
  for (const it of items) { const g = it.group || ""; cnt[g] = (cnt[g] || 0) + 1; it.no = String(cnt[g]); }
  return items;
}

/* Kiem tra + lam sach noi dung template do Admin gui len. base = phien ban dang dung (de giu cau truc cot cua bien ban rang). */
function validate(input, base) {
  const errs = [];
  const d = input || {};
  const out = { code: base.code, short: base.short, kind: base.kind };
  out.vi = S(d.vi, 160); out.en = S(d.en, 160);
  if (!out.vi) errs.push("Chưa nhập tên checklist (tiếng Việt).");
  if (!out.en) errs.push("Chưa nhập tên checklist (tiếng Anh).");
  out.effective = S(d.effective, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(out.effective)) errs.push("Ngày hiệu lực không hợp lệ.");
  out.freq = { vi: S((d.freq || {}).vi, 80) || base.freq.vi, en: S((d.freq || {}).en, 80) || base.freq.en };
  const pd = numOrU(d.periodDays);
  if (pd !== undefined) { if (!Number.isInteger(pd) || pd < 1 || pd > 3660) errs.push("Chu kỳ (ngày) phải là số nguyên 1–3660."); else out.periodDays = pd; }
  if (S(d.note, 400)) out.note = S(d.note, 400);

  // Dau phieu
  const hdr = Array.isArray(d.header) ? d.header : [];
  const seen = new Set();
  out.header = [];
  for (const h of hdr) {
    const key = S(h && h.key, 20);
    if (!HEADER_KEYS.includes(key) || seen.has(key)) continue;
    seen.add(key);
    out.header.push(Object.assign({ key }, HEADER_DEF[key], { vi: S(h.vi, 40) || HEADER_DEF[key].vi, en: S(h.en, 40) || HEADER_DEF[key].en },
      key === "date" || key === "shift" || h.req ? { req: true } : {}));
  }
  if (base.noHead) { out.header = []; out.noHead = true; }   // 12/11/2026: bieu mau QA khong co o Date / Shift dau phieu
  else for (const k of ["shift", "date"]) if (!seen.has(k)) out.header.unshift(Object.assign({ key: k, req: true }, HEADER_DEF[k]));

  if (base.kind === "record") {
    // Bien ban rang: cau truc cot co dinh (cong thuc phu thuoc), chi doi ten / don vi / bat buoc va tieu chuan ACN - do am
    const cols = (name, list) => base[name].map(bc => {
      const c = (list || []).find(x => x && x.k === bc.k) || {};
      const o = Object.assign({}, bc, { vi: S(c.vi, 60) || bc.vi });
      if (bc.type !== "calc") { o.unit = S(c.unit, 12) || undefined; if (c.req) o.req = true; else delete o.req; }
      if (o.unit === undefined) delete o.unit;
      return o;
    });
    if (base.qBatch) out.qBatch = true;
    if (base.stock) out.stock = base.stock;
    out.batchCols = cols("batchCols", d.batchCols);
    out.qualityCols = cols("qualityCols", d.qualityCols);
    const st = d.std || {};
    out.std = { acnTarget: Number(st.acnTarget), acnTol: Number(st.acnTol), moistMax: Number(st.moistMax) };
    for (const [k, lbl] of [["acnTarget", "ACN chuẩn"], ["acnTol", "Dung sai ACN"], ["moistMax", "Độ ẩm tối đa"]])
      if (!Number.isFinite(out.std[k]) || out.std[k] < 0 || out.std[k] > 1000) errs.push(lbl + " phải là số hợp lệ.");
    return { form: out, errs };
  }

  if (base.kind === "grid") {
    // Bieu mau dang bang co cong thuc: cau truc + cong thuc co dinh, chi doi ten / don vi / bat buoc cua cot, ten o tong, ten o nhap rieng
    const byK = (list, k) => (Array.isArray(list) ? list : []).find(x => x && x.k === k) || {};
    out.tables = base.tables.map(bt => {
      const dt = (Array.isArray(d.tables) ? d.tables : []).find(x => x && x.key === bt.key) || {};
      return Object.assign({}, bt, { cols: bt.cols.map(bc => {
        const c = byK(dt.cols, bc.k), o = Object.assign({}, bc, { vi: S(c.vi, 60) || bc.vi });
        if (bc.type !== "calc") { o.unit = S(c.unit, 12) || undefined; if (c.req && bc.type !== "chk") o.req = true; else delete o.req; }
        if (o.unit === undefined) delete o.unit;
        // 18/11/2026 (audit): sua duoc TIEU CHUAN min / max cua cot so (thong so -> phien ban moi qua Manager duyet)
        if ((bc.type === "num" || bc.type === "cfu") && c.lim && typeof c.lim === "object") {
          const L = Object.assign({}, bc.lim || {});
          for (const k of ["min", "max"]) { const v = c.lim[k]; if (v === "" || v === null || v === undefined) delete L[k]; else if (Number.isFinite(Number(v))) L[k] = Number(v); else errs.push("Tiêu chuẩn " + k + " của cột " + o.vi + " phải là số."); }
          if (L.min !== undefined && L.max !== undefined && L.min > L.max) errs.push("Cột " + o.vi + ": min lớn hơn max.");
          if (Object.keys(L).length) o.lim = L; else delete o.lim;
        }
        return o;
      }) });
    });
    const named = (list, src) => list.map(b => Object.assign({}, b, { vi: S(byK(src, b.k).vi, 60) || b.vi }));
    out.totals = named(base.totals || [], d.totals);
    out.fields = named(base.fields || [], d.fields);
    if (base.fieldsTitle) out.fieldsTitle = base.fieldsTitle;
    for (const k of ["group", "formulaNote", "fieldsTop", "anyTable", "decision"]) if (base[k]) out[k] = base[k];   // 10/11/2026: Release / LINE / INCOME
    if (base.effNote && out.effective === base.effective && out.version === undefined) out.effNote = base.effNote;   // admin da doi ngay hieu luc = da xac nhan
    if (base.footNote) out.footNote = base.footNote;
    if (base.signLast) out.signLast = true;
    return { form: out, errs };
  }

  // Cot hien thi
  const cl = (Array.isArray(d.cols) ? d.cols : base.cols || []).filter(c => COL_KEYS.includes(c));
  out.cols = [...new Set(cl)];
  for (const must of ["no", "desc", "status"]) if (!out.cols.includes(must)) errs.push("Cột bắt buộc phải có: " + must);
  out.cols.sort((a, b) => COL_KEYS.indexOf(a) - COL_KEYS.indexOf(b));
  if (out.cols.includes("note") === false && out.cols.includes("photo") === false && out.cols.length < 3) errs.push("Template quá ít cột.");
  out.heads = {};
  for (const [k, v] of Object.entries(d.heads || {})) if (COL_KEYS.includes(k) && Array.isArray(v) && (S(v[0], 40) || S(v[1], 40))) out.heads[k] = [S(v[0], 40), S(v[1], 40)];

  // Hang muc
  const items = Array.isArray(d.items) ? d.items : [];
  if (!items.length) errs.push("Template phải có ít nhất 1 hạng mục.");
  if (items.length > 300) errs.push("Tối đa 300 hạng mục.");
  const keys = new Set();
  let auto = 0;
  out.items = items.slice(0, 300).map((x, i) => {
    x = x || {};
    let k = S(x.k, 12);
    if (!/^[A-Za-z0-9_]{1,12}$/.test(k) || keys.has(k)) { do { k = "n" + (++auto); } while (keys.has(k) || items.some(y => y && y.k === k)); }
    keys.add(k);
    const row = "Hạng mục " + (i + 1) + ": ";
    const it = { k, a: S(x.a, 60), t: x.t === "num" ? "num" : "ok", vi: S(x.vi, 400), en: S(x.en, 400) };
    if (!it.vi) errs.push(row + "chưa nhập nội dung tiếng Việt.");
    if (!it.a && out.cols.includes("area")) errs.push(row + "chưa nhập khu vực / thiết bị.");
    if (!it.a) it.a = "-";
    if (S(x.group, 30)) it.group = S(x.group, 30).toUpperCase();
    if (it.t === "num") {
      const mn = numOrU(x.min), mx = numOrU(x.max);
      if (mn !== undefined && !Number.isFinite(mn)) errs.push(row + "Min không phải số.");
      if (mx !== undefined && !Number.isFinite(mx)) errs.push(row + "Max không phải số.");
      if (mn !== undefined && mx !== undefined && mn > mx) errs.push(row + "Min lớn hơn Max.");
      if (mn !== undefined) it.min = mn;
      if (mx !== undefined) it.max = mx;
      if (S(x.unit, 12)) it.unit = S(x.unit, 12);
    } else if (S(x.unit, 12)) it.unit = S(x.unit, 12);
    if (S(x.std, 120)) it.std = S(x.std, 120);
    if (x.she) it.she = true;
    if (x.photo === "req" || x.photo === true) it.photo = "req";
    if (["S", "Q", "Y"].includes(x.freq)) it.freq = x.freq;
    if (S(x.mat, 30)) it.mat = S(x.mat, 30);
    const qty = numOrU(x.qty);
    if (qty !== undefined) { if (!Number.isInteger(qty) || qty < 0 || qty > 100000) errs.push(row + "Số lượng phải là số nguyên."); else it.qty = qty; }
    const ref = S(x.ref, 200);
    if (ref) { if (/^(img\/[A-Za-z0-9_.-]+\.(jpg|jpeg|png|webp)|api\/ref-images\/\d{1,15})$/.test(ref)) it.ref = ref; else errs.push(row + "ảnh tiêu chuẩn không hợp lệ."); }
    if (S(x.hint, 200)) it.hint = S(x.hint, 200);
    if (S(x.check, 200)) it.check = S(x.check, 200);
    return it;
  });
  renumber(out.items);
  return { form: out, errs };
}

function createStore() {
  let byKey = new Map(), activeBy = new Map(), drafts = new Map(), rows = [];
  const refCache = new Map();          // anh tieu chuan tai len: id -> {mime, bytes}

  function index(list) {
    byKey = new Map(); activeBy = new Map(); drafts = new Map(); rows = list;
    for (const r of list) {
      const f = Object.assign(clone(r.data), { code: r.code, version: r.version, active: r.status === "active", status: r.status });
      if (!f.no && f.items) renumber(f.items);
      if (r.status === "draft") { drafts.set(r.code, Object.assign(f, { draft_id: r.id, updated_at: r.updated_at, updated_by_name: r.updated_by_name,
        review: { status: r.review_status || null, by: r.submitted_by, by_name: r.submitted_by_name, at: r.submitted_at, note: r.submit_note, reviewed_by_name: r.reviewed_by_name, reviewed_at: r.reviewed_at, reject_reason: r.reject_reason } })); continue; }
      f.changes = r.changes || null; f.approved_by_name = r.published_by_name; f.approved_at = r.published_at;
      byKey.set(r.code + "@" + r.version, f);
      if (r.status === "active") activeBy.set(r.code, f);
    }
  }

  async function seed(pool) {
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(hashtext('qa_form:seed'))");
      const n = (await c.query(`SELECT count(*)::int AS n FROM ${SCHEMA}.templates`)).rows[0].n;
      if (!n) {
        for (const f of SEED.FORMS) {
          const data = Object.assign(clone(f), SEED_LAYOUT[f.short] || {});
          delete data.active; delete data.version; delete data.code; delete data.upgradeNote;
          await c.query(`INSERT INTO ${SCHEMA}.templates (code, version, status, data, note, created_by_name, published_by_name, published_at)
                         VALUES ($1, $2, 'active', $3, 'Bản gốc số hóa từ biểu mẫu giấy', 'Hệ thống', 'Hệ thống', now())`, [f.code, f.version, data]);
        }
        await c.query(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_name, detail) VALUES ('template_seed', 'all', 'Hệ thống', $1)`, [{ count: SEED.FORMS.length }]);
      }
      await c.query("COMMIT");
    } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
  }

  /* 18/11/2026 (audit): cap nhat template goc khi ung dung nang cap - KHONG con tu ban hanh / sua thang ban dang dung.
     - bieu mau moi (ma chua co trong CSDL) -> them vao, dang dung (ban hanh lan dau)
     - noi dung goc trong ma nguon khac ban dang dung -> tao / cap nhat BAN NHAP "Hệ thống" o trang thai CHO MANAGER DUYET
       (moi lan ma nguon doi chi de xuat 1 lan: luu dau van tay o app_settings.seed_seen; Manager tu choi thi khong de xuat lai cung noi dung).
     - Admin dang co ban nhap rieng -> khong dong vao (de xuat lai o lan khoi dong sau khi ban nhap do xong). */
  async function ensure(pool) {
    const c = await pool.connect();
    const added = [];
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(hashtext('qa_form:seed'))");
      const all = (await c.query(`SELECT id, code, version, status, data, created_by_name, updated_by_name, published_by_name FROM ${SCHEMA}.templates`)).rows;
      const seenRow = (await c.query(`SELECT value FROM ${SCHEMA}.app_settings WHERE key = 'seed_seen'`)).rows[0];
      const seen = Object.assign({}, seenRow && seenRow.value);
      const sorted = v => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => (v[k] === undefined ? o : (o[k] = sorted(v[k]), o)), {}) : v);
      const hash = d => require("crypto").createHash("md5").update(JSON.stringify(sorted(d))).digest("hex");
      const proposed = [];
      /* 29/11/2026 SUA LOI 1 lan: ban nhap "He thong" da duoc duyet bang code cu (mat thay doi cau truc) -> xoa dau van tay de DE XUAT LAI ban goc */
      if (!seen.__fix20261129) {
        const bad = (await c.query(`SELECT DISTINCT target FROM ${SCHEMA}.admin_log WHERE action = 'template_publish' AND detail->>'submitted_by' = 'Hệ thống'`)).rows;
        for (const b of bad) delete seen[b.target];
        seen.__fix20261129 = true;
      }
      for (const f of SEED.FORMS) {
        const data = JSON.parse(JSON.stringify(Object.assign(clone(f), SEED_LAYOUT[f.short] || {})));
        delete data.active; delete data.version; delete data.code; delete data.upgradeNote;
        const mine = all.filter(r => r.code === f.code), act = mine.find(r => r.status === "active");
        if (!mine.length) {
          await c.query(`INSERT INTO ${SCHEMA}.templates (code, version, status, data, note, created_by_name, published_by_name, published_at)
                         VALUES ($1, $2, 'active', $3, 'Bản gốc số hóa từ biểu mẫu giấy', 'Hệ thống', 'Hệ thống', now())`, [f.code, f.version, data]);
          added.push(f.short + " v" + f.version); seen[f.code] = hash(data); continue;
        }
        if (!act) continue;
        const h = hash(data);
        const cmp = Object.assign({}, act.data, { effective: data.effective });        // ngay hieu luc = ngay Manager duyet, khong tinh la khac noi dung
        if (hash(cmp) === h || seen[f.code] === h) { seen[f.code] = h; continue; }
        if (!seenRow && act.published_by_name !== "Hệ thống") { seen[f.code] = h; continue; }   // lan dau: ban Admin tu ban hanh truoc day -> khong de xuat quay ve ban goc
        const dr = mine.find(r => r.status === "draft");
        const note = f.upgradeNote || "Cập nhật theo biểu mẫu gốc (mã nguồn ứng dụng)";
        if (dr && !(dr.created_by_name === "Hệ thống" && (!dr.updated_by_name || dr.updated_by_name === "Hệ thống"))) continue;   // ban nhap cua Admin: de sau
        const maxv = Math.max(...mine.map(r => r.version));
        if (dr) await c.query(`UPDATE ${SCHEMA}.templates SET data = $2, updated_by_name = 'Hệ thống', updated_at = now(), review_status = 'pending', submitted_by = NULL,
                                 submitted_by_name = 'Hệ thống', submitted_at = now(), submit_note = $3, reject_reason = NULL WHERE id = $1`, [dr.id, data, note]);
        else await c.query(`INSERT INTO ${SCHEMA}.templates (code, version, status, data, created_by_name, updated_by_name, review_status, submitted_by_name, submitted_at, submit_note)
                            VALUES ($1, $2, 'draft', $3, 'Hệ thống', 'Hệ thống', 'pending', 'Hệ thống', now(), $4)`, [f.code, maxv + 1, data, note]);
        await c.query(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_name, detail) VALUES ('template_submit', $1, 'Hệ thống', $2)`, [f.code, { note, system: true }]);
        seen[f.code] = h; proposed.push(f.short);
      }
      if (added.length) await c.query(`INSERT INTO ${SCHEMA}.admin_log (action, target, actor_name, detail) VALUES ('template_seed', 'upgrade', 'Hệ thống', $1)`, [{ added }]);
      await c.query(`INSERT INTO ${SCHEMA}.app_settings (key, value, updated_by_name, updated_at) VALUES ('seed_seen', $1, 'Hệ thống', now())
                     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [JSON.stringify(seen)]);
      await c.query("COMMIT");
      if (proposed.length) added.push(...proposed.map(x => x + " (bản nháp chờ Manager duyệt)"));
    } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
    return added;
  }

  const api = {
    SHIFTS: SEED.SHIFTS, GROUPS: SEED.GROUPS || [], SEED_LAYOUT, COL_KEYS, HEADER_KEYS, HEADER_DEF, validate,
    get FORMS() { return [...activeBy.values()].sort((a, b) => a.short.localeCompare(b.short)); },
    get: (code, version) => byKey.get(code + "@" + version) || null,
    active: code => activeBy.get(code) || null,
    draft: code => drafts.get(code) || null,
    versions: code => rows.filter(r => r.code === code && r.status !== "draft").map(r => ({ id: r.id, version: r.version, status: r.status, effective: (r.data || {}).effective,
      note: r.note, published_by_name: r.published_by_name, published_at: r.published_at })).sort((a, b) => b.version - a.version),
    async load(pool) {
      let r;
      try { r = await pool.query(`SELECT * FROM ${SCHEMA}.templates ORDER BY code, version`); }
      catch (e) { if (e.code === "42P01") throw Object.assign(new Error("Chưa có bảng " + SCHEMA + ".templates (ứng dụng tự tạo khi khởi động)"), { code: e.code }); throw e; }
      if (!r.rows.length) { await seed(pool); r = await pool.query(`SELECT * FROM ${SCHEMA}.templates ORDER BY code, version`); }
      else if (!process.env.OP_NO_TEMPLATE_UPGRADE) {
        try { if ((await ensure(pool)).length) r = await pool.query(`SELECT * FROM ${SCHEMA}.templates ORDER BY code, version`); }
        catch (e) { console.error("[templates] khong nang cap duoc template goc:", e.message); }
      }
      index(r.rows);
      return api;
    },
    async refImage(pool, id) {
      if (refCache.has(id)) return refCache.get(id);
      const r = await pool.query(`SELECT mime, bytes FROM ${SCHEMA}.ref_images WHERE id = $1`, [id]);
      if (r.rows[0]) refCache.set(id, r.rows[0]);
      return r.rows[0] || null;
    },
    refCached: id => refCache.get(String(id)) || refCache.get(Number(id)) || null,
    async preloadRefs(pool, forms) {         // nap san anh tai len cho bo dung Excel (dong bo)
      for (const f of forms) for (const it of f.items || []) {
        const m = /^api\/ref-images\/(\d+)$/.exec(it.ref || "");
        if (m && !refCache.has(m[1])) { const x = await api.refImage(pool, m[1]); if (x) refCache.set(m[1], x); }
      }
    }
  };
  return api;
}

module.exports = { createStore, validate, SEED_LAYOUT, COL_KEYS, HEADER_KEYS, renumber };
