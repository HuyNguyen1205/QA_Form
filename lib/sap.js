/* Ket noi SAP Business One Service Layer cho tab SAP cua QA Form - CHI DOC (khong ghi gi vao SAP).
   Lay: (1) cac lenh san xuat (PO) con OPEN (trang thai nam o truong tu dinh nghia UDF cua lenh, vd U_Status = 'Open'; PO Closed thi bo);
        (2) cac pallet (SSCC) da nhap kho tu cac PO do: Goods Receipt from Production (InventoryGenEntries) hoac mot "SQL Query" co san trong SAP.
   Moi dong tra ve dung 10 cot cua SAP TEMPLATE.xlsx: ITEMCODE, ITEMNAME, BATCH, PO, SSCC, QTY, DOCDATE, DOCTIME, MNFDATE, EXPDATE.
   Cau hinh (file sap.config.json canh server.js, hoac bien moi truong; file uu tien):
     { "url": "https://SAP-SERVER:50000/b1s/v1", "company": "...", "user": "SAP_READONLY_USER", "password": "...", "caFile": "", "insecure": true,
       "poStatusField": "",                // ten truong UDF trang thai tren lenh san xuat (khong co U_ thi tu them). De trong = tu do theo nhan poStatusLabel (can quyen doc UserFieldsMD)
       "poStatusLabel": "PO Status",       // nhan (mo ta) cua UDF trang thai, dung de tu do ten truong
       "poOpenValues": ["", "Released"],   // gia tri nghia la con mo; "" = de trong (chua chon). PO Completed / Closed thi bo
       "palletSource": "goodsReceipt",     // goodsReceipt | sqlQuery | none (none = chi lay Item code + PO, chua co pallet)
       "ssccField": "",                    // De trong = SSCC la SO LO CHUAN cua SAP (BatchNumber; SAP cua nha may doi nhan cot "Batch" thanh "SSCC" bang Changing Description). Dien ten truong neu SSCC nam o UDF khac
       "batchField": "BatchAttribute1",    // truong cua dong lo chua BATCH that (cot "Batch" tren man hinh SAP = Batch Attribute 1; "SSCC Status" = Batch Attribute 2)
       "mnfField": "U_MnfDate", "expField": "U_ExpirDate",   // UDF dong phieu nhap kho: ngay san xuat / han dung (dung khi lo SAP khong co)
       "lookbackDays": 90,                 // chi tim phieu nhap kho trong ngan ay ngay (tinh tu ngay PO som nhat con mo)
       "sqlQueryName": "" }                // palletSource = sqlQuery: ma SQL Query (cot tra ve dat dung ten 10 cot mau)
   Bien moi truong tuong ung: SAP_URL, SAP_COMPANY, SAP_USER, SAP_PASSWORD, SAP_CA_FILE, SAP_INSECURE=1, SAP_PO_STATUS_FIELD, SAP_PO_STATUS_LABEL, SAP_PO_OPEN_VALUES (cach nhau dau phay; "(trong)" = de trong),
     SAP_PALLET_SOURCE, SAP_SSCC_FIELD, SAP_LOOKBACK_DAYS, SAP_SQL_QUERY.
   Khong cau hinh -> tinh nang tat, tab SAP van nhap Excel binh thuong. Mat khau KHONG bao gio gui ve trinh duyet. */
"use strict";
const https = require("https");
const http = require("http");
const fs = require("fs");
const path = require("path");

const IDENT = /^[A-Za-z_][A-Za-z0-9_]{0,60}$/;
const lit = s => "'" + String(s).replace(/'/g, "''") + "'";          // chuoi OData: nhan doi dau '

function loadConfig(file) {
  let f = {};
  const p = file || process.env.SAP_CONFIG || path.join(__dirname, "..", "sap.config.json");
  try { f = JSON.parse(fs.readFileSync(p, "utf8").replace(/^﻿/, "")); } catch (e) { if (e.code !== "ENOENT") console.error("sap.config.json loi:", e.message); }
  const e = process.env;
  let ov = f.poOpenValues !== undefined ? f.poOpenValues : e.SAP_PO_OPEN_VALUES;
  if (typeof ov === "string") ov = ov.split(",").map(s => s.trim()).filter(Boolean).map(x => /^\(tr[oố]ng\)$/i.test(x) ? "" : x);
  if (!Array.isArray(ov) || !ov.length) ov = ["", "Released"];
  const c = {
    url: String(f.url || e.SAP_URL || "").replace(/\/+$/, ""), company: f.company || e.SAP_COMPANY || "",
    user: f.user || e.SAP_USER || "", password: f.password || e.SAP_PASSWORD || "",
    caFile: f.caFile || e.SAP_CA_FILE || "", insecure: f.insecure === true || e.SAP_INSECURE === "1",
    timeoutMs: Number(f.timeoutMs) || 30000, cacheMs: Number(f.cacheMs) || 300000,
    poStatusField: String(f.poStatusField || e.SAP_PO_STATUS_FIELD || "").trim(),
    poStatusLabel: String(f.poStatusLabel || e.SAP_PO_STATUS_LABEL || "PO Status").trim(),
    poOpenValues: ov.map(x => (x === null || x === undefined ? "" : String(x))),
    poScope: String(f.poScope || e.SAP_PO_SCOPE || "all").trim().toLowerCase() === "open" ? "open" : "all",         // all = moi PO trong khoang ngay (mac dinh) | open = chi PO chua dong
    groupByBatch: f.groupByBatch === true || e.SAP_GROUP_BATCH === "1",                                                // false (mac dinh) = moi dong 1 pallet SSCC theo template; true = moi dong 1 Batch (QTY cong theo batch)
    palletSource: String(f.palletSource || e.SAP_PALLET_SOURCE || "goodsReceipt").trim(),
    ssccField: String(f.ssccField || e.SAP_SSCC_FIELD || "").trim(),
    mnfField: String(f.mnfField === undefined ? "U_MnfDate" : f.mnfField).trim(), expField: String(f.expField === undefined ? "U_ExpirDate" : f.expField).trim(),
    batchField: String(f.batchField === undefined ? "BatchAttribute1" : f.batchField).trim(),
    lookbackDays: Math.max(1, Math.min(730, Number(f.lookbackDays || e.SAP_LOOKBACK_DAYS) || 90)),
    sqlQueryName: String(f.sqlQueryName || e.SAP_SQL_QUERY || "").trim(),
    maxRows: Math.max(100, Math.min(20000, Number(f.maxRows) || 20000))
  };
  if (c.poStatusField && !/^U_/i.test(c.poStatusField) && IDENT.test(c.poStatusField) && !/^(ProductionOrderStatus|Remarks)$/.test(c.poStatusField)) c.poStatusField = "U_" + c.poStatusField;
  c.enabled = !!(c.url && c.company && c.user && c.password);
  return c;
}

const VERSION = "20261113 Ver10";
function createSap(cfg) {
  cfg = cfg || loadConfig();
  const u = cfg.enabled ? new URL(cfg.url) : null;
  const isHttps = u && u.protocol === "https:";
  const agent = u ? new (isHttps ? https : http).Agent({ keepAlive: true, maxSockets: 4,
    ...(isHttps ? { rejectUnauthorized: !cfg.insecure, ca: cfg.caFile ? fs.readFileSync(cfg.caFile) : undefined } : {}) }) : null;
  let cookies = null, loginP = null;
  const cache = new Map();
  const err = (msg, code) => Object.assign(new Error(msg), { code });

  function raw(method, p, body, ck, extra) {
    return new Promise((resolve, reject) => {
      const data = body ? Buffer.from(JSON.stringify(body)) : null;
      const headers = Object.assign({ Accept: "application/json" }, extra || {});
      if (data) { headers["Content-Type"] = "application/json"; headers["Content-Length"] = data.length; }
      if (ck) headers.Cookie = ck;
      const req = (isHttps ? https : http).request({ hostname: u.hostname, port: u.port || (isHttps ? 443 : 80), method, agent,
        path: u.pathname.replace(/\/+$/, "") + p, headers, timeout: cfg.timeoutMs }, res => {
        const ch = []; res.on("data", d => ch.push(d));
        res.on("end", () => {
          let j = null; const t = Buffer.concat(ch).toString("utf8");
          try { j = JSON.parse(t); } catch (e) { /* khong phai JSON */ }
          resolve({ status: res.statusCode, json: j, setCookie: res.headers["set-cookie"] || [] });
        });
      });
      req.on("timeout", () => req.destroy(err("SAP không phản hồi (quá thời gian chờ).", "SAP_TIMEOUT")));
      req.on("error", reject);
      if (data) req.write(data);
      req.end();
    });
  }
  async function login() {
    if (!loginP) loginP = (async () => {
      const r = await raw("POST", "/Login", { CompanyDB: cfg.company, UserName: cfg.user, Password: cfg.password });
      if (r.status !== 200 || !r.json) {
        const m = r.json && r.json.error && r.json.error.message && r.json.error.message.value;
        throw err("Đăng nhập SAP thất bại" + (m ? ": " + m : " (HTTP " + r.status + ")"), "SAP_LOGIN");
      }
      const jar = r.setCookie.map(s => s.split(";")[0]).filter(Boolean);                      // B1SESSION + ROUTEID (Service Layer nhieu node)
      if (!jar.some(s => s.startsWith("B1SESSION="))) jar.push("B1SESSION=" + r.json.SessionId);
      cookies = jar.join("; ");
    })().finally(() => { loginP = null; });
    return loginP;
  }
  async function get(p, extra) {
    if (!cookies) await login();
    let r = await raw("GET", p, null, cookies, extra);
    if (r.status === 401 || (r.json && r.json.error && r.json.error.code === 301)) { cookies = null; await login(); r = await raw("GET", p, null, cookies, extra); }
    return r;
  }
  const enc = s => encodeURIComponent(s).replace(/'/g, "%27");
  const msgOf = r => r.json && r.json.error && r.json.error.message && r.json.error.message.value;
  const need = () => { if (!cfg.enabled) throw err("Chưa cấu hình kết nối SAP.", "SAP_OFF"); };

  // Doc het cac trang (Service Layer cat 20 dong / trang; xin 500 dong, theo odata.nextLink). Dung o max dong.
  async function getAll(p, max) {
    const out = []; let next = p, guard = 0;
    while (next && out.length < max && guard++ < 400) {
      const r = await get(next, { Prefer: "odata.maxpagesize=500" });
      if (r.status !== 200 || !r.json) {
        const m = msgOf(r), ent = (/^\/([A-Za-z0-9_]+)/.exec(p) || [])[1] || "";
        throw err("SAP trả lỗi" + (ent ? " khi đọc " + ent : "") + (m ? ": " + m : " (HTTP " + r.status + ")"), r.status === 400 ? "SAP_BADQ" : /permission/i.test(m || "") || r.status === 403 ? "SAP_PERM" : "SAP_ERR");
      }
      for (const x of r.json.value || []) out.push(x);
      let nl = r.json["odata.nextLink"] || r.json["@odata.nextLink"] || "";
      if (nl) { nl = decodeURI(String(nl)); const k = nl.indexOf("/b1s/v1"); if (k >= 0) nl = nl.slice(k + 7); nl = "/" + nl.replace(/^\/+/, ""); nl = nl.replace(/ /g, "%20").replace(/'/g, "%27"); }
      next = nl || null;
    }
    return out.slice(0, max);
  }

  // ----- Ten hang theo ma (danh muc Item Master Data), nho ket qua -----
  async function itemName(code) {
    const key = "item:" + String(code).toLowerCase(), hit = cache.get(key);
    if (hit && Date.now() - hit.at < cfg.cacheMs) return hit.v;
    const r = await get("/Items?$filter=" + enc("ItemCode eq " + lit(code)) + "&$select=ItemCode,ItemName&$top=1");
    const v = r.status === 200 && r.json && r.json.value && r.json.value[0] ? (r.json.value[0].ItemName || "") : "";
    cache.set(key, { at: Date.now(), v }); if (cache.size > 2000) cache.delete(cache.keys().next().value);
    return v;
  }

  // ----- (1) Lenh san xuat con OPEN theo truong UDF -----
  let statusField = cfg.poStatusField;
  // Ten truong UDF trang thai: cau hinh san, hoac tu do theo nhan (UserFieldsMD, bang OWOR = lenh san xuat)
  async function resolveField() {
    if (statusField) return statusField;
    const r = await get("/UserFieldsMD?$filter=" + enc("TableName eq 'OWOR' and Description eq " + lit(cfg.poStatusLabel)) + "&$select=Name,Description");
    const list = r.status === 200 && r.json && r.json.value ? r.json.value : null;
    if (!list || !list.length) throw err("Không tự dò được trường UDF “" + cfg.poStatusLabel + "” của lệnh sản xuất" + (list ? " (SAP không có UDF nào có nhãn này)" : " (tài khoản SAP chưa có quyền đọc danh sách UDF" + (msgOf(r) ? ": " + msgOf(r) : "") + ")") +
      " — đặt tên trường vào poStatusField trong sap.config.json (xem trang chẩn đoán api/sap/diag).", "SAP_CFG");
    statusField = "U_" + String(list[0].Name).replace(/^U_/i, "");
    return statusField;
  }
  const isOpen = v => cfg.poOpenValues.includes(v === null || v === undefined ? "" : String(v).trim());
  function openFilter(f) {
    if (!IDENT.test(f)) throw err("Tên trường trạng thái PO (poStatusField) không hợp lệ: " + f, "SAP_CFG");
    return "(" + cfg.poOpenValues.map(v => v === "" ? "(" + f + " eq null or " + f + " eq '')" : f + " eq " + lit(v)).join(" or ") + ")";
  }
  async function openPos(rg) {                                                          // PO trong khoang ngay (PostingDate): poScope = all -> moi PO; open -> chi PO chua dong (UDF trang thai)
    need();
    const onlyOpen = cfg.poScope === "open";
    let f = ""; try { f = await resolveField(); } catch (e) { if (onlyOpen) throw e; }      // che do "all": khong co UDF trang thai van lay duoc PO
    const sel = ["AbsoluteEntry", "DocumentNumber", "ItemNo", "ProductDescription", "PlannedQuantity", "PostingDate", "CreationDate", "DueDate"].concat(f ? [f] : []).join(",");
    const cond = [];
    if (onlyOpen) cond.push(openFilter(f));
    if (rg) cond.push("PostingDate ge " + lit(rg.from) + " and PostingDate le " + lit(rg.to));          // Posting date cua PO
    let list;
    try {
      list = await getAll("/ProductionOrders?" + (cond.length ? "$filter=" + enc(cond.join(" and ")) + "&" : "") + "$select=" + sel + "&$orderby=AbsoluteEntry%20desc", cfg.maxRows);
    } catch (e) {
      if (e.code === "SAP_BADQ") throw err("SAP không hiểu bộ lọc PO" + (onlyOpen ? " Open — kiểm tra tên trường UDF trạng thái (poStatusField = " + f + ") có đúng không" : "") + (e.message ? " · " + e.message : ""), "SAP_CFG");
      throw e;
    }
    const out = onlyOpen ? list.filter(p => isOpen(p[f])) : list;                       // che do open: kiem lai o may chu
    for (const p of out) p._status = f ? (String(p[f] === null || p[f] === undefined ? "" : p[f]).trim() || "Open") : "";   // UDF trong = Open (quy uoc cua nha may)
    return out;
  }

  // ----- (2) Pallet (SSCC) da nhap kho tu cac PO Open -----
  const pick = (o, f) => (o && o[f] !== undefined && o[f] !== null && String(o[f]).trim() !== "" ? String(o[f]).trim() : "");
  /* Pallet = DONG LO (batch) cua phieu Receipt from Production. Trong SAP cua nha may, o "Batch" chuan duoc doi nhan thanh "SSCC" (Changing Description):
       SSCC  = BatchNumber (so lo chuan)      BATCH that = BatchAttribute1      "SSCC Status" = BatchAttribute2
     Phieu chua bam "Gen Batch - SSCC" thi chua co dong lo -> chua co pallet (bo qua, co bao). */
  async function palletsFromReceipts(pos, warn) {
    const today = new Date(), lo = new Date(today.getTime() - cfg.lookbackDays * 864e5);
    let from = lo.toISOString().slice(0, 10);
    const minPost = pos.map(p => String(p.PostingDate || "").slice(0, 10)).filter(Boolean).sort()[0];
    if (minPost) from = minPost;                                                          // tim phieu nhap kho tu ngay PO som nhat con Open (khong bi gioi han boi lookbackDays)
    const byEntry = new Map(pos.map(p => [Number(p.AbsoluteEntry), p]));
    if (!byEntry.size) return [];
    const hdr = await getAll("/InventoryGenEntries?$filter=" + enc("DocDate ge " + lit(from) + " and Cancelled eq 'tNO'") + "&$select=" + enc("DocEntry,DocDate,DocTime,DocumentLines") + "&$orderby=DocEntry%20asc", cfg.maxRows * 2);
    const rows = [], lack = []; let noBatch = 0;
    for (const d of hdr) {
      for (const l of d.DocumentLines || []) {
        if (Number(l.BaseType) !== 202 || !byEntry.has(Number(l.BaseEntry))) continue;     // 202 = lenh san xuat
        const po = byEntry.get(Number(l.BaseEntry));
        if (!(l.BatchNumbers || []).length) { lack.push({ d, l, po }); continue; }          // dong phieu chua tra lo: thu tra o danh muc lo (BatchNumberDetails)
        for (const b of l.BatchNumbers) {
          const sscc = cfg.ssccField ? pick(b, cfg.ssccField) || pick(l, cfg.ssccField) || pick(d, cfg.ssccField) : pick(b, "BatchNumber");
          if (!sscc) { noBatch++; continue; }
          rows.push({ ITEMCODE: l.ItemCode || po.ItemNo, ITEMNAME: l.ItemDescription || po.ProductDescription || "", BATCH: (cfg.batchField ? pick(b, cfg.batchField) || pick(l, cfg.batchField) : "") || "",
            PO: String(po.DocumentNumber), SSCC: sscc, QTY: b.Quantity !== undefined && b.Quantity !== null ? b.Quantity : (l.U_QtyIn_ABatch !== undefined && l.U_QtyIn_ABatch !== null ? l.U_QtyIn_ABatch : null),   // QTY cua tung SSCC, KHONG lay tong dong phieu
            DOCDATE: d.DocDate, DOCTIME: d.DocTime, MNFDATE: b.ManufacturingDate || pick(l, cfg.mnfField) || null, EXPDATE: b.ExpiryDate || pick(l, cfg.expField) || null });
        }
      }
    }
    if (lack.length) {                                                                    // phieu khong tra dong lo (BatchNumbers rong): noi lo tu DANH MUC LO (BatchNumberDetails)
      /* Thuc te SAP nha may: DocumentLines.BatchNumbers = [] du lo da Gen. Danh muc lo co: Batch (= SSCC), BatchAttribute1 (= Batch that), AdmissionDate, ManufacturingDate,
         ExpirationDate, U_CreatedTime. Noi voi phieu / PO theo 2 cach:  (a) SSCC bat dau bang so PO (9 so) + so thu tu, cung ma hang;  (b) cung ma hang + ngay nhap (AdmissionDate = DocDate) + gio tao (U_CreatedTime = DocTime).
         QTY = U_QtyIn_ABatch cua dong phieu (SL moi lo), khong cong don. */
      const d10 = v => String(v || "").slice(0, 10), mins = v => { const m = /^(\d{1,2}):(\d{2})/.exec(String(v || "")); return m ? +m[1] * 60 + +m[2] : null; };
      const mn = lack.map(x => d10(x.d.DocDate)).sort()[0] || from, byPo = new Map(pos.map(p => [String(p.DocumentNumber), p]));
      let bl = [];
      try { bl = await getAll("/BatchNumberDetails?$filter=" + enc("AdmissionDate ge " + lit(mn)) + "&$select=" + enc("ItemCode,ItemDescription,Batch,BatchAttribute1,BatchAttribute2,AdmissionDate,ManufacturingDate,ExpirationDate,U_CreatedTime,SystemNumber"), 150000); if (bl.length >= 150000) warn.push("Danh mục lô quá lớn (150 000 lô) — thu hẹp khoảng ngày PO để không bị cắt bớt."); }
      catch (e) { warn.push("Không đọc được danh mục lô (BatchNumberDetails): " + e.message); }
      /* Gio tao lo (U_CreatedTime) thuong som hon gio phieu vai phut (vd lo 13:26, phieu 13:27) -> chon dong phieu cung ma hang + cung ngay + gio gan nhat, sai lech toi da TOL phut */
      const TOL = 10, near = (b, arr) => { const t = mins(b.U_CreatedTime); if (t === null) return null; let best = null, bd = 1e9;
        for (const x of arr) { if (x.l.ItemCode !== b.ItemCode || d10(x.d.DocDate) !== d10(b.AdmissionDate)) continue; const dt = Math.abs((mins(x.d.DocTime) === null ? 1e9 : mins(x.d.DocTime)) - t); if (dt <= TOL && dt < bd) { bd = dt; best = x; } }
        return best; };
      const seen = new Set(rows.map(r => r.SSCC)), okL = new Set(); let byPre = 0, byTm = 0, skipPo = 0;
      for (const b of bl) {
        const sscc = pick(b, "Batch"); if (!sscc || seen.has(sscc)) continue;
        let po = byPo.get(sscc.slice(0, 9)); if (po && String(po.ItemNo) !== String(b.ItemCode)) po = null;                    // (a) SSCC = so PO (9 so) + so thu tu
        const rc = near(b, po ? lack.filter(x => x.po === po) : lack);                                                       // (b) phieu cung ma hang / ngay / gio gan nhat
        if (po) byPre++; else if (rc) { po = rc.po; byTm++; }
        if (!po) { skipPo++; continue; }                                                                                     // lo khong thuoc PO Open nao
        seen.add(sscc); if (rc) okL.add(rc);
        const l = rc && rc.l, d = rc && rc.d;
        rows.push({ ITEMCODE: b.ItemCode || po.ItemNo, ITEMNAME: b.ItemDescription || po.ProductDescription || "", BATCH: (cfg.batchField ? pick(b, cfg.batchField) : "") || "",
          PO: String(po.DocumentNumber), SSCC: sscc, QTY: l && l.U_QtyIn_ABatch !== undefined && l.U_QtyIn_ABatch !== null ? l.U_QtyIn_ABatch : null,
          DOCDATE: d ? d.DocDate : d10(b.AdmissionDate) || null, DOCTIME: d ? d.DocTime : b.U_CreatedTime || null, MNFDATE: b.ManufacturingDate || null, EXPDATE: b.ExpirationDate || null });
      }
      noBatch += lack.filter(x => !okL.has(x) && !rows.some(r => r.PO === String(x.po.DocumentNumber) && r.ITEMCODE === x.l.ItemCode && d10(r.DOCDATE) === d10(x.d.DocDate))).length;
      warn.push("Danh mục lô SAP: đọc " + bl.length + " lô từ " + mn + "; nối được " + (byPre + byTm) + " lô vào PO (" + byPre + " theo số PO trong SSCC, " + byTm + " theo giờ phiếu), " + skipPo + " lô không thuộc PO trong khoảng ngày.");
    }
    if (noBatch) warn.push(noBatch + " dòng phiếu nhập kho của PO Open chưa có lô / SSCC (chưa bấm “Gen Batch - SSCC” trong phiếu Receipt from Production) — đã bỏ qua.");
    return rows;
  }
  async function palletsFromSqlQuery(pos, warn) {
    if (!cfg.sqlQueryName) throw err("palletSource = sqlQuery nhưng chưa đặt sqlQueryName.", "SAP_CFG");
    if (!IDENT.test(cfg.sqlQueryName)) throw err("sqlQueryName không hợp lệ.", "SAP_CFG");
    const list = await getAll("/SQLQueries(" + lit(cfg.sqlQueryName) + ")/List", cfg.maxRows);
    const open = new Set(pos.map(p => String(p.DocumentNumber)));
    let skip = 0; const rows = [];
    for (const r of list) {                                                              // SQL Query tra ve cot dung ten mau (khong phan biet hoa thuong)
      const g = {}; for (const k of Object.keys(r)) g[String(k).toUpperCase().replace(/[^A-Z]/g, "")] = r[k];
      if (!open.has(String(g.PO === undefined ? "" : g.PO).trim())) { skip++; continue; }  // chi giu PO dang Open
      rows.push(r);
    }
    if (skip) warn.push(skip + " dòng của SQL Query thuộc PO không còn Open — đã bỏ qua.");
    return rows;
  }

  function groupByBatch(pal) {
    const g = new Map(), out = [], num = v => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
    for (const r of pal) {
      if (!r.BATCH) { out.push(r); continue; }                                          // pallet chua co batch (thuoc tinh 1 trong): giu rieng theo SSCC
      const k = r.PO + "|" + r.ITEMCODE + "|" + r.BATCH, x = g.get(k);
      if (!x) { g.set(k, Object.assign({}, r, { SSCC: "", QTY: num(r.QTY) })); continue; }
      const q = num(r.QTY); if (q !== null) x.QTY = (x.QTY === null ? 0 : x.QTY) + q;
      if (String(r.DOCDATE || "") + " " + String(r.DOCTIME || "") > String(x.DOCDATE || "") + " " + String(x.DOCTIME || "")) { x.DOCDATE = r.DOCDATE; x.DOCTIME = r.DOCTIME; }
      if (r.MNFDATE && (!x.MNFDATE || r.MNFDATE < x.MNFDATE)) x.MNFDATE = r.MNFDATE;
      if (r.EXPDATE && (!x.EXPDATE || r.EXPDATE > x.EXPDATE)) x.EXPDATE = r.EXPDATE;
      if (!x.ITEMNAME && r.ITEMNAME) x.ITEMNAME = r.ITEMNAME;
    }
    return out.concat([...g.values()]);
  }
  // Lay du lieu cho tab SAP: moi PO Open it nhat 1 dong (ITEM CODE + PO), kem cac pallet da co.
  const ymd = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN(Date.parse(v)) ? String(v) : "";
  function range(o) {                                                                    // khoang ngay PO theo POSTING DATE: toi da 1 thang (31 ngay); mac dinh = thang hien tai (gio VN)
    const to = ymd(o && o.to) || new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
    const from = ymd(o && o.from) || to.slice(0, 8) + "01";
    if (from > to) throw err("Từ ngày phải nhỏ hơn hoặc bằng đến ngày.", "SAP_CFG");
    if ((Date.parse(to) - Date.parse(from)) / 864e5 > 31) throw err("Khoảng ngày PO (Posting date) tối đa 1 tháng (31 ngày).", "SAP_CFG");
    return { from, to };
  }
  async function pull(o) {
    need();
    const rg = range(o), warn = [], pos = await openPos(rg), out = [];
    const src = cfg.palletSource;
    let pal = [];
    if (src === "goodsReceipt") {
      try { pal = await palletsFromReceipts(pos, warn); }
      catch (e) {
        if (e.code !== "SAP_PERM") throw e;                                           // thieu quyen xem phieu nhap kho: van tra cac PO Open, bao rieng phan pallet
        warn.push("Tài khoản SAP (" + cfg.user + ") chưa có quyền xem phiếu nhập kho từ sản xuất nên chưa lấy được pallet / SSCC — mới có Item code + PO. Nhờ admin SAP cấp quyền xem Goods Receipt (InventoryGenEntries) cho tài khoản này. (" + e.message + ")");
      }
    }
    else if (src === "sqlQuery") pal = await palletsFromSqlQuery(pos, warn);
    else if (src !== "none") throw err("palletSource không hợp lệ: " + src + " (goodsReceipt | sqlQuery | none).", "SAP_CFG");
    for (const p of pos) {
      let name = p.ProductDescription || "";
      if (!name && p.ItemNo) name = await itemName(p.ItemNo);
      out.push({ ITEMCODE: p.ItemNo || "", ITEMNAME: name, PO: String(p.DocumentNumber), "PO STATUS": p._status || "" });                 // dong "moi tao BOM"
    }
    const nm = new Map(out.map(r => [r.PO + "|" + r.ITEMCODE, r.ITEMNAME]));
    const st = new Map(pos.map(p => [String(p.DocumentNumber), p._status || ""])); for (const r of pal) r["PO STATUS"] = st.get(String(r.PO)) || "";
    const grp = cfg.groupByBatch ? groupByBatch(pal) : pal;                                                        // moi dong = 1 Batch cua 1 PO; QTY = tong SL cac pallet (SSCC) cua batch do
    for (const r of grp) { if (!r.ITEMNAME && nm.get(String(r.PO) + "|" + r.ITEMCODE)) r.ITEMNAME = nm.get(String(r.PO) + "|" + r.ITEMCODE); out.push(r); }
    return { rows: out, range: rg, openPos: pos.length, pallets: grp.length, pallets_ssc: pal.length, warnings: warn };
  }

  // Chan doan (Admin): 1 lenh Open + 1 phieu nhap kho mau, de doi chieu ten truong UDF. Khong tra mat khau.
  async function diag() {
    need();
    const d = { version: VERSION, config: { url: cfg.url, company: cfg.company, user: cfg.user, insecure: cfg.insecure, poStatusField: cfg.poStatusField || "(tự dò theo nhãn " + cfg.poStatusLabel + ")", poOpenValues: cfg.poOpenValues,
      palletSource: cfg.palletSource, ssccField: cfg.ssccField || "(số lô chuẩn BatchNumber)", mnfField: cfg.mnfField, expField: cfg.expField, batchField: cfg.batchField, lookbackDays: cfg.lookbackDays, sqlQueryName: cfg.sqlQueryName }, steps: [] };
    const step = async (name, fn) => { try { d.steps.push({ name, ok: true, result: await fn() }); } catch (e) { d.steps.push({ name, ok: false, error: e.message }); } };
    await step("Đăng nhập", async () => { await login(); return "OK"; });
    await step("Tên trường UDF trạng thái PO", async () => ({ truong: await resolveField(), nhan: cfg.poStatusLabel, tuDo: !cfg.poStatusField }));
    await step("Các UDF của lệnh sản xuất (OWOR)", async () => { const r = await get("/UserFieldsMD?$filter=" + enc("TableName eq 'OWOR'") + "&$select=Name,Description,Type"); return r.json && r.json.value ? r.json.value.map(x => "U_" + x.Name + " = " + x.Description) : msgOf(r); });
    await step("PO Open (trống hoặc " + cfg.poOpenValues.filter(Boolean).join(", ") + ")", async () => { const l = await openPos(); return { dem: l.length, mau: l[0] || null }; });
    await step("PO bất kỳ (xem tên trường UDF)", async () => { const r = await get("/ProductionOrders?$top=1&$orderby=AbsoluteEntry%20desc"); return r.json && r.json.value ? r.json.value[0] || null : msgOf(r); });
    if (cfg.palletSource === "goodsReceipt") await step("Thống kê phiếu nhập kho từ SX 7 ngày gần nhất + phiếu ĐÃ CÓ lô / SSCC", async () => {
      const from = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      const l = await getAll("/InventoryGenEntries?$filter=" + enc("DocDate ge " + lit(from) + " and Cancelled eq 'tNO'") + "&$orderby=DocEntry%20desc&$select=" + enc("DocEntry,DocDate,DocTime,DocumentLines"), 1500);
      const st = { phieu: l.length, dongPhieu: 0, dongTuLenhSX: 0, dongCoLo: 0, tongLo: 0 }; let mau = null;
      for (const d of l) for (const x of d.DocumentLines || []) {
        st.dongPhieu++; if (Number(x.BaseType) === 202) st.dongTuLenhSX++;
        if ((x.BatchNumbers || []).length) { st.dongCoLo++; st.tongLo += x.BatchNumbers.length; if (!mau) mau = { DocEntry: d.DocEntry, DocDate: d.DocDate, DocTime: d.DocTime, dong: { LineNum: x.LineNum, ItemCode: x.ItemCode, Quantity: x.Quantity, BaseType: x.BaseType, BaseEntry: x.BaseEntry, U_MnfDate: x.U_MnfDate, U_ExpirDate: x.U_ExpirDate }, lo: x.BatchNumbers.slice(0, 3) }; }
      }
      return { tuNgay: from, thongKe: st, phieuMauCoLo: mau || "Chưa có dòng nào có lô trong 7 ngày — kiểm tra phiếu đã bấm “Gen Batch - SSCC” rồi Add (lưu) chưa; nếu rồi mà vẫn không thấy thì tài khoản SAP không đọc được lô của phiếu." };
    });
    if (cfg.palletSource === "goodsReceipt") await step("Đọc nguyên phiếu mới nhất (đối chiếu lô có nằm trong DocumentLines không)", async () => {
      const h = await get("/InventoryGenEntries?$top=1&$orderby=DocEntry%20desc&$select=DocEntry"); const id = h.json && h.json.value && h.json.value[0] && h.json.value[0].DocEntry;
      if (!id) return msgOf(h) || "Không có phiếu";
      const r = await get("/InventoryGenEntries(" + Number(id) + ")"); if (r.status !== 200 || !r.json) return msgOf(r) || "HTTP " + r.status;
      return { DocEntry: id, soDong: (r.json.DocumentLines || []).length, lo: (r.json.DocumentLines || []).map(x => ({ LineNum: x.LineNum, ItemCode: x.ItemCode, BatchNumbers: x.BatchNumbers })) };
    });
    if (cfg.palletSource === "goodsReceipt") await step("Danh mục lô (BatchNumberDetails) mới nhất — kiểm tra có đọc được BatchAttribute1 / DocEntry / DocType không", async () => {
      const r = await get("/BatchNumberDetails?$top=3&$orderby=DocEntry%20desc"); return r.json && r.json.value ? r.json.value : msgOf(r) || "HTTP " + r.status; });
    if (cfg.palletSource === "goodsReceipt") await step("Phiếu nhập kho từ SX (InventoryGenEntries) gần nhất", async () => {
      const r = await get("/InventoryGenEntries?$top=1&$orderby=DocEntry%20desc&$select=" + enc("DocEntry,DocDate,DocTime,DocumentLines")); return r.json && r.json.value ? r.json.value[0] || null : msgOf(r); });
    return d;
  }
  async function logout() { if (cookies) { try { await raw("POST", "/Logout", null, cookies); } catch (e) { /* bo qua */ } cookies = null; } }
  return { enabled: cfg.enabled, pull, openPos, diag, logout,
    config: { url: cfg.url, company: cfg.company, user: cfg.user, insecure: cfg.insecure, poStatusField: cfg.poStatusField || "(tự dò: " + cfg.poStatusLabel + ")", poOpenValues: cfg.poOpenValues, palletSource: cfg.palletSource, ssccField: cfg.ssccField || "(BatchNumber)", batchField: cfg.batchField } };
}
module.exports = { createSap, loadConfig, VERSION };
