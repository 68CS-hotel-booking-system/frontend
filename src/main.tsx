import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { AppProviders } from './app/providers/AppProviders'
import { env } from './shared/config/env'
import 'antd/dist/reset.css'
import './shared/styles/tailwind.css'
import './shared/styles/fonts.css'
import './shared/styles/tokens.css'
import './shared/styles/global.css'
import './shared/styles/client-home.css'
import './shared/styles/public-booking.css'
import './shared/styles/customer-pages.css'
import './shared/styles/client-figma.css'
import './shared/styles/client-reference.css'
import './shared/styles/payment-pending.css'
import './shared/styles/stayhub-client.css'

document.title = env.appName
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    const key = 'stayhub:preload-reloaded'
    if (sessionStorage.getItem(key) !== window.location.href) {
      sessionStorage.setItem(key, window.location.href)
      window.location.reload()
    }
  })
}
const root = document.getElementById('root')
if (!root) throw new Error('Không tìm thấy phần tử root.')

createRoot(root).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
)
