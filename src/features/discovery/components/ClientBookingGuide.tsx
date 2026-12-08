import { Link } from 'react-router'
import { Printer, ArrowRight } from 'lucide-react'
import './booking-guide.css'

const GUIDE_ASSET_BASE = '/assets/booking-guide'

const tocSteps = [
  { id: 'buoc-1', label: 'Chọn điểm đến' },
  { id: 'buoc-2', label: 'Chọn ngày nhận, trả phòng' },
  { id: 'buoc-3', label: 'Chọn số khách' },
  { id: 'buoc-4', label: 'Tìm kiếm chỗ nghỉ' },
  { id: 'buoc-5', label: 'Chọn khách sạn' },
  { id: 'buoc-6', label: 'Chọn hạng phòng' },
  { id: 'buoc-7', label: 'Kiểm tra và bấm Đặt phòng' },
  { id: 'buoc-8', label: 'Xác nhận thông tin đặt phòng' },
  { id: 'buoc-9', label: 'Áp dụng mã giảm giá' },
  { id: 'buoc-10', label: 'Xác nhận tạo đơn' },
  { id: 'buoc-11', label: 'Thanh toán qua VNPay' },
  { id: 'buoc-12', label: 'Theo dõi đơn đặt phòng' },
] as const

export function ClientBookingGuide() {
  return (
    <div className="stayhub-booking-guide">
      <div className="stayhub-booking-guide-shell">
        <article className="stayhub-booking-guide-article">
          <header className="stayhub-booking-guide-head">
            <nav className="stayhub-booking-guide-breadcrumb" aria-label="Đường dẫn">
              <Link to="/">Trang chủ</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Hướng dẫn đặt phòng</span>
            </nav>

            <div className="stayhub-booking-guide-eyebrow">Hướng dẫn từng bước</div>
            <h1>Đặt phòng khách sạn online trên StayHub</h1>
            <p className="stayhub-booking-guide-lede">
              Chỉ với vài thao tác, bạn có thể tự chọn điểm đến, ngày lưu trú, số khách và hạng phòng phù hợp;
              áp mã ưu đãi nếu có rồi thanh toán trực tuyến qua VNPay. Bài viết đi kèm ảnh chụp trực tiếp từng bước
              trên hệ thống <strong>StayHub</strong>.
            </p>

            <div className="stayhub-booking-guide-actions">
              <Link to="/explore" className="stayhub-booking-guide-cta">
                <span>Bắt đầu tìm phòng</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="stayhub-booking-guide-secondary"
                onClick={() => window.print()}
              >
                <Printer size={15} aria-hidden="true" />
                <span>In / Lưu PDF</span>
              </button>
            </div>

            <div className="stayhub-booking-guide-meta">
              <span>Cập nhật: 08/12/2026</span>
              <span className="stayhub-booking-guide-dot" aria-hidden="true" />
              <span>Ảnh chụp trực tiếp trên hotelbooking.id.vn</span>
              <span className="stayhub-booking-guide-dot" aria-hidden="true" />
              <span>Áp dụng cho khách đặt phòng lẻ</span>
            </div>
          </header>

          <div className="stayhub-booking-guide-content">
            <div className="stayhub-booking-guide-lead-grid">
              <section className="stayhub-booking-guide-callout" aria-labelledby="guide-before-start">
                <h2 id="guide-before-start">Trước khi bắt đầu</h2>
                <ul>
                  <li>
                    Bạn cần một <strong>tài khoản StayHub đã xác minh email</strong>. Nếu chưa có, bấm{' '}
                    <Link to="/register">
                      <strong>Đăng ký</strong>
                    </Link>{' '}
                    và làm theo hướng dẫn trong email xác minh.
                  </li>
                  <li>
                    Chuẩn bị sẵn <strong>họ tên, email và số điện thoại</strong> của người sẽ nhận phòng.
                  </li>
                  <li>
                    Nếu thanh toán online, chuẩn bị <strong>ứng dụng ngân hàng/thẻ</strong> hỗ trợ VNPay.
                  </li>
                </ul>
              </section>

              <section className="stayhub-booking-guide-soft-card" aria-labelledby="guide-quick-flow">
                <h2 id="guide-quick-flow">Luồng đặt phòng trong 1 phút</h2>
                <ol>
                  <li>Chọn điểm đến, ngày và số khách.</li>
                  <li>Chọn khách sạn và hạng phòng.</li>
                  <li>Kiểm tra thông tin, áp mã giảm giá.</li>
                  <li>Xác nhận đơn và thanh toán VNPay.</li>
                  <li>Theo dõi đơn trong “Đặt phòng của tôi”.</li>
                </ol>
              </section>
            </div>

            <figure className="stayhub-booking-guide-figure">
              <div className="stayhub-booking-guide-frame">
                <img
                  src={`${GUIDE_ASSET_BASE}/01-trang-chu.jpg`}
                  width={1137}
                  height={851}
                  alt="Trang chủ StayHub với ô tìm kiếm điểm đến, ngày lưu trú và số khách"
                />
              </div>
              <figcaption>
                <strong>Trang chủ StayHub.</strong> Ô tìm kiếm nằm ngay dưới khung giới thiệu; phía dưới là danh sách
                chỗ nghỉ và các thành phố phổ biến.
              </figcaption>
            </figure>

            <nav className="stayhub-booking-guide-toc" aria-label="Nội dung hướng dẫn">
              <p className="stayhub-booking-guide-toc-title">Nội dung hướng dẫn</p>
              <ol>
                {tocSteps.map(step => (
                  <li key={step.id}>
                    <a href={`#${step.id}`}>{step.label}</a>
                  </li>
                ))}
              </ol>
            </nav>

            <section className="stayhub-booking-guide-step" id="buoc-1">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">1</span>
                <h2>Chọn điểm đến</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Tại ô <strong>Điểm đến</strong> trên trang chủ, bấm vào ô hoặc gõ tên thành phố bạn muốn đến. Danh
                  sách gợi ý sẽ hiện ra; bấm chọn thành phố phù hợp.
                </p>
                <ul>
                  <li>Gõ không dấu vẫn tìm được, ví dụ “ha noi”, “da nang”.</li>
                  <li>Nếu muốn xem tất cả chỗ nghỉ, bỏ trống ô điểm đến.</li>
                </ul>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/02-chon-diem-den.jpg`}
                      width={1137}
                      height={851}
                      alt="Ô chọn điểm đến mở ra, gõ Hà Nội và chọn thành phố gợi ý"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Chọn “Hà Nội”</strong> từ danh sách gợi ý. Ô tìm kiếm sẽ hiển thị thành phố đã chọn.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-2">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">2</span>
                <h2>Chọn ngày nhận, trả phòng</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Bấm ô <strong>Nhận phòng · Trả phòng</strong>. Trong bảng lịch, bấm lần lượt ngày nhận phòng và ngày
                  trả phòng. Hệ thống hiển thị số đêm và tổng tiền tạm tính ngay khi chọn.
                </p>
                <ul>
                  <li>
                    Một lần đặt tối đa <strong>30 đêm</strong>.
                  </li>
                  <li>Ngày trong quá khứ sẽ bị khóa; bấm mũi tên để chuyển tháng.</li>
                  <li>
                    Bấm <strong>Xóa ngày</strong> nếu muốn chọn lại từ đầu.
                  </li>
                </ul>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/03-chon-ngay.jpg`}
                      width={1137}
                      height={851}
                      alt="Bảng chọn ngày lưu trú với ngày nhận 22/12/2026 và trả 24/12/2026, tổng 2 đêm"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Ví dụ:</strong> nhận phòng 22/12/2026, trả phòng 24/12/2026 — 2 đêm. Bấm{' '}
                    <strong>Đóng</strong> để quay lại ô tìm kiếm.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-3">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">3</span>
                <h2>Chọn số khách</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Bấm ô <strong>Khách</strong>, dùng nút <strong>+ / −</strong> để chọn số người lớn và trẻ em. Sau đó
                  bấm <strong>Đóng</strong>.
                </p>
                <ul>
                  <li>Người lớn: từ 13 tuổi; trẻ em: 2–12 tuổi.</li>
                  <li>Số khách phải phù hợp với sức chứa hạng phòng bạn chọn ở bước sau.</li>
                  <li>
                    Với tìm kiếm trên trang chủ, mỗi đơn tạm tính cho <strong>một phòng</strong>, tối đa 50 khách.
                  </li>
                </ul>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/04-chon-khach.jpg`}
                      width={1137}
                      height={851}
                      alt="Bảng chọn số khách với 2 người lớn và 0 trẻ em"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>2 người lớn, 0 trẻ em.</strong> Số khách đã chọn hiển thị ngay trên ô tìm kiếm.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-4">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">4</span>
                <h2>Tìm kiếm chỗ nghỉ</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Bấm nút <strong>Tìm kiếm</strong>. Website chuyển sang trang kết quả, chỉ hiển thị những chỗ nghỉ còn
                  phù hợp với điểm đến, ngày và số khách bạn đã chọn.
                </p>
                <ul>
                  <li>
                    Dùng <strong>Sắp xếp</strong> để đổi thứ tự (tên, giá…).
                  </li>
                  <li>
                    Dùng <strong>Bộ lọc</strong> để thu hẹp theo giá, số sao, tiện ích.
                  </li>
                  <li>Giá hiển thị là giá mỗi đêm và tổng tạm tính cho số đêm đã chọn.</li>
                </ul>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/05-ket-qua-tim-kiem.jpg`}
                      width={1137}
                      height={1080}
                      alt="Trang kết quả tìm kiếm chỗ nghỉ tại Hà Nội với 7 chỗ nghỉ phù hợp"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Kết quả tại Hà Nội:</strong> 7 chỗ nghỉ phù hợp. Mỗi thẻ hiển thị ảnh, số sao, địa chỉ,
                    giá/đêm và tổng tiền cho kỳ lưu trú.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-5">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">5</span>
                <h2>Chọn khách sạn</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Bấm vào tên hoặc ảnh của khách sạn để xem chi tiết: ảnh, giới thiệu, tiện ích, hạng phòng, đánh giá,
                  chính sách và vị trí.
                </p>
                <p>
                  Kéo xuống phần <strong>Hạng phòng</strong> để xem các lựa chọn còn trống. Nếu khách sạn có nhiều hạng
                  phòng, so sánh diện tích, sức chứa và quyền lợi đi kèm trước khi chọn.
                </p>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/06-chi-tiet-khach-san.jpg`}
                      width={1137}
                      height={851}
                      alt="Trang chi tiết khách sạn La Siesta Hoàn Kiếm Boutique với ảnh, đánh giá và các tab thông tin"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Trang chi tiết khách sạn.</strong> Các tab{' '}
                    <em>Giới thiệu, Tiện ích, Hạng phòng, Đánh giá, Chính sách &amp; Vị trí</em> giúp kiểm tra thông tin
                    trước khi đặt.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-6">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">6</span>
                <h2>Chọn hạng phòng</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Ở mỗi hạng phòng, kiểm tra <strong>sức chứa</strong>, tiện nghi, <strong>giá mỗi đêm</strong> và dòng{' '}
                  <strong>tổng tiền cho số đêm</strong>. Bấm <strong>Chọn phòng</strong> ở hạng phòng bạn muốn.
                </p>
                <ul>
                  <li>Dòng màu xanh cho biết số phòng còn trống.</li>
                  <li>
                    Giá có thể thay đổi theo ngày; giá cuối cùng luôn được hệ thống kiểm tra lại ở bước xác nhận.
                  </li>
                </ul>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/07-chon-hang-phong.jpg`}
                      width={1137}
                      height={851}
                      alt="Danh sách hạng phòng với giá mỗi đêm, tổng tiền và nút Chọn phòng"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Chọn hạng phòng.</strong> Ví dụ hạng <em>Deluxe Phố Cổ</em>: 1.450.000 ₫/đêm, tạm tính
                    2.900.000 ₫ cho 2 đêm.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-7">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">7</span>
                <h2>Kiểm tra lựa chọn và bấm Đặt phòng</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Khung xác nhận hiện ra từ cuối trang, tóm tắt <strong>ngày nhận/trả phòng, số khách, hạng phòng</strong>{' '}
                  và tổng tiền. Kiểm tra lại một lần rồi bấm <strong>Đặt phòng</strong>.
                </p>
                <p>
                  Nếu chưa đăng nhập, hệ thống sẽ chuyển bạn đến trang đăng nhập trước khi tiếp tục. Tài khoản phải được
                  xác minh email.
                </p>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/08-xac-nhan-lua-chon.jpg`}
                      width={1137}
                      height={851}
                      alt="Khung xác nhận lựa chọn phòng với ngày, khách, hạng phòng, giá và nút Đặt phòng"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Kiểm tra lần cuối.</strong> Bấm <strong>Đặt phòng</strong> để sang bước nhập/xác nhận thông
                    tin. Hệ thống chưa trừ tiền ở bước này.
                  </figcaption>
                </figure>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/00-dang-nhap.jpg`}
                      width={1137}
                      height={851}
                      alt="Hộp thoại đăng nhập StayHub với email, mật khẩu, ghi nhớ đăng nhập và đăng nhập bằng Google"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    Nếu chưa đăng nhập, bạn sẽ thấy hộp thoại này. Có thể đăng nhập bằng email hoặc Google; tài khoản
                    phải xác minh email trước khi đặt phòng.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-8">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">8</span>
                <h2>Xác nhận thông tin đặt phòng</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Trang <strong>Xác nhận đặt phòng</strong> (bước 2/3) cho phép rà lại toàn bộ chuyến đi và thông tin
                  người nhận phòng trước khi tạo đơn.
                </p>
                <ul>
                  <li>
                    <strong>Chuyến đi của bạn:</strong> ngày lưu trú, số khách, hạng phòng. Bấm{' '}
                    <strong>Chỉnh sửa</strong> nếu muốn đổi.
                  </li>
                  <li>
                    <strong>Người nhận phòng:</strong> họ tên, email, số điện thoại. Tích{' '}
                    <em>“Người nhận phòng khác với người đặt”</em> nếu đặt hộ người khác.
                  </li>
                  <li>
                    <strong>Chính sách:</strong> giờ nhận/trả phòng, hạn hủy miễn phí, mức hoàn tiền.
                  </li>
                </ul>
                <div className="stayhub-booking-guide-split-note">
                  <div className="stayhub-booking-guide-tip stayhub-booking-guide-tip--ok">
                    <b>Mẹo:</b> kiểm tra kỹ email và số điện thoại — đây là kênh khách sạn liên hệ khi nhận phòng.
                  </div>
                  <div className="stayhub-booking-guide-tip">
                    <b>Lưu ý:</b> chính sách hủy và mốc hoàn tiền hiển thị ngay trên trang này; hãy đọc trước khi thanh
                    toán.
                  </div>
                </div>
                <div className="stayhub-booking-guide-pair">
                  <figure className="stayhub-booking-guide-figure">
                    <div className="stayhub-booking-guide-frame">
                      <img
                        src={`${GUIDE_ASSET_BASE}/09-xac-nhan-thong-tin.jpg`}
                        width={1137}
                        height={851}
                        alt="Đầu trang Xác nhận đặt phòng với các bước Chọn phòng, Thông tin, Thanh toán và thông tin chuyến đi"
                        loading="lazy"
                      />
                    </div>
                    <figcaption>
                      Thanh tiến trình cho biết bạn đang ở bước <strong>Thông tin</strong>.
                    </figcaption>
                  </figure>
                  <figure className="stayhub-booking-guide-figure">
                    <div className="stayhub-booking-guide-frame">
                      <img
                        src={`${GUIDE_ASSET_BASE}/09b-thong-tin-nguoi-nhan.jpg`}
                        width={1137}
                        height={851}
                        alt="Form thông tin người nhận phòng gồm họ tên, email, số điện thoại và chính sách nhận trả phòng"
                        loading="lazy"
                      />
                    </div>
                    <figcaption>
                      Thông tin người nhận phòng được điền sẵn từ tài khoản; có thể sửa nếu đặt hộ.
                    </figcaption>
                  </figure>
                </div>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-9">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">9</span>
                <h2>Áp dụng mã giảm giá (nếu có)</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Kéo xuống phần <strong>Mã giảm giá</strong>. Nhập mã ưu đãi của khách sạn rồi bấm{' '}
                  <strong>Áp dụng</strong>, hoặc chọn một mã gợi ý đang hiển thị. Tổng tiền sẽ được cập nhật ngay.
                </p>
                <ul>
                  <li>Hệ thống chỉ hiện các mã phù hợp với đơn của bạn.</li>
                  <li>
                    Mỗi đơn thường chỉ áp dụng một mã; bấm <strong>Bỏ mã</strong> nếu muốn đổi mã khác.
                  </li>
                  <li>Kiểm tra điều kiện: giá trị đơn tối thiểu, hạn sử dụng, mức giảm tối đa.</li>
                </ul>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/10-ma-giam-gia.jpg`}
                      width={1137}
                      height={851}
                      alt="Mục mã giảm giá đã áp dụng mã HN0115, giảm 435.000 đồng, tổng còn 2.465.000 đồng"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Ví dụ:</strong> mã <em>HN0115</em> giảm 435.000 ₫; tổng cần thanh toán cập nhật từ 2.900.000
                    ₫ xuống <strong>2.465.000 ₫</strong>.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-10">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">10</span>
                <h2>Xác nhận tạo đơn</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Bấm <strong>Xác nhận đặt phòng</strong> ở cuối trang. Hệ thống tạo đơn ở trạng thái{' '}
                  <strong>Chờ thanh toán</strong> và giữ phòng cho bạn trong thời gian đếm ngược (ví dụ 15 phút).
                </p>
                <p>
                  Sang trang <strong>Hoàn tất thanh toán</strong>, bạn sẽ thấy mã đơn, hạn thanh toán, tóm tắt giá và
                  các phương thức thanh toán.
                </p>
                <div className="stayhub-booking-guide-tip stayhub-booking-guide-tip--warn">
                  <b>Quan trọng:</b> đơn chưa thanh toán sẽ <strong>tự hủy khi hết hạn</strong> và nhả phòng. Hãy hoàn
                  tất thanh toán trước đồng hồ đếm ngược.
                </div>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/11-hoan-tat-thanh-toan.jpg`}
                      width={1137}
                      height={851}
                      alt="Trang Hoàn tất thanh toán với mã đơn, hạn thanh toán, tiền phòng, giảm giá và tổng tiền"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    Trang <strong>Hoàn tất thanh toán</strong>: mã đơn, đếm ngược giữ phòng, chi tiết giá và tổng tiền.
                  </figcaption>
                </figure>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-11">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">11</span>
                <h2>Thanh toán qua VNPay</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Chọn phương thức <strong>VNPay</strong> rồi bấm <strong>Thanh toán</strong>. Website chuyển bạn sang
                  cổng thanh toán VNPay. Tại đây, chọn hình thức phù hợp:
                </p>
                <ul>
                  <li>
                    <strong>App ngân hàng / ví điện tử</strong> — quét mã VNPay QR.
                  </li>
                  <li>
                    <strong>Thẻ nội địa / tài khoản ngân hàng</strong> — nhập thông tin thẻ theo hướng dẫn.
                  </li>
                  <li>
                    <strong>Thẻ thanh toán quốc tế</strong> hoặc <strong>App VNPay</strong>.
                  </li>
                </ul>
                <p>Sau khi hoàn tất, VNPay chuyển bạn quay lại StayHub và trạng thái đơn được cập nhật.</p>
                <div className="stayhub-booking-guide-tip stayhub-booking-guide-tip--warn">
                  <b>Bảo mật:</b> chỉ thanh toán trên cổng VNPay mở từ StayHub. Không chia sẻ mã OTP, mật khẩu ngân hàng
                  hay thông tin thẻ cho bất kỳ ai.
                </div>
                <div className="stayhub-booking-guide-pair">
                  <figure className="stayhub-booking-guide-figure">
                    <div className="stayhub-booking-guide-frame">
                      <img
                        src={`${GUIDE_ASSET_BASE}/12-thanh-toan-vnpay.jpg`}
                        width={1137}
                        height={851}
                        alt="Chọn VNPay và nút Thanh toán 2.465.000 đồng trên trang Hoàn tất thanh toán"
                        loading="lazy"
                      />
                    </div>
                    <figcaption>
                      Chọn <strong>VNPay</strong> và bấm <strong>Thanh toán</strong>.
                    </figcaption>
                  </figure>
                  <figure className="stayhub-booking-guide-figure">
                    <div className="stayhub-booking-guide-frame">
                      <img
                        src={`${GUIDE_ASSET_BASE}/13-cong-vnpay.jpg`}
                        width={1118}
                        height={851}
                        alt="Trang chọn phương thức thanh toán của VNPay sandbox"
                        loading="lazy"
                      />
                    </div>
                    <figcaption>Cổng VNPay: chọn phương thức thanh toán và làm theo hướng dẫn.</figcaption>
                  </figure>
                </div>
              </div>
            </section>

            <section className="stayhub-booking-guide-step" id="buoc-12">
              <div className="stayhub-booking-guide-step-head">
                <span className="stayhub-booking-guide-step-num" aria-hidden="true">12</span>
                <h2>Theo dõi đơn đặt phòng</h2>
              </div>
              <div className="stayhub-booking-guide-step-body">
                <p>
                  Vào mục{' '}
                  <Link to="/my-bookings">
                    <strong>Đặt phòng của tôi</strong>
                  </Link>{' '}
                  (trong menu tài khoản) để xem toàn bộ đơn: trạng thái, mã đơn, ngày lưu trú, khách sạn, tổng tiền. Từ
                  đây bạn có thể mở chi tiết, hủy đặt phòng hoặc liên hệ hỗ trợ.
                </p>
                <ul>
                  <li>
                    Tab <strong>Sắp tới</strong> gồm các đơn chưa hoàn tất kỳ lưu trú, kể cả đơn{' '}
                    <em>Chờ thanh toán</em>.
                  </li>
                  <li>
                    Tab <strong>Đã hoàn thành</strong> và <strong>Đã hủy</strong> lưu lịch sử đơn.
                  </li>
                  <li>
                    Bấm <strong>Xem chi tiết</strong> để xem lại thông tin, hoặc <strong>Hủy đặt phòng</strong> nếu cần
                    (theo chính sách hủy).
                  </li>
                </ul>
                <figure className="stayhub-booking-guide-figure">
                  <div className="stayhub-booking-guide-frame">
                    <img
                      src={`${GUIDE_ASSET_BASE}/14-dat-phong-cua-toi.jpg`}
                      width={1137}
                      height={851}
                      alt="Trang Đặt phòng của tôi hiển thị đơn La Siesta Hoàn Kiếm Boutique ở trạng thái Chờ thanh toán"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <strong>Đặt phòng của tôi.</strong> Đơn vừa tạo hiển thị ở tab <em>Sắp tới</em> với trạng thái{' '}
                    <em>Chờ thanh toán</em>; đơn đã thanh toán sẽ chuyển sang <em>Đã xác nhận</em>.
                  </figcaption>
                </figure>
                <div className="stayhub-booking-guide-tip stayhub-booking-guide-tip--ok">
                  <b>Hoàn tất!</b> Bạn đã đi hết luồng đặt phòng. Lưu lại <strong>mã đơn</strong> để tra cứu nhanh khi
                  cần hỗ trợ.
                </div>
              </div>
            </section>

            <section className="stayhub-booking-guide-faq" aria-labelledby="guide-faq-title">
              <h2 id="guide-faq-title">Câu hỏi thường gặp</h2>
              <details>
                <summary>Chưa đăng nhập có đặt phòng được không?</summary>
                <p>
                  Bạn có thể tìm kiếm và xem phòng, nhưng cần đăng nhập bằng tài khoản đã xác minh email ở bước xác nhận
                  đặt phòng. Nếu chưa có tài khoản, bấm{' '}
                  <Link to="/register">
                    <strong>Đăng ký</strong>
                  </Link>{' '}
                  trên trang đăng nhập.
                </p>
              </details>
              <details>
                <summary>Đơn được giữ phòng trong bao lâu?</summary>
                <p>
                  Thời gian giữ phòng hiển thị bằng đồng hồ đếm ngược trên trang <strong>Hoàn tất thanh toán</strong>{' '}
                  (ví dụ 15 phút). Quá hạn, đơn tự chuyển sang trạng thái hết hạn và phòng được nhả ra.
                </p>
              </details>
              <details>
                <summary>Có thể đặt phòng cho người khác không?</summary>
                <p>
                  Có. Ở trang xác nhận đặt phòng, tích <strong>“Người nhận phòng khác với người đặt”</strong> rồi nhập
                  họ tên, email và số điện thoại của người nhận phòng. Thông tin này chỉ áp dụng cho đơn, không thay đổi
                  hồ sơ tài khoản.
                </p>
              </details>
              <details>
                <summary>Hủy đơn và hoàn tiền như thế nào?</summary>
                <p>
                  Vào{' '}
                  <Link to="/my-bookings">
                    <strong>Đặt phòng của tôi</strong>
                  </Link>
                  , mở đơn và chọn <strong>Hủy đặt phòng</strong>. Mức hoàn tiền phụ thuộc chính sách hủy của khách sạn
                  và thời điểm hủy, được hiển thị rõ ở bước xác nhận. Tiền hoàn (nếu có) về tài khoản/thẻ VNPay đã thanh
                  toán ban đầu.
                </p>
              </details>
              <details>
                <summary>Không thấy email xác minh tài khoản?</summary>
                <p>
                  Kiểm tra thư mục Spam/Quảng cáo và đảm bảo nhập đúng địa chỉ email. Nếu vẫn không thấy, dùng chức năng
                  gửi lại email xác minh (nếu có) hoặc liên hệ bộ phận hỗ trợ của StayHub.
                </p>
              </details>
            </section>
          </div>

          <footer className="stayhub-booking-guide-footer">
            <div className="stayhub-booking-guide-footer-links">
              <strong>StayHub</strong> — Chỗ nghỉ &amp; trải nghiệm
              <span aria-hidden="true">·</span>
              <Link to="/explore">Tìm chỗ nghỉ ngay →</Link>
              <span aria-hidden="true">·</span>
              <Link to="/my-bookings">Đặt phòng của tôi</Link>
            </div>
            <div>
              Ảnh chụp minh họa ngày 08/12/2026 bằng tài khoản test. Giá, tình trạng phòng và giao diện có thể thay đổi
              theo thời điểm.
            </div>
          </footer>
        </article>
      </div>
    </div>
  )
}
