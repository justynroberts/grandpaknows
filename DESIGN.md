# Design

Direction: glass over a slowly drifting field of light, with eight palettes that each come in light and dark. Amber is the default palette and stays the brand colour.

- **Typefaces:** Literata (brand and reading voice), Golos Text (interface), Azeret Mono (data and code). Bundled, no CDN.
- **Icons:** Solar, linear weight, imported only through `components/icons.ts`.
- **Themes:** `lib/themes.ts` is the only source. It holds eight palettes (Amber, Aurora, Harbour, Sage, Plum, Rose, Ember, Graphite), each with light and dark tones, and generates the CSS variables inlined in `app/layout.tsx`. `<html>` carries `data-palette`, `data-mode` and `data-motion`. The old 12 theme names are mapped onto palettes when a saved choice is read.
- **Recognisable idea:** the light behind the glass. Four soft glows in the palette's colours drift behind everything (`components/Backdrop.tsx`), so the app looks slightly different every time you look at it.
- **Glass:** surface tokens are translucent (`--card-a`, `--popover-a` and so on). `.glass` and any `bg-popover` add the backdrop blur, a lit top edge and a soft lift. The workspace is two glass panes (sidebar and stage) with a 12px gap on desktop; under 768px the sidebar is a drawer.
- **Page headers:** eight animated covers drawn from the palette (Mesh, Silk, Tide, Bloom, Prism, Halo, Ribbon, Dusk), so a header changes colour with the theme. The older fixed-colour covers remain.
- **Motion:** drifting backdrop, a short rise when a screen opens, a circular sweep from the pointer when the theme or mode changes (View Transitions), and a pointer light on settings tiles. Settings > Appearance > Motion "Calm" pauses the backdrop and headers. `prefers-reduced-motion` stops everything regardless.
