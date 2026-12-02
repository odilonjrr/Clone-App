import "server-only";
import { MetaError, metaEnv, type MetaEnv } from "./meta";

export function fail(e: unknown, status = 500) {
  const message = e instanceof Error ? e.message : String(e);
  return Response.json({ error: message }, { status: e instanceof MetaError ? 502 : status });
}

export function requireMeta(): MetaEnv | Response {
  const env = metaEnv();
  if (!env) return Response.json({ error: "Meta não conectada. Preencha META_ACCESS_TOKEN no .env.local." }, { status: 400 });
  return env;
}
