import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { ClientListings } from './ClientListings'

import type { SearchHotel } from '../api/search-api'

const state = vi.hoisted(() => ({
  params: new URLSearchParams(),
  setParams: vi.fn(),
  items: [] as { key: string; label?: ReactNode; onClick?: () => void }[],
  hotels: [] as SearchHotel[],
  isAuthorized: false,
}))

vi.mock('../hooks/use-client-listings', () => ({
  useClientListings: () => ({
    params: state.params,
    setParams: state.setParams,
    parsed: {
      stay: { checkIn: '2026-12-01', checkOut: '2026-12-03', adults: 2, children: 0 },
      filters: { sort: (state.params.get('sort') as 'name' | 'price' | 'rating' | null) ?? 'name' },
    },
    chosenCity: undefined,
    cities: { data: [], isError: false, refetch: vi.fn() },
    query: { data: { content: state.hotels, page: 0, totalPages: 1, totalElements: state.hotels.length }, isPending: false, isError: false, refetch: vi.fn() },
    form: { register: vi.fn(), handleSubmit: vi.fn(), setValue: vi.fn(), watch: vi.fn() },
    submit: vi.fn(),
    selectCity: vi.fn(),
  }),
}))

vi.mock('../hooks/use-client-home-context', () => ({
  useClientHomeContext: () => ({
    savedIds: new Set<string>(),
    toggleSaved: vi.fn(),
  }),
}))

vi.mock('@/features/auth', () => ({
  useCurrentUser: () => ({ isAuthorized: state.isAuthorized }),
}))

vi.mock('../hooks/use-public-discovery', () => ({
  useCover: (mediaId?: string) => ({ data: mediaId ? { url: `https://example.test/${mediaId}.jpg` } : undefined, isPending: false, refetch: vi.fn() }),
}))

vi.mock('./ClientListingSearchBar', () => ({
  ClientListingSearchBar: () => <div data-testid="search-bar" />,
}))

vi.mock('antd', () => ({
  Pagination: () => null,
  Dropdown: ({ menu, children }: { menu: { items: typeof state.items }; children: ReactNode }) => {
    state.items = menu.items
    return (
      <>
        {children}
        <div>{state.items.map((item) => item.key && <div key={item.key}>{item.label}</div>)}</div>
      </>
    )
  },
}))

describe('ClientListings sort dropdown', () => {
  beforeEach(() => {
    state.params = new URLSearchParams()
    state.setParams.mockReset()
    state.items = []
    state.hotels = []
    state.isAuthorized = false
  })

  it('renders a custom pill dropdown trigger instead of a native select', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ClientListings showPromotion={false} />
      </MemoryRouter>,
    )

    expect(html).not.toContain('<select')
    expect(html).toContain('id="client-sort"')
    expect(html).toContain('aria-haspopup="menu"')
    expect(html).toContain('Sắp xếp')
    expect(html).toContain('Tên khách sạn')
    expect(state.items.map((item) => item.key)).toEqual(['name', 'price', 'rating'])
  })

  it('updates the sort query param when a sort option is selected', () => {
    renderToStaticMarkup(
      <MemoryRouter>
        <ClientListings showPromotion={false} />
      </MemoryRouter>,
    )

    const priceOption = state.items.find((item) => item.key === 'price')
    expect(priceOption).toBeDefined()
    priceOption?.onClick?.()

    expect(state.setParams).toHaveBeenCalledTimes(1)
    const [nextParams, options] = state.setParams.mock.calls[0] as [URLSearchParams, { preventScrollReset?: boolean }]
    expect(nextParams.get('sort')).toBe('price')
    expect(options).toEqual({ preventScrollReset: true })
  })

  it('uses h3 card headings, single card focus stop, eager first-row cover images, and no host eyebrow on home', () => {
    state.isAuthorized = true
    state.hotels = [
      {
        id: 'hotel-1',
        name: 'Khách sạn Biển Xanh',
        address: '12 Trần Phú',
        city: { id: 'c1', name: 'Đà Nẵng' },
        starRating: 4,
        coverImage: { mediaId: 'media-1' },
        minNightlyPrice: 1200000,
        totalPrice: 2400000,
        currency: 'VND',
      } as SearchHotel,
    ]
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ClientListings home />
      </MemoryRouter>,
    )

    expect(html).toContain('<h1 id="stayhub-welcome-title"')
    expect(html).toContain('<h2 class="ref-results-title"')
    expect(html).toContain('<h3 class="ref-stay-name">')
    expect(html).toContain('class="ref-stay-photo-link" tabindex="-1" aria-hidden="true"')
    expect(html).toContain('loading="eager"')
    expect(html).toContain('Quản lý khách sạn của bạn cùng StayHub.')
    expect(html).not.toContain('ref-eyebrow')
  })
})
