# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Khách đặt phòng (`CUSTOMER`):** Khách hàng tìm kiếm chỗ nghỉ tại Việt Nam, xem giá theo đêm, đặt phòng và thanh toán qua VNPay, theo dõi chuyến đi, sử dụng mã QR/mã đơn tại quầy và yêu cầu hủy hoặc khiếu nại khi cần.
- **Đối tác & Lễ tân khách sạn (`HOTEL_OWNER`, `HOTEL_MANAGER`, `RECEPTIONIST`):** Nhân sự vận hành tại chỗ nghỉ sử dụng StayHub Partner Portal để quản lý hồ sơ khách sạn, hạng phòng, giá từng đêm, tồn kho và lịch buồng phòng vật lý (Tape Chart), phân công/đổi phòng, xác nhận nhận phòng (check-in), xử lý đến muộn / không đến (`NO_SHOW`), trả phòng (check-out) và theo dõi doanh thu.
- **Quản trị nền tảng (`ADMIN`):** Vận hành và kiểm duyệt nền tảng StayHub, duyệt hồ sơ khách sạn, quản lý tài khoản, hợp đồng hoa hồng và đối soát/xử lý hoàn tiền VNPay.

## Product Purpose

Đồ án môn học / bảo vệ xây dựng nền tảng đặt phòng khách sạn trực tuyến (OTA) kết hợp hệ thống quản trị buồng phòng tại chỗ (PMS) cho thị trường nội địa Việt Nam. Thành công của sản phẩm thể hiện ở luồng đặt phòng – thanh toán – phân phòng – lưu trú liền mạch, chặt chẽ về tồn kho theo đêm và minh bạch quy tắc hoàn/hủy.

## Positioning

Kết nối trực tiếp trải nghiệm đặt phòng của khách hàng (tìm kiếm, báo giá chính xác từng đêm, thanh toán VNPay, phiếu nhận phòng QR) với nghiệp vụ vận hành thực tế tại khách sạn trên cùng một nguồn dữ liệu: khóa tồn kho theo đêm khi giữ chỗ, quản lý phòng vật lý và trạng thái dọn phòng (`READY` / `DIRTY`) theo thời gian thực (`BK-08`, `BK-15`, `BK-16`), và đối soát hoàn tiền về tài khoản VNPay gốc.

## Operating Context

- Môi trường vận hành web (desktop và mobile responsive) theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`) và tiền tệ `VND`.
- Khung giờ tiêu chuẩn của khách sạn là nhận phòng **từ `14:00`** và trả phòng **trước `12:00`** (tính theo đêm lưu trú `checkIn → checkOut`, không tính tròn 24 giờ kể từ lúc đặt).
- Chốt đặt nhận phòng trong ngày (same-day cutoff) vào **`22:00` giờ Việt Nam**; từ `22:00` trở đi ngày nhận phòng sớm nhất là ngày hôm sau.
- Môi trường phát triển local dùng PostgreSQL, Spring Boot backend và Vite/React frontend; cổng VNPay IPN chưa mở công khai trên local nên một số kịch bản sau thanh toán sử dụng dữ liệu seed hoặc đối soát cục bộ.

## Capabilities and Constraints

- **Phân phòng & Lưu trú (`BK-08`, `BK-15`, `BK-16`):**
  - Đơn đã thanh toán (`CONFIRMED`) được phép phân công phòng vật lý trước ngày nhận phòng; khi đổi sang phòng khác đã gán phải cung cấp lý do kiểm toán (`BK-16`).
  - Nhận phòng (`check-in`) chỉ thực hiện thủ công khi đúng kỳ lưu trú (`checkIn ≤ hôm nay < checkOut`), đã phân đủ phòng vật lý và phòng ở trạng thái `READY` (`BK-08`).
  - Quá `00:00` ngày `checkIn + 1`, lễ tân phải ghi nhận đến muộn trước mới được check-in; nếu khách không đến, đánh dấu `NO_SHOW` để giải phóng phòng các đêm sau.
  - Sau khi đã `CHECKED_IN`, khóa phân/đổi phòng (`BK-15`) và khóa hủy đơn; chỉ thực hiện trả phòng (`check-out`) để chuyển buồng sang `DIRTY`.
- **Hủy đơn & Hoàn tiền:**
  - Các mốc hủy miễn phí / hoàn một phần luôn trừ ngược từ `14:00` ngày `checkIn` theo chính sách của khách sạn (`FLEXIBLE`, `MODERATE`, `NON_REFUNDABLE`).
  - Đơn đặt trong ngày hoặc đã qua các mốc hoàn tiền áp dụng mức hoàn `0%`, phải hiển thị cảnh báo rõ ràng trên màn hình xác nhận và thanh toán VNPay.
- **Điểm chưa chốt (Open Decisions):**
  - Nghiệp vụ đổi phòng vật lý sau khi khách đã `CHECKED_IN` hiện đang khóa theo quy tắc `BK-15` của backend; chưa quyết định mở luồng đổi phòng trong thời gian đang ở.

## Brand Commitments

- Tên thương hiệu cố định: **StayHub** (phân hệ khách hàng) và **StayHub Partner Portal** (phân hệ đối tác/quản trị).
- Ngôn ngữ hiển thị 100% **tiếng Việt**, đơn vị tiền tệ **`VND`**, múi giờ chuẩn **`Asia/Ho_Chi_Minh`**.

## Evidence on Hand

- Dữ liệu chỗ nghỉ, hạng phòng, phòng vật lý, giá theo đêm, lịch chặn và đơn đặt phòng mẫu trong PostgreSQL cục bộ và các fixture kiểm thử của dự án.
- Không có chứng thực khách hàng thương mại, giải thưởng bên thứ ba hoặc số liệu vận hành thực tế bên ngoài hệ thống; mọi giao diện mới không được tự tạo dữ liệu hoặc nhận xét giả.

## Product Principles

1. **Một nguồn sự thật nghiệp vụ:** Ràng buộc về ngày ở, giờ chuẩn, trạng thái phòng và chính sách hủy trên giao diện phải phản ánh chính xác quy tắc của backend.
2. **Thao tác lễ tân nhanh, an toàn trước lỗi kiểm toán:** Tự động gợi ý hợp lý nhưng vẫn giữ quyền quyết định thủ công cho phân phòng, nhận phòng và đánh dấu trạng thái buồng.
3. **Minh bạch trước khi khách trả tiền:** Mọi điều kiện không hoàn tiền, giờ nhận/trả phòng và mức phí hủy phải hiển thị rõ trước bước thanh toán VNPay.
4. **Dùng dữ liệu thật, không tô vẽ giả tạo:** Mọi bảng, lịch phòng và báo cáo chỉ trình bày dữ liệu xác thực từ hệ thống.
