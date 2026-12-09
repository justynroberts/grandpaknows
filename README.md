<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/lockup-dark.svg">
    <img src="public/brand/lockup-light.svg" alt="Grandpa Knows" height="56">
  </picture>
</p>

**Put it somewhere safe. Grandpa knows where.**

Grandpa Knows is a self-hosted knowledge base with a block editor. Your pages live in one SQLite file on a machine you control. No cloud account, no subscription, no tracking.

It was previously called Scrivenry.

## What it does

- **Block editor.** Type `/` for headings, lists, tables, callouts, toggles, columns, code, charts, Mermaid diagrams, kanban boards, calendars, timelines and more.
- **Nested pages** to any depth, with drag to reorder, tags, favourites and trash.
- **Search that reads the page.** `Cmd+K` finds words in titles and body text and shows the matching line.
- **Writing is never lost quietly.** Unsaved changes are kept in the browser and retried until the server has them; if a save fails you are told, and a draft left behind by a closed tab is offered back.
- **Runnable code blocks** for JavaScript and Python (Python runs in the browser through Pyodide).
- **AI writing help** with your own Anthropic, OpenAI or Ollama setup. Optional.
- **Sharing** by public link, and export to Markdown or HTML.
- **REST API and MCP server** so scripts and AI clients can read and write pages.
- **Admin panel** with user management and an audit log.

## Run it

You need a `JWT_SECRET`. The app refuses to start without one.

```bash
openssl rand -base64 32
```

### Docker

```bash
git clone https://github.com/justynroberts/grandpaknows.git
cd grandpaknows
echo "JWT_SECRET=<paste the value>" > .env
docker compose up -d --build
```

Open http://localhost:3847 and register the first account. It becomes the admin, and registration then closes. Add more people from the admin panel, or set `ALLOW_REGISTRATION=true`. Data is kept in `./data`.

Mount the whole data directory, never a single file. SQLite keeps `-wal` and `-shm` files beside the database, and they have to persist too.

### From source

```bash
npm install
cp .env.example .env    # then set JWT_SECRET and DATABASE_URL="file:./data/grandpa.db"
npm run db:init
npm run dev             # http://localhost:3847
```

### Desktop app

```bash
npm run electron:build:mac     # or :win, :linux
```

Built apps land in `dist-electron/`. There are no prebuilt downloads yet.

## Configuration

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `JWT_SECRET` | Yes | none | Signs the session token. At least 32 characters |
| `DATABASE_URL` | No | `file:./data/grandpa.db` | SQLite path |
| `AUTH_SECURE_COOKIES` | No | `true` | Set `false` only for plain-HTTP local use |
| `CSRF_SECRET` | No | falls back to `JWT_SECRET` | Signs CSRF tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | No | none | Creates the first admin on startup when both are set |
| `NEXT_PUBLIC_BASE_PATH` | No | empty | Serve under a sub-path. Set at build time |
| `ALLOW_REGISTRATION` | No | `false` | Registration closes once the first account exists. Set `true` to keep it open |
| `AI_ALLOWED_ENDPOINTS` | No | empty | Extra AI endpoints the server may call, comma separated |
| `AI_KEY_SECRET` | No | falls back to `JWT_SECRET` | Encrypts saved AI provider keys. Changing it means re-entering those keys |

### Behind a reverse proxy

Grandpa Knows expects to sit behind a proxy that terminates TLS, such as Traefik on Coolify.

- Do not publish port 3847 to the internet. Let the proxy reach it over the internal network. Rate limiting trusts the `X-Forwarded-For` header the proxy sets.
- The proxy must pass the original `Host` (or `X-Forwarded-Host`). Requests that change data are refused unless their `Origin` matches it.
- Leave `AUTH_SECURE_COOKIES` at `true`.
- The container runs as the unprivileged `node` user (uid 1000). A bind-mounted data directory must be writable by that uid; a named volume needs nothing.
- For a sub-path, see `docker-compose.traefik.yml`.

## Keyboard

| Action | Keys |
|--------|------|
| Insert a block | `/` |
| Search | `Cmd+K` |
| Shortcuts | `Cmd+/` |
| Zen mode | `Cmd+.` |

## API and MCP

Create a key under Settings, API keys (read and write, or read only), then:

```bash
curl -H "Authorization: Bearer gk_sk_..." http://localhost:3847/api/v1/pages
```

The full reference is in [docs/API.md](docs/API.md). The MCP server lives in `mcp-server/` and is configured with `GRANDPA_URL` and `GRANDPA_API_KEY`.

## What leaves your machine

Nothing, unless you use one of these:

- **AI features** send your prompt and the selected text to the provider you configured. Provider keys are stored encrypted on your server.
- **Python blocks** download Pyodide from `cdn.jsdelivr.net` the first time one runs, inside a sandboxed frame.
- **Bookmark and video blocks** load the sites you embed.

## Coming from Scrivenry

On first start, `data/scrivenry.db` is renamed to `data/grandpa.db` automatically. Existing API keys keep working. MCP tools are now named `grandpa_*`, and the old `SCRIVENRY_URL` and `SCRIVENRY_API_KEY` variables are still read for one release.

## Checking a deployment

```bash
npm run typecheck      # the whole project, tests included
npm test               # unit tests
scripts/smoke-test.sh  # end-to-end checks against a fresh running instance
```

The smoke test signs up two users and confirms that neither can reach the other's pages by any route, that API keys, AI routes and search behave, and that bad input is refused. It needs a fresh instance started with `ALLOW_REGISTRATION=true` and `AUTH_SECURE_COOKIES=false`. Do not run it against real data. CI runs all three on every push.

## Security

See [SECURITY.md](SECURITY.md) for how to report a problem.

## License

MIT. See [LICENSE](LICENSE).
