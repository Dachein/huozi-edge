# huozi-edge

Self-hosted Markdown & HTML publishing on the edge. Zero database, just KV.

Deploy to **Cloudflare Workers** or **Tencent EdgeOne** — publish pages via API, view them on the web.

## Features

- **Markdown & HTML** publishing with one API call
- **Versioning** — every publish creates a new version (v1, v2, v3...)
- **Access tokens** — password-protect individual pages
- **Zero database** — everything stored in KV
- **API-compatible** with [huozi.app](https://huozi.app) — same MCP server & skills work
- **Edge-native** — deploys in seconds, runs globally

## Quick Start (Cloudflare Workers)

### 1. Clone & install

```bash
git clone https://github.com/user/huozi.git
cd huozi/packages/huozi-edge
npm install
```

### 2. Create KV namespace

```bash
npx wrangler kv namespace create HUOZI_KV
```

Copy the `id` into `wrangler.toml`.

### 3. Set API key

```bash
npx wrangler secret put API_KEY
# Enter your key, e.g.: hz_mysecretkey123
```

### 4. Configure

Edit `wrangler.toml`:

```toml
[vars]
NAMESPACE = "yourname"
SITE_URL = "https://huozi-edge.yourname.workers.dev"
```

### 5. Deploy

```bash
npx wrangler deploy
```

Done! Your pages will be at `https://huozi-edge.yourname.workers.dev/yourname/slug`.

## Quick Start (Tencent EdgeOne)

1. Build the EdgeOne bundle
2. Upload `src/platforms/edgeone/worker.ts` as an Edge Function
3. Create a KV namespace in EdgeOne console
4. Set environment variables: `NAMESPACE`, `API_KEY`, `SITE_URL`, `KV_NAMESPACE`

## API

All endpoints require `Authorization: Bearer <your_api_key>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/pages` | Publish or update a page |
| GET | `/api/v1/pages` | List all pages |
| GET | `/api/v1/pages/:slug` | Get a page |
| PUT | `/api/v1/pages/:slug` | Update a page |
| DELETE | `/api/v1/pages/:slug` | Delete a page |
| GET | `/api/v1/pages/:slug/versions` | List versions |
| PUT | `/api/v1/pages/:slug/token` | Manage access token |

### Publish example

```bash
curl -X POST https://your.workers.dev/api/v1/pages \
  -H "Authorization: Bearer hz_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Hello World",
    "content": "# Hello\n\nMy first page."
  }'
```

### With access token

```bash
curl -X POST https://your.workers.dev/api/v1/pages \
  -H "Authorization: Bearer hz_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Secret Page",
    "content": "# Secret\n\nProtected content.",
    "access_token": "random"
  }'
# Returns: { "access_token": "abc123", "url": "..." }
```

## Public URLs

| URL | Shows |
|-----|-------|
| `/{namespace}` | Page index |
| `/{namespace}/{slug}` | Latest version |
| `/{namespace}/{slug}/v1` | Specific version |

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `NAMESPACE` | Your workspace name (part of URL) | `default` |
| `API_KEY` | Bearer token for API access | `hz_change_me` |
| `SITE_URL` | Full URL of your deployment | — |

## Compatibility

huozi-edge is API-compatible with [huozi.app](https://huozi.app). You can use:

- **MCP Server**: `claude mcp add huozi -- npx -y huozi-mcp-server` (set `HUOZI_BASE_URL` to your instance)
- **OpenClaw skill**: `npx clawhub install huozi`
- **Any HTTP client**: same endpoints, same payloads

## License

MIT
