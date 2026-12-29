# 📊 KHTNReport - Báo Cáo Chuyên Môn & Phân Tầng Học Sinh
**Trường THPT FPT Cần Thơ · Tổ Khoa Học Tự Nhiên**

Hệ thống web phân tích phổ điểm, so sánh đa chiều các lớp và phân loại học sinh 4 tầng sau kỳ thi, kèm đề xuất giải pháp sư phạm (Phụ đạo, VIP, Kèm 1-1, Tự học trực tuyến) và xuất file báo cáo Word/PDF/Excel nộp Ban Giám Hiệu theo nhận diện thương hiệu FPT.

---

## 🏗️ Cấu Trúc Dự Án

Dự án được tổ chức theo mô-đun rõ ràng, **không cần bước build** (chạy trực tiếp trên GitHub Pages, Vercel hoặc Node.js server):

```text
baocaomonhoc/
├── index.html               # Giao diện khung HTML ngữ nghĩa, SEO & metadata
├── css/
│   └── styles.css           # Toàn bộ CSS (FPT theme, responsive, in ấn A4)
├── js/
│   ├── app.js               # Logic ứng dụng chính (phân quyền, thống kê, SVG/Chart.js, xuất báo cáo)
│   ├── data/
│   │   └── real-data.js     # Bộ dữ liệu thực tế Khối 10 & Khối 11 môn Toán (GK1 2026-2027)
│   ├── lib-fallback.js      # Bộ tải CDN dự phòng an toàn (không dùng document.write)
│   ├── chart.umd.min.js     # Thư viện Chart.js (offline)
│   └── xlsx.full.min.js     # Thư viện SheetJS (offline)
├── grade10_math_data.csv    # Dữ liệu gốc CSV Khối 10 môn Toán
├── server.js                # HTTP server cục bộ (chống path traversal, security headers, graceful shutdown)
├── vercel.json              # Cấu hình triển khai Vercel (security headers, caching, rewrites)
├── package.json             # Scripts chạy & kiểm tra cú pháp
└── README.md
```

---

## 🌟 Tính Năng Nổi Bật

1. **🔐 Phân quyền & Phân cấp bộ môn**:
   - **Tổ trưởng Tổ KHTN - Thầy Thạch Thanh Tâm (`tamtt48@fpt.edu.vn`)**: Toàn quyền quản trị, chuyển đổi linh hoạt giữa 5 môn (Toán, Tin học, Sinh học, Hóa học, Vật lý) và xuất báo cáo tổng hợp toàn tổ.
   - **Trưởng môn Toán - Cô Nguyễn Hồng Chi (`chinh10@fpt.edu.vn`)**
   - **Trưởng môn Tin học - Thầy Trần Thanh Hiếu (`hieutt85@fpt.edu.vn`)**
   - **Trưởng môn Sinh học - Cô Trương Minh Phương (`phuongtm30@fpt.edu.vn`)**
   - **Trưởng môn Hóa học - Cô Nguyễn Tuyền Muội (`muoint@fpt.edu.vn`)**
   - **Trưởng môn Vật lý - Thầy Nguyễn Võ Anh Duy (`duynva3@fpt.edu.vn`)**

2. **📈 Thống kê & Phổ điểm trực quan (SVG + Chart.js)**:
   - Thống kê ĐTB, Trung vị, Min, Max, Độ lệch chuẩn (SD), Tỉ lệ đạt (≥ 5.0).
   - Biểu đồ phổ điểm toàn khối và từng lớp, tỉ lệ 4 tầng và so sánh chênh lệch giữa các lớp.

3. **🏷️ Phân tầng 4 nhóm & Dự báo xu hướng**:
   - 🟢 **Tốt** (≥ 8.0) · 🔵 **Khá** (6.5 – 7.9) · 🟡 **Đạt** (5.0 – 6.4) · 🔴 **Chưa đạt** (< 5.0).
   - Phát hiện nhóm cận tầng và cảnh báo sớm nguy cơ rớt chuẩn.

4. **💡 Kế hoạch giải pháp sư phạm & Xuất báo cáo đa định dạng**:
   - Đề xuất tự động cho nhóm Chưa đạt (VIP nâng hạng, Phụ đạo tập trung, Kèm 1-1) và nhóm Tốt (Tự học nâng cao, Đội tuyển HSG/STEM, Mentor trợ giảng).
   - Xuất báo cáo **Word (.doc)**, **PDF (in A4)**, và **Excel (.xlsx)** nhiều sheet chuẩn mẫu.

---

## 💻 Chạy Cục Bộ & Kiểm Tra

Yêu cầu: **Node.js >= 18** (chỉ dùng module built-in, không cần `npm install`).

```bash
# Kiểm tra cú pháp toàn bộ file JavaScript
npm run check

# Khởi chạy server cục bộ tại http://127.0.0.1:3000
npm start

# Khởi chạy chế độ tự reload khi sửa server.js
npm run dev
```

Có thể tùy chỉnh cổng/host qua biến môi trường: `PORT=8080 HOST=127.0.0.1 npm start`.

---

## 🚀 Triển Khai

- **Vercel**: Kết nối repo với Vercel, hệ thống tự động sử dụng cấu hình trong `vercel.json` (kèm security headers và cache cho tài nguyên tĩnh).
- **GitHub Pages**: Vào **Settings → Pages → Build and deployment → Branch: `main` / `/(root)` → Save**.

---

## 🔒 Lưu Ý Bảo Mật

> Phiên bản hiện tại là ứng dụng **static client-side** (xác thực chạy trực tiếp trên trình duyệt và lưu trong `localStorage`). Để triển khai ở môi trường sản xuất có yêu cầu bảo mật cao (dữ liệu thật của học sinh công khai trên Internet), nên bổ sung backend API xác thực thực sự (JWT/OAuth2 Google `@fpt.edu.vn`) và băm mật khẩu phía máy chủ thay vì lưu danh sách tài khoản trong mã nguồn frontend.

---

*Phát triển cho Tổ Khoa Học Tự Nhiên · Trường THPT FPT Cần Thơ*
