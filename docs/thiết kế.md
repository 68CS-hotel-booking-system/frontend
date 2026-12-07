# Thiết kế trang chủ client StayHub — Mục lục

Ngày: 06/11/2026. Tài liệu được chia thành hai tầng: **thiết kế các phần chính trước, thiết kế chi tiết bên trong từng phần sau**.

Phạm vi vẫn là home `/`, gồm màn đầu và nội dung khi cuộn. Các màn bên trong chỉ xác định đích đến và dữ liệu tiếp nối. Đây là đặc tả mục tiêu theo template/contract, không phải xác nhận API hoặc route đã triển khai.

## Tầng 1 — Các phần chính và cách liên kết

| Đọc trước | File | Nội dung |
| --- | --- | --- |
| 1 | [Tổng thể các phần chính](client-home/01-tong-the.md) | Mục tiêu, thứ tự các khối, bố cục desktop/mobile, nhận diện và quy tắc chung |
| 2 | [Luồng liên kết](client-home/02-luong-lien-ket.md) | CTA đi đâu, giữ dữ liệu gì, nguồn contract và phần chưa thuộc phạm vi |

## Tầng 2 — Chi tiết bên trong từng phần

| Thứ tự | File | Nội dung |
| --- | --- | --- |
| 1 | [Header và tài khoản](client-home/chi-tiet/01-header.md) | Logo, điều hướng, guest/user, menu mobile |
| 2 | [Hero và ảnh mở đầu](client-home/chi-tiet/02-hero.md) | Tiêu đề, mô tả, ảnh và vị trí trong màn hình đầu |
| 3 | [Form tìm kiếm](client-home/chi-tiet/03-tim-kiem.md) | Điểm đến, ngày ở, khách/phòng, validation và submit |
| 4 | [Khám phá điểm đến](client-home/chi-tiet/04-diem-den.md) | Card thành phố, ảnh và cách chuyển sang kết quả |
| 5 | [Chỗ nghỉ và card khách sạn](client-home/chi-tiet/05-cho-nghi.md) | Nội dung card, giá, trạng thái và đích chi tiết công khai |
| 6 | [Footer](client-home/chi-tiet/06-footer.md) | Nhóm link khám phá, cá nhân, hỗ trợ và chính sách |

## Cách sử dụng

- Chốt bố cục tổng thể trước; chưa đi vào từng input/card khi các phần chính còn thay đổi.
- Khi làm một phần, đọc hai file tầng 1 rồi chỉ mở file chi tiết của phần đó. Không cần giao toàn bộ bộ tài liệu cho một lượt thực hiện.
- Quy tắc dùng chung nằm ở tổng thể; route/contract/dữ liệu tiếp nối nằm ở luồng liên kết; file từng phần chỉ sở hữu thiết kế và kiểm tra của phần đó.
- Chưa thiết kế chi tiết màn kết quả, chi tiết khách sạn, checkout, thanh toán hoặc tài khoản. Những màn này chỉ là điểm tiếp nối của home.
- Lần bàn giao này chỉ chia và tổ chức Markdown; không sửa UI/API/router/backend, không commit/push.
