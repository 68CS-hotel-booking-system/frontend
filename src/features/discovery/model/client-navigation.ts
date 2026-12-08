export const clientNavigation = [
  { to: '/', label: 'Chỗ ở' },
  { to: '/experiences', label: 'Trải nghiệm' },
  { to: '/services', label: 'Dịch vụ' },
  { to: '/booking-guide', label: 'Hướng dẫn' },
] as const

export function isStaySection(pathname: string) {
  return pathname === '/' || pathname === '/explore' || pathname.startsWith('/stays/')
}
