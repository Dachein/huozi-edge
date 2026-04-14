import { PageStore } from "../store.js";
import type { PageData, VersionData } from "../kv/interface.js";
import { renderMarkdown } from "../render/markdown.js";
import { sha256, generateRandomToken } from "../auth.js";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function handlePublish(
  request: Request,
  store: PageStore,
  config: { namespace: string; siteUrl: string }
): Promise<Response> {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const { title, content, slug: rawSlug, description, content_type, published, access_token } = body as Record<string, unknown>;

  if (!title || typeof title !== "string") return json({ error: "title required" }, 400);
  if (!content || typeof content !== "string") return json({ error: "content required" }, 400);

  const ct = content_type === "html" ? "html" : "markdown";
  const pageSlug = (typeof rawSlug === "string" && rawSlug) ? rawSlug : slugify(title as string);
  if (!pageSlug) return json({ error: "Could not generate slug" }, 400);

  // Render
  let renderedHtml: string | null = null;
  if (ct === "markdown") {
    renderedHtml = renderMarkdown(content as string);
  } else {
    renderedHtml = content as string;
  }

  // Access token
  let rawToken: string | undefined;
  let tokenHash: string | null = null;
  let tokenHint: string | null = null;

  if (access_token === "random") {
    rawToken = generateRandomToken();
    tokenHash = await sha256(rawToken);
    tokenHint = rawToken.slice(-2);
  } else if (typeof access_token === "string") {
    tokenHash = await sha256(access_token);
    tokenHint = access_token.slice(-2);
  }

  const now = new Date().toISOString();
  const existing = await store.getPage(pageSlug);

  if (existing) {
    const newVersion = existing.latest_version + 1;

    await store.putVersion(pageSlug, newVersion, {
      version: newVersion,
      content: content as string,
      content_type: ct,
      rendered_html: renderedHtml,
      created_at: now,
    });

    const updated: PageData = {
      ...existing,
      title: title as string,
      description: (description as string) || existing.description,
      is_published: typeof published === "boolean" ? published : existing.is_published,
      latest_version: newVersion,
      updated_at: now,
    };

    if (access_token !== undefined) {
      updated.access_token_hash = tokenHash;
      updated.access_token_hint = tokenHint;
    }

    await store.putPage(pageSlug, updated);

    const result: Record<string, unknown> = {
      slug: pageSlug,
      title,
      version: newVersion,
      url: `${config.siteUrl}/${config.namespace}/${pageSlug}`,
    };
    if (rawToken) result.access_token = rawToken;
    return json(result);
  }

  // New page
  const page: PageData = {
    slug: pageSlug,
    title: title as string,
    description: (description as string) || null,
    content_type: ct,
    is_published: typeof published === "boolean" ? published : true,
    latest_version: 1,
    access_token_hash: tokenHash,
    access_token_hint: tokenHint,
    created_at: now,
    updated_at: now,
    published_at: now,
  };

  await store.putPage(pageSlug, page);
  await store.putVersion(pageSlug, 1, {
    version: 1,
    content: content as string,
    content_type: ct,
    rendered_html: renderedHtml,
    created_at: now,
  });

  const result: Record<string, unknown> = {
    slug: pageSlug,
    title,
    version: 1,
    url: `${config.siteUrl}/${config.namespace}/${pageSlug}`,
  };
  if (rawToken) result.access_token = rawToken;
  return json(result, 201);
}

export async function handleList(store: PageStore): Promise<Response> {
  const pages = await store.listPages();
  return json({ pages });
}

export async function handleGet(
  store: PageStore,
  slug: string
): Promise<Response> {
  const page = await store.getPage(slug);
  if (!page) return json({ error: "Page not found" }, 404);

  const version = await store.getVersion(slug, page.latest_version);
  return json({ ...page, content: version?.content, rendered_html: version?.rendered_html });
}

export async function handleUpdate(
  request: Request,
  store: PageStore,
  slug: string
): Promise<Response> {
  const page = await store.getPage(slug);
  if (!page) return json({ error: "Page not found" }, 404);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const { title, content, description, published } = body as Record<string, unknown>;
  const now = new Date().toISOString();

  if (typeof content === "string") {
    const newVersion = page.latest_version + 1;
    let renderedHtml: string | null = null;
    if (page.content_type === "markdown") {
      renderedHtml = renderMarkdown(content);
    } else {
      renderedHtml = content;
    }

    await store.putVersion(slug, newVersion, {
      version: newVersion,
      content,
      content_type: page.content_type,
      rendered_html: renderedHtml,
      created_at: now,
    });
    page.latest_version = newVersion;
  }

  if (typeof title === "string") page.title = title;
  if (typeof description === "string") page.description = description;
  if (typeof published === "boolean") page.is_published = published;
  page.updated_at = now;

  await store.putPage(slug, page);
  return json({ slug, title: page.title, latest_version: page.latest_version });
}

export async function handleDelete(
  store: PageStore,
  slug: string
): Promise<Response> {
  await store.deletePage(slug);
  return json({ deleted: true });
}

export async function handleVersions(
  store: PageStore,
  slug: string
): Promise<Response> {
  const page = await store.getPage(slug);
  if (!page) return json({ error: "Page not found" }, 404);

  const versions = [];
  for (let v = page.latest_version; v >= 1; v--) {
    const ver = await store.getVersion(slug, v);
    if (ver) {
      versions.push({
        version: ver.version,
        content_type: ver.content_type,
        created_at: ver.created_at,
      });
    }
  }
  return json({ versions });
}

export async function handleToken(
  request: Request,
  store: PageStore,
  slug: string
): Promise<Response> {
  const page = await store.getPage(slug);
  if (!page) return json({ error: "Page not found" }, 404);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const { access_token } = body as { access_token: string | null };
  let rawToken: string | undefined;

  if (access_token === null) {
    page.access_token_hash = null;
    page.access_token_hint = null;
  } else if (access_token === "random") {
    rawToken = generateRandomToken();
    page.access_token_hash = await sha256(rawToken);
    page.access_token_hint = rawToken.slice(-2);
  } else if (typeof access_token === "string") {
    page.access_token_hash = await sha256(access_token);
    page.access_token_hint = access_token.slice(-2);
  }

  page.updated_at = new Date().toISOString();
  await store.putPage(slug, page);

  const result: Record<string, unknown> = {
    slug,
    has_access_token: !!page.access_token_hash,
    hint: page.access_token_hint,
  };
  if (rawToken) result.access_token = rawToken;
  return json(result);
}
