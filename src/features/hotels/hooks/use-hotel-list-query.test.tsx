import { expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { useManagementHotelsQuery } from './use-hotel-list-query'
import { hotelManagementKeys } from './hotel-query-keys'

vi.mock('@/shared/hooks/use-session-identity', () => ({ useSessionIdentity: () => 'admin-session' }))

it('keeps different owner pages and the unfiltered page in separate query caches', () => {
  const client = new QueryClient()
  const ownerIds = [undefined, 'owner-a', 'owner-b']
  for (const [index, ownerId] of ownerIds.entries()) {
    client.setQueryData(hotelManagementKeys.list('api', { page: 0, size: 12, ownerId }, 'admin-session'), { totalElements: index + 1 })
  }
  function Probe({ ownerId }: { ownerId?: string }) {
    const query = useManagementHotelsQuery({ page: 0, size: 12, ownerId })
    return <span>{query.data?.totalElements}</span>
  }
  for (const [index, ownerId] of ownerIds.entries()) {
    expect(renderToStaticMarkup(<QueryClientProvider client={client}><Probe ownerId={ownerId} /></QueryClientProvider>)).toBe(`<span>${index + 1}</span>`)
  }
  client.clear()
})
