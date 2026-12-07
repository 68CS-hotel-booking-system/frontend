import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { App as AntApp } from 'antd'
import { HotelReviewRequestsPage } from './HotelReviewRequestsPage'

vi.mock('@/features/auth', () => ({
  useCurrentUser: () => ({
    isAdmin: false,
    isOwner: true,
    currentUser: { id: 'owner-1' },
  }),
}))

vi.mock('@/features/hotels', () => ({
  useHotelWorkspace: () => ({
    hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
    hotel: {
      id: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
      ownerUserId: 'owner-1',
      name: 'Thai Binh Hotel',
      status: 'ACTIVE',
      version: 3,
    },
  }),
}))

vi.mock('@/features/hotel-review-requests', () => ({
  useHotelPublishReadiness: () => ({
    isPending: false,
    isError: false,
    data: { ready: true, operationalRoomCount: 3, unmetRequirements: [] },
  }),
  useHotelReviewRequests: (_hotelId: string, _page: number, size: number) => ({
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
    data: {
      content: size === 1
        ? [
            {
              id: 'req-1',
              hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
              hotelName: 'Thai Binh Hotel',
              status: 'APPROVED',
              submittedBy: 'owner-1',
              submittedAt: '2026-11-14T11:04:00Z',
              reviewedBy: 'admin-1',
              reviewedAt: '2026-11-14T11:05:00Z',
              reason: null,
              version: 1,
            },
          ]
        : [
            {
              id: 'req-1',
              hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
              hotelName: 'Thai Binh Hotel',
              status: 'APPROVED',
              submittedBy: 'owner-1',
              submittedAt: '2026-11-14T11:04:00Z',
              reviewedBy: 'admin-1',
              reviewedAt: '2026-11-14T11:05:00Z',
              reason: null,
              version: 1,
            },
            {
              id: 'req-0',
              hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
              hotelName: 'Thai Binh Hotel',
              status: 'REJECTED',
              submittedBy: 'owner-1',
              submittedAt: '2026-11-13T10:00:00Z',
              reviewedBy: 'admin-1',
              reviewedAt: '2026-11-13T10:30:00Z',
              reason: 'Thiếu ảnh phòng',
              version: 1,
            },
          ],
      page: 0,
      size,
      totalElements: 2,
      totalPages: 1,
    },
  }),
  useReviewMutations: () => ({
    submit: { isPending: false, mutateAsync: vi.fn() },
  }),
  ReviewStatusTag: ({ status }: { status: string }) => <span>{status}</span>,
  ReviewRequestsList: ({ total }: { total: number }) => <div data-testid="review-list">{total}</div>,
  ReviewRequestModal: () => null,
  reviewDate: (value: string | null) => value ?? '—',
  reviewErrorMessage: () => 'error',
}))

describe('HotelReviewRequestsPage', () => {
  it('renders a clean unified status panel and history without AI-slop KPI boxes or callout borders', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <AntApp>
            <HotelReviewRequestsPage />
          </AntApp>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(html).toContain('Gửi và theo dõi xét duyệt')
    expect(html).toContain('Hồ sơ đã được phê duyệt')
    expect(html).toContain('Xem bản chụp mới nhất')
    expect(html).toContain('Lịch sử xét duyệt')
    expect(html).toContain('2 lần gửi')

    expect(html).not.toContain('Trạng thái gần nhất')
    expect(html).not.toContain('Tổng số lần gửi')
    expect(html).not.toContain('border-l-4')
  })
})
