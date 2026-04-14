# Contributing to huozi-edge

Thanks for your interest in contributing! Here's how to get started.

## Development Setup

```bash
git clone https://github.com/user/huozi.git
cd huozi/packages/huozi-edge
npm install
```

### Local development (Cloudflare Workers)

1. Create a KV namespace for testing:
   ```bash
   npx wrangler kv namespace create HUOZI_KV --preview
   ```

2. Update `wrangler.toml` with the preview namespace ID.

3. Start local dev server:
   ```bash
   npx wrangler dev
   ```

4. Test:
   ```bash
   curl -X POST http://localhost:8787/api/v1/pages \
     -H "Authorization: Bearer hz_change_me" \
     -H "Content-Type: application/json" \
     -d '{"title":"Test","content":"# Hello"}'
   ```

## Project Structure

```
src/
├── handler.ts          # Main request router (platform-agnostic)
├── store.ts            # KV storage operations
├── auth.ts             # API key validation + token utilities
├── kv/
│   ├── interface.ts    # KV abstraction interface
│   ├── cloudflare.ts   # Cloudflare KV adapter
│   └── edgeone.ts      # EdgeOne KV adapter
├── render/
│   └── markdown.ts     # Lightweight Markdown renderer
├── api/
│   └── pages.ts        # API handlers
└── platforms/
    ├── cloudflare/     # Cloudflare Workers entry
    └── edgeone/        # Tencent EdgeOne entry
```

## Adding a New Platform

1. Create a new KV adapter in `src/kv/` implementing the `KVStore` interface
2. Create a platform entry in `src/platforms/`
3. Add deployment config
4. Update README

## Guidelines

- Keep it zero-dependency. The edge version should have no npm runtime dependencies.
- All business logic goes in `handler.ts`, `store.ts`, and `api/pages.ts` — platform code should only do initialization.
- Maintain API compatibility with [huozi.app](https://huozi.app).
- TypeScript strict mode, no `any` unless interfacing with platform globals.

## Pull Requests

1. Fork the repo and create a branch from `main`
2. Make your changes
3. Ensure `npx tsc --noEmit` passes with no errors
4. Test locally with `wrangler dev`
5. Submit a PR with a clear description

## Reporting Issues

Open an issue on GitHub with:
- What you expected
- What happened
- Steps to reproduce
- Platform (Cloudflare / EdgeOne / other)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
