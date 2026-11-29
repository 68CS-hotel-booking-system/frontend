import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { ClientListings } from './ClientListings'

const state = vi.hoisted(() => ({
  params: new URLSearchParams(),
  setParams: vi.fn(),
  items: [] as { key: string; label?: ReactNode; onClick?: () => void }[],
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
    query: { data: { content: [], page: 0, totalPages: 1, totalElements: 0 }, isPending: false, isError: false, refetch: vi.fn() },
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
  useCurrentUser: () => ({ isAuthorized: false }),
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
})
