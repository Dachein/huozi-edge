import type { KVStore } from "./interface.js";

// Tencent EdgeOne KV adapter
// EdgeOne KV API: https://www.tencentcloud.com/document/product/1145/edge-kv
export class EdgeOneKVStore implements KVStore {
  private namespace: string;

  constructor(namespace: string) {
    this.namespace = namespace;
  }

  async get(key: string): Promise<string | null> {
    // EdgeOne KV uses the global `EdgeKV` object
    // @ts-expect-error EdgeOne runtime global
    const kv = new EdgeKV({ namespace: this.namespace });
    try {
      const value = await kv.get(key, "text");
      return value ?? null;
    } catch {
      return null;
    }
  }

  async put(key: string, value: string): Promise<void> {
    // @ts-expect-error EdgeOne runtime global
    const kv = new EdgeKV({ namespace: this.namespace });
    await kv.put(key, value);
  }

  async delete(key: string): Promise<void> {
    // @ts-expect-error EdgeOne runtime global
    const kv = new EdgeKV({ namespace: this.namespace });
    await kv.delete(key);
  }

  async list(prefix: string): Promise<string[]> {
    // @ts-expect-error EdgeOne runtime global
    const kv = new EdgeKV({ namespace: this.namespace });
    const result = await kv.list({ prefix });
    return (result.keys || []).map((k: { name: string }) => k.name);
  }
}
