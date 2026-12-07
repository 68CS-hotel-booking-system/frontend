# Luồng liên kết từ home vào các màn bên trong

Đây là phần nối của **tầng tổng thể**. Đọc sau [các phần chính](01-tong-the.md), trước khi thiết kế chi tiết từng khối. File này là nguồn chung cho đích CTA và dữ liệu phải giữ; các file chi tiết chỉ dẫn lại.

## Đích đến và dữ liệu tiếp nối

Các route FE dưới đây là **đề xuất điều hướng**, cần chốt khi triển khai; không phải URL API và không mặc định đã tồn tại trong router hiện tại. Phạm vi thiết kế màn sâu hơn dừng ở bảng này.

| Thao tác từ home | Màn đích đề xuất | Thông tin phải được giữ | Chức năng tối thiểu của màn đích |
| --- | --- | --- | --- |
| Submit tìm kiếm | `/hotels?...` | Thành phố, ngày ở, số khách, số phòng | Hiển thị kết quả và các điều kiện đang áp dụng; cho sửa/lọc tiếp |
| Chọn điểm đến | `/hotels?cityId=...` cộng điều kiện còn lại | Thành phố mới và các lựa chọn đã nhập | Tìm đúng phạm vi thành phố |
| Xem tất cả chỗ nghỉ | `/hotels?...` | Điều kiện hiện tại nếu có | Danh sách có phân trang; đặt về trang đầu khi thay bộ lọc |
| Nhấn card khách sạn | `/hotels/:hotelId?...` | ID khách sạn, kỳ ở, số khách, số phòng | Thông tin công khai, loại phòng, khả dụng, chính sách và báo giá |
| Đăng nhập | `/login?returnTo=...` | Đường dẫn nội bộ an toàn và ngữ cảnh khám phá | Đăng nhập xong về đúng nơi đang xem; không tự ép khách vào admin |
| Đặt phòng của tôi | `/account/bookings` | Phiên và tài khoản hiện tại | Chỉ xem đơn của mình; khách chưa đăng nhập đi qua login rồi quay lại |
| Khiếu nại của tôi | `/account/complaints` | Phiên và tài khoản hiện tại | Theo dõi phản ánh gắn booking; gửi phản ánh từ đơn phù hợp |
| Tài khoản | `/account/profile` | Phiên hiện tại | Hồ sơ, mật khẩu và avatar; chưa thiết kế form chi tiết ở đây |
| Hỗ trợ đơn đặt ở footer | `/account/bookings` | Đích quay lại sau login | Chọn đơn rồi mở chức năng khiếu nại/hỗ trợ gắn booking |

Quy tắc tiếp nối:

1. Thành phố, ngày ở, số khách/số phòng đi trong query của màn kết quả/chi tiết để tải lại và chia sẻ được. Không đưa token, mật khẩu, email hoặc số điện thoại vào URL.
2. URL dùng ID ổn định, giao diện hiển thị tên đã resolve. Trở lại từ chi tiết phải khôi phục bộ lọc, trang kết quả và vị trí cuộn khi phù hợp.
3. Chỉ chuyển khi có ID thật và điều kiện hợp lệ; không ghép nhãn điểm đến đẹp với một truy vấn không liên quan.
4. Luồng về sau: **Home → Kết quả → Chi tiết & chọn loại phòng → Báo giá → Đăng nhập/xác minh nếu cần → Tạo booking → Thanh toán → Chi tiết đơn**. Đăng nhập có thể xảy ra sớm hơn; nếu báo giá đã cũ phải lấy lại để khách xác nhận.
5. Nhấn tìm, xem giá hoặc mở khách sạn không được thông báo đã giữ phòng. Việc giữ chỗ chỉ xảy ra sau khi tạo booking thành công; kết quả thanh toán phải do BE xác nhận.

## Contract mục tiêu

| Khối home/đích tiếp nối | Contract mục tiêu | Giới hạn |
| --- | --- | --- |
| Điểm đến | HT01 `GET /api/v1/cities` | Ảnh do biên tập ánh xạ, không suy ra từ response danh mục |
| Bộ lọc tiện ích ở màn kết quả | HT02 `GET /api/v1/amenities` | Không cần nhồi bộ lọc đầy đủ vào home |
| Kết quả và card khách sạn | HT03 `GET /api/v1/hotels` | Bộ lọc/sort đúng whitelist; kết quả chưa giữ chỗ |
| Chi tiết và loại phòng | HT04–HT05 | Tiếp nhận đúng khách sạn và điều kiện từ home |
| Ảnh khách sạn | `coverMediaId`, `imageMediaIds` và MD02 | Resolve URL truy cập ảnh qua cơ chế media, không đoán URL từ UUID |
| Menu tài khoản | ID09, ID12 | Dữ liệu và quyền thật; wire contract phải đối chiếu source khi tích hợp |
| Các bước đặt phòng sau chi tiết | IV01, PR03, BK01 và nhóm PM | Chỉ định hướng luồng trong tài liệu này |

Các mã API là tham chiếu yêu cầu trong contract; khi tích hợp phải đối chiếu source/DTO thực tế. Không coi API dự kiến là đã chạy.

## Những phần template chưa thuộc phạm vi chính

| Phần template | Quyết định cho home theo contract hiện tại |
| --- | --- |
| Nút tim, số chỗ nghỉ đã lưu | Chưa có wishlist API; chưa đặt thành chức năng tài khoản hoặc lối điều hướng bắt buộc |
| Bộ lọc glamping, di sản, wellness, thú cưng… | Chưa có field/phân loại tương ứng trong contract; không giữ dưới dạng bộ lọc có vẻ hoạt động nếu chưa chốt dữ liệu/mapping |
| Review, xếp hạng theo đánh giá | Reviews chưa chốt phạm vi; chỉ hiển thị hạng sao từ dữ liệu khách sạn nếu có |
| Đăng ký newsletter | Chưa có contract; bỏ form nhập email trong bản nối API chính thức thay vì báo đăng ký thành công giả |
| Trải nghiệm | Có thể dùng một ảnh/câu giới thiệu dẫn về chỗ nghỉ; chưa có màn đặt trải nghiệm hoặc hệ thống bài viết |
| Hợp tác đối tác | Owner tự đăng ký chưa thuộc phiên bản đầu; bỏ CTA đăng ký tự động. Chỉ thêm liên hệ thật nếu được cung cấp và duyệt |
| Danh sách voucher công khai | Contract quản lý voucher không phải API công khai cho khách; home chưa thêm kho mã. Nhập mã ở luồng báo giá theo PR03 |
| Chính sách và liên hệ ở footer | Chỉ đặt link có nội dung/đích đến thật. Chính sách riêng của khách sạn phải đọc ở chi tiết/báo giá/booking, không thay bằng lời hứa chung |

## Giới hạn màn bên trong

Chỉ xác định màn cần mở, dữ liệu cần tiếp nhận và chức năng tối thiểu để luồng home có ý nghĩa. Chưa thiết kế layout/form chi tiết của kết quả tìm kiếm, chi tiết khách sạn, checkout, thanh toán hay tài khoản.

Chỉ tạo tài liệu trong đợt này; không sửa UI, API, router hoặc backend.

[Về mục lục](../thiết%20kế.md) · [Tổng thể](01-tong-the.md) · [Bắt đầu chi tiết Header](chi-tiet/01-header.md)
