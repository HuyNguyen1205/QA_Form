/* BIEU MAU QA LAB (QA_Form) - so hoa tu ban giay/Excel trong QA_Form\CHEM LAB va QA_Form\MICRO LAB (04/11/2026).
   Tat ca la bieu mau GHI CHEP DANG BANG (kind "grid", giong F.010 / F.012 cua OP_Roasting) co them:
     - group      : "chem" | "micro"  -> o chon bieu mau chia 2 nhom CHEM LAB / MICRO LAB
     - table.rep  : so dong con moi mau (do lap 2 lan / 3 dong cua phep ray). Cot co rep:true nhap rieng tung dong con
                    (luu khoa k, k__2, k__3), cot khac gop dong (rowspan) nhu ban giay.
     - table.repCalc[n] : dong con thu n la o TINH cho moi cot rep (vd % mau tren say = ($__2 - $__1) / w0 * 100; $ = khoa cot).
     - cot type : num | text | date | hhmm | sel (options, bad = gia tri Khong dat) | cfu (so, "<10", ">300", "-", "TNTC")
                  | calc (expr) | replabel (nhan dong con) | photo (anh cua mau).
     - lim {min,max,lt,gt} (so hoac bieu thuc theo cot cua dong), limBy {col, map{lua chon: lim}} -> tu cham Dat / Khong dat,
       ngoai tieu chuan thi cot noteCol phai co ghi chu.
   Khi bieu mau giay doi phien ban: THEM muc moi (cung code, version + 1); phieu cu van hien dung phien ban cua chung.
   Muc "effNote" = ngay hieu luc / phien ban chua khop giua ten file va chan trang -> QA xac nhan roi sua trong Quan tri -> Template. */
"use strict";

const H = {
  date: { vi: "Ngày thực hiện", en: "Analysis date", type: "date", req: true },
  shift: { vi: "Ca", en: "Shift", type: "shift", req: true }
};
const hdr = (...keys) => keys.map(k => Object.assign({ key: k }, H[k]));
/* 12/11/2026: bieu mau QA KHONG co o Date / Shift o goc phai dau phieu (dung nhu ban giay) -> HEAD rong + noHead (gan o cuoi file).
   Ngay nam dung cho cua ban giay: cot "Ngay thuc hien" tung mau (CHEM), Sampling date (MICRO), Inspection Date (Release), cot Date (so theo doi)...
   docDate = o / cot nay quyet dinh ngay cua phieu (danh sach, loc, truy xuat); docMonth = o Thang (kem o Nam). */
const HEAD = [];

/* ---------- cot dung chung ---------- */
const T = (k, vi, o) => Object.assign({ k, vi, type: "text" }, o || {});
const N = (k, vi, unit, o) => Object.assign({ k, vi, unit, type: "num" }, o || {});
const R = o => Object.assign({ rep: true }, o);                                   // cot nhap rieng tung lan do
const C = (k, vi, unit, expr, formula, o) => Object.assign({ k, vi, unit, type: "calc", expr, formula, digits: 2 }, o || {});
const DESC = T("desc", "Mô tả mẫu phân tích", { req: true, w: 150 });
const PO = T("po", "PO");                                                        // 06/12/2026: cot PO giua Mo ta mau va Batch code (14 bieu mau hoa ly)
const BATCH = T("batch", "SSCC\nBatch Code");   // 06/12/2026: o Batch 2 dong — SSCC mau luu (tren) / Batch (duoi)
const PDATE = { k: "pdate", vi: "Ngày sản xuất", type: "date", unit: "dd/mm/yy" };
const NOTE = T("note", "Ghi chú", { w: 140 });
const SAMPLE = [DESC, PO, BATCH, PDATE];
const AVG = (src, unit, o) => C("avg", "Giá trị trung bình", unit, "avg(" + src + "__1, " + src + "__2)", "= (lần 1 + lần 2) / 2", o);
const DIFF = (src, unit, o) => C("diff", "Sự khác nhau", unit, "abs(" + src + "__1 - " + src + "__2)", "= |lần 1 − lần 2|", o);
const DDAY = { k: "d", vi: "Ngày thực hiện", type: "date", unit: "dd/mm/yy", docDate: true };          // cot ngay cua ban giay (thay o Date dau phieu)
// Doi chieu ban goc (QA_FormUpdated, 12/11/2026): cot "Tuan" truoc "Ngay thuc hien" (o.week) va "Nguoi thuc hien" cuoi bang (o.perf = nhan rieng, vd F049 "Nguoi kiem")
const WEEK = { k: "wk", vi: "Tuần", type: "num" };
const chemTable = (cols, o) => { o = Object.assign({}, o); const wk = o.week, pf = o.perf; delete o.week; delete o.perf;
  return Object.assign({ key: "rows", rowLabel: "Mẫu", noLabel: ["Stt", "No."], rows: 3, maxRows: 40, rep: 2, noteCol: "note",
    cols: (wk ? [WEEK] : []).concat([DDAY], cols, [T("by", pf || "Người thực hiện")]) }, o); };

/* ---------- MICRO: moi truong / lo moi truong ---------- */
const F = (k, vi, o) => Object.assign({ k, vi, type: "text" }, o || {});
const FD = (k, vi) => Object.assign({ k, vi, type: "date" }, k === "sdate" ? { docDate: true } : {});
const FREQ5 = (opts) => ({ k: "freq", vi: "Tần suất", type: "sel", options: opts });
const PA = (k, vi) => ({ k, vi, unit: "P/A", type: "sel", options: ["Absent", "Present", "-"], bad: ["Present"] });
/* 06/12/2026: Micro F033 / F171 — "Analytical information" theo bo cuc Excel:
   Analysis Date | Report Date (= Analysis Date + 5, sua duoc) · Analyzed by | Loai phieu (Initial test / Retest)
   + muc Analytical medium: moi moi truong 1 o batch, xep 2 cot (media {row, col}: hang 1-6, cot 1 trai / 2 phai) */
const MEDIA = [["pca", "PCA", 1, 1], ["bpw", "BPW", 2, 1], ["dg18", "DG18", 3, 1], ["symph", "Symphony", 4, 1], ["vrbg", "VRBG", 5, 1], ["gluc", "Glucose of Medium", 6, 1],
  ["lst", "Double LST", 3, 2], ["bgbl", "BGBL", 4, 2], ["ecb", "EC Broth", 5, 2], ["vrbl", "VRBL", 6, 2]];
const MICRO_INFO = [{ k: "adate", vi: "Analysis Date", type: "date", docDate: true }, { k: "rdate", vi: "Report Date", type: "date", plusDays: { from: "adate", days: 5 } },
  F("aby", "Analyzed by"), { k: "kind", vi: "Loại phiếu", type: "sel", options: ["Initial test", "Retest"] },
  ...MEDIA.map(([k, l, row, col]) => F(k, l + " Batch", { media: { row, col } })),
  // 2 o trong ben phai (hang 1-2): nguoi dung tu ghi ten moi truong + batch
  ...[1, 2].map(j => [F("medx" + j + "_n", "Môi trường khác " + j + " (tên)", { media: { row: j, col: 2, part: "label" } }),
    F("medx" + j, "Môi trường khác " + j + " (batch)", { media: { row: j, col: 2 } })]).flat()];
// 06/12/2026: tieu chuan vi sinh theo tien to Sample Name (FD-400 -> FD): FD / GC / RC = FGs, LQ = Liquid FGs
const FG_MAP = (fg, liq) => Object.assign({ FD: fg, GC: fg, RC: fg }, liq ? { LQ: liq } : {});
const CFU = (k, vi, unit, o) => Object.assign({ k, vi, unit, type: "cfu" }, o || {});
const DIL = (k, grp, o) => Object.assign({ k, vi: "Dilution factor", type: "num", grp }, o || {});
const COL = (k, grp, o) => Object.assign({ k, vi: "Colonies counted", type: "num", grp }, o || {});

/* ---------- 10/11/2026: LINE (Release / Dry rework), CHEMLAB bo sung, INCOME ---------- */
const OKNG = (k, vi, o) => Object.assign({ k, vi, type: "sel", options: ["Đạt", "K.Đạt"], bad: ["K.Đạt"] }, o || {});
const BY = (vi) => T("by", vi || "Người kiểm");
const DAY = (vi) => ({ k: "d", vi: vi || "Ngày thực hiện", type: "date", unit: "dd/mm/yy", req: true, docDate: true });
const TIME = { k: "time", vi: "Time", unit: "hh:mm", type: "hhmm" };
const logTable = (cols, o) => Object.assign({ key: "rows", rowLabel: "Dòng", noLabel: ["Stt", "No."], rows: 10, maxRows: 62, noteCol: "note", cols }, o || {});
// Release: bang chi tieu co san (moi dong 1 chi tieu), Spec / Weighing / Ket qua nhap tay theo san pham, Evaluation OK / NOT OK / NA
const UD = ["UD-001 – Pass Unrestricted", "UD-002 – Exceptional Release", "UD-004 – Block-RW", "UD-006 – Block-Re examination",
  "UD-007 – Block-Unsaleable/Destruction", "UD-008 – Partial Release"];
const releaseForm = (code, short, version, vi, en, product, chars, o) => Object.assign({
  code, short, version, effective: "2026-11-10", active: true, group: "line",
  effNote: "File Excel không ghi ngày hiệu lực — đang để 10/11/2026, QA xác nhận ngày hiệu lực (và phiên bản) rồi sửa ở Quản trị → Template.",
  vi, en, freq: { vi: "Mỗi lô / PO release", en: "Each release lot / PO" }, kind: "grid", header: HEAD, fieldsTop: true,
  fieldsTitle: "Thông tin sản phẩm",
  fields: [{ k: "idate", vi: "Ngày kiểm tra / Inspection Date", type: "date", req: true, docDate: true }, F("pcode", "Mã sản phẩm / Product code", { req: true }), F("pname", "Tên sản phẩm / Product name", Object.assign({ req: true }, product ? { def: product } : {})),
    F("po", "Số PO / PO Number", { req: true }), F("batch", "Số mẻ / Batch Code", { req: true }), { k: "qty", vi: "Số lượng / Quantity", unit: "kg", type: "num", req: true },
    ...(o && o.noClient ? [] : [F("client", "Khách hàng / Client")]),
    { k: "ud", vi: "DECISION", type: "sel", options: UD, req: true },
    { k: "q_rel", vi: "UD-008: Release – Qty", unit: "kg", type: "num", reqIf: { k: "ud", in: [UD[5]] } },
    { k: "q_rw", vi: "UD-008: Block-RW – Qty", unit: "kg", type: "num" }, { k: "q_des", vi: "UD-008: Block-Destruction – Qty", unit: "kg", type: "num" },
    { k: "q_rex", vi: "UD-008: Block-Re examination – Qty", unit: "kg", type: "num" }, F("remark", "Remark", { wide: true })],
  decision: { field: "ud", pass: [UD[0]], why: "Có chỉ tiêu NOT OK — không chọn được UD-001 Pass Unrestricted (chọn UD-002 Exceptional Release hoặc Block)" },
  tables: [{ key: "rows", rowLabel: "Chỉ tiêu", noLabel: ["Stt", "No."], requireAll: true, presetName: "char", noteCol: "remark", maxRows: chars.length + 5,
    cols: [T("code", "Mã"), T("char", "Inspection Characteristic", { w: 170 }), T("spec", "Specification limits", { w: 130 }), T("weigh", "Weighing"),
      T("res", "Measurement results", { w: 110 }), { k: "eval", vi: "Evaluation", type: "sel", options: ["OK", "NOT OK", "NA"], bad: ["NOT OK"], req: true },
      T("remark", "Remark", { w: 140 })],
    preset: chars.map(c => Object.assign({ code: c[0] || "", char: c[1] }, c[2] ? { spec: c[2] } : {}, c[3] ? { weigh: c[3] } : {})) }],
  footNote: ["Evaluation NOT OK thì phải ghi Remark; có chỉ tiêu NOT OK thì không chọn được UD-001. Chỉ tiêu không áp dụng cho sản phẩm: chọn NA.",
    "Inspected by = người gửi duyệt · Approved by = người phê duyệt (dòng ký cuối phiếu)."]
}, o && o.extra);
const INCOME_NOTE = "Biểu mẫu INCOME là bản scan / Excel không có mã, phiên bản, ngày hiệu lực — đang dùng mã tạm QA.INC.xx, hiệu lực 10/11/2026. QA cấp mã chính thức (đổi mã cần sửa lib/templates.js).";
const income = (n, vi, en, freq, rest) => Object.assign({ code: "QA.INC." + n, short: "IN" + n, version: 1, effective: "2026-11-10", effNote: INCOME_NOTE, active: true, group: "income",
  vi, en, freq, kind: "grid", header: HEAD }, rest);
const MONTH = { vi: "Hằng ngày (1 phiếu / tháng)", en: "Daily (1 sheet per month)" };
const balance = (code, short, version, effective, vi, en, fields, rest) => Object.assign({ code, short, version, effective, active: true,
  vi, en, freq: MONTH, kind: "grid", header: HEAD, fieldsTop: true, fieldsTitle: "Thông tin thiết bị", fields,
  tables: [logTable([DAY(), OKNG("clean", "Tình trạng vệ sinh + giọt nước ở cân"),
    N("w100", "Quả cân chuẩn 1: 100 g ± 0.02", "g", { lim: { min: 99.98, max: 100.02 } }), N("w500", "Quả cân chuẩn 1: 500 g ± 0.02", "g", { lim: { min: 499.98, max: 500.02 } }),
    OKNG("chk", "Kiểm tra", { req: true }), T("note", "Ghi chú", { w: 140 }), BY()], { rows: 10, maxRows: 45 })] }, rest);
const roomCols = (temp, hum) => [DAY("Date"), TIME, N("temp", "Temperature", "°C", temp), N("hum", "Humidity", "%", hum), T("note", "Remark", { w: 140 }), BY("Check by")];

// 21/11/2026: so kiem tra thiet bi CHEM LAB (F157 Acidity, F159 can phan tich, F161 pH, F162 Agtron): o thiet bi tren bang, moi dong = 1 lan kiem
const OKNOT = (k, vi, o) => Object.assign({ k, vi, unit: "OK/not OK", type: "sel", options: ["OK", "not OK"], bad: ["not OK"] }, o || {});
const CLEAN = vi => OKNG("clean", vi || "Tình trạng vệ sinh", { req: true });
const STDREP = grp => [N("s1", "Lần 1", "", { grp }), N("s2", "Lần 2", "", { grp }),
  C("rep", "Độ lặp lại: < 0.2%ave", "%", "abs(s1 - s2) / avg(s1, s2) * 100", "= |lần 1 − lần 2| / trung bình × 100", { grp, digits: 3, lim: { lt: 0.2 } })];
const equipForm = (code, short, vi, en, fields, cols, o) => { o = Object.assign({}, o); const fn = o.footNote; delete o.footNote;
  return Object.assign({ code, short, version: 2, effective: "2026-01-09", active: true, group: "chem", vi, en,
    freq: { vi: "Theo kế hoạch kiểm tra thiết bị", en: "As planned (equipment check)" }, kind: "grid", header: HEAD, fieldsTop: true, fieldsTitle: "Thông tin thiết bị", fields,
    tables: [logTable(cols, Object.assign({ rows: 10 }, o))] }, fn ? { footNote: fn } : {}); };
const CHEM = "chem", MICRO = "micro";
const EFF_V3 = "Chân trang file Excel ghi Version 3, hiệu lực 09/01/2026; tên file ghi phiên bản mới hơn — QA xác nhận ngày hiệu lực của bản mới.";
const EFF_NONE = "File Excel không ghi ngày hiệu lực (chân trang chép từ biểu mẫu khác) — QA xác nhận ngày hiệu lực.";

const FORMS = [
  /* ============================================================ CHEM LAB ============================================================ */
  {
    code: "QA.F.035", short: "F035", version: 4, effective: "2026-01-09", effNote: "Tên file ghi v4.1; chân trang ghi Version 3, hiệu lực 09/01/2026 — QA xác nhận.", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo độ lắng (Sediment) và Foreign matter", en: "Sediment Test Method For Coffee Extraction And Soluble Coffee",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước cất", "ml")),
      R({ k: "sed", vi: "Sediment ≤ grade 2", unit: "grade", type: "sel", options: ["1", "1.5", "2", "2.5", "3"], lim: { max: 2 }, grp: "Kết quả" }),
      R(N("fm", "FM ≤ 10 units, max 1 mm", "units", { lim: { max: 10 }, grp: "Kết quả" })),
      { k: "paper", vi: "Giấy lọc TC900 – Foreign matter", type: "photo" },
      T("loc", "Vị trí thiết bị"), NOTE], { week: true })]
  },
  {
    code: "QA.F.039", short: "F039", version: 4, effective: "2026-01-09", effNote: EFF_V3, active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo độ ẩm bằng phương pháp tủ sấy (Oven)", en: "Moisture By Oven Method",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(T("dish", "Số đĩa & nắp")), R(N("wd", "Khối lượng đĩa & nắp", "g")), R(N("ws", "Khối lượng mẫu trước khi sấy", "g")),
      R(N("wa", "Khối lượng mẫu & đĩa + nắp sau khi sấy", "g")),
      N("t1", "Nhiệt độ tủ sấy trước khi đưa mẫu vào", "°C"), { k: "h1", vi: "Thời gian bắt đầu đưa mẫu vào tủ sấy", unit: "hh:mm", type: "hhmm" },
      N("t2", "Nhiệt độ tủ sấy trước khi lấy mẫu ra", "°C"), { k: "h2", vi: "Thời gian kết thúc quá trình sấy", unit: "hh:mm", type: "hhmm" },
      R(C("res", "Kết quả ẩm", "%", "(wd + ws - wa) / ws * 100", "= (KL đĩa&nắp + KL mẫu − KL sau sấy) / KL mẫu × 100")),
      AVG("res", "%", { vi: "Giá trị trung bình (Max 3.0%)", lim: { max: 3 } }), DIFF("res", "%", { vi: "Sự khác nhau < 0.1", lim: { lt: 0.1 } }),
      T("equip", "Mã thiết bị"), NOTE])],
    footNote: ["Ghi chú: + Mẫu chuẩn: 1 lần / tuần", "+ Verify thiết bị Halogen tại QA, Linelab, Roaster: 1 lần / tuần"]
  },
  {
    code: "QA.F.040", short: "F040", version: 4, effective: "2026-01-09", effNote: EFF_V3, active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo độ ẩm bằng phương pháp Halogen", en: "Moisture By Halogen Machine",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("w", "Khối lượng mẫu", "g")), N("temp", "Nhiệt độ sấy", "°C"), R(N("time", "Thời gian sấy", "min")), R(N("res", "Kết quả ẩm", "%", { req: true })),
      AVG("res", "%", { vi: "Giá trị trung bình (Max 3.0%)", lim: { max: 3 } }), DIFF("res", "%", { vi: "Sự khác nhau < 0.1", lim: { lt: 0.1 } }), NOTE], { week: true })],
    footNote: ["Ghi chú: Verify thiết bị Halogen tại QA, Linelab, Roaster: 1 lần / tuần"]
  },
  {
    code: "QA.F.042", short: "F042", version: 4, effective: "2026-04-24", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo kích thước hạt cà phê", en: "Granular Coffee Particle Size Determine By Sieving Method",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      N("w0", "Khối lượng mẫu ban đầu", "g", { req: true }), N("amp", "Biên độ", "mm"), N("tsec", "Thời gian", "s"),
      { k: "lbl", vi: "Khối lượng (g)", type: "replabel" },
      ...[["s400", "4.00 mm"], ["s335", "3.35 mm"], ["s280", "2.80 mm"], ["s200", "2.00 mm"], ["s140", "1.40 mm"], ["s100", "1.00 mm"], ["s050", "0.50 mm"], ["sbot", "Bottom < 0.5 mm"]]
        .map(([k, vi]) => R(N(k, k === "sbot" ? vi : "Sàng " + vi, "g", { grp: "Sàng" }))),
      C("tot", "Tổng khối lượng mẫu sau sàng", "g",
        "sum(s400__2 - s400__1, s335__2 - s335__1, s280__2 - s280__1, s200__2 - s200__1, s140__2 - s140__1, s100__2 - s100__1, s050__2 - s050__1, sbot__2 - sbot__1)",
        "= tổng (Mẫu & sàng − Sàng)"),
      NOTE], { week: true, rep: 3, repLabels: ["Sàng", "Mẫu & sàng", "% Mẫu trên sàng"], repCalc: { 3: { expr: "($__2 - $__1) / w0 * 100", digits: 2, unit: "%" } }, rows: 2, maxRows: 24 })],
    formulaNote: "% Mẫu trên sàng = (Mẫu & sàng − Sàng) / Khối lượng mẫu ban đầu × 100"
  },
  {
    code: "QA.F.044", short: "F044", version: 4, effective: "2026-04-24", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo Acidity", en: "Acidity Determination",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước", "ml")), R(N("res", "Kết quả Acidity (ml NaOH 0.1N tiêu tốn)", "ml", { req: true })),
      AVG("res", "ml", { vi: "Giá trị trung bình 3.5 – 4.5 ml NaOH 0.1N", lim: { min: 3.5, max: 4.5 } }),
      DIFF("res", "ml", { vi: "Sự khác nhau < 2% giá trị trung bình", lim: { lt: "avg * 0.02" } }),
      N("naoh", "Nồng độ NaOH chuẩn độ", "N"), NOTE], { week: true })],
    footNote: ["Ghi chú: Mẫu Inhouse 1 lần / tuần"]
  },
  {
    code: "QA.F.045", short: "F045", version: 3, effective: "2026-01-09", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo hàm lượng chất khô bằng phương pháp lò sấy", en: "Dry Matter Determine By Oven Method",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([DESC, PO, T("batch", "SSCC\nBatch Code / Số tank"), PDATE,
      R(T("dish", "Đĩa số")), R(N("wd", "Khối lượng đĩa+nắp+cát+đũa", "g")), R(N("ws", "Khối lượng mẫu", "g")),
      R(N("wa", "Khối lượng đĩa+nắp+cát+đũa+mẫu sau khi sấy", "g")),
      R({ k: "h1", vi: "Thời gian vào lò", unit: "hh:mm", type: "hhmm" }), R({ k: "h2", vi: "Thời gian ra lò", unit: "hh:mm", type: "hhmm" }),
      R(N("t1", "Nhiệt độ trước khi vô lò", "°C")), R(N("t2", "Nhiệt độ trước khi ra lò", "°C")),
      R(C("res", "Chất khô", "%", "(wa - wd) / ws * 100", "= (KL sau sấy − KL đĩa+nắp+cát+đũa) / KL mẫu × 100")),
      AVG("res", "%"), DIFF("res", "%"), NOTE])],
    footNote: ["Ghi chú: + Mẫu chuẩn: 1 lần / tuần", "+ Verify thiết bị đo độ Brix tại QA, Linelab: 1 lần / tuần"]
  },
  {
    code: "QA.F.046", short: "F046", version: 3, effective: "2026-01-09", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo hàm lượng chất khô bằng Refractometer", en: "Dry Matter Analysis By Refractometer",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("temp", "Nhiệt độ mẫu", "°C")), R(N("brix", "°Brix", "°Bx", { req: true })),
      AVG("brix", "%", { vi: "Giá trị trung bình (%)" }), N("ts", "Giá trị trung bình TS (%) được quy đổi", "%"),
      DIFF("brix", ""), T("loc", "Vị trí thiết bị"), NOTE], { week: true })]
  },
  {
    code: "QA.F.048", short: "F048", version: 4, effective: "2026-04-24", active: true, group: CHEM,
    vi: "Biểu mẫu kết quả đo khối lượng riêng bằng phương pháp mật độ khối chảy tự do", en: "Density Determine By Free Flow Method",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      { k: "dtype", vi: "Loại sản phẩm", type: "sel", options: ["Low density", "Normal density"], req: true },
      R(N("wb", "Khối lượng bình nhận", "g")), R(N("ws", "Khối lượng mẫu", "g")), R(N("v", "Thể tích của bình nhận V", "mL")),
      R(C("res", "Kết quả", "g/L", "ws / v * 1000", "= KL mẫu / V × 1000", { digits: 1 })),
      AVG("res", "g/L", { vi: "Giá trị trung bình (Low 200–220 · Normal 220–240 g/L)", digits: 1,
        limBy: { col: "dtype", map: { "Low density": { min: 200, max: 220 }, "Normal density": { min: 220, max: 240 } } } }),
      DIFF("res", "g/L", { digits: 1 }), NOTE], { week: true })]
  },
  {
    code: "QA.F.049", short: "F049", version: 4, effective: "2026-04-24", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo màu", en: "Color Measurement By Agtron",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE, R(N("acn", "Kết quả đo màu", "ACN", { req: true })), AVG("acn", "ACN"), DIFF("acn", "ACN"), T("loc", "Vị trí thiết bị"), NOTE], { week: true, perf: "Người kiểm" })]
  },
  {
    code: "QA.F.103", short: "F103", version: 2, effective: "2026-08-02", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo mật độ khối nén của mẫu cà phê sấy lạnh", en: "Determination Of Compacted Bulk Density",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("w", "Khối lượng mẫu", "g")), R(N("taps", "Số lần gõ", "lần")), R(N("vmin", "Thể tích nhỏ nhất của ống đong", "L")), R(N("vmax", "Thể tích lớn nhất của ống đong", "L")),
      R(C("vavg", "Thể tích trung bình", "L", "(vmin + vmax) / 2", "= (V nhỏ nhất + V lớn nhất) / 2", { digits: 4 })),
      R(C("res", "Kết quả", "g/L", "w / vavg", "= KL mẫu / V trung bình", { digits: 1 })),
      AVG("res", "g/L", { digits: 1 }), DIFF("res", "g/L", { digits: 1 }), NOTE])],
    formulaNote: "Thể tích trung bình = (nhỏ nhất + lớn nhất) / 2 và Kết quả = KL mẫu / V trung bình là cách hiểu từ tiêu đề cột — QA xác nhận."
  },
  {
    code: "QA.F.163", short: "F163", version: 2, effective: "2026-01-09", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo độ hòa tan", en: "Soluble Determination",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước cất", "ml")), R(N("temp", "Nhiệt độ nước", "°C")), R(N("time", "Thời gian khuấy", "s")),
      R({ k: "res", vi: "Kết quả (P: tan hoàn toàn · O: không tan hoàn toàn)", type: "sel", options: ["P", "O"], bad: ["O"], req: true }), NOTE])]
  },
  {
    code: "QA.F.164", short: "F164", version: 2, effective: "2026-01-09", active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả chỉ tiêu pH", en: "pH Determination",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước", "g")), R(N("temp", "Nhiệt độ mẫu", "°C")), R(N("ph", "Kết quả pH", "", { req: true })),
      AVG("ph", ""), DIFF("ph", ""), NOTE])]
  },
  {
    code: "QA.F.173", short: "F173", version: 1, effective: "2026-02-10", active: true, group: CHEM,
    vi: "Biểu mẫu kết quả đo độ lắng Coffee Oil", en: "Coffee Oil Sedimentation Measurement Result Form",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(T("tube", "Tên ống")), R(N("m0", "Khối lượng ống ly tâm ban đầu M0", "g")), R(N("m1", "Khối lượng ống ly tâm có mẫu M1", "g")),
      R(C("ws", "Khối lượng mẫu", "g", "m1 - m0", "= M1 − M0", { digits: 4 })),
      R(N("m2", "Khối lượng ống và cặn lưu lại trên đáy ống M2", "g")),
      R(C("res", "% Cặn", "%", "(m2 - m0) / (m1 - m0) * 100", "= (M2 − M0) / (M1 − M0) × 100", { digits: 3 })),
      AVG("res", "%", { digits: 3 }), DIFF("res", "%", { digits: 3 }), NOTE])]
  },
  {
    code: "QA.F.174", short: "F174", version: 1, effective: "2026-02-10", active: true, group: CHEM,
    vi: "Biểu mẫu kết quả đo khối lượng riêng Coffee Oil", en: "Coffee Oil Density Measurement Result Form",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    tables: [chemTable([...SAMPLE,
      R(N("m0", "Khối lượng bình nhận", "g")), R(N("m1", "Khối lượng bình nhận chứa mẫu", "g")), R(N("v", "Thể tích của bình nhận V", "mL")),
      R(C("res", "Kết quả", "g/mL", "(m1 - m0) / v", "= (KL bình chứa mẫu − KL bình) / V", { digits: 4 })),
      AVG("res", "g/mL", { digits: 4 }), DIFF("res", "g/mL", { digits: 4 }), NOTE])]
  },
  {
    code: "QA.F.038", short: "F038", version: 1, effective: "2026-11-04", effNote: EFF_NONE, active: true, group: CHEM,
    vi: "Biểu mẫu ghi nhận kết quả đo nồng độ NaOH bằng phương pháp chuẩn độ", en: "Determination Of NaOH Concentration",
    freq: { vi: "Mỗi lô NaOH", en: "Each NaOH lot" }, kind: "grid", header: HEAD,
    tables: [chemTable([DESC, { k: "stime", vi: "Thời gian lấy mẫu", unit: "hh:mm", type: "hhmm" }, N("hcl", "CM HCl", "mol/l"),
      R(N("w", "Khối lượng mẫu NaOH", "g")), N("dil", "Hệ số pha loãng", ""), R(T("ph0", "pH ban đầu")), R(N("vhcl", "V HCl tiêu tốn", "ml")),
      R(N("c", "C% NaOH", "%", { req: true })), DIFF("c", "%"), AVG("c", "%", { vi: "Kết quả" }), R(NOTE)])]
  },
  /* 08/12/2026: FULL REPORT — ket qua phan tich 1 lo (theo "Chem-lab Report form.xlsx", sheet Template): thong tin san pham tren dau,
     9 chi tieu moi chi tieu 1 bang (Lan 1 / Lan 2, trung binh, sai khac), Range lay theo mau Excel (Prima 02) — QA xac nhan Range theo san pham. */
  (() => {
    const RPT = (key, title, cols, o) => Object.assign({ key, title, rowLabel: "Mẫu", noLabel: ["Stt", "No."], rows: 1, maxRows: 1, rep: 2, noteCol: "note",
      cols: [T("by", "Người thực hiện")].concat(cols, [T("note", "Ghi chú", { w: 120 })]) }, o || {});
    const SV = [["s400", "4.00 mm"], ["s335", "3.35 mm"], ["s280", "2.80 mm"], ["s200", "2.00 mm"], ["s140", "1.40 mm"], ["s100", "1.00 mm"], ["s050", "0.50 mm"], ["sbot", "<0.5mm"]];
    const TOT = "sum(" + SV.map(([k]) => k + "__2 - " + k + "__1").join(", ") + ")";
    return {
      code: "QA.RPT.01", short: "RP01", version: 1, effective: "2026-12-08", active: true, group: CHEM,
      effNote: "Bản thử theo file Chem-lab Report form.xlsx (chưa có mã / phiên bản chính thức) — QA cấp mã và xác nhận Range theo sản phẩm.",
      vi: "Full Report — Kết quả phân tích (1 lô)", en: "Chem Lab Full Report", kw: "report full ket qua phan tich",
      freq: { vi: "Mỗi lô", en: "Each lot" }, kind: "grid", header: HEAD, anyTable: true,
      /* 09/12/2026: "Thong tin mau" bo cuc co dinh 3 cot nhu Excel (info:true); lay tu Mau luu qua "Nhap KQ" (kq = khoa cua lo gui sang);
         Ngay phan tich tu hien ngay mo phieu (today); SSCC = PO + 5 so (go 1 / 01 / 001 -> PO00001); Customer: PO bat dau 7 = INS, 6 = LDC */
      fieldsTop: true, fieldsTitle: "Analytical information", infoCols: 3,
      fields: [F("desc", "Analysis sample description", { info: true, kq: "desc" }), F("icode", "Item Code", { info: true, kq: "code" }), F("recipe", "Recipe", { info: true, kq: "recipe" }),
        F("pname", "Product Name", { req: true, info: true, wide: true, kq: "name" }), F("cust", "Customer", { info: true, custOf: "po" }), F("batch", "Batch", { req: true, info: true, kq: "batch" }),
        { k: "pdate", vi: "MFG", type: "date", info: true, kq: "pdate" }, F("po", "PO", { info: true, kq: "po" }), F("sscc", "SSCC", { info: true, kq: "sscc", ssccOf: "po" }),
        { k: "adate", vi: "Analysis Date", type: "date", req: true, docDate: true, today: true, titleSide: true }, F("remark", "Ghi chú", { wide: true })],
      tables: [
        RPT("moist", "1. Độ Ẩm (Halogen) — Range ≤ 3.5 %", [R(N("w", "Khối lượng mẫu", "g")), R(N("temp", "Nhiệt độ sấy", "℃")), R(T("time", "Thời gian sấy (phút : giây)")),
          R(N("res", "Kết quả ẩm", "%", { req: true })), AVG("res", "%", { vi: "Trung bình (≤ 3.5)", lim: { max: 3.5 } }), DIFF("res", "%", { vi: "Sai khác 2 lần đo" })]),
        RPT("dens", "2. Tỷ trọng - mật độ chảy tự do — Range 225-245 g/L", [R(N("wb", "Khối lượng bình", "g")), R(N("ws", "Khối lượng mẫu", "g")), R(N("v", "Thể tích bình", "L")),
          R(C("res", "Kết quả tỷ trọng", "g/L", "ws / v", "= KL mẫu / Thể tích bình")), AVG("res", "g/L", { vi: "Trung bình (225-245)", lim: { min: 225, max: 245 } }), DIFF("res", "g/L", { vi: "Sai khác 2 lần đo" })]),
        RPT("color", "3. Độ màu — Range Max 85 ACN", [R(N("acn", "Kết quả độ màu", "ACN", { req: true })), AVG("acn", "ACN", { vi: "Trung bình (Max 85)", lim: { max: 85 } }), DIFF("acn", "ACN", { vi: "Sai khác 2 lần đo" })]),
        RPT("sed", "4. Độ cặn — Range ≤ 2", [N("w", "Khối lượng mẫu", "g"), N("vol", "Thể tích nước", "ml"),
          { k: "res", vi: "Kết quả độ cặn", unit: "Grade", type: "sel", options: ["1", "1.5", "2", "2.5", "3"], lim: { max: 2 }, req: true }, { k: "photo", vi: "Ảnh độ cặn", type: "photo" }], { rep: 1 }),
        RPT("ph", "5. pH — Range 4.7-5.3", [R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước", "ml")), R(N("temp", "Nhiệt độ mẫu 25±0.5", "℃")),
          R(N("ph", "Kết quả pH", "", { req: true })), AVG("ph", "", { vi: "Trung bình (4.7-5.3)", lim: { min: 4.7, max: 5.3 } }), DIFF("ph", "", { vi: "Sai khác 2 lần đo" })]),
        RPT("acid", "6. Acidity — Range 3.7-4.5 (Accept to 4.7)", [R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước", "ml")), R(N("naoh", "Nồng độ NaOH", "N")),
          R(N("vt", "Thể tích tiêu tốn", "ml")), R(C("res", "Kết quả Acidity", "", "vt * naoh / 0.1", "= Thể tích tiêu tốn × Nồng độ NaOH / 0.1")),
          AVG("res", "", { vi: "Trung bình (3.7-4.5, accept to 4.7)", lim: { min: 3.7, max: 4.7 } }), DIFF("res", "", { vi: "Sai khác 2 lần đo" })]),
        RPT("sol", "7. Độ hòa tan — Range V", [R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước", "ml")), R(N("temp", "Nhiệt độ mẫu", "℃")), R(N("time", "Thời gian khuấy", "s")),
          R({ k: "res", vi: "Kết quả (V/X)", type: "sel", options: ["V", "X"], bad: ["X"], req: true })],
          { repLabels: ["Nóng", "Lạnh"], cols: [T("by", "Người thực hiện"), { k: "lbl", vi: "Điều kiện", type: "replabel" }, R(N("w", "Khối lượng mẫu", "g")), R(N("vol", "Thể tích nước", "ml")),
            R(N("temp", "Nhiệt độ mẫu", "℃")), R(N("time", "Thời gian khuấy", "s")), R({ k: "res", vi: "Kết quả (V/X)", type: "sel", options: ["V", "X"], bad: ["X"], req: true }), T("note", "Ghi chú", { w: 120 })] }),
        RPT("size", "8. Kích thước hạt — Range <0.5mm max 1%", [N("w0", "Khối lượng mẫu", "g", { req: true }), N("amp", "Biên độ", "mm"), N("tsec", "Thời gian", "s"),
          { k: "lbl", vi: "Khối lượng (g)", type: "replabel" }, ...SV.map(([k, vi]) => R(N(k, vi, "g", { grp: "Cỡ sàng" }))),
          C("tot", "Khối lượng sau sàng", "g", TOT, "= tổng (Mẫu + sàng − Sàng)"),
          C("fine", "% mẫu <0.5mm (max 1%)", "%", "(sbot__2 - sbot__1) / (" + TOT + ") * 100", "= (Mẫu + sàng − Sàng) của <0.5mm / KL sau sàng × 100", { lim: { max: 1 } })],
          { rep: 3, repLabels: ["Khối lượng sàng", "Khối lượng mẫu + sàng", "% mẫu trên sàng"], repCalc: { 3: { expr: "($__2 - $__1) / (" + TOT + ") * 100", digits: 2, unit: "%" } } }),
        RPT("fm", "9. Ngoại vật — Range Max 10 units < 1.00mm / Max 1 unit > 1.0mm", [N("w", "Khối lượng mẫu", "g"), N("vol", "Thể tích nước", "ml"),
          { k: "res", vi: "Kết quả", type: "sel", options: ["Absent", "Present"], bad: ["Present"], req: true }, { k: "photo", vi: "Ảnh ngoại vật", type: "photo" }], { rep: 1 })],
      /* 09/12/2026: "Tom tat ket qua" (nhu Excel): moi chi tieu 1 dong — Ket qua (o tinh / o chon cua bang chi tiet) | Range | Trang thai (Dat / Khong dat theo Range);
         dong Ket luan: Dat khi du 9 chi tieu Dat, Khong dat khi co 1 chi tieu Khong dat, con lai Chua du */
      summary: [
        { t: "moist", vi: "1. Moisture by halogen", v: "avg", unit: "%", range: "≤ 3.5" },
        { t: "dens", vi: "2. Free-flow Density", v: "avg", unit: "g/L", range: "225-245" },
        { t: "color", vi: "3. Color", v: "avg", unit: "ACN", range: "Max 85" },
        { t: "sed", vi: "4. Sediment", v: "res", unit: "Grade", range: "≤ 2" },
        { t: "ph", vi: "5. pH", v: "avg", unit: "-", range: "4.7-5.3" },
        { t: "acid", vi: "6. Acidity", v: "avg", unit: "ml NaOH 0,1N", range: "3.7-4.5 (Accept to 4.7)" },
        { t: "sol", vi: "7. Solution", v: ["res", "res__2"], labels: ["Hot", "Cold"], unit: "Absolute/ Relative", range: "V" },
        { t: "size", vi: "8. Particle size", v: "fine", unit: "%", range: "<0.5mm max 1%" },
        { t: "fm", vi: "9. Foreign body", v: "res", unit: "Absent/ Present", range: "Max 10 units < 1.00mm / Max 1 unit > 1.0mm" }],
      footNote: ["Range in trên tiêu đề mỗi chỉ tiêu lấy theo mẫu Excel (Freeze Dried Instant Coffee Prima 02) — QA xác nhận Range theo từng sản phẩm.",
        "Kết quả ngoài Range thì phải ghi chú ở cột Ghi chú của chỉ tiêu đó."]
    };
  })(),
  /* ---------- 21/11/2026: so kiem tra thiet bi CHEM LAB (QA_Form\CHEM LAB, Version 2, hieu luc 09/01/2026 theo chan trang file Excel) ---------- */
  equipForm("QA.F.157", "F157", "Biểu mẫu kiểm tra máy đo Acidity", "Form Test Acidity Meter",
    [F("equip", "Tên thiết bị", { def: "MÁY ĐO ACIDITY" }), F("code", "Mã thiết bị", { def: "C317051613" }), F("area", "Khu vực sử dụng", { def: "CHEM LAB - QA" })],
    [DAY("Thời gian thực hiện"), CLEAN(),
      N("p4", "pH: 4.01", "", { grp: "Checking" }), N("p7", "pH: 7.00", "", { grp: "Checking" }), N("p9", "pH: 9.21", "", { grp: "Checking" }),
      N("slope", "slope (mV/pH): >±52mV", "mV/pH", { grp: "Calibrate", hint: "Tiêu chuẩn |slope| > 52 mV/pH — đánh giá ở cột Confirm" }),
      N("zero", "Zero point (pH): 6.5-7.5", "pH", { grp: "Calibrate", lim: { min: 6.5, max: 7.5 } }), OKNOT("cf", "Confirm", { grp: "Calibrate", req: true }),
      ...STDREP("Mẫu STD"), OKNG("res", "Kết quả", { req: true }), T("note", "Ghi chú", { w: 140 }), BY()],
    { maxRows: 30 }),
  equipForm("QA.F.159", "F159", "Biểu mẫu kiểm tra cân phân tích", "Form Analytical Balance Checking",
    [F("equip", "Tên thiết bị", { def: "Cân phân tích Sartorius" }), { k: "code", vi: "Mã thiết bị", type: "sel", options: ["0042708408", "0042708405"], req: true },
      { k: "area", vi: "Khu vực sử dụng (Chemlab)", type: "sel", options: ["General room", "Moisture room"], req: true }, F("max", "Max / d", { def: "Max: 220g  d: 0.1mg" })],
    [DAY("Thời gian thực hiện"), CLEAN("Tình trạng vệ sinh + giọt nước ở cân"),
      N("w2", "Quả cân chuẩn 1: 2g +/-0.0002", "g", { lim: { min: 1.9998, max: 2.0002 } }),
      N("w10", "Quả cân chuẩn 2: 10g +/-0.002", "g", { lim: { min: 9.998, max: 10.002 } }),
      N("w100", "Quả cân chuẩn 3: 100g +/-0.0002", "g", { lim: { min: 99.9998, max: 100.0002 } }),
      OKNG("res", "Kết quả", { req: true }), T("note", "Ghi chú", { w: 140 }), BY()],
    { maxRows: 44, footNote: ["Dung sai quả cân chép nguyên văn bản Excel (2 g ± 0.0002 · 10 g ± 0.002 · 100 g ± 0.0002) — QA xác nhận dung sai quả 10 g / 100 g.",
      "Bản giấy ghi \"Moistrure room\" — app ghi Moisture room."] }),
  equipForm("QA.F.161", "F161", "Biểu mẫu kiểm tra máy đo pH", "Form pH Meter Test",
    [F("equip", "Tên thiết bị", { def: "pH kế" }), { k: "code", vi: "Mã thiết bị", type: "sel", options: ["C313901954", "C312886343", "C312886342"], req: true },
      { k: "area", vi: "Khu vực sử dụng", type: "sel", options: ["QA", "Line Lab", "Utility Lab"], req: true }],
    [DAY("Ngày thực hiện"), CLEAN(),
      N("p4", "pH: 4.01", "", { grp: "Checking" }), N("p7", "pH: 7.00", "", { grp: "Checking" }), N("p9", "pH: 9.21", "", { grp: "Checking" }),
      N("slope", "slope: 95-105%", "%", { grp: "Calibrate", lim: { min: 95, max: 105 } }), N("offset", "offset: ±0-20mV", "mV", { grp: "Calibrate", lim: { min: -20, max: 20 } }),
      OKNOT("cf", "Confirm", { grp: "Calibrate", req: true }), T("note", "Ghi chú", { w: 140 }), BY()],
    { maxRows: 47 }),
  equipForm("QA.F.162", "F162", "Biểu mẫu kiểm tra máy đo màu Agtron", "Form Agtron Color Meter Test",
    [F("equip", "Tên thiết bị", { def: "MÁY ĐO MÀU AGTRON" }), { k: "code", vi: "Mã thiết bị", type: "sel", options: ["26146678-U", "25416577-U", "25876278-U"], req: true },
      { k: "area", vi: "Khu vực sử dụng", type: "sel", options: ["QA", "Roasting Control", "Line Lab"], req: true }],
    [DAY("Thời gian thực hiện"), CLEAN(),
      OKNOT("red", "ĐĨA ĐỎ (55.6)", { grp: "Calibrate" }), OKNOT("black", "ĐĨA ĐEN (7.7)", { grp: "Calibrate" }), OKNOT("cf", "Confirm", { grp: "Calibrate", req: true }),
      ...STDREP("Mẫu STD (For ICP)"), OKNG("res", "Kết quả", { req: true }), T("note", "Ghi chú", { w: 140 }), BY()],
    { maxRows: 28 }),

  /* ============================================================ MICRO LAB ============================================================ */
  {
    code: "QA.F.033", short: "F033", version: 2, effective: "2023-08-01", active: true, group: MICRO,
    vi: "Báo cáo vi sinh thành phẩm", en: "Finished Goods Report",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    fieldsTitle: "Analytical information", fields: MICRO_INFO,
    // 29/11/2026: Sampling point = danh sach chon (tu dien Loai mau chuan); nut "Chon tu SAP" (sapPick): chon Batch + SSCC dau + buoc nhay -> dien Batch lot / SSCC cac mau
    // 06/12/2026: Code chay 1 2 3 · Sample Name (vd FD-400, tu dien tu app Mau luu) · Batch Code · SSCC / Time (nguoi dung nhap); CFU/g tu tinh tu Colonies counted
    // 06/12/2026 (2): bo Sampling point / Loai mau; them PO (truoc Batch Code) va Sampling date (= MFG mau luu); tieu chuan theo tien to Sample Name (FD/GC/RC = FGs, LQ = Liquid FGs)
    upgradeNote: "06/12/2026: Analytical information theo bố cục Excel (Report Date = Analysis Date + 5, mỗi môi trường 1 ô batch, xếp 2 cột); cột Code (1, 2, 3…), Sample Name, PO, Batch Code, SSCC / Time, Sampling date; bỏ Sampling point / Loại mẫu (tiêu chuẩn theo Sample Name: FD/GC/RC = FGs, LQ = Liquid FGs); CFU/g tự tính = Colonies counted × 10^dilution (0 → <10 / <100)",
    tables: [{ key: "rows", rowLabel: "Mẫu", noLabel: ["Code", "Code"], rows: 5, maxRows: 100, rep: 2, noteCol: "note",
      sapPick: { point: "point", lot: "lot", sscc: "sscc" },
      cols: [T("name", "Sample Name"), T("po", "PO"), T("lot", "Batch Code"), T("sscc", "SSCC / Time"),
        { k: "sdate", vi: "Sampling date", type: "date" },
        R(DIL("tpc_d", "Aerobic plate count", { def: ["-1", "-2"] })), R(COL("tpc_n", "Aerobic plate count")),
        R(CFU("tpc", "CFU/g", "CFU/g", { grp: "Aerobic plate count", auto: { n: "tpc_n", d: "tpc_d" }, limBy: { col: "name", pre: true, map: FG_MAP({ lt: 3000 }, { lt: 100 }) } })),
        DIL("ym_d", "Yeast & Molds", { def: "-1" }), COL("ym_n", "Yeast & Molds"),
        CFU("ym", "CFU/g", "CFU/g", { grp: "Yeast & Molds", auto: { n: "ym_n", d: "ym_d" }, limBy: { col: "name", pre: true, map: FG_MAP({ lt: 100 }, { lt: 100 }) } }),
        DIL("eb_d", "EB", { def: "-1" }), CFU("eb", "CFU/g", "CFU/g", { grp: "EB", limBy: { col: "name", pre: true, map: FG_MAP({ lt: 1 }, null) } }),
        PA("ecoli", "E.coli"), PA("coli", "Coliform"), T("note", "Remark / Action", { w: 140 })] }],
    footNote: ["Process: TPC < 10³ CFU/ml · Y&M abs/ml", "FGs: TPC < 3000 CFU/g · Y&M < 100 CFU/g · EB abs/g · E.coli abs/g · Coliform abs/g",
      "Liquid FGs: TPC < 100 CFU/ml · Y&M < 100 CFU/ml · E.coli abs/g · Coliform abs/g",
      "Aerobic plate count 30 ± 1°C / 72 ± 3h · Y&M DG18 25 ± 1°C / 5–7 ngày (Symphony 2.5–3 ngày) · EB 37 ± 1°C / 24 ± 2h · Coliform 37 ± 1°C / 21 ± 3h · E.coli 44 ± 1°C / 21 ± 3h"]
  },
  {
    code: "QA.F.054", short: "F054", version: 3, effective: "2026-01-09", active: true, group: MICRO,
    vi: "Phiếu pha môi trường", en: "Media Prepare Card Form",
    freq: { vi: "Mỗi lần pha", en: "Each preparation" }, kind: "grid", header: HEAD,
    tables: [{ key: "rows", rowLabel: "Mẻ pha", noLabel: ["Stt", "No."], rows: 3, maxRows: 60,
      cols: [{ k: "d", vi: "Date", type: "date", hint: "Ngày pha là ngày hôm nay", docDate: true },
        T("bno", "Batch number", { req: true, hint: "Số mẻ pha, chạy liên tục mỗi lần pha, mã hóa theo 6-000 với 6 là số cuối của năm hiện tại" }),
        T("media", "Name of Media", { req: true, hint: "Tên môi trường cần pha" }), T("brand", "Brand", { hint: "Ví dụ: Merck" }),
        T("lot", "Batch Lot", { hint: "Số lô của NSX trên chai" }), { k: "exp", vi: "Expire Date", type: "date", hint: "Mỗi loại môi trường có HSD sau khi pha, vd PCA, BPW, Symphony: 1 tháng từ ngày pha" },
        { k: "troom", vi: "Temp. Room", type: "sel", options: ["Tủ lạnh", "Nhiệt độ phòng"], hint: "Tủ lạnh hoặc nhiệt độ phòng" },
        N("powder", "Medium Powder", "g", { hint: "Tính theo thể tích cần pha; thông thường 1 chai môi trường là 500 g" }), N("vol", "Medium Volume", "ml"),
        N("dvol", "Dis. Volume", "ml", { hint: "Thể tích phân phối vào các vật chứa, vd 4000 ml BPW tương ứng 44 chai × 90 ml" }),
        N("ph", "pH after sterilization", "", { hint: "Theo từng loại môi trường" }),
        N("st", "Temp.", "°C", { grp: "Sterilization", def: "121" }), T("stt", "Time", { grp: "Sterilization", def: "15 phút" }),
        T("note", "Remarks", { w: 140 }), T("chk", "Check by")] }]
  },
  {
    code: "QA.F.059", short: "F059", version: 2, effective: "2026-11-04", effNote: EFF_NONE, active: true, group: MICRO,
    vi: "Kiểm tra vi sinh không khí", en: "Air Test",
    freq: { vi: "Start up / Shut down / Weekly / Monthly / Investigation", en: "Start up / Shut down / Weekly / Monthly / Investigation" }, kind: "grid", header: HEAD,
    fieldsTitle: "Thông tin lấy mẫu / môi trường",
    fields: [FREQ5(["Start up", "Shut down", "Weekly", "Monthly", "Investigation"]), F("sampler", "Sampler"), F("follow", "Followed by"),
      FD("sdate", "Sampling date"), FD("rdate", "Report day"), F("pca", "PCA batch"), F("dg18", "DG18 batch"), F("symph", "Symphony")],
    tables: [{ key: "rows", rowLabel: "Điểm", noLabel: ["No.", "No."], rows: 9, maxRows: 60, noteCol: "note",
      cols: [T("point", "Sampling point", { req: true, w: 160 }), T("batch", "Batch code"),
        CFU("tpc", "Aerobic plate count (Max 100 CFU / 15 min)", "CFU/15 min", { lim: { max: 100 } }),
        CFU("ym", "Yeast & Molds (Max 15 CFU / 15 min)", "CFU/15 min", { lim: { max: 15 } }), T("note", "Remark / Action", { w: 160 })] }],
    footNote: ["Aerobic plate count 30 ± 1°C / 72 ± 3h · Y&M DG18 25 ± 1°C / 5–7 ngày (Symphony 2.5–3 ngày)"]
  },
  {
    code: "QA.F.069", short: "F069", version: 2, effective: "2026-11-04", effNote: EFF_NONE, active: true, group: MICRO,
    vi: "Kiểm tra vi sinh bề mặt (Swab test)", en: "Swab Test",
    freq: { vi: "Theo kế hoạch kiểm", en: "As planned" }, kind: "grid", header: HEAD,
    fieldsTitle: "Thông tin phân tích / môi trường",
    fields: [{ k: "adate", vi: "Analysis Date", type: "date", docDate: true }, F("aby", "Analyzed by"), FD("sdate", "Sampling Date"), FD("rdate", "Report day"), F("sender", "Sender"),
      F("pca", "PCA batch"), F("acpf", "AC Petrifilm batch (if need)"), F("dg18", "DG18 batch"), F("symph", "Symphony"),
      F("vrbg", "VRBG"), F("gluc", "Glucose of Medium"), F("ebpf", "EB petrifilm (if need)"),
      F("lst", "LST kép"), F("bgbl", "BGBL"), F("ecb", "EC Broth"), F("vrbl", "VRBL"), F("ecpf", "EC Petrifilm batch (if need)"), F("bpw", "BPW Batch")],
    tables: [{ key: "rows", rowLabel: "Mẫu", noLabel: ["Stt", "No."], rows: 10, maxRows: 100,
      cols: [T("lab", "Lab code"), T("name", "Sample name", { req: true, w: 150 }), T("lot", "Time / Lot (if need)"), T("stype", "Type of sample"),
        DIL("tpc_d", "Aerobic plate count", { def: "-1" }), COL("tpc_n", "Aerobic plate count"), CFU("tpc", "CFU/g", "CFU/g", { grp: "Aerobic plate count" }),
        DIL("ym_d", "Yeast & Molds", { def: "-1" }), COL("ym_n", "Yeast & Molds"), CFU("ym", "CFU/g", "CFU/g", { grp: "Yeast & Molds" }),
        DIL("eb_d", "EB", { def: "-1" }), CFU("eb", "CFU/g", "CFU/g", { grp: "EB" }),
        PA("ecoli", "E.coli"), PA("coli", "Coliform"), T("note", "Remark / Action", { w: 140 })] }],
    footNote: ["Aerobic plate count 30 ± 1°C / 72 ± 3h · Y&M DG18 25 ± 1°C / 5–7 ngày (Symphony 2.5–3 ngày) · EB 37 ± 1°C / 24 ± 2h · Coliform 37 ± 1°C / 21 ± 3h · E.coli 44 ± 1°C / 21 ± 3h"]
  },
  {
    code: "QA.F.070", short: "F070", version: 1, effective: "2023-08-09", active: true, group: MICRO,
    vi: "Biên bản kiểm tra vi sinh – giám sát chất lượng nước", en: "Microbiological Examination Record – Quality Monitoring of Water",
    freq: { vi: "Start up / Shut down / Bi-Weekly / Weekly / Investigation", en: "Start up / Shut down / Bi-Weekly / Weekly / Investigation" }, kind: "grid", header: HEAD,
    fieldsTitle: "Thông tin phân tích / môi trường",
    fields: [{ k: "adate", vi: "Analysis Date", type: "date", docDate: true }, F("aby", "Analyzed by"), FREQ5(["Start up", "Shut down", "Bi-Weekly", "Weekly", "Investigation"]), FD("sdate", "Sampling Date"), FD("rdate", "Report day"),
      F("pca", "PCA Batch"), F("acpf", "AC Petrifilm (if need)"), F("cca", "CCA Batch"), F("bpw", "BPW 90 ml batch")],
    tables: [{ key: "rows", rowLabel: "Mẫu", noLabel: ["Stt", "No."], rows: 12, maxRows: 40, noteCol: "note",
      cols: [T("lab", "Lab code"), T("desc", "Sample Description", { req: true, w: 150 }), T("code", "Mã điểm"),
        { k: "spec", vi: "Nhóm chuẩn", type: "sel", options: ["City / Raw water", "ACF / RO / Before UV", "After UV", "Treated water", "RO tank (Milli-Q)"], req: true },
        DIL("d", "Culturable micro-organisms (TPC)", { def: "0" }), COL("n", "Culturable micro-organisms (TPC)"),
        CFU("tpc", "CFU/ml", "CFU/ml", { grp: "Culturable micro-organisms (TPC)",
          limBy: { col: "spec", map: { "ACF / RO / Before UV": { max: 200 }, "After UV": { max: 24 }, "Treated water": { max: 100 }, "RO tank (Milli-Q)": { max: 100 } } } }),
        CFU("coli", "Coliforms in 100 ml", "CFU/100ml", { limBy: { col: "spec", map: { "City / Raw water": { lt: 3 }, "ACF / RO / Before UV": { lt: 3 }, "After UV": { lt: 1 }, "Treated water": { lt: 1 }, "RO tank (Milli-Q)": { lt: 3 } } } }),
        CFU("ecoli", "E.Coli in 100 ml", "CFU/100ml", { lim: { lt: 1 } }), T("note", "Remarks", { w: 140 })],
      preset: [["W1", "City Water", "CT-01", "City / Raw water"], ["W2", "Raw Water", "RA-01", "City / Raw water"],
        ["W3", "Bồn lọc than line 1", "AC-01", "ACF / RO / Before UV"], ["W4", "Bồn lọc than line 2", "AC-02", "ACF / RO / Before UV"],
        ["W5", "Sau lọc RO line 1", "ARO-01", "ACF / RO / Before UV"], ["W6", "Sau lọc RO line 2", "ARO-02", "ACF / RO / Before UV"],
        ["W7", "Trước đèn UV line 1", "BUV-01", "ACF / RO / Before UV"], ["W8", "Trước đèn UV line 2", "BUV-02", "ACF / RO / Before UV"],
        ["W9", "Sau đèn UV line 1", "AUV-01", "After UV"], ["W10", "Sau đèn UV line 2", "AUV-02", "After UV"],
        ["W11", "Treated Water for Process", "TP-01", "Treated water"], ["W12", "RO tank", "ROT-01", "RO tank (Milli-Q)"]]
        .map(([lab, desc, code, spec]) => ({ lab, desc, code, spec })) }],
    footNote: ["Specification for Culturable micro-organisms: RO tank (Milli-Q), Treated water ≤ 100 CFU/ml · ACF water, RO water, before UV ≤ 200 CFU/ml · After UV ≤ 24 CFU/ml",
      "Coliform: City water, raw water, ACF water, RO water, before UV < 3 CFU/100ml · After UV, Treated water < 1 CFU/100ml",
      "E.coli: City water, raw water, ACF water, RO water, before UV < 1 CFU/100ml · After UV, Treated water < 1 CFU/100ml",
      "Culturable micro-organisms (Pouring) 30 ± 1°C / 72 ± 3h · Chromogenic coliform agar (Filtration) 36 ± 2°C / 21 ± 3h"]
  },
  {
    code: "QA.F.171", short: "F171", version: 1, effective: "2026-01-02", active: true, group: MICRO,
    vi: "Báo cáo vi sinh bán thành phẩm", en: "Micro For Semi-Finished Goods Report",
    freq: { vi: "Theo ca", en: "Each shift" }, kind: "grid", header: HEAD,
    fieldsTitle: "Analytical information", fields: MICRO_INFO,
    upgradeNote: "06/12/2026: Analytical information theo bố cục Excel (Report Date = Analysis Date + 5, mỗi môi trường 1 ô batch, xếp 2 cột); cột Code (1, 2, 3…), Sample Name, PO, Batch Code, SSCC / Time, Sampling date; CFU/g tự tính = Colonies counted × 10^dilution (0 → <10 / <100)",
    tables: [{ key: "rows", rowLabel: "Mẫu", noLabel: ["Code", "Code"], rows: 5, maxRows: 120, rep: 2,
      cols: [T("name", "Sample Name", { req: true }), T("po", "PO"), T("lot", "Batch Code"), T("time", "SSCC / Time"), { k: "sdate", vi: "Sampling date", type: "date", docDate: true },
        R(DIL("tpc_d", "Aerobic plate count", { def: ["-1", "-2"] })), R(COL("tpc_n", "Aerobic plate count")), R(CFU("tpc", "CFU/g", "CFU/g", { grp: "Aerobic plate count", auto: { n: "tpc_n", d: "tpc_d" }, })),
        R(DIL("ym_d", "Yeast & Molds", { def: ["-1", "-2"] })), R(COL("ym_n", "Yeast & Molds")), R(CFU("ym", "CFU/g", "CFU/g", { grp: "Yeast & Molds", auto: { n: "ym_n", d: "ym_d" }, })),
        PA("ecoli", "E.coli"), PA("coli", "Coliform"), T("note", "Remark / Action", { w: 140 })] }],
    footNote: ["Aerobic plate count 30 ± 1°C / 72 ± 3h · Y&M DG18 25 ± 1°C / 5–7 ngày (Symphony 2.5–3 ngày) · Coliform 37 ± 1°C / 21 ± 3h · E.coli 44 ± 1°C / 21 ± 3h"]
  },

  /* ============================================================ CHEM LAB bổ sung (QA_Form\CHEMLAB, 10/11/2026) ============================================================ */
  balance("QA.F.158", "F158", 2, "2026-04-24", "Biểu mẫu kiểm tra cân kỹ thuật – cân phân tích", "Form Technical Balance Checking",
    [F("equip", "Tên thiết bị", { def: "Cân kỹ thuật Sartorius" }),
      { k: "code", vi: "Mã thiết bị", type: "sel", options: ["0042708408", "0042708405", "0043304826", "0043304806", "0043401464", "0043306138"], req: true },
      { k: "area", vi: "Khu vực sử dụng", type: "sel", options: ["Chemlab - Main 1", "Chemlab - Main 2", "Line Lab 1", "Line Lab 2", "Foaming Control", "Chemlab - Main"], req: true },
      F("range", "Max / d", { def: "Max: 3200 g · d: 0.01 g" })],
    { group: CHEM, footNote: ["Mã thiết bị 0043306138 dùng ở Chemlab - Main (theo dòng ghi thêm trên bản Excel)."] }),
  {
    code: "QA.F.176", short: "F176", version: 1, effective: "2026-07-26", active: true, group: CHEM,
    vi: "Kiểm tra nước RO hằng ngày", en: "Daily Check RO Water", freq: MONTH, kind: "grid", header: HEAD,
    tables: [logTable([DAY("Date"), N("ph", "pH (Specification: 5.5 – 7.5)", "", { lim: { min: 5.5, max: 7.5 } }),
      N("cond", "Conductivity (Specification: < 2 µS/cm)", "µS/cm", { lim: { lt: 2 } }),
      { k: "app", vi: "Appearance (No sediment)", type: "sel", options: ["No sediment", "Sediment"], bad: ["Sediment"] }, T("note", "Note", { w: 160 }), BY("Checked by")], { rows: 10, maxRows: 40 })]
  },
  {
    code: "QA.F.177", short: "F177", version: 1, effective: "2026-07-26", active: true, group: CHEM,
    vi: "Kiểm tra nhiệt độ & độ ẩm phòng hằng ngày", en: "Daily Check Temperature & Humidity of Room", freq: MONTH, kind: "grid", header: HEAD,
    fieldsTop: true, fieldsTitle: "Thông tin thiết bị", fields: [F("equip", "Mã thiết bị", { def: "Testo-625" })],
    tables: [logTable([DAY("Date"), TIME, { k: "room", vi: "Phòng", type: "sel", options: ["General room", "Moisture room"], req: true },
      N("temp", "Temperature", "°C", { limBy: { col: "room", map: { "General room": { min: 17, max: 27 }, "Moisture room": { min: 19, max: 25 } } } }),
      N("hum", "Humidity", "%", { limBy: { col: "room", map: { "General room": { min: 40, max: 70 }, "Moisture room": { min: 40, max: 60 } } } }),
      T("note", "Remark", { w: 140 }), BY("Check by")], { rows: 10, maxRows: 70 })],
    footNote: ["General room: Temperature 22 ± 5 °C · Humidity 40 – 70 %", "Moisture room: Temperature 22 ± 3 °C · Humidity 40 – 60 %",
      "Bản giấy là 2 trang (General room / Moisture room); bản điện tử ghi chung 1 bảng, chọn Phòng ở từng dòng."]
  },

  /* ============================================================ LINE (QA_Form\LINE, 10/11/2026) ============================================================ */
  releaseForm("QA.F.152", "F152", 3, "Kiểm tra release rework", "Rework Instant Release Inspection", "Rework Freeze Dried Instant Coffee",
    [["", "Appearance", "OK/Not OK", "CP"], ["", "Moisture", "Max 4%", "CP"]], { noClient: true }),
  /* 29/11/2026: F142 / F151 / F143 theo DINH DANG MOI NHAT = sheet Powder / Liquid / Oil cua "MASTER DATA RELEASE INSPECTION 2026.xlsm" (chan trang Version 1):
     Specification co dinh + Weighing (CP; Oil M2) in san; spec theo ma hang (Color, Density, Acidity, TPC, Net content, Tare, Caffeine, L-Theanine) de trong
     -> tab Product Release dien theo CodeLink. F151 KHONG co o Client (nhu sheet Liquid). */
  releaseForm("QA.F.142", "F142", 1, "Kiểm tra release thành phẩm cà phê sấy lạnh", "FG Instant Coffee Release Inspection", "",
    [["C01", "Moisture", "Max 3.00%", "CP"], ["C02 / C03", "Color", "", "CP"], ["C04", "Free Flowing Density", "", "CP"], ["C05", "pH", "4.7 - 5.3", "CP"],
      ["C06", "Acidity", "", "CP"], ["C17", "Foreign matter", "Metallic particle: Max 10 units < 1.00mm; Max 1 unit > 1.0mm", "CP"],
      ["C09", "Particle size", "Fine below 0.5mm: max 1%", "CP"], ["C07", "Sediments", "Max 2", "CP"], ["C08 / C31", "Solubility", "Hot water: Absolute · Cold water: Absolute", "CP"],
      ["", "OTA", "Max 5 ppb", "CP"], ["", "Caffeine", "", "CP"], ["", "L-Theanine", "", "CP"],
      ["C22", "TPC", "", "CP"], ["C23", "E.coli", "Absent/g", "CP"], ["C24", "Coliforms", "Absent/g", "CP"], ["C25", "EB", "Max 10 CFU/g", "CP"], ["C26", "Yeast & Moulds", "Max 100 CFU/g", "CP"],
      ["C27 & C28", "Appearance, Taste & Aroma", "No major deviation from reference sample approved", "CP"],
      ["C32", "Appearance – Label (carton & pallet)", "Right information as PO & standard; Good Condition, Clear, Readable, Not easy to remove", "CP"],
      ["C33", "Appearance – Seal tight", "Seal, tight as standard; seal do not burst, wrinkle, bubble, or tear", "CP"],
      ["C34", "Appearance – Packing", "Arrange, tape box and wrap pallet as standard", "CP"],
      ["C35", "CCP/OPRP inspection review (Metal detector)", "Record about frequency, result, action comply with HACCP plan", "CP"],
      ["C36", "Net content – Average", "", "CP"], ["", "Net content – Number of Units < TU1", "0", "CP"], ["", "Net content – Tare value", "", "CP"],
      ["C37", "GMP, Hygiene Monitoring, Cleaning review", "Frequency, result, action comply with cleaning program, foreign body program, hygiene rule", "CP"]],
    { extra: { effNote: "Định dạng theo sheet Powder của MASTER DATA RELEASE INSPECTION 2026.xlsm (chân trang Version 1, không ghi ngày hiệu lực) — QA xác nhận ngày hiệu lực." } }),
  releaseForm("QA.F.151", "F151", 1, "Kiểm tra release thành phẩm cà phê chiết xuất", "FG Frozen Liquid Coffee Extract Release Inspection", "",
    [["", "Concentration", "48.0 - 53.0 Brix", "CP"], ["", "pH", "4.8 - 5.4", "CP"], ["", "Metallic particle", "Max 10 units < 1.00mm; Max 1 unit > 1.0mm", "CP"],
      ["", "Sediments", "Max Grade 2", "CP"], ["", "OTA", "Max 5.0 ppb", "CP"], ["", "TPC", "Max 3000 CFU/g", "CP"], ["", "Coliforms", "Absent/g", "CP"], ["", "Yeast & Moulds", "Max 100 CFU/g", "CP"],
      ["", "Taste & Aroma", "No major deviation from reference sample approved", "CP"],
      ["", "Appearance – Label (carton & pallet)", "Right information as PO & standard; Good Condition, Clear, Readable, Not easy to remove", "CP"],
      ["", "Appearance – Seal tight", "Can, cap not broken, arrange can and wrap pallet as standard", "CP"],
      ["", "Appearance – Packing", "Arrange, tape box and wrap pallet as standard", "CP"],
      ["", "CCP/OPRP inspection review (Filter)", "Record about frequency, result, action comply with HACCP plan", "CP"],
      ["", "Net content – Average", "", "CP"], ["", "Net content – Number of Units < TU1", "0", "CP"], ["", "Net content – Tare value", "", "CP"],
      ["", "GMP, Hygiene Monitoring, Cleaning review", "Frequency, result, action comply with cleaning program, foreign body program, hygiene rule", "CP"],
      ["", "Caffeine – chỉ sản phẩm Decaf / FDRD / 12D (khác: NA)", "Max 0.30%", "CP"]],
    { noClient: true, extra: { effNote: "Định dạng theo sheet Liquid của MASTER DATA RELEASE INSPECTION 2026.xlsm (chân trang Version 1, không ghi ngày hiệu lực; không có ô Client) — QA xác nhận ngày hiệu lực." } }),
  releaseForm("QA.F.143", "F143", 1, "Kiểm tra release dầu cà phê", "Coffee Oil Release Inspection", "",
    [["", "Sediments", "Less than 1%", "M2"], ["", "Moisture", "Max 1.5%", "M2"], ["", "Color", "Yellow to brownish as standard", "M2"],
      ["", "Odor", "Coffee oil has a strong, characteristic, aroma of roasted coffee", "M2"], ["", "Density", "0.92 - 1.2 g/cm3", "M2"],
      ["", "TPC", "Max 1000 CFU/ ml", "M2"], ["", "Y&M", "Max 100 CFU/ ml", "M2"], ["", "EB", "Max 10 CFU/ ml", "M2"], ["", "E.coli", "Absent/ ml", "M2"]],
    { noClient: true, extra: { effNote: "Định dạng theo sheet Oil của MASTER DATA RELEASE INSPECTION 2026.xlsm (chân trang Version 1, không ghi ngày hiệu lực) — QA xác nhận ngày hiệu lực." } }),
  {
    code: "QA.F.156", short: "F156", version: 3, effective: "2026-11-10", effNote: EFF_NONE, active: true, group: "line",
    vi: "Biểu mẫu đánh giá (cho dry rework)", en: "Evaluation Form (For Dry Rework)",
    freq: { vi: "Mỗi lần dry rework · mục 2: thùng đầu của 5 pallet sau dry mix (QMS) · PIC: QC / PRO", en: "Each dry rework · part 2: first box of 5 pallets after dry mix (QMS)" },
    kind: "grid", header: HEAD, anyTable: true, fieldsTop: true,
    fields: [{ k: "d", vi: "Date (lab scale)", type: "date", docDate: true }],
    tables: [
      { key: "rows", title: "1. LAB SCALE QUALITY RESULTS", rowLabel: "Mẫu", noLabel: ["Stt", "No."], rows: 4, maxRows: 20, rep: 2, noteCol: "note",
        repLabels: ["FD - NC", "FD - Discharge / STD"],
        cols: [{ k: "lbl", vi: "Name", type: "replabel" },
          R(T("batch", "Batch / MFG", { grp: "Sample quality before labscale" })), R(T("sscc", "SSCC", { grp: "Sample quality before labscale" })),
          R(N("m", "Moisture", "%", { grp: "Sample quality before labscale" })), R(N("d", "Density", "g/L", { grp: "Sample quality before labscale" })),
          R(N("c", "Color", "ACN", { grp: "Sample quality before labscale" })),
          R({ k: "dust", vi: "Dust", unit: "Y/N", type: "sel", options: ["Y", "N"], bad: ["Y"], grp: "Sample quality before labscale" }),
          R({ k: "sens", vi: "Sensory", unit: "IN/OUT", type: "sel", options: ["IN", "OUT"], bad: ["OUT"], grp: "Sample quality before labscale" }),
          N("ratio", "Ratio (% mix hàng NC)", "%", { grp: "Sample quality after labscale", lim: { min: 0, max: 100 } }),
          N("am", "Moisture", "%", { grp: "Sample quality after labscale" }), N("ad", "Density", "g/L", { grp: "Sample quality after labscale" }),
          N("ac", "Color", "ACN", { grp: "Sample quality after labscale" }),
          { k: "adust", vi: "Dust", unit: "Y/N", type: "sel", options: ["Y", "N"], bad: ["Y"], grp: "Sample quality after labscale" },
          { k: "asens", vi: "Sensory", unit: "IN/OUT", type: "sel", options: ["IN", "OUT"], bad: ["OUT"], grp: "Sample quality after labscale" },
          C("pd", "Density FGs (dự tính)", "g/L", "(d__1 + 2) * ratio / 100 + (d__2 + 2) * (1 - ratio / 100)",
            "= (Density NC + 2) × % mix + (Density Discharge + 2) × (100% − % mix)", { digits: 1 }),
          C("pm", "Moisture FGs (dự tính)", "%", "(m__1 + 0.2) * ratio / 100 + m__2 * (1 - ratio / 100)",
            "= (% ẩm NC + 0.2) × % mix + % ẩm Discharge × (100% − % mix)", { digits: 2 }),
          T("chk", "Check by"), NOTE] },
      { key: "mix", title: "2. TESTING QUALITY AFTER DRY MIXING FOR NON-CONFORMITY", rowLabel: "Dòng", noLabel: ["Stt", "No."], rows: 3, maxRows: 40, noteCol: "note",
        cols: [{ k: "d", vi: "Date", type: "date", unit: "dd/mm/yy", docDate: true },
          T("ncname", "Name (Name - Recipe)", { grp: "Non-conformity information" }), T("ncbatch", "Batch / MFG", { grp: "Non-conformity information" }),
          T("ncsscc", "SSCC", { grp: "Non-conformity information" }), T("defect", "Defect", { grp: "Non-conformity information" }),
          N("ratio", "Ratio", "%", { grp: "Non-conformity information" }),
          T("fgname", "Name (Name - Recipe)", { grp: "Quality of the finished product after drymixing" }), T("fgbatch", "Batch / MFG", { grp: "Quality of the finished product after drymixing" }),
          T("fgsscc", "SSCC", { grp: "Quality of the finished product after drymixing" }),
          N("m", "Moisture", "%", { grp: "Quality of the finished product after drymixing" }), N("dd", "Density", "g/L", { grp: "Quality of the finished product after drymixing" }),
          N("c", "Color", "ACN", { grp: "Quality of the finished product after drymixing" }),
          { k: "dust", vi: "Dust", unit: "Y/N", type: "sel", options: ["Y", "N"], bad: ["Y"], grp: "Quality of the finished product after drymixing" },
          { k: "sens", vi: "Sensory", unit: "IN/OUT", type: "sel", options: ["IN", "OUT"], bad: ["OUT"], grp: "Quality of the finished product after drymixing" },
          T("chk", "Check by"), NOTE] }],
    footNote: ["% mix hàng NC (for Density) = (238 − (Density Discharge + 2)) / (Density hàng NC − Density Discharge)",
      "% mix hàng NC (for Moisture) = (2.80 − 100 × % ẩm Discharge) / (% ẩm NC + 0.2 − % ẩm Discharge)  (chép nguyên văn bản Excel)",
      "Mục 1: dòng FD - NC và FD - Discharge / STD của cùng một lần labscale; Date của mục 1 ghi ở ô Date (lab scale) phía trên. Dust = Y hoặc Sensory = OUT tính là Không đạt (cần ghi chú)."],
    formulaNote: "Density / Moisture FGs dự tính lấy theo công thức ghi dưới bảng 1 của bản Excel (sheet RECIPE có công thức khác: % ảnh hưởng NC / Discharge) — QA xác nhận dùng công thức nào."
  },

  /* ============================================================ INCOME (QA_Form\INCOME, 10/11/2026) ============================================================ */
  balance("QA.INC.01", "IN01", 1, "2026-11-10", "Biểu mẫu kiểm tra cân kỹ thuật", "Technical Balance Checking",
    [F("equip", "Tên thiết bị", { req: true }), F("code", "Mã thiết bị", { req: true }), F("area", "Khu vực sử dụng"), F("max", "Max"), F("dv", "d")],
    { group: "income", effNote: INCOME_NOTE }),
  income("02", "Kiểm tra nhiệt độ & độ ẩm phòng hằng ngày", "Daily Check Temperature & Humidity of General Room", MONTH, {
    fieldsTop: true, fieldsTitle: "Thông tin thiết bị", fields: [F("equip", "Mã thiết bị")],
    tables: [logTable(roomCols({ lim: { min: 23, max: 27 } }, { lim: { min: 45, max: 55 } }), { rows: 10, maxRows: 70 })],
    footNote: ["Temperature 25 ± 2 °C · Humidity 45 – 55 %."] }),
  income("03", "Sử dụng hóa chất hằng ngày", "Using And Consumable Chemical Form", { vi: "Mỗi lần sử dụng", en: "Each use" }, {
    tables: [logTable([DAY("Date"), T("chem", "Chemical name", { req: true, w: 160 }), T("lot", "Lot number"), N("use", "Use", "g"), N("remain", "Remain", "g"),
      T("purpose", "Purpose", { w: 130 }), BY("Used by"), T("note", "Remark", { w: 130 })], { rows: 10, maxRows: 80, noteCol: null })] }),
  income("04", "Theo dõi nhiệt độ tủ đông", "Freezer Temperature Monitoring", MONTH, {
    fieldsTop: true, fieldsTitle: "Thông tin thiết bị", fields: [F("equip", "Thiết bị"),
      { k: "month", vi: "Month", type: "sel", options: Array.from({ length: 12 }, (_, i) => String(i + 1)), req: true, docMonth: "year" }, { k: "year", vi: "Year", type: "num", req: true }],
    tables: [{ key: "rows", rowLabel: "Ngày", noLabel: ["Stt", "No."], maxRows: 31,
      cols: [T("day", "Day", { docDay: true }), N("fz1", "Tủ đông 1 (số hiệu: 001)", "°C"), N("fz2", "Tủ đông 1 (số hiệu: 002)", "°C"),
        N("fr3", "Tủ lạnh 3 (số hiệu: 003)", "°C"), N("fr4", "Tủ lạnh 4 (số hiệu: 004)", "°C"), BY("Checked by")],
      preset: Array.from({ length: 31 }, (_, i) => ({ day: String(i + 1) })) }],
    footNote: ["Bản giấy không ghi tiêu chuẩn nhiệt độ tủ đông / tủ lạnh — QA cung cấp để app tự chấm Đạt / Không đạt.",
      "Cột 2 bản giấy ghi \"Tủ đông 1 (số hiệu: 002)\" — giữ nguyên, QA xác nhận tên tủ."] }),
  income("05", "Theo dõi độ cứng nước cảm quan (Phòng Sensory)", "Sensory Water Hardness Monitoring", { vi: "Mỗi lần điều chỉnh", en: "Each adjustment" }, {
    tables: [logTable([DAY(), N("h1", "Độ cứng nước sau điều chỉnh", ""), N("h2", "Độ cứng nước sau điều chỉnh (đã đun sôi)", ""),
      BY("Người thực hiện"), T("note", "Ghi chú", { w: 140 })], { rows: 10, maxRows: 60, noteCol: null })],
    footNote: ["Bản giấy không ghi đơn vị / tiêu chuẩn độ cứng — QA cung cấp để app tự chấm."] }),
  income("06", "Quản lý mẫu chuẩn thành phẩm (STD FGs)", "STD FGs Management", { vi: "Khi nhận / dùng mẫu chuẩn", en: "On receipt / use of STD" }, {
    tables: [{ key: "rows", rowLabel: "Mẫu chuẩn", noLabel: ["No", "No"], rows: 5, maxRows: 120,
      rules: [{ a: "used", b: "avail", why: "Used lớn hơn Available stock" }],
      cols: [T("desc", "Description name", { req: true, w: 130 }), N("roast", "Roasting", ""), N("aroma", "Level Aroma", ""),
        T("std", "STD Name", { req: true, w: 150 }), N("sl", "Product's SL", "month"), N("store", "Storage", "°C"),
        N("amount", "Amount", "kg"), N("avail", "Available stock", "kg"), N("used", "Used", "kg"),
        C("stock", "Stock current", "kg", "avail - used", "= Available stock − Used", { digits: 2 }),
        T("batch", "Batch (Ref No)"), { k: "mfg", vi: "MFG", type: "date", unit: "dd/mm/yy" }, T("note", "Remark", { w: 150 }),
        { k: "status", vi: "Status sample", type: "sel", options: ["new", "obsoleted", "hết mẫu"] }] }],
    footNote: ["Danh sách công thức (Recipes name INST / LDC, roasting color, level aroma) nằm ở sheet \"INSTANTA & LDC\" của file Excel gốc — app chưa nạp làm danh mục chọn."] })
];

const GROUPS = [
  { id: CHEM, vi: "CHEM LAB", en: "Chemical laboratory" },
  { id: MICRO, vi: "MICRO LAB", en: "Microbiology laboratory" },
  { id: "line", vi: "LINE", en: "Line lab · Release" },                  // 10/11/2026
  { id: "income", vi: "INCOME", en: "INCOME lab" }
];

for (const f of FORMS) f.noHead = true;                       // 12/11/2026: khong o Date / Shift dau phieu
for (const f of FORMS) if ((f.tables || []).some(x => x.cols.some(c => c.k === "po")) && f.group === CHEM) f.upgradeNote = "06/12/2026: thêm cột PO giữa Mô tả mẫu phân tích và Batch code; cột Batch code đổi thành SSCC / Batch Code (2 dòng)";
const byCode = new Map(FORMS.map(f => [f.code + "@" + f.version, f]));
module.exports = {
  FORMS, GROUPS,
  get: (code, version) => byCode.get(code + "@" + version) || null,
  active: code => FORMS.find(f => f.code === code && f.active) || null,
  SHIFTS: ["1", "2", "3", "HC"]
};
