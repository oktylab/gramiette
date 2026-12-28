import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { BootGate } from '@/components/shell/BootGate'
import { DisplayBoot } from '@/components/shell/DisplayBoot'
import { APP } from '@/config/app'
import { BOOT_CSS, BOOT_MARKUP } from '@/page/app/bootScreen'
import { BOOT_SCRIPT } from '@/page/app/bootScript'
import './globals.css'

// The ground of the page, which a browser also shows around it
const GROUND = { light: '#f4f4f5', dark: '#000000' }

export const metadata: Metadata = {
  applicationName: APP.name,
  title: APP.name,
  description: 'Food, supplement and body-weight diary. Everything stays on your phone.',
  icons: '/icons/favicon.png',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // up to the edges of the phone, also under its bars
  viewportFit: 'cover',
  // a sheet at the bottom rises with the keyboard
  interactiveWidget: 'resizes-content',
  themeColor: Object.entries(GROUND).map(([scheme, color]) => ({ media: `(prefers-color-scheme: ${scheme})`, color })),
}

// Around every page. The script in the head sets theme, text size and motion before anything is drawn, and changes
// <html> by that, which React must not undo. The boot screen covers the page until the engine answers.
export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html suppressHydrationWarning lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <style dangerouslySetInnerHTML={{ __html: BOOT_CSS }} />
      </head>
      <body>
        <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: BOOT_MARKUP }} />
        {children}
        <DisplayBoot />
        <BootGate />
      </body>
    </html>
  )
}
