# Roomie.vn — bộ mã nguồn website

Đây là toàn bộ website kèm backend MVP. Nếu chỉ cần xem giao diện tĩnh, mở file `index.html` bằng trình duyệt là chạy. Nếu muốn test đăng tin, bình luận, chat và form liên hệ qua backend, chạy server Node ở bên dưới.

## Có gì trong này

| File | Nhiệm vụ | Bạn có cần sửa không? |
|---|---|---|
| `index.html` | Khung xương trang: các khối, nút, chữ cố định | Có — sửa chữ, tiêu đề, thông tin liên hệ |
| `styles.css` | Toàn bộ phần "nhìn": màu, phông, khoảng cách | Có — 20 dòng đầu là bảng màu |
| `data.js` | Toàn bộ dữ liệu: khu vực, tiện ích, tính cách, tin đăng, bài bảng tin | Có — đây là chỗ sửa nhiều nhất |
| `app.js` | Bộ não: lọc, tính độ hợp gu, xếp hạng bài, chat | Chỉ sửa khi muốn đổi công thức |
| `server.js` | Backend MVP: API, lưu tin đăng/bình luận/chat/liên hệ vào file JSON | Có — sửa khi muốn thêm endpoint |
| `data/roomie-db.json` | Database file được tạo tự động khi chạy backend | Không sửa tay nếu đang demo |
| `n8n-workflow.json` | Luồng tự động hoá mẫu để nạp vào n8n | Không bắt buộc |

## Chạy thử giao diện tĩnh trong 30 giây

1. Giải nén thư mục ra Desktop.
2. Bấm đúp vào `index.html`.
3. Trình duyệt mở ra website.

Nếu ảnh không hiện: máy bạn đang chặn mạng. Ảnh lấy từ `picsum.photos`, cần internet.

## Chạy bản có backend để test MVP

1. Mở terminal trong thư mục này.
2. Chạy `npm start`.
3. Mở `http://localhost:5173`.

Backend dùng Node.js thuần, không cần `npm install`. Dữ liệu runtime được lưu ở `data/roomie-db.json`, nên đăng tin/bình luận/chat sẽ còn sau khi tải lại trang trên cùng máy.

## Đưa lên mạng để có đường link (2 phút)

1. Vào https://app.netlify.com/drop
2. Kéo nguyên **thư mục** này thả vào ô giữa màn hình.
3. Netlify trả về một đường link dạng `https://ten-ngau-nhien.netlify.app` — đó là website của bạn.
4. Đăng nhập Netlify (bằng GitHub hoặc email) rồi vào **Site settings → Change site name** để đổi thành `roomie-vn.netlify.app`.

## Ba chỗ sửa đầu tiên

**Đổi tên thương hiệu:** mở `index.html`, dùng Ctrl+H tìm `Roomie` thay bằng tên nhóm chọn. Nhớ sửa cả thẻ `<title>` ở dòng 6.

**Đổi bảng màu:** mở `styles.css`, sửa 8 dòng đầu trong khối `:root`. Ví dụ đổi `--jade:#1B6B57` thành `#2563EB` là cả trang chuyển sang tông xanh dương.

**Đổi số liệu ở đầu trang:** mở `data.js`, tìm `const STATS` và sửa nội dung trong đó.

## Lưu ý về dữ liệu

- Nếu mở thẳng `index.html`, tài khoản, tin bạn đăng, bình luận và tin nhắn vẫn lưu bằng `localStorage`. Nếu chạy `npm start` và mở `http://localhost:5173`, các thao tác chính được lưu vào backend file JSON. Đây vẫn là backend demo local, chưa phải database sản phẩm thật hay đồng bộ real-time giữa nhiều máy.
- Ảnh phòng là ảnh ngẫu nhiên từ `picsum.photos`. Muốn dùng ảnh thật: bỏ ảnh vào thư mục `images/` rồi trong `data.js` đổi `https://picsum.photos/...` thành `images/phong-1.jpg`.
- Toàn bộ số liệu người dùng trên trang là dữ liệu bản demo và đã được ghi chú rõ như vậy ngay dưới dải số liệu. Đừng bỏ dòng ghi chú đó đi — hội đồng chấm sẽ đánh giá cao sự trung thực hơn là một con số đẹp không có thật.
