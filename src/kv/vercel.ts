import type { KVStore } from "./interface.js";

// Vercel KV adapter (Upstash Redis)
// Requires @vercel/kv package
export class VercelKVStore implements KVStore {
  private kv: {
    get(key: string): Promise<string | null>;
    set(key: string, value: string): Promise<void>;
    del(key: string): Promise<void>;
    keys(pattern: string): Promise<string[]>;
  };

  constructor(kvInstance: unknown) {
    this.kv = kvInstance as typeof this.kv;
  }

  async get(key: string): Promise<string | null> {
    return this.kv.get(key);
  }

  async put(key: string, value: string): Promise<void> {
    await this.kv.set(key, value);
  }

  async delete(key: string): Promise<void> {
    await this.kv.del(key);
  }

  async list(prefix: string): Promise<string[]> {
    return this.kv.keys(`${prefix}*`);
  }
}
