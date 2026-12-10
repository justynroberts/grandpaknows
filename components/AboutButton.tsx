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
import { cn } from '@/lib/utils'

/** The "Made by FintonLabs" credit, reachable from every screen. */
export function AboutButton({ className }: { className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={cn('gk-about', className)} aria-label="About this app">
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
  )
}
