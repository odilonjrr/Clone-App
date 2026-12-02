import Anthropic from "@anthropic-ai/sdk";
import { aiConfigured, generate, SCHEMAS, type AiKind } from "@/lib/ai";
import { fail } from "@/lib/http";
import type { Business } from "@/lib/types";

export async function POST(req: Request) {
  if (!aiConfigured()) return Response.json({ error: "IA não configurada. Preencha ANTHROPIC_API_KEY no .env.local." }, { status: 400 });
  const { kind, business, pedido } = (await req.json()) as { kind: AiKind; business: Business; pedido: string };
  if (!(kind in SCHEMAS)) return Response.json({ error: "Tipo inválido." }, { status: 400 });
  try {
    return Response.json({ result: await generate(kind, business, String(pedido ?? "").slice(0, 4000)) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail(new Error("Limite de uso da IA atingido. Aguarde um minuto."), 429);
    if (e instanceof Anthropic.AuthenticationError) return fail(new Error("Chave da IA inválida."), 401);
    if (e instanceof Anthropic.APIConnectionError) return fail(new Error("Sem conexão com a IA."), 503);
    return fail(e);
  }
}
