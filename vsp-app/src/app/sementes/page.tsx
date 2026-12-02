"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { nowIso, uid, update, useData } from "@/lib/store";
import { SEED_CHECKS } from "@/lib/method";
import { seedScore } from "@/lib/analysis";
import type { Seed } from "@/lib/types";
import { AiButton, AiUnavailable, Badge, Button, Card, CheckItem, Empty, Field, Input, Notice, PageHeader, Progress, Select, Textarea, useAi, useStatus } from "@/components/ui";

type Ideia = { titulo: string; oferta: string; beneficio: string; gatilhoComentario: string; cta: string; porque: string };

const STATUS: Record<Seed["status"], { label: string; tone: "neutral" | "ok" | "warn" | "brand" | "err" }> = {
  rascunho: { label: "Rascunho", tone: "neutral" },
  publicada: { label: "Publicada no Instagram", tone: "brand" },
  no_ar: { label: "Rodando nos anúncios", tone: "ok" },
  pausada: { label: "Pausada", tone: "warn" },
  substituida: { label: "Substituída", tone: "neutral" },
};

function newSeed(p: Partial<Seed> = {}): Seed {
  return { id: uid(), titulo: "", oferta: "", beneficio: "", gatilhoComentario: "", cta: "Me chama no WhatsApp/Direct", formato: "carrossel", checklist: {}, status: "rascunho", igMediaId: "", igPermalink: "", criadaEm: nowIso(), noArDesde: null, ...p };
}

export default function Sementes() {
  const d = useData();
  const status = useStatus();
  const ai = useAi<{ ideias: Ideia[] }>("sementes");
  const [ideias, setIdeias] = useState<Ideia[]>([]);
  const [pedido, setPedido] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const router = useRouter();

  const setS = (id: string, patch: Partial<Seed>) =>
    update((x) => {
      const seeds = x.seeds.map((s) => (s.id === id ? { ...s, ...patch } : s));
      return { ...x, seeds, stepsDone: { ...x.stepsDone, sementes: seeds.some((s) => s.status !== "rascunho") } };
    });
  const add = (p?: Partial<Seed>) => {
    const s = newSeed(p);
    update((x) => ({ ...x, seeds: [s, ...x.seeds] }));
    setOpen(s.id);
  };
  const criarPost = (s: Seed) => {
    const id = uid();
    update((x) => ({
      ...x,
      posts: [{ id, tipo: s.formato, tema: `Oferta-semente: ${s.titulo}`, data: new Date().toISOString().slice(0, 10), slides: [], legenda: "", roteiro: "", seedId: s.id, status: "ideia", imageUrls: "", igMediaId: "", publicadoEm: null }, ...x.posts],
    }));
    router.push(`/posts?id=${id}`);
  };

  return (
    <>
      <PageHeader title="Plano 3 · Ofertas-semente" desc="Anúncios com estrutura validada que fazem o cliente parar de rolar e se engajar. Não é para ficar rico com ela — é através dela.">
        <Button variant="primary" onClick={() => add()}><Plus size={15} /> Nova semente</Button>
      </PageHeader>

      <Card title="Gerar ideias com IA" className="mb-4">
        {status && !status.ai ? <AiUnavailable /> : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder="Opcional: produto em foco, época do ano, margem, o que já tentou…" />
            <AiButton loading={ai.loading} onClick={async () => setIdeias((await ai.run(d.business, pedido))?.ideias ?? [])}>Sugerir 5 sementes</AiButton>
          </div>
        )}
        {ai.error && <div className="mt-2"><Notice tone="err">{ai.error}</Notice></div>}
        {ideias.length > 0 && (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {ideias.map((i) => (
              <div key={i.titulo} className="rounded-lg bg-surface-2 p-3 text-sm">
                <p className="font-semibold">{i.titulo}</p>
                <p className="mt-1">{i.oferta}</p>
                <p className="mt-1 text-muted">{i.porque}</p>
                <Button size="sm" className="mt-2" onClick={() => add({ titulo: i.titulo, oferta: i.oferta, beneficio: i.beneficio, gatilhoComentario: i.gatilhoComentario, cta: i.cta })}>
                  <Plus size={13} /> Usar esta
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {d.seeds.length === 0 ? (
        <Empty>Nenhuma oferta-semente ainda. No varejo ela também é chamada de “boi de piranha”: um produto ou serviço usado como chamariz.</Empty>
      ) : (
        <div className="space-y-3">
          {d.seeds.map((s) => {
            const sc = seedScore(s);
            const isOpen = open === s.id;
            return (
              <Card key={s.id}>
                <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpen(isOpen ? null : s.id)}>
                  <span className="min-w-0">
                    <span className="block font-semibold">{s.titulo || "(sem título)"}</span>
                    <span className="block text-xs text-muted">Criada em {new Date(s.criadaEm).toLocaleDateString("pt-BR")} · {s.formato}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge tone={sc === 100 ? "ok" : sc >= 70 ? "warn" : "err"}>{sc}% no checklist</Badge>
                    <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Badge>
                  </span>
                </button>
                {isOpen && (
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <div className="space-y-3">
                      <Field label="Título curto"><Input value={s.titulo} onChange={(e) => setS(s.id, { titulo: e.target.value })} /></Field>
                      <Field label="A oferta (uma coisa só)"><Textarea value={s.oferta} onChange={(e) => setS(s.id, { oferta: e.target.value })} /></Field>
                      <Field label="Benefício específico"><Input value={s.beneficio} onChange={(e) => setS(s.id, { beneficio: e.target.value })} /></Field>
                      <Field label="Chamada para comentar" hint="Nome da loja, do produto, código secreto…"><Input value={s.gatilhoComentario} onChange={(e) => setS(s.id, { gatilhoComentario: e.target.value })} /></Field>
                      <Field label="Chamada para mensagem"><Input value={s.cta} onChange={(e) => setS(s.id, { cta: e.target.value })} /></Field>
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Formato">
                          <Select value={s.formato} onChange={(e) => setS(s.id, { formato: e.target.value as Seed["formato"] })}>
                            <option value="carrossel">Carrossel</option><option value="reels">Reels</option>
                          </Select>
                        </Field>
                        <Field label="Status">
                          <Select value={s.status} onChange={(e) => {
                            const st = e.target.value as Seed["status"];
                            setS(s.id, { status: st, noArDesde: st === "no_ar" ? (s.noArDesde ?? nowIso()) : s.noArDesde });
                          }}>
                            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                          </Select>
                        </Field>
                      </div>
                      <Field label="Link do post no Instagram" hint="Depois de publicar. A tríade usa esse post existente."><Input value={s.igPermalink} onChange={(e) => setS(s.id, { igPermalink: e.target.value })} placeholder="https://www.instagram.com/p/…" /></Field>
                    </div>
                    <div>
                      <Progress value={sc} label="Checklist: 7 erros + requisitos" />
                      <div className="mt-2">
                        {SEED_CHECKS.map((c) => (
                          <CheckItem key={c.id} checked={Boolean(s.checklist[c.id])} onChange={(v) => setS(s.id, { checklist: { ...s.checklist, [c.id]: v } })} label={c.texto} hint={c.ajuda} />
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button variant="primary" onClick={() => criarPost(s)}><Sparkles size={15} /> Criar o post desta semente</Button>
                        <Link href="/campanhas" className="inline-flex items-center rounded-lg border border-line px-3.5 py-2 text-sm font-medium hover:bg-surface-2">Usar na tríade</Link>
                        <Button variant="danger" onClick={() => confirm("Excluir esta semente?") && update((x) => ({ ...x, seeds: x.seeds.filter((y) => y.id !== s.id) }))}><Trash2 size={14} /></Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
