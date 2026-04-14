import { handleRequest } from "../../handler.js";
import { CloudflareKVStore } from "../../kv/cloudflare.js";

interface Env {
  HUOZI_KV: KVNamespace;
  NAMESPACE: string;
  API_KEY: string;
  SITE_URL: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const kv = new CloudflareKVStore(env.HUOZI_KV);
    const config = {
      namespace: env.NAMESPACE || "default",
      apiKey: env.API_KEY || "hz_change_me",
      siteUrl: env.SITE_URL || "https://localhost",
    };

    return handleRequest(request, kv, config);
  },
};
