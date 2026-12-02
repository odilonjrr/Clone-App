import { auditSnapshot } from "@/lib/meta";
import { auditTriad } from "@/lib/audit";
import { fail, requireMeta } from "@/lib/http";

export async function GET() {
  const env = requireMeta();
  if (env instanceof Response) return env;
  try {
    return Response.json(auditTriad(await auditSnapshot(env)));
  } catch (e) {
    return fail(e);
  }
}
