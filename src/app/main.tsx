import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/app/App'
import { UpdateNotice } from '@/app/UpdateNotice'
import { DesktopSignIn } from '@/features/auth/DesktopSignIn'
import { desktopSignInRequest } from '@/domain/desktopSignIn'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { CustomCursor } from '@/ui/CustomCursor'
import { applyStoredTheme } from '@/lib/theme'
import { applyStoredLang } from '@/lib/lang'
import { applyPerformance } from '@/lib/performanceMode'
import { holdForFonts } from '@/lib/holdForFonts'

// Before the first paint, so a refresh on any page keeps the theme (only Home used to apply it).
applyStoredTheme()
applyStoredLang()
applyPerformance()
// Show the page once its fonts are in, so the titles are not redrawn when they arrive (see lib/holdForFonts.ts).
holdForFonts()

// Opened by the Mac app to sign in through this browser: only that page, not Haus itself.
const desktopSignIn = desktopSignInRequest(window.location.search)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      {desktopSignIn ? <DesktopSignIn request={desktopSignIn} /> : <><App /><UpdateNotice /></>}
    </ErrorBoundary>
    {/* Once, beside everything: the crash screen and the sign-in page wear it too. */}
    <CustomCursor />
  </React.StrictMode>,
)
