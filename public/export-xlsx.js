/* Xuat phieu DA DUYET ra Excel dung bo cuc ban giay: moi phieu 1 sheet.
   Dau phieu (logo | ten biểu mẫu | Date/Shift/Product...), bang ke o theo dung cot cua tung bieu mau,
   o Khu vuc gop dong, anh tieu chuan, dong ky Người thực hiện / Người kiểm tra, chan phieu Code / Version / Effective Date.
   Dung chung cho may chu (lib/export-xlsx.js nap file nay) va trinh duyet (window.ChkExport).
   deps = { ExcelJS, Core, loadImage(duong_dan_tuong_doi | dataURL) -> {buffer|base64, extension} | null } */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory;
  else root.ChkExport = factory;
})(this, function (deps) {
"use strict";
const ExcelJS = deps.ExcelJS, Core = deps.Core, loadImage = deps.loadImage;
const FONT = "Times New Roman";
const thin = { style: "thin", color: { argb: "FF000000" } };
const BOX = { top: thin, left: thin, bottom: thin, right: thin };
const GREY = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF2F2F2" } };
const NGFILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDECEA" } };
const EDITFILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };      // 18/11/2026: o da sua sau duyet (xanh duong nhat)
// 18/11/2026: ngay trong phieu luon dd/mm/yyyy ("18/11/26" cu -> "18/11/2026")
const normDate = v => { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(String(v || "").trim());
  return m ? m[1].padStart(2, "0") + "/" + m[2].padStart(2, "0") + "/" + (m[3].length === 2 ? "20" + m[3] : m[3]) : v; };
const dispUnit = u => String(u || "").replace(/^dd\/mm\/yy$/, "dd/mm/yyyy");

const fmtD = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; };
const fmtDT = t => {
  if (!t) return "";
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(new Date(t)).reduce((o, x) => (o[x.type] = x.value, o), {});
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
};

// Cot theo tung bieu mau (cung thu tu voi ban giay va giao dien). w = do rong cot Excel.
const COLS = {
  F001: [["no", 6], ["area", 18], ["desc", 56], ["status", 16], ["note", 30]],
  F002: [["no", 6], ["area", 18], ["desc", 52], ["status", 14], ["note", 30]],
  F003: [["no", 6], ["area", 18], ["desc", 50], ["freq", 16], ["status", 13], ["note", 26]],
  F004: [["no", 6], ["area", 18], ["desc", 46], ["mat", 12], ["qty", 9], ["status", 12], ["note", 24]],
  F005: [["no", 6], ["area", 18], ["desc", 40], ["ref", 24], ["status", 16], ["note", 24]],
  F006: [["no", 6], ["desc", 42], ["ref", 20], ["std", 11], ["unit", 8], ["status", 17], ["note", 34]],
  F009: [["no", 6], ["area", 18], ["desc", 46], ["ref", 24], ["photo", 24], ["status", 16]]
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
const HLBL = { date: "Date", shift: "Shift", product: "Product", product_code: "Product code", po1: "PO (1)", po2: "PO (2)", from_product: "From Product", to_product: "To Product", batch_gc: "Batch GC" };
const colL = n => { let s = ""; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

function bilingual(vi, en, opt) {
  opt = opt || {};
  return { richText: [{ text: vi, font: { name: FONT, size: opt.size || 11, bold: !!opt.bold } },
    { text: "\n" + en, font: { name: FONT, size: (opt.size || 11) - 1.5, italic: true, color: { argb: "FF444444" }, bold: false } }] };
}
function setCell(ws, addr, value, style) {
  const c = ws.getCell(addr);
  c.value = typeof value === "string" && value.length > 32000 ? value.slice(0, 32000) + "…" : value;   // gioi han o Excel 32.767 ky tu
  c.font = Object.assign({ name: FONT, size: 11 }, (style || {}).font);
  c.alignment = Object.assign({ vertical: "middle", wrapText: true }, (style || {}).alignment);
  if ((style || {}).fill) c.fill = style.fill;
  return c;
}
function boxRange(ws, r1, c1, r2, c2) {
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) ws.getCell(r, c).border = BOX;
}
function lines(text, width) {   // uoc luong so dong khi xuong dong tu dong
  return String(text || "").split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / Math.max(4, width * 1.05))), 0);
}
const extOf = mime => (mime === "image/png" ? "png" : mime === "image/webp" ? null : "jpeg");

/* ---------- Dau phieu dung chung ---------- */
function sheetHead(wb, ws, f, s, ncol, title) {
  const span = f.kind === "record" || f.kind === "grid" ? 2 : 1;            // bien ban rang: cot hep -> o nhan / o gia tri moi o gop 2 cot
  const lc = ncol - 2 * span + 1, vc = ncol - span + 1;
  const info = f.header.map(h => [(h.key === "po1" && h.en === "PO" ? "PO" : HLBL[h.key] || h.en), h.key === "date" ? fmtD(s.header.date) : h.key === "shift" ? (s.header.shift === "HC" ? "Hành chính" : "Ca " + s.header.shift) : s.header[h.key] || ""]);
  if (f.short === "F009" || f.short === "F004") info.push(["Frequency", f.freq.en]);
  info.push(["Số phiếu", s.doc_no]);
  const H = Math.max(4, info.length);
  // Logo: cot A-B (2 dong cuoi la ten cong ty / PRODUCTION)
  ws.mergeCells(1, 1, H - 2, 2);
  ws.mergeCells(H - 1, 1, H - 1, 2); setCell(ws, `A${H - 1}`, "ILD COFFEE VIETNAM", { alignment: { horizontal: "center", shrinkToFit: true, wrapText: false }, font: { size: 10 } });
  ws.mergeCells(H, 1, H, 2); setCell(ws, `A${H}`, "QA LAB", { alignment: { horizontal: "center" }, font: { size: 10 } });
  const lg = loadImage("img/ild-logo.png");
  if (lg) {
    const id = wb.addImage(lg);
    // can giua logo trong vung A-B (do rong cot Excel ~7 px / ky tu)
    const w1 = (ws.getColumn(1).width || 8) * 7, w2 = (ws.getColumn(2).width || 8) * 7, off = Math.max(4, (w1 + w2 - 80) / 2);
    const col = off < w1 ? off / w1 : 1 + (off - w1) / w2;
    const rowPx = 19 * 4 / 3, rowOff = Math.max(0.2, ((H - 2) * rowPx - 46) / 2 / rowPx);   // can giua theo chieu doc (cac dong dau phieu cao 19 pt)
    ws.addImage(id, { tl: { col, row: rowOff }, ext: { width: 80, height: 46 }, editAs: "oneCell" });
  }
  // Ten biểu mẫu
  ws.mergeCells(1, 3, H, lc - 1);
  setCell(ws, "C1", { richText: [{ text: title.toUpperCase(), font: { name: FONT, size: title.length > 28 ? 15 : 18, bold: true } }, { text: "\n" + f.vi, font: { name: FONT, size: 11, italic: true, color: { argb: "FF444444" } } }] },
    { alignment: { horizontal: "center", vertical: "middle" } });
  // O thong tin ben phai
  for (let i = 0; i < H; i++) {
    const r = i + 1, it = info[i];
    if (span > 1) { ws.mergeCells(r, lc, r, vc - 1); ws.mergeCells(r, vc, r, ncol); }
    setCell(ws, `${colL(lc)}${r}`, it ? it[0] + ":" : "", { font: { size: 10.5, bold: it && it[0] === "Số phiếu" } });
    setCell(ws, `${colL(vc)}${r}`, it ? it[1] : "", { font: { size: 11, bold: it && it[0] === "Số phiếu" }, alignment: { vertical: "middle", wrapText: true } });
    let vw = 0; for (let c = vc; c <= ncol; c++) vw += ws.getColumn(c).width || 9;                  // ten san pham dai: xuong dong, dong tu cao them
    ws.getRow(r).height = Math.max(19, it ? lines(String(it[1] === undefined || it[1] === null ? "" : it[1]), vw) * 15 + 4 : 0);
  }
  boxRange(ws, 1, 1, H, ncol);
  return H;
}

/* ---------- Chan phieu: ky + ma bieu mau ---------- */
function sheetFoot(ws, f, s, row, ncol) {
  const signRow = row => {
  const half = Math.ceil(ncol / 2);
  ws.mergeCells(row, 1, row, half); ws.mergeCells(row, half + 1, row, ncol);
  setCell(ws, `A${row}`, { richText: [{ text: "Người thực hiện: ", font: { name: FONT, size: 11, bold: true, underline: true } },
    { text: (s.submitted_by_name || s.created_by_name) + "   " + fmtDT(s.submitted_at), font: { name: FONT, size: 11 } }] });
  setCell(ws, `${colL(half + 1)}${row}`, { richText: [{ text: "Người kiểm tra: ", font: { name: FONT, size: 11, bold: true, underline: true } },
    { text: (s.approved_by_name || "") + "   " + fmtDT(s.approved_at) + "   ", font: { name: FONT, size: 11 } },
    { text: "☑ APPROVED", font: { name: "Arial", size: 10, bold: true, color: { argb: "FF146C3F" } } }] });
  // 11/11/2026: anh chu ky (chup luc gui / duyet) dat o cuoi moi nua dong ky
  const sg = s.sigImgs || {}, wb = ws.workbook || ws._workbook;
  const put = (im, endCol) => {
    if (!im || !wb) return;
    const id = wb.addImage({ buffer: im.bytes, extension: im.mime === "image/png" ? "png" : "jpeg" });
    ws.addImage(id, { tl: { col: Math.max(0, endCol - 2) + 0.05, row: row - 1 + 0.08 }, ext: { width: 130, height: 44 }, editAs: "oneCell" });
  };
  put(sg.submit, half); put(sg.approve, ncol);
  ws.getRow(row).height = sg.submit || sg.approve ? 50 : 30;
  for (const c of [`A${row}`, `${colL(half + 1)}${row}`]) ws.getCell(c).alignment = { vertical: "top", wrapText: true };
  boxRange(ws, row, 1, row, ncol);
  };
  let r = row;
  if (!f.signLast) { signRow(r); r++; }
  const extra = [];
  if (s.approve_comment) extra.push("Ý kiến phê duyệt: " + s.approve_comment);
  if (s.edit_count) extra.push(`Sửa sau duyệt ${s.edit_count} lần — lần gần nhất: ${s.last_edit_by_name || ""} ${fmtDT(s.last_edit_at)}${s.last_edit_reason ? " — " + s.last_edit_reason : ""}`);
  if ((s.data.extra || {}).note) extra.push("Ghi chú / Note: " + s.data.extra.note);
  for (const t of extra) {
    ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, t, { font: { size: 10.5, italic: true } });
    ws.getRow(r).height = Math.min(409, Math.max(18, lines(t, ncol * 14) * 15)); boxRange(ws, r, 1, r, ncol); r++;
  }
  if (f.signLast) { signRow(r); r++; }
  r++;
  ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, `Code: ${f.code}   Version: ${f.version}   Confidentiality level: Yellow`, { font: { name: "Arial", size: 9 } });
  ws.mergeCells(r + 1, 1, r + 1, ncol); setCell(ws, `A${r + 1}`, `Effective Date: ${fmtD(f.effective)} APPROVED`, { font: { name: "Arial", size: 9 } });
  ws.mergeCells(r + 2, 1, r + 2, ncol); setCell(ws, `A${r + 2}`, `Xuất từ QA Form lúc ${fmtDT(new Date())}`, { font: { name: "Arial", size: 8, color: { argb: "FF777777" } } });
  return r + 2;
}


/* ---------- Bieu mau dang bang co cong thuc (kind "grid") ---------- */
function gridSheet(wb, ws, f, s, photos) {
  photos = photos || {};
  const maxc = Math.max(...f.tables.map(t => t.cols.length)), ncol = maxc + 1;
  const W = { text: 14, num: 10, calc: 11, hhmm: 8, date: 10, yn: 6, chk: 7, sel: 9, cfu: 9, replabel: 12, photo: 16 };
  ws.getColumn(1).width = 7;
  const wide = f.tables.find(t => t.cols.length === maxc);
  wide.cols.forEach((c, i) => { ws.getColumn(i + 2).width = Math.max(c.w ? Math.round(c.w / 8) : 0, W[c.type] || 10, Math.min(16, Math.ceil(c.vi.length * 0.6))); });
  const H = sheetHead(wb, ws, f, s, ncol, f.en);
  let r = H + 1, headRow = null;
  const unit = c => (c.unit ? "\n(" + dispUnit(c.unit) + ")" : "");
  const hfont = { font: { bold: true, size: 10 }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: GREY };
  const extraV = s.data.extra || {};
  const docData = { header: s.header, extra: extraV };
  for (const t of f.tables) docData[t.key] = s.data[t.key] || [];
  const R = Core.evaluate(f, docData);
  const kv = (label, val) => {                              // "Nhan: gia tri" o nua phai bieu mau
    const mid = Math.max(3, Math.floor(ncol / 2));
    ws.mergeCells(r, 1, r, mid); ws.mergeCells(r, mid + 1, r, Math.min(ncol, mid + 2));
    setCell(ws, `A${r}`, label, { font: { bold: true }, alignment: { horizontal: "right" }, fill: GREY });
    setCell(ws, `${colL(mid + 1)}${r}`, val === null || val === undefined ? "" : val, { font: { bold: true }, alignment: { horizontal: "center" } });
    ws.getRow(r).height = 20; boxRange(ws, r, 1, r, ncol); r++;
  };
  const fieldsBlock = () => {
    if (f.fieldsTitle) { ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, f.fieldsTitle, { font: { bold: true, italic: true } }); boxRange(ws, r, 1, r, ncol); r++; }
    for (const x of f.fields || []) {
      const v = extraV[x.k];
      kv(x.vi + (x.unit ? " (" + dispUnit(x.unit) + ")" : "") + ":", x.type === "num" && v !== undefined && v !== "" && !isNaN(Number(v)) ? Number(v) : x.type === "date" ? normDate(v || "") : v || "");
      if ((s.edit_marks || {})["extra:" + x.k]) ws.getCell(`${colL(Math.max(3, Math.floor(ncol / 2)) + 1)}${r - 1}`).fill = EDITFILL;
    }
  };
  if (f.fieldsTop) fieldsBlock();                         // 10/11/2026: thong tin san pham o tren bang (Release)
  for (const t of f.tables) {
    const cols = t.cols, n = cols.length, span = Math.floor(maxc / n), extraSp = maxc - span * n;   // bang it cot hon: gian cot cho vua be rong
    const start = []; let pos = 2;
    cols.forEach((c, i) => { const w = span + (i < extraSp ? 1 : 0); start.push([pos, pos + w - 1]); pos += w; });
    const put = (row, i, v, st) => { const [a1, b1] = start[i]; if (b1 > a1) ws.mergeCells(row, a1, row, b1); setCell(ws, `${colL(a1)}${row}`, v, st); };
    if (t.title) { ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, t.title, { font: { bold: true, size: 11 }, fill: GREY }); boxRange(ws, r, 1, r, ncol); ws.getRow(r).height = 20; r++; }
    const hasGrp = cols.some(c => c.grp), noTxt = (t.noLabel || ["Stt", "No."]);
    const hdr0 = r;
    if (hasGrp) {
      ws.mergeCells(r, 1, r + 1, 1); setCell(ws, `A${r}`, noTxt[0], hfont);
      let i = 0;
      while (i < n) {
        const c = cols[i];
        if (!c.grp) { const [a1, b1] = start[i]; ws.mergeCells(r, a1, r + 1, b1); setCell(ws, `${colL(a1)}${r}`, c.vi + unit(c), hfont); i++; continue; }
        let k = 1; while (i + k < n && cols[i + k].grp === c.grp) k++;
        const a1 = start[i][0], b1 = start[i + k - 1][1];
        if (b1 > a1) ws.mergeCells(r, a1, r, b1);
        setCell(ws, `${colL(a1)}${r}`, c.grp, hfont);
        for (let q = 0; q < k; q++) { const [x1, y1] = start[i + q]; if (y1 > x1) ws.mergeCells(r + 1, x1, r + 1, y1); setCell(ws, `${colL(x1)}${r + 1}`, cols[i + q].vi.replace(c.grp + " – ", "") + unit(cols[i + q]), hfont); }
        i += k;
      }
      ws.getRow(r).height = 22; ws.getRow(r + 1).height = 30; boxRange(ws, r, 1, r + 1, ncol); r += 2;
    } else {
      setCell(ws, `A${r}`, noTxt[0], hfont);
      cols.forEach((c, i) => put(r, i, c.vi + unit(c), hfont));
      ws.getRow(r).height = 30; boxRange(ws, r, 1, r, ncol); r++;
    }
    if (headRow === null) headRow = r - 1;
    /* QA Form: mau do lap (t.rep = n) -> n dong Excel; cot chung gop dong nhu ban giay. Chi in cac mau co du lieu (+ dong trong cho du so dong mau). */
    const all = s.data[t.key] || [], nrep = Core.repN(t);
    const used = Array.isArray(t.preset) && t.preset.length ? all : all.filter(x => Core.rowFilled(t, x));   // bang co diem san (F070): in du cac diem nhu ban giay
    const nrow = Math.max(used.length, Math.min(t.rows || 3, 12));
    const putV = (row, i, hgt, v, st) => { const [a1, b1] = start[i]; if (b1 > a1 || hgt > 1) ws.mergeCells(row, a1, row + hgt - 1, b1); setCell(ws, `${colL(a1)}${row}`, v, st); };
    for (let i = 0; i < nrow; i++) {
      const row = used[i] || {}, has = !!used[i], ck = has ? Core.rowCheck(f, t, row) : { calc: {}, ng: [] }, cv = ck.calc;
      if (nrep > 1) ws.mergeCells(r, 1, r + nrep - 1, 1);
      setCell(ws, `A${r}`, i + 1, { alignment: { horizontal: "center" } });
      let pic = false;
      cols.forEach((c, j) => {
        const rep = Core.isRepCol(t, c), js = rep ? Array.from({ length: nrep }, (_, q) => q + 1) : [1];
        for (const q of js) {
          const k = rep ? Core.cellKey(c.k, q) : c.k, rr = r + q - 1, hgt = rep ? 1 : nrep;
          let v = c.type === "replabel" ? ((t.repLabels || [])[q - 1] || "Lần " + q)
            : c.type === "calc" || (rep && Core.isRepCalcRow(t, q)) ? cv[k]
            : c.type === "chk" ? (row[k] ? "✔" : "") : c.type === "photo" ? "" : row[k] || "";
          if ((c.type === "num" || c.type === "cfu") && v !== "" && v !== null && v !== undefined && !isNaN(Number(v))) v = Number(v);
          if (c.type === "date") v = normDate(v);
          const ng = ck.ng.includes(k), oi = has ? all.indexOf(row) : -1, em = oi >= 0 && ((s.edit_marks || {})[t.key + ":" + oi + ":" + k] || (s.edit_marks || {})[t.key + ":" + oi]);
          putV(rr, j, hgt, v === null || v === undefined ? "" : v, { alignment: { horizontal: c.type === "text" ? "left" : "center", vertical: "middle", wrapText: c.type === "text" || c.type === "replabel" },
            font: { size: 10.5, bold: c.type === "calc" || !!ng, color: ng ? { argb: "FFB42318" } : undefined }, fill: ng ? NGFILL : em ? EDITFILL : c.type === "replabel" ? GREY : undefined });
          if (c.type === "photo" && has && row._id) {
            const list = photos["g:" + t.key + ":" + row._id + ":" + c.k] || [], p = list[0], ext = p && extOf(p.mime);
            const im = ext && (p.bytes ? { buffer: p.bytes, extension: ext } : loadImage(p.data));
            if (im) { ws.addImage(wb.addImage(im), { tl: { col: start[j][0] - 1 + 0.08, row: rr - 1 + 0.06 }, ext: { width: 84, height: 56 }, editAs: "oneCell" }); pic = true; }
            if (list.length > 1) setCell(ws, `${colL(start[j][0])}${rr}`, "+" + (list.length - 1) + " ảnh", { alignment: { horizontal: "right", vertical: "bottom" }, font: { size: 8 } });
          }
        }
      });
      for (let q = 0; q < nrep; q++) ws.getRow(r + q).height = pic ? Math.max(20, Math.ceil(64 / nrep)) : 20;
      boxRange(ws, r, 1, r + nrep - 1, ncol); r += nrep;
    }
  }
  for (const x of f.totals || []) kv(x.vi + (x.unit ? " (" + x.unit + ")" : "") + ":", R.totals[x.k]);
  if (!f.fieldsTop) fieldsBlock();
  for (const line of f.footNote || []) { ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, line, { font: { size: 10 } }); ws.getRow(r).height = Math.max(18, lines(line, ncol * 9) * 15); boxRange(ws, r, 1, r, ncol); r++; }
  const fm = [].concat(...f.tables.map(x => x.cols.filter(c => c.formula).map(c => c.vi + " " + c.formula)), (f.totals || []).filter(x => x.formula).map(x => x.vi + " " + x.formula));
  if (fm.length) { ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, fm.join("   ·   "), { font: { italic: true, size: 10 } }); boxRange(ws, r, 1, r, ncol); r++; }
  const end = sheetFoot(ws, f, s, r, ncol);
  return { headRow, end, ncol };
}

/* ---------- Phieu dang biểu mẫu ---------- */
function checkSheet(wb, ws, f, s, photos) {
  // Cot lay tu template (Admin chinh duoc); do rong: theo mau goc neu co, khong thi mac dinh theo loai cot
  const W = { no: 6, area: 18, desc: 50, freq: 16, mat: 12, qty: 9, ref: 24, photo: 24, std: 16, unit: 8, status: 16, note: 28 };
  const base = COLS[f.short] || [];
  const cols = (f.cols && f.cols.length ? f.cols : base.map(c => c[0]).length ? base.map(c => c[0]) : ["no", "area", "desc", "status", "note"])
    .map(k => [k, ((base.find(c => c[0] === k) || [])[1]) || W[k] || 14]);
  const hb = Object.assign({}, HEAD_BY[f.short] || {}, f.heads || {}), ncol = cols.length;
  cols.forEach(([, w], i) => { ws.getColumn(i + 1).width = w; });
  const H = sheetHead(wb, ws, f, s, ncol, f.en);
  let r = H + 1;
  cols.forEach(([k], i) => { const t = hb[k] || HEAD[k]; setCell(ws, `${colL(i + 1)}${r}`, bilingual(t[0], t[1], { bold: true }), { alignment: { horizontal: "center" }, fill: GREY }); });
  ws.getRow(r).height = 32; boxRange(ws, r, 1, r, ncol);
  const headRow = r;
  r++;
  const values = s.data.values || {}, RES = { ok: "Đạt", ng: "Không đạt", na: "N/A" };
  const ci = k => cols.findIndex(c => c[0] === k) + 1;
  let group = null, areaStart = null, areaName = null;
  const closeArea = end => { if (areaStart !== null && ci("area") && end > areaStart) ws.mergeCells(areaStart, ci("area"), end, ci("area")); };
  const hasPic = cols.some(c => c[0] === "ref" || c[0] === "photo");
  const PIC = f.short === "F006" ? { w: 84, h: 50, row: 42 } : { w: 150, h: 92, row: 76 };   // F.006: anh nho de gon 1 trang nhu ban giay
  for (const it of f.items) {
    if (it.group && it.group !== group) {
      closeArea(r - 1); areaStart = null; areaName = null; group = it.group;
      ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, it.group, { font: { bold: true, size: 12 }, alignment: { horizontal: "center" }, fill: GREY });
      boxRange(ws, r, 1, r, ncol); ws.getRow(r).height = 20; r++;
    }
    if (it.a !== areaName) { closeArea(r - 1); areaStart = r; areaName = it.a; }
    const v = values[it.k] || {}, res = Core.itemResult(it, v, s.header.date);
    let status = res.auto ? "Chưa đến kỳ" : it.t === "num" ? (v.r === "na" ? "N/A" : (v.v || "") + (it.unit ? " " + it.unit : "")) : RES[res.res] || "";
    if (it.t === "num" && !res.auto && res.res && v.r !== "na") status += res.res === "ng" ? "\n(Không đạt)" : "";
    const note = v.note || "";
    const cell = {
      no: () => [it.no, { alignment: { horizontal: "center" } }],
      area: () => [it.a, { font: { bold: true, size: 10.5 }, alignment: { horizontal: "center" } }],
      desc: () => [bilingual(it.vi, it.en), {}],
      freq: () => [it.freq === "S" ? "Shutdown" : it.freq === "Y" ? "Yearly (T12)" : "Every 3 months (T3,6,9,12)", { alignment: { horizontal: "center" } }],
      mat: () => [it.mat, { alignment: { horizontal: "center" } }],
      qty: () => [it.qty, { alignment: { horizontal: "center" }, font: { bold: true } }],
      ref: () => ["", {}], photo: () => [(photos[it.k] || []).length ? "" : "—", { alignment: { horizontal: "center" } }],
      std: () => [it.t === "num" ? (it.min !== undefined && it.max !== undefined ? it.min + "-" + it.max : it.max !== undefined ? "≤ " + it.max : it.std || "") : it.std || "", { alignment: { horizontal: "center" } }],
      unit: () => [it.unit || "N/A", { alignment: { horizontal: "center" } }],
      status: () => [status + (!cols.some(c => c[0] === "note") && note ? "\n" + note : ""),
        { alignment: { horizontal: "center" }, font: res.res === "ng" ? { bold: true, color: { argb: "FFB42318" } } : res.auto ? { color: { argb: "FF888888" }, italic: true } : { bold: true } }],
      note: () => [note, { font: { size: 10.5 } }]
    };
    cols.forEach(([k], i) => {
      if (k === "area" && r !== areaStart) return;
      const [val, st] = cell[k]();
      if (res.res === "ng" && (k === "status" || k === "note")) st.fill = NGFILL;
      setCell(ws, `${colL(i + 1)}${r}`, val, st);
    });
    const descW = (cols.find(c => c[0] === "desc") || [0, 40])[1];
    let h = Math.max(30, (lines(it.vi, descW) + lines(it.en, descW)) * 14 + 6, lines(note, (cols.find(c => c[0] === "note") || [0, 30])[1]) * 14 + 6);
    if (hasPic) h = Math.max(h, PIC.row + 2);
    ws.getRow(r).height = Math.min(h, 160);
    // Anh tieu chuan + anh hien trang
    const ri = ci("ref"), pi = ci("photo");
    if (ri && it.ref) {
      const im = loadImage(it.ref);
      if (im) ws.addImage(wb.addImage(im), { tl: { col: ri - 1 + 0.08, row: r - 1 + 0.06 }, ext: { width: PIC.w, height: PIC.h }, editAs: "oneCell" });
    }
    if (pi && photos[it.k] && photos[it.k].length) {
      const p = photos[it.k][0], ext = extOf(p.mime);
      const im = ext && (p.bytes ? { buffer: p.bytes, extension: ext } : loadImage(p.data));
      if (im) ws.addImage(wb.addImage(im), { tl: { col: pi - 1 + 0.08, row: r - 1 + 0.06 }, ext: { width: PIC.w, height: PIC.h }, editAs: "oneCell" });
    }
    if (hasPic) ws.getRow(r).height = Math.max(ws.getRow(r).height, PIC.row);
    boxRange(ws, r, 1, r, ncol);
    r++;
  }
  closeArea(r - 1);
  const end = sheetFoot(ws, f, s, r, ncol);
  return { headRow, end, ncol };
}

/* ---------- Bien ban rang F.007 ---------- */
function recordSheet(wb, ws, f, s) {
  const bc = f.batchCols, ncol = bc.length + 1;   // No + 15 cot
  const widths = [f.qBatch ? 9 : 5, 14, 9, 7, 9, 7, 9, 9, 9, 9, 10, 12, 11, 9, 9, 9];
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  const H = sheetHead(wb, ws, f, s, ncol, "Roasting Record");
  let r = H + 1;
  // Hang tieu de 2 tang nhu ban giay
  const G = [["No.", 1], ["GC Batch Code", 1], ["GC weight (kg)\n= GC + Mixing", 1], ["Green Coffee", 2], ["GC Mixing", 2], ["Total time (s)", 3], ["Final Roasting temp. (°C)", 1],
    ["Quen. water (lit)", 1], ["Roasted Coffee weight (kg)", 1], ["Roasting Loss (%)", 1], ["Cooling Time (s)", 1], ["RC SILO", 1]];
  let c = 1;
  for (const [t, n] of G) {
    if (n === 1) ws.mergeCells(r, c, r + 1, c); else ws.mergeCells(r, c, r, c + n - 1);
    setCell(ws, `${colL(c)}${r}`, t, { font: { bold: true, size: 10 }, alignment: { horizontal: "center" }, fill: GREY });
    c += n;
  }
  const sub = [[4, "SILO"], [5, "Weight (kg)"], [6, "SILO"], [7, "Weight (kg)"], [8, "Roasting time (s)"], [9, "Quen. time (s)"], [10, "Cycle time (s)"]];
  for (const [col, t] of sub) setCell(ws, `${colL(col)}${r + 1}`, t, { font: { bold: true, size: 9.5 }, alignment: { horizontal: "center" }, fill: GREY });
  ws.getRow(r).height = 30; ws.getRow(r + 1).height = 30;
  boxRange(ws, r, 1, r + 1, ncol);
  const headRow = r + 1;
  r += 2;
  const rows = (s.data.rows || []).filter(x => x && Object.values(x).some(v => String(v || "").trim()));
  const R = Core.evaluate(f, { header: s.header, rows: s.data.rows, qrows: s.data.qrows, extra: s.data.extra, std: s.data.std, startNo: s.data.startNo, stock: s.data.stock });
  const no0 = Core.num(s.data.startNo) || 0;
  const nrow = Math.max(rows.length, 10);   // giu toi thieu 10 dong ke nhu ban giay
  for (let i = 0; i < nrow; i++) {
    const row = rows[i] || {};
    setCell(ws, `A${r}`, rows[i] ? no0 + i + 1 : "", { alignment: { horizontal: "center" } });
    bc.forEach((col, j) => {
      const v = col.type === "calc" ? (rows[i] ? Core.calcBatch(row)[col.k] : "") : col.type === "num" && row[col.k] !== undefined && row[col.k] !== "" && !isNaN(Number(row[col.k])) ? Number(row[col.k]) : row[col.k] || "";
      setCell(ws, `${colL(j + 2)}${r}`, v === null ? "" : v, { alignment: { horizontal: col.type === "text" ? "left" : "center" }, font: { size: 10.5, bold: col.type === "calc" } });
    });
    ws.getRow(r).height = 18; boxRange(ws, r, 1, r, ncol); r++;
  }
  // Tong hop
  const S = R.sum, fmt = v => (v === null || v === undefined ? "" : v);
  const sumDef = [["Total RC Batch", S.batches, 1, 2], ["Total GCU (kg)", S.gc, 3, 4], ["Total GC Mix (kg)", S.mix, 5, 6], ["Mixed Rate (%)", S.mixRate, 7, 8],
    ["Average RL (%)", S.rlAvg, 9, 10], ["Total RC (kg)", S.rc, 11, 12], ["Impurities – Chaff (kg)", S.chaff, 13, 13], ["Stone (kg)", S.stone, 14, 14], ["Total RC sample (kg)", S.sample, 15, 16]];
  for (const [t, v, a, b] of sumDef) {
    if (b > a) { ws.mergeCells(r, a, r, b); ws.mergeCells(r + 1, a, r + 1, b); }
    setCell(ws, `${colL(a)}${r}`, t, { font: { bold: true, size: 10 }, alignment: { horizontal: "center" }, fill: GREY });
    setCell(ws, `${colL(a)}${r + 1}`, fmt(v), { font: { bold: true }, alignment: { horizontal: "center" } });
  }
  ws.getRow(r).height = 28; ws.getRow(r + 1).height = 20; boxRange(ws, r, 1, r + 1, ncol);
  r += 2;
  const st = Core.stdOf({ std: s.data.std }), nv = v => (v === null ? "…" : v);
  ws.mergeCells(r, 1, r, ncol);
  setCell(ws, `A${r}`, `STD of Color (ACN): ${nv(st.acnTarget)} ± ${nv(st.acnTol)} (diff: ${nv(st.acnDiff)})        STD of Moisture: max ${nv(st.moistMax)} % (diff: ${nv(st.moistDiff)})`, { font: { bold: true }, alignment: { horizontal: "center" }, fill: GREY });
  boxRange(ws, r, 1, r, ncol); r++;
  const qb = !!f.qBatch, qc = qb ? f.qualityCols.slice(1) : f.qualityCols;          // ban 2: cot dau (Batch, nhap tay) thay cot "No."
  setCell(ws, `A${r}`, qb ? f.qualityCols[0].vi : "No.", { font: { bold: true, size: 10 }, alignment: { horizontal: "center" }, fill: GREY });
  qc.forEach((col, j) => {
    const cc = j + 2;
    if (col.k === "note") ws.mergeCells(r, cc, r, ncol);
    setCell(ws, `${colL(cc)}${r}`, col.vi.replace(/^Color machine calibration – /, "Calibration ") + (col.unit ? " (" + col.unit + ")" : ""), { font: { bold: true, size: 9.5 }, alignment: { horizontal: "center" }, fill: GREY });
  });
  ws.getRow(r).height = 44; boxRange(ws, r, 1, r, ncol); r++;
  const q = (s.data.qrows || []).filter(x => x && Object.values(x).some(v => String(v || "").trim()));
  for (let i = 0; i < Math.max(q.length, 4); i++) {
    const row = q[i] || {}, cq = q[i] ? Core.calcQuality(row) : {};
    setCell(ws, `A${r}`, q[i] ? (qb ? row.batch || "" : i + 1) : "", { alignment: { horizontal: "center" } });
    qc.forEach((col, j) => {
      const cc = j + 2;
      if (col.k === "note") ws.mergeCells(r, cc, r, ncol);
      let v = col.type === "calc" ? cq[col.k] : row[col.k] || "";
      if (col.type === "num" && v !== "" && !isNaN(Number(v))) v = Number(v);
      const ng = col.type === "calc" && q[i] && ((col.k === "acn" && cq.acn !== null && st.lo !== null && (cq.acn < st.lo || cq.acn > st.hi)) || (col.k === "m" && cq.m !== null && st.moistMax !== null && cq.m > st.moistMax));
      setCell(ws, `${colL(cc)}${r}`, v === null || v === undefined ? "" : v, { alignment: { horizontal: col.k === "note" || col.k === "gc_code" ? "left" : "center" },
        font: { size: 10.5, bold: col.type === "calc", color: ng ? { argb: "FFB42318" } : undefined }, fill: ng ? NGFILL : undefined });
    });
    ws.getRow(r).height = 18; boxRange(ws, r, 1, r, ncol); r++;
  }
  if (f.stock && R.stock) {                                  // Bang Stocking (ban 3): GC | RC canh nhau
    const stk0 = r;
    const sv = v => (v === null || v === undefined || v === "" ? "" : Number(v)), G0 = { font: { bold: true, size: 9.5 }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: GREY };
    const st0 = (s.data.stock || {}), gcIn = st0.gc || [], rcIn = st0.rc || [];
    ws.mergeCells(r, 1, r, 7); setCell(ws, `A${r}`, "Green coffee", G0);
    ws.mergeCells(r, 9, r, 13); setCell(ws, `I${r}`, "Roasted coffee", G0); boxRange(ws, r, 1, r, 13); r++;
    ["GC silo", "Batch Code", "GC beginning stock (kg)", "GC tipping more (kg)", "GC Use in shift (kg)", "GC end stock (kg)"].forEach((t, i) => {
      if (i === 1) { ws.mergeCells(r, 2, r, 3); setCell(ws, `B${r}`, t, G0); } else if (i > 1) setCell(ws, `${colL(i + 2)}${r}`, t, G0); else setCell(ws, `A${r}`, t, G0); });
    ["RC silo", "RC beginning stock (kg)", "RC Roasted in shift (kg)", "RC Use in shift (kg)", "RC end stock (kg)"].forEach((t, i) => setCell(ws, `${colL(9 + i)}${r}`, t, G0));
    ws.getRow(r).height = 44; boxRange(ws, r, 1, r, 13); r++;
    const n = Math.max(R.stock.gc.length, R.stock.rc.length);
    for (let i = 0; i < n; i++) {
      const g = R.stock.gc[i], c = R.stock.rc[i], gi = gcIn[i] || {}, ri = rcIn[i] || {};
      const cs = (col, v, bad, bold) => setCell(ws, `${col}${r}`, v, { alignment: { horizontal: "center" }, font: { size: 10.5, bold: !!bold || !!bad, color: bad ? { argb: "FFB42318" } : undefined }, fill: bad ? NGFILL : undefined });
      if (g) { cs("A", i + 1); ws.mergeCells(r, 2, r, 3); cs("B", gi.code || ""); cs("D", sv(gi.begin)); cs("E", sv(gi.tip)); cs("F", g.use, false, true); cs("G", g.end, g.end < 0, true); }
      if (c) { cs("I", i + 1); cs("J", sv(ri.begin)); cs("K", c.made, false, true); cs("L", sv(ri.use)); cs("M", c.end, c.end < 0, true); }
      ws.getRow(r).height = 18; boxRange(ws, r, 1, r, 13); r++;
    }
    const TK = { style: "thick", color: { argb: "FF000000" } };           // net dam phan cach Green coffee | Roasted coffee
    for (let rr = stk0; rr < r; rr++) { const cl = ws.getCell(rr, 8); cl.border = Object.assign({}, cl.border, { left: TK, right: TK }); }
    for (const w of R.stock.warn || []) { ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, "⚠ " + w, { font: { size: 10, italic: true, color: { argb: "FFB42318" } } }); boxRange(ws, r, 1, r, ncol); r++; }
  }
  ws.mergeCells(r, 1, r, ncol); setCell(ws, `A${r}`, "Roasting Loss = (GC - RC)/GC * 100", { font: { italic: true } }); boxRange(ws, r, 1, r, ncol); r++;
  const end = sheetFoot(ws, f, s, r, ncol);
  return { headRow, end, ncol };
}

/* ---------- Tao workbook: subs = cac phieu (da duyet), forms(code,version) -> bieu mau, photos[sid][item] = [{mime,bytes}] ---------- */
async function buildWorkbook(subs, getForm, photosBy) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "OP_Roasting - iLD Coffee Vietnam";
  wb.created = new Date();
  const used = new Set();
  for (const s of subs) {
    const f = getForm(s.form_code, s.form_version);
    if (!f) continue;
    let name = s.doc_no.replace(/[\\/?*[\]:]/g, "-").slice(0, 31), n = 2;
    while (used.has(name)) name = (s.doc_no.slice(0, 27) + "_" + n++);
    used.add(name);
    const landscape = f.kind === "record" || f.kind === "grid";
    const ws = wb.addWorksheet(name, {
      views: [{ showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: landscape ? "landscape" : "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: f.kind === "record" || f.short === "F006" ? 1 : 0,   // bien ban rang, kiem tra theo ca: gon 1 trang nhu ban giay
        margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }, horizontalCentered: true }
    });
    const out = f.kind === "record" ? recordSheet(wb, ws, f, s) : f.kind === "grid" ? gridSheet(wb, ws, f, s, (photosBy && photosBy[s.id]) || {}) : checkSheet(wb, ws, f, s, (photosBy && photosBy[s.id]) || {});
    ws.pageSetup.printArea = `A1:${colL(out.ncol)}${out.end}`;
    ws.pageSetup.printTitlesRow = `${out.headRow}:${out.headRow}`;
    ws.headerFooter.oddFooter = `&L&8${f.code} · Ver ${f.version} · Effective date: ${fmtD(f.effective)} · ${s.doc_no}&R&8Trang &P/&N`;   // 18/11/2026: + ngay hieu luc
  }
  if (!wb.worksheets.length) wb.addWorksheet("Trong").getCell("A1").value = "Không có phiếu đã duyệt nào.";
  return wb;
}

return { buildWorkbook };
});
