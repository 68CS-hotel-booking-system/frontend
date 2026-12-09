import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { App as AntApp } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { RoomInventoryPanel } from './RoomInventoryPanel'

const HOTEL_ID = '11111111-1111-4111-8111-111111111111'
const RT_1 = '22222222-2222-4222-8222-222222222222'

const mockState = vi.hoisted(() => ({
  calendar: {
    isPending: false,
    isError: false,
    isFetching: false,
    error: null as unknown,
    refetch: vi.fn(),
    data: null as unknown,
  },
  blocks: {
    isPending: false,
    isError: false,
    isFetching: false,
    error: null as unknown,
    refetch: vi.fn(),
    data: [] as unknown[],
  },
  mutation: {
    isPending: false,
    isError: false,
    error: null as unknown,
    mutateAsync: vi.fn(),
  },
}))

vi.mock('../hooks/use-inventory', () => ({
  useInventory: () => mockState,
}))

function renderPanel(hotelStatus = 'ACTIVE') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <AntApp>
        <MemoryRouter>
          <RoomInventoryPanel hotelId={HOTEL_ID} hotelStatus={hotelStatus} />
        </MemoryRouter>
      </AntApp>
    </QueryClientProvider>,
  )
}

describe('RoomInventoryPanel (PMS Tape Chart)', () => {
  beforeEach(() => {
    mockState.calendar.isPending = false
    mockState.calendar.isError = false
    mockState.blocks.isPending = false
    mockState.blocks.isError = false
    mockState.blocks.data = [
      {
        id: 'blk-1',
        hotelId: HOTEL_ID,
        roomTypeId: RT_1,
        roomId: 'room-103',
        startDate: '2026-12-10',
        endDate: '2026-12-10',
        reason: 'Bảo trì điều hòa',
        status: 'ACTIVE',
        releasedAt: null,
        releaseReason: null,
      },
    ]
    mockState.calendar.data = {
      hotelId: HOTEL_ID,
      startDate: '2026-12-09',
      endDate: '2026-12-11',
      roomTypes: [
        {
          roomTypeId: RT_1,
          roomTypeName: 'Saigon Signature Deluxe',
          dailySummaries: [
            { date: '2026-12-09', operationalRooms: 2, blockedRooms: 0, reservedRooms: 0, availableRooms: 2 },
            { date: '2026-12-10', operationalRooms: 2, blockedRooms: 1, reservedRooms: 1, availableRooms: 0 },
            { date: '2026-12-11', operationalRooms: 2, blockedRooms: 0, reservedRooms: 1, availableRooms: 1 },
          ],
          rooms: [
            {
              roomId: 'room-101',
              roomNumber: '101',
              floor: '1',
              readiness: 'READY',
              operationalFrom: '2026-01-01T00:00:00Z',
              operationalUntil: null,
              activeBlocks: [],
              activeAssignments: [
                {
                  id: 'assign-1',
                  bookingId: '44444444-4444-4444-8444-444444444444',
                  roomId: 'room-101',
                  startDate: '2026-12-10',
                  endDate: '2026-12-12',
                  status: 'ASSIGNED',
                },
              ],
            },
            {
              roomId: 'room-103',
              roomNumber: '103',
              floor: '1',
              readiness: 'DIRTY',
              operationalFrom: '2026-01-01T00:00:00Z',
              operationalUntil: null,
              activeBlocks: [
                {
                  id: 'blk-1',
                  hotelId: HOTEL_ID,
                  roomTypeId: RT_1,
                  roomId: 'room-103',
                  startDate: '2026-12-10',
                  endDate: '2026-12-10',
                  reason: 'Bảo trì điều hòa',
                  status: 'ACTIVE',
                  releasedAt: null,
                  releaseReason: null,
                },
              ],
              activeAssignments: [],
            },
          ],
        },
      ],
    }
  })

  it('renders unified Tape Chart matrix with availability summary, 1-click readiness toggles, assignment spans, and blocks', () => {
    const html = renderPanel('ACTIVE')
    expect(html).toContain('Tồn kho &amp; Lịch phòng')
    expect(html).toContain('Saigon Signature Deluxe')
    expect(html).toContain('2<span class="rip-avail-total">/2</span>')
    expect(html).toContain('0<span class="rip-avail-total">/2</span>')
    expect(html).toContain('Phòng 101')
    expect(html).toContain('Phòng 103')
    expect(html).toContain('Sẵn sàng')
    expect(html).toContain('Chưa dọn')
    expect(html).toContain('Đã gán phòng')
    expect(html).toContain('2 đêm')
    expect(html).toContain('colSpan="2"')
    expect(html).toContain('Bảo trì điều hòa')
    expect(html).toContain('Đang chặn: 1')
    expect(html).not.toContain('Biểu tổng hợp buồng phòng theo ngày')
    expect(html).not.toContain('ant-pagination')
  })

  it('renders draft hotel info banner cleanly when hotel is not ACTIVE', () => {
    const html = renderPanel('DRAFT')
    expect(html).toContain('Bản nháp')
    expect(html).toContain('Hoạt động (ACTIVE)')
    expect(html).not.toContain('rip-matrix')
  })

  it('renders retry alert when calendar loading fails', () => {
    mockState.calendar.isError = true
    mockState.calendar.data = null
    const html = renderPanel('ACTIVE')
    expect(html).toContain('Chưa thể tải dữ liệu lịch tồn kho phòng')
    expect(html).toContain('Thử lại')
  })
})
