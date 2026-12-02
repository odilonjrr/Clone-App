import { listIgMedia } from "@/lib/meta";
import { fail, requireMeta } from "@/lib/http";

export async function GET() {
  const env = requireMeta();
  if (env instanceof Response) return env;
  try {
    return Response.json({ media: await listIgMedia(env) });
  } catch (e) {
    return fail(e);
  }
}
