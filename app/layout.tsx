import type { Metadata } from 'next'
// Fonts are bundled with the app. Nothing is requested from a font CDN at
// build time or in the browser.
import '@fontsource-variable/golos-text'
import '@fontsource-variable/literata'
import '@fontsource-variable/azeret-mono'
// The other faces offered in Settings > Appearance. A face downloads only when it is used.
import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/familjen-grotesk'
import '@fontsource-variable/gantari'
import '@fontsource-variable/geologica'
import '@fontsource-variable/atkinson-hyperlegible-next'
import '@fontsource-variable/petrona'
import '@fontsource-variable/brygada-1918'
import '@fontsource-variable/piazzolla'
import '@fontsource-variable/besley'
import '@fontsource-variable/martian-mono'
import '@fontsource-variable/red-hat-mono'
import '@fontsource-variable/spline-sans-mono'
import './globals.css'
import { Providers } from '@/components/providers'
import { ThemeProvider, themeScript } from '@/components/ThemeProvider'
import { Backdrop } from '@/components/Backdrop'
import { themeCss } from '@/lib/themes'

export const metadata: Metadata = {
  title: 'Grandpa Knows',
  description: 'Put it somewhere safe. Grandpa knows where. A self-hosted knowledge base with a block editor.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-palette="amber" data-mode="dark" data-motion="full" className="dark" suppressHydrationWarning>
      <head>
        {/* Palette tokens come from lib/themes.ts; the script applies the saved choice before paint. */}
        <style id="gk-themes" dangerouslySetInnerHTML={{ __html: themeCss() }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        <Backdrop />
        <Providers>
          <ThemeProvider>
            {children}
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  )
}
