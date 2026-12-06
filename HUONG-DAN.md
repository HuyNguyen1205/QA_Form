# QA Form — Biểu mẫu CHEM LAB / MICRO LAB có phê duyệt điện tử

Tab Node.js phòng **QA** trên cổng iLD: `/qa/qa_form/` (cổng đề xuất **4128**). Làm ngày 04/11/2026, **chỉ mới thử trên giả lập, chưa cài lên cổng**.

Dựng lại từ khung **OP_Roasting v1.9.8** (thư mục tham khảo `OP_Roasting\` đã xoá 04/11/2026 theo yêu cầu người dùng; bản gốc OP_Roasting nằm ở phòng OP / file zip `OP_Roasting_v1.8_chi-ma-nguon.zip`): biểu mẫu khai báo dạng dữ liệu, có phiên bản (nháp → ban hành), luồng Lập phiếu → Gửi duyệt → Trả lại / Phê duyệt, không tự duyệt, nhật ký, hủy phiếu, sửa sau duyệt có lý do, xuất Excel theo bố cục giấy. Từ 09/11/2026 **Phân vai của OP_Roasting được thay bằng Quản lý người dùng** giống các tab QA khác (mục 6).

Biểu mẫu gốc: `CHEM LAB\` (15 biểu mẫu) và `MICRO LAB\` (6 biểu mẫu) — hai thư mục này nay không còn trong QA_Form. Ngày 10/11/2026 thêm **14 biểu mẫu** từ `CHEMLAB\` (→ nhóm CHEM LAB), `LINE\` và `INCOME\` (mục 7) → tổng **35 biểu mẫu**. Ô chọn biểu mẫu chia **4 nhóm CHEM LAB / MICRO LAB / LINE / INCOME** (nút nhóm + danh sách); tab Chờ duyệt / Đã duyệt có thêm bộ lọc **Nhóm**.

## 1. Biểu mẫu đã số hóa

| Nhóm | Mã | Biểu mẫu | Tự tính / tự chấm |
|---|---|---|---|
| CHEM | QA.F.035 v4 | Sediment & Foreign matter | Sediment (grade) ≤ 2, FM ≤ 10; **ảnh giấy lọc TC900** cho từng mẫu |
| CHEM | QA.F.038 v1 | Nồng độ NaOH (chuẩn độ) | Kết quả = TB 2 lần C% NaOH, Sự khác nhau (C% nhập tay) |
| CHEM | QA.F.039 v4 | Ẩm tủ sấy | Ẩm = (đĩa&nắp + mẫu − sau sấy) / mẫu × 100; TB ≤ 3.0 %; lệch < 0.1 |
| CHEM | QA.F.040 v4 | Ẩm Halogen | TB ≤ 3.0 %; lệch < 0.1 |
| CHEM | QA.F.042 v4 | Kích thước hạt (rây) | 3 dòng con/mẫu: Sàng / Mẫu & sàng / **% mẫu trên sàng** = (Mẫu&sàng − Sàng) / KL ban đầu × 100; tổng KL sau sàng |
| CHEM | QA.F.044 v4 | Acidity | TB 3.5 – 4.5 ml NaOH 0.1N; lệch < 2 % giá trị TB |
| CHEM | QA.F.045 v3 | Chất khô lò sấy | Chất khô = (sau sấy − đĩa+nắp+cát+đũa) / mẫu × 100; TB, lệch |
| CHEM | QA.F.046 v3 | Chất khô Refractometer | TB °Brix, lệch; TS quy đổi nhập tay |
| CHEM | QA.F.048 v4 | Khối lượng riêng chảy tự do | KQ = mẫu / V × 1000 (g/L); TB theo **Loại sản phẩm**: Low 200–220, Normal 220–240 |
| CHEM | QA.F.049 v4 | Màu Agtron | TB, lệch (form không ghi chuẩn) |
| CHEM | QA.F.103 v2 | Mật độ khối nén | V TB = (nhỏ nhất + lớn nhất)/2, KQ = mẫu / V TB — **cần QA xác nhận công thức** |
| CHEM | QA.F.163 v2 | Độ hòa tan | P = Đạt, O = Không đạt |
| CHEM | QA.F.164 v2 | pH | TB, lệch |
| CHEM | QA.F.173 v1 | Độ lắng Coffee Oil | KL mẫu = M1 − M0; % cặn = (M2 − M0)/(M1 − M0) × 100; TB, lệch |
| CHEM | QA.F.174 v1 | Khối lượng riêng Coffee Oil | KQ = (bình+mẫu − bình) / V (g/mL); TB, lệch |
| MICRO | QA.F.033 v2 | Vi sinh thành phẩm (Finished Goods Report) | TPC (2 độ pha loãng) / Y&M / EB / E.coli / Coliform theo **Loại mẫu**: FGs, Liquid FGs, Process; Loại phiếu Lần đầu / Retest |
| MICRO | QA.F.054 v3 | Phiếu pha môi trường | Không chấm; ô có gợi ý (rê chuột) từ dòng hướng dẫn của file Excel; mặc định 121 °C / 15 phút |
| MICRO | QA.F.059 v2 | Air test | TPC ≤ 100, Y&M ≤ 15 CFU/15 min; Tần suất |
| MICRO | QA.F.069 v2 | Swab test | Ghi nhận (form không ghi chuẩn) |
| MICRO | QA.F.070 v1 | Giám sát chất lượng nước | Có sẵn 12 điểm W1–W12; chuẩn theo **Nhóm chuẩn** của điểm (City/Raw, ACF/RO/Before UV, After UV, Treated, RO tank) |
| MICRO | QA.F.171 v1 | Vi sinh bán thành phẩm | Ghi nhận (form không ghi chuẩn) |

Cách nhập chung:
- **Không có ô Date / Shift ở đầu phiếu** (từ 12/11/2026, đúng bản giấy — mục 6.7): ngày ghi ở đúng cột / ô ngày của từng biểu mẫu; Người thực hiện = người gửi, Verified by = người duyệt (dòng ký cuối phiếu).
- Mẫu đo lặp: mỗi mẫu có **2 dòng con** (lần 1 / lần 2; F.042: 3 dòng con), ô chung gộp dòng như bản giấy. Bấm **Thêm mẫu** để thêm.
- Ô vi sinh (CFU) nhận: số, `<10` (không phát hiện ở độ pha loãng → coi là đạt), `>300`, `TNTC`, `-` (không kiểm). E.coli / Coliform chọn Absent / Present / -.
- Ngoài chuẩn → ô tô đỏ, phiếu tính "Không đạt", **bắt buộc ghi chú** của mẫu đó mới gửi duyệt được.
- Dòng chỉ có giá trị mặc định (độ pha loãng -1/-2, điểm nước có sẵn) không bị tính là đã nhập.

## 2. Cần QA xác nhận (app hiện cảnh báo vàng cho Admin)

1. **Phiên bản / ngày hiệu lực lệch giữa tên file và chân trang Excel**: F.035 (file v4.1, chân trang v3 – 09/01/2026), F.039 và F.040 (file v4, chân trang v3 – 09/01/2026) → đang để v4, hiệu lực 09/01/2026.
2. **Không có ngày hiệu lực** (chân trang chép từ F.033): F.038 v1, F.059 v2, F.069 v2 → đang để 04/11/2026.
   Sửa ở **Quản trị → Template → Sửa template → Ngày hiệu lực → Ban hành** (cảnh báo tự hết khi đã đổi ngày).
3. **F.103**: công thức V trung bình và Kết quả là cách hiểu từ tiêu đề cột.
4. **F.033**: chuẩn Process (TPC < 10³, Y&M abs) và EB chỉ áp cho FGs — lấy từ ô ghi chú của file; Liquid FGs không có EB.
5. **F.070**: RO tank xếp nhóm "RO tank (Milli-Q)": TPC ≤ 100, Coliform < 3 (ghi chú gốc không nêu Coliform của RO tank). Đổi nhóm của từng điểm ngay trên phiếu nếu cần.
6. **F.033 sheet "Request form" (External products)** và các biến thể 1/2/3 mặt chưa làm riêng (bản điện tử thêm dòng tùy ý, nên không cần 1/2/3 mặt).
7. Quản trị → Template **chỉ sửa được tên / đơn vị / bắt buộc của cột**, tên ô thông tin, ngày hiệu lực; chuẩn (lim), lựa chọn, công thức nằm trong `lib/templates.js` — đổi thì sửa file đó, **tăng version** của biểu mẫu rồi chạy lại (app tự nâng bản gốc nếu bản đang dùng chưa bị admin sửa).

## 3. Cấu trúc thư mục

| File | Nội dung |
|---|---|
| `server.js` | Express; chỉ nhận yêu cầu có `x-portal-secret`; danh tính `x-portal-*`; schema = `PORTAL_APP` (mặc định `qa_form`) trong `qa_db`; tự chạy `schema.js` khi khởi động; chèn `window.APP_BASE` + bộ Tuỳ chỉnh giao diện (`qa-ui-prefs.js`) vào trang; lỗi 500 có mã CSDL (`pg-err.js`). SAP: tab SAP (mục 6.11) có bộ nối SAP B1 riêng `lib/sap.js`. Quyền: vai trò + phạm vi từ `portal-perms.js`, việc cụ thể từ ma trận quyền (mục 6) |
| `schema.js` | DDL gộp từ các file SQL 16 → 21 của OP_Roasting (submissions, photos, events, templates + trigger chặn sửa bản đã ban hành, ref_images, user_roles, admin_log) + `pp_seen`, `pp_perms`, `app_settings` (09/11/2026) |
| `portal-perms.js`, `public/portal-perms-ui.js` | Bộ quản lý người dùng **dùng chung** — bản gốc ở `QA\_portal_kit`, sửa ở đó rồi chép lại, không sửa riêng ở đây |
| `lib/templates.js` | **21 biểu mẫu** (khai báo cột, công thức, chuẩn, nhóm) |
| `lib/store.js`, `lib/export-xlsx.js` | Kho template có phiên bản; Excel phía máy chủ |
| `public/core.js` | Bộ tính dùng chung máy chủ + trình duyệt: đo lặp (`rep`, khóa `k__2`), dòng con tính (`repCalc`), `sel`, `cfu`, `lim`/`limBy` (chuẩn theo cột chọn), bảng có điểm sẵn (`preset`) |
| `public/app.js`, `app.css`, `export-xlsx.js` | Giao diện (từ OP_Roasting + vẽ dòng con, ô chọn, ảnh mẫu, nhóm CHEM/MICRO) và bố cục Excel |
| `qa_db__qa_form_FULL_v1.0.sql` | Cùng nội dung `schema.js` (để cài tay nếu cần) |
| `CAP-QUYEN-CSDL.sql` | Chỉ chạy khi log báo "permission denied" |
| `node_modules` | express + exceljs + pg (**khác các tab QA khác chỉ có pg** — chép nguyên thư mục này) |

## 4. Cài lên cổng (chưa làm)

1. Server 1: thư mục này đã nằm ở `\\FILE-SERVER\11. iLD Website\QA\QA_Form` (kèm `node_modules`). Thư mục `CHEM LAB\`, `MICRO LAB\` chỉ là biểu mẫu gốc — để lại cũng được, app không đọc.
2. Trang chủ → Quản lý tài khoản → Ứng dụng của phòng **QA** → loại **Node.js**, thư mục `QA_Form`, mã tab **`qa_form`**, tên **QA Form**, cổng **4128** (kiểm còn trống).
3. Server 3 (PowerShell admin, thư mục trang chủ): `.\CAI-DAT-UNG-DUNG.ps1 -Dept QA -App qa_form -Port 4128 …` như các tab QA khác (tài khoản CSDL `qa_rw`, CSDL `qa_db`).
4. Log đầu tiên phải có `PostgreSQL OK: qa_rw@…/qa_db schema qa_form - 0 phieu` rồi `QA Form chay tai …`. Lần đầu app tự nạp 35 biểu mẫu (CSDL đã có 21 biểu mẫu cũ: lần khởi động sau khi cập nhật mã tự thêm 14 biểu mẫu mới, không đụng biểu mẫu cũ).
5. Cấp quyền tab: technician + giám sát = **Sửa**, xem = **Xem**, quản lý biểu mẫu = **Quản lý tab**. Người có quyền Sửa vào được ngay với vai **Technician** (mọi khu). Giám sát: **Quản trị → Người dùng** → chọn **Giám sát (Supervisor)** → **Chi tiết** → bỏ "Tất cả" ở **Khu phụ trách**, tick khu (vd Cầm: CHEM LAB) → 💾 Lưu ở dòng đó. Kiểm lại ở bảng **Giám sát theo khu** đầu trang.
6. Kiểm chỉ đọc sau khi cài: trang `/qa/qa_form/` chứa chữ `portal-perms-ui`; `GET api/forms` trả 35 biểu mẫu.

## 5. Đã thử (giả lập PGlite + proxy giả cổng, 04/11/2026)

- API 29/29 đạt: phân vai, quyền Xem không lập phiếu, tạo F039 ca HC (3 mẫu sẵn), lưu 2 lần đo, máy chủ tự tính lại & chấm Không đạt (lệch 0.2), chặn gửi khi mẫu Không đạt chưa ghi chú, không tự duyệt, trả lại → sửa → gửi lại → duyệt; F035 ảnh giấy lọc gắn đúng mẫu (từ chối mã dòng lạ); F070 12 điểm sẵn, chỉ điểm có kết quả được tính, sau UV 30 > 24 → Không đạt; lọc nhóm MICRO; tìm theo batch trong bảng; Excel 2 phiếu (mẫu 2 dòng con, ô chung gộp), CSV.
- Trình duyệt: chọn nhóm CHEM/MICRO, F039 tự tính + tô đỏ + tự lưu, F042 3 dòng con (% trên sàng), F033 vi sinh, trang Quản trị → Template; sửa template F039 → ban hành v5 giữ nguyên cấu trúc. Không lỗi console.
- **Chưa thử**: trên cổng thật (danh sách người dùng đọc `/api/dept/qa/perms` của trang Home, giao diện trong khung cổng, điện thoại), in trình duyệt, ảnh thật từ camera, Excel mở bằng Excel thật (mới đọc lại bằng openpyxl).

## 6. Quản lý người dùng (09/11/2026, thay Phân vai) — chưa cài lên cổng

Giống các tab QA khác (Daily Gemba, Chem Lab, V&V Plan, RCA…): bộ dùng chung `portal-perms`. Nằm ở **Quản trị → Người dùng** (nút Phân vai trên thanh tiêu đề đã bỏ).

| Quyền tab trên cổng | Vai trò trong QA Form |
|---|---|
| Quản lý tab (trưởng phòng, quản trị cổng) | **Admin** — luôn toàn quyền |
| Sửa | Admin chọn: **Technician** (mặc định, chưa chỉnh cũng là vai này) · **Giám sát (Supervisor)** · **Technician + Giám sát** · **Chỉ xem** (tên vai đổi 10/11/2026; khóa trong CSDL giữ `input` / `approve` / `both`) |
| Xem | **Chỉ xem** |

- **Danh sách người dùng kế thừa từ trang Home** (trình duyệt của Admin gọi `/api/dept/qa/perms`), gộp với người đã mở tab / đã được phân quyền. Phân quyền trước được cho người chưa mở tab. Tên đăng nhập lưu chữ thường.
- **Chi tiết** từng người: **Nhóm biểu mẫu** (CHEM LAB / MICRO LAB) và **Biểu mẫu** (từng mã). Để "Tất cả" là không giới hạn. Ngoài phạm vi: không lập, không duyệt / trả lại, không sửa sau duyệt, không sao chép — nhưng **vẫn xem** mọi phiếu (ô chọn biểu mẫu ghi "ngoài phạm vi — chỉ xem"; dưới tên người dùng hiện phạm vi).
- **Chặn**: tick ô Chặn → người đó không vào được tab (trang báo "Không vào được QA Form"). Admin không tự chặn mình được.
- **Ma trận quyền** (trên bảng người dùng; Lưu là áp dụng ngay, người dùng tải lại trang để thấy). Mặc định:

| Quyền | Technician | Giám sát | Technician + Giám sát | Chỉ xem |
|---|---|---|---|---|
| Lập / điền / gửi duyệt phiếu của mình | ✔ | | ✔ | — |
| Duyệt / trả lại phiếu của người khác | | ✔ | ✔ | — |
| Sửa phiếu đã duyệt (ghi lý do) | | ✔ | ✔ | — |
| Sao chép phiếu (cần quyền Lập) | ✔ | | ✔ | — |
| Xóa bản nháp chưa gửi của mình (cần quyền Lập) | ✔ | | ✔ | — |
| Xuất Excel / CSV | ✔ | ✔ | ✔ | ✔ |

  Chỉ Admin (không tick được): hủy / xóa phiếu đã hủy, mở lại phiếu đã duyệt, sửa template, người dùng, ma trận, nhật ký. Không ai tự duyệt phiếu do mình lập hoặc gửi (chặn cả ở CSDL).
- **Chuyển từ Phân vai**: lần khởi động đầu, nếu `pp_perms` còn trống, app chép vai cũ trong `user_roles` (User input → Người nhập, User approve → Người duyệt), ghi chú "Chuyển từ Phân vai". Bảng `user_roles` giữ nguyên (vẫn ghi người đã mở tab). Đã bỏ API `/api/roles` và việc gọi `/api/app-members`.
- **Thay đổi hành vi so với Phân vai**: người có quyền Sửa mà chưa được chỉnh nay là Người nhập (trước là chỉ xem). Muốn chỉ xem: cấp **Xem** trên cổng, chọn vai Chỉ xem, hoặc chặn.
- **Nhật ký quản trị**: thêm "Phân quyền người dùng" (vai, phạm vi, chặn) và "Đổi ma trận quyền" (từng ô đổi).
- **Kỹ thuật**: bảng `pp_seen`, `pp_perms` (bộ dùng chung), `app_settings` (khóa `perms` = ma trận); `admin_log` thêm 2 loại `user_perm`, `perm_matrix`. API: `/__pp/me|users|set` (bộ dùng chung), `GET/PUT api/admin/perms` (Admin). `api/me` trả `role`, `scope`, `limited`, `canEdit / canApprove / canEditApproved / canCopy / canRemove / canExport`; `api/forms` trả `canCreate` theo phạm vi; `perms` của phiếu thêm `outScope`.
- **Đã thử 09/11/2026** trên giả lập (PGlite + cổng giả có `/api/dept/qa/perms`): kịch bản cũ 29/29 + kịch bản quyền 37/37 đạt (chuyển vai cũ, mặc định Người nhập, Chỉ xem, phạm vi nhóm + mã biểu mẫu khi lập / duyệt / trả lại / sửa sau duyệt / sao chép, Nhập + Duyệt, ma trận đổi có hiệu lực ngay, Chỉ xem không nhận quyền ghi, chặn → API + trang 403, nhật ký); trình duyệt: trang Người dùng, Chi tiết phạm vi, lưu ma trận, màn hình người bị giới hạn, nhật ký. Không lỗi console. **Chưa thử trên cổng thật.**

### 6.1 Giám sát theo khu (10/11/2026)

- **Khu** = nhóm biểu mẫu: CHEM LAB · MICRO LAB · LINE · INCOME. Ở **Chi tiết** của từng người, **Khu phụ trách** quyết định: Technician lập phiếu khu nào, Giám sát duyệt / trả lại / sửa sau duyệt phiếu khu nào. Ví dụ **Cầm = Giám sát, Khu phụ trách CHEM LAB** → chỉ duyệt các biểu mẫu Chem Lab (vẫn xem được phiếu khu khác). Một khu có thể nhiều giám sát; một người có thể giám sát nhiều khu. **Biểu mẫu (giới hạn thêm)** thu hẹp đến từng mã nếu cần.
- **Bảng "Giám sát theo khu"** đầu trang Quản trị → Người dùng: mỗi khu → giám sát, technician; khu chưa có giám sát tô cam (Admin duyệt thay). Cập nhật ngay sau mỗi lần 💾 Lưu.
- **Trên phiếu** (nháp / bị trả lại / chờ duyệt): dòng "Giám sát khu …: tên" để technician biết ai sẽ duyệt.
- **Tab Chờ duyệt** của giám sát có giới hạn khu: mặc định tick **Chỉ khu tôi giám sát** (bỏ tick để xem mọi khu). Số đỏ "cần bạn duyệt" ở tab chỉ đếm phiếu khu mình giám sát; Technician không có số này.
- Không tự duyệt vẫn giữ: Technician + Giám sát không duyệt phiếu do mình lập / gửi.
- **Kỹ thuật**: `GET api/supervisors` (mọi người đọc; từ `pp_perms` + `pp_seen` + ma trận quyền: vai có quyền Duyệt = giám sát; bỏ người bị chặn, quyền Xem, Quản lý tab); `api/submissions?area=mine`; `kpi.to_me` lọc theo khu.

### 6.2 Tab Hướng dẫn (10/11/2026)

Tab **Hướng dẫn** (mọi người đều thấy, cạnh Đã hủy): hướng dẫn ngắn 5 bước cho **Technician** (lập → điền → ô đỏ ghi chú → gửi → sửa phiếu bị trả lại) và **Giám sát** (Chờ duyệt theo khu → Phê duyệt / Trả lại → không tự duyệt → sửa sau duyệt → xuất Excel), kèm ý nghĩa trạng thái phiếu. Dòng đầu ghi vai + khu phụ trách của người đang xem; phần đúng vai hiện trước. Nội dung nằm trong `public/app.js` (hàm `guideTab`) — đổi tên nút / quy trình thì sửa luôn ở đây. Sửa kèm: ô tick "Chỉ khu tôi giám sát" ở tab Chờ duyệt hiển thị đúng cỡ.

### 6.3 Trang Người dùng tinh gọn (11/11/2026) — thay mô hình vai ở 6 / 6.1

**Quản trị → Người dùng** (từ 11/11/2026 là tab **Người dùng** riêng, mục 6.5) giờ có 3 phần:

1. **Giám sát theo khu** (việc chính): mỗi khu CHEM LAB / MICRO LAB / LINE / INCOME một dòng → ô **+ Thêm giám sát…** để chọn người, nút **×** để gỡ. Lưu ngay. Khu chưa có giám sát viền cam (Admin duyệt thay). Ví dụ: dòng CHEM LAB → chọn Cầm.
2. **Người dùng**: Vai **Technician** (mặc định) / **Không lập phiếu** (chỉ giám sát, xem) / **Chỉ xem**; **Khu lập phiếu** mặc định *Mọi khu* (bấm *Giới hạn…* để bật / tắt từng khu); **Khu giám sát** chỉ đọc (sửa ở phần 1); **Chặn**. Đổi là tự lưu.
3. **Nâng cao: ma trận quyền** (gập sẵn): cột Technician / Giám sát / Chỉ xem. Mặc định đã đúng, thường không cần đổi.

**Mô hình quyền mới** (mỗi người 2 phạm vi độc lập, thay "Khu phụ trách" dùng chung):

| | Lưu ở | Ý nghĩa |
|---|---|---|
| Khu lập phiếu | `pp_perms.scope.groups` (null = mọi khu) | Technician được lập / sửa nháp / sao chép phiếu của khu này |
| Khu giám sát | `pp_perms.scope.sup` (rỗng = không giám sát) | Được duyệt / trả lại / sửa sau duyệt phiếu của khu này |

- Giám sát **không còn là vai riêng**: một Technician gán làm giám sát CHEM vẫn lập phiếu mọi khu (trước đây bị giới hạn theo khu phụ trách). Vai "Technician + Giám sát" và phạm vi "Biểu mẫu (giới hạn thêm)" đã bỏ.
- Nhãn vai trên đầu trang ghép tự động, vd *Technician · Giám sát CHEM LAB*.
- User approve cũ (chuyển từ Phân vai) → *Không lập phiếu* + giám sát mọi khu. Vai "both" cũ (chỉ có trên giả lập) đọc thành Technician.
- Kỹ thuật: `server.js` hàm `can(u, quyền, mã biểu mẫu)` (cột Technician áp trên Khu lập phiếu, cột Giám sát trên Khu giám sát); `api/forms` trả `canCreate` + `canApprove` từng biểu mẫu; `api/supervisors` đọc `scope.sup`. Trang Người dùng tự vẽ (`usersPage`, `renderMatrix` trong `app.js`), vẫn dùng `/__pp/users`, `/__pp/set` và `PortalPerms.homeList` của bộ dùng chung — không còn gọi `PortalPerms.mount`.
- **Đã thử 11/11/2026** trên giả lập: API cũ 29/29, quyền mới 33/33 (Technician mặc định, Không lập phiếu, Chỉ xem, 2 phạm vi độc lập, duyệt / trả lại / sửa sau duyệt chỉ trong khu giám sát, không tự duyệt, Chờ duyệt + số cần duyệt theo khu, danh sách giám sát, đổi vai Chỉ xem bỏ khu giám sát, ma trận 3 cột, chặn), biểu mẫu mới 34/34; trình duyệt: gỡ / thêm giám sát, giới hạn khu lập phiếu, ma trận gập, không lỗi console. **Chưa thử trên cổng thật.**

### 6.4 Tìm biểu mẫu thông minh + "Hay dùng" (11/11/2026)

Tab **Lập phiếu** có ô **Tìm biểu mẫu** trên cùng khung chọn:
- Gõ **mã** (`39`, `F158`, `QA.F.176`, `IN04`), **tên** tiếng Việt / Anh, **không cần dấu** ("do am", "can ky thuat", "tu dong"), hoặc **chỉ tiêu / tên cột** ("pH", "conductivity", "UD-001", "Sediment"). Nhiều từ = phải khớp đủ các từ.
- Thứ tự: trùng mã → trùng cả từ trong tên → đầu từ → chứa trong tên → tên khu → tên cột / chỉ tiêu (hiện "khớp: …" để biết vì sao ra kết quả); cộng điểm cho biểu mẫu người đó hay dùng. Tối đa 8 kết quả, có nhãn khu, "đã dùng n", "chỉ xem" (ngoài khu lập phiếu).
- Bàn phím: ↑ ↓ chọn, **Enter** mở, Esc xoá. Bấm vào ô trống → hiện danh sách "Bạn hay dùng".
- Hàng **Hay dùng** (dưới ô tìm): tối đa 5 biểu mẫu chính người đăng nhập lập nhiều nhất trong **180 ngày** (giảm dần theo độ cũ, ~30 ngày giảm một nửa). **Ghi nhớ theo tài khoản trên máy chủ** (đếm phiếu đã lập trong CSDL) → đổi máy / trình duyệt vẫn đúng, không cần lưu thêm gì. Người chưa lập phiếu nào thì không có hàng này.
- Kỹ thuật: `api/forms` trả thêm `use {n, at}` (phiếu `created_by` = người đang xem, kể cả nháp đã xoá) và `kw` (tên cột, ô thông tin, lựa chọn, chỉ tiêu có sẵn, tần suất — tính sẵn theo phiên bản biểu mẫu). Tìm kiếm chạy trên trình duyệt (`searchForms`, `finder` trong `app.js`). Sửa kèm: khung chọn biểu mẫu xếp 1 cột khi màn hình < 760 px.
- **Đã thử 11/11/2026** trên giả lập: API 29 + 33 + 34 đạt; trình duyệt: "do am", "39", "conductivity", "can ky thuat", "UD-001", từ không có → báo trống, ↓ + Enter mở F158, hàng Hay dùng theo số phiếu đã lập; không lỗi console. **Chưa thử trên cổng thật.**

### 6.5 Tab Người dùng riêng + Chữ ký (11/11/2026)

- **Người dùng** nay là **tab riêng** (chỉ Admin thấy), cạnh tab Quản trị; Quản trị còn Template chuẩn + Nhật ký. Nội dung như mục 6.3 (`#/admin/users` cũ tự chuyển sang `#/users`).
- Bảng người dùng có cột **Chữ ký**: ảnh nhỏ / "🔗 RCA" / "Chưa có" + nút ✍ **Thêm / Sửa** mở hộp thoại:
  - **Chức vụ** (in kèm tên khi cần);
  - **Vẽ** trực tiếp vào khung (chuột / bút / ngón tay) hoặc **📁 Tải ảnh** PNG / JPG (tự thu nhỏ ≤ 600 × 200);
  - **📥 Lấy từ RCA** / **📥 Lấy từ V&V**: chép chữ ký đang có trong Nhóm ký của app RCA / V&V Plan của chính tài khoản đó → xem trước → Lưu (thành bản riêng của QA Form; V&V "dùng chung RCA" thì lấy bên RCA);
  - **🔗 Dùng chung chữ ký RCA** (liên kết: đổi bên RCA thì QA Form tự dùng chữ ký mới);
  - **Xoá ảnh chữ ký**.
- Nút **📥 Lấy chữ ký từ RCA / V&V cho người chưa có** (thanh tìm của bảng): chép một lần cho mọi tài khoản có chữ ký bên RCA (ưu tiên) hoặc V&V Plan mà chưa có chữ ký ở QA Form; chạy lại không chép trùng.
- **Mỗi người tự cập nhật** chữ ký của mình bằng nút **✍ Chữ ký** trên đầu trang (Technician, Giám sát) — cùng hộp thoại; chỉ sửa được chữ ký của chính mình.
- **In lên phiếu**: khi **Gửi duyệt** máy chủ chụp chữ ký hiện hành của người gửi (Người thực hiện), khi **Phê duyệt** chụp chữ ký người duyệt (Người kiểm tra) → hiện trên dòng ký của phiếu và trong **Excel** (ảnh ở cuối mỗi nửa dòng ký). Ảnh lưu bất biến (`sig_images`) nên **đổi chữ ký sau này không đổi phiếu đã ký**; chữ ký RCA cũng được chép sang lúc ký. Mở lại phiếu đã duyệt thì bỏ chữ ký người duyệt. Người chưa có chữ ký: dòng ký chỉ ghi tên như trước.
- Nhật ký quản trị: loại **Chữ ký** (ảnh mới, chép từ RCA / V&V, dùng chung RCA, chức vụ, xoá ảnh, lấy hàng loạt).
- Kỹ thuật: bảng `sig_images` (ảnh, nguồn own / rca / vv), `signers` (chức vụ, ảnh hiện hành, use_rca), cột `submissions.submit_sig` / `approve_sig` (schema.js tự thêm). API `GET/PUT api/signers[/:username]`, `POST api/signers/import` (Admin), `GET api/sig/:id`, `GET api/ext-sig/:username?app=rca|vv`, `api/me.mySig`. Đọc RCA / V&V Plan **chỉ đọc** schema `qa_rca` / `qa_validation_plan` cùng CSDL `qa_db` (đổi bằng biến `RCA_SCHEMA`, `VV_SCHEMA`); không đọc được thì nút báo lỗi, phần khác vẫn chạy.
- **Đã thử 11/11/2026** trên giả lập (có schema RCA / V&V giả): API 29 + 33 + 34 + chữ ký 23 + lấy từ RCA / V&V 14 đạt; trình duyệt: tab riêng, cột Chữ ký, vẽ + lưu, lấy từ V&V (người không có → báo rõ), chữ ký trên dòng ký phiếu, Excel có 2 ảnh chữ ký. **Chưa thử trên cổng thật** (cần qa_rw đọc được schema qa_rca / qa_validation_plan — như V&V Plan đang đọc RCA).

### 6.6 Tab Truy xuất (12/11/2026)

Tab **Truy xuất** (mọi người đều thấy, cạnh Đã hủy) tìm **mọi biểu mẫu ĐÃ DUYỆT ở tất cả các khu** có cùng thông tin:

| Cách | Nhập | Khớp |
|---|---|---|
| **Theo Batch No.** | Batch No. (≥ 3 ký tự), lọc Khu nếu cần | Mọi ô của phiếu chứa Batch đó: cột Batch code của bảng mẫu, "Số mẻ / Batch Code" của phiếu Release, "Batch / MFG" của F.156, Batch lot vi sinh… (không phân biệt hoa thường, bỏ khoảng trắng) |
| **Theo PO · Ngày · Ca** | PO (tùy chọn), Từ ngày – Đến ngày, Ca, Khu | Ngày thực hiện + ca của phiếu; PO tìm trong mọi ô (hiện chủ yếu ở phiếu Release) |

- Kết quả **nhóm theo khu** (CHEM LAB · MICRO LAB · LINE · INCOME, có số đếm, bấm để nhảy tới), mỗi dòng: số phiếu, biểu mẫu, ngày · ca, **khớp ở** (vd "Mẫu 1 · Batch code = 62600083F1", phần trùng tô vàng) hoặc Đạt / Không đạt, người duyệt. Bấm dòng để mở phiếu, nút **Về Truy xuất** giữ nguyên kết quả.
- Nút **Tải về Excel**: file `QA_Form_TruyXuat_<batch>_<ngày>.xlsx` gồm sheet **Truy xuất** tổng hợp đặt đầu (khu, số phiếu, biểu mẫu, ngày, ca, vị trí khớp, người thực hiện, người duyệt) + mỗi phiếu 1 sheet theo bố cục giấy (có chữ ký). Tối đa 100 phiếu / lần; kết quả hiện tối đa 300 phiếu mới nhất.
- Chỉ phiếu **đã duyệt** (không có nháp, chờ duyệt, đã hủy). Ai xem được phiếu đều dùng được; tải về cần quyền Xuất Excel (ma trận quyền).
- Kỹ thuật: `GET api/trace?mode=batch|po&batch=&po=&from=&to=&shift=&group=` (lọc thô bằng SQL ILIKE trên header + data, rồi dò từng ô theo template — `traceHits` — để bỏ khớp nhầm tên khoá và lấy nhãn vị trí); `api/export.xlsx?ids=…&trace=<tiêu đề>&term=<batch/PO>` thêm sheet tổng hợp (`orderNo = 0`).
- **Đã thử 12/11/2026** trên giả lập: API cũ đều đạt + truy xuất 19/19 (Batch đầy đủ / một phần, Release, F.156 bảng 2, quá ngắn, không có, không khớp tên khoá, lọc khu, PO, ngày, ngày + ca, khoảng ngày, PO sai ngày, không điều kiện, không lẫn phiếu chờ duyệt, file Excel có sheet Truy xuất đầu); trình duyệt: tìm Batch, tìm theo tháng ra 4 khu, mở phiếu → Về Truy xuất giữ kết quả; không lỗi console. **Chưa thử trên cổng thật.**

### 6.7 Bỏ ô Date / Shift ở đầu phiếu — theo bản gốc `QA_FormUpdated` (12/11/2026)

Trước đây mọi biểu mẫu có ô **Date / Shift** ở góc phải đầu phiếu (chép từ OP_Roasting). Bản gốc QA không có ô này → đã bỏ: đầu phiếu chỉ còn logo + tên biểu mẫu (Excel giữ "Số phiếu" ở góc phải để tra cứu). Không biểu mẫu QA nào có **Ca** → bỏ Ca khỏi lập phiếu, sao chép, bộ lọc, Truy xuất (tab Truy xuất còn "Theo PO · Ngày").

Ngày nằm đúng chỗ của bản gốc (đối chiếu từng file trong `QA_FormUpdated`):

| Nhóm | Ngày ở đâu | Bổ sung theo bản gốc |
|---|---|---|
| CHEM LAB (15) | Cột **Ngày thực hiện** từng mẫu | Cột **Tuần** trước Ngày thực hiện (F035, F040, F042, F044, F046, F048, F049); cột **Người thực hiện** cuối bảng (F049: "Người kiểm") |
| MICRO LAB | F033 / F069 / F070 / F171: ô **Analysis Date** (+ **Analyzed by**) trong khung thông tin; F059: Sampling date; F054: cột Date | Thêm Analysis Date, Analyzed by |
| LINE | Release: ô **Ngày kiểm tra / Inspection Date** (bắt buộc) trong Thông tin sản phẩm; F156: ô **Date (lab scale)** + cột Date bảng 2 | |
| CHEMLAB mới, INCOME | Cột Date / Ngày thực hiện từng dòng; IN04 tủ đông: ô **Month / Year**; IN06: không có ngày | |

- **Ngày của phiếu** (danh sách, lọc Từ ngày – Đến ngày, Truy xuất theo ngày) = ô ngày đầu tiên có giá trị (Analysis Date, Inspection Date, Month/Year…), hoặc **ngày sớm nhất** trong cột ngày của bảng; không có ngày thì = ngày lập phiếu. Máy chủ tính lại mỗi lần lưu. **Số phiếu** vẫn theo ngày lập (vd F039-261112-01).
- Sao chép phiếu không còn hỏi ngày / ca (ngày lập = hôm nay; ngày trong phiếu chép theo phiếu gốc để sửa lại).
- Kỹ thuật: mọi biểu mẫu có `noHead: true`, `header: []`; ô / cột ngày đánh dấu `docDate` (`docMonth` cho Month + Year); `server.js` `cleanHeader` (noHead: chỉ giữ ngày lập, ca rỗng — bỏ qua date / shift máy khách gửi) và `workDate()`; `api/forms` trả `noHead`; `store.validate` không tự thêm lại Date / Shift khi Admin sửa template. Chưa cài lên cổng nên **không cần đổi phiên bản** biểu mẫu.
- **Đã thử 12/11/2026** trên giả lập: 7 bộ thử API đạt (cũ 29, quyền 33, biểu mẫu mới 34, chữ ký 23, RCA / V&V 14, truy xuất 19, bỏ Date / Shift 15 — ngày theo cột Ngày thực hiện sớm nhất, Sampling / Analysis Date, Inspection Date, Month / Year, F156, IN06 = ngày lập, máy chủ bỏ qua date / shift gửi lên, sao chép không cần ngày / ca); trình duyệt: F035 đầu phiếu không còn ô Date / Shift, cột Tuần → Ngày thực hiện → Mô tả → Batch code; Excel không còn Date / Shift. **Chưa thử trên cổng thật.**

### 6.8 Phiếu dùng nhiều ngày / nhiều ca / nhiều PO vẫn truy xuất ra (12/11/2026)

- Mỗi lần lưu, máy chủ ghi **khoảng ngày của phiếu**: `work_date` = ngày đầu, `date_to` = ngày cuối, lấy từ **mọi** ngày ghi trong phiếu (ô Analysis / Sampling / Inspection Date, cột Ngày thực hiện / Date từng dòng, IN04 = Month / Year + số ngày của dòng có số liệu). Danh sách hiện "01/11/2026 – 09/11/2026".
- **Truy xuất theo ngày**: phiếu ra nếu **ít nhất 1 dòng** có ngày trong khoảng tìm (phiếu có ngày đầu – cuối bao quanh nhưng không có dòng ngày đó thì không ra), kèm vị trí "Dòng 2 · Ngày thực hiện = 05/11/2026". Bộ lọc Từ ngày – Đến ngày ở tab Chờ duyệt / Đã duyệt / Excel cũng dùng khoảng ngày (giao nhau).
- **Truy xuất theo Ca** (ô Ca trở lại trong "Theo PO · Ngày · Ca"): dò các ô chữ ghi ca trong phiếu ("Ca 3", "Shift 2", "C2", "HC" / "Hành chính"), vd cột Time / Ca của F.171; phiếu không ghi ca thì không ra khi lọc ca. Lọc riêng Ca (không cần ngày / PO) được.
- **PO / Batch**: dò mọi ô nên phiếu có nhiều PO / batch (vd mỗi mẫu một PO) tìm theo PO / batch nào cũng ra, kèm mẫu khớp.
- Ngày và ca được kiểm **độc lập** (một dòng khớp ngày, dòng khác khớp ca thì phiếu vẫn ra); vị trí khớp ghi rõ từng dòng để người xem đối chiếu.
- File Excel Truy xuất: cột Vị trí khớp gồm cả dòng khớp ngày / ca (tham số `dfrom`, `dto`, `dshift`).
- Kỹ thuật: `docDates()`, `dateSpan()`, `traceMatch()`, `shiftHits()` trong `server.js`; cột `submissions.date_to` (schema.js tự thêm; phiếu cũ chưa lưu lại thì coi date_to = work_date); IN04 cột Day có `docDay`.
- **Đã thử 12/11/2026** trên giả lập: 7 bộ thử cũ đạt + nhiều ngày / ca / PO 19/19 (sổ cân 3 ngày: tìm ngày giữa có / không có dòng, ngày cuối, khoảng; tab Đã duyệt lọc ngày cuối; phiếu 2 PO mỗi PO đều ra, PO + ngày, batch mẫu 2; F.171 Ca 3 / Ca 1 ra, Ca 2 không, ngày + ca; IN04 ngày 20/10 ra, 10/10 không; Excel có vị trí khớp ngày); trình duyệt hiện khoảng ngày + dòng khớp. **Chưa thử trên cổng thật.**

### 6.9 Cổng vẫn thấy ô Date / Ca — template trong CSDL chưa cập nhật (12/11/2026)

- **Kiểm trên cổng 12/11/2026**: mã mới đã chạy (có Truy xuất, Người dùng, API trả `noHead`) nhưng **template trong CSDL vẫn là bản cũ** (F039 v4 còn header Date / Ca, thiếu cột Ngày thực hiện). Nguyên nhân: template nạp vào CSDL lần khởi động đầu; `ensure()` chỉ nâng cấp khi **số phiên bản tăng** — các sửa 12/11 giữ nguyên phiên bản (đúng mã bản giấy) nên không được áp. (Ghi chú cũ ở mục 6.7 "không cần đổi phiên bản" là sai vì tab đã được cài.)
- Trên cổng lúc kiểm: 2 phiếu nháp (F039, F040 ngày 10/11), 0 chờ duyệt / đã duyệt, Admin chưa tự sửa template nào.
- **Sửa**: `lib/store.js` `ensure()` mỗi lần khởi động so nội dung từng template gốc đang dùng (**"Hệ thống" ban hành, cùng phiên bản**) với `lib/templates.js`; khác thì **cập nhật tại chỗ** (ghi nhật ký quản trị `template_seed / refresh`). Template Admin đã tự sửa + ban hành **không bị đụng**. Trigger `templates_guard` (schema.js) vẫn chặn sửa template đã ban hành, chỉ cho qua khi chính bước này bật `SET LOCAL qaform.seed_refresh = on`. Từ nay sửa `lib/templates.js` (cùng phiên bản) rồi cập nhật code là cổng tự áp.
- Phiếu đã lập theo template đó hiện theo nội dung mới (2 phiếu nháp trên cổng: không còn ô Date / Ca, các cột mới để trống).
- **Đã thử trên giả lập** với CSDL giả lập trạng thái cổng (35 template kiểu cũ, F040 giả "Admin sửa"): khởi động → 34 template cập nhật, F040 giữ nguyên; nạp lại không cập nhật lặp; phiếu F039 mới không có Date / Ca; 8 bộ thử API đạt.
- **Cần làm trên cổng**: trang QA → Quản lý → dòng QA Form → **Cập nhật code & chạy lại**; sau khi chạy, mở QA Form → Quản trị → Nhật ký quản trị phải có dòng "Nạp template gốc · refresh".

### 6.10 Xuất JSON tra cứu cho app QA Traceability (11/11/2026) — chưa cài lên cổng

- Tab **Truy xuất** có thêm nút **Xuất JSON tra cứu** (chỉ người có quyền xuất). `GET api/trace-export.json?from&to&group`: phiếu **đã duyệt** có khoảng ngày giao với Từ – Đến (bỏ trống = 180 ngày gần nhất, theo Khu đang chọn), kèm template **đúng phiên bản** của từng phiếu; tối đa 5000 phiếu / lần (`truncated`), không kèm ảnh / chữ ký.
- App `QA_Traceability/index.html` (mở file offline) → tab **🔎 Tra cứu** → **Nạp file JSON QA Form** → chạy lại đúng logic `traceHits / shiftHits / docDates / traceMatch` ở trình duyệt (dữ liệu lưu IndexedDB). Đổi logic truy xuất ở server.js thì sửa cả bản chép trong Traceability (`TVEng`).
- Chưa thử endpoint trên giả lập PGlite (chỉ `node --check`); bên Traceability đã thử bằng file JSON dựng từ 35 template thật.

### 6.11 Tab SAP (13/11/2026) — chưa cập nhật lên cổng

Tab **SAP** (mọi người đều thấy, cạnh Truy xuất): bảng dữ liệu lấy từ SAP nhà máy, đúng 10 cột của `SAP TEMPLATE.xlsx`:
**ITEMCODE · ITEMNAME · BATCH · PO · SSCC · QTY · DOCDATE · DOCTIME · MNFDATE · EXPDATE** — mỗi dòng một pallet (SSCC).

- **Nạp dữ liệu** (Admin, Giám sát):
  - **Nhập Excel**: file .xlsx theo mẫu (dòng tiêu đề có ITEMCODE và PO, ở dòng nào cũng được; nút **Tải mẫu** cho file trống). Dùng được ngay.
  - **Tải từ SAP** (12/11/2026, nối SAP B1 Service Layer giống OP_Roasting, **chỉ đọc**): lấy các **PO còn Open** (trạng thái nằm ở **UDF “PO Status”** trên lệnh sản xuất: **trống hoặc `Released` = còn Open**; `Completed` / `Closed` thì bỏ) và các **pallet (SSCC) đã nhập kho** của những PO đó. Mỗi PO Open có ít nhất 1 dòng (ITEMCODE + ITEMNAME + PO, "mới tạo BOM"); khi có pallet thì dòng tạm tự bị thay. Bấm lại bao nhiêu lần cũng không trùng (khoá SSCC). **PO đã Closed không bị xoá** khỏi bảng (giữ lịch sử truy xuất) — chỉ ngừng được cập nhật.
    Nguồn pallet (`palletSource`): `goodsReceipt` (mặc định) = phiếu **Goods Receipt from Production** (InventoryGenEntries) có dòng gắn lệnh SX; mỗi lô (batch) = 1 pallet: BATCH, QTY, MNFDATE, EXPDATE từ lô, DOCDATE / DOCTIME từ phiếu, SSCC từ trường UDF `ssccField` (ở lô, dòng hoặc đầu phiếu). `sqlQuery` = một **SQL Query** có sẵn trong SAP (`sqlQueryName`) trả về cột đúng tên 10 cột mẫu (chỉ giữ PO còn Open). `none` = chỉ lấy ITEMCODE + PO.
    Dòng nhập kho **không có SSCC** bị bỏ qua và có báo số dòng.
  - **Cấu hình ở Server 3** (làm giống OP_Roasting, mục "Kết nối SAP Business One" của HUONG-DAN OP_Roasting): chép `sap.config.json.example` thành **`sap.config.json`** cạnh `server.js` rồi điền `url`, `company`, `user` (tài khoản **chỉ đọc**, vd `SAP_READONLY_USER`: quyền xem Production Order, Goods Receipt, Item Master Data), `password`, `poStatusField` (tên UDF trạng thái PO — **để trống thì tự dò theo nhãn `poStatusLabel` = “PO Status”**, cần tài khoản SAP đọc được danh sách UDF; nếu không đọc được thì điền tên `U_...` vào đây), `poOpenValues` (giá trị nghĩa là còn mở; mặc định `["", "Released"]`, `""` = để trống), `ssccField`. Script cập nhật code **không ghi đè** `sap.config.json`. Khởi động lại dịch vụ `iLD Svc QA-qa_form`; nhật ký phải có dòng `SAP: bat (...)`.
  - **Chẩn đoán** (Admin): mở `.../qa/qa_form/api/sap/diag` khi đã đăng nhập — cho xem đăng nhập, số PO Open, **1 PO mẫu và 1 phiếu nhập kho mẫu với đầy đủ tên trường UDF** để đối chiếu `poStatusField` / `ssccField`. Không trả mật khẩu.
  - Lỗi hay gặp: *SAP không hiểu bộ lọc PO Open* (sai tên UDF trạng thái), *không có SSCC* (sai `ssccField`), *Đăng nhập SAP thất bại* (sai CompanyDB / user / mật khẩu), *Không kết nối được* (Server 3 không tới cổng 50000 của SAP). Vẫn dùng được `SAP_FEED_URL` cũ nếu không có `sap.config.json`.
- **Quy tắc**: ITEMCODE + PO **bắt buộc** (dòng thiếu bị bỏ qua, có báo dòng nào); các cột khác được trống — dòng "mới tạo BOM" chỉ có ITEM CODE + PO vẫn nhận, khi có pallet (SSCC) của PO + ITEM CODE đó thì dòng tạm tự bỏ. **Trùng SSCC → cập nhật**, không tạo dòng trùng; ô trống ở lần nạp sau không xoá giá trị đã có.
- **Xem**: tìm theo Item code / tên / Batch / PO / SSCC, lọc DOCDATE, tổng số dòng · PO · batch · QTY, 100 dòng / trang, mới nhất trước. **Xuất Excel** theo bộ lọc (đúng mẫu, nhập lại được; tối đa 20 000 dòng).
- Nhật ký quản trị: "Nạp dữ liệu SAP" (nguồn, thêm / cập nhật / bỏ qua).
- Kỹ thuật: bảng `sap_rows` (khoá `rkey` = `S:<SSCC>` hoặc `P:<PO>|<ITEMCODE>|<BATCH>`); API `GET api/sap`, `POST api/sap/import`, `POST api/sap/pull`, `GET api/sap/template.xlsx`, `GET api/sap/export.xlsx`. Tối đa 5 MB / 20 000 dòng mỗi lần nạp.
- **Chưa làm**: tự động tải định kỳ; nối dữ liệu SAP vào biểu mẫu / Truy xuất; cần xác nhận với IT/SAP: tên UDF trạng thái PO, giá trị Open, nơi lưu SSCC (UDF ở dòng nhập kho hay bảng riêng).
- **Đã thử 13/11/2026** trên giả lập (SAP giả trả JSON): 17/17 — nhập đúng file mẫu 20 dòng (đúng từng cột, giờ 03:54), nhập lại không trùng, Tải từ SAP (trùng SSCC cập nhật QTY, giờ 354 → 03:54, dòng mới tạo BOM, bỏ dòng thiếu PO), tìm batch, lọc ngày, tải mẫu, xuất rồi nhập lại, file sai, quyền, nhật ký; 8 bộ thử cũ đạt; trình duyệt OK. **Chưa thử với SAP thật và trên cổng.**
- **Đã thử 12/11/2026** (bộ nối SAP B1): `node test\sap.test.js` (SAP B1 giả lập: đăng nhập + ROUTEID, tự đăng nhập lại khi hết phiên, phân trang `nextLink`, PO Closed bị bỏ, chỉ lấy dòng nhập kho từ lệnh SX, thiếu SSCC thì báo, sai UDF thì báo rõ, SQL Query, không lộ mật khẩu) đạt; chạy server thật với PostgreSQL: tải 2 lần không trùng, dòng tạm được thay bằng pallet, chẩn đoán chỉ Admin, người chỉ xem bị chặn. **Chưa thử với SAP thật.**

### 6.12 Bấm vào ô ngày / giờ tự lấy ngày giờ hiện tại (18/11/2026) — chưa cập nhật lên cổng
- Mọi ô kiểu ngày (`dd/mm/yy`) và giờ (`hh:mm`) trong phiếu — cột của bảng, bảng mẫu lặp, ô thông tin (Analysis Date, Inspection Date, Sampling date, Thời gian vào lò…): **bấm vào ô đang trống** → tự điền ngày hôm nay / giờ hiện tại (giờ Việt Nam). Chữ vừa điền được bôi đen, gõ luôn là thay bằng giá trị khác.
- Ô **đã có giá trị** bấm vào không bị ghi đè. Chỉ khi bấm chuột / chạm; đi qua bằng phím Tab không tự điền. Ô chỉ xem (phiếu đã gửi / đã duyệt) không đổi.
- Áp cho cả ô không phải "ngày làm" (Expire Date, MFG, Ngày sản xuất): bấm vào cũng điền hôm nay → gõ đè ngày đúng.
- Sửa kèm: `todayVN()` trước đây tính sai trên máy đặt múi giờ VN (0–7h sáng ra ngày hôm trước) → nay = UTC+7.
- Kỹ thuật: `autoNow(inp, type)` trong `public/app.js`, gắn ở `recRow`, `gridInput`, `fld` (gridBody). Không đổi server / CSDL / template.
- **Đã thử 18/11/2026** trên giả lập: IN02 (Date + Time từng dòng: tự điền 18/11/26, giờ gõ đè 07:15, lưu nháp đúng xuống máy chủ), F033 ô Analysis Date, F103 cột Ngày thực hiện mẫu lặp; bấm lại ô đã có giá trị không đổi. **Chưa thử trên cổng** — cần "Cập nhật code & chạy lại".

### 6.13 Tab History changes (18/11/2026) — chưa cập nhật lên cổng
- Tab mới **History changes** (`#/history`, mọi người thấy) có 2 mục:
  - **Sửa thông tin phiếu (record)**: Sửa sau duyệt (giá trị trước → sau từng ô), Mở lại, Trả lại, Hủy phiếu — thời gian, phiếu (bấm để mở), người thực hiện, lý do.
  - **Sửa biểu mẫu (form)**: Nạp / nâng cấp template gốc (Hệ thống), Lưu nháp, Duyệt & ban hành (vX → vY + ghi chú), Hủy nháp.
- Lọc: Từ ngày / Đến ngày (giờ VN), Biểu mẫu. Tối đa 500 dòng mới nhất. Technician chỉ xem lịch sử phiếu của mình (theo quyền xem phiếu như các tab khác).
- Sửa kèm: "Sửa sau duyệt" của biểu mẫu dạng bảng trước đây chỉ ghi "Bảng …: n dòng → n dòng (Dòng 2)"; nay ghi **từng ô** "Dòng 1 · Temperature: 25 → 24.5", dòng thêm / xóa kèm nội dung; tối đa 60 ô mỗi bảng. Áp cho lần sửa từ bản này trở đi (lần sửa cũ giữ cách ghi cũ). Cũng hiện trong "Nhật ký phê duyệt" của phiếu.
- Kỹ thuật: `GET api/history?kind=record|form&from&to&form` (server.js; đọc bảng `events` + `admin_log`, không thêm bảng / cột); `historyTab()` trong `public/app.js`; `diffDoc` nhánh grid.
- **Đã thử 18/11/2026** trên giả lập: trả lại → gửi lại → duyệt → sửa sau duyệt (đổi ô + thêm dòng + ô thông tin) → mở lại → hủy: đủ 4 loại; lọc ngày / biểu mẫu; lưu nháp + ban hành F033 v2 → v3 hiện ở mục form. **Chưa thử trên cổng** — cần "Cập nhật code & chạy lại".

### 6.14 Audit tuân thủ (18/11/2026) — chưa cập nhật lên cổng
Theo 5 yêu cầu của QA (định dạng ngày, sửa phiếu đã duyệt, nâng version, footer, tần suất).
1. **Ngày dd/mm/yyyy**: ô ngày trong phiếu tự điền `18/11/2026`; gõ `1/11/26` rời ô → `01/11/2026`; ngày sai (31/02) tô đỏ, máy chủ chặn gửi duyệt / yêu cầu sửa. Phiếu cũ `18/11/26` hiển thị và xuất Excel thành `18/11/2026` (dữ liệu không đổi). Mọi ô lọc ngày (Danh sách, Truy xuất, SAP, History, Tần suất) là ô `dd/mm/yyyy` của app (không theo ngôn ngữ trình duyệt) + nút lịch. Đơn vị cột "dd/mm/yy" hiển thị "dd/mm/yyyy".
2. **Sửa phiếu đã duyệt = Yêu cầu sửa → duyệt**: người lập (Technician) hoặc giám sát khu bấm **Yêu cầu sửa** → sửa → **Gửi yêu cầu sửa** (lý do). Giám sát khu / Admin **khác người yêu cầu và khác người gửi phiếu** bấm **Duyệt sửa** hoặc **Từ chối** (tab Chờ duyệt có mục "Yêu cầu sửa phiếu đã duyệt", số trên tab cộng thêm). Trong lúc chờ phiếu giữ bản đã duyệt; mỗi phiếu chỉ 1 yêu cầu chờ; người gửi rút được. Duyệt: áp giá trị mới, Rev +1, chữ ký duyệt = người duyệt sửa, lưu bản trước, **ô đã sửa tô xanh** trên phiếu (rê chuột: cũ → mới, người yêu cầu, người duyệt) và trong Excel. Lịch sử: History changes (Yêu cầu sửa / Duyệt sửa / Từ chối / Rút) + Nhật ký phê duyệt của phiếu. API cũ `PUT approved-edit` trả 410.
3. **Nâng version = Manager duyệt**: Admin sửa → Lưu nháp → **Gửi Manager duyệt** (ghi nội dung) → bản nháp khóa → Manager (khác người gửi) mở tab Chờ duyệt → "Biểu mẫu chờ Manager duyệt" → bảng so sánh (phần đề nghị **tô xanh**) → **Duyệt & ban hành** (version +1, **Effective date = ngày duyệt**) hoặc **Từ chối** (lý do). Phiếu lập theo version mới tô xanh cột / ô đã đổi trong **30 ngày** đầu. Manager chọn ở tab Người dùng → thẻ "Manager duyệt biểu mẫu" (trống = Trưởng phòng, vai head trên cổng). Trình sửa biểu mẫu dạng bảng nay sửa được **tiêu chuẩn min – max** của cột số. Nhật ký: History changes → Sửa biểu mẫu.
   - **Bỏ** cơ chế 12/11 tự cập nhật nội dung bản đang dùng: trigger `templates_guard` không còn ngoại lệ; khi mã nguồn (`lib/templates.js`) đổi, ứng dụng tạo **bản nháp "Hệ thống" chờ Manager duyệt** (mỗi nội dung đề xuất 1 lần, dấu vân tay ở `app_settings.seed_seen`; lần đầu không đề xuất "về bản gốc" cho biểu mẫu Admin đã tự ban hành).
4. **Footer khi in**: mỗi trang in từ trình duyệt có chân trang trái `QA.F.xxx · Ver n · Effective date: dd/mm/yyyy · số phiếu`, phải `Trang x/y` (Chrome / Edge mới — CSS @page). Excel: chân trang tương tự + Effective date; biểu mẫu dạng bảng dài in nhiều trang (bỏ ép 1 trang).
5. **Tần suất + Thiếu hồ sơ**: Quản trị → **Tần suất biểu mẫu**: mỗi biểu mẫu chọn Không theo dõi / Hằng ngày / Hằng tuần (T2–CN) / Hằng tháng / Theo sự kiện, số tối thiểu mỗi kỳ, theo dõi từ ngày (có nút "Gợi ý" theo chữ Tần suất bản giấy; "Mỗi ca" = Hằng ngày ≥ 3). Kỳ đã qua (đến hôm qua / tuần / tháng đã hết, tối đa 14 ngày / 8 tuần / 3 tháng) mà chưa đủ → tab **⚠ n** cho Technician + Giám sát khu + Admin, trang `#/missing` có nút Lập phiếu. Đếm theo ngày ghi trong phiếu (sổ nhiều ngày: mỗi dòng có ngày = 1 lần), chỉ phiếu Chờ duyệt / Đã duyệt. **Chưa làm**: đối chiếu PO trong tab SAP cho biểu mẫu theo lô (chờ nối SAP thật); gửi email / thông báo cổng.
- Kỹ thuật: bảng mới `edit_requests`; cột `submissions.edit_marks`, `templates.review_status/submitted_*/submit_note/reviewed_*/reject_reason/changes`; `admin_log` thêm template_submit / template_withdraw / template_reject / tpl_managers / freq_set; `events` thêm edit_request / edit_reject / edit_withdraw. API: `POST api/submissions/:id/edit-request`, `POST api/edit-requests/:id/approve|reject|withdraw`, `GET api/edit-requests`, `POST api/admin/templates/:code/submit|withdraw`, `GET api/tpl-review[/:code]`, `POST api/tpl-review/:code/approve|reject`, `PUT api/admin/tpl-managers`, `GET|PUT api/admin/freq`, `GET api/missing`; KPI thêm `edit_req`, `tpl_review`, `missing`. `Core.tplDiff` (core.js). Ứng dụng tự cập nhật CSDL khi khởi động; `qa_db__qa_form_FULL_v1.0.sql` đã sinh lại.
- **Đã thử 18/11/2026** trên giả lập: ngày sai bị chặn gửi; Technician gửi yêu cầu sửa → tự duyệt bị chặn → Giám sát duyệt → ô tô xanh, Excel tô xanh + footer có Effective date + Trang &P/&N, ngày 18/11/2026; API sửa cũ 410; gửi duyệt biểu mẫu IN02 (tiêu chuẩn 22–27, đổi tên cột) → sửa khi chờ bị chặn, người không phải Manager bị chặn, tự duyệt bị chặn → Manager khác duyệt → v2 hiệu lực 18/11/2026, phiếu mới tô xanh 2 cột; tần suất ngày / tuần ra đúng kỳ thiếu, tab ⚠; ô ngày lọc gõ tay / sai tô đỏ; kịch bản PGlite đề xuất bản nháp "Hệ thống" 6/6. **Chưa thử trên cổng; chân trang khi in chưa in thử ra giấy / PDF.** Cần "Cập nhật code & chạy lại".
- Tab **Hướng dẫn** (`guideTab`) cập nhật cùng ngày: Technician (bấm ô ngày/giờ, dd/mm/yyyy, Yêu cầu sửa, tab ⚠), Giám sát (duyệt yêu cầu sửa), phần mới **Admin & Manager** (Gửi Manager duyệt, Duyệt & ban hành, chọn Manager, Tần suất — hiện đầu tiên cho Admin / Manager), phần chung (ô tô xanh, History changes, chân trang in / Excel).

### 6.15 Lọc / sắp xếp tại tiêu đề cột — Template chuẩn, Tần suất biểu mẫu (19/11/2026) — chưa cập nhật lên cổng
- Bấm tên cột (có dấu ▾) → menu kiểu Excel: Sắp xếp A→Z / Z→A (số: nhỏ→lớn; ngày: cũ→mới), Bỏ sắp xếp, Xóa lọc cột này, ô tìm + tick chọn giá trị (kèm số dòng; danh sách giá trị tính theo các cột khác đang lọc) → OK. Cột đang lọc / sắp xếp tô màu, có ▲ / ▼ / ⏷. Dòng "Hiện x / 35 dòng … · Xóa lọc / sắp xếp" phía trên bảng. Bộ lọc giữ khi quay lại trang (trong phiên).
- **Template chuẩn**: Biểu mẫu, Khu (cột mới), Phiên bản đang dùng, Hiệu lực, Bản nháp (— / Bản nháp chưa gửi duyệt / Chờ Manager duyệt / Bị từ chối).
- **Tần suất biểu mẫu**: Biểu mẫu, Khu, Bản giấy ghi, Tần suất, Tối thiểu / kỳ, Theo dõi từ — lọc theo giá trị đang chọn trên màn hình (kể cả chưa bấm Lưu); lọc không làm mất thay đổi chưa lưu, Lưu tần suất vẫn lưu cả các dòng đang bị ẩn.
- Kỹ thuật: lọc trên trình duyệt (`colFilter` / `colHead` / `colMenuLocal` trong `public/app.js`, dùng lại kiểu menu `.sap-menu` của tab SAP; CSS `table.cf-tbl`). Không đổi máy chủ.
- **Đã thử 19/11/2026** trên giả lập: Template chuẩn lọc Khu = MICRO LAB (6/35) + Hiệu lực mới → cũ đúng thứ tự; Tần suất đổi 2 dòng chưa lưu rồi lọc Tần suất = Hằng ngày + Theo sự kiện ra đúng 2 dòng, giá trị đã chọn giữ nguyên; không lỗi console.

### 6.16 Tab SAP — Technician được "Tải từ SAP" (20/11/2026) — chưa cập nhật lên cổng
- Trước: chỉ Admin hoặc Giám sát (≥ 1 khu) thấy "Tải từ SAP" + "Nhập Excel" (`sapCanLoad`); Technician / Chỉ xem chỉ có Tải mẫu, Xuất Excel.
- Nay: **Tải từ SAP** (chọn khoảng Posting date + nút) cho Technician + Giám sát + Admin (`sapCanPull = sapCanLoad || u.canEdit`, API `POST api/sap/pull`, trả `canPull` trong `GET api/sap`). **Nhập Excel** vẫn chỉ Admin / Giám sát (file có thể sửa tay). Chỉ xem: không tải được.
- **Đã thử 20/11/2026** trên giả lập: Technician thấy nút + qua kiểm quyền (giả lập không có SAP nên trả "Chưa cấu hình kết nối SAP"), Nhập Excel 403; Chỉ xem: không thấy nút, gọi API 403.

### 6.17 Sửa phiếu Chờ duyệt / Đã duyệt (20/11/2026) — chưa cập nhật lên cổng
- **Chờ duyệt**: người lập / người gửi (còn quyền Lập khu đó) hoặc Admin mở phiếu → **Sửa phiếu** → sửa → **Lưu thay đổi** (ghi chú không bắt buộc). Phiếu vẫn Chờ duyệt (không phải gửi lại); phiếu vẫn phải đầy đủ, ngày đúng dd/mm/yyyy. Lưu "trước → sau" (event `edit_pending`) → Nhật ký phê duyệt + History changes ("Sửa khi chờ duyệt"). Người duyệt mở phiếu thấy cảnh báo **"Phiếu đã được sửa sau khi gửi duyệt (n lần)"**.
  - Người duyệt đang mở bản cũ mà phiếu vừa bị sửa: **Phê duyệt bị chặn** (409, so `revision`) và app tải lại bản mới.
  - Ai đã sửa phiếu khi chờ duyệt (kể cả Admin) **không tự duyệt** được lần gửi đó — cần Giám sát / Admin khác.
  - Giám sát không phải người lập muốn đổi nội dung: dùng **Trả lại** như cũ.
- **Đã duyệt**: dùng **Yêu cầu sửa → Giám sát / Admin khác duyệt** (mục 6.14 số 2) — sửa xong phải được duyệt lại mới có hiệu lực.
- Kỹ thuật: `PUT api/submissions/:id/pending-edit`, quyền `perms.pendingEdit` (`canPendingEdit`); `approve` nhận `revision`; `events` thêm `edit_pending` (ứng dụng tự cập nhật ràng buộc khi khởi động; `qa_db__qa_form_FULL_v1.0.sql` đã sinh lại). Giao diện dùng lại chế độ sửa của "Yêu cầu sửa" (`startApprovedEdit("pending")`). Tab Hướng dẫn đã thêm 2 dòng.
- **Đã thử 20/11/2026** trên giả lập: Technician gửi phiếu → thấy nút Sửa phiếu → sửa độ ẩm 50 → 48, phiếu vẫn Chờ duyệt, nhật ký có trước → sau; Giám sát mở bản cũ rồi duyệt → 409; Admin sửa rồi tự duyệt → 403; Giám sát khác tải lại → duyệt 200; History hiện 2 lần "Sửa khi chờ duyệt"; cảnh báo hiện cho người duyệt.

### 6.18 Thêm 4 sổ kiểm tra thiết bị CHEM LAB (21/11/2026) — chưa cập nhật lên cổng
Nguồn: `QA_Form\CHEM LAB\` (Version 2, Effective date 09/01/2026 theo chân trang Excel). Tổng: **39 biểu mẫu** (CHEM LAB 22).
| Mã | Biểu mẫu | Ô thiết bị (trên bảng) | Cột / tiêu chuẩn app tự chấm |
|---|---|---|---|
| QA.F.157 | Kiểm tra máy đo Acidity | Tên, mã C317051613, khu CHEM LAB - QA (điền sẵn) | Vệ sinh Đạt/K.Đạt · Checking pH 4.01 / 7.00 / 9.21 · Calibrate: slope (mV/pH) > ±52 mV (ghi, đánh giá ở Confirm), Zero point 6.5–7.5, Confirm OK/not OK · Mẫu STD lần 1 / 2, **Độ lặp lại tự tính** = \|l1 − l2\| / TB × 100 < 0.2 % · Kết quả · Ghi chú · Người kiểm |
| QA.F.159 | Kiểm tra cân phân tích | Tên Cân phân tích Sartorius; chọn mã 0042708408 / 0042708405; khu General room / Moisture room; Max 220 g d 0.1 mg | Vệ sinh + giọt nước · Quả cân 2 g ± 0.0002 · 10 g ± 0.002 · 100 g ± 0.0002 (chép nguyên văn — **QA xác nhận dung sai 10 g / 100 g**) · Kết quả · Ghi chú · Người kiểm |
| QA.F.161 | Kiểm tra máy đo pH | Tên pH kế; chọn mã C313901954 / C312886343 / C312886342; khu QA / Line Lab / Utility Lab | Vệ sinh · Checking pH 4.01 / 7.00 / 9.21 · slope 95–105 % · offset −20…+20 mV · Confirm OK/not OK · Ghi chú · Người kiểm (bản giấy không có cột Kết quả) |
| QA.F.162 | Kiểm tra máy đo màu Agtron | Tên; chọn mã 26146678-U / 25416577-U / 25876278-U; khu QA / Roasting Control / Line Lab | Vệ sinh · Calibrate: Đĩa đỏ (55.6), Đĩa đen (7.7), Confirm (OK/not OK) · Mẫu STD (For ICP) lần 1 / 2 + độ lặp lại tự tính < 0.2 % · Kết quả · Ghi chú · Người kiểm |
- Mỗi dòng = 1 lần kiểm; ngày dòng = ngày của phiếu (truy xuất, tần suất). Ngoài tiêu chuẩn / not OK / K.Đạt → ô đỏ, bắt ghi chú. "Verified by" = người duyệt (dòng ký cuối phiếu). Tần suất ghi "Theo kế hoạch kiểm tra thiết bị" — đặt lịch ở Quản trị → Tần suất biểu mẫu nếu cần cảnh báo thiếu.
- Lên cổng: khởi động lại, ứng dụng **tự thêm** 4 biểu mẫu mới (ban hành lần đầu v2, như các biểu mẫu gốc khác); sửa sau đó đi qua Gửi Manager duyệt. Kỹ thuật: helper `equipForm`, `OKNOT`, `CLEAN`, `STDREP` trong `lib/templates.js`.
- **Đã thử 21/11/2026** trên giả lập: 39 biểu mẫu; mỗi form 1 dòng cố ý sai (zero 7.8, quả cân 10.003, offset −25, đĩa đen not OK, độ lặp lại 0.499 %) → báo ngoài tiêu chuẩn, bắt ghi chú; thêm ghi chú + dòng đạt → gửi duyệt, duyệt được; Excel 4 phiếu đúng nhóm cột, ngày dd/mm/yyyy, chân trang mã · Ver 2 · Effective date 09/01/2026 · Trang x/y.

### 6.19 Tab Product Release — Powder / Liquid / Oil (28/11/2026) — chưa cập nhật lên cổng
Số hóa `QA_Form\MASTER DATA RELEASE INSPECTION 2026.xlsm`. Liên kết các sheet:
| Sheet Excel | Trong app |
|---|---|
| **Powder / Liquid / Oil** (phiếu release theo batch, công thức chấm OK / Not OK, ü ở UD) | Màn hình batch: thông tin lô + bảng chỉ tiêu (Code, Inspection Characteristic, Specification, Weighing, kết quả, Evaluation) + DECISION gợi ý. Cùng danh sách chỉ tiêu với **QA.F.142 / QA.F.151 / QA.F.143** đã có → nút **Lập phiếu** tạo phiếu điền sẵn (thông tin lô, Spec, Weighing, kết quả, Evaluation, UD-001 nếu đủ OK) → gửi duyệt, ký, Excel, truy xuất như mọi phiếu. |
| **MASTER DATA** (mỗi batch 1 dòng: Item, Name, Batch, PO, Qty, Recipe, MFG, EXP, Client, Remark + 28 cột kết quả) | Bảng `release_master` (khóa **Batch + Item** — file gốc có batch trùng số khác mã hàng, vd 60020001F1). Danh sách lọc / sắp xếp tại tiêu đề cột. |
| **CodeLink** (tiêu chuẩn theo mã hàng: Color, Density, Acidity, TPC, Net content, Tare) | Bảng `release_specs`; spec hiện theo Item của batch. |
| **SAP + Input data + macro InputData_*** (dán kết quả kiểm SAP 1 batch → ghi MASTER DATA) | **Nhập kết quả SAP (thủ công)** trên màn hình batch: dán bảng (copy từ SAP / sheet SAP) hoặc tải file Excel có cột *Characteristic Name* → **Xem trước** (hiện tại → mới, dòng không nhận ra) → **Ghi vào batch**. Ánh xạ tên chỉ tiêu như Input data + macro (Powder 25, Liquid 18, Oil 9). |
| **JulianCode / Sheet1**, macro Release_* / Export_* (mật khẩu, lưu file) | Không cần: MFG lấy từ dữ liệu batch; xuất / ký / lưu bằng phiếu F142 / 151 / 143 (thay mật khẩu trong macro bằng duyệt + chữ ký). |
- Loại sản phẩm theo hậu tố batch (…F1 Powder, …L1 Liquid, …O1 / …OF1 Oil).
- Nguồn batch: **Nạp file MASTER DATA** (.xlsm, Admin / Giám sát — nạp cả CodeLink; nạp lại = cập nhật, không trùng); **Lấy batch mới từ tab SAP** (dữ liệu nhập kho tab SAP: ITEMCODE / BATCH / PO / QTY / MNFDATE; Recipe theo CodeLink); **Thêm batch** tay (EXP = MFG + 24 tháng như file). Nhập SAP / sửa kết quả / lập phiếu: Technician hoặc Giám sát khu LINE + Admin; người chỉ xem chỉ xem.
- Chấm điểm: như công thức sheet, với 4 điểm khác (QA xác nhận):
  1. **Moisture (Powder)**: sheet ghi spec "Max 3.00%" nhưng công thức chấm `<= 5` → app chấm theo spec **≤ 3.00** (11 batch 2026 có 3.01–5 % bị app chấm Not OK).
  2. **QL trong kết quả SAP**: file Excel lấy cột *Actual (Number)* — ô QL để trống = 0 = Đạt, nên một QL "NOT OK" vẫn thành Absent / OK. App đọc *Actual (Boolean) / Result* cho QL (NOT OK → Present / Not OK).
  3. **Oil Color / Odor**: macro ghi cả hai vào cùng cột Sensory (Odor đè Color) → app lưu riêng.
  4. Label / Seal / Packing / CCP / GMP của Powder: sheet gán cứng "OK" → app lấy kết quả thật của batch (cột AD–AI MASTER DATA / SAP).
- Thử với file thật: 589 batch (Powder 532, Liquid 20, Oil 37), CodeLink 276 mã; 3 batch mẫu của sheet (63200133F1 Color 82.5 > 80 Not OK · 62870012L1 OK · 62920021OF1 OK) khớp Excel; khối SAP của file ánh xạ đủ (không dòng lạ).
- Kỹ thuật: `lib/release.js` (định nghĩa chỉ tiêu / spec / chấm, đọc file .xlsm — bỏ phần hình vẽ trước khi đọc vì exceljs lỗi, đọc khối SAP), API `api/release*` trong `server.js`, `releaseTab` / `releaseItem` trong `public/app.js`; bảng `release_master`, `release_specs`, `release_log` (tự tạo khi khởi động; `qa_db__qa_form_FULL_v1.0.sql` đã sinh lại). Tab Hướng dẫn có thêm dòng Product Release.
- **Đã thử 28/11/2026** trên giả lập: Technician không nạp được file (403), Giám sát nạp 589 / 276 (nạp lại: 0 mới, 589 cập nhật); người chỉ xem không thêm batch (403); thêm batch → dán SAP (24 giá trị) → Color Not OK → sửa Color → OK → Lập phiếu F142 (26 chỉ tiêu điền sẵn, UD-001, gửi duyệt được), bấm lại trả phiếu cũ; Liquid / Oil lập F151 / F143 đủ; giao diện danh sách, chi tiết, xem trước SAP (QL NOT OK → Present), lập phiếu có Not OK để trống DECISION. **Chưa thử trên cổng** — cần "Cập nhật code & chạy lại", rồi Admin bấm **Nạp file MASTER DATA** một lần.
- **Sửa 29/11/2026 — lỗi 404 khi mở batch trên cổng:** khóa batch "BATCH|ITEM" nằm trong đường dẫn (`api/release/item/63270107F1%7C12000148`); **cổng iLD chặn ký tự "|" (%7C) và trả trang 404 của cổng** (giả lập không có lớp này nên không thấy). Đường dẫn nay dùng **BATCH-ITEM** (`relId` ở app.js, `relKey` ở server.js; server vẫn nhận dạng "|"). Kiểm trên cổng: đường dẫn có "-" tới được QA Form. Cần "Cập nhật code & chạy lại". Bài học: không đặt "|" (và ký tự lạ) vào đường dẫn API của tab cổng.
- **29/11/2026 — F142 / F151 / F143 theo định dạng mới nhất** (QA xác nhận: sheet Powder / Liquid / Oil của file MASTER DATA RELEASE là định dạng phiếu mới nhất; chân trang Version 1): điền sẵn cột **Specification** cố định và **Weighing** (CP; Oil M2) như sheet — spec theo mã hàng (Color, Density, Acidity, TPC, Net content, Tare, Caffeine, L-Theanine) để trống, Product Release điền theo CodeLink; **F151 bỏ ô Client** (sheet Liquid không có); câu tiêu chuẩn Label / GMP chép đúng sheet. Trên cổng: thay đổi `lib/templates.js` → khi chạy lại, app tạo **bản nháp "Hệ thống" chờ Manager duyệt** cho 3 biểu mẫu (duyệt → v2 trong app, hiệu lực = ngày duyệt; bản giấy vẫn ghi Version 1). Đã thử giả lập: lập phiếu từ batch → F142 26/26 spec (client có), F151 18/18 (không client), F143 9/9 (M2); phiếu F142 lập tay có sẵn 18 spec + 26 weighing.
- **29/11/2026 — slide hướng dẫn:** `QA_Form\Huong-dan-Product-Release.pptx` (5 slide, ảnh thật từ giả lập).
- **29/11/2026 — nút Tải mẫu MASTER DATA + Xuất Excel** (cạnh Nạp file MASTER DATA): `GET api/release/template.xlsx` → file mẫu 3 sheet: **Hướng dẫn** (cách điền, giá trị hợp lệ, ví dụ 1 dòng), **MASTER DATA** (dòng 1–3 như file gốc, cột A–AM, cố định 3 cột đầu, ô chọn sẵn OK / Not OK, Absent / Present, Absolute / Nosolute) và **CodeLink** (Item … Tare value). Điền từ dòng 4 → Nạp file MASTER DATA. `?export=1&type=` = **Xuất Excel** dữ liệu đang có (batch của loại đang xem + toàn bộ CodeLink) theo đúng mẫu → sửa rồi nạp lại. Nạp file: EXP trống tự tính MFG + 24 tháng. Đã thử: tải mẫu → điền 1 batch + 1 mã CodeLink → nạp (1 mới, chấm OK, EXP 29/11/2028); nạp file gốc → xuất → nạp lại: 590 cập nhật, 0 batch đổi kết quả chấm.

### 6.20 F033 — chọn mẫu từ tab SAP + Sampling point theo danh mục (29/11/2026) — chưa cập nhật lên cổng
- **Sampling point** thành ô chọn: FG Powder · FG Liquid · FG Oil · Semi FGs (mặc định). Chọn thì **Loại mẫu (chuẩn)** tự điền nếu đang trống (FG Powder → FGs, FG Liquid → Liquid FGs, Semi FGs → Process; FG Oil để người nhập chọn). Cột Batch lot / SSCC rộng hơn.
- **Danh mục sửa được:** Quản trị → **Danh mục chọn** (Admin): thêm / đổi tên / xóa / sắp thứ tự lựa chọn, đặt Loại mẫu chuẩn tự điền và **Lọc batch tab SAP** (Powder …F / Liquid …L / Oil …O / Tất cả) cho từng lựa chọn; "Về mặc định". Không cần sửa template / Manager duyệt; ghi Nhật ký quản trị (`opt_list`). Lưu `app_settings.opt_lists`; cột template có `optList: "f033_point"` (máy chủ chấp nhận giá trị trong danh mục, giá trị lạ bị bỏ). Phiếu cũ giữ giá trị cũ.
- **Nút "Chọn từ SAP"** dưới bảng F033 (khi đang soạn): chọn Sampling point → danh sách batch trong tab SAP **gần ngày lấy mẫu nhất** (Sampling date / Analysis date / hôm nay; −120…+30 ngày; lọc loại theo danh mục) → chọn batch → **SSCC đầu** + **Bước nhảy** (mặc định 3: SSCC thứ 1, 4, 7…) + **Số mẫu** → xem trước → **Điền vào bảng** (điền dòng trống, thiếu thì thêm dòng). Số SSCC chạy liên tục theo PO nên dãy mẫu **tự sang batch kế tiếp cùng PO** (dòng in nghiêng, Batch lot ghi đúng batch của SSCC); tick "Chỉ trong batch này" để không sang batch khác. API `GET api/sap/pick?point=&near=` / `?po=`.
- Thay đổi template F033 (ô chọn, `sapPick`, độ rộng cột) → trên cổng app tạo **bản nháp "Hệ thống" chờ Manager duyệt**; nút Chọn từ SAP / ô chọn chỉ có sau khi Manager duyệt bản mới.
- **Đã thử 29/11/2026** trên giả lập (dữ liệu SAP mẫu giống cổng: PO 612600109 có SSCC …017–022 batch 63310109F1 và …023–047 batch 63320109F1): batch gần 28/11 xếp đầu, FG Powder / Liquid lọc đúng; SSCC đầu …017, bước 3, 5 mẫu → …017, 020 (63310109F1), 023, 026, 029 (63320109F1), Loại mẫu = FGs, lưu đúng; Liquid bước 2 hết SSCC báo "chỉ đủ 4 / 5"; Admin thêm "Instant Mix" (Process, Powder) → hiện ở ô chọn + hộp SAP, tự điền Process, lưu được; Technician sửa danh mục 403; Về mặc định OK. Tab Hướng dẫn có thêm dòng F033.

### 6.21 SỬA LỖI duyệt biểu mẫu làm mất thay đổi cấu trúc (29/11/2026) — cần cập nhật lên cổng
- **Hiện tượng (cổng 29/11):** Manager duyệt bản nháp "Hệ thống" F033 → lên v3 (hiệu lực 28/11/2026) nhưng phiếu mới vẫn là ô chữ, không có nút Chọn từ SAP.
- **Nguyên nhân:** `POST api/tpl-review/:code/approve` kiểm bản nháp bằng `T.validate(draft, a)` với `a` = **bản đang dùng** → validate lấy cấu trúc bảng / cột / ô từ bản cũ (chỉ nhận tên, đơn vị, bắt buộc, min–max) → mọi thay đổi cấu trúc của bản nháp Hệ thống (kiểu cột, cột mới, `sapPick`, `optList`, Spec / Weighing có sẵn, bỏ ô Client…) bị **bỏ mất**. v3 của F033 = nội dung v2.
- **Sửa:** duyệt (và Gửi duyệt) kiểm theo **cấu trúc của chính bản nháp** (bản nháp Admin đã bị giới hạn lúc Lưu nháp). Thêm bước sửa 1 lần trong `store.ensure`: biểu mẫu từng được duyệt từ bản nháp Hệ thống (`admin_log template_publish` có `submitted_by = Hệ thống`) được **đề xuất lại** (cờ `seed_seen.__fix20261129`).
- **Sau khi "Cập nhật code & chạy lại":** Chờ duyệt → Biểu mẫu chờ Manager duyệt sẽ có **F033 (lần nữa, v4)** + F142 / F143 / F151 → Manager duyệt **sau khi đã cập nhật** (đừng duyệt F142 / F143 / F151 trước khi cập nhật — sẽ mất thay đổi). F033 v3 hiện tại không hỏng gì (giống v2).
- **Đã thử 29/11/2026** (kịch bản PGlite + máy chủ thật trong 1 tiến trình): bản nháp Hệ thống 7 thay đổi → duyệt → v3 có sapPick + ô chọn; mô phỏng v3 lỗi + seed_seen đã ghi → chạy lại đề xuất lại F033 (1 bản nháp), không đề xuất biểu mẫu khác, chạy lại lần nữa không trùng — 7/7.

### 6.22 Cột "Hồ sơ truy xuất" — biểu mẫu nào app QA Traceability được tải / tra cứu (29/11/2026) — chưa cập nhật lên cổng
- Quản trị → **Template chuẩn**: cột tick **Hồ sơ truy xuất** (Admin; lưu ngay khi tick, không cần Manager duyệt) + "Tick tất cả / Bỏ tick tất cả" + số biểu mẫu đang tick; lọc / sắp xếp tại tiêu đề cột như các cột khác.
- **Tick** = app **QA Traceability** tải và tra cứu phiếu ĐÃ DUYỆT của biểu mẫu đó. **Bỏ tick** = phiếu chỉ lưu trữ trong QA Form, **không xuất hiện** ở Traceability (cả bản trên cổng đọc thẳng CSDL lẫn file JSON "Xuất JSON tra cứu" cho bản offline). Tab Truy xuất của chính QA Form vẫn tra mọi biểu mẫu.
- Chưa thiết đặt = mọi biểu mẫu được tick (như trước). Lưu `app_settings.trace_forms = {codes}`; API `PUT api/admin/trace-forms` ({code, on} hoặc {codes}); nhật ký quản trị `trace_forms` (thêm / bỏ).
- **QA Traceability** (`QA_Traceability/trace-src.js`): đọc `qa_form.app_settings` → chỉ lấy phiếu của biểu mẫu được tick; không đọc được bảng (chưa cài / thiếu quyền) → lấy tất cả như cũ. `CAP-QUYEN-CSDL.sql` của Traceability thêm quyền đọc `qa_form.app_settings` (chỉ cần nếu qa_rw thiếu quyền). Cần "Cập nhật code & chạy lại" **cả QA Form và QA Traceability**.
- **Đã thử 29/11/2026:** giả lập QA Form — duyệt 2 phiếu IN02 + IN05 → JSON có cả 2; Admin bỏ tick IN02 → JSON chỉ còn IN05; Technician đổi 403; nhật ký ghi "removed IN02"; giao diện tick / bỏ tick F033 lưu ngay, không mở trang sửa template. Traceability `trace-src` (giả lập truy vấn): tick F033 → chỉ F033; chưa đặt / lỗi bảng → tất cả; bỏ tick hết → không có phiếu.

## 7. Biểu mẫu bổ sung từ CHEMLAB / LINE / INCOME (10/11/2026) — chưa cài lên cổng

| Nhóm | Mã | Biểu mẫu (nguồn) | Cách số hóa |
|---|---|---|---|
| CHEM | QA.F.158 v2 (24/04/2026) | Kiểm tra cân kỹ thuật – cân phân tích (`CHEMLAB\…F.158…xlsx`) | Đầu phiếu: tên thiết bị (mặc định Cân kỹ thuật Sartorius), **mã thiết bị** (6 mã), **khu vực** (6 khu), Max/d. Mỗi dòng 1 ngày: vệ sinh Đạt/K.Đạt, quả cân 100 g (99.98–100.02), 500 g (499.98–500.02) tự chấm, Kiểm tra Đạt/K.Đạt, ghi chú, người kiểm |
| CHEM | QA.F.176 v1 (26/07/2026) | Daily check RO water (PDF) | pH 5.5–7.5, Conductivity < 2 µS/cm, Appearance No sediment / Sediment — tự chấm |
| CHEM | QA.F.177 v1 (26/07/2026) | Daily check temperature & humidity of room (PDF 2 trang) | 1 bảng, mỗi dòng chọn **Phòng**: General room 22 ± 5 °C / 40–70 % · Moisture room 22 ± 3 °C / 40–60 %; mã thiết bị mặc định Testo-625 |
| LINE | QA.F.152 v3 | Release rework (`LINE\00. Release form.xlsx`) | Bảng chỉ tiêu có sẵn (Appearance OK/Not OK, Moisture Max 4 %, Weighing CP) |
| LINE | QA.F.142 v1 | Release thành phẩm FD (cùng file) | 26 chỉ tiêu có sẵn kèm mã C01… (Moisture → GMP review) |
| LINE | QA.F.151 v1 | Release Frozen Liquid Coffee Extract | 18 chỉ tiêu (gồm Caffeine Max 0.30 % chỉ cho Decaf / FDRD / 12D, còn lại NA) |
| LINE | QA.F.143 v1 | Release dầu cà phê | 9 chỉ tiêu |
| LINE | QA.F.156 v3 | Evaluation form (for dry rework) | 2 bảng: **1. Lab scale** (mỗi mẫu 2 dòng FD - NC / FD - Discharge / STD, cột sau labscale gộp dòng; tự tính **Density / Moisture FGs dự tính** theo Ratio) và **2. Sau dry mixing**. Chỉ cần 1 trong 2 bảng có dữ liệu |
| INCOME | QA.INC.01 | Kiểm tra cân kỹ thuật (PDF scan) | Như F.158 nhưng thông tin thiết bị nhập tự do |
| INCOME | QA.INC.02 | Nhiệt độ & độ ẩm phòng (PDF scan) | 25 ± 2 °C, 45–55 % — tự chấm |
| INCOME | QA.INC.03 | Sử dụng hóa chất hằng ngày (PDF scan) | Date, Chemical, Lot, Use (g), Remain (g), Purpose, Used by, Remark |
| INCOME | QA.INC.04 | Theo dõi nhiệt độ tủ đông (PDF scan) | Có sẵn 31 ngày × 4 tủ (001–004) |
| INCOME | QA.INC.05 | Độ cứng nước cảm quan – phòng Sensory (PDF scan) | 2 giá trị (sau điều chỉnh / đã đun sôi) |
| INCOME | QA.INC.06 | STD FGs Management (`INCOME\FORM STD FGs Management..xlsx`, sheet trống "Sheet3") | Mỗi dòng 1 mẫu chuẩn; **Stock current = Available − Used**; báo lỗi khi Used > Available |

**Phiếu Release (F.152 / F.142 / F.151 / F.143)**:
- Thông tin sản phẩm nằm **trên** bảng (Mã SP, Tên SP, PO, Batch, Số lượng, Khách hàng), Ngày kiểm tra = Ngày thực hiện.
- Mỗi chỉ tiêu: Spec / Weighing / Kết quả nhập tay theo sản phẩm (Excel gốc để trống Spec), Evaluation **OK / NOT OK / NA**. **Chỉ tiêu nào cũng phải đánh giá** (không kiểm thì chọn NA). NOT OK phải ghi Remark.
- **DECISION** UD-001 … UD-008: có chỉ tiêu NOT OK thì **không chọn được UD-001** (giống công thức Excel); UD-008 Partial Release bắt buộc nhập Qty Release. Inspected by = người gửi, Approved by = người duyệt.

**Biểu mẫu INCOME chưa có mã**: dùng mã tạm `QA.INC.01`–`06` (số phiếu `IN01-yymmdd-nn`). Khi QA cấp mã chính thức phải sửa `lib/templates.js` (mã không đổi được trong Quản trị → Template); phiếu đã lập giữ mã tạm.

**Cần QA xác nhận** (app hiện cảnh báo vàng cho Admin với các mục về hiệu lực):
1. Ngày hiệu lực F.152 / F.142 / F.151 / F.143 / F.156 và mọi biểu mẫu INCOME (đang để 10/11/2026); F.142 / F.143 tên sheet ghi "ver 2" nhưng chân trang ghi Version 1.
2. F.142: mã chỉ tiêu đọc từ hàng mã của Excel bị lệch cột (Color = C02 / C03, Solubility = C08 / C31).
3. F.156: công thức dự tính lấy theo dòng ghi chú dưới bảng 1; sheet RECIPE có công thức khác (% ảnh hưởng). Công thức % mix (Moisture) chép nguyên văn có "100 ×" — kiểm lại. Dust = Y và Sensory = OUT đang tính Không đạt.
4. INCOME: tiêu chuẩn tủ đông / tủ lạnh và đơn vị, tiêu chuẩn độ cứng nước chưa có → app chỉ ghi nhận. Cột 2 tủ đông bản giấy ghi trùng "Tủ đông 1 (số hiệu: 002)".
5. INC.06: danh sách công thức (sheet "INSTANTA & LDC") chưa nạp làm danh mục chọn; Month / Year của Excel bỏ vì đã có MFG.
6. QA.INC.01 và QA.INC.02 gần giống F.158 / F.177 (khác tiêu chuẩn phòng 25 ± 2 °C / 45–55 %) — giữ riêng theo thư mục INCOME.

**Kỹ thuật** (`public/core.js`, `app.js`, `export-xlsx.js`, `lib/store.js`): thêm `fieldsTop` (ô thông tin trên bảng, cả Excel), `field.def` (giá trị mặc định), `field.reqIf`, `table.requireAll` + `presetName`, `form.decision`, `form.anyTable`; mã ngắn biểu mẫu nhận dạng `[A-Z]{1,3}\d{2,3}` (IN01…). Sửa lỗi có từ trước: cột nhãn dòng con (F.042 "Sàng / Mẫu & sàng / %", F.156) chỉ hiện nhãn đầu — nay đủ nhãn ở giao diện và Excel.

**Đã thử 10/11/2026** trên giả lập: API cũ 29/29, quyền 37/37, biểu mẫu mới 34/34 (Release chặn UD-001 khi NOT OK, thiếu đánh giá, UD-008 thiếu Qty; F.156 tính 224.9 g/L / 2.68 %, chỉ bảng 2 vẫn gửi được; F.158 100.03 g → K.Đạt; F.176 pH; F.177 cùng số đo đạt ở General / không đạt ở Moisture room; INC.02 / 04 / 06; lọc nhóm LINE / INCOME; Excel 5 phiếu, CSV). Trình duyệt: 4 nhóm, F.142 thông tin trên bảng + 26 chỉ tiêu, F.156 hai bảng + nhãn dòng con, F.042 đủ nhãn; không lỗi console. **Chưa thử trên cổng thật.**

**QA_Form Ver2 (12/11/2026)** — tab SAP: sửa lỗi `Property 'U_Status' ... is invalid`: PO Open = UDF **PO Status** trống hoặc `Released` (mặc định mới); tên trường UDF tự dò theo nhãn `PO Status` (UserFieldsMD, bảng OWOR) nên không cần biết tên `U_...`; trang chẩn đoán `api/sap/diag` liệt kê mọi UDF của lệnh sản xuất. Đã kiểm lại ở máy chủ: chỉ giữ PO có trạng thái thuộc `poOpenValues`.

**QA_Form Ver3 (12/11/2026)** — tab SAP: lỗi SAP nay ghi rõ **đối tượng** bị từ chối (vd *“SAP trả lỗi khi đọc InventoryGenEntries: The logged-on user does not have permission…”*). Nếu tài khoản SAP chỉ thiếu quyền xem **phiếu nhập kho từ sản xuất** (Goods Receipt) thì vẫn tải được các PO Open (Item code + PO) và báo riêng việc chưa lấy được pallet / SSCC, thay vì báo lỗi cả lần tải. Quyền cần cấp cho tài khoản SAP chỉ đọc: **Production Order**, **Goods Receipt** (phiếu nhập kho), **Item Master Data**, và đọc **User-Defined Fields – Setup** (để tự dò tên UDF PO Status).

**QA_Form Ver4 (12/11/2026)** — tab SAP, theo phiếu **Receipt from Production** thật (DocEntry mẫu: dòng `BaseType 202`, `BaseEntry` = AbsoluteEntry của PO): DOCDATE / DOCTIME lấy ở đầu phiếu; QTY = số lượng dòng (hoặc của lô); **MNFDATE / EXPDATE** lấy từ lô SAP, nếu lô trống thì từ UDF dòng phiếu `U_MnfDate` / `U_ExpirDate` (`mnfField`, `expField`); **BATCH** từ lô SAP (hoặc UDF dòng `batchField` nếu khai báo). **SSCC**: phiếu mẫu không có trường SSCC — mặc định (`ssccMode = field`) dòng không có SSCC bị bỏ qua và có báo. Nếu SSCC của nhà máy = số PO + số thứ tự 5 chữ số (vd PO 612600105 → 61260010500001, …02) thì đặt `"ssccMode": "poSeq"`: SSCC tạo theo thứ tự phiếu nhập kho của PO (chỉ cho PO lập trong `lookbackDays`; có cảnh báo trên màn hình; lệch nếu có phiếu bị hủy / nhập sai). Dòng tổng không còn đếm ô trống là 1 batch.

**QA_Form Ver5 (12/11/2026)** — tab SAP: SSCC và Batch được **tạo trong phiếu Receipt from Production bằng nút “Gen Batch - SSCC”** (bảng Batch/Serial Number ở cuối phiếu có cột SSCC) → nằm ở **dòng lô của phiếu**, không phải dòng phiếu. Phiếu chưa bấm Gen Batch - SSCC thì chưa có lô / SSCC (nên bị bỏ qua và báo). `ssccField` để trống = **tự dò** UDF có nhãn “SSCC” (ưu tiên bảng lô, rồi dòng phiếu, rồi đầu phiếu); không dò được thì dùng `U_SSCC`. Trang chẩn đoán `api/sap/diag` thêm mục “Trường SSCC” và “Phiếu nhập kho gần nhất ĐÃ CÓ lô / SSCC” (quét 100 phiếu mới nhất). `ssccMode = poSeq` giữ lại chỉ để dự phòng, không cần dùng.

**QA_Form Ver6 (12/11/2026)** — tab SAP: SSCC / Batch cũng nằm ở **dữ liệu lô gốc** của SAP (báo cáo Batch Number Transactions Report: cột SSCC, Batch, SSCC Status…). Nếu dòng lô của phiếu Receipt from Production **không mang SSCC** thì app tra tiếp theo mã hàng + số lô ở **Batch Number Details** (`BatchNumberDetails`, trường UDF SSCC của lô gốc, tự dò nhãn “SSCC” ở bảng OIBT; tối đa 3 000 lần tra / lần tải, có nhớ kết quả). Tài khoản SAP chưa đọc được lô gốc → vẫn tải phần còn lại và có cảnh báo. Quyền SAP chỉ đọc nên có thêm: xem **Batch Details** (Inventory → Item Management → Batch / Serial Numbers…, tùy bản SAP) nếu cần phương án tra lô gốc.

**QA_Form Ver7 (12/11/2026)** — tab SAP, **ánh xạ cột đúng theo SAP của nhà máy** (đã dùng “Changing Description” đổi nhãn cột): ô **Batch chuẩn → nhãn “SSCC”**, **Batch Attribute 1 → nhãn “Batch”**, Batch Attribute 2 → “SSCC Status”. Vì vậy mỗi pallet = một **dòng lô** của phiếu Receipt from Production (bấm **Gen Batch - SSCC**): **SSCC = `BatchNumber`**, **BATCH = `BatchAttribute1`**, QTY = số lượng lô, MNFDATE / EXPDATE = ngày SX / hạn dùng của lô (lô trống thì lấy UDF dòng phiếu `U_MnfDate` / `U_ExpirDate`), DOCDATE / DOCTIME = đầu phiếu. Phiếu chưa Gen Batch - SSCC → chưa có pallet (bỏ qua, có báo số dòng). Bỏ các tùy chọn Ver4–6 không cần nữa (`ssccMode poSeq`, tự dò UDF SSCC, tra lô gốc). `ssccField` / `batchField` chỉ cần khai báo nếu muốn lấy từ trường khác. Đã thử trên SAP B1 giả lập; chưa thử SAP thật.

**QA_Form Ver8 (12/11/2026)** — trang chẩn đoán `api/sap/diag`: thêm “Thống kê phiếu nhập kho từ SX 7 ngày gần nhất” (số phiếu / dòng / dòng từ lệnh SX / dòng có lô, 1 phiếu mẫu có lô) và “Đọc nguyên phiếu mới nhất” (đối chiếu lô có trả trong DocumentLines không). Dùng khi cột SSCC / Batch vẫn trống.

Ver9: QTY moi pallet = so luong cua rieng lo/SSCC do (khong lay tong dong phieu, khong cong don theo so batch).

Ver10: Tab SAP co 'PO tu ngay ... den ngay' (theo Posting date cua PO), toi da 365 ngay, mac dinh 365 ngay gan nhat; chi lay PO Open trong khoang do.

Ver13: tab SAP an cot SSCC, DOCDATE, DOCTIME, MNFDATE, EXPDATE (chi hien ITEMCODE, ITEMNAME, BATCH, PO, QTY); bo o loc DOCDATE.

Ver14: neu dong phieu nhap kho khong tra BatchNumbers thi lay lo tu danh muc lo BatchNumberDetails (DocType 59, DocEntry = so phieu; BATCH = BatchAttribute1, SSCC = Batch). Diag them buoc 'Danh muc lo (BatchNumberDetails)'. CHUA kiem thu voi SAP that.

20261113 Ver1: SAP khong tra dong lo trong phieu (BatchNumbers rong) nen noi lo tu danh muc lo BatchNumberDetails: SSCC = Batch (bat dau bang so PO 9 so + so thu tu, cung ma hang) hoac cung ma hang + ngay nhap + gio tao (U_CreatedTime = gio phieu); BATCH = BatchAttribute1; MNF/EXP = ManufacturingDate/ExpirationDate; QTY = U_QtyIn_ABatch cua dong phieu (SL moi lo, khong cong don). Tim phieu nhap kho tu ngay PO som nhat (khong gioi han lookbackDays).

20261113 Ver2: khop lo voi phieu nhap kho co sai so gio (lo tao 13:26, phieu 13:27) - chon phieu cung ma hang/ngay co gio gan nhat, toi da 10 phut; canh bao 'Danh muc lo SAP: doc N lo ...; noi duoc M lo vao PO Open (theo so PO trong SSCC / theo gio phieu)'.

20261113 Ver3: (1) lay TOAN BO PO trong khoang ngay PO (poScope = all, mac dinh; poScope = open de chi lay PO chua dong); (2) moi dong 1 BATCH, QTY = tong SL cac pallet cua batch (groupByBatch = true, mac dinh; false = tung SSCC); (3) khi co dong batch thi bo dong 'moi tao BOM' cua PO + item do.

20261113 Ver4: tro lai template 10 cot (ITEMCODE, ITEMNAME, BATCH, PO, SSCC, QTY, DOCDATE, DOCTIME, MNFDATE, EXPDATE), moi dong 1 pallet SSCC (groupByBatch = false mac dinh; QTY = SL tung pallet); khoang ngay PO toi da 1 thang (31 ngay), mac dinh thang hien tai; PO lay moi trang thai (poScope = all).

20261113 Ver5: hien so phien ban '[Ban 20261113 Ver5]' tren tab SAP va trong api/sap/diag (truong version) de biet ban dang chay; noi dung nhu Ver4.

20261113 Ver6: 'PO tu ngay ... den ngay' = NGAY TAO PO (CreationDate cua lenh san xuat), khong phai PostingDate; toi da 31 ngay, mac dinh thang hien tai.

20261113 Ver7: khoang ngay PO loc theo POSTING DATE (PostingDate) — quay lai tu CreationDate cua Ver6.

20261113 Ver8: loc / sap xep kieu Excel cho bang SAP — bam tieu de cot: sap xep tang / giam, tim gia tri, tick chon gia tri (co '(Trong)'), nhieu cot cung luc; ap dung cho toan bo du lieu (khong chi trang dang xem) va cho 'Xuat Excel'; 'Xoa loc' bo het. API: /api/sap?sort&dir&cf (JSON), /api/sap/values?col.

20261113 Ver9: them cot PO STATUS (trang thai PO theo UDF 'PO Status': Released / Closed / Completed...; UDF trong = Open) ngay sau cot PO; loc / sap xep duoc; co trong 'Xuat Excel' (file mau Tai mau giu 10 cot). DB tu them cot po_status khi khoi dong.

## 20261113 Ver10
- Mặc định sắp xếp tab SAP theo DOCDATE rồi DOCTIME, mới nhất ở trên đầu. Bấm tiêu đề DOCDATE/DOCTIME sẽ sắp xếp theo cả ngày + giờ. "Xóa lọc" / "Về mặc định" đưa về thứ tự này.
