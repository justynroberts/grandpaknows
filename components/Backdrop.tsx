// MIT License - Copyright (c) fintonlabs.com

/**
 * The slowly drifting light behind every glass surface, moved by CSS only
 * (see `.gk-backdrop` in globals.css). Settings > Appearance picks which layer
 * shows through `data-backdrop` on <html>: soft glows, aurora curtains, or
 * nothing. Both stand still for reduced motion or the "Calm" setting.
 */
export function Backdrop() {
  return (
    <div className="gk-backdrop" aria-hidden="true">
      <span className="gk-glow gk-glow-1" />
      <span className="gk-glow gk-glow-2" />
      <span className="gk-glow gk-glow-3" />
      <span className="gk-glow gk-glow-4" />
      <span className="gk-aurora">
        <span className="gk-band gk-band-1" />
        <span className="gk-band gk-band-2" />
        <span className="gk-band gk-band-3" />
      </span>
      <span className="gk-grain" />
    </div>
  )
}
