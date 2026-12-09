// Jest stand-in for @solar-icons/react, which ships ES modules only. Every
// named export resolves to a plain <svg> so components render in tests.
const React = require('react')

const cache = {}
module.exports = new Proxy(
  {},
  {
    get(_target, name) {
      if (name === '__esModule') return true
      if (typeof name !== 'string') return undefined
      if (!cache[name]) {
        const Icon = React.forwardRef((props, ref) =>
          React.createElement('svg', { ref, 'data-icon': name, 'aria-hidden': 'true', ...props })
        )
        Icon.displayName = name
        cache[name] = Icon
      }
      return cache[name]
    },
  }
)
