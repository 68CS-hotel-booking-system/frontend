# Tổng thể các phần chính của trang chủ client

Ngày: 06/11/2026. Đây là **tầng thiết kế đầu tiên**: chốt bố cục, vai trò từng phần và nguyên tắc dùng chung trước khi đi vào trường nhập, card hoặc menu.

Phạm vi: home `/` và nội dung khi cuộn trang. Đây là đặc tả mục tiêu theo contract, không phải xác nhận route/API đã triển khai.

## Mục tiêu, căn cứ và hướng thiết kế

Trong vài giây đầu, khách cần hiểu StayHub giúp tìm và đặt chỗ nghỉ, biết bắt đầu tìm ở đâu và thấy được hình ảnh của những nơi có thể khám phá. Hành động chính là **Tìm chỗ nghỉ**; hành động tiếp theo là **Xem phòng** của một khách sạn.

Căn cứ:

- Template `client-home.html` trong `C:\Users\Admin\Downloads\Xin-Chào.zip`: bố cục biên tập, ảnh điểm đến/chỗ nghỉ, hai font Cormorant Garamond và Plus Jakarta Sans, nền giấy sáng và màu nhấn vàng trầm. `index.html` và `dashboard.html` trong ZIP là các màn admin, không phải home client.
- [Contract API](../../../hotel-booking-backend/hotel-booking-backend/docs/api/README.md), đặc biệt [hotel](../../../hotel-booking-backend/hotel-booking-backend/docs/api/hotel.md), [identity](../../../hotel-booking-backend/hotel-booking-backend/docs/api/identity.md), [pricing](../../../hotel-booking-backend/hotel-booking-backend/docs/api/pricing.md) và [booking](../../../hotel-booking-backend/hotel-booking-backend/docs/api/booking.md).
- [Kiến trúc frontend hiện tại](../frontend-architecture.md). Giữ stack và ranh giới feature khi triển khai sau này.

Hướng thiết kế chọn cho tài liệu này: giữ nhận diện và chất ảnh của template, đưa tìm kiếm lên sớm, nối mọi nội dung khám phá với kết quả tìm kiếm hoặc khách sạn cụ thể. Không biến home thành dashboard số liệu hoặc một trang quảng cáo chỉ có nút đăng ký. Nguyên tắc Material 3 áp dụng cho form, trạng thái và khả năng tiếp cận; không bê sidebar hoặc bảng biểu admin sang client.

## Các phần chính và thứ tự hiển thị

| Khối | Câu hỏi của khách | Nội dung trả lời | Hành động tiếp theo |
| --- | --- | --- | --- |
| Header | Tôi đang ở đâu, tài khoản của tôi ở đâu? | StayHub, điều hướng khám phá, đăng nhập/menu tài khoản | Tìm kiếm hoặc vào khu vực cá nhân |
| Hero + tìm kiếm | Tôi có thể tìm chỗ nghỉ như thế nào? | Một lời giới thiệu ngắn, ảnh thật, form điểm đến/ngày ở/khách/phòng | Sang kết quả tìm kiếm |
| Điểm đến | Tôi chưa biết nên đi đâu | Một số thành phố với ảnh và tên rõ ràng | Xem chỗ nghỉ tại thành phố đã chọn |
| Chỗ nghỉ để khám phá | Có những khách sạn nào? | 4–6 khách sạn với ảnh, vị trí, thông tin giá có nguồn | Xem chi tiết khách sạn |
| Footer | Tôi muốn xem lại đơn hoặc tìm hỗ trợ | Đường dẫn đặt phòng của tôi, tài khoản và thông tin chính sách đã có nội dung | Vào chức năng liên quan |

Không cần thêm khối ở giữa nếu khối đó không giúp tìm hoặc đánh giá một chỗ nghỉ. Trang chủ không phải danh sách đầy đủ; danh sách dài, sắp xếp và bộ lọc chi tiết thuộc màn kết quả.

Chi tiết từng phần được tách riêng:

| Phần | Tài liệu chi tiết |
| --- | --- |
| Header và tài khoản | [01-header.md](chi-tiet/01-header.md) |
| Hero và ảnh mở đầu | [02-hero.md](chi-tiet/02-hero.md) |
| Form tìm kiếm | [03-tim-kiem.md](chi-tiet/03-tim-kiem.md) |
| Khối điểm đến | [04-diem-den.md](chi-tiet/04-diem-den.md) |
| Khối chỗ nghỉ và card khách sạn | [05-cho-nghi.md](chi-tiet/05-cho-nghi.md) |
| Footer | [06-footer.md](chi-tiet/06-footer.md) |

Hero và tìm kiếm đứng cạnh nhau trong câu chuyện mở đầu nhưng có tài liệu riêng: hero lo nhận diện/hình ảnh; tìm kiếm lo trường nhập và hành động.

## Bố cục và màn hình đầu tiên

```text
DESKTOP
Logo StayHub    Khám phá · Điểm đến · Chỗ nghỉ      Đăng nhập / Tài khoản

Tiêu đề + lời giới thiệu                 Ảnh chỗ nghỉ / điểm đến
                                        có chú thích đúng nội dung ảnh

[Điểm đến] [Nhận phòng] [Trả phòng] [Khách & phòng] [Tìm chỗ nghỉ]

Đi đâu mùa này?                              Xem tất cả chỗ nghỉ
[Điểm đến lớn]  [Điểm đến]  [Điểm đến]

Khám phá chỗ nghỉ                            Xem tất cả chỗ nghỉ
[Khách sạn]     [Khách sạn]     [Khách sạn]
[Khách sạn]     [Khách sạn]     [Khách sạn]

Footer: thương hiệu · khám phá · đặt phòng của tôi · hỗ trợ đơn đặt
```

- Nội dung tối đa khoảng 1.320px, căn giữa; ở viewport 1.440px có hai lề khoảng 60px. Khoảng cách giữa các card thống nhất 24px; ba cột có thể chia `(1320 - 2 × 24) / 3 = 424px`.
- Header khoảng 72–80px trên desktop, 64px trên mobile; khi sticky phải chừa khoảng cuộn cho nội dung neo và không che trường đang focus.
- Ở desktop 1.440 × 900, thấy được tên sản phẩm, hero, toàn bộ form và nút tìm kiếm ngay lần tải đầu. Không dùng hero cao bằng cả viewport rồi đẩy form xuống dưới.
- Trên mobile: header → tiêu đề/mô tả → form tìm kiếm → ảnh hero thu gọn → các khối khám phá. Ưu tiên form trước ảnh lớn để nút tìm kiếm xuất hiện sớm.

## Hình ảnh, chữ và responsive dùng chung

- Giữ chất biên tập của template: ảnh chỗ nghỉ/địa điểm là nội dung chính; không thay ảnh bằng icon hoặc gradient trang trí. Có thể dùng lại bộ ảnh trong `assets/client/` của ZIP sau khi kiểm tra nguồn và quyền sử dụng.
- Cormorant Garamond dành cho tiêu đề/wordmark nếu theo template; Plus Jakarta Sans cho form, giá, điều hướng và nội dung. Font phải thực sự được tải và hỗ trợ tiếng Việt. Nội dung đọc chính 16px; nhãn/phụ đề 12–14px; không dùng nhãn 8–10px như một số phần của prototype.
- Giữ nền giấy sáng, chữ gần đen, vàng trầm làm điểm nhấn như template. Chọn cặp màu đủ tương phản cho chữ/nút; vàng sáng chỉ dùng trang trí hoặc trên nền tối phù hợp. Không đồng nhất màu vàng nhạt với trạng thái lỗi/thành công.
- Khoảng cách theo thang 4/8; nhịp giữa các section khoảng 48–72px desktop, 32–40px mobile. Có thể giảm ảnh/spacing để ưu tiên tìm kiếm; không giảm chữ để nhét nội dung.
- Desktop: hero hai cột, form một hàng, khách sạn ba cột. Tablet: hero xếp lại, form hai cột, khách sạn hai cột. Mobile: một luồng đọc, điểm đến/card một cột hoặc bố cục có chủ đích, không tràn ngang trang.
- Mobile: điểm đến toàn hàng, nhận/trả cạnh nhau khi đủ rộng, khách & phòng và CTA dễ thao tác; lịch/popover đổi thành sheet nếu cần. Vùng chạm ít nhất 44px, ưu tiên 48px cho form và CTA.
- Có label thật, focus-visible, thứ tự tab hợp lý, thông báo lỗi bằng chữ, alt ảnh đúng vai trò, lựa chọn ngày dùng bàn phím được và hỗ trợ reduced motion. Không tự chạy carousel hoặc animation cản nhập liệu.

## Trạng thái dùng chung

| Tình huống | Hành vi |
| --- | --- |
| Tải trang lần đầu | Khung header/hero/form hiện sớm; danh mục/card dùng skeleton đúng kích thước, tránh nhảy bố cục |
| Danh mục điểm đến lỗi | Thông báo tại combobox và cho thử lại; các vùng khác vẫn dùng được |
| Danh sách khách sạn lỗi | Thông báo trong section, nút thử lại; không thay bằng mock rồi mô tả như dữ liệu thật |
| Không có khách sạn | Giữ tiêu đề, giải thích ngắn và cho đổi điều kiện/xem tất cả; không để grid rỗng |
| Ảnh lỗi | Giữ tỷ lệ khung ảnh và tên chỗ nghỉ; dùng nền trung tính/ảnh dự phòng được duyệt |
| Giá hoặc khả dụng thay đổi | Ở màn đích phải yêu cầu kiểm tra/xác nhận lại; home không hứa giữ giá hoặc giữ phòng |
| Hết phiên | Vẫn khám phá được; chỉ yêu cầu login lại khi mở tác vụ cá nhân, giữ đường dẫn quay về |
| Có dữ liệu mock trong bản demo | Ghi rõ một thông báo demo nhất quán; không dùng nhãn “API thật” cho card mô phỏng |

## Nghiệm thu tổng thể

- [ ] Màn đầu thấy ngay sản phẩm, lời giới thiệu, form và CTA; không bắt đăng nhập để khám phá.
- [ ] Tìm bằng thành phố + kỳ ở + khách/phòng đưa đến kết quả với đúng điều kiện, có thể tải lại bằng URL.
- [ ] Nhấn điểm đến chỉ thay thành phố, không làm mất ngày ở/số khách/số phòng đã chọn.
- [ ] Nhấn khách sạn mở chi tiết công khai đúng ID, không rơi vào màn quản lý hoặc booking giả.
- [ ] Phân biệt giá từ/đêm và tổng kỳ ở; thiếu dữ liệu không thành 0đ; không có tổng/review/ưu đãi tự tạo.
- [ ] Guest và tài khoản đăng nhập có header phù hợp; đăng nhập giữa luồng quay lại đúng đích nội bộ.
- [ ] Kiểm loading, empty, error, ảnh lỗi, thao tác bàn phím và các trường nhập sai.
- [ ] Xem ở 390 × 844, 768 × 1024 và 1440 × 900; kiểm thêm 360px và zoom, không cuộn ngang toàn trang.
- [ ] Mọi link/CTA đều có đích thật, hoặc được bỏ khỏi bản chính thức khi chức năng chưa sẵn sàng.
- [ ] Đánh giá ảnh chụp thực khi triển khai; tài liệu này không thay cho kiểm tra browser hoặc E2E backend.

Dùng [luồng liên kết](02-luong-lien-ket.md) để kiểm từng CTA. Các file chi tiết không được tự đặt route, giá, quyền hoặc chính sách khác với quy tắc chung.

[Về mục lục](../thiết%20kế.md) · [Tiếp: Luồng liên kết](02-luong-lien-ket.md)
