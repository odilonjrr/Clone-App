import { addOfferToTriad, type TriadInput } from "@/lib/meta";
import { fail, requireMeta } from "@/lib/http";

// Rodízio: oferta nova num conjunto novo dentro das 3 campanhas existentes.
export async function POST(req: Request) {
  const env = requireMeta();
  if (env instanceof Response) return env;
  const input = (await req.json()) as TriadInput & { ativar?: boolean };
  if (!input.igMediaId) return Response.json({ error: "Escolha o post da oferta nova no Instagram." }, { status: 400 });
  if (!input.seedTitulo?.trim()) return Response.json({ error: "Dê um nome para a oferta nova." }, { status: 400 });
  try {
    return Response.json({ results: await addOfferToTriad(env, { ...input, ativar: !!input.ativar }) });
  } catch (e) {
    return fail(e);
  }
}
