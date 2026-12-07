import { afterEach, expect, it, vi } from 'vitest'
import { listHotelOwners } from './users-api'

const fetcher = vi.hoisted(() => {
  const mock = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', mock)
  return mock
})

afterEach(() => vi.unstubAllGlobals())

it('loads owners beyond page one and forwards cancellation to every request', async () => {
  const owner = (id: string) => ({ id, fullName: 'Owner', email: 'owner@example.test', phone: '', roles: ['HOTEL_OWNER'], status: 'inactive', emailVerified: true, createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', version: 0 })
  const owners = [owner('11111111-1111-4111-8111-111111111111'), owner('22222222-2222-4222-8222-222222222222')]
  fetcher.mockReset().mockImplementation(async (input) => {
    const page = Number(new URL(String(input), 'https://example.test').searchParams.get('page'))
    return new Response(JSON.stringify({ message: 'ok', data: { content: [owners[page]], page, size: 100, totalPages: 2, totalElements: 101, first: page === 0, last: page === 1 } }))
  })
  vi.stubGlobal('fetch', fetcher)
  const controller = new AbortController()
  expect(await listHotelOwners(controller.signal)).toEqual(owners)
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(fetcher.mock.calls.map(([url]) => String(url))).toEqual([
    '/api/v1/admin/users?role=HOTEL_OWNER&page=0&size=100',
    '/api/v1/admin/users?role=HOTEL_OWNER&page=1&size=100',
  ])
  expect(fetcher.mock.calls.every(([, options]) => options?.signal instanceof AbortSignal)).toBe(true)
})
