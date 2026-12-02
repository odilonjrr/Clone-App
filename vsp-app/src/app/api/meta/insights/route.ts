import { adInsights } from "@/lib/meta";
import { fail, requireMeta } from "@/lib/http";

export async function GET() {
  const env = requireMeta();
  if (env instanceof Response) return env;
  try {
    return Response.json({ ads: await adInsights(env, "last_7d") });
  } catch (e) {
    return fail(e);
  }
}
