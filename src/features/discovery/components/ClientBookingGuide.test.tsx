import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { ClientBookingGuide } from './ClientBookingGuide'

const expectedImages = [
  '00-dang-nhap.jpg',
  '01-trang-chu.jpg',
  '02-chon-diem-den.jpg',
  '03-chon-ngay.jpg',
  '04-chon-khach.jpg',
  '05-ket-qua-tim-kiem.jpg',
  '06-chi-tiet-khach-san.jpg',
  '07-chon-hang-phong.jpg',
  '08-xac-nhan-lua-chon.jpg',
  '09-xac-nhan-thong-tin.jpg',
  '09b-thong-tin-nguoi-nhan.jpg',
  '10-ma-giam-gia.jpg',
  '11-hoan-tat-thanh-toan.jpg',
  '12-thanh-toan-vnpay.jpg',
  '13-cong-vnpay.jpg',
  '14-dat-phong-cua-toi.jpg',
]

it('renders all 12 booking steps, 16 screenshots, FAQ items, and internal navigation links', () => {
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/booking-guide']}>
      <ClientBookingGuide />
    </MemoryRouter>,
  )

  expect(html).toContain('Đặt phòng khách sạn online trên StayHub')
  for (let step = 1; step <= 12; step += 1) {
    expect(html).toContain(`id="buoc-${step}"`)
    expect(html).toContain(`href="#buoc-${step}"`)
  }
  for (const image of expectedImages) {
    expect(html).toContain(`/assets/booking-guide/${image}`)
  }
  expect(html).toContain('href="/explore"')
  expect(html).toContain('href="/my-bookings"')
  expect(html).toContain('href="/register"')
  expect(html).toContain('Câu hỏi thường gặp')
  expect(html).toContain('Có thể đặt phòng cho người khác không?')
})
