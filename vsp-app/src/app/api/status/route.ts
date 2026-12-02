import { aiConfigured } from "@/lib/ai";
import { checkConnection, metaEnv } from "@/lib/meta";

export async function GET() {
  const env = metaEnv();
  let meta: { ok: boolean; nome?: string; conta?: string; moeda?: string; erro?: string; faltando: string[] } = { ok: false, faltando: [] };
  if (env) {
    meta.faltando = [
      !env.adAccount && "META_AD_ACCOUNT_ID",
      !env.pageId && "META_PAGE_ID",
      !env.igUserId && "META_IG_USER_ID",
    ].filter(Boolean) as string[];
    try {
      const c = await checkConnection(env);
      meta = { ...meta, ok: true, nome: c.me.name, conta: c.account?.name, moeda: c.account?.currency };
    } catch (e) {
      meta.erro = e instanceof Error ? e.message : String(e);
    }
  }
  return Response.json({ ai: aiConfigured(), metaConfigurada: Boolean(env), meta });
}
