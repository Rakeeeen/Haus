import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/app/App'
import { UpdateNotice } from '@/app/UpdateNotice'
import { DesktopSignIn } from '@/features/auth/DesktopSignIn'
import { DesktopSignedIn } from '@/features/auth/DesktopSignedIn'
import { desktopSignInRequest, googleReturn, signedInNotice } from '@/domain/desktopSignIn'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { catchCrashes } from '@/app/catchCrashes'
import { CustomCursor } from '@/ui/CustomCursor'
import { applyStoredTheme } from '@/lib/theme'
import { applyStoredLang } from '@/lib/lang'
import { applyPerformance } from '@/lib/performanceMode'
import { followOtherWindows } from '@/lib/otherWindows'
import { holdForFonts } from '@/lib/holdForFonts'

catchCrashes()
// Before the first paint, so a refresh on any page keeps the theme (only Home used to apply it).
applyStoredTheme()
applyStoredLang()
applyPerformance()
// A setting changed in another window reaches this one.
followOtherWindows()
// Show the page once its fonts are in, so the titles are not redrawn when they arrive (see lib/holdForFonts.ts).
holdForFonts()

// Opened by the Mac app to sign in through this browser (or Google coming back from it): only that page, not Haus itself.
const returned = googleReturn(window.location.hash)
const desktopSignIn = returned?.request ?? desktopSignInRequest(window.location.search)

const signedIn = signedInNotice(window.location.search)
const screen = signedIn ? <DesktopSignedIn {...signedIn} />
  : desktopSignIn ? <DesktopSignIn request={desktopSignIn} answer={returned?.answer} />
    : <><App /><UpdateNotice /></>

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      {screen}
    </ErrorBoundary>
    {/* Once, beside everything: the crash screen and the sign-in page wear it too. */}
    <CustomCursor />
  </React.StrictMode>,
)
