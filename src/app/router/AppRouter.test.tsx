import { isValidElement, type ReactElement } from 'react'
import { matchRoutes, Navigate, type RouteObject } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AccountRouteGuard, AdminRouteGuard } from '@/features/auth'

const captured = vi.hoisted(() => ({ routes: [] as RouteObject[] }))
vi.mock('react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router')>()
  return {
    ...actual,
    createBrowserRouter: (routes: RouteObject[]) => {
      captured.routes = routes
      return {}
    },
  }
})

await import('./AppRouter')

describe('management navigation', () => {
  it('keeps the real revenue page inside the protected management layout', () => {
    const matches = matchRoutes(captured.routes, '/finance')!
    expect(matches.at(-1)?.route.path).toBe('finance')
    expect(matches.some(({ route }) => isValidElement(route.element)
      && (route.element as ReactElement).type === AdminRouteGuard)).toBe(true)
  })
  it('redirects the retired /staff page to hotels inside the protected management layout', () => {
    const matches = matchRoutes(captured.routes, '/staff')!
    const element = matches.at(-1)?.route.element as ReactElement<{ to: string; replace: boolean }>
    expect(element.type).toBe(Navigate)
    expect(element.props.to).toBe('/hotels')
    expect(element.props.replace).toBe(true)
    expect(matches.some(({ route }) =>
      isValidElement(route.element) && (route.element as ReactElement).type === AdminRouteGuard,
    )).toBe(true)
  })

  it('keeps /system-status inside the protected management layout', () => {
    const matches = matchRoutes(captured.routes, '/system-status')!
    expect(matches.at(-1)?.route.path).toBe('system-status')
    expect(matches.some(({ route }) =>
      isValidElement(route.element) && (route.element as ReactElement).type === AdminRouteGuard,
    )).toBe(true)
  })

  it('keeps /admin/profile inside the protected management layout and out of client account layout', () => {
    const matches = matchRoutes(captured.routes, '/admin/profile')!
    expect(matches.at(-1)?.route.path).toBe('admin/profile')
    expect(matches.some(({ route }) =>
      isValidElement(route.element) && (route.element as ReactElement).type === AdminRouteGuard,
    )).toBe(true)
    expect(matches.some(({ route }) =>
      isValidElement(route.element) && (route.element as ReactElement).type === AccountRouteGuard,
    )).toBe(false)
  })

  it('keeps /reports inside the protected management layout', () => {
    const matches = matchRoutes(captured.routes, '/reports')!
    expect(matches.at(-1)?.route.path).toBe('reports')
    expect(matches.some(({ route }) =>
      isValidElement(route.element) && (route.element as ReactElement).type === AdminRouteGuard,
    )).toBe(true)
  })
})

it('opens saved stays from the account area while keeping the public entry available', () => {
  const isAccountRoute = (path: string) => matchRoutes(captured.routes, path)?.some(({ route }) =>
    isValidElement(route.element) && route.element.type === AccountRouteGuard,
  )
  expect(isAccountRoute('/account/saved-stays')).toBe(true)
  expect(isAccountRoute('/saved-stays')).toBe(false)
})

it('exposes the booking guide publicly and redirects the Vietnamese slug alias', () => {
  const matches = matchRoutes(captured.routes, '/booking-guide')!
  expect(matches.at(-1)?.route.path).toBe('booking-guide')
  expect(matches.some(({ route }) =>
    isValidElement(route.element) && route.element.type === AccountRouteGuard,
  )).toBe(false)

  const aliasMatches = matchRoutes(captured.routes, '/huong-dan-dat-phong')!
  const aliasElement = aliasMatches.at(-1)?.route.element as ReactElement<{ to: string; replace: boolean }>
  expect(aliasElement.type).toBe(Navigate)
  expect(aliasElement.props.to).toBe('/booking-guide')
  expect(aliasElement.props.replace).toBe(true)
})
