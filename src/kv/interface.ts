export interface KVStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

export interface PageData {
  slug: string;
  title: string;
  description: string | null;
  content_type: "markdown" | "html";
  is_published: boolean;
  latest_version: number;
  access_token_hash: string | null;
  access_token_hint: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface VersionData {
  version: number;
  content: string;
  content_type: string;
  rendered_html: string | null;
  created_at: string;
}

// KV key helpers
export function pageKey(slug: string): string {
  return `page:${slug}`;
}

export function versionKey(slug: string, version: number): string {
  return `page:${slug}:v${version}`;
}

export const INDEX_KEY = "_index";
