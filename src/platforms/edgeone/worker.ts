import { handleRequest } from "../../handler.js";
import { EdgeOneKVStore } from "../../kv/edgeone.js";

// EdgeOne Edge Function entry point
// Environment variables are set in EdgeOne console

interface EdgeOneFetchEvent {
  request: Request;
  respondWith(response: Response | Promise<Response>): void;
}

async function handleEvent(event: EdgeOneFetchEvent): Promise<Response> {
  const kv = new EdgeOneKVStore(
    // @ts-expect-error EdgeOne runtime env
    (globalThis as Record<string, string>).KV_NAMESPACE || "huozi"
  );

  const config = {
    // @ts-expect-error EdgeOne runtime env
    namespace: (globalThis as Record<string, string>).NAMESPACE || "default",
    // @ts-expect-error EdgeOne runtime env
    apiKey: (globalThis as Record<string, string>).API_KEY || "hz_change_me",
    // @ts-expect-error EdgeOne runtime env
    siteUrl: (globalThis as Record<string, string>).SITE_URL || "https://localhost",
  };

  return handleRequest(event.request, kv, config);
}

addEventListener("fetch", (event: EdgeOneFetchEvent) => {
  event.respondWith(handleEvent(event));
});
