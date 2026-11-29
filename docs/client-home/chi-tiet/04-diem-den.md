# Khối khám phá điểm đến

Phần của trang chủ `/`. Câu hỏi cần trả lời: **Tôi chưa biết nên đi đâu, có thể bắt đầu từ đâu?**

Đọc trước: [Tổng thể các phần chính](../01-tong-the.md) và [Luồng liên kết](../02-luong-lien-ket.md). Áp dụng nhận diện, responsive và trạng thái chung ở file tổng thể.

## Thiết kế chi tiết

- Hiển thị khoảng 4 điểm đến, ảnh cùng ngôn ngữ thị giác, tên dễ đọc. Dữ liệu tên/ID từ HT01; ảnh là nội dung biên tập đã ánh xạ với thành phố, vì contract danh mục thành phố chưa cung cấp ảnh.
- Nếu các thành phố mong muốn trong template chưa tồn tại ở danh mục thật, không tạo UUID giả; thay bằng lựa chọn có thật hoặc ẩn card đó.
- Nhấn card: thay `cityId`, giữ kỳ ở/số khách/số phòng đang có và mở màn kết quả. Không xóa các lựa chọn khác một cách bất ngờ.
- Chỉ ghi “X chỗ nghỉ” khi có tổng đúng của truy vấn tương ứng; không lấy số card đang tải làm tổng. Tránh nhãn “thịnh hành”, “được yêu thích nhất” nếu không có tiêu chí và dữ liệu chứng minh.
- Không cần màn chi tiết thành phố riêng trong đợt này. “Xem tất cả chỗ nghỉ” mở màn kết quả; menu “Điểm đến” cuộn đến khối này.

## Nội dung và tương tác riêng

- Tiêu đề đề xuất: **Đi đâu mùa này?** Mỗi card có ảnh, tên thành phố và lời mời khám phá ngắn.
- Dùng một card lớn và các card nhỏ như tinh thần template nếu đủ diện tích; mobile giữ tên và vùng nhấn rõ ràng.
- Không có ảnh thì giữ tên thành phố và nền dự phòng; tải danh mục lỗi phải có thông báo/thử lại.

## Kiểm tra riêng

- Card ánh xạ đúng tên, ảnh và cityId thật.
- Nhấn một thành phố không làm mất kỳ ở/số khách/số phòng đang có.
- Không cần tạo màn chi tiết điểm đến hoặc dữ liệu đếm giả để hoàn thành khối này.

## Ranh giới

Chỉ thiết kế phần này bên trong home. Các màn kết quả, chi tiết khách sạn, đặt phòng và tài khoản chỉ là đích điều hướng; chưa thiết kế chi tiết trong tài liệu này.

[Về mục lục](../../thiết%20kế.md) · [Các phần chính](../01-tong-the.md)
