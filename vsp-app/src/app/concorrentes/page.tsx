"use client";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { nowIso, uid, update, useData } from "@/lib/store";
import { adLibraryUrl } from "@/lib/analysis";
import type { Competitor, CompetitorLevel } from "@/lib/types";
import { Badge, Button, Card, Empty, Field, Input, Notice, PageHeader, Select, Textarea } from "@/components/ui";

const LEVEL: Record<CompetitorLevel, { label: string; tone: "ok" | "warn" | "err" | "neutral"; acao: string }> = {
  nao_verificado: { label: "Não verificado", tone: "neutral", acao: "Abra a Biblioteca de Anúncios e veja se ele anuncia." },
  nao_anuncia: { label: "Não anuncia", tone: "ok", acao: "Ótimo: você domina a região gastando pouco." },
  fraco: { label: "Anuncia fraco", tone: "warn", acao: "Destaque-se com oferta e anúncios melhores." },
  pesado: { label: "Anuncia pesado", tone: "err", acao: "Entre no jogo, nem que seja pequeno. Crie as campanhas pelo computador (mais recursos)." },
};

export default function Concorrentes() {
  const d = useData();
  const setC = (id: string, patch: Partial<Competitor>) =>
    update((x) => ({ ...x, competitors: x.competitors.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const add = () =>
    update((x) => ({
      ...x,
      competitors: [{ id: uid(), nome: "", instagram: "", direto: true, nivel: "nao_verificado", qtdAnuncios: "", ofertas: "", observacoes: "", verificadoEm: null }, ...x.competitors],
    }));
  const pesados = d.competitors.filter((c) => c.nivel === "pesado").length;

  return (
    <>
      <PageHeader title="Plano 2 · Espionando concorrentes" desc="A ideia não é copiar: é descobrir se há espaço livre, quais ofertas estão na rua e onde você pode ser diferente.">
        <Button variant="primary" onClick={add}><Plus size={15} /> Concorrente</Button>
        <Button onClick={() => update((x) => ({ ...x, stepsDone: { ...x.stepsDone, concorrentes: !x.stepsDone.concorrentes } }))}>
          {d.stepsDone.concorrentes ? "✓ Etapa concluída" : "Marcar etapa como feita"}
        </Button>
      </PageHeader>
      <div className="mb-4">
        <Notice>
          Na Biblioteca de Anúncios escolha <b>Brasil</b> e <b>Todos os anúncios</b>, e busque pelo nome ou @ do concorrente. Anote quantos anúncios ele tem, desde quando e quais ofertas. Lembre dos <b>concorrentes indiretos</b> — eles também disputam o leilão.
        </Notice>
      </div>
      {pesados > 0 && <div className="mb-4"><Notice tone="warn">{pesados} concorrente(s) anunciando pesado: o leilão será mais disputado. Crie as campanhas pelo computador.</Notice></div>}
      {d.competitors.length === 0 ? (
        <Empty>Nenhum concorrente ainda. Adicione 3 a 5 da sua região (diretos e indiretos).</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {d.competitors.map((c) => (
            <Card key={c.id}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <Badge tone={LEVEL[c.nivel].tone}>{LEVEL[c.nivel].label}</Badge>
                <div className="flex gap-2">
                  {(c.nome || c.instagram) && (
                    <a className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium hover:bg-surface-2" target="_blank" rel="noreferrer" href={adLibraryUrl(c.instagram || c.nome)}>
                      Biblioteca <ExternalLink size={13} />
                    </a>
                  )}
                  <Button size="sm" variant="danger" aria-label="Remover" onClick={() => confirm("Remover?") && update((x) => ({ ...x, competitors: x.competitors.filter((y) => y.id !== c.id) }))}><Trash2 size={14} /></Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nome"><Input value={c.nome} onChange={(e) => setC(c.id, { nome: e.target.value })} /></Field>
                <Field label="@ Instagram"><Input value={c.instagram} onChange={(e) => setC(c.id, { instagram: e.target.value })} /></Field>
                <Field label="Situação">
                  <Select value={c.nivel} onChange={(e) => setC(c.id, { nivel: e.target.value as CompetitorLevel, verificadoEm: nowIso() })}>
                    {Object.entries(LEVEL).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </Select>
                </Field>
                <Field label="Tipo">
                  <Select value={c.direto ? "d" : "i"} onChange={(e) => setC(c.id, { direto: e.target.value === "d" })}>
                    <option value="d">Direto</option>
                    <option value="i">Indireto</option>
                  </Select>
                </Field>
                <Field label="Nº de anúncios / desde quando"><Input value={c.qtdAnuncios} onChange={(e) => setC(c.id, { qtdAnuncios: e.target.value })} /></Field>
                <div className="sm:col-span-2"><Field label="Ofertas que ele está colocando na rua"><Textarea value={c.ofertas} onChange={(e) => setC(c.id, { ofertas: e.target.value })} /></Field></div>
                <div className="sm:col-span-2"><Field label="Oportunidade para você"><Textarea value={c.observacoes} onChange={(e) => setC(c.id, { observacoes: e.target.value })} /></Field></div>
              </div>
              <p className="mt-3 text-xs text-muted">{LEVEL[c.nivel].acao}{c.verificadoEm && ` · verificado em ${new Date(c.verificadoEm).toLocaleDateString("pt-BR")}`}</p>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
