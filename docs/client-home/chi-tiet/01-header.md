# Header, điều hướng và tài khoản

Phần của trang chủ `/`. Câu hỏi cần trả lời: **Tôi đang ở đâu và vào tài khoản như thế nào?**

Đọc trước: [Tổng thể các phần chính](../01-tong-the.md) và [Luồng liên kết](../02-luong-lien-ket.md). Áp dụng nhận diện, responsive và trạng thái chung ở file tổng thể.

## Thiết kế chi tiết

- Logo dùng thống nhất tên **StayHub**, nhấn về `/` và về đầu trang.
- **Khám phá** về đầu trang/khối tìm kiếm; **Điểm đến** cuộn đến khối điểm đến; **Chỗ nghỉ** cuộn đến khối khách sạn. Phân biệt đây là các neo trong home, chưa phải ba hệ chức năng độc lập.
- Khách chưa đăng nhập: hiện nút **Đăng nhập**, đi `/login`; đăng ký là lựa chọn trong luồng đăng nhập.
- Khách đã đăng nhập: tên/avatar và menu **Đặt phòng của tôi**, **Khiếu nại của tôi**, **Tài khoản**, **Đăng xuất**. Khi thông tin đang tải, dùng trạng thái chờ gọn, không hiện tên hoặc vai trò giả.
- Quyền quản trị hoặc vận hành được xác minh thì có thể thêm lối vào tương ứng trong menu tài khoản. Không đặt nút admin nổi bật trên thanh điều hướng dành cho khách.
- Trên mobile giữ logo, nút tài khoản và menu; điều hướng có nhãn, hỗ trợ Escape, trả focus và đóng sau khi chọn.

## Kiểm tra riêng

- Guest thấy nút đăng nhập; người có phiên thấy đúng tài khoản đang dùng.
- Mỗi mục điều hướng cuộn/mở đúng đích theo file luồng; sticky header không che tiêu đề section.
- Menu mobile đóng được bằng Escape, trả focus về nút mở và không tràn ngang.
- Không hiện tên mẫu hoặc quyền admin chưa được xác minh.

## Ranh giới

Chỉ thiết kế phần này bên trong home. Các màn kết quả, chi tiết khách sạn, đặt phòng và tài khoản chỉ là đích điều hướng; chưa thiết kế chi tiết trong tài liệu này.

[Về mục lục](../../thiết%20kế.md) · [Các phần chính](../01-tong-the.md)
