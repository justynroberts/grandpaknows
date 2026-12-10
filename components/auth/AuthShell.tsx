// MIT License - Copyright (c) fintonlabs.com
'use client'

import { AboutButton } from '@/components/AboutButton'
import { apiUrl } from '@/lib/api-client'

/**
 * Shared frame for the sign-in and register screens: the brand lockup on a
 * glass panel over the drifting backdrop. It follows the saved palette and
 * mode like the rest of the app. Styles are `.gk-auth*` in globals.css.
 */
export function AuthShell({
  children,
  footer,
}: {
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <div className="gk-auth">
      <main className="gk-auth-panel gk-rim">
        <h1 className="gk-auth-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="gk-auth-lockup gk-auth-lockup-light" src={apiUrl('/brand/lockup-light.svg')} alt="Grandpa Knows" width={218} height={50} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="gk-auth-lockup gk-auth-lockup-dark" src={apiUrl('/brand/lockup-dark.svg')} alt="Grandpa Knows" width={218} height={50} />
        </h1>
        <p className="gk-auth-tagline">Put it somewhere safe. Grandpa knows where.</p>

        {children}

        <p className="gk-auth-footer">{footer}</p>
      </main>

      <AboutButton className="gk-auth-about" />
    </div>
  )
}
