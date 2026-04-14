import type {
  KVStore,
  PageData,
  VersionData,
} from "./kv/interface.js";
import { pageKey, versionKey, INDEX_KEY } from "./kv/interface.js";

export class PageStore {
  constructor(private kv: KVStore) {}

  async getPage(slug: string): Promise<PageData | null> {
    const raw = await this.kv.get(pageKey(slug));
    return raw ? JSON.parse(raw) : null;
  }

  async putPage(slug: string, data: PageData): Promise<void> {
    await this.kv.put(pageKey(slug), JSON.stringify(data));
    await this.updateIndex(slug, data);
  }

  async deletePage(slug: string): Promise<void> {
    const page = await this.getPage(slug);
    if (!page) return;

    // Delete all versions
    for (let v = 1; v <= page.latest_version; v++) {
      await this.kv.delete(versionKey(slug, v));
    }
    await this.kv.delete(pageKey(slug));
    await this.removeFromIndex(slug);
  }

  async getVersion(slug: string, version: number): Promise<VersionData | null> {
    const raw = await this.kv.get(versionKey(slug, version));
    return raw ? JSON.parse(raw) : null;
  }

  async putVersion(
    slug: string,
    version: number,
    data: VersionData
  ): Promise<void> {
    await this.kv.put(versionKey(slug, version), JSON.stringify(data));
  }

  async listPages(): Promise<
    Array<{ slug: string; title: string; updated_at: string; is_published: boolean; latest_version: number }>
  > {
    const raw = await this.kv.get(INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  private async updateIndex(slug: string, data: PageData): Promise<void> {
    const index = await this.listPages();
    const existing = index.findIndex((p) => p.slug === slug);
    const entry = {
      slug,
      title: data.title,
      updated_at: data.updated_at,
      is_published: data.is_published,
      latest_version: data.latest_version,
    };

    if (existing >= 0) {
      index[existing] = entry;
    } else {
      index.unshift(entry);
    }

    // Sort by updated_at desc
    index.sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );

    await this.kv.put(INDEX_KEY, JSON.stringify(index));
  }

  private async removeFromIndex(slug: string): Promise<void> {
    const index = await this.listPages();
    const filtered = index.filter((p) => p.slug !== slug);
    await this.kv.put(INDEX_KEY, JSON.stringify(filtered));
  }
}
