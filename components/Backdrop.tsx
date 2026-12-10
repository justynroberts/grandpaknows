// MIT License - Copyright (c) fintonlabs.com

/**
 * The slowly drifting light behind every glass surface. Four soft glows in
 * the palette's colours, moved by CSS only (see `.gk-backdrop` in
 * globals.css). They stand still for reduced motion or the "Calm" setting.
 */
export function Backdrop() {
  return (
    <div className="gk-backdrop" aria-hidden="true">
      <span className="gk-glow gk-glow-1" />
      <span className="gk-glow gk-glow-2" />
      <span className="gk-glow gk-glow-3" />
      <span className="gk-glow gk-glow-4" />
      <span className="gk-grain" />
    </div>
  )
}
