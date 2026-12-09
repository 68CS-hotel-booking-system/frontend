import { Suspense, useEffect, useRef, useState } from 'react'
import { ConfigProvider } from 'antd'
import { CLIENT_THEME_COLORS, SEMANTIC_COLORS } from '@/shared/theme/colors'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import {
  ClientHomeProvider,
  useClientHomeContext,
  ClientSvgSprite,
  ClientSiteHeader,
  ClientMobileMenu,
  ClientSiteFooter,
  ClientToast,
} from '@/features/discovery'
import { AuthModal } from '@/features/auth'
import { PageLoading } from '@/shared/ui/PageLoading'

function ClientHomeLayout() {
  const { pathname, hash } = useLocation()
  const previousPath = useRef(pathname)
  const navigationType = useNavigationType()
  const isHotelDetail = pathname.startsWith('/stays/')
  useEffect(() => {
    const changed = previousPath.current !== pathname
    previousPath.current = pathname
    if (!changed || hash || navigationType === 'POP') return
    const frame = requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash, navigationType])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const {
    savedIds,
    toastMessage,
    showToast,
    authModalState,
    openAuthModal,
    closeAuthModal,
  } = useClientHomeContext()

  const previousModalPath = useRef(pathname)
  useEffect(() => {
    if (previousModalPath.current === pathname) return
    previousModalPath.current = pathname
    closeAuthModal()
  }, [pathname, closeAuthModal])

  return (
    <ConfigProvider theme={{
      token: {
        colorPrimary: CLIENT_THEME_COLORS.primary,
        colorInfo: SEMANTIC_COLORS.info,
        colorSuccess: SEMANTIC_COLORS.success,
        colorWarning: SEMANTIC_COLORS.warning,
        colorError: SEMANTIC_COLORS.danger,
        colorText: CLIENT_THEME_COLORS.ink,
        colorTextSecondary: CLIENT_THEME_COLORS.meta,
        colorBorder: CLIENT_THEME_COLORS.border,
        colorBgLayout: CLIENT_THEME_COLORS.canvas,
        fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
        borderRadius: 12,
        controlHeight: 44,
      },
      components: {
        Table: {
          headerBg: CLIENT_THEME_COLORS.surfaceSoft,
          headerColor: CLIENT_THEME_COLORS.ink,
          borderColor: CLIENT_THEME_COLORS.borderSoft,
          cellPaddingBlock: 18,
        },
      },
    }}>
    <div className={`client-theme ref-theme stayhub-client min-h-screen flex flex-col${isHotelDetail ? ' hotel-detail-theme' : ''}`}>
      <ClientSvgSprite />
      <a className="skip-link" href="#main">
        Đến nội dung chính
      </a>

      <ClientSiteHeader
        savedCount={savedIds.size}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        isMobileMenuOpen={mobileMenuOpen}
        onOpenAuthModal={(mode) => openAuthModal(mode)}
      />

      <ClientMobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onOpenAuthModal={(mode) => openAuthModal(mode)}
      />

      <main id="main" tabIndex={-1} className="flex-1 w-full">
        <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
      </main>

      <ClientSiteFooter />
      <ClientToast message={toastMessage} />

      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        onClose={closeAuthModal}
        onSuccess={() => {
          showToast('Đăng nhập thành công! Chào mừng bạn trở lại.')
        }}
      />
    </div>
    </ConfigProvider>
  )
}

export function AppLayout() {
  return (
    <ClientHomeProvider>
      <ClientHomeLayout />
    </ClientHomeProvider>
  )
}
