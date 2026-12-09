/**
 * Runs Python (Pyodide) inside a sandboxed iframe instead of the page itself.
 *
 * The iframe has `sandbox="allow-scripts"` and no `allow-same-origin`, so the
 * code gets an opaque origin: it cannot read this app's cookies, storage or
 * DOM, and its requests to this app carry no session. That matters because a
 * page can be shared, and whoever presses Run is running the author's code.
 */
const PYODIDE_BASE = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/'

export type PythonStatus = 'loading' | 'installing' | 'running'

export interface PythonResult {
  output: string
  error: string | null
}

type Pending = {
  resolve: (result: PythonResult) => void
  onStatus?: (status: PythonStatus, detail?: string) => void
}

let frame: HTMLIFrameElement | null = null
let nextId = 1
const pending = new Map<number, Pending>()

const SANDBOX_DOCUMENT = `<!doctype html><html><head><meta charset="utf-8">
<script src="${PYODIDE_BASE}pyodide.js"><\/script>
<script>
let ready = null
const installed = new Set()
function runtime() {
  if (!ready) ready = loadPyodide({ indexURL: '${PYODIDE_BASE}' })
  return ready
}
addEventListener('message', async (event) => {
  const { id, code, packages } = event.data || {}
  if (typeof id !== 'number') return
  const reply = (message) => parent.postMessage({ source: 'python-sandbox', id, ...message }, '*')
  const lines = []
  try {
    reply({ type: 'status', status: 'loading' })
    const py = await runtime()
    const wanted = (packages || []).filter((name) => !installed.has(name))
    if (wanted.length) {
      reply({ type: 'status', status: 'installing', detail: wanted.join(', ') })
      await py.loadPackage('micropip')
      const micropip = py.pyimport('micropip')
      for (const name of wanted) {
        await micropip.install(name)
        installed.add(name)
      }
    }
    reply({ type: 'status', status: 'running' })
    py.setStdout({ batched: (text) => lines.push(text + '\\n') })
    py.setStderr({ batched: (text) => lines.push('[stderr] ' + text + '\\n') })
    const result = await py.runPythonAsync(code)
    let output = lines.join('')
    if (result !== undefined && result !== null) {
      output += (output ? '\\n' : '') + '=> ' + String(result)
    }
    reply({ type: 'done', output, error: null })
  } catch (err) {
    reply({ type: 'done', output: lines.join(''), error: err && err.message ? err.message : String(err) })
  }
})
<\/script></head><body></body></html>`

function ensureFrame(): HTMLIFrameElement {
  if (frame && document.body.contains(frame)) return frame

  frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.setAttribute('aria-hidden', 'true')
  frame.setAttribute('title', 'Python sandbox')
  frame.style.display = 'none'
  frame.srcdoc = SANDBOX_DOCUMENT
  document.body.appendChild(frame)

  window.addEventListener('message', (event) => {
    // Only accept messages from our own sandbox frame.
    if (!frame || event.source !== frame.contentWindow) return
    const data = event.data
    if (!data || data.source !== 'python-sandbox') return
    const entry = pending.get(data.id)
    if (!entry) return
    if (data.type === 'status') {
      entry.onStatus?.(data.status, data.detail)
    } else if (data.type === 'done') {
      pending.delete(data.id)
      entry.resolve({ output: String(data.output || ''), error: data.error ? String(data.error) : null })
    }
  })

  return frame
}

/** Package names as micropip accepts them. Anything else is dropped. */
export function parsePackageList(input: string): string[] {
  return input
    .split(/[,\s]+/)
    .map((name) => name.trim())
    .filter((name) => /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(name))
}

export function runPythonSandboxed(
  code: string,
  packages: string[],
  onStatus?: (status: PythonStatus, detail?: string) => void
): Promise<PythonResult> {
  const target = ensureFrame()
  const id = nextId++

  return new Promise((resolve) => {
    pending.set(id, { resolve, onStatus })
    const send = () => target.contentWindow?.postMessage({ id, code, packages }, '*')
    // The frame's listener exists once its document has loaded.
    if (target.dataset.ready === 'true') {
      send()
    } else {
      target.addEventListener('load', () => {
        target.dataset.ready = 'true'
        send()
      }, { once: true })
    }
  })
}
