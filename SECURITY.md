# Security

## Reporting a problem

Please do not open a public issue for a security problem. Email hello@fintonlabs.com with what you found and how to reproduce it. You should get a reply within a few days.

## Supported versions

Only the latest release is supported.

## How it is built

- **Passwords** are hashed with bcrypt (cost 12). Minimum length is 8.
- **Sessions** are an HS256-signed token in an httpOnly, SameSite=Lax, Secure cookie, valid for 7 days. `JWT_SECRET` has no default and the app will not start without it. Deactivating an account or changing its password ends its sessions at once.
- **Cross-site requests.** Every request that changes data must carry an `Origin` that matches the site's host. Login and registration also need a signed CSRF token.
- **Tenancy.** Each workspace belongs to one user. Every API route and every server-rendered page checks ownership; another user's page returns 404.
- **Registration** closes once the first account exists, unless `ALLOW_REGISTRATION=true`. The first account is the admin.
- **Rate limits** on login (per address and per account) and registration, held in memory, which suits a single instance.
- **API keys** are stored as SHA-256 hashes and shown once. A key is read-only or read and write; read-only keys get 403 on every write endpoint. Keys of a deactivated account stop working.
- **AI provider keys** are stored on the server, encrypted with AES-256-GCM, and are never returned to the browser.
- **AI requests** need a signed-in user, and the server only calls the Anthropic and OpenAI APIs, a local Ollama, or origins listed in `AI_ALLOWED_ENDPOINTS`.
- **Rendered content.** Mermaid runs in strict mode, maths input is escaped, JavaScript and Python blocks run in sandboxed iframes with no access to the session, and block URLs are limited to safe schemes.
- **Headers.** Framing is denied, MIME sniffing is off, HSTS is set, and API responses are never cached.
- **Admin-only:** user management, the audit log and database restore.
- **Container** runs as a non-root user.

## Known limits

- There is no Content-Security-Policy for scripts yet. The editor still relies on inline scripts, so this needs a nonce-based policy.
- A stolen session token stays valid until it expires, the password changes or the account is deactivated. There is no per-session revocation list.
- Rate limits are held in memory and trust the `X-Forwarded-For` header, so keep the port unpublished behind your proxy.
- API keys are either read-only or full access. There are no finer scopes.
- `npm audit` reports advisories in `postcss` (bundled inside Next.js, build-time only) and `katex` (pulled in by Mermaid). Both need major upgrades of their parents.
