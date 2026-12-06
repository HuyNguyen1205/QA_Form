/* cổng iLD (27/10/2026) — mô tả lỗi CSDL / kết nối cho phản hồi HTTP 500 của các tab QA.
   Bản gốc: QA/_portal_kit/pg-err.js. Sửa ở đây rồi chép vào thư mục gốc của MỌI app (server.js, qa-ui-prefs.js, qa-storage.js,
   portal-perms.js đều require("./pg-err")).
   Trước đây mọi lỗi không lường trước đều trả {error:"Lỗi máy chủ"} → màn hình PortalGate không nói được nguyên nhân
   (vd. lúc đông người mở app, PostgreSQL hết chỗ kết nối). Nay trả thêm mã lỗi PostgreSQL (SQLSTATE, vd 53300) hoặc mã lỗi mạng
   của Node (ECONNRESET…) và một gợi ý tiếng Việt. KHÔNG trả nguyên văn e.message (có thể chứa câu SQL / dữ liệu).
     const PGE = require("./pg-err");
     send(res, 500, PGE.body(e, "Lỗi máy chủ"))   → { error: "Lỗi máy chủ — CSDL đang quá tải kết nối…", code: "53300" }
     PGE.code(e) → "53300" | "ECONNRESET" | "PG_CONN" | "PG_TIMEOUT" | ""      PGE.tag(e) → " [53300]" (ghép vào dòng log) */
"use strict";
const HINT = {
  "53300": "CSDL đang quá tải kết nối (too many connections)",
  "53400": "CSDL vượt giới hạn cấu hình",
  "57P01": "CSDL vừa bị tắt / khởi động lại",
  "57P02": "CSDL vừa bị tắt / khởi động lại",
  "57P03": "CSDL đang khởi động, chưa nhận kết nối",
  "57014": "truy vấn CSDL quá thời gian, đã bị huỷ",
  "40001": "xung đột ghi đồng thời trên CSDL",
  "40P01": "xung đột khoá (deadlock) trên CSDL",
  "28P01": "sai mật khẩu kết nối CSDL",
  "28000": "tài khoản CSDL không được phép kết nối",
  "42501": "tài khoản CSDL thiếu quyền",
  "3D000": "không tìm thấy CSDL",
  PG_CONN: "mất kết nối tới CSDL giữa chừng",
  PG_TIMEOUT: "chờ kết nối CSDL quá lâu"
};
const NET = /^(ECONNRESET|ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|EPIPE|ENOTFOUND|EAI_AGAIN)$/;
const CLASS = { "08": "lỗi kết nối CSDL", "53": "CSDL thiếu tài nguyên", "57": "CSDL đang bảo trì / khởi động lại",
  "42": "lỗi câu lệnh CSDL (lỗi phần mềm)", "22": "dữ liệu không hợp lệ với CSDL", "23": "dữ liệu vi phạm ràng buộc CSDL" };

function code(e) {
  const c = String((e && e.code) || "");
  if (/^[0-9A-Z]{5}$/.test(c) || /^E[A-Z_]+$/.test(c)) return c;
  const m = String((e && e.message) || "");
  if (/timeout exceeded when trying to connect/i.test(m)) return "PG_TIMEOUT";
  if (/connection terminated|connection error|terminating connection/i.test(m)) return "PG_CONN";
  return "";
}
function hint(c) {
  if (!c) return "";
  if (NET.test(c)) return "không kết nối được máy chủ CSDL";
  return HINT[c] || (/^[0-9A-Z]{5}$/.test(c) && CLASS[c.slice(0, 2)]) || "";
}
/* base = câu báo lỗi sẵn có của app; fallbackCode = mã cũ app vẫn trả khi không có mã CSDL (vd Sensory "internal") */
function body(e, base, fallbackCode) {
  const c = code(e), h = hint(c), o = { error: base + (h ? " — " + h : "") };
  if (c || fallbackCode) o.code = c || fallbackCode;
  return o;
}
const tag = e => { const c = code(e); return c ? " [" + c + "]" : ""; };

module.exports = { code, hint, body, tag };
