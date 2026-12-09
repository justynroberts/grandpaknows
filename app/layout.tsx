import type { Metadata } from 'next'
// Fonts are bundled with the app. Nothing is requested from a font CDN at
// build time or in the browser.
import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/literata'
import '@fontsource-variable/spline-sans-mono'
import './globals.css'
import { Providers } from '@/components/providers'
import { ThemeProvider, themeScript } from '@/components/ThemeProvider'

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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        <Providers>
          <ThemeProvider>
            {children}
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  )
}
