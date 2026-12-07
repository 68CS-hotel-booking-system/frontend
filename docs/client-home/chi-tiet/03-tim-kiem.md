# Form tìm kiếm chỗ nghỉ

Phần của trang chủ `/`. Câu hỏi cần trả lời: **Tôi cần nhập gì để tìm đúng chỗ nghỉ?**

Đọc trước: [Tổng thể các phần chính](../01-tong-the.md) và [Luồng liên kết](../02-luong-lien-ket.md). Áp dụng nhận diện, responsive và trạng thái chung ở file tổng thể.

## Thiết kế chi tiết

| Trường | Yêu cầu UI | Dữ liệu tiếp nối |
| --- | --- | --- |
| Điểm đến | Combobox có tìm tên thành phố, chọn từ danh mục; có nút xóa. Không gửi văn bản tự do thành một bộ lọc mà contract chưa hỗ trợ | `cityId`; tên thành phố dùng để hiển thị |
| Nhận phòng | Chọn ngày bằng lịch; không cho ngày quá khứ theo ngày kinh doanh được áp dụng | `checkIn`, định dạng ngày `YYYY-MM-DD` |
| Trả phòng | Phải sau nhận phòng; sửa nhận phòng phải kiểm tra lại ngày trả | `checkOut`, định dạng ngày `YYYY-MM-DD` |
| Khách & phòng | Popover/sheet với hai số riêng: số khách và số phòng, mỗi số tối thiểu 1; tóm tắt rõ khi đóng | `guestCount`, `quantity` |
| Tìm chỗ nghỉ | Nút chính, nhãn đầy đủ; submit bằng Enter và bàn phím; lỗi hiện cạnh trường | Điều hướng sang kết quả, không chỉ cuộn hoặc lọc mảng demo trên home |

- Mở home lần đầu không tự điền ngày mẫu trong template. Có thể mặc định 2 khách/1 phòng; khách thay đổi được, chưa đặt ra cách chia người lớn/trẻ em khi contract chỉ có `guestCount`.
- Được khám phá theo thành phố hoặc xem tất cả khi chưa có kỳ ở. Nếu đã chọn một ngày thì yêu cầu đủ hai ngày cùng số khách/số phòng để tìm theo kỳ ở, đúng HT03.
- Text đã gõ ở điểm đến nhưng chưa khớp một lựa chọn cần được xác nhận hoặc báo lỗi; không âm thầm bỏ qua và tìm ở một nơi khác.
- Trước submit: kiểm tra dữ liệu và hiển thị lỗi cụ thể. Sau submit: hiển thị điều kiện đã chọn trên màn kết quả; lỗi tải kết quả được xử lý ở màn đó.
- Không khóa tìm kiếm bằng yêu cầu đăng nhập. Đăng nhập/xác minh email chỉ bắt buộc khi khách tạo booking; áp voucher khi báo giá cần đăng nhập theo PR03.

## Responsive và trạng thái riêng

- Desktop ưu tiên một hàng; tablet hai cột; mobile điểm đến toàn hàng, cặp ngày cạnh nhau khi đủ rộng.
- Khách/phòng dùng popover hoặc sheet; nút tăng/giảm có nhãn, không xuống dưới 1.
- Đang tải/lỗi danh mục chỉ ảnh hưởng trường điểm đến, có thông báo và thử lại; không khóa toàn bộ home.
- Lỗi ngày/điểm đến hiện cạnh trường và được thông báo bằng chữ; Enter và bàn phím hoạt động.

## Kiểm tra riêng

- Không gửi chuỗi tự do thay cityId, ngày mẫu hoặc chỉ một nửa kỳ ở.
- Sang màn kết quả vẫn thấy đúng thành phố, ngày ở, số khách và số phòng vừa chọn.
- Các tên query và quy tắc quay lại dùng chung theo file luồng, không đặt thêm keyword/phong cách ngoài contract.

## Ranh giới

Chỉ thiết kế phần này bên trong home. Các màn kết quả, chi tiết khách sạn, đặt phòng và tài khoản chỉ là đích điều hướng; chưa thiết kế chi tiết trong tài liệu này.

[Về mục lục](../../thiết%20kế.md) · [Các phần chính](../01-tong-the.md)
