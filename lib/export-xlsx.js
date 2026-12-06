/* Bo dung file Excel phia may chu: dung chung public/export-xlsx.js voi trinh duyet.
   Anh: duong dan trong public/ (anh goc), dataURL, hoac api/ref-images/<id> (anh Admin tai len, lay tu bo nho dem cua kho template). */
"use strict";
const path = require("path");
const fs = require("fs");
const PUB = path.join(__dirname, "..", "public");
const factory = require("../public/export-xlsx");
const ExcelJS = require("exceljs");
const Core = require("../public/core");

function makeExporter(refCached) {
  function loadImage(ref) {
    if (!ref) return null;
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(ref);
    if (m) return { buffer: Buffer.from(m[2], "base64"), extension: m[1] === "png" ? "png" : "jpeg" };
    const r = /^api\/ref-images\/(\d+)$/.exec(ref);
    if (r) {
      const x = refCached && refCached(r[1]);
      return x && x.mime !== "image/webp" ? { buffer: x.bytes, extension: x.mime === "image/png" ? "png" : "jpeg" } : null;
    }
    const file = path.join(PUB, path.normalize(ref).replace(/^(\.\.[\/\\])+/, ""));
    if (!file.startsWith(PUB) || !fs.existsSync(file)) return null;
    return { buffer: fs.readFileSync(file), extension: /\.png$/i.test(file) ? "png" : "jpeg" };
  }
  return factory({ ExcelJS, Core, loadImage });
}

module.exports = { makeExporter };
