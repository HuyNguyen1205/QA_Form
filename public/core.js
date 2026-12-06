/* Logic danh gia phieu - dung chung cho may chu (require) va trinh duyet (window.ChkCore).
   May chu luon tinh lai ket qua khi luu / gui duyet, khong tin ket qua do trinh duyet gui len. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ChkCore = factory();
})(this, function () {
  "use strict";

  const num = v => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(String(v).replace(",", "."));
    return Number.isFinite(n) ? n : null;
  };
  const round = (n, d) => (n === null ? null : Math.round(n * Math.pow(10, d)) / Math.pow(10, d));

  // Hang muc ve sinh co den ky trong thang cua phieu khong (S: moi lan, Q: T3/6/9/12, Y: T12)
  function isDue(item, dateStr) {
    if (!item.freq || item.freq === "S") return true;
    const m = Number(String(dateStr || "").slice(5, 7));
    if (!m) return true;
    if (item.freq === "Y") return m === 12;
    if (item.freq === "Q") return m % 3 === 0;
    return true;
  }
  const FREQ_LABEL = { S: "Shutdown", Q: "3 tháng (T3,6,9,12)", Y: "Hằng năm (T12)" };

  function itemResult(item, val, dateStr) {
    val = val || {};
    if (!isDue(item, dateStr)) return { res: "na", auto: true };
    if (val.r === "na") return { res: "na" };
    if (item.t === "num") {
      const n = num(val.v);
      if (n === null) return { res: null };
      if ((item.min !== undefined && n < item.min) || (item.max !== undefined && n > item.max)) return { res: "ng", value: n };
      return { res: "ok", value: n };
    }
    return { res: val.r === "ok" || val.r === "ng" ? val.r : null };
  }

  function checkHeader(form, header, missing) {
    for (const h of form.header) if (h.req && !String((header || {})[h.key] || "").trim()) missing.push({ k: "h:" + h.key, why: "Chưa nhập " + h.vi });
  }

  function evalCheck(form, doc, photoKeys) {
    const values = doc.values || {}, date = (doc.header || {}).date;
    const photos = new Set(photoKeys || []);
    const out = { kind: "check", total: 0, done: 0, ok: 0, ng: 0, na: 0, she_ng: 0, items: {}, missing: [], ngList: [] };
    checkHeader(form, doc.header, out.missing);
    for (const it of form.items) {
      const v = values[it.k] || {};
      const r = itemResult(it, v, date);
      out.items[it.k] = r.res;
      if (r.auto) { out.na++; continue; }               // chua den ky: khong tinh vao tong
      out.total++;
      if (!r.res) { out.missing.push({ k: it.k, why: it.t === "num" ? "Chưa nhập giá trị" : "Chưa chọn kết quả" }); continue; }
      out.done++;
      out[r.res]++;
      if (r.res === "ng") {
        out.ngList.push(it.k);
        if (it.she) out.she_ng++;
        if (!String(v.note || "").trim()) out.missing.push({ k: it.k, why: "Không đạt: cần ghi chú tình trạng / hành động" });
      }
      if (r.res === "na" && !String(v.note || "").trim()) out.missing.push({ k: it.k, why: "N/A: cần ghi lý do" });
      // Bo yeu cau dinh anh hien trang (v1.9.7): khong con muc nao bat buoc chup anh
    }
    return out;
  }

  const MMSS = /^\d{1,3}:[0-5]\d$/, HHMM = /^([01]?\d|2[0-3]):[0-5]\d$/;

  function calcBatch(row) {
    const g = num(row.g_w), m = num(row.m_w), rc = num(row.rc_w);
    const gc = g === null && m === null ? null : round((g || 0) + (m || 0), 3);   // GC weight = Green Coffee Weight + GC Mixing Weight
    return { gc_w: gc, rl: gc && rc !== null ? round((gc - rc) / gc * 100, 2) : null };   // Roasting Loss = (GC - RC)/GC * 100
  }
  function calcQuality(row) {
    // Trung binh cac lan do co nhap (ban moi chi con 1 lan do ACN / Moisture; phieu cu van co lan do thu 2)
    const avg = (...v) => { const a = v.map(num).filter(x => x !== null); return a.length ? round(a.reduce((x, y) => x + y, 0) / a.length, 2) : null; };
    return { acn: avg(row.acn1, row.acn2), m: avg(row.m1, row.m2) };
  }

  /* Bang Stocking duoi bien ban rang (F.007 ban 3): ton Green coffee theo silo GC va ton Roasted coffee theo silo RC.
     Nhap tay: ma lo, ton dau, tip them (GC); ton dau, xuat dung (RC). TU DONG tu cac me rang:
       GC dung trong ca (silo n) = tong Green Coffee Weight cac me co "Green Coffee - Silo" = n + tong GC Mixing Weight cac me co "GC Mixing - Silo" = n
       RC rang trong ca (silo n) = tong Roasted coffee weight cac me co "RC Silo" = n
       Ton cuoi GC = dau + tip - dung;  Ton cuoi RC = dau + rang - xuat.   So silo lay chu so dau tien trong o (S3, 3, Silo 3 deu = 3). */
  const siloNo = v => { const m = /\d+/.exec(String(v === undefined || v === null ? "" : v)); return m ? Number(m[0]) : null; };
  function calcStock(form, doc) {
    const cfg = form.stock;
    if (!cfg) return null;
    const st = doc.stock || {}, nG = cfg.gcSilos || 8, nR = cfg.rcSilos || 6;
    const use = Array(nG).fill(0), rin = Array(nR).fill(0), warn = [];
    const startNo = Math.max(0, Math.floor(num(doc.startNo) || 0));
    (doc.rows || []).forEach((r, i) => {
      if (!rowNonEmpty(r)) return;
      const lbl = "Mẻ " + (startNo + i + 1);
      const put = (arr, n, siloTxt, w, what) => {
        if (w === null || w === 0) return;
        const k = siloNo(siloTxt);
        if (k && k <= arr.length) arr[k - 1] += w;
        else warn.push(lbl + ": " + (String(siloTxt || "").trim() ? "silo " + what + " “" + String(siloTxt).trim() + "” không có trong bảng Stocking" : "chưa nhập silo " + what + " nên không trừ/cộng vào tồn kho"));
      };
      put(use, nG, r.g_silo, num(r.g_w), "Green Coffee");
      put(use, nG, r.m_silo, num(r.m_w), "GC Mixing");
      put(rin, nR, r.rc_silo, num(r.rc_w), "RC");
    });
    const n0 = v => num(v) || 0;
    const gc = Array.from({ length: nG }, (_, i) => { const x = (st.gc || [])[i] || {}, u = round(use[i], 3);
      return { silo: i + 1, code: x.code || "", begin: n0(x.begin), tip: n0(x.tip), use: u, end: round(n0(x.begin) + n0(x.tip) - u, 3) }; });
    const rc = Array.from({ length: nR }, (_, i) => { const x = (st.rc || [])[i] || {}, a = round(rin[i], 3);
      return { silo: i + 1, begin: n0(x.begin), made: a, use: n0(x.use), end: round(n0(x.begin) + a - n0(x.use), 3) }; });
    gc.forEach(g => { if (g.end < 0) warn.push("Silo GC " + g.silo + ": tồn cuối âm (" + g.end + " kg) – kiểm tra tồn đầu / tip thêm"); });
    rc.forEach(g => { if (g.end < 0) warn.push("Silo RC " + g.silo + ": tồn cuối âm (" + g.end + " kg) – kiểm tra tồn đầu / xuất dùng"); });
    return { gc, rc, warn };
  }

  function evalRecord(form, doc) {
    const rows = (doc.rows || []).filter(r => r && Object.values(r).some(x => String(x || "").trim()));
    const qrows = (doc.qrows || []).filter(r => r && Object.values(r).some(x => String(x || "").trim()));
    const extra = doc.extra || {};
    const startNo = Math.max(0, Math.floor(num(doc.startNo) || 0));            // so thu tu me noi tiep theo PO (ca truoc)
    const lastIdx = (() => { let k = -1; (doc.rows || []).forEach((r, i) => { if (r && Object.values(r).some(x => String(x || "").trim())) k = i; }); return k; })();
    const out = { kind: "record", startNo, endNo: startNo + lastIdx + 1, total: 0, done: 0, ok: 0, ng: 0, na: 0, she_ng: 0, missing: [], ngList: [], rows: [], qrows: [], sum: {} };
    checkHeader(form, doc.header, out.missing);
    if (!rows.length) out.missing.push({ k: "rows", why: "Chưa có mẻ rang nào" });

    const checkCols = (cols, row, label) => {
      for (const c of cols) {
        const v = String(row[c.k] === undefined || row[c.k] === null ? "" : row[c.k]).trim();
        if (c.type === "calc" || c.type === "yn") continue;
        if (c.req && !v) out.missing.push({ k: label, why: label + ": chưa nhập " + c.vi });
        else if (v && c.type === "num" && num(v) === null) out.missing.push({ k: label, why: label + ": " + c.vi + " phải là số" });
        else if (v && c.type === "mmss" && !MMSS.test(v)) out.missing.push({ k: label, why: label + ": " + c.vi + " nhập dạng mm:ss" });
        else if (v && c.type === "hhmm" && !HHMM.test(v)) out.missing.push({ k: label, why: label + ": " + c.vi + " nhập dạng hh:mm" });
      }
    };

    let gcSum = 0, rcSum = 0, mixSum = 0, rlSum = 0, rlN = 0, sampleSum = 0;
    rows.forEach((r, i) => {
      checkCols(form.batchCols, r, "Mẻ " + (startNo + i + 1));
      const c = calcBatch(r);
      out.rows.push(c);
      gcSum += c.gc_w || 0; rcSum += num(r.rc_w) || 0; mixSum += num(r.m_w) || 0;
      if (c.rl !== null) { rlSum += c.rl; rlN++; }
      if (c.gc_w !== null && num(r.rc_w) !== null && num(r.rc_w) > c.gc_w)
        out.missing.push({ k: "Mẻ " + (startNo + i + 1), why: "Mẻ " + (startNo + i + 1) + ": khối lượng RC lớn hơn GC" });
    });

    // STD do nguoi dung nhap tren phieu (doc.std); o trong = chua nhap -> khong danh gia, chan khi gui duyet
    const st = doc.std || (form.std ? { acnTarget: form.std.acnTarget, acnTol: form.std.acnTol, moistMax: form.std.moistMax } : {}), sT = num(st.acnTarget), sTol = num(st.acnTol), sMax = num(st.moistMax);
    out.std = { acnTarget: sT, acnTol: sTol, moistMax: sMax };
    if (sT === null || sTol === null) out.missing.push({ k: "std", why: "STD of Color (ACN): chưa nhập giá trị chuẩn và dung sai" });
    if (sMax === null) out.missing.push({ k: "std", why: "STD of Moisture: chưa nhập độ ẩm tối đa" });
    const lo = sT !== null && sTol !== null ? sT - sTol : null, hi = sT !== null && sTol !== null ? sT + sTol : null;
    qrows.forEach((r, i) => {
      const label = "Mẫu " + (i + 1);
      checkCols(form.qualityCols, r, label);
      const c = calcQuality(r);
      const acnNg = c.acn !== null && lo !== null && (c.acn < lo || c.acn > hi);
      const mNg = c.m !== null && sMax !== null && c.m > sMax;
      c.acnNg = acnNg; c.mNg = mNg;
      out.qrows.push(c);
      sampleSum += num(r.qty) || 0;
      if (c.acn !== null || c.m !== null) {
        out.total++; out.done++;
        if (acnNg || mNg) {
          out.ng++; out.ngList.push("q" + i);
          if (!String(r.note || "").trim()) out.missing.push({ k: label, why: label + ": ngoài tiêu chuẩn, cần ghi chú xử lý" });
        } else out.ok++;
      }
      if (r.cal_ok === "N" && !String(r.note || "").trim()) out.missing.push({ k: label, why: label + ": máy đo màu chưa hiệu chuẩn đạt, cần ghi chú" });
    });

    out.sum = {
      batches: rows.length,
      gc: round(gcSum, 2), mix: round(mixSum, 2), rc: round(rcSum, 2),
      mixRate: gcSum ? round(mixSum / gcSum * 100, 2) : null,
      rlAvg: rlN ? round(rlSum / rlN, 2) : null,
      chaff: num(extra.chaff), stone: num(extra.stone), sample: round(sampleSum, 2)
    };
    if (form.stock) out.stock = calcStock(form, doc);
    return out;
  }


  /* ================= BANG GHI CHEP TONG QUAT (kind "grid"): F.010 / F.012 / F.015 ... =================
     Template: tables[{key, noLabel, cols[], groups?}], totals[{k, expr}], fields[{k, type}].
     Cong thuc (expr) la bieu thuc so hoc an toan (khong eval): + - * / ( ), ten cot cua dong, sum()/avg()/min()/max()/count()/abs(),
     tong cot: sum(rows.ten_cot), tham chieu tong da tinh truoc do theo khoa (k). Thieu so lieu -> khong tinh ("–"). */
  const exprCache = new Map();
  function parseExpr(src) {
    if (exprCache.has(src)) return exprCache.get(src);
    const toks = [], re = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?)|([-+*/(),]))/y;
    let m, pos = 0;
    while (pos < src.length && (re.lastIndex = pos, m = re.exec(src))) { toks.push(m[1] !== undefined ? { n: Number(m[1]) } : m[2] !== undefined ? { id: m[2] } : { op: m[3] }); pos = re.lastIndex; }
    if (src.slice(pos).trim()) throw new Error("Công thức không hợp lệ: " + src);
    let i = 0;
    const peek = () => toks[i], eat = () => toks[i++];
    function expr() { let a = term(); while (peek() && (peek().op === "+" || peek().op === "-")) { const op = eat().op; a = { t: "b", op, a, b: term() }; } return a; }
    function term() { let a = unary(); while (peek() && (peek().op === "*" || peek().op === "/")) { const op = eat().op; a = { t: "b", op, a, b: unary() }; } return a; }
    function unary() { if (peek() && peek().op === "-") { eat(); return { t: "neg", a: unary() }; } return atom(); }
    function atom() {
      const t = eat();
      if (!t) throw new Error("Công thức thiếu: " + src);
      if (t.n !== undefined) return { t: "n", v: t.n };
      if (t.op === "(") { const e = expr(); if (!eat()) throw new Error("Thiếu ): " + src); return e; }
      if (t.id) {
        if (peek() && peek().op === "(") {
          eat(); const args = [];
          if (peek() && peek().op === ")") eat();
          else { for (;;) { args.push(expr()); const x = eat(); if (!x) throw new Error("Thiếu ): " + src); if (x.op === ")") break; if (x.op !== ",") throw new Error("Công thức không hợp lệ: " + src); } }
          return { t: "c", fn: t.id, args };
        }
        return { t: "id", name: t.id };
      }
      throw new Error("Công thức không hợp lệ: " + src);
    }
    const ast = expr();
    if (i < toks.length) throw new Error("Công thức không hợp lệ: " + src);
    exprCache.set(src, ast);
    return ast;
  }
  function runExpr(ast, get) {
    const ev = n => {
      switch (n.t) {
        case "n": return n.v;
        case "id": return get(n.name);
        case "neg": { const v = ev(n.a); return typeof v === "number" ? -v : null; }
        case "b": {
          const a = ev(n.a), b = ev(n.b);
          if (typeof a !== "number" || typeof b !== "number") return null;
          return n.op === "+" ? a + b : n.op === "-" ? a - b : n.op === "*" ? a * b : (b === 0 ? null : a / b);
        }
        case "c": {
          const vals = n.args.map(ev), agg = vals.some(Array.isArray);
          const flat = [].concat(...vals.map(v => (Array.isArray(v) ? v : [v]))).filter(v => typeof v === "number");
          switch (n.fn) {
            case "sum": return flat.length ? flat.reduce((x, y) => x + y, 0) : (agg ? 0 : null);
            case "avg": return flat.length ? flat.reduce((x, y) => x + y, 0) / flat.length : null;
            case "min": return flat.length ? Math.min(...flat) : null;
            case "max": return flat.length ? Math.max(...flat) : null;
            case "count": return flat.length;
            case "abs": return typeof vals[0] === "number" ? Math.abs(vals[0]) : null;
            default: throw new Error("Hàm không hỗ trợ: " + n.fn);
          }
        }
        default: return null;
      }
    };
    const v = ev(ast);
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  }

  const tablesOf = form => (form.kind === "grid" ? form.tables : form.kind === "record"
    ? [{ key: "rows", cols: form.batchCols }, { key: "qrows", cols: form.qualityCols, noNo: true }] : []);
  const rowNonEmpty = r => !!r && Object.entries(r).some(([k, x]) => k[0] !== "_" && String(x || "").trim());   // khoa "_id" (ma dong) khong tinh
  const gridDigits = c => (c.digits === undefined ? 2 : c.digits);

  /* ---------- QA Form (04/11/2026): dong do lap (rep), dong con tinh (repCalc), sel / cfu, lim theo cot / bieu thuc ----------
     Bang co rep = n: moi dong du lieu = 1 mau, cot rep:true luu k (lan 1), k__2, k__3...; cot khac dung chung cho mau. */
  const repN = t => Math.max(1, Math.min(6, Math.floor((t && t.rep) || 1)));
  const cellKey = (k, j) => (!j || j <= 1 ? k : k + "__" + j);
  const isRepCalcRow = (t, j) => !!(t && t.repCalc && t.repCalc[j]);
  const repOfKey = key => Number((/__(\d+)$/.exec(key) || [0, 1])[1]);
  const isRepCol = (t, c) => (!!c.rep || c.type === "replabel") && repN(t) > 1;   // cot nhan dong con luon tach theo dong con (F042, F156)
  function colKeys(t, c) {                                   // khoa luu trong dong (calc / replabel / photo: khong luu)
    if (c.type === "calc" || c.type === "replabel" || c.type === "photo") return [];
    if (!isRepCol(t, c)) return [c.k];
    const out = [];
    for (let j = 1; j <= repN(t); j++) if (!isRepCalcRow(t, j)) out.push(cellKey(c.k, j));
    return out;
  }
  const defOf = (c, j) => (Array.isArray(c.def) ? c.def[j - 1] : c.def);
  const rid = () => Math.random().toString(36).slice(2, 10);
  function newRow(t, base) {
    const r = { _id: rid() };
    for (const c of t.cols) {
      if (c.def === undefined) continue;
      for (const key of colKeys(t, c)) { const v = defOf(c, repOfKey(key)); if (v !== undefined && v !== null) r[key] = String(v); }
    }
    return Object.assign(r, base || {});
  }
  function blankGrid(form) {
    const d = { extra: {} };
    for (const f of form.fields || []) if (f.def !== undefined) d.extra[f.k] = String(f.def);    // 10/11/2026: o thong tin co gia tri mac dinh (vd ten thiet bi)
    for (const t of form.tables || [])
      d[t.key] = Array.isArray(t.preset) && t.preset.length ? t.preset.map(p => newRow(t, p)) : [newRow(t)];   // 06/12/2026: phieu moi chi 1 dong; them bang nut Them mau / Nhan ban
    return d;
  }
  /* Dong "co du lieu": co o khac gia tri mac dinh (vd dilution -1/-2) va khac cot cua dong mau san (vd W1 City Water) */
  function rowFilled(t, r) {
    if (!r) return false;
    const skip = new Set(), fixed = {};
    for (const p of t.preset || []) Object.keys(p).forEach(k => skip.add(k));
    for (const c of t.cols) for (const key of colKeys(t, c)) { const v = defOf(c, repOfKey(key)); if (v !== undefined && v !== null) fixed[key] = String(v); }
    return Object.entries(r).some(([k, x]) => {
      if (k[0] === "_" || skip.has(k)) return false;
      const s = String(x === undefined || x === null ? "" : x).trim();
      return !!s && s !== fixed[k];
    });
  }
  // Ket qua vi sinh: so | "<10" (khong phat hien o do pha loang) | ">300" | "TNTC" | "-" (khong kiem)
  function cfuOf(v) {
    const s = String(v === undefined || v === null ? "" : v).trim();
    if (!s) return null;
    if (/^(-|–|na|n\/a)$/i.test(s)) return { skip: true };
    if (/^tntc$/i.test(s)) return { n: Infinity, tntc: true };
    let m = /^<\s*(\d+(?:[.,]\d+)?)$/.exec(s);
    if (m) return { lt: num(m[1]) };
    m = /^>\s*(\d+(?:[.,]\d+)?)$/.exec(s);
    if (m) return { n: num(m[1]), gt: true };
    const x = num(s.replace(/\s/g, ""));
    return x === null ? { bad: true } : { n: x };
  }
  function limFor(c, row, getv) {
    let L = c.lim;
    if (c.limBy) { let kv = String((row || {})[c.limBy.col] || "").trim(); if (c.limBy.pre) kv = kv.toUpperCase().split(/[-\s_]/)[0];   // pre: theo tien to (FD-400 -> FD)
      L = (c.limBy.map || {})[kv]; }
    if (!L) return null;
    const o = {};
    for (const k of ["min", "max", "lt", "gt"]) {
      if (L[k] === undefined || L[k] === null) continue;
      const v = typeof L[k] === "number" ? L[k] : (() => { try { return runExpr(parseExpr(String(L[k])), getv || (() => null)); } catch (e) { return null; } })();
      if (v !== null) o[k] = v;
    }
    return Object.keys(o).length ? o : null;
  }
  const outLim = (n, L) => !!L && n !== null && n !== undefined &&
    ((L.min !== undefined && n < L.min) || (L.max !== undefined && n > L.max) || (L.lt !== undefined && n >= L.lt) || (L.gt !== undefined && n <= L.gt));
  const fmtN = v => Number(v).toLocaleString("en-US", { maximumFractionDigits: 4, useGrouping: false });
  function limText(L) {
    if (!L) return "";
    const p = [];
    if (L.min !== undefined && L.max !== undefined) p.push(fmtN(L.min) + " – " + fmtN(L.max));
    else { if (L.min !== undefined) p.push("≥ " + fmtN(L.min)); if (L.max !== undefined) p.push("≤ " + fmtN(L.max)); }
    if (L.lt !== undefined) p.push("< " + fmtN(L.lt));
    if (L.gt !== undefined) p.push("> " + fmtN(L.gt));
    return p.join(", ");
  }

  // Gia tri cac cot tinh cua 1 dong (kind grid) hoac F.007
  function calcRow(form, key, row) {
    if (form.kind === "record") return key === "rows" ? calcBatch(row || {}) : calcQuality(row || {});
    const t = (form.tables || []).find(x => x.key === key), out = {};
    if (!t) return out;
    row = row || {};
    const n = repN(t), byK = new Map(t.cols.map(c => [c.k, c]));
    const val = (name, j) => {
      let base = name, jj = j;
      const m = /^(.*)__(\d+)$/.exec(name);
      if (m && byK.has(m[1])) { base = m[1]; jj = Number(m[2]); }
      const c = byK.get(base);
      const k = c && isRepCol(t, c) ? cellKey(base, jj || 1) : base;
      if (k in out) return out[k];
      if (c && c.type === "cfu") { const v = cfuOf(row[k]); return v && v.n !== undefined && Number.isFinite(v.n) ? v.n : null; }
      return num(row[k]);
    };
    const put = (k, c, expr, j) => {
      let v = null;
      try { v = runExpr(parseExpr(expr), name => val(name, j)); } catch (e) { v = null; }
      out[k] = v === null ? null : round(v, gridDigits(c));
    };
    for (let j = 1; j <= n; j++) {
      if (isRepCalcRow(t, j)) continue;
      for (const c of t.cols) if (c.type === "calc" && isRepCol(t, c)) { if (c.expr) put(cellKey(c.k, j), c, c.expr, j); else out[cellKey(c.k, j)] = null; }
    }
    for (const [jS, rc] of Object.entries(t.repCalc || {})) {              // dong con tinh, vd % mau tren sang = ($__2 - $__1) / w0 * 100
      const j = Number(jS);
      for (const c of t.cols) if (isRepCol(t, c) && c.type !== "calc" && c.type !== "replabel") put(cellKey(c.k, j), rc, String(rc.expr).replace(/\$/g, c.k), j);
    }
    for (const c of t.cols) if (c.type === "calc" && !isRepCol(t, c)) { if (c.expr) put(c.k, c, c.expr, 1); else out[c.k] = null; }
    return out;
  }

  const DATE_RE = /^(\d{1,2}\/\d{1,2}\/(\d{2}|\d{4})|\d{4}-\d{2}-\d{2})$/;
  /* Kiem 1 dong: o ngoai tieu chuan (ng = danh sach khoa o), co do (measured), loi nhap (errs) */
  function rowCheck(form, t, row) {
    row = row || {};
    const calc = calcRow(form, t.key, row), n = repN(t);
    const getv = name => (name in calc ? calc[name] : num(row[name]));
    const res = { calc, ng: [], measured: false, errs: [] };
    for (const c of t.cols) {
      if (c.type === "replabel" || c.type === "photo" || c.type === "chk") continue;
      const rep = isRepCol(t, c), reps = rep ? Array.from({ length: n }, (_, i) => i + 1) : [1];
      for (const j of reps) {
        const key = rep ? cellKey(c.k, j) : c.k;
        const sub = rep && isRepCalcRow(t, j);
        const sfx = rep ? " (" + ((t.repLabels && t.repLabels[j - 1]) || "lần " + j) + ")" : "";
        if (c.type === "calc" || sub) {
          const L = sub ? null : limFor(c, row, getv), v = calc[key];
          if (L && v !== null && v !== undefined) { res.measured = true; if (outLim(v, L)) res.ng.push(key); }
          continue;
        }
        const raw = row[key] === undefined || row[key] === null ? "" : String(row[key]).trim();
        if (!raw) { if (c.req) res.errs.push("chưa nhập " + c.vi + sfx); continue; }
        if (c.type === "num") {
          const x = num(raw);
          if (x === null) { res.errs.push(c.vi + sfx + " phải là số"); continue; }
          const L = limFor(c, row, getv);
          if (L) { res.measured = true; if (outLim(x, L)) res.ng.push(key); }
        } else if (c.type === "cfu") {
          const v = cfuOf(raw);
          if (v.bad) { res.errs.push(c.vi + sfx + ": nhập số, <10, >300, TNTC hoặc -"); continue; }
          if (v.skip) continue;
          const L = limFor(c, row, getv);
          if (L) { res.measured = true; if (v.n !== undefined && outLim(v.n === Infinity ? 1e15 : v.n, L)) res.ng.push(key); }
        } else if (c.type === "sel") {
          if (Array.isArray(c.options) && c.options.length && !c.options.includes(raw) && !c.optList) { res.errs.push(c.vi + sfx + " không hợp lệ"); continue; }   // optList: danh muc do Admin sua (Quan tri -> Danh muc chon)
          if (raw === "-") continue;
          if ((c.bad && c.bad.length) || c.lim || c.limBy) {
            res.measured = true;
            if (c.bad && c.bad.includes(raw)) res.ng.push(key);
            const x = num(raw), L = limFor(c, row, getv);
            if (L && x !== null && outLim(x, L) && !res.ng.includes(key)) res.ng.push(key);
          }
        } else if (c.type === "hhmm" && !HHMM.test(raw)) res.errs.push(c.vi + sfx + " nhập dạng hh:mm");
        else if (c.type === "date" && !DATE_RE.test(raw)) res.errs.push(c.vi + sfx + " nhập dạng dd/mm/yyyy");
      }
    }
    return res;
  }

  /* ================= BANG GHI CHEP TONG QUAT (kind "grid") =================
     Template: tables[{key, noLabel, cols[], rep?, repCalc?, preset?}], totals[{k, expr}], fields[{k, type}].
     Cong thuc (expr) la bieu thuc so hoc an toan (khong eval): + - * / ( ), ten cot cua dong, sum()/avg()/min()/max()/count()/abs(),
     tong cot: sum(rows.ten_cot), tham chieu tong da tinh truoc do theo khoa (k). Thieu so lieu -> khong tinh ("–"). */
  function evalGrid(form, doc) {
    const out = { kind: "grid", total: 0, done: 0, ok: 0, ng: 0, na: 0, she_ng: 0, missing: [], ngList: [], tables: {}, totals: {}, sum: {} };
    checkHeader(form, doc.header, out.missing);
    const extra = doc.extra || {};
    const colValues = {};
    form.tables.forEach((t, ti) => {
      const all = doc[t.key] || [], res = [];
      const lbl = t.rowLabel || "Dòng";
      const filled = all.map(r => rowFilled(t, r));
      if (!filled.some(Boolean) && ti === 0 && !form.anyTable) out.missing.push({ k: t.key, why: "Chưa có dòng nào trong bảng" });
      all.forEach((r, idx) => {
        if (!filled[idx]) {                                       // 10/11/2026: bang chi tieu co san (Release) - dong nao cung phai danh gia
          if (t.requireAll && r) { const p = (t.preset || [])[idx] || {}, nm = p[t.presetName || Object.keys(p)[0]] || "";
            out.missing.push({ k: lbl + " " + (idx + 1), why: lbl + " " + (idx + 1) + (nm ? " (" + nm + ")" : "") + ": chưa đánh giá (chọn NA nếu không kiểm)" }); }
          return;
        }
        const label = lbl + " " + (idx + 1), ck = rowCheck(form, t, r);
        res.push(Object.assign({ idx, ng: ck.ng }, ck.calc));
        for (const e of ck.errs) out.missing.push({ k: label, why: label + ": " + e });
        if (ck.measured) {
          out.total++; out.done++;
          if (ck.ng.length) {
            out.ng++; out.ngList.push(t.key + idx);
            if (t.noteCol && !String(r[t.noteCol] || "").trim()) out.missing.push({ k: label, why: label + ": ngoài tiêu chuẩn, cần ghi chú xử lý" });
          } else out.ok++;
        }
        for (const rule of t.rules || []) {                       // rang buoc giua cac cot, vd RC khong lon hon GC
          const a = num(r[rule.a]), b = num(r[rule.b]);
          if (a !== null && b !== null && a > b) out.missing.push({ k: label, why: label + ": " + rule.why });
        }
      });
      out.tables[t.key] = res;
      for (const c of t.cols) {
        if (!["num", "calc", "cfu"].includes(c.type)) continue;
        const keys = isRepCol(t, c) ? Array.from({ length: repN(t) }, (_, i) => cellKey(c.k, i + 1)) : [c.k];
        colValues[t.key + "." + c.k] = [].concat(...all.filter((r, i) => filled[i]).map(r => {
          const cv = calcRow(form, t.key, r);
          return keys.map(k => (k in cv ? cv[k] : c.type === "cfu" ? ((x => (x && Number.isFinite(x.n) ? x.n : null))(cfuOf(r[k]))) : num(r[k])));
        }));
      }
    });
    // Tong (theo thu tu khai bao; tong sau co the dung tong truoc theo khoa)
    const get = name => (name in out.totals ? out.totals[name] : name in colValues ? colValues[name] : (form.fields || []).some(f => f.k === name) ? num(extra[name]) : null);
    for (const tt of form.totals || []) {
      const v = tt.expr ? runExpr(parseExpr(tt.expr), get) : null;
      out.totals[tt.k] = v === null ? null : round(v, tt.digits === undefined ? 2 : tt.digits);
    }
    if (form.anyTable && !form.tables.some(t => (doc[t.key] || []).some(r => rowFilled(t, r))))
      out.missing.push({ k: form.tables[0].key, why: "Chưa có dòng nào trong các bảng" });
    // O nhap rieng (ngay lay mau, lo moi truong...); reqIf {k, in[]}: bat buoc khi o k chon mot trong cac gia tri (vd so luong khi Partial Release)
    const fval = k => String(extra[k] === undefined || extra[k] === null ? "" : extra[k]).trim();
    for (const f of form.fields || []) {
      const raw = fval(f.k);
      const need = f.req || (f.reqIf && f.reqIf.in.includes(fval(f.reqIf.k)));
      if (!raw) { if (need) out.missing.push({ k: "f:" + f.k, why: "Chưa nhập " + f.vi }); continue; }
      if (f.type === "num" && num(raw) === null) out.missing.push({ k: "f:" + f.k, why: f.vi + " phải là số" });
      if (f.type === "hhmm" && !HHMM.test(raw)) out.missing.push({ k: "f:" + f.k, why: f.vi + " nhập dạng hh:mm" });
      if (f.type === "date" && !DATE_RE.test(raw)) out.missing.push({ k: "f:" + f.k, why: f.vi + " nhập dạng dd/mm/yyyy" });
      if (f.type === "sel" && Array.isArray(f.options) && !f.options.includes(raw)) out.missing.push({ k: "f:" + f.k, why: f.vi + " không hợp lệ" });
    }
    // decision {field, pass[], why}: co chi tieu Khong dat thi khong chon duoc quyet dinh "dat" (vd UD-001 Pass Unrestricted)
    const dc = form.decision;
    if (dc && out.ng > 0 && dc.pass.includes(fval(dc.field))) out.missing.push({ k: "f:" + dc.field, why: dc.why || "Có chỉ tiêu không đạt — không chọn được quyết định này" });
    return out;
  }

  function evaluate(form, doc, photoKeys) {
    doc = doc || {};
    return form.kind === "record" ? evalRecord(form, doc) : form.kind === "grid" ? evalGrid(form, doc) : evalCheck(form, doc, photoKeys);
  }

  /* 18/11/2026 (audit): so sanh 2 phien ban bieu mau (dang dung -> ban nhap) - de Manager duyet + to xanh phan doi o phien ban moi.
     Tra ve [{ k, label, from, to, kind: "add" | "del" | "chg" }]; k: "col:<bang>:<cot>", "field:<o>", "table:<bang>", "item:<muc>", "top:<khoa>". */
  function tplDiff(a, b) {
    a = a || {}; b = b || {};
    const out = [], J = v => (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) ? "null" : JSON.stringify(v));   // [] / "" = khong co
    const fmt = (p, v) => {
      if (v === undefined || v === null || v === "") return "(trống)";
      if (p === "lim") return limText(v) || J(v);
      if (Array.isArray(v)) return v.map(x => (typeof x === "object" ? J(x) : String(x))).join(", ");
      if (typeof v === "boolean") return v ? "Có" : "Không";
      if (typeof v === "object") return J(v);
      return String(v);
    };
    const PL = { vi: "Tên", en: "Tên (EN)", unit: "Đơn vị", type: "Kiểu", lim: "Tiêu chuẩn", options: "Lựa chọn", req: "Bắt buộc", def: "Mặc định", hint: "Gợi ý",
      formula: "Công thức", expr: "Công thức", digits: "Số lẻ", title: "Tiêu đề", rows: "Số dòng", maxRows: "Số dòng tối đa", rep: "Số lần lặp", repLabels: "Tên lần lặp",
      rowLabel: "Tên dòng", grp: "Nhóm cột", w: "Độ rộng", std: "Tiêu chuẩn", desc: "Nội dung", area: "Khu vực", freq: "Tần suất", ph: "Chữ mẫu",
      sapPick: "Nút Chọn từ SAP", fill: "Tự điền cột khác", optList: "Danh mục chọn (Quản trị)", preset: "Dòng có sẵn", limBy: "Tiêu chuẩn theo cột" };
    const props = (base, label, x, y, skip) => {
      for (const p of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
        if ((skip || []).includes(p) || J(x[p]) === J(y[p])) continue;
        out.push({ k: base, label: label + " · " + (PL[p] || p), from: fmt(p, x[p]), to: fmt(p, y[p]), kind: "chg" });
      }
    };
    const byKey = (key, la, lb, base, label, nameOf, skip) => {
      const A = new Map((la || []).map(x => [x[key], x])), B = new Map((lb || []).map(x => [x[key], x]));
      for (const [k, y] of B) {
        const x = A.get(k);
        if (!x) out.push({ k: base(k), label: label(y) + " (mới)", from: "(không có)", to: nameOf(y), kind: "add" });
        else props(base(k), label(y), x, y, skip);
      }
      for (const [k, x] of A) if (!B.has(k)) out.push({ k: base(k), label: label(x) + " (bỏ)", from: nameOf(x), to: "(bỏ)", kind: "del" });
    };
    for (const p of ["vi", "en", "note", "periodDays"]) if (J(a[p]) !== J(b[p])) out.push({ k: "top:" + p, label: p === "vi" ? "Tên biểu mẫu" : p === "en" ? "Tên (EN)" : p === "note" ? "Ghi chú" : "Chu kỳ (ngày)", from: fmt(p, a[p]), to: fmt(p, b[p]), kind: "chg" });
    if (J((a.freq || {}).vi) !== J((b.freq || {}).vi)) out.push({ k: "top:freq", label: "Tần suất", from: fmt("", (a.freq || {}).vi), to: fmt("", (b.freq || {}).vi), kind: "chg" });
    byKey("k", a.fields, b.fields, k => "field:" + k, x => "Ô thông tin “" + x.vi + "”", x => x.vi + (x.unit ? " (" + x.unit + ")" : ""));
    const ta = a.tables || [], tb = b.tables || [];
    const tName = t => t.title || "Bảng";
    for (const t of tb) {
      const s = ta.find(x => x.key === t.key);
      if (!s) { out.push({ k: "table:" + t.key, label: tName(t) + " (mới)", from: "(không có)", to: (t.cols || []).map(c => c.vi).join(", "), kind: "add" }); continue; }
      props("table:" + t.key, tName(t), s, t, ["cols", "key"]);
      byKey("k", s.cols, t.cols, k => "col:" + t.key + ":" + k, c => tName(t) + " · cột “" + c.vi + "”", c => c.vi + (c.unit ? " (" + c.unit + ")" : "") + (c.lim ? " " + limText(c.lim) : ""));
    }
    for (const s of ta) if (!tb.find(x => x.key === s.key)) out.push({ k: "table:" + s.key, label: tName(s) + " (bỏ)", from: (s.cols || []).map(c => c.vi).join(", "), to: "(bỏ)", kind: "del" });
    byKey("k", a.items, b.items, k => "item:" + k, x => "Mục " + (x.no || x.k) + " “" + String(x.vi || x.desc || "").slice(0, 60) + "”", x => String(x.vi || x.desc || x.k).slice(0, 120), ["no"]);
    if (J(a.footNote) !== J(b.footNote)) out.push({ k: "top:footNote", label: "Ghi chú cuối phiếu", from: fmt("", a.footNote), to: fmt("", b.footNote), kind: "chg" });
    if (J(a.totals) !== J(b.totals)) out.push({ k: "top:totals", label: "Ô tổng / tính toán", from: fmt("", (a.totals || []).map(x => x.vi)), to: fmt("", (b.totals || []).map(x => x.vi)), kind: "chg" });
    const KNOWN = new Set(["vi", "en", "note", "periodDays", "freq", "fields", "tables", "items", "footNote", "totals", "effective", "code", "short", "kind", "version", "active", "status",
      "changes", "approved_by_name", "approved_at", "review", "draft_id", "updated_at", "updated_by_name", "effNote"]);
    for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) if (!KNOWN.has(p) && J(a[p]) !== J(b[p])) out.push({ k: "top:" + p, label: "Thiết lập “" + p + "”", from: fmt(p, a[p]), to: fmt(p, b[p]), kind: "chg" });
    return out;
  }

  // Gioi han STD tren phieu (null neu chua nhap) – dung chung cho giao dien, Excel
  function stdOf(doc) {
    const st = (doc && doc.std) || {}, T = num(st.acnTarget), tol = num(st.acnTol), mx = num(st.moistMax);
    return { acnTarget: T, acnTol: tol, acnDiff: num(st.acnDiff), moistMax: mx, moistDiff: num(st.moistDiff),
      lo: T !== null && tol !== null ? T - tol : null, hi: T !== null && tol !== null ? T + tol : null };
  }
  return { evaluate, calcStock, siloNo, stdOf, tablesOf, isRec: form => form.kind === "record" || form.kind === "grid", calcRow, parseExpr, runExpr, rowNonEmpty, isDue, itemResult, calcBatch, calcQuality, num, FREQ_LABEL,
    repN, cellKey, colKeys, isRepCol, isRepCalcRow, repOfKey, newRow, blankGrid, rowFilled, rowCheck, cfuOf, limFor, outLim, limText, tplDiff };
});
