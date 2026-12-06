import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HotelDetailPage } from './HotelDetailPage'
import { getHotelCancellationTiers } from '@/shared/lib/cancellation-policy'

it('shows room cards and server prices while ignoring multiple-room links', () => {
  const id = '11111111-1111-4111-8111-111111111111'
  const roomId = '22222222-2222-4222-8222-222222222222'
  const photoId = '33333333-3333-4333-8333-333333333333'
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['hotels', 'public-detail', id], { id, name: 'Khách sạn A', address: 'Hà Nội', checkInTime: '14:00', checkOutTime: '12:00', amenities: [{ id: 'parking', code: 'FREE_PARKING', name: 'Bãi đỗ xe miễn phí', category: 'HOTEL' }] })
  client.setQueryData(['hotels', 'public-room-types', id], [{ id: roomId, name: 'Deluxe', description: 'Phòng có ban công', maxAdults: 2, maxChildren: 1, amenities: [{ id: 'wifi', name: 'Wi-Fi' }] }])
  client.setQueryData(['room-type-images', id, roomId, 'public'], [{ mediaId: photoId }])
  client.setQueryData(['signed-media-image', `public-room:${id}:${roomId}`, photoId], { url: 'https://example.test/deluxe.jpg' })
  client.setQueryData(['discovery', 'availability', id, { checkIn: '2099-01-10', checkOut: '2099-01-12', adults: 2, children: 0, quantity: 1 }], { roomTypes: [{ roomTypeId: roomId, maxOccupancy: 2, isAvailable: true, availableQuantity: 3, pricePerNight: 1200000, totalEstimatedPrice: 2400000, currency: 'VND' }] })
  const markup = renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/stays/${id}?checkIn=2099-01-10&checkOut=2099-01-12&adults=2&quantity=8`]}><Routes><Route path="/stays/:hotelId" element={<HotelDetailPage />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(markup).toContain('Phòng có ban công')
  expect(markup).toContain('Wi-Fi')
  expect(markup).toContain('Bãi đỗ xe miễn phí')
  expect(markup).toContain('data-amenity-icon="parking"')
  expect(markup).toContain('data-amenity-icon="wifi"')
  expect(markup).not.toContain('AirCover')
  expect(markup).not.toContain('Phí vệ sinh')
  expect(markup).not.toContain('Miễn phí hủy phòng')
  expect(markup).not.toContain('186 đánh giá')
  expect(markup.replace(/<!--.*?-->/g, '')).toContain('Tối đa 2 khách')
  expect(markup).toContain('1.200.000')
  expect(markup).toContain('Chọn phòng')
  expect(markup).toContain('1 phòng')
  expect(markup).not.toContain('Số phòng')
  expect(markup.indexOf('id="stay-about"')).toBeLessThan(markup.indexOf('id="stay-amenities"'))
  expect(markup.indexOf('id="stay-amenities"')).toBeLessThan(markup.indexOf('id="stay-rooms"'))
  expect(markup.indexOf('id="stay-rooms"')).toBeLessThan(markup.indexOf('id="stay-reviews"'))
  expect(markup.indexOf('id="stay-reviews"')).toBeLessThan(markup.indexOf('id="stay-policies"'))
  const roomSection = markup.slice(markup.indexOf('id="stay-rooms"'), markup.indexOf('id="stay-reviews"'))
  const policySection = markup.slice(markup.indexOf('id="stay-policies"'), markup.indexOf('<aside id="stay-booking"'))
  const priceCard = markup.slice(markup.indexOf('<aside id="stay-booking"'), markup.indexOf('</aside>'))
  expect(roomSection.match(/Còn 3 phòng phù hợp/g)).toHaveLength(1)
  expect(policySection).toContain('anticon-info-circle')
  expect(policySection.match(/anticon-logout/g)).toHaveLength(1)
  expect(roomSection).not.toContain('type="date"')
  expect(roomSection).toContain('https://example.test/deluxe.jpg')
  expect(roomSection).toContain('Xem 1 ảnh của Deluxe')
  expect(priceCard.match(/class="hotel-stay-date-trigger"/g)).toHaveLength(2)
  expect(priceCard).toContain('10/01/2099')
  expect(priceCard).toContain('12/01/2099')
  expect(priceCard).toContain('Ngày lưu trú và số khách')
  expect(priceCard).toContain('client-guest-trigger')
  expect(markup).toContain('aria-controls="stay-booking"')
  expect(markup).toContain('Đánh giá từ khách lưu trú')
  expect(markup).toContain('Lọc theo điểm')
  expect(markup).not.toContain('Làm mới đánh giá')
})

it('shows hero rating summary link when reviews exist and omits it when totalReviews is zero', () => {
  const withReviews = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  withReviews.setQueryData(['hotels', 'public-detail', hotelId], { id: hotelId, name: 'Khách sạn Test', address: 'Huế', starRating: 5, checkInTime: '14:00', checkOutTime: '12:00', description: 'Mô tả' })
  withReviews.setQueryData(['hotels', 'public-room-types', hotelId], [])
  withReviews.setQueryData(['guest-reviews', 'public', hotelId, { page: 0, size: 5, rating: undefined }], {
    reviews: { content: [], page: 0, size: 5, totalElements: 0, totalPages: 0, first: true, last: true },
    summary: { totalReviews: 3, averageRating: 4.7, ratingCounts: [{ rating: 5, count: 2 }, { rating: 4, count: 1 }] },
  })
  const markupWithReviews = renderToStaticMarkup(
    <QueryClientProvider client={withReviews}>
      <MemoryRouter initialEntries={[`/stays/${hotelId}`]}>
        <Routes><Route path="/stays/:hotelId" element={<HotelDetailPage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(markupWithReviews).toContain('href="/stays/11111111-1111-4111-8111-111111111111#stay-reviews"')
  expect(markupWithReviews).toContain('4,7')
  expect(markupWithReviews).toContain('3 đánh giá')

  const withoutReviews = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  withoutReviews.setQueryData(['hotels', 'public-detail', hotelId], { id: hotelId, name: 'Khách sạn Mới', address: 'Huế', starRating: 4, checkInTime: '14:00', checkOutTime: '12:00', description: 'Mô tả' })
  withoutReviews.setQueryData(['hotels', 'public-room-types', hotelId], [])
  withoutReviews.setQueryData(['guest-reviews', 'public', hotelId, { page: 0, size: 5, rating: undefined }], {
    reviews: { content: [], page: 0, size: 5, totalElements: 0, totalPages: 0, first: true, last: true },
    summary: { totalReviews: 0, averageRating: null, ratingCounts: [] },
  })
  const markupWithoutReviews = renderToStaticMarkup(
    <QueryClientProvider client={withoutReviews}>
      <MemoryRouter initialEntries={[`/stays/${hotelId}`]}>
        <Routes><Route path="/stays/:hotelId" element={<HotelDetailPage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(markupWithoutReviews).not.toContain('class="meta-rating"')
})

it('shows an invalid hotel ID without falling back to a sample hotel', () => {
  const markup = renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={['/stays/not-an-id']}><Routes><Route path="/stays/:hotelId" element={<HotelDetailPage />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(markup).toContain('stay-detail-design')
  expect(markup).toContain('stay-state-card')
  expect(markup).toContain('Không tìm thấy khách sạn')
  expect(markup).not.toContain('The Lagom')
})

it('loads photos from the current hotel gallery without navigation state', () => {
  const id = '11111111-1111-4111-8111-111111111111'
  const mediaId = '22222222-2222-4222-8222-222222222222'
  const client = new QueryClient()
  client.setQueryData(['hotels', 'public-detail', id], { id, name: 'Khách sạn A', address: 'Hà Nội', starRating: 4, checkInTime: '14:00', checkOutTime: '12:00', description: null })
  client.setQueryData(['hotels', 'public-room-types', id], [])
  client.setQueryData(['discovery', 'media', mediaId], { mediaId, url: 'https://example.test/cover.jpg' })
  client.setQueryData(['discovery', 'gallery', id], { hotelId: id, images: [{ mediaId, albumId: null, sortOrder: 0, cover: true }], albums: [] })
  const render = (hotelId: string) => renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter initialEntries={[{ pathname: `/stays/${id}`, state: { hotelId, coverMediaId: mediaId } }]}><Routes><Route path="/stays/:hotelId" element={<HotelDetailPage />} /></Routes></MemoryRouter></QueryClientProvider>)
  const firstHero = render(id)
  expect(firstHero).toContain('https://example.test/cover.jpg')
  expect(firstHero).toContain('loading="eager"')
  expect(render('33333333-3333-4333-8333-333333333333')).toContain('https://example.test/cover.jpg')
})

const hotelId = '11111111-1111-4111-8111-111111111111'
const stay = { checkIn: '2030-01-10', checkOut: '2030-01-12', adults: 1, children: 0, quantity: 1 }

it('requires a selected room and server quote before continuing to checkout', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  client.setQueryData(['hotels', 'public-detail', hotelId], { id: hotelId, name: 'Khách sạn test', address: 'Hà Nội', starRating: 4, checkInTime: '14:00', checkOutTime: '12:00', description: null })
  client.setQueryData(['hotels', 'public-room-types', hotelId], [])
  const params = new URLSearchParams({ ...stay, adults: String(stay.adults), children: '0', quantity: '1' })
  const markup = renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/stays/${hotelId}?${params}`]}>
    <Routes><Route path="/stays/:hotelId" element={<HotelDetailPage />} /></Routes>
  </MemoryRouter></QueryClientProvider>)
  expect(markup).toContain('aria-label="Đặt phòng của bạn"')
  expect(markup.match(/<button[^>]*class="hotel-stay-continue book-cta"[^>]*>/)?.[0]).toContain('disabled')
  expect(markup).toContain('2 đêm · Chọn hạng phòng')
  expect(markup).not.toContain('Chức năng đặt phòng trực tuyến chưa sẵn sàng')
})

it('keeps MODERATE cancellation tiers collapsed behind a disclosure trigger until clicked', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  client.setQueryData(['hotels', 'public-detail', hotelId], {
    id: hotelId,
    name: 'Khách sạn B',
    address: 'Đà Nẵng',
    checkInTime: '07:00',
    checkOutTime: '05:00',
    cancellationPolicy: 'MODERATE',
    freeCancellationHours: 168,
    partialRefundHours: 48,
    partialRefundPercent: 50,
    description: null,
  })
  client.setQueryData(['hotels', 'public-room-types', hotelId], [])
  const markup = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/stays/${hotelId}`]}>
        <Routes><Route path="/stays/:hotelId" element={<HotelDetailPage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const policies = markup.slice(markup.indexOf('id="stay-policies"'), markup.indexOf('<aside id="stay-booking"'))
  expect(policies).toContain('Từ 07:00 mỗi ngày')
  expect(policies).toContain('Trước 05:00')
  expect(policies).toContain('Chính sách hủy · Hoàn theo bậc')
  expect(policies).toContain('Hoàn 100% trước 7 ngày · Hoàn 50% trước 2 ngày')
  expect(policies).toContain('aria-expanded="false"')
  expect(policies).toContain('aria-controls="stay-cancel-details"')
  expect(policies).toContain('Xem chi tiết')
  expect(policies).not.toContain('id="stay-cancel-details"')
  expect(policies).not.toContain('Miễn phí hủy phòng')

  const moderateTiers = getHotelCancellationTiers({
    cancellationPolicy: 'MODERATE',
    freeCancellationHours: 168,
    partialRefundHours: 48,
    partialRefundPercent: 50,
  })
  expect(moderateTiers.map(t => t.refundLabel)).toEqual(['Hoàn 100%', 'Hoàn 50%', 'Hoàn 0%'])
  expect(getHotelCancellationTiers({ cancellationPolicy: 'FLEXIBLE', freeCancellationHours: 24, partialRefundHours: 0, partialRefundPercent: 0 })).toHaveLength(2)
  expect(getHotelCancellationTiers({ cancellationPolicy: 'NON_REFUNDABLE', freeCancellationHours: 0, partialRefundHours: 0, partialRefundPercent: 0 })).toHaveLength(1)
  expect(JSON.stringify(moderateTiers)).not.toContain('Miễn phí hủy phòng')
})
