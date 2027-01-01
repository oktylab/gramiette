import type { Metadata, Viewport } from 'next'
import type { ReactElement, ReactNode } from 'react'
import { PhoneLogStart } from '@/frontend/components/phone/PhoneLogStart'
import { ShellBootGate } from '@/frontend/features/shell/components/boot/ShellBootGate'
import { ShellDisplayBoot } from '@/frontend/features/shell/components/boot/ShellDisplayBoot'
import { APP } from '@/shared/config/system/app'
import { bootScript, bootCss, bootMarkup } from '@/frontend/services/startBootMarkup'
import { LOOK_SCREEN } from '@/frontend/config/look/look'
import '@/frontend/styles/globals.css'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const metadata: Metadata = {
  applicationName: APP.name,
  title: APP.name,
  description: 'Food and body-weight diary. Everything stays on your phone.',
  icons: '/icons/favicon.png',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: Object.entries(LOOK_SCREEN).map(([scheme, { ground }]) => ({
    media: `(prefers-color-scheme: ${scheme})`,
    color: ground,
  })),
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default function RootLayout({ children }: { children: ReactNode }): ReactElement {
  return (
    <html suppressHydrationWarning lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript() }} />
        <style dangerouslySetInnerHTML={{ __html: bootCss() }} />
      </head>
      <body>
        <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: bootMarkup() }} />
        <PhoneLogStart />
        {children}
        <ShellDisplayBoot />
        <ShellBootGate />
      </body>
    </html>
  )
}
