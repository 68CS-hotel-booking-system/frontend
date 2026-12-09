import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { App as AntApp, ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import { DataModeProvider } from '@/shared/lib/data-mode'
import { queryClient } from '@/shared/lib/query-client'
import { PARTNER_THEME_COLORS, SEMANTIC_COLORS } from '@/shared/theme/colors'
import { AppErrorBoundary } from '@/shared/ui/AppErrorBoundary'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        token: {
          colorPrimary: PARTNER_THEME_COLORS.primary,
          colorInfo: SEMANTIC_COLORS.info,
          colorSuccess: SEMANTIC_COLORS.success,
          colorWarning: SEMANTIC_COLORS.warning,
          colorError: SEMANTIC_COLORS.danger,
          colorText: PARTNER_THEME_COLORS.ink,
          colorTextSecondary: PARTNER_THEME_COLORS.inkSecondary,
          colorBgLayout: PARTNER_THEME_COLORS.canvas,
          colorBgContainer: PARTNER_THEME_COLORS.surface,
          colorBorder: PARTNER_THEME_COLORS.border,
          borderRadius: 8,
          borderRadiusLG: 16,
          controlHeight: 40,
          fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
        },
        components: {
          Button: {
            fontWeight: 600,
            borderRadius: 9999,
          },
          Card: {
            borderRadiusLG: 16,
            colorBorderSecondary: PARTNER_THEME_COLORS.border,
          },
          Tabs: {
            inkBarColor: PARTNER_THEME_COLORS.primary,
            itemSelectedColor: PARTNER_THEME_COLORS.primary,
            itemHoverColor: PARTNER_THEME_COLORS.primaryHover,
          },
          Table: {
            headerBg: PARTNER_THEME_COLORS.surfaceSoft,
            headerColor: PARTNER_THEME_COLORS.ink,
            borderColor: PARTNER_THEME_COLORS.border,
          },
        },
      }}
    >
      <AntApp>
        <AppErrorBoundary>
          <DataModeProvider>
            <QueryClientProvider client={queryClient}>
              {children}
            </QueryClientProvider>
          </DataModeProvider>
        </AppErrorBoundary>
      </AntApp>
    </ConfigProvider>
  )
}
