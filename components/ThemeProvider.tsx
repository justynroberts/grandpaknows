'use client'

import { useEffect } from 'react'
import { applyTheme } from '@/lib/themes'

export { themeScript } from '@/lib/themes'

/**
 * Applies the saved palette, mode, motion and font (see lib/themes.ts), and
 * follows the system appearance while the mode is "system". The inline
 * themeScript has already done this once before first paint.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applyTheme()

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = () => applyTheme()
    media.addEventListener?.('change', onSystemChange)

    // Another tab changed the theme.
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || ['palette', 'mode', 'motion', 'font', 'theme', 'look'].includes(e.key)) applyTheme()
    }
    window.addEventListener('storage', onStorage)

    return () => {
      media.removeEventListener?.('change', onSystemChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return <>{children}</>
}
