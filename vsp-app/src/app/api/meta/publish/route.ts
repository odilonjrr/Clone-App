import { publishToInstagram } from "@/lib/meta";
import { fail, requireMeta } from "@/lib/http";

export async function POST(req: Request) {
  const env = requireMeta();
  if (env instanceof Response) return env;
  const { imageUrls, caption } = (await req.json()) as { imageUrls: string[]; caption: string };
  const urls = imageUrls.map((u) => u.trim()).filter(Boolean);
  if (urls.some((u) => !/^https:\/\//.test(u))) return Response.json({ error: "Todas as imagens precisam de URL pública começando com https://" }, { status: 400 });
  try {
    return Response.json(await publishToInstagram(env, urls, caption ?? ""));
  } catch (e) {
    return fail(e);
  }
}
