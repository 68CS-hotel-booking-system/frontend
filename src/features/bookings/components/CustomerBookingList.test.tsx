import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it } from 'vitest'
import { setSession } from '@/shared/api/session'
import type { BookingSummary } from '../api/booking-api'
import { bookingKeys } from '../hooks/use-bookings'
import { tripGroups } from '../hooks/use-customer-trips'
import { CustomerBookingList } from './CustomerBookingList'

const hotelId = '11111111-1111-4111-8111-111111111111'
const userAId = '33333333-3333-4333-8333-333333333333'
const userBId = '44444444-4444-4444-8444-444444444444'
const booking: BookingSummary = {
  id: '22222222-2222-4222-8222-222222222222',
  customerId: userAId,
  hotelId, bookingCode: 'SH-TEST-01', bookerName: 'Khách đặt', guestName: 'Nguyễn Văn A',
  checkIn: '2099-01-10', checkOut: '2099-01-12', nights: 2, adults: 2, children: 1,
  status: 'PENDING_PAYMENT', currency: 'VND', totalAmount: 990000,
  expiresAt: '2099-01-09T12:00:00Z', createdAt: '2099-01-08T12:00:00Z',
}

afterEach(() => {
  setSession(null)
})

function renderTrips(
  bookings: BookingSummary[],
  identity = userAId,
  options?: { initialTab?: 'upcoming' | 'completed' | 'cancelled'; cancelledBookings?: BookingSummary[] },
) {
  setSession({ accessToken: `token-${identity}`, expiresAt: '2099-01-01T00:00:00Z', userId: identity })
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  const params = { page: 0, size: 10, status: 'PENDING_PAYMENT' }
  client.setQueryData(bookingKeys.trips(tripGroups.upcoming, identity), {
    pages: [[{ params, result: { content: bookings, totalElements: bookings.length } }]],
    pageParams: [[params]],
  })
  const cancelledList = options?.cancelledBookings ?? []
  const cancelledParams = { page: 0, size: 10, status: 'CANCELLED' }
  client.setQueryData(bookingKeys.trips(tripGroups.cancelled, identity), {
    pages: [[{ params: cancelledParams, result: { content: cancelledList, totalElements: cancelledList.length } }]],
    pageParams: [[cancelledParams]],
  })
  client.setQueryData(['hotels', 'public-detail', hotelId], { name: 'Khách sạn test', address: 'Hà Nội' })
  client.setQueryData(['hotels', 'public-room-types', hotelId], [])
  return {
    client,
    html: renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter>
      <CustomerBookingList CoverImage={() => <img src="/test-photo.jpg" alt="" />} initialTab={options?.initialTab} />
    </MemoryRouter></QueryClientProvider>),
  }
}

it('renders backend booking data without payment buttons in a customer trip card', () => {
  const { html } = renderTrips([booking])
  expect(html).toContain('SH-TEST-01')
  expect(html).toContain('990.000')
  expect(html).toContain('10/01/2099')
  expect(html).toContain('Chờ thanh toán')
  expect(html).toContain('Sắp tới<span class="tr-count">1</span>')
  expect(html).toContain('Đã hủy<span class="tr-count">0</span>')
  expect(html).not.toContain('Thanh toán qua VNPay')
  expect(html).toContain('Tiếp tục thanh toán')
  expect(html).toContain(`href="/stays/${hotelId}/booking/${booking.id}"`)
  expect(html).toContain('Hủy đặt phòng')
  expect(html).toContain(`href="/stays/${hotelId}"`)
})

it('renders cancelled and expired bookings in the cancelled tab as Đã hủy without payment or cancel actions', () => {
  const { html } = renderTrips([], userAId, {
    initialTab: 'cancelled',
    cancelledBookings: [
      { ...booking, id: '55555555-5555-4555-8555-555555555555', bookingCode: 'SH-CANCELLED', status: 'CANCELLED' },
      { ...booking, id: '66666666-6666-4666-8666-666666666666', bookingCode: 'SH-EXPIRED', status: 'EXPIRED' },
    ],
  })
  const cardsHtml = html.split('<ul class="tr-list">')[1] ?? ''
  expect(html).toContain('Đã hủy<span class="tr-count">2</span>')
  expect(cardsHtml).toContain('SH-CANCELLED')
  expect(cardsHtml).toContain('SH-EXPIRED')
  expect(cardsHtml).toContain('Đã hủy')
  expect(cardsHtml).toContain('is-cancelled')
  expect(cardsHtml).toContain('tr-badge-danger')
  expect(cardsHtml).toContain('Theo dõi hoàn tiền')
  expect(cardsHtml).not.toContain('Hết hạn')
  expect(cardsHtml).not.toContain('Thanh toán qua VNPay')
  expect(cardsHtml).not.toContain('Tiếp tục thanh toán')
  expect(cardsHtml).not.toContain('Hủy đặt phòng')
})

it('moves pending bookings past expiresAt out of upcoming into the cancelled tab with updated counts', () => {
  const expiredPending = { ...booking, status: 'PENDING_PAYMENT' as const, expiresAt: '2000-01-01T00:00:00Z' }
  const { html: upcomingHtml } = renderTrips([expiredPending])
  expect(upcomingHtml).toContain('Chưa có đơn đặt phòng sắp tới')
  expect(upcomingHtml).toContain('Sắp tới<span class="tr-count">0</span>')
  expect(upcomingHtml).toContain('Đã hủy<span class="tr-count">1</span>')
  expect(upcomingHtml).not.toContain('SH-TEST-01')

  const { html: cancelledHtml } = renderTrips([expiredPending], userAId, { initialTab: 'cancelled' })
  const cardsHtml = cancelledHtml.split('<ul class="tr-list">')[1] ?? ''
  expect(cancelledHtml).toContain('Sắp tới<span class="tr-count">0</span>')
  expect(cancelledHtml).toContain('Đã hủy<span class="tr-count">1</span>')
  expect(cardsHtml).toContain('SH-TEST-01')
  expect(cardsHtml).toContain('Đã hủy')
  expect(cardsHtml).toContain('is-cancelled')
  expect(cardsHtml).toContain('tr-badge-danger')
  expect(cardsHtml).not.toContain('tr-badge-warn')
  expect(cardsHtml).not.toContain('Chờ thanh toán')
  expect(cardsHtml).not.toContain('Thanh toán trước')
  expect(cardsHtml).not.toContain('Thanh toán qua VNPay')
  expect(cardsHtml).not.toContain('Tiếp tục thanh toán')
  expect(cardsHtml).not.toContain('Hủy đặt phòng')
})

it('renders the upcoming empty state instead of a sample trip', () => {
  const { html } = renderTrips([])
  expect(html).toContain('Chưa có đơn đặt phòng sắp tới')
  expect(html).not.toContain('Thanh toán qua VNPay')
})

it('offers a server policy check for confirmed bookings without offering payment again', () => {
  const { html } = renderTrips([{ ...booking, status: 'CONFIRMED' }])
  expect(html).toContain('Hủy đặt phòng')
  expect(html).not.toContain('Thanh toán qua VNPay')
  expect(html).not.toContain('Tiếp tục thanh toán')
  expect(html).toContain('Xem chi tiết')
})

it('hides cancel action and displays past-cutoff notice when confirmed booking is past standard check-in time', () => {
  const { html } = renderTrips([{ ...booking, status: 'CONFIRMED', checkIn: '2020-01-10', checkOut: '2020-01-12' }])
  expect(html).not.toContain('Hủy đặt phòng')
  expect(html).toContain('Đã qua giờ nhận phòng tiêu chuẩn (14:00) — không thể tự hủy trực tuyến')
})

it('scopes the trips query key by user identity so switching accounts never renders the previous user guest name or booking', () => {
  expect(bookingKeys.trips(tripGroups.upcoming, userAId)).toContain(userAId)
  expect(bookingKeys.trips(tripGroups.upcoming, userAId)).not.toEqual(bookingKeys.trips(tripGroups.upcoming, userBId))

  const { client, html: htmlUserA } = renderTrips([booking], userAId)
  expect(htmlUserA).toContain('Nguyễn Văn A')
  expect(htmlUserA).toContain('SH-TEST-01')

  // Simulate another account becoming active in the same QueryClient without sharing the old cache slot
  setSession({ accessToken: `token-${userBId}`, expiresAt: '2099-01-01T00:00:00Z', userId: userBId })
  const htmlUserB = renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter>
    <CustomerBookingList CoverImage={() => <img src="/test-photo.jpg" alt="" />} />
  </MemoryRouter></QueryClientProvider>)

  expect(htmlUserB).not.toContain('Nguyễn Văn A')
  expect(htmlUserB).not.toContain('SH-TEST-01')
})
