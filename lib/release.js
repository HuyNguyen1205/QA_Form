/* PRODUCT RELEASE (28/11/2026) - so hoa file "MASTER DATA RELEASE INSPECTION 2026.xlsm":
   - MASTER DATA : moi batch 1 dong (Item, Name, Batch, PO, Qty, Recipe, MFG, EXP, Client, Remark + ket qua cac chi tieu) -> bang release_master
   - CodeLink    : tieu chuan theo ma hang (Color, Density, Acidity, TPC, Net content, Tare value)       -> bang release_specs
   - SAP + Input data + macro InputData_*: dan ket qua kiem SAP cua 1 batch -> ghi vao MASTER DATA       -> uploadSap()
   - Powder / Liquid / Oil : phieu release theo batch, tu cham OK / Not OK, goi y UD                      -> evaluate()
     = 3 bieu mau QA.F.142 / QA.F.151 / QA.F.143 da co trong app -> nut "Lap phieu" tao phieu dien san (duyet / ky / Excel nhu moi phieu). */
"use strict";

/* ---------- 3 loai san pham ---------- */
const TYPES = {
  powder: { id: "powder", vi: "Powder", title: "Freeze Dried Instant Coffee", form: "QA.F.142", weigh: "CP" },
  liquid: { id: "liquid", vi: "Liquid", title: "Frozen Liquid Coffee Extract", form: "QA.F.151", weigh: "CP" },
  oil: { id: "oil", vi: "Oil", title: "Arabica Coffee Oil", form: "QA.F.143", weigh: "M2" }
};
// Loai theo hau to batch (…F1 = Powder, …L1 = Liquid, …O1 / …OF1 = Oil), khong ro thi theo ten hang
function typeOf(batch, name) {
  const m = /\d([A-Z]+)\d*$/i.exec(String(batch || "").trim()), s = m ? m[1].toUpperCase() : "";
  if (s.startsWith("O")) return "oil";
  if (s.startsWith("L")) return "liquid";
  if (s.startsWith("F")) return "powder";
  const n = String(name || "").toLowerCase();
  return /oil/.test(n) ? "oil" : /liquid|extract/.test(n) ? "liquid" : "powder";
}

/* ---------- Cot MASTER DATA (chu cot Excel -> khoa) ---------- */
const HEAD_COLS = { A: "item", B: "name", C: "batch", D: "po", E: "qty", F: "recipe", G: "mfg", H: "exp", J: "client", K: "remark" };
const RES_COLS = { L: "sensory", M: "tpc", N: "ecoli", O: "coli", P: "eb", Q: "ym", R: "moist", S: "color", T: "dens", U: "ph", V: "acid", W: "fm",
  X: "hotsol", Y: "coldsol", Z: "sed", AA: "part", AB: "ota", AC: "net", AD: "label", AE: "seal", AF: "pack", AG: "ccp", AH: "qir", AI: "gmp",
  AJ: "conc", AK: "metal", AL: "caff", AM: "thea" };
const RES_LABEL = { sensory: "Sensory / Taste & Aroma", tpc: "TPC", ecoli: "E.coli", coli: "Coliforms", eb: "EB", ym: "Yeast & Moulds", moist: "Moisture",
  color: "Color", dens: "Density", ph: "pH", acid: "Acidity", fm: "Foreign matter", hotsol: "Hot solubility", coldsol: "Cold solubility", sed: "Sediments",
  part: "Particle size (<0.5 mm)", ota: "OTA", net: "Net content", label: "Label", seal: "Seal tight", pack: "Packing", ccp: "CCP/OPRP", qir: "Quality inspection review",
  gmp: "GMP, Hygiene review", conc: "Concentration", metal: "Metallic particle", caff: "Caffeine", thea: "L-Theanine", ocolor: "Color (oil)", oodor: "Odor (oil)",
  tu1: "Number of units < TU1", tare: "Tare value" };
const colIdx = L => [...L].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);

/* ---------- Doc gia tri / tieu chuan ---------- */
const S = v => (v === undefined || v === null ? "" : String(v).trim());
const has = v => S(v) !== "";
// so cua ket qua: "<10" -> 10 (nho hon gioi han), "Not Detected" / "ND" -> 0
function numOf(v) {
  const t = S(v).replace(",", ".");
  if (!t) return null;
  if (/^(not detect(ed)?|nd|n\.d\.?)$/i.test(t)) return 0;
  const m = /^[<≤]?\s*(-?\d+(\.\d+)?)/.exec(t);
  return m ? Number(m[1]) : null;
}
const nums = t => (S(t).replace(/,/g, ".").match(/-?\d+(\.\d+)?/g) || []).map(Number);
const rangeOf = t => { const n = nums(t); return n.length >= 2 ? [n[0], n[1]] : null; };      // "70 - 85 ACN"
const maxOf = t => { const n = nums(t); return n.length ? n[0] : null; };                        // "Max 3000 CFU/g"
const word = (v, w) => S(v).toLowerCase() === w.toLowerCase();
// danh gia: tra "OK" | "Not OK" | "NA" | null (chua co ket qua / chua co tieu chuan)
const EV = {
  le: lim => v => (lim === null || numOf(v) === null ? null : numOf(v) <= lim ? "OK" : "Not OK"),
  lt: lim => v => (lim === null || numOf(v) === null ? null : numOf(v) < lim ? "OK" : "Not OK"),
  ge: lim => v => (lim === null || numOf(v) === null ? null : numOf(v) >= lim ? "OK" : "Not OK"),
  between: r => v => (!r || numOf(v) === null ? null : numOf(v) >= r[0] && numOf(v) <= r[1] ? "OK" : "Not OK"),
  is: w => v => (!has(v) ? null : word(v, w) ? "OK" : "Not OK")
};

/* ---------- Chi tieu cua tung loai (thu tu + ten = dong chi tieu co san cua phieu F142 / F151 / F143) ----------
   key: khoa ket qua; spec(m, sp): chu tieu chuan (m = batch, sp = CodeLink cua ma hang); ev(spec, m): ham danh gia; show(r): chu ket qua hien thi */
const TXT = {
  fm: "Metallic particle: Max 10 units < 1.00mm; Max 1 unit > 1.0mm",
  sens: "No major deviation from reference sample approved",
  label: "Right information as PO & standard; Good Condition, Clear, Readable, Not easy to remove",
  seal: "Seal, tight as standard; seal do not burst, wrinkle, bubble, or tear",
  pack: "Arrange, tape box and wrap pallet as standard",
  ccp: "Record about frequency, result, action comply with HACCP plan",
  gmp: "Frequency, result, action comply with cleaning program, foreign body program, hygiene rule"
};
const caffSpecPowder = m => (/FDRD|decaf/i.test(m.name) ? "Max 0.3%" : /CT/.test(m.name) ? "8.0 - 11.0%" : "NA");
const theaSpec = m => (/CT|CCT/.test(m.name) ? "Max 4.0%" : "NA");
const naOr = f => (spec, m, v) => (spec === "NA" ? "NA" : !has(v) || numOf(v) === 0 ? (spec === "NA" ? "NA" : null) : f(spec)(v));
const OK = k => ({ key: k, ev: () => EV.is("OK") });
const CHARS = {
  powder: [
    { code: "C01", char: "Moisture", key: "moist", spec: () => "Max 3.00%", ev: s => EV.le(maxOf(s)) },
    { code: "C02 / C03", char: "Color", key: "color", spec: (m, sp) => S(sp.color), ev: s => EV.between(rangeOf(s)) },
    { code: "C04", char: "Free Flowing Density", key: "dens", spec: (m, sp) => S(sp.density), ev: s => EV.between(rangeOf(s)) },
    { code: "C05", char: "pH", key: "ph", spec: () => "4.7 - 5.3", ev: s => EV.between(rangeOf(s)) },
    { code: "C06", char: "Acidity", key: "acid", spec: (m, sp) => S(sp.acidity), ev: s => EV.between(rangeOf(s)) },
    { code: "C17", char: "Foreign matter", key: "fm", spec: () => TXT.fm, ev: () => EV.is("Absent") },
    { code: "C09", char: "Particle size", key: "part", spec: () => "Fine below 0.5mm: max 1%", ev: () => EV.le(1) },
    { code: "C07", char: "Sediments", key: "sed", spec: () => "Max 2", ev: () => EV.le(2) },
    { code: "C08 / C31", char: "Solubility", key: "sol", spec: () => "Hot water: Absolute · Cold water: Absolute",
      val: r => (has(r.hotsol) || has(r.coldsol) ? "Hot: " + (S(r.hotsol) || "–") + " · Cold: " + (S(r.coldsol) || "–") : ""),
      ev: () => (v, r) => (!has(r.hotsol) || !has(r.coldsol) ? null : word(r.hotsol, "Absolute") && word(r.coldsol, "Absolute") ? "OK" : "Not OK") },
    { code: "", char: "OTA", key: "ota", spec: () => "Max 5 ppb", ev: () => EV.le(5) },
    { code: "", char: "Caffeine", key: "caff", spec: m => caffSpecPowder(m), ev: (s, m) => (s === "NA" ? () => "NA" : (v => (!has(v) ? null : /^Max/.test(s) ? EV.le(maxOf(s))(v) : EV.between(rangeOf(s))(v)))) },
    { code: "", char: "L-Theanine", key: "thea", spec: m => theaSpec(m), ev: s => (s === "NA" ? () => "NA" : EV.le(maxOf(s))) },
    { code: "C22", char: "TPC", key: "tpc", spec: (m, sp) => S(sp.tpc) || "Max 3000 CFU/g", ev: s => EV.le(maxOf(s)) },
    { code: "C23", char: "E.coli", key: "ecoli", spec: () => "Absent/g", ev: () => EV.is("Absent") },
    { code: "C24", char: "Coliforms", key: "coli", spec: () => "Absent/g", ev: () => EV.is("Absent") },
    { code: "C25", char: "EB", key: "eb", spec: () => "Max 10 CFU/g", ev: () => EV.le(10) },
    { code: "C26", char: "Yeast & Moulds", key: "ym", spec: () => "Max 100 CFU/g", ev: () => EV.le(100) },
    Object.assign({ code: "C27 & C28", char: "Appearance, Taste & Aroma", spec: () => TXT.sens }, OK("sensory")),
    Object.assign({ code: "C32", char: "Appearance – Label (carton & pallet)", spec: () => TXT.label }, OK("label")),
    Object.assign({ code: "C33", char: "Appearance – Seal tight", spec: () => TXT.seal }, OK("seal")),
    Object.assign({ code: "C34", char: "Appearance – Packing", spec: () => TXT.pack }, OK("pack")),
    Object.assign({ code: "C35", char: "CCP/OPRP inspection review (Metal detector)", spec: () => TXT.ccp }, OK("ccp")),
    { code: "C36", char: "Net content – Average", key: "net", spec: (m, sp) => S(sp.net), ev: s => EV.ge(maxOf(s)) },
    { code: "", char: "Net content – Number of Units < TU1", key: "tu1", spec: () => "0", def: "0", ev: () => EV.le(0) },
    { code: "", char: "Net content – Tare value", key: "tare", spec: (m, sp) => S(sp.tare), def: "OK", ev: () => EV.is("OK") },
    Object.assign({ code: "C37", char: "GMP, Hygiene Monitoring, Cleaning review", spec: () => TXT.gmp }, OK("gmp"))
  ],
  liquid: [
    { char: "Concentration", key: "conc", spec: () => "48.0 - 53.0 Brix", ev: s => EV.between(rangeOf(s)) },
    { char: "pH", key: "ph", spec: () => "4.8 - 5.4", ev: s => EV.between(rangeOf(s)) },
    { char: "Metallic particle", key: "metal", spec: () => "Max 10 units < 1.00mm; Max 1 unit > 1.0mm", ev: () => EV.is("Absent") },
    { char: "Sediments", key: "sed", spec: () => "Max Grade 2", ev: () => EV.le(2) },
    { char: "OTA", key: "ota", spec: () => "Max 5.0 ppb", ev: () => EV.le(5) },
    { char: "TPC", key: "tpc", spec: (m, sp) => (/1500/.test(S(sp.tpc)) ? "Max 1500 CFU/g" : "Max 3000 CFU/g"), ev: s => EV.le(maxOf(s)) },
    { char: "Coliforms", key: "coli", spec: () => "Absent/g", ev: () => EV.is("Absent") },
    { char: "Yeast & Moulds", key: "ym", spec: () => "Max 100 CFU/g", ev: () => EV.le(100) },
    Object.assign({ char: "Taste & Aroma", spec: () => TXT.sens }, OK("sensory")),
    Object.assign({ char: "Appearance – Label (carton & pallet)", spec: () => TXT.label }, OK("label")),
    Object.assign({ char: "Appearance – Seal tight", spec: () => "Can, cap not broken, arrange can and wrap pallet as standard" }, OK("seal")),
    Object.assign({ char: "Appearance – Packing", spec: () => TXT.pack }, OK("pack")),
    Object.assign({ char: "CCP/OPRP inspection review (Filter)", spec: () => TXT.ccp }, OK("ccp")),
    { char: "Net content – Average", key: "net", spec: (m, sp) => S(sp.net), ev: s => EV.ge(maxOf(s)) },
    { char: "Net content – Number of Units < TU1", key: "tu1", spec: () => "0", def: "0", ev: () => EV.le(0) },
    { char: "Net content – Tare value", key: "tare", spec: (m, sp) => S(sp.tare), def: "OK", ev: () => EV.is("OK") },
    Object.assign({ char: "GMP, Hygiene Monitoring, Cleaning review", spec: () => TXT.gmp }, OK("gmp")),
    { char: "Caffeine – chỉ sản phẩm Decaf / FDRD / 12D (khác: NA)", key: "caff", spec: m => (/FDRD|decaf|12D/i.test(m.name) ? "Max 0.30%" : "NA"),
      ev: s => (s === "NA" ? () => "NA" : EV.le(0.3)) }
  ],
  oil: [
    { char: "Sediments", key: "sed", spec: () => "Less than 1%", ev: () => EV.lt(1) },
    { char: "Moisture", key: "moist", spec: () => "Max 1.5%", ev: () => EV.le(1.5) },
    Object.assign({ char: "Color", spec: () => "Yellow to brownish as standard" }, OK("ocolor")),
    Object.assign({ char: "Odor", spec: () => "Coffee oil has a strong, characteristic, aroma of roasted coffee" }, OK("oodor")),
    { char: "Density", key: "dens", spec: () => "0.92 - 1.2 g/cm3", ev: s => EV.between(rangeOf(s)) },
    { char: "TPC", key: "tpc", spec: () => "Max 1000 CFU/ ml", ev: () => EV.le(1000) },
    { char: "Y&M", key: "ym", spec: () => "Max 100 CFU/ ml", ev: () => EV.le(100) },
    { char: "EB", key: "eb", spec: () => "Max 10 CFU/ ml", ev: () => EV.le(10) },
    { char: "E.coli", key: "ecoli", spec: () => "Absent/ ml", ev: () => EV.is("Absent") }
  ]
};
// Khoa ket qua nhap duoc cua tung loai (sua tay tren man hinh)
const INPUT_KEYS = {
  powder: ["moist", "color", "dens", "ph", "acid", "fm", "part", "sed", "hotsol", "coldsol", "ota", "caff", "thea", "tpc", "ecoli", "coli", "eb", "ym", "sensory", "label", "seal", "pack", "ccp", "qir", "net", "tu1", "tare", "gmp"],
  liquid: ["conc", "ph", "metal", "sed", "ota", "tpc", "coli", "ym", "sensory", "label", "seal", "pack", "ccp", "qir", "net", "tu1", "tare", "gmp", "caff", "dens", "acid"],
  oil: ["sed", "moist", "ocolor", "oodor", "dens", "tpc", "ym", "eb", "ecoli"]
};
const CHOICES = { fm: ["Absent", "Present"], metal: ["Absent", "Present"], ecoli: ["Absent", "Present"], coli: ["Absent", "Present"], hotsol: ["Absolute", "Nosolute"],
  coldsol: ["Absolute", "Nosolute"], sensory: ["OK", "Not OK"], label: ["OK", "Not OK"], seal: ["OK", "Not OK"], pack: ["OK", "Not OK"], ccp: ["OK", "Not OK"],
  qir: ["OK", "Not OK"], gmp: ["OK", "Not OK"], tare: ["OK", "Not OK"], ocolor: ["OK", "Not OK"], oodor: ["OK", "Not OK"] };

/* ---------- Danh gia 1 batch ---------- */
function evaluate(m, sp) {
  const type = m.ptype || typeOf(m.batch, m.name), r = Object.assign({}, m.res || {});
  const rows = CHARS[type].map(c => {
    const spec = c.spec(m, sp || {});
    let v = c.val ? c.val(r) : r[c.key];
    if (!has(v) && c.def !== undefined) v = c.def;
    const f = c.ev(spec, m);
    let ev = spec === "" && !c.val ? null : f(v, r);
    return { code: c.code || "", char: c.char, key: c.key, spec: spec || (c.val ? spec : "(chưa có tiêu chuẩn CodeLink)"), weigh: TYPES[type].weigh,
      res: S(v), eval: ev, missingSpec: spec === "" };
  });
  const bad = rows.filter(x => x.eval === "Not OK"), miss = rows.filter(x => x.eval === null);
  const status = bad.length ? "ng" : miss.length ? "missing" : "ok";
  return { type, rows, bad: bad.length, missing: miss.length, status,
    suggest: status === "ok" ? "UD-001 – Pass Unrestricted" : status === "ng" ? "UD-002 – Exceptional Release / Block (QA quyết định)" : "" };
}

/* ---------- Ket qua SAP (dan tu SAP / file Excel theo mau sheet SAP) ----------
   Moi dong: Characteristic Name | Operator | Value Type (QN/QL) | Min | Max | Actual (Boolean) | Actual (Number) | Result | ...
   QN: lay Actual (Number). QL: lay Actual (Boolean) / Result (OK / NOT OK); trong ca hai thi theo cach file Excel (0 / trong = dat). */
const norm = s => S(s).toLowerCase().replace(/\s+/g, " ").replace(/[’']/g, "");
const MAP = {
  powder: [["moisture", "moist", "num"], ["ph", "ph", "num"], ["free flowing density", "dens", "num"], ["color", "color", "num"], ["sediments", "sed", "num"],
    ["hot solubility", "hotsol", "sol"], ["cold solubility", "coldsol", "sol"], ["foreign matter", "fm", "absent"], ["ota", "ota", "ota"],
    ["granulometry: fine below 0.5mm", "part", "num"], ["powder appearance, taste & aroma", "sensory", "ok"], ["tpc", "tpc", "micro"], ["coliforms", "coli", "absent"],
    ["yeast & moulds", "ym", "micro"], ["acidity", "acid", "num"], ["enterobacteria", "eb", "micro"], ["e.coli", "ecoli", "absent"],
    ["batch code printing, seal tight, label", ["label", "seal", "pack"], "ok"], ["ccp/oprp inspection review", "ccp", "ok"], ["quality inspection review", "qir", "ok"],
    ["gmp, hygiene monitoring, cleaning review", "gmp", "ok"], ["net content average", "net", "num"], ["caffeine", "caff", "num"], ["caffein", "caff", "num"], ["l-theanine", "thea", "num"]],
  liquid: [["brix", "conc", "num"], ["ph", "ph", "num"], ["foreign matter (<1.00mm)", "metal", "absent"], ["foreign matter (>1.00mm)", "metal", "absent"],
    ["sediments", "sed", "num"], ["taste & aroma", "sensory", "ok"], ["ota", "ota", "ota"], ["caffein", "caff", "num"], ["caffeine", "caff", "num"], ["tpc", "tpc", "micro"],
    ["coliforms", "coli", "absent"], ["yeast & moulds", "ym", "micro"], ["ccp/oprp inspection review", "ccp", "ok"],
    ["quality inspection review", ["qir", "label", "seal", "pack"], "ok"], ["gmp, hygiene monitoring, cleaning review", "gmp", "ok"],
    ["net content average", "net", "num"], ["density (liquid)", "dens", "num"], ["acidity", "acid", "num"]],
  oil: [["sediments", "sed", "num"], ["moisture", "moist", "num"], ["color", "ocolor", "ok"], ["odor", "oodor", "ok"], ["density", "dens", "num"],
    ["tpc", "tpc", "micro"], ["y&m", "ym", "micro"], ["eb", "eb", "micro"], ["ecoli", "ecoli", "absent"], ["e.coli", "ecoli", "absent"]]
};
function qlGood(row) {             // true = dat, false = khong dat, null = khong ro
  const b = S(row.bool) || S(row.result);
  if (b) return /^ok$/i.test(b) ? true : /not ?ok|nok|ng|reject/i.test(b) ? false : null;
  const n = numOf(row.num);
  return n === null || n === 0;                                   // file Excel: o trong / 0 = dat
}
function sapValue(kind, row) {
  const ql = /^ql$/i.test(S(row.vtype)) || (!has(row.num) && (has(row.bool) || has(row.result)));
  if (kind === "num") { const n = numOf(row.num); return n === null ? null : String(n); }
  if (kind === "micro") { if (ql) { const g = qlGood(row); return g === null ? null : g ? "<10" : "Not OK"; } const n = numOf(row.num); return n === null ? null : n === 0 ? "<10" : String(n); }
  if (kind === "ota") { if (ql) { const g = qlGood(row); return g === null ? null : g ? "Not Detected" : "Detected"; } const n = numOf(row.num); return n === null ? null : n === 0 ? "Not Detected" : String(n); }
  const g = qlGood(row);
  if (g === null) return null;
  return kind === "absent" ? (g ? "Absent" : "Present") : kind === "sol" ? (g ? "Absolute" : "Nosolute") : (g ? "OK" : "Not OK");
}
// Doc cac khoi "Characteristic Name" trong bang (mang dong x cot). Tra ve [{title, rows:[{name, vtype, bool, num, result}]}]
function sapBlocks(grid) {
  const out = [];
  grid.forEach((row, ri) => row.forEach((cell, ci) => {
    if (norm(cell) !== "characteristic name") return;
    const hdr = row.map(norm), find = (re, from) => { for (let k = from; k < Math.min(row.length, from + 16); k++) if (re.test(hdr[k])) return k; return -1; };
    const iv = find(/^value type/, ci), ib = find(/^actual \(boolean\)/, ci), inu = find(/^actual \(number\)/, ci), ir = find(/^result$/, ci);
    let title = ""; for (let up = ri - 1; up >= 0 && up >= ri - 3 && !title; up--) title = S((grid[up] || [])[ci]);
    const rows = [];
    for (let r = ri + 1; r < grid.length; r++) {
      const nm = S((grid[r] || [])[ci]); if (!nm) { if (rows.length) break; continue; }
      if (norm(nm) === "characteristic name") break;
      const g = k => (k < 0 ? "" : S((grid[r] || [])[k]));
      rows.push({ name: nm, vtype: g(iv), bool: g(ib), num: g(inu), result: g(ir) });
    }
    out.push({ title, rows });
  }));
  return out;
}
const blockType = t => (/oil/i.test(t) ? "oil" : /liquid|extract/i.test(t) ? "liquid" : /instant|powder|freeze/i.test(t) ? "powder" : null);
// Ap ket qua SAP vao res cua batch: tra { res, applied:[{name, key, value}], unknown:[name], skipped:[name] }
function applySap(type, rows, res0) {
  const res = Object.assign({}, res0 || {}), applied = [], unknown = [], skipped = [];
  const mp = MAP[type];
  for (const row of rows) {
    const hit = mp.find(x => x[0] === norm(row.name));
    if (!hit) { unknown.push(row.name); continue; }
    const v = sapValue(hit[2], row);
    if (v === null) { skipped.push(row.name); continue; }
    const keys = Array.isArray(hit[1]) ? hit[1] : [hit[1]];
    for (const k of keys) {
      if (k === "metal" && res.metal === "Present" && applied.some(a => a.key === "metal")) continue;    // 2 dong Foreign matter: co 1 dong Present la Present
      res[k] = v; applied.push({ name: row.name, key: k, value: v });
    }
  }
  if (type === "oil" && !has(res.sensory) && has(res.ocolor)) res.sensory = res.ocolor;
  return { res, applied, unknown, skipped };
}
// Dan van ban (copy tu SAP / Excel): tach dong theo xuong dong, cot theo Tab
const gridOfText = txt => S(txt).split(/\r?\n/).map(l => l.split("\t"));

/* ---------- Doc file Excel MASTER DATA RELEASE (.xlsm / .xlsx) ---------- */
const cellText = v => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") { if (v.result !== undefined) return cellText(v.result); if (v.text !== undefined) return S(v.text); if (v.richText) return v.richText.map(x => x.text).join(""); if (v.error) return ""; return ""; }
  return S(v);
};
async function loadBook(buf) {                // bo phan hinh ve (exceljs loi voi file co drawing / comment) roi doc
  const ExcelJS = require("exceljs");
  let data = buf;
  try {
    const JSZip = require("jszip"), zip = await JSZip.loadAsync(buf);
    let changed = false;
    for (const n of Object.keys(zip.files)) if (/^xl\/worksheets\/sheet\d+\.xml$/.test(n)) {
      const x = await zip.file(n).async("string"), y = x.replace(/<(drawing|legacyDrawing|legacyDrawingHF) [^>]*\/>/g, "");
      if (y !== x) { zip.file(n, y); changed = true; }
    }
    if (changed) data = await zip.generateAsync({ type: "nodebuffer" });
  } catch (e) { /* khong co jszip: doc nguyen file */ }
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(data);
  return wb;
}
const sheetGrid = (ws, maxCols) => { const g = []; ws.eachRow({ includeEmpty: true }, (row, i) => { const a = []; for (let c = 1; c <= (maxCols || ws.columnCount); c++) a.push(cellText(row.getCell(c).value)); g[i - 1] = a; }); return g.map(r => r || []); };
const isoDate = t => { t = S(t); if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10); const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t); return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : null; };
function readMaster(wb) {
  const ws = wb.worksheets.find(w => /^master data$/i.test(w.name.trim()));
  if (!ws) return null;
  const g = sheetGrid(ws, 39), hi = g.findIndex(r => norm(r[0]) === "item" && norm(r[2]) === "batch");
  if (hi < 0) throw new Error("Sheet MASTER DATA không có dòng tiêu đề Item / Name / Batch.");
  const out = [];
  for (let i = hi + 1; i < g.length; i++) {
    const r = g[i], get = L => S(r[colIdx(L) - 1]);
    if (!get("C")) continue;
    const m = { res: {} };
    for (const [L, k] of Object.entries(HEAD_COLS)) m[k] = get(L);
    for (const [L, k] of Object.entries(RES_COLS)) { const v = get(L); if (v !== "") m.res[k] = v; }
    for (const k of ["caff", "thea"]) if (m.res[k] === "0") delete m.res[k];      // 0 = khong do (NA)
    m.mfg = isoDate(m.mfg); m.exp = isoDate(m.exp); m.qty = numOf(m.qty);
    if (m.mfg && !m.exp) { const d = new Date(m.mfg + "T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + 24); m.exp = d.toISOString().slice(0, 10); }   // =EDATE(MFG, 24) nhu file goc
    m.ptype = typeOf(m.batch, m.name);
    if (m.ptype === "oil" && has(m.res.sensory)) { m.res.ocolor = m.res.sensory; m.res.oodor = m.res.sensory; }
    out.push(m);
  }
  return out;
}
function readSpecs(wb) {
  const ws = wb.worksheets.find(w => /^codelink$/i.test(w.name.trim()));
  if (!ws) return null;
  const g = sheetGrid(ws, 9), hi = g.findIndex(r => norm(r[0]) === "item" && norm(r[1]) === "name");
  if (hi < 0) throw new Error("Sheet CodeLink không có dòng tiêu đề Item / Name.");
  const z = v => (S(v) === "0" ? "" : S(v));
  return g.slice(hi + 1).filter(r => S(r[0])).map(r => ({ item: S(r[0]), name: S(r[1]), recipe: z(r[2]), color: z(r[3]), density: z(r[4]), acidity: z(r[5]),
    tpc: z(r[6]), net: z(r[7]), tare: z(r[8]) }));
}
// File ket qua SAP (.xlsx): moi sheet co khoi "Characteristic Name"
async function readSapFile(buf) {
  const wb = await loadBook(buf), blocks = [];
  for (const ws of wb.worksheets) for (const b of sapBlocks(sheetGrid(ws, Math.min(60, ws.columnCount)))) blocks.push(Object.assign({ sheet: ws.name }, b));
  return blocks;
}

/* ---------- File mau / xuat MASTER DATA (29/11/2026): dung bo cuc file goc de "Nap file MASTER DATA" doc lai duoc ----------
   Sheet "MASTER DATA": dong 1 tieu de, dong 2 so cot, dong 3 ten cot A..AM (nhu file goc), du lieu tu dong 4.
   Sheet "CodeLink": dong 1 so cot, dong 2 tieu de, dong 3 Item..Tare value. Sheet "Huong dan" o dau. */
const MASTER_HEAD = ["Item", "Name", "Batch", "PO", "Quantity", "Recipe", "MFG", "EXP", "Status", "Client", "Remark", "Sensory", "TPC", "E.coli", "Coliforms", "EB", "YM",
  "Moisture", "Color", " Density ", "pH", "Acidity", "Foreign matter", "Hot solubility", "Cold solubility", "Sediments", "Particle size\nBottom <0.5 mm (%)", "OTA",
  "Net Content", "Label", "Seal tight", "Packing", "CCP/OPRP", "Quality inspection review", "GMP, Hygiene Monitoring review", "Concentration", "Metallic particle", "Caffeine", "L-Theanine"];
const SPEC_HEAD = ["Item", "Name", "Recipe", "Color", "Density", "Acidity", "TPC", "Net content", "Tare value"];
const colL = n => { let s = ""; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
function templateBook(ExcelJS, data) {
  data = data || {};
  const wb = new ExcelJS.Workbook(), thin = { style: "thin", color: { argb: "FFBFBFBF" } }, BOX = { top: thin, left: thin, bottom: thin, right: thin };
  const HEAD = { font: { bold: true, color: { argb: "FFFFFFFF" } }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E79" } }, alignment: { vertical: "middle", horizontal: "center", wrapText: true }, border: BOX };
  const RES = { font: { bold: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFDDEBF7" } }, alignment: { vertical: "middle", horizontal: "center", wrapText: true }, border: BOX };
  const dt = v => (v ? new Date(String(v).slice(0, 10) + "T00:00:00Z") : null);
  // Huong dan
  const g = wb.addWorksheet("Hướng dẫn");
  g.getColumn(1).width = 26; g.getColumn(2).width = 110;
  const gl = [["MẪU NẠP MASTER DATA RELEASE — QA Form · tab Product Release", ""], ["", ""],
    ["Cách dùng", "Điền sheet MASTER DATA (mỗi batch 1 dòng, từ dòng 4) và / hoặc CodeLink (mỗi mã hàng 1 dòng, từ dòng 4) → lưu .xlsx → Product Release → Nạp file MASTER DATA."],
    ["Không sửa", "Tên sheet, dòng 1–3 (tiêu đề, số cột, tên cột). Có thể xóa sheet không dùng (vd chỉ nạp CodeLink)."],
    ["Khóa", "Batch + Item. Nạp lại cùng Batch + Item = CẬP NHẬT (ô trống trong file KHÔNG xóa giá trị đang có)."],
    ["Loại sản phẩm", "Theo hậu tố Batch: …F1 = Powder · …L1 = Liquid · …O1 / …OF1 = Oil."],
    ["Ngày (MFG, EXP)", "Kiểu ngày Excel hoặc chữ dd/mm/yyyy. EXP để trống thì app tự tính = MFG + 24 tháng (như công thức EDATE của file gốc)."],
    ["Kết quả (cột L → AM)", "Số: Moisture, Color, Density, pH, Acidity, Sediments, Particle size, Net Content, Concentration, Caffeine, L-Theanine (Caffeine / L-Theanine = 0 hoặc trống: NA)."],
    ["", "Vi sinh: số hoặc <10 (TPC, EB, YM) · E.coli / Coliforms / Foreign matter / Metallic particle: Absent / Present · Hot / Cold solubility: Absolute / Nosolute."],
    ["", "Sensory, Label, Seal tight, Packing, CCP/OPRP, Quality inspection review, GMP: OK / Not OK · OTA: Not Detected hoặc số (ppb). Oil: Sensory = Color & Odor."],
    ["Cột Status (I)", "Bỏ qua (app tự tính trạng thái)."],
    ["CodeLink", "Tiêu chuẩn theo mã hàng, ghi như file gốc: Color \"70 - 85 ACN\", Density \"220 - 240 g/l\", Acidity \"3.5 - 4.5 ml 0.1N NaOH\", TPC \"Max 3000 CFU/g\", Net content \"Min 25.00kg\", Tare value \"-2.04 - 2.14 kg\"."],
    ["Ví dụ 1 dòng MASTER DATA", "11000183 | Freeze Dried Instant Coffee Prima 17 RFA | 63200133F1 | 712600133 | 18000 | 352 | 16/11/2026 | 16/11/2028 | | 35x - 7.IPL.F.03000.3.0 | | OK | 200 | Absent | Absent | <10 | <10 | 2.95 | 78.5 | 228 | 5.02 | 3.91 | Absent | Absolute | Absolute | 1 | 0.05 | Not Detected | 25.01 | OK | OK | OK | OK | OK | OK"]];
  gl.forEach((r, i) => { const row = g.getRow(i + 1); row.values = r; row.getCell(1).font = { bold: true }; row.getCell(2).alignment = { wrapText: true, vertical: "top" }; });
  g.getRow(1).font = { bold: true, size: 14, color: { argb: "FF1F4E79" } };
  // MASTER DATA
  const ws = wb.addWorksheet("MASTER DATA", { views: [{ state: "frozen", xSplit: 3, ySplit: 3 }] });
  ws.mergeCells(1, 1, 1, MASTER_HEAD.length); ws.getCell("A1").value = "MASTER DATA RELEASE INSPECTION"; ws.getCell("A1").font = { bold: true, size: 14 };
  ws.getRow(2).values = MASTER_HEAD.map((_, i) => i + 1); ws.getRow(2).font = { size: 8, color: { argb: "FF808080" } };
  const hr = ws.getRow(3); hr.values = MASTER_HEAD; hr.height = 42;
  MASTER_HEAD.forEach((_, i) => { hr.getCell(i + 1).style = i < 11 ? HEAD : RES; ws.getColumn(i + 1).width = i === 1 ? 44 : i === 9 ? 24 : i === 10 ? 18 : i < 11 ? 12 : 11; });
  const RL = Object.entries(RES_COLS);
  for (const m of data.master || []) {
    const r = m.res || {}, v = [m.item, m.name, m.batch, m.po, m.qty === null || m.qty === undefined ? null : Number(m.qty), m.recipe, dt(m.mfg), dt(m.exp), "", m.client, m.remark];
    for (const [L, k] of RL) v[colIdx(L) - 1] = k === "sensory" && m.ptype === "oil" ? (r.sensory || r.ocolor || "") : (r[k] === undefined ? "" : (isNaN(Number(r[k])) || r[k] === "" ? r[k] : Number(r[k])));
    ws.addRow(v);
  }
  ws.getColumn(7).numFmt = "dd/mm/yyyy"; ws.getColumn(8).numFmt = "dd/mm/yyyy";
  const last = Math.max(ws.rowCount, 4) + 1000;
  const dv = (cols, list) => cols.forEach(L => ws.dataValidations.add(L + "4:" + L + last, { type: "list", allowBlank: true, formulae: ['"' + list + '"'], showErrorMessage: false }));
  dv(["L", "AD", "AE", "AF", "AG", "AH", "AI"], "OK,Not OK"); dv(["N", "O", "W", "AK"], "Absent,Present"); dv(["X", "Y"], "Absolute,Nosolute");
  // CodeLink
  const cs = wb.addWorksheet("CodeLink", { views: [{ state: "frozen", ySplit: 3 }] });
  cs.getRow(1).values = SPEC_HEAD.map((_, i) => i + 1); cs.getRow(1).font = { size: 8, color: { argb: "FF808080" } };
  cs.mergeCells(2, 1, 2, 7); cs.getCell("A2").value = "LIST CODE - RECIPE"; cs.getCell("A2").font = { bold: true, size: 13 };
  const ch = cs.getRow(3); ch.values = SPEC_HEAD; SPEC_HEAD.forEach((_, i) => { ch.getCell(i + 1).style = HEAD; cs.getColumn(i + 1).width = [12, 52, 10, 16, 16, 24, 18, 14, 18][i]; });
  for (const s of data.specs || []) cs.addRow([s.item, s.name, s.recipe, s.color, s.density, s.acidity, s.tpc, s.net, s.tare]);
  return wb;
}

module.exports = { templateBook, TYPES, CHARS, INPUT_KEYS, CHOICES, RES_LABEL, typeOf, evaluate, applySap, sapBlocks, blockType, gridOfText, loadBook, readMaster, readSpecs, readSapFile, numOf };
