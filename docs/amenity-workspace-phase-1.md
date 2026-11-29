# Màn Tiện ích — giai đoạn 1

Phạm vi: frontend, khách sạn và hạng phòng. Giữ theme, thư viện UI và các API hiện có. Không thay backend/DB; không commit, push hoặc deploy. Các tài liệu và file untracked của công việc khác được giữ nguyên.

## Hành vi đã làm

- Tab `Tiện ích` dùng trang master-detail: cây chọn đối tượng, vùng sửa riêng. URL `/hotels/{hotelId}/amenities?scope=hotel|roomType&id={id}`.
- Tìm hạng không phân biệt hoa/thường và dấu; hạng trùng tên có mã rút gọn cả trên cây và tiêu đề. Badge là số gắn trực tiếp đã lưu, không gồm tiện ích đã tháo hoặc bản xem trước chưa lưu.
- Danh mục là một bản nháp theo đối tượng; lưu bằng PUT cả danh sách. Chỉ đối tượng đang chọn được ghi. Chuyển đối tượng/đường dẫn/Back/Forward có ba lựa chọn Lưu và chuyển, Bỏ thay đổi, Ở lại. Lưu lỗi giữ nguyên đối tượng và bản nháp. Nút Back/Forward dùng cơ chế `useBlocker` chính thức; AppRouter chuyển sang `createBrowserRouter`/`RouterProvider`, giữ nguyên route.
- Reload, đóng tab hoặc rời sang website khác dùng cảnh báo gốc của trình duyệt (`beforeunload`); trình duyệt không cho tùy biến hộp này thành ba nút.
- Tiện ích riêng khách sạn vẫn gọi POST/PATCH/DELETE ngay, có toast và lỗi giữ form. Cảnh báo trùng tên là gợi ý; backend vẫn quyết định hợp lệ. Đã tháo mặc định gập ở màn mới; có Gắn lại theo version.
- Tiện ích thực tế là bản xem trước, phân biệt nguồn, bỏ trùng ID và giữ thông tin các nguồn. Hạng chỉ gắn trực tiếp tiện ích ROOM; dịch vụ chung của khách sạn hiển thị riêng để đối chiếu, không được gửi vào PUT hạng.
- Admin chỉ đọc; Owner khi PENDING hoặc chưa xác định được trạng thái xét duyệt bị khóa ghi. Không mở thêm quyền backend hay mở route cho global CUSTOMER/Manager so với guard sẵn có. Backend hiện cho Manager đúng khách sạn ghi, nhưng guard vào dashboard hiện chỉ nhận global Admin/Owner.
- Dưới 1024px dùng nút chọn đối tượng và Drawer đáy, dùng lại cùng cây. Checkbox 3/2/1 cột tại các breakpoint trong yêu cầu; thanh lưu đo theo vùng phải và chừa khoảng cuối theo chiều cao thực tế, có safe-area.
- Giữ các trình sửa cũ trong modal phòng/hạng và trang cũ. Thêm `Tiện ích: n mục · Quản lý` để chuyển đúng hạng sang màn mới; trường hợp đang sửa thông tin hạng có cảnh báo trước khi bỏ.

## API đã đối chiếu

Tiền tố `/api/v1`:

| Phạm vi | Đọc / lưu danh mục | Tiện ích riêng |
|---|---|---|
| Khách sạn | GET/PUT `/management/hotels/{hotelId}/amenities` | POST tại cùng URL, PATCH/DELETE `/{amenityId}` |
| Hạng phòng | GET/PUT `/management/hotels/{hotelId}/room-types/{roomTypeId}/amenities` | Chưa có API |
| Phòng vật lý (giữ trình sửa cũ) | GET/PUT `/management/hotels/{hotelId}/rooms/{roomId}/amenities` | POST/PATCH/DELETE tương tự khách sạn |

Lựa chọn đọc qua GET `/amenities?category=HOTEL|ROOM`. Danh mục được thay cả danh sách; tiện ích riêng lưu ngay và dùng version của chính tiện ích. GET phòng vật lý trả kế thừa từ hạng. Chỉ cộng thêm ở phòng; tháo trực tiếp không loại tiện ích kế thừa.

`SCOPED_AMENITIES_API.md` có đoạn quyền Admin ghi đã cũ so với source hiện tại: `requireEditableHotel` chặn Admin và khóa nội dung PENDING. Màn mới theo source hiện tại, không sửa tài liệu đó.

## Component mới và props chính

| Component / hook | Contract |
|---|---|
| `AmenityScopeEditor` | `hotelId`, `target: {scope: hotel|roomType|room, id, name, detail?}`, `inheritedSources`, `readOnly`, `readOnlyReason`, `guardNavigation`, `onStateChange({dirty,saving,changeCount})`. Mount theo key scope:id. |
| `AmenityScopeTree` | `hotel`, `types: AmenityTreeItem[]`, `selected`, `dirtyKey`, `loading`, `locked`, `onSelect`, `onCreateType`, `loadChildren?`. Cây AntD có role tree/treeitem và phím mũi tên/Enter. |
| `loadChildren` | Hàm tùy chọn `(target, offset, limit) -> {items,total}`. Nhánh tải khi mở, tối đa 10 mục, có Xem thêm và thử lại lỗi. Giai đoạn 1 chưa cấp loader phòng vật lý. |
| `AmenityNavigationGuard` | `dirty`, `saving`, `save():Promise<boolean>`, `reset()`, `name`, `error`; dùng data router. |
| `useAmenityEditor` | Dùng các query/mutation cũ; cô lập bản nháp, giữ lựa chọn khi refetch, trả lỗi/save/reset/toggle. |
| `useAmenityCounts` | Các GET hạng dùng cùng query key với editor và summary. |
| `AmenitySource` | `key`, `label`, `items`, `note`, `loading/error/onRetry`, `sourceLabel`, `onManage`. Nguồn truyền qua props, không tự suy ra kế thừa backend. |

## File tạo/sửa trong công việc này

- Tạo: `features/hotels/model/amenity-workspace.ts` và test; `hooks/use-amenity-editor.ts`, `hooks/use-amenity-counts.ts`; `components/AmenityScopeEditor.tsx` và test, `AmenityScopeTree.tsx`, `AmenityNavigationGuard.tsx`; `shared/styles/amenity-workspace.css`.
- Sửa: `pages/management/hotels/HotelAmenitiesPage.tsx`, `HotelRoomAmenitiesPage.tsx`; `features/hotels/components/CustomAmenitiesList.tsx`, `CustomAmenityCreateModal.tsx`, `CustomAmenityEditModal.tsx`, `RoomTypeAmenitiesSummary.tsx`; `hooks/use-scoped-amenities.ts`, `features/hotels/index.ts`.
- Sửa: `features/rooms/components/EditRoomTypeModal.tsx`; `app/router/AppRouter.tsx`, `app/layouts/HotelWorkspaceLayout.tsx` và test, `config/navigation.config.ts`.
- Các đường dẫn trên tính từ `src/`. Không gỡ chức năng cũ khỏi phòng/hạng.

## Kiểm tra thực tế

- Bước 2: typecheck/build + toàn bộ FE test: 341 test / 59 file đạt.
- Bước 3: typecheck/build + toàn bộ FE test: 341 / 59 đạt.
- Bước 4: typecheck/build + toàn bộ FE test: 343 / 60 đạt.
- Bước 5 và 6: typecheck/build + toàn bộ FE test: 344 / 60 đạt.
- Bước 7 và lượt cuối: `npm run check` (lint, typecheck, toàn bộ test, production build): 344 / 60 đạt. Vite còn cảnh báo chunk lớn sẵn có; build không lỗi.
- Chrome dùng app/router thật với fetch/API mô phỏng: 15 nhóm tình huống đạt. Gồm URL, tìm kiếm, trùng tên, lưu lỗi/thử lại, cô lập phạm vi ghi, custom tạo/tháo/gắn lại, Back/Forward, Up/Down/Left/Right/Enter, Admin/PENDING chỉ đọc, lỗi tải/thử lại, chưa có hạng, liên kết modal và responsive.
- Độ rộng 375/640/768/1024/1440px không tràn ngang. Thanh lưu nằm trong vùng phải, không đè cây; phần nội dung cuối cuộn lên trên thanh được.
- Chưa chạy thao tác với API/backend thật trong công việc này. Không tuyên bố đã kiểm chứng runtime backend hay triển khai.

## Giới hạn API và giai đoạn 2

1. Không có API số đếm tổng hợp: N hạng cần N GET tiện ích, ngoài GET danh sách hạng; query cache được dùng lại. Nếu có nhiều hạng, cân nhắc endpoint trả số đếm theo lô hoặc bổ sung trường count vào danh sách.
2. Chưa có custom amenity cho hạng. UI thông báo giới hạn, không gọi API hotel thay cho hạng.
3. Backend chưa có kế thừa khách sạn -> hạng. Dịch vụ chung ở màn hạng là ngữ cảnh đối chiếu, không phải một quy tắc kế thừa mới. Muốn kế thừa chính thức cần quyết định nghiệp vụ/contract backend riêng.
4. Giai đoạn 2: nối loader nhánh phòng vật lý và phân trang 10 mục; chọn room trong URL, truyền kế thừa thực tế từ GET phòng; xác nhận với API thật, sau đó gỡ trình sửa/điều hướng tiện ích cũ khỏi modal phòng và trang hạng để gom thao tác hoàn toàn.
