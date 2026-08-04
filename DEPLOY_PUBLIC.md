# Deploy Roomie.vn công khai và lưu dữ liệu khi tắt máy

Mục tiêu: đưa web lên cloud để người khác vào được bằng link HTTPS, đăng bài/chỉnh bài/upload ảnh-video được, dữ liệu vẫn còn khi máy cá nhân tắt.

## Phương án dễ nhất cho code hiện tại

Chọn **Render Web Service + Persistent Disk**.

Lý do: dự án hiện là một Node server phục vụ cả frontend, API, file upload và file JSON `roomie-db.json`. Nếu dùng Render kèm Persistent Disk, ta không phải viết lại app sang database ngay. Chỉ cần để dữ liệu ở thư mục `DATA_DIR=/opt/render/project/src/storage`.

Lưu ý: Render Persistent Disk thường cần gói trả phí. Nếu dùng gói free không có disk, file JSON và upload có thể mất khi redeploy/restart.

## Những gì đã chuẩn bị trong code

- `server.js` đã hỗ trợ biến môi trường `DATA_DIR`.
- Local vẫn chạy như cũ bằng `npm start`.
- Khi deploy cloud:
  - Database demo nằm ở `/opt/render/project/src/storage/data/roomie-db.json`.
  - File upload nằm ở `/opt/render/project/src/storage/uploads`.
  - Link `/uploads/...` vẫn xem được từ trình duyệt.
- `render.yaml` đã cấu hình sẵn service, health check và persistent disk 1GB.

## Các bước làm trên Render

1. Tạo tài khoản tại Render.
2. Đưa thư mục dự án này lên GitHub.
3. Vào Render Dashboard, chọn **New +** -> **Blueprint** nếu dùng `render.yaml`, hoặc **Web Service** nếu tạo thủ công.
4. Kết nối repository GitHub chứa dự án.
5. Nếu tạo thủ công, điền:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
   - Environment Variable:
     - `NODE_ENV=production`
     - `DATA_DIR=/opt/render/project/src/storage`
6. Thêm Persistent Disk:
   - Name: `roomie-storage`
   - Mount path: `/opt/render/project/src/storage`
   - Size: `1GB`
7. Bấm deploy. Sau khi deploy xong, Render sẽ cấp link dạng:
   - `https://roomie-mvp.onrender.com`

## Kiểm tra sau khi deploy

Mở:

```text
https://ten-web-cua-ban.onrender.com/api/health
```

Nếu thấy JSON trả về là server đang sống.

Sau đó kiểm tra đủ 4 việc:

1. Đăng ký/đăng nhập thử.
2. Đăng một tin mới có ảnh/video.
3. Refresh web, tìm lại tin vừa đăng.
4. Tắt máy cá nhân, dùng điện thoại/thiết bị khác mở lại link Render.

## Giới hạn của phương án này

- Đây vẫn là MVP, chưa có tài khoản thật với mật khẩu mã hóa/database production.
- File JSON phù hợp demo/lớp học, chưa phù hợp nếu có rất nhiều người dùng cùng lúc.
- Nếu muốn làm bản nghiêm túc hơn sau này, nên chuyển sang Supabase/Postgres để lưu users, listings, reviews, chat và dùng object storage cho ảnh/video.
