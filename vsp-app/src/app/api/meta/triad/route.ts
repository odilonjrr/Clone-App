import { createTriad, type TriadInput } from "@/lib/meta";
import { fail, requireMeta } from "@/lib/http";
import { RULES } from "@/lib/method";

export async function POST(req: Request) {
  const env = requireMeta();
  if (env instanceof Response) return env;
  const input = (await req.json()) as TriadInput;
  const min = RULES.orcamentoMinimoDia;
  if (Object.values(input.orcamentos).some((v) => !(v >= min))) {
    return Response.json({ error: `Cada campanha precisa de pelo menos R$ ${min},00 por dia.` }, { status: 400 });
  }
  if (!input.igMediaId) return Response.json({ error: "Escolha o post da oferta-semente no Instagram." }, { status: 400 });
  try {
    return Response.json({ results: await createTriad(env, input) });
  } catch (e) {
    return fail(e);
  }
}
