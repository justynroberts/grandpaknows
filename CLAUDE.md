# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

Grandpa Knows is a self-hosted knowledge base with a block editor: Next.js 15 (App Router), TipTap, SQLite through Drizzle. It was previously called Scrivenry. The product and design spec is the source of truth for the rename and the glass redesign.

## Commands

```bash
npm install
npm run db:init        # first run
npm run dev            # http://localhost:3847
npm run build
npm test
npm run typecheck      # must stay at zero errors, tests included
scripts/smoke-test.sh  # end-to-end checks; needs a fresh running instance (see README)
npm run db:generate    # create a migration after changing lib/db/schema.ts
npm run db:migrate
npm run electron:dev   # desktop app
```

`JWT_SECRET` must be set (see `.env.example`).

## Layout

```
app/(auth)/            login, register
app/(workspace)/       the signed-in app: pages, settings, trash, admin
app/api/               internal API (session cookie)
app/api/v1/            REST API (Bearer gk_sk_... keys)
components/editor/     TipTap editor, slash menu, 24 block extensions
components/ui/         Radix-based primitives
lib/db/schema.ts       the only schema file
lib/db/tenancy.ts      workspace ownership checks; use these in every route
lib/auth.ts            sessions, bcrypt, CSRF
mcp-server/            standalone MCP server over the REST API
electron/              desktop wrapper
public/brand/          logo assets
```

## Rules

- Port is 3847 everywhere.
- Every route that touches pages, tags, shares or exports must check workspace ownership through `lib/db/tenancy.ts`.
- Never log request headers, cookies, request bodies or AI settings.
- Server components query the database directly, so they need the same ownership checks as API routes. Never use `findFirst()` without a user filter.
- Any server-side fetch to a user-supplied URL must go through an allowlist (see `lib/ai/endpoint.ts`).
- URLs stored in page content are untrusted. Use `lib/safe-url.ts` before putting one in an `href`.
- New API key routes use `validateApiKey` from `lib/api-key.ts`. Do not copy it into the route.
- Every v1 handler that writes must refuse read-only keys (`auth.canWrite`).
- AI provider keys live in `ai_keys`, encrypted (`lib/ai/keys.ts`). Never return one to the client or keep one in browser storage.
- User code runs only in a sandboxed iframe (`lib/python-sandbox.ts`, `JavaScriptBlock.tsx`). Never evaluate it in the page.
- Fonts come from the `@fontsource-variable` packages. No font or script CDN in the app shell.
- Layout must work at 390px. Under 768px the sidebar is a drawer.
- The editor must never lose writing: unsaved content goes to a local draft and is retried until saved (`page-editor.tsx`). Do not replace editor content while `pendingContentRef` is set.
- Validate page input with `lib/page-input.ts` in every route that writes a page.
- Never send page bodies with the sidebar payload. Search goes through `lib/search.ts`.
- When a route or server component gains access to pages, add a check for it to `scripts/smoke-test.sh`.
- No hard-coded base path. Use `apiFetch` from `lib/api-client.ts`, which reads `NEXT_PUBLIC_BASE_PATH`.
- SQLite runs in WAL mode. Deployments mount the data directory, not a single file.
- Page content is TipTap JSON. Invalid escape sequences in stored JSON cause 500s on page load, so validate before writing content directly to the database.
- Do not add host names, server paths or credentials to any file in this repo.

## Design direction

Glass over a drifting backdrop, eight palettes each in light and dark (`lib/themes.ts` is the only theme source; amber is the default). Fonts: Literata (brand and reading), Golos Text (interface), Azeret Mono (data and code), bundled. Icons: Solar, linear weight, imported only through `components/icons.ts`. Use the translucent tokens and `.glass` for new chrome; respect `data-motion="calm"` and reduced motion for anything animated. See DESIGN.md.
