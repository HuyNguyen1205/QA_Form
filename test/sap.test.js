/* Kiem thu ket noi SAP (SAP gia lap, khong can SAP that / CSDL):  node test/sap.test.js */
"use strict";
const http = require("http");
const assert = require("assert");
const { createSap, loadConfig } = require("../lib/sap");

let bnd = false, logins = 0, expireNext = false, calls = [], noUdf = false, noGr = false, noPo = false;
const POS = [ // AbsoluteEntry, DocumentNumber, status UDF
  { AbsoluteEntry: 11, DocumentNumber: 612600105, ItemNo: "12000146", ProductDescription: "Freeze Dried Instant Coffee FDRC 400 RFA 320kg Blue", PlannedQuantity: 6400, PostingDate: "2026-11-10", U_POStatus: "Released" },
  { AbsoluteEntry: 12, DocumentNumber: 612600106, ItemNo: "12000147", ProductDescription: null, PlannedQuantity: 100, PostingDate: "2026-11-11", U_POStatus: null },
  { AbsoluteEntry: 13, DocumentNumber: 612600090, ItemNo: "12000100", ProductDescription: "Da dong", PlannedQuantity: 1, PostingDate: "2026-10-01", U_POStatus: "Closed" },
  { AbsoluteEntry: 14, DocumentNumber: 612600080, ItemNo: "12000099", ProductDescription: "Xong", PlannedQuantity: 1, PostingDate: "2026-10-02", U_POStatus: "Completed" }
];
const pad = (i, n) => String(i).padStart(n, "0");
const GR = [];
for (let i = 1; i <= 25; i++) GR.push({ DocEntry: 100 + i, DocDate: "2026-11-11", DocTime: "0" + (3 + Math.floor(i / 20)) + ":" + pad(i % 60, 2) + ":00",
  DocumentLines: [{ LineNum: 0, ItemCode: "12000146", ItemDescription: "Freeze Dried Instant Coffee FDRC 400 RFA 320kg Blue", Quantity: 320, BaseType: 202, BaseEntry: 11,
    BatchNumbers: [{ BatchNumber: "61260010500" + pad(i, 3), BatchAttribute1: "63150105F1", BatchAttribute2: "RELEASE", Quantity: 320, ManufacturingDate: "2026-11-11", ExpiryDate: "2028-11-11" }] }] });
GR.push({ DocEntry: 200, DocDate: "2026-11-11", DocTime: "09:00:00", DocumentLines: [{ ItemCode: "12000100", Quantity: 5, BaseType: 202, BaseEntry: 13, BatchNumbers: [{ BatchNumber: "999", BatchAttribute1: "OLD", Quantity: 5 }] }] });   // PO Closed -> bo
GR.push({ DocEntry: 201, DocDate: "2026-11-11", DocTime: "09:10:00", DocumentLines: [{ ItemCode: "X", Quantity: 5, BaseType: 18, BaseEntry: 11, BatchNumbers: [{ BatchNumber: "888", BatchAttribute1: "B" }] }] });  // khong tu SX -> bo
GR.push({ DocEntry: 202, DocDate: "2026-11-11", DocTime: "09:20:00", DocumentLines: [{ LineNum: 0, ItemCode: "12000147", Quantity: 7, U_QtyIn_ABatch: 7, BaseType: 202, BaseEntry: 12, U_MnfDate: "2026-11-11", U_ExpirDate: "2028-11-11", BatchNumbers: [] }] });
GR.push({ DocEntry: 203, DocDate: "2026-11-12", DocTime: "15:33:00", DocumentLines: [{ LineNum: 0, ItemCode: "12000147", Quantity: 9, BaseType: 202, BaseEntry: 12, U_MnfDate: "2026-11-12", U_ExpirDate: "2028-11-12", BatchNumbers: [{ BatchNumber: "61260010600051", BatchAttribute1: "BATCH2", Quantity: 9 }] }] });      // thieu SSCC -> bo + canh bao

function paged(list, url, send, base) {
  const m = /\$skip=(\d+)/.exec(url), skip = m ? Number(m[1]) : 0, size = 10;                        // trang nho de thu nextLink
  const body = { value: list.slice(skip, skip + size) };
  if (skip + size < list.length) body["odata.nextLink"] = base + (url.includes("$skip=") ? url.replace(/\$skip=\d+/, "$skip=" + (skip + size)) : url + "&$skip=" + (skip + size));
  send(200, body);
}
const srv = http.createServer((req, res) => {
  const body = []; req.on("data", d => body.push(d)); req.on("end", () => {
    const send = (st, j, h) => { res.writeHead(st, Object.assign({ "Content-Type": "application/json" }, h || {})); res.end(JSON.stringify(j)); };
    if (req.url === "/b1s/v1/Login" && req.method === "POST") {
      const b = JSON.parse(Buffer.concat(body));
      if (b.Password !== "good") return send(401, { error: { code: -304, message: { value: "Fail to get DB Credentials" } } });
      logins++;
      return send(200, { SessionId: "sess" + logins }, { "Set-Cookie": ["B1SESSION=sess" + logins + "; path=/b1s/v1/; HttpOnly", "ROUTEID=.node3; path=/b1s"] });
    }
    const ck = String(req.headers.cookie || "");
    if (!ck.includes("B1SESSION=sess" + logins) || expireNext) { expireNext = false; return send(401, { error: { code: 301, message: { value: "Invalid session." } } }); }
    const url = decodeURIComponent(req.url); calls.push(url);
    if (url.startsWith("/b1s/v1/ProductionOrders") && noPo) return send(401, { error: { code: -5002, message: { value: "The logged-on user does not have permission to use this object." } } });
    if (url.startsWith("/b1s/v1/ProductionOrders")) {
      if (!/^\/b1s\/v1\/ProductionOrders\?/.test(url)) return send(404, {});
      if (url.includes("U_Bad")) return send(400, { error: { message: { value: "Property 'U_Bad' of 'ProductionOrder' is invalid" } } });
      const vals = [...url.matchAll(/U_POStatus eq '([^']*)'/g)].map(x => x[1]), nul = /U_POStatus eq null/.test(url);
      const list = vals.length || nul ? POS.filter(p => (nul && (p.U_POStatus === null || p.U_POStatus === "")) || vals.includes(p.U_POStatus)) : POS;
      return paged(list, url, send, "ProductionOrders?");
    }
    if (url.startsWith("/b1s/v1/InventoryGenEntries") && noGr) return send(401, { error: { code: -5002, message: { value: "The logged-on user does not have permission to use this object." } } });
    if (url.startsWith("/b1s/v1/InventoryGenEntries")) { if (/DocDate ge/.test(url) && !/Cancelled eq 'tNO'/.test(url)) return send(400, { error: { message: { value: "x" } } }); return paged(GR, req.url.indexOf("$skip") > 0 ? url : url, send, "InventoryGenEntries?"); }
    if (url.startsWith("/b1s/v1/BatchNumberDetails")) return send(200, { value: bnd ? [
      { ItemCode: "12000147", ItemDescription: "Ten lo", Batch: "61260010600071", BatchAttribute1: "63160106F1", AdmissionDate: "2026-11-11", ManufacturingDate: "2026-11-11", ExpirationDate: "2028-11-11", U_CreatedTime: "09:20:00" },
      { ItemCode: "12000100", Batch: "61260009000001", BatchAttribute1: "OLD", AdmissionDate: "2026-11-11", U_CreatedTime: "09:00:00" },
      { ItemCode: "12000147", Batch: "61260010600072", BatchAttribute1: "63160106F2", AdmissionDate: "2026-11-11", ManufacturingDate: "2026-11-11", ExpirationDate: "2028-11-11", U_CreatedTime: "09:20:00" },
      { ItemCode: "12000147", Batch: "KHAC123", BatchAttribute1: "63160106F3", AdmissionDate: "2026-11-11", ManufacturingDate: "2026-11-11", ExpirationDate: "2028-11-11", U_CreatedTime: "09:18:00" }] : [] });
    if (url.startsWith("/b1s/v1/UserFieldsMD")) {
      if (noUdf) return send(403, { error: { message: { value: "No permission" } } });
      const all = [{ Name: "POStatus", Description: "PO Status" }, { Name: "Journal", Description: "Production Journal" }];
      return send(200, { value: url.includes("Description eq 'PO Status'") ? all.slice(0, 1) : url.includes("Description eq") ? [] : all });
    }
    if (url.startsWith("/b1s/v1/Items?")) return send(200, { value: url.includes("ItemCode eq '12000147'") ? [{ ItemCode: "12000147", ItemName: "Ten tu Items" }] : [] });
    if (url.startsWith("/b1s/v1/SQLQueries('PALLET_OPEN')/List")) return send(200, { value: [
      { ITEMCODE: "12000146", PO: "612600105", SSCC: "A1", QTY: 320 }, { itemcode: "12000100", po: "612600090", sscc: "OLD" }] });
    send(404, {});
  });
});
srv.listen(0, "127.0.0.1", async () => {
  const url = "http://127.0.0.1:" + srv.address().port + "/b1s/v1";
  const mk = (x, pw) => createSap(Object.assign({ enabled: true, url, company: "C", user: "u", password: pw || "good", timeoutMs: 3000, cacheMs: 60000, poStatusField: "", poStatusLabel: "PO Status", poOpenValues: ["", "Released"],
    palletSource: "goodsReceipt", ssccField: "", mnfField: "U_MnfDate", expField: "U_ExpirDate", batchField: "BatchAttribute1", lookbackDays: 90, sqlQueryName: "", maxRows: 20000, poScope: "open", groupByBatch: false }, x || {}));
  const ok31 = r => assert(r.range.from === "2026-10-13" && r.range.to === "2026-11-13", "31 ngay van duoc");
  try {
    await assert.rejects(createSap({ enabled: false }).pull(), e => e.code === "SAP_OFF");
    // 1b) phieu khong tra dong lo -> noi lo tu danh muc lo (SSCC bat dau bang so PO; gio tao = gio phieu); QTY = SL moi lo cua dong phieu
    bnd = true; const gbl = await mk().pull(); bnd = false;
    const lo1 = gbl.rows.find(r => r.SSCC === "61260010600071"), lo2 = gbl.rows.find(r => r.SSCC === "61260010600072");
    assert.deepStrictEqual([lo1.PO, lo1.BATCH, lo1.QTY, lo1.DOCDATE, lo1.DOCTIME, lo1.MNFDATE, lo1.EXPDATE], ["612600106", "63160106F1", 7, "2026-11-11", "09:20:00", "2026-11-11", "2028-11-11"]);
    assert.strictEqual(lo2.QTY, 7); const lo3 = gbl.rows.find(r => r.SSCC === "KHAC123"); assert.deepStrictEqual([lo3.PO, lo3.BATCH, lo3.QTY], ["612600106", "63160106F3", 7]); assert(gbl.warnings.some(w => /nối được 3 lô/.test(w) && /1 theo giờ phiếu/.test(w)), gbl.warnings.join("|")); assert(!gbl.rows.some(r => r.SSCC === "61260009000001"), "lo cua PO Closed bi bo"); assert.strictEqual(gbl.pallets, 29);
    // 1c) mac dinh cua ung dung: LAY MOI PO (khong loc trang thai) + gop theo Batch, QTY = tong SL cac pallet cua batch
    calls = []; const ga = await mk({ poScope: "all", groupByBatch: true }).pull();
    assert.strictEqual(ga.openPos, 4, "ca PO Closed / Completed"); assert(!calls.some(c => /\/ProductionOrders\?.*U_POStatus eq/.test(c)), "khong gui bo loc trang thai");
    const bt = ga.rows.filter(r => r.PO === "612600105" && r.BATCH === "63150105F1");
    assert.strictEqual(bt.length, 1); assert.strictEqual(bt[0].SSCC, ""); assert.strictEqual(bt[0].QTY, 25 * 320); assert.strictEqual(bt[0].ITEMCODE, "12000146");
    assert(!ga.rows.some(r => r.SSCC && r.PO === "612600105"), "khong con dong SSCC rieng");
    assert(ga.rows.some(r => r.PO === "612600090" && r.BATCH === "OLD"), "PO Closed cung co dong batch");
    const stOf = po => [...new Set(ga.rows.filter(r => r.PO === po).map(r => r["PO STATUS"]))].join();
    assert.deepStrictEqual([stOf("612600090"), stOf("612600105"), stOf("612600106"), stOf("612600080")], ["Closed", "Released", "Open", "Completed"], "cot trang thai PO: UDF trong = Open");
    // 1) PO Open + pallet: 2 PO Open (PO Closed bi bo), 25 pallet, phan trang 10 dong/trang chay het
    const s = mk(); const g = await s.pull();
    assert(g.range && g.range.from.endsWith("-01") && g.range.from.slice(0, 7) === g.range.to.slice(0, 7) && g.range.from <= g.range.to, "mac dinh = thang hien tai");
    await assert.rejects(mk().pull({ from: "2026-09-01", to: "2026-11-12" }), e => e.code === "SAP_CFG" && /1 tháng/.test(e.message));
    ok31(await mk().pull({ from: "2026-10-13", to: "2026-11-13" }));
    await assert.rejects(mk().pull({ from: "2026-11-12", to: "2026-01-01" }), e => e.code === "SAP_CFG");
    calls = []; await mk().pull({ from: "2026-11-01", to: "2026-11-12" }); assert(calls.some(c => decodeURIComponent(c).includes("PostingDate ge '2026-11-01' and PostingDate le '2026-11-12'")), "loc theo ngay PO");
    assert.strictEqual(g.openPos, 2); assert.strictEqual(g.pallets, 26);
    assert.strictEqual(g.rows.length, 28, "2 dong tao BOM + 26 pallet");
    const bom = g.rows.filter(r => !r.SSCC);
    assert.deepStrictEqual(bom.map(r => r.PO).sort(), ["612600105", "612600106"]);
    assert.strictEqual(bom.find(r => r.PO === "612600106").ITEMNAME, "Ten tu Items", "ProductDescription null -> lay tu danh muc hang");
    assert(!g.rows.some(r => r.PO === "612600090" || r.SSCC === "999" || r.SSCC === "888"), "PO Closed / khong tu SX bi bo");
    const p1 = g.rows.find(r => r.SSCC === "61260010500001");
    assert.deepStrictEqual([p1.ITEMCODE, p1.BATCH, p1.PO, p1.QTY, p1.DOCDATE, p1.MNFDATE, p1.EXPDATE], ["12000146", "63150105F1", "612600105", 320, "2026-11-11", "2026-11-11", "2028-11-11"]);
    assert.strictEqual(p1.ITEMNAME, "Freeze Dried Instant Coffee FDRC 400 RFA 320kg Blue");
    assert(g.warnings.some(w => /1 dòng phiếu nhập kho .*chưa có lô \/ SSCC/.test(w)), "canh bao chua Gen Batch - SSCC");
    assert(calls.some(c => /U_POStatus eq null/.test(c) && /U_POStatus eq 'Released'/.test(c)), "loc trong / Released gui len SAP"); assert(calls.some(c => c.includes("UserFieldsMD")), "tu do ten UDF theo nhan");
    // 2) nhieu gia tri Open + luon dang nhap lai khi phien het han
    calls = []; expireNext = true; const l0 = logins;
    const g2 = await mk({ poOpenValues: ["Released", "Closed"], palletSource: "none" }).pull();
    assert.strictEqual(g2.openPos, 2); assert.strictEqual(g2.pallets, 0); assert.deepStrictEqual(g2.rows.map(r => r.PO).sort(), ["612600090", "612600105"]);
    assert(calls.some(c => /U_POStatus eq 'Released' or U_POStatus eq 'Closed'/.test(c)));
    // 3) SQL Query: giu PO dang Open, doc ten cot khong phan biet hoa thuong
    const g3 = await mk({ palletSource: "sqlQuery", sqlQueryName: "PALLET_OPEN" }).pull();
    assert.strictEqual(g3.pallets, 1); assert(g3.warnings.some(w => /không còn Open/.test(w)));
    await assert.rejects(mk({ palletSource: "sqlQuery" }).pull(), e => e.code === "SAP_CFG");
    await assert.rejects(mk({ palletSource: "abc" }).pull(), e => e.code === "SAP_CFG");
    // 4) truong UDF sai -> thong bao de hieu; gia tri co dau nhay khong lam hong loc; ten truong la khong cho qua
    // UDF dat san (khong can UserFieldsMD) va khong tu do duoc
    calls = []; assert.strictEqual((await mk({ poStatusField: "U_POStatus" }).pull()).openPos, 2); assert(!calls.some(c => c.includes("UserFieldsMD")));
    noUdf = true; await assert.rejects(mk().pull(), e => e.code === "SAP_CFG" && /poStatusField/.test(e.message) && /quyền đọc/.test(e.message)); noUdf = false;
    await assert.rejects(mk({ poStatusLabel: "Khong co nhan nay" }).pull(), e => e.code === "SAP_CFG" && /không có UDF nào có nhãn/.test(e.message));
    await assert.rejects(mk({ poStatusField: "U_Bad" }).pull(), e => e.code === "SAP_CFG" && /poStatusField/.test(e.message));
    await assert.rejects(mk({ poStatusField: "U_X eq 1 or 1" }).pull(), e => e.code === "SAP_CFG");
    calls = []; await mk({ poStatusField: "U_POStatus", poOpenValues: ["O'pen"], palletSource: "none" }).pull(); assert(calls.some(c => c.includes("U_POStatus eq 'O''pen'")));
    // 4b) thieu quyen xem phieu nhap kho -> van co PO Open + canh bao; thieu quyen xem PO -> loi ghi ro doi tuong
    noGr = true; const gp = await mk({ poStatusField: "U_POStatus" }).pull(); noGr = false;
    assert.strictEqual(gp.openPos, 2); assert.strictEqual(gp.pallets, 0); assert(gp.warnings.some(w => /chưa có quyền xem phiếu nhập kho/.test(w) && /InventoryGenEntries/.test(w)));
    noPo = true; await assert.rejects(mk({ poStatusField: "U_POStatus" }).pull(), e => e.code === "SAP_PERM" && /khi đọc ProductionOrders/.test(e.message)); noPo = false;
    // 4c) SSCC = so lo chuan (BatchNumber), BATCH = BatchAttribute1, ngay SX / han dung: lo, neu lo trong thi UDF dong phieu
    const gs = await mk({ poStatusField: "U_POStatus" }).pull();
    const q6 = gs.rows.filter(r => r.PO === "612600106" && r.SSCC);
    assert.deepStrictEqual(q6.map(r => r.SSCC), ["61260010600051"]);
    assert.deepStrictEqual([q6[0].BATCH, q6[0].QTY, q6[0].DOCTIME, q6[0].MNFDATE, q6[0].EXPDATE], ["BATCH2", 9, "15:33:00", "2026-11-12", "2028-11-12"]);
    const q5 = gs.rows.find(r => r.SSCC === "61260010500001");
    assert.deepStrictEqual([q5.BATCH, q5.QTY, q5.MNFDATE, q5.EXPDATE], ["63150105F1", 320, "2026-11-11", "2028-11-11"]);
    assert.strictEqual(gs.rows.filter(r => r.PO === "612600105" && r.SSCC).length, 25);
    // 4d) ssccField / batchField tuy chinh: batchField rong -> khong lay batch; ssccField la truong khac cua lo
    const gb = await mk({ poStatusField: "U_POStatus", batchField: "" }).pull(); assert(gb.rows.filter(r => r.SSCC).every(r => r.BATCH === ""));
    const gf = await mk({ poStatusField: "U_POStatus", ssccField: "BatchAttribute1" }).pull(); assert(gf.rows.some(r => r.SSCC === "63150105F1"));
    // 5) dang nhap sai
    await assert.rejects(mk({}, "sai").pull(), e => e.code === "SAP_LOGIN" && /DB Credentials/.test(e.message));
    // 6) chan doan
    const d = await mk().diag();
    assert(d.steps.some(x => /UDF của lệnh/.test(x.name) && x.ok && x.result.includes("U_POStatus = PO Status")) && d.steps.every(x => x.ok), JSON.stringify(d.steps.filter(x => !x.ok))); assert(!JSON.stringify(d).includes("\"password\"") && !/"good"/.test(JSON.stringify(d)), "khong lo mat khau " + JSON.stringify(d).match(/.{60}password.{60}/));
    // 7) cau hinh tu bien moi truong: them U_ neu thieu
    process.env.SAP_URL = url; process.env.SAP_COMPANY = "C"; process.env.SAP_USER = "u"; process.env.SAP_PASSWORD = "good"; process.env.SAP_PO_STATUS_FIELD = "Status"; process.env.SAP_PO_OPEN_VALUES = "(trống), Released";
    const c = loadConfig("/khong/co/file.json"); assert.deepStrictEqual([c.enabled, c.poStatusField, c.poOpenValues, c.palletSource], [true, "U_Status", ["", "Released"], "goodsReceipt"]);
    console.log("SAP: tat ca kiem thu dat.");
  } catch (e) { console.error("THAT BAI:", e); process.exitCode = 1; }
  srv.close(); process.exit(process.exitCode || 0);
});
