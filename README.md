# QA Form

Biểu mẫu phòng Lab (CHEM LAB / MICRO LAB / LINE / INCOME) có phê duyệt điện tử — tab Node.js phòng QA trên cổng iLD. Chi tiết: [HUONG-DAN.md](HUONG-DAN.md).

## Bản giả lập (chỉ giao diện)

Trang tĩnh trên Cloudflare Pages chạy **giao diện thật** (`public/`) với API **giả lập trong trình duyệt** (`_dev/mock.js`):
không có máy chủ, không có CSDL — phiếu thử chỉ lưu trong trình duyệt của từng người. Đổi vai (Kỹ thuật viên / Giám sát / Admin) ở ô GIẢ LẬP phía trên trang.

- Chạy trên máy (cần Python 3): `python _dev/serve.py` → http://localhost:4300 (sửa file trong `public/` rồi F5).
- Tạo bản tĩnh: `python _dev/build.py` → thư mục `site/`.
- Cloudflare Pages: Build command `python _dev/build.py`, Build output directory `site`.

## Bản thật

`npm install` rồi chạy qua cổng iLD (`CAI-DAT-UNG-DUNG.ps1`), cần PostgreSQL và `PORTAL_SECRET` — xem mục 4 của HUONG-DAN.md.
