import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { reviewKeys } from '../hooks/use-review-requests'
import { HotelReviewResultPanel } from './HotelReviewResultPanel'

function renderPanel(status?: 'APPROVED' | 'REJECTED' | 'PENDING') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const content = status
    ? [
        {
          id: 'rev-1',
          hotelId: 'h-1',
          status,
          submittedAt: '2026-12-01T09:00:00Z',
          reviewedAt: status === 'PENDING' ? null : '2026-12-02T10:00:00Z',
          reason: status === 'REJECTED' ? 'Thiếu ảnh sảnh lễ tân' : null,
        },
      ]
    : []

  qc.setQueryData(reviewKeys.hotel('h-1', 0, 1), {
    content,
    page: 0,
    size: 1,
    totalElements: content.length,
    totalPages: content.length > 0 ? 1 : 0,
  })

  return renderToStaticMarkup(
    <MemoryRouter>
      <QueryClientProvider client={qc}>
        <HotelReviewResultPanel hotelId="h-1" />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('HotelReviewResultPanel', () => {
  it('renders action links directly without nesting button elements inside anchor tags across all review states', () => {
    for (const status of ['APPROVED', 'REJECTED', undefined] as const) {
      const html = renderPanel(status)
      expect(html).not.toMatch(/<a\b[^>]*>[\s\S]*?<button\b/i)
      expect(html).toContain('hotel-ov-btn-')
    }
  })

  it('displays approved, rejected reason, and unsubmitted guidance clearly', () => {
    expect(renderPanel('APPROVED')).toContain('Xem hồ sơ đã gửi')
    const rejectedHtml = renderPanel('REJECTED')
    expect(rejectedHtml).toContain('Thiếu ảnh sảnh lễ tân')
    expect(rejectedHtml).toContain('Sửa hồ sơ')
    expect(rejectedHtml).toContain('Kiểm tra và gửi lại')

    const emptyHtml = renderPanel(undefined)
    expect(emptyHtml).toContain('Bạn chưa gửi hồ sơ xét duyệt')
    expect(emptyHtml).toContain('Kiểm tra và gửi hồ sơ')
  })
})
