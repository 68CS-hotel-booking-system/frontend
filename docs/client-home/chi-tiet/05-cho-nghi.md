# Khối chỗ nghỉ và card khách sạn

Phần của trang chủ `/`. Câu hỏi cần trả lời: **Có khách sạn nào phù hợp để tôi xem tiếp?**

Đọc trước: [Tổng thể các phần chính](../01-tong-the.md) và [Luồng liên kết](../02-luong-lien-ket.md). Áp dụng nhận diện, responsive và trạng thái chung ở file tổng thể.

## Thiết kế chi tiết

Mỗi card gồm: ảnh đại diện, tên khách sạn, thành phố/địa chỉ ngắn, hạng sao nếu có, thông tin giá hợp lệ và hành động **Xem phòng**. Ảnh/tên/CTA cùng đi tới một chi tiết khách sạn.

- Lấy 4–6 khách sạn từ truy vấn công khai HT03, theo thứ tự hợp lệ của API. Đây là tập để khám phá, chưa có cơ sở gọi là cá nhân hóa hoặc xếp hạng tốt nhất. Nếu cần tuyển chọn thủ công, phải có danh sách ID và quy trình cấu hình riêng được duyệt.
- Khi chưa chọn kỳ ở: hiển thị `fromNightPrice` với nhãn **Từ … / đêm** nếu có. Khi đã có kỳ ở: ưu tiên `stayTotalFromAmount` với nhãn **Từ … cho cả kỳ ở**, kèm số đêm/số phòng của điều kiện đang áp dụng.
- Không nhân giá “từ” với số đêm để tự tính tổng; không tính tồn, voucher hoặc phí trên home. Giá chi tiết được kiểm tra lại ở màn phòng/báo giá.
- Giá thiếu/null: ghi **Chọn ngày để xem giá** hoặc **Xem phòng và giá** theo ngữ cảnh; không in `0đ` hay “Miễn phí”.
- `starRating` là hạng sao khách sạn, khác điểm đánh giá của khách. Không tự thêm “4,9/5”, số review, “chỉ còn 1 phòng”, giảm giá gạch ngang hoặc huy hiệu ưu đãi.
- Khách không được chuyển đến `/management/hotels`, `/management/rates` hoặc trang admin khi nhấn card. Đích đến phải là chi tiết công khai.
- Không lồng nút trong link toàn card; có focus rõ và không tạo nhiều vùng click dẫn đến các khách sạn khác nhau.

## Trình bày và trạng thái riêng

- Tiêu đề đề xuất: **Khám phá chỗ nghỉ**; có liên kết xem tất cả sang màn kết quả theo ngữ cảnh hiện tại.
- Desktop ba cột, tablet hai cột, mobile một cột; ảnh cùng tỷ lệ, tên và thông tin giá không bị cắt mất nghĩa.
- Loading dùng skeleton đúng khung; lỗi có thử lại tại khối; rỗng có giải thích và hành động đổi điều kiện/xem tất cả.
- Khi ảnh lỗi vẫn giữ tên khách sạn, CTA và tỷ lệ khung, không làm các card nhảy kích thước.

## Kiểm tra riêng

- Mỗi card mở đúng khách sạn công khai và giữ điều kiện tìm kiếm.
- Giá từ/đêm và giá cả kỳ ở phân biệt rõ; null không thành 0đ.
- Không gắn review, ưu đãi, số phòng còn lại hoặc xếp hạng tuyển chọn nếu nguồn không có.

## Ranh giới

Chỉ thiết kế phần này bên trong home. Các màn kết quả, chi tiết khách sạn, đặt phòng và tài khoản chỉ là đích điều hướng; chưa thiết kế chi tiết trong tài liệu này.

[Về mục lục](../../thiết%20kế.md) · [Các phần chính](../01-tong-the.md)
