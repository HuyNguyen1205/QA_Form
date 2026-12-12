# QA Form

Biểu mẫu phòng Lab (CHEM LAB / MICRO LAB / LINE / INCOME) có phê duyệt điện tử — tab Node.js phòng QA trên cổng iLD. Chi tiết: [HUONG-DAN.md](HUONG-DAN.md).

## Bản giả lập (chỉ giao diện)

Trang tĩnh trên Cloudflare Pages chạy **giao diện thật** (`public/`) với API **giả lập trong trình duyệt** (`_dev/mock.js`):
không có máy chủ, không có CSDL — phiếu thử chỉ lưu trong trình duyệt của từng người. Đổi vai (Kỹ thuật viên / Giám sát / Admin) ở ô GIẢ LẬP phía trên trang.

- Chạy trên máy (cần Python 3): `python _dev/serve.py` → http://localhost:4300 (sửa file trong `public/` rồi F5).
- Tạo bản tĩnh: `python _dev/build.py` → thư mục `site/`.
- Cloudflare Pages: Build command `python _dev/build.py`, Build output directory `site`.

## Bản web dùng tạm — phiếu lưu online (https://qa-form.pages.dev/portal/index.html)

- Phiếu lưu trên Cloudflare D1 (database `qa-form-db`, binding `QAF_DB` của project Pages `qa-form`) → mở trên máy / điện thoại nào cũng thấy chung.
- Máy chủ: `_dev/_worker.js` (`GET /api/qaf/subs?since=`, `POST /api/qaf/commit`, chống ghi đè theo `ver`). Logic phiếu chạy trong trình duyệt (`_dev/mock.js`).
- Góc trên hiện "● Lưu online"; mở file local / `_dev/serve.py` thì hiện "● Chỉ lưu trên máy này" (localStorage như cũ).
- Chưa có đăng nhập: ai có link cũng xem / sửa được, người dùng chọn ở ô "Người dùng". Không có ảnh đính kèm, không xuất Excel.
- Sao lưu: Cloudflare → D1 → qa-form-db → Time Travel (khôi phục 30 ngày), hoặc mở `/api/qaf/subs?since=0` để lấy toàn bộ JSON.

## Bộ HTML giống trang phòng QA trên portal (`QA-Portal-HTML/`)

Mở `QA-Portal-HTML/index.html` (nhấp đúp hoặc đặt cả thư mục lên web tĩnh): thanh trên cùng + hàng tab + iframe như trang `/qa/` của portal,
2 tab **QA Form** (`apps/qa-form/`, 1 file, API giả lập) và **Quản lý mẫu lưu** (`apps/mau-luu/`), nút **Quản lý tab** (thêm tab = thư mục trong `apps/` hoặc địa chỉ web, lưu trong trình duyệt).
Không có đăng nhập / phân quyền (chỉ portal có). Tab mặc định: danh sách `TABS` trong `_dev/portal/portal.js`.

- Tạo lại sau khi sửa code: `python _dev/build_portal.py` (tự chạy `build.py` + `build_single.py`; cần `Quan-ly-mau-luu.html` ở thư mục gốc).
- Chỉ cần QA Form 1 file: `python _dev/build.py` rồi `python _dev/build_single.py` → `QA-Form-1file.html`.
- Bản trên portal (12/12/2026) cũ hơn repo (từ sáng 06/12) và có 8 dòng sửa riêng trong `public/app.js` chưa có ở đây
  (ô tìm biểu mẫu, nút nhóm, ô lọc Loại biểu mẫu, dòng "Giám sát khu", 1 dòng gần đầu file) — cần lấy `app.js` từ server để gộp.

## Bản thật

`npm install` rồi chạy qua cổng iLD (`CAI-DAT-UNG-DUNG.ps1`), cần PostgreSQL và `PORTAL_SECRET` — xem mục 4 của HUONG-DAN.md.
