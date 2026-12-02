import { searchZips } from "@/lib/meta";
import { fail, requireMeta } from "@/lib/http";

export async function POST(req: Request) {
  const env = requireMeta();
  if (env instanceof Response) return env;
  const { ceps } = (await req.json()) as { ceps: string[] };
  try {
    return Response.json(await searchZips(env, ceps.slice(0, 200)));
  } catch (e) {
    return fail(e);
  }
}
