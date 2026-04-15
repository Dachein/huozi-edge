// Vercel Edge Function entry point
// Deploy as: api/[[...path]].ts (catch-all route)

import { handleRequest } from "../../handler.js";
import { VercelKVStore } from "../../kv/vercel.js";

export const runtime = "edge";

export async function handler(request: Request): Promise<Response> {
  // Dynamic import to avoid bundling issues when not on Vercel
  const { kv } = await import("@vercel/kv");
  const kvStore = new VercelKVStore(kv);

  const config = {
    namespace: process.env.NAMESPACE || "default",
    apiKey: process.env.API_KEY || "hz_change_me",
    siteUrl: process.env.SITE_URL || "https://localhost",
  };

  return handleRequest(request, kvStore, config);
}

// Export for all HTTP methods
export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
