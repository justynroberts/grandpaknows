# Design

Direction (from the product spec, summarised in CLAUDE.md): glass chrome over a quiet backdrop, solid paper for the writing surface, one amber accent, light and dark only.

- **Typefaces:** Literata (brand and reading voice), Golos Text (interface), Azeret Mono (data and code). Bundled, no CDN.
- **Icons:** Solar, linear weight, imported only through `components/icons.ts`.
- **Accent:** the logo amber, `#9A4410` on light and `#E9A461` on dark. Ink is `#1C1B19`.
- **Recognisable idea:** the translucent amber disc behind the "G" in the mark, reused at room scale behind glass panels.
- **Glass:** translucent panel with a 28px backdrop blur, a lit top edge and tinted (not solid) fields. 10px radius, 1px edges.
- **Motion:** colour and border changes only, about 140ms. `prefers-reduced-motion` is honoured.

## Done so far

- Sign-in and register screens (`components/auth/AuthShell.tsx`, `.gk-auth` in `app/globals.css`). Every dark theme class maps to the dark variant; everything else gets light.

- Fonts and icons across the whole app.

The workspace still uses the old shadcn tokens and the 12 themes.
