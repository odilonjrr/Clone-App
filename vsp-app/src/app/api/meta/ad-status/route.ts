import { setStatus } from "@/lib/meta";
import { fail, requireMeta } from "@/lib/http";

export async function POST(req: Request) {
  const env = requireMeta();
  if (env instanceof Response) return env;
  const { id, status } = (await req.json()) as { id: string; status: "ACTIVE" | "PAUSED" };
  if (!/^\d+$/.test(id) || !["ACTIVE", "PAUSED"].includes(status)) return Response.json({ error: "Parâmetros inválidos." }, { status: 400 });
  try {
    return Response.json(await setStatus(env, id, status));
  } catch (e) {
    return fail(e);
  }
}
