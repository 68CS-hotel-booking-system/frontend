# Tích hợp quản lý khách sạn

Frontend gọi backend hiện tại qua shared HTTP client, base `/api/v1`. Không sửa backend. Các chức năng dưới đây không fallback về mock. Data fixtures trong test chỉ phục vụ kiểm tra contract.

## API đang sử dụng

Mọi đường dẫn trong bảng đã gồm `/api/v1`. `{hotelId}`, `{roomTypeId}`, `{roomId}`, `{albumId}`, `{blockId}` là UUID thật từ backend.

| Nhóm | API | Giao diện |
|---|---|---|
| Danh mục | GET /cities; GET /amenities | Chọn thành phố, danh mục tiện ích |
| Khách sạn | GET/POST /management/hotels; GET/PATCH /management/hotels/{hotelId} | Danh sách, tạo hồ sơ, chỉnh hồ sơ và liên hệ |
| Duyệt | PATCH /management/hotels/{hotelId}/approve | Admin duyệt; BE kiểm điều kiện |
| Media | POST /media; GET /media/{mediaId}/access | Upload và URL xem ảnh |
| Gallery | GET/PUT /management/hotels/{hotelId}/images | Danh sách ảnh, ảnh bìa, thứ tự, phân loại album |
| Album | GET/POST /management/hotels/{hotelId}/image-albums | Danh sách và tạo album |
| Album | PATCH/DELETE /management/hotels/{hotelId}/image-albums/{albumId} | Sửa tên/mô tả, xóa album |
| Album | PUT /management/hotels/{hotelId}/image-albums/order | Sắp thứ tự toàn bộ album |
| Tiện ích hotel | PUT /management/hotels/{hotelId}/amenities | Thay toàn bộ tiện ích HOTEL |
| Tiện ích hạng phòng | PUT /management/hotels/{hotelId}/room-types/{roomTypeId}/amenities | Thay toàn bộ tiện ích ROOM của hạng đã chọn |
| Đọc tiện ích đã gán | GET /hotels/{hotelId}; GET /hotels/{hotelId}/room-types | Đọc tiện ích qua dữ liệu công khai khi ACTIVE |
| Hạng phòng | GET/POST /management/hotels/{hotelId}/room-types; PATCH /management/hotels/{hotelId}/room-types/{roomTypeId} | Danh sách, tạo, sửa, mở/ngừng bán |
| Phòng vật lý | GET/POST /management/hotels/{hotelId}/rooms; PATCH /management/hotels/{hotelId}/rooms/{roomId} | Danh sách phân trang, tạo, sửa, thay đổi hoạt động |
| Giá theo ngày | GET/PUT /management/hotels/{hotelId}/room-types/{roomTypeId}/rates | Đọc/lưu giá; giữ nguyên quy tắc ngày GET bao gồm endDate, PUT dùng endDateExclusive |
| Tồn kho | GET /management/hotels/{hotelId}/room-calendar | Số đang phục vụ, bị chặn, giữ/đặt, còn trống do BE trả |
| Lịch chặn | GET/POST /management/hotels/{hotelId}/room-blocks | Tra cứu và tạo lịch chặn |
| Lịch chặn | PATCH /management/hotels/{hotelId}/room-blocks/{blockId} | Sửa ngày/lý do lịch chặn |
| Lịch chặn | POST /management/hotels/{hotelId}/room-blocks/{blockId}/release | Giải phóng, kèm lý do |
| Buồng phòng | PATCH /management/hotels/{hotelId}/rooms/{roomId}/readiness | READY hoặc DIRTY |
| Chính sách có API | PATCH /management/hotels/{hotelId} | Lưu giờ nhận/trả phòng cùng version |

## Quy tắc và giới hạn của backend

- PATCH hotel chỉ gửi trường được thay đổi và `version` đang đọc. Không gửi cityId, ownerId hoặc status trong PATCH. Backend chưa hỗ trợ xóa nội dung bằng null/chuỗi trống. Tọa độ sửa phải gửi cả latitude và longitude, tối đa sáu chữ số thập phân. Contact phone/email được giữ trong DTO quản lý.
- Album và gallery dùng chung version khách sạn. Các ghi media được tuần tự hóa theo hotel trong cùng phiên FE và đọc lại version trước khi ghi. Gặp 409 thì tải lại dữ liệu, không tự động phát lại mutation. Xóa album giữ ảnh, đưa về nhóm chưa phân loại; FE không tạo album mặc định giả hoặc lưu phân loại vào localStorage.
- Tiện ích được thay toàn bộ bằng PUT và response là object tiện ích. FE map về id được chọn. ACTIVE đọc lại qua API công khai. Với hotel nháp hoặc hạng ngừng bán, BE chưa có API quản lý để đọc tiện ích đã gán. FE ghi rõ trạng thái chưa biết và yêu cầu chọn xác nhận thay thế toàn bộ. Sau PUT, response được giữ trong cache phiên; reload vẫn không thể đọc lại cho đối tượng chưa công khai. Không giả danh sách rỗng là dữ liệu đã lưu.
- Giá quản lý cho phép chuẩn bị khi hotel DRAFT/SUSPENDED; LOCKED bị chặn. Hạng phải đang bán. Không tự tính hoặc giả giá khi chưa cấu hình.
- Lịch tồn kho/chặn dùng khoảng ngày bao gồm cả ngày kết thúc; lịch tra cứu theo giới hạn BE. Không suy ra availableRooms từ các cột khác. Tạo lịch chặn mới cần hotel ACTIVE; chồng lấn, giữ chỗ và điều kiện phòng do BE kiểm tra.
- List hạng phòng của BE chưa trả maxOccupancy/basePrice. Các trường chưa biết không được thay bằng số giả; khi sửa sức chứa, người dùng phải nhập tổng sức chứa. PATCH có thể lưu các trường này theo contract hiện có.
- Chưa có API lưu chính sách hủy, quy định trẻ em, ghi chú lưu trú, nên FE chỉ chỉnh giờ nhận/trả và thông báo giới hạn. Đã bỏ lựa chọn chính sách mẫu. Không tạo endpoint hoặc báo lưu thành công cho các trường chưa có API.

## Kiểm chứng

Test contract kiểm phương thức/path/body, expectedVersion, lỗi 409 và mapping response. Test form kiểm trường hợp tiện ích chưa đọc được, giờ chính sách và giá khi hotel còn DRAFT. Lint, TypeScript, test suite và build chạy bằng `npm run check`. Các test dùng HTTP response fixtures; không thay thế kiểm thử với DB và storage R2 đang chạy.
