import { handleHealth } from "./handlers/health";
import { handleTts } from "./handlers/tts";
import { handleTtsHealth } from "./handlers/tts-health";
import { handleVoices } from "./handlers/voices";
import { errorResponse, noContent, withCors } from "./lib/http";

const ttsHits = new Map<string, { start: number; count: number }>();

function allowTtsRequest(request: Request) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const now = Date.now();
  const entry = ttsHits.get(ip) ?? { start: now, count: 0 };
  if (now - entry.start >= 60_000) {
    entry.start = now;
    entry.count = 0;
  }
  entry.count += 1;
  ttsHits.set(ip, entry);
  for (const [key, value] of ttsHits) {
    if (now - value.start > 120_000) ttsHits.delete(key);
  }
  return entry.count <= 8;
}

async function routeRequest(request: Request) {
  const rawPath = new URL(request.url).pathname;
  const pathname = rawPath.replace(/\\/+$/, "") || "/";

  if (request.method === "OPTIONS") {
    return noContent();
  }

  if (pathname === "/health" || pathname.endsWith("/health")) {
    if (request.method !== "GET") {
      return errorResponse(405, "METHOD_NOT_ALLOWED", "method not allowed");
    }

    return handleHealth();
  }

  if (pathname === "/health/tts" || pathname.endsWith("/health/tts")) {
    if (request.method !== "GET") {
      return errorResponse(405, "METHOD_NOT_ALLOWED", "method not allowed");
    }

    return handleTtsHealth(request);
  }

  if (pathname === "/voices" || pathname.endsWith("/voices")) {
    if (request.method !== "GET") {
      return errorResponse(405, "METHOD_NOT_ALLOWED", "method not allowed");
    }

    return handleVoices();
  }

  if (pathname === "/tts" || pathname.endsWith("/tts")) {
    if (request.method !== "POST") {
      return errorResponse(405, "METHOD_NOT_ALLOWED", "method not allowed");
    }

    if (!allowTtsRequest(request)) return errorResponse(429, "INVALID_REQUEST", "too many requests; try again in one minute");
    return handleTts(request);
  }

  return errorResponse(404, "NOT_FOUND", "route not found");
}

export default {
  async fetch(
    request: Request,
    _env: Env,
    _ctx: ExecutionContext
  ): Promise<Response> {
    try {
      const response = await routeRequest(request);
      return withCors(response);
    } catch {
      return errorResponse(500, "INTERNAL_ERROR", "unexpected internal error");
    }
  },
} satisfies ExportedHandler<Env>;
