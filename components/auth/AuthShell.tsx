// MIT License - Copyright (c) fintonlabs.com
'use client'

import { Info } from '@/components/icons'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { apiUrl } from '@/lib/api-client'

/**
 * Shared frame for the sign-in and register screens: the brand lockup on a
 * glass panel over a quiet paper backdrop. Styles live under `.gk-auth` in
 * globals.css, which also remaps the form tokens to the brand amber so the
 * stock Button and Input pick it up here without changing the rest of the app.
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
      <div className="gk-auth-backdrop" aria-hidden="true">
        <span className="gk-auth-disc gk-auth-disc-a" />
        <span className="gk-auth-disc gk-auth-disc-b" />
        <span className="gk-auth-disc gk-auth-disc-c" />
      </div>

      <main className="gk-auth-panel">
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

      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className="gk-auth-about" aria-label="About this app">
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Grandpa Knows</DialogTitle>
            <DialogDescription>
              A self-hosted knowledge base. Made by{' '}
              <a
                href="https://fintonlabs.com"
                target="_blank"
                rel="noopener"
                className="underline underline-offset-2 text-foreground"
              >
                FintonLabs
              </a>
              .
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  )
}
