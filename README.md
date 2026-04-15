# huozi-edge

Self-hosted Markdown & HTML publishing on the edge. Zero database, just KV.

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Dachein/huozi-edge)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Dachein/huozi-edge&env=NAMESPACE,API_KEY,SITE_URL&envDescription=NAMESPACE%3D%20your%20workspace%20name%2C%20API_KEY%3D%20your%20bearer%20token%2C%20SITE_URL%3D%20your%20deployment%20URL&stores=[{"type":"kv"}])

## Features

- **Markdown & HTML** publishing with one API call
- **Versioning** — every publish creates a new version (v1, v2, v3...)
- **Access tokens** — password-protect individual pages
- **Zero database** — everything stored in KV
- **API-compatible** with [huozi.app](https://huozi.app) — same MCP server & skills work
- **Edge-native** — deploys in seconds, runs globally
- **3 platforms** — Cloudflare Workers, Vercel, Tencent EdgeOne

## Deploy

### Option 1: Cloudflare Workers (recommended)

Click the button above, or manually:

```bash
git clone https://github.com/Dachein/huozi-edge.git
cd huozi-edge
npm install

# Create KV namespace
npx wrangler kv namespace create HUOZI_KV
# Copy the id into wrangler.toml

# Set config
# Edit wrangler.toml: NAMESPACE, SITE_URL
npx wrangler secret put API_KEY

# Deploy
npx wrangler deploy
```

### Option 2: Vercel

Click the "Deploy with Vercel" button above, or manually:

```bash
git clone https://github.com/Dachein/huozi-edge.git
cd huozi-edge
npm install
npm install @vercel/kv

# Set environment variables in Vercel dashboard or .env:
# NAMESPACE=yourname
# API_KEY=hz_your_secret_key
# SITE_URL=https://your-project.vercel.app

# Create a KV store in Vercel dashboard → Storage → KV

vercel deploy
```

### Option 3: Tencent EdgeOne

1. Build the project
2. Upload `src/platforms/edgeone/worker.ts` as an Edge Function
3. Create a KV namespace in EdgeOne console
4. Set environment variables: `NAMESPACE`, `API_KEY`, `SITE_URL`, `KV_NAMESPACE`

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `NAMESPACE` | Your workspace name (part of URL) | `default` |
| `API_KEY` | Bearer token for API access | `hz_change_me` |
| `SITE_URL` | Full URL of your deployment | — |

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

### Publish

```bash
curl -X POST https://your.domain/api/v1/pages \
  -H "Authorization: Bearer hz_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Hello World",
    "content": "# Hello\n\nMy first page."
  }'
```

### Publish with access token

```bash
curl -X POST https://your.domain/api/v1/pages \
  -H "Authorization: Bearer hz_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Secret",
    "content": "# Private\n\nProtected content.",
    "access_token": "random"
  }'
```

### Publish HTML

```bash
curl -X POST https://your.domain/api/v1/pages \
  -H "Authorization: Bearer hz_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Landing Page",
    "content_type": "html",
    "content": "<style>body{font-family:sans-serif;max-width:680px;margin:0 auto;padding:2rem}</style><h1>Welcome</h1>"
  }'
```

## Public URLs

| URL | Shows |
|-----|-------|
| `/{namespace}` | Page index |
| `/{namespace}/{slug}` | Latest version |
| `/{namespace}/{slug}/v1` | Specific version |

## Architecture

```
src/
├── handler.ts              # Request router (platform-agnostic)
├── store.ts                # KV storage operations
├── auth.ts                 # API key + token utilities
├── kv/
│   ├── interface.ts        # KV abstraction
│   ├── cloudflare.ts       # Cloudflare Workers KV
│   ├── vercel.ts           # Vercel KV (Upstash Redis)
│   └── edgeone.ts          # Tencent EdgeOne KV
├── render/
│   └── markdown.ts         # Lightweight Markdown renderer
├── api/
│   └── pages.ts            # API handlers
└── platforms/
    ├── cloudflare/worker.ts
    ├── vercel/route.ts
    └── edgeone/worker.ts
```

All business logic is platform-agnostic. Platform code only handles initialization.

## Compatibility

huozi-edge is API-compatible with [huozi.app](https://huozi.app). You can use:

- **MCP Server**: `claude mcp add huozi -- npx -y huozi-mcp-server` (set `HUOZI_BASE_URL`)
- **OpenClaw skill**: `npx clawhub install huozi`
- **Any HTTP client**: same endpoints, same payloads

## License

MIT
