import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { BookingDetail } from '../api/booking-api'
import { CustomerBookingDetailContent } from './CustomerBookingDetailDrawer'

const baseBooking: BookingDetail = {
  id: '22222222-2222-4222-8222-222222222222',
  hotelId: '11111111-1111-4111-8111-111111111111',
  customerId: '33333333-3333-4333-8333-333333333333',
  bookingCode: 'BK-20261207-PMUGQRRX',
  status: 'CONFIRMED',
  checkIn: '2026-12-07',
  checkOut: '2026-12-08',
  nights: 1,
  adults: 1,
  children: 0,
  currency: 'VND',
  roomSubtotalAmount: 1350000,
  surchargeAmount: 0,
  discountAmount: 0,
  totalAmount: 1350000,
  expiresAt: null,
  createdAt: '2026-12-07T12:40:00Z',
  booker: {
    fullName: 'NGUYEN THANH DAT',
    email: 'mevek31443@dcodesign.com',
    phone: '+84323456789',
  },
  guest: {
    fullName: 'NGUYEN THANH DAT',
    email: 'mevek31443@dcodesign.com',
    phone: '+84323456789',
  },
  items: [
    {
      id: '44444444-4444-4444-8444-444444444444',
      roomTypeId: '55555555-5555-4555-8555-555555555555',
      roomTypeName: 'Standard Business King',
      quantity: 1,
      adults: 1,
      children: 0,
      subtotalAmount: 1350000,
      nightlyPrices: [{ stayDate: '2026-12-07', unitPrice: 1350000 }],
    },
  ],
  cancellationPolicy: 'NON_REFUNDABLE',
}

function renderContent(booking: BookingDetail) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <CustomerBookingDetailContent booking={booking} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('CustomerBookingDetailContent', () => {
  it('renders Airbnb consumer sections without admin teal, tables, or dark-slate info alerts', () => {
    const html = renderContent(baseBooking)

    expect(html).toContain('BK-20261207-PMUGQRRX')
    expect(html).toContain('Đã xác nhận')
    expect(html).toContain('Standard Business King')
    expect(html).toContain('Xem giá từng đêm (1 đêm)')
    expect(html).toContain('cbd-nightly')
    expect(html).toContain('1.350.000')
    expect(html).toContain('Không hoàn tiền')
    expect(html).toContain('Hỗ trợ về đơn này')
    expect(html).toContain('Gửi khiếu nại')
    expect(html).not.toContain('#0b5f53')
    expect(html).not.toContain('ant-table')
    expect(html).not.toContain('ant-alert-info')
  })

  it('shows continue payment CTA and deadline for active PENDING_PAYMENT bookings', () => {
    const html = renderContent({
      ...baseBooking,
      status: 'PENDING_PAYMENT',
      expiresAt: '2099-01-01T12:00:00Z',
    })

    expect(html).toContain('Chờ thanh toán')
    expect(html).toContain('Hạn thanh toán:')
    expect(html).toContain('Tiếp tục thanh toán')
    expect(html).toContain(`/stays/${baseBooking.hotelId}/booking/${baseBooking.id}`)
  })

  it('normalizes expired pending holds as cancelled with refund tracking link', () => {
    const html = renderContent({
      ...baseBooking,
      status: 'PENDING_PAYMENT',
      expiresAt: '2000-01-01T12:00:00Z',
    })

    expect(html).toContain('Đã hủy')
    expect(html).toContain('Theo dõi hoàn tiền')
    expect(html).not.toContain('Tiếp tục thanh toán')
  })

  it('renders QR check-in voucher for CONFIRMED and CHECKED_IN bookings and hides it for PENDING_PAYMENT or CANCELLED', () => {
    const confirmedHtml = renderContent({ ...baseBooking, status: 'CONFIRMED' })
    expect(confirmedHtml).toContain('Phiếu nhận phòng tại quầy')
    expect(confirmedHtml).toContain('Sao chép mã')
    expect(confirmedHtml).toContain('cbd-voucher-qr')
    expect(confirmedHtml).toContain('<svg')
    expect(confirmedHtml).not.toContain('#0b5f53')
    expect(confirmedHtml).not.toContain('ant-table')
    expect(confirmedHtml).not.toContain('ant-alert-info')

    const checkedInHtml = renderContent({ ...baseBooking, status: 'CHECKED_IN' })
    expect(checkedInHtml).toContain('Phiếu nhận phòng tại quầy')
    expect(checkedInHtml).toContain('cbd-voucher-qr')

    const pendingHtml = renderContent({
      ...baseBooking,
      status: 'PENDING_PAYMENT',
      expiresAt: '2099-01-01T12:00:00Z',
    })
    expect(pendingHtml).not.toContain('Phiếu nhận phòng tại quầy')

    const cancelledHtml = renderContent({ ...baseBooking, status: 'CANCELLED' })
    expect(cancelledHtml).not.toContain('Phiếu nhận phòng tại quầy')
  })
})
