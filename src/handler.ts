import type { KVStore } from "./kv/interface.js";
import { PageStore } from "./store.js";
import { validateApiKey, sha256 } from "./auth.js";
import {
  handlePublish,
  handleList,
  handleGet,
  handleUpdate,
  handleDelete,
  handleVersions,
  handleToken,
} from "./api/pages.js";

export interface HuoziConfig {
  namespace: string;
  apiKey: string;
  siteUrl: string;
}

const PAGE_TEMPLATE = (title: string, body: string, meta: string = "") => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${meta}
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.7; color: #2c2418; background: #faf8f3; }
  .container { max-width: 680px; margin: 0 auto; padding: 3rem 1rem; }
  h1, h2, h3, h4 { margin: 1.5em 0 0.5em; line-height: 1.3; }
  h1 { font-size: 2rem; } h2 { font-size: 1.5rem; } h3 { font-size: 1.2rem; }
  p { margin: 0.8em 0; }
  a { color: #b44b3e; }
  pre { background: #1c1914; color: #e8e0d0; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; margin: 1em 0; }
  pre code { font-size: 0.875rem; }
  code { background: #ede6d6; padding: 0.1em 0.3em; border-radius: 0.25em; font-size: 0.9em; }
  pre code { background: transparent; padding: 0; }
  blockquote { border-left: 3px solid #b44b3e; background: #ede6d6; padding: 0.8rem 1rem; border-radius: 0 0.5rem 0.5rem 0; margin: 1em 0; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; }
  th, td { border: 1px solid #d9ceb8; padding: 0.5rem; text-align: left; }
  th { background: #ede6d6; }
  hr { border: none; border-top: 1px solid #d9ceb8; margin: 2rem 0; }
  img { max-width: 100%; border-radius: 0.5rem; }
  ul, ol { padding-left: 1.5em; margin: 0.8em 0; }
  .footer { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid #d9ceb8; font-size: 0.85rem; color: #8c7e6a; }
  .meta { font-size: 0.85rem; color: #8c7e6a; margin-bottom: 1.5rem; }
  .gate { display: flex; align-items: center; justify-content: center; min-height: 60vh; }
  .gate form { text-align: center; max-width: 320px; }
  .gate input { width: 100%; padding: 0.5rem; text-align: center; font-family: monospace; border: 1px solid #d9ceb8; border-radius: 0.25rem; margin: 0.5rem 0; }
  .gate button { width: 100%; padding: 0.5rem; background: #2c2418; color: #faf8f3; border: none; border-radius: 0.25rem; cursor: pointer; }
</style>
</head>
<body>
<div class="container">
${body}
<div class="footer">Published with <a href="https://huozi.app">Huozi</a></div>
</div>
</body>
</html>`;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function handleRequest(
  request: Request,
  kv: KVStore,
  config: HuoziConfig
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const store = new PageStore(kv);

  // --- API routes ---
  if (path.startsWith("/api/v1/")) {
    // Auth check for all API routes
    if (!validateApiKey(request, config.apiKey)) {
      return json({ error: "Unauthorized" }, 401);
    }

    // POST /api/v1/pages
    if (path === "/api/v1/pages" && method === "POST") {
      return handlePublish(request, store, config);
    }

    // GET /api/v1/pages
    if (path === "/api/v1/pages" && method === "GET") {
      return handleList(store);
    }

    // /api/v1/pages/:slug/...
    const slugMatch = path.match(/^\/api\/v1\/pages\/([^/]+)(\/.*)?$/);
    if (slugMatch) {
      const slug = slugMatch[1];
      const sub = slugMatch[2] || "";

      if (sub === "/versions" && method === "GET") {
        return handleVersions(store, slug);
      }
      if (sub === "/token" && method === "PUT") {
        return handleToken(request, store, slug);
      }
      if (!sub) {
        if (method === "GET") return handleGet(store, slug);
        if (method === "PUT") return handleUpdate(request, store, slug);
        if (method === "DELETE") return handleDelete(store, slug);
      }
    }

    return json({ error: "Not found" }, 404);
  }

  // --- Access token verify ---
  if (path === "/api/v1/access/verify" && method === "POST") {
    try {
      const body = (await request.json()) as { slug: string; token: string };
      const page = await store.getPage(body.slug);
      if (!page?.access_token_hash) return json({ valid: false });
      const hash = await sha256(body.token);
      return json({ valid: hash === page.access_token_hash });
    } catch {
      return json({ valid: false });
    }
  }

  // --- Public page routes ---
  // /{namespace}/{slug}/v{n}
  const versionMatch = path.match(
    new RegExp(`^/${config.namespace}/([^/]+)/v(\\d+)$`)
  );
  if (versionMatch) {
    const slug = versionMatch[1];
    const vNum = parseInt(versionMatch[2]);
    return renderPage(store, slug, vNum, config);
  }

  // /{namespace}/{slug}
  const pageMatch = path.match(
    new RegExp(`^/${config.namespace}/([^/]+)$`)
  );
  if (pageMatch) {
    const slug = pageMatch[1];
    return renderPage(store, slug, null, config);
  }

  // /{namespace} — index
  if (path === `/${config.namespace}` || path === `/${config.namespace}/`) {
    const pages = await store.listPages();
    const published = pages.filter((p) => p.is_published);
    const list = published
      .map(
        (p) =>
          `<li><a href="/${config.namespace}/${p.slug}">${p.title}</a></li>`
      )
      .join("");
    return new Response(
      PAGE_TEMPLATE(
        config.namespace,
        `<h1>${config.namespace}</h1><ul>${list || "<li>No pages yet</li>"}</ul>`
      ),
      { headers: { "Content-Type": "text/html" } }
    );
  }

  // Root
  if (path === "/") {
    return new Response(
      PAGE_TEMPLATE(
        "Huozi Edge",
        `<h1>Huozi Edge</h1><p>Self-hosted Markdown &amp; HTML publishing.</p><p><a href="/${config.namespace}">View pages →</a></p>`
      ),
      { headers: { "Content-Type": "text/html" } }
    );
  }

  return new Response("Not Found", { status: 404 });
}

async function renderPage(
  store: PageStore,
  slug: string,
  vNum: number | null,
  config: HuoziConfig
): Promise<Response> {
  const page = await store.getPage(slug);
  if (!page || !page.is_published) {
    return new Response(
      PAGE_TEMPLATE("Not Found", `<h1>404</h1><p>Page not found.</p><p><a href="/${config.namespace}">← Back</a></p>`),
      { status: 404, headers: { "Content-Type": "text/html" } }
    );
  }

  const targetVersion = vNum ?? page.latest_version;
  const version = await store.getVersion(slug, targetVersion);

  if (!version) {
    return new Response(
      PAGE_TEMPLATE(
        "Version not found",
        `<h1>v${vNum}</h1><p>"${page.title}" doesn't have version ${vNum}. Latest is v${page.latest_version}.</p><p><a href="/${config.namespace}/${slug}">View latest →</a></p>`
      ),
      { status: 404, headers: { "Content-Type": "text/html" } }
    );
  }

  // Access gate
  if (page.access_token_hash) {
    const hint = page.access_token_hint ? `...${page.access_token_hint}` : "";
    return new Response(
      PAGE_TEMPLATE(
        page.title,
        `<div class="gate"><form method="POST" action="/api/v1/access/verify">
<h2>${page.title}</h2>
<p style="color:#8c7e6a">This page is protected.</p>
<input type="hidden" name="slug" value="${slug}">
<input type="text" name="token" placeholder="Access code ${hint}" required>
<button type="submit">Unlock</button>
</form></div>
<script>
document.querySelector('form').onsubmit=async function(e){
  e.preventDefault();
  const r=await fetch('/api/v1/access/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:'${slug}',token:this.token.value})});
  const d=await r.json();
  if(d.valid){localStorage.setItem('hz_${slug}',this.token.value);location.reload()}
  else{alert('Incorrect code')}
};
(async()=>{const t=localStorage.getItem('hz_${slug}');if(t){const r=await fetch('/api/v1/access/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:'${slug}',token:t})});const d=await r.json();if(d.valid)location.search='?unlocked=1'}})();
</script>`
      ),
      { headers: { "Content-Type": "text/html" } }
    );
  }

  const html = version.rendered_html || version.content;
  const meta = `<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description || page.title}">
<meta property="og:url" content="${config.siteUrl}/${config.namespace}/${slug}">`;

  const versionMeta =
    page.latest_version > 1
      ? `<div class="meta">v${version.version}${vNum && vNum !== page.latest_version ? ` · <a href="/${config.namespace}/${slug}">View latest (v${page.latest_version})</a>` : ""}</div>`
      : "";

  return new Response(
    PAGE_TEMPLATE(page.title, `${versionMeta}${html}`, meta),
    {
      headers: {
        "Content-Type": "text/html",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600",
      },
    }
  );
}
