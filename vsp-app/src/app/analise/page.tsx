"use client";
import { useState } from "react";
import { Plus, RefreshCw, Trash2, Pause, Play } from "lucide-react";
import { nowIso, uid, update, useData } from "@/lib/store";
import { RULES } from "@/lib/method";
import { costPerConversation, fmtBRL, fmtPct, judgeAd, operationAlerts } from "@/lib/analysis";
import type { AdMetric } from "@/lib/types";
import { Badge, Button, Card, Empty, Input, Notice, PageHeader, Select, useStatus } from "@/components/ui";

const VERDICT = {
  aguardar: { label: "Aguardar", tone: "neutral" },
  manter: { label: "Manter", tone: "ok" },
  trocar: { label: "Trocar", tone: "err" },
  sem_dados: { label: "Sem dados", tone: "neutral" },
} as const;

export default function Analise() {
  const d = useData();
  const status = useStatus();
  const [sync, setSync] = useState<{ loading: boolean; msg: string; tone: "ok" | "err" }>({ loading: false, msg: "", tone: "ok" });
  const [busy, setBusy] = useState<string | null>(null);
  const now = new Date();
  const alerts = operationAlerts({ metrics: d.metrics, seeds: d.seeds, posts: d.posts, now });

  const setM = (id: string, patch: Partial<AdMetric>) =>
    update((x) => ({
      ...x,
      metrics: x.metrics.map((m) => {
        if (m.id !== id) return m;
        const n = { ...m, ...patch, atualizadoEm: nowIso() };
        if (n.fonte === "manual" && ("cliques" in patch || "impressoes" in patch)) n.ctr = n.impressoes > 0 ? +((n.cliques / n.impressoes) * 100).toFixed(2) : 0;
        return n;
      }),
    }));

  const add = () =>
    update((x) => ({
      ...x,
      metrics: [...x.metrics, { id: uid(), adId: "", nome: "", campanha: "reconhecimento", status: "ACTIVE", noArDesde: new Date().toISOString().slice(0, 10), impressoes: 0, alcance: 0, frequencia: 0, cliques: 0, ctr: 0, gasto: 0, conversas: 0, atualizadoEm: nowIso(), fonte: "manual" }],
    }));

  const sincronizar = async () => {
    setSync({ loading: true, msg: "", tone: "ok" });
    try {
      const r = await fetch("/api/meta/insights");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const ads = j.ads as { adId: string; nome: string; campanha: string; status: string; criadoEm: string | null; impressoes: number; alcance: number; frequencia: number; cliques: number; ctr: number; gasto: number; conversas: number }[];
      update((x) => {
        const manuais = x.metrics.filter((m) => m.fonte === "manual");
        const anteriores = new Map(x.metrics.filter((m) => m.fonte === "api").map((m) => [m.adId, m]));
        const fromApi: AdMetric[] = ads.map((a) => ({
          id: anteriores.get(a.adId)?.id ?? uid(),
          adId: a.adId,
          nome: a.nome,
          campanha: a.campanha,
          status: a.status,
          noArDesde: anteriores.get(a.adId)?.noArDesde ?? a.criadoEm,
          impressoes: a.impressoes, alcance: a.alcance, frequencia: a.frequencia, cliques: a.cliques, ctr: a.ctr, gasto: a.gasto, conversas: a.conversas,
          atualizadoEm: nowIso(),
          fonte: "api",
        }));
        return { ...x, metrics: [...fromApi, ...manuais], stepsDone: { ...x.stepsDone, analise: true } };
      });
      setSync({ loading: false, msg: `${ads.length} anúncio(s) atualizados (últimos 7 dias).`, tone: "ok" });
    } catch (e) {
      setSync({ loading: false, msg: e instanceof Error ? e.message : String(e), tone: "err" });
    }
  };

  const toggle = async (m: AdMetric) => {
    const next = m.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    if (next === "PAUSED" && d.metrics.filter((x) => x.status === "ACTIVE" && x.campanha === m.campanha).length <= 1 && !confirm("Este é o último anúncio ativo desta campanha. O método pede nunca ficar sem semente ativa. Pausar mesmo assim?")) return;
    if (m.fonte === "manual" || !m.adId) return setM(m.id, { status: next });
    setBusy(m.id);
    try {
      const r = await fetch("/api/meta/ad-status", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: m.adId, status: next }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setM(m.id, { status: next });
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const camps = [...new Set(d.metrics.map((m) => m.campanha))];

  return (
    <>
      <PageHeader title="Plano 5 · Análise do tráfego" desc={`O número mais importante é o CTR. Abaixo de ${RULES.ctrMinimo}% em ${RULES.diasParaAvaliar} dias, a semente precisa ser trocada. Mantenha ${RULES.sementesAtivasMin}–${RULES.sementesAtivasMax} ativas por campanha.`}>
        {status?.meta.ok && <Button variant="primary" disabled={sync.loading} onClick={sincronizar}><RefreshCw size={15} className={sync.loading ? "animate-spin" : ""} /> Atualizar da Meta</Button>}
        <Button onClick={add}><Plus size={15} /> Anúncio manual</Button>
      </PageHeader>
      {sync.msg && <div className="mb-3"><Notice tone={sync.tone}>{sync.msg}</Notice></div>}
      {!status?.meta.ok && <div className="mb-3"><Notice>Sem a Meta conectada, copie do Gerenciador (coluna “Últimos 7 dias”) impressões, cliques no link, valor gasto e conversas iniciadas. O CTR é calculado automaticamente.</Notice></div>}
      {alerts.length > 0 && <div className="mb-4 space-y-2">{alerts.map((a, i) => <Notice key={i} tone={a.nivel === "erro" ? "err" : a.nivel === "aviso" ? "warn" : "info"}>{a.texto}</Notice>)}</div>}

      {d.metrics.length === 0 ? <Empty>Nenhum anúncio para analisar ainda.</Empty> : (
        camps.map((camp) => {
          const rows = d.metrics.filter((m) => m.campanha === camp);
          const ativos = rows.filter((m) => m.status === "ACTIVE").length;
          const melhor = rows.filter((m) => m.conversas > 0).sort((a, b) => (costPerConversation(a) ?? 1e9) - (costPerConversation(b) ?? 1e9))[0];
          return (
            <Card key={camp} className="mb-4" title={<span>{camp || "(sem campanha)"} <Badge tone={ativos >= RULES.sementesAtivasMin && ativos <= RULES.sementesAtivasMax ? "ok" : "warn"}>{ativos} ativa(s)</Badge></span>}>
              {melhor && <p className="mb-2 text-sm text-muted">Campeã atual por custo/conversa: <b>{melhor.nome}</b> ({fmtBRL(costPerConversation(melhor)!)})</p>}
              <div className="-mx-4 overflow-x-auto px-4">
                <table className="w-full min-w-[860px] text-sm">
                  <thead className="text-left text-xs text-muted">
                    <tr>
                      <th className="py-2 pr-2">Anúncio / semente</th><th className="pr-2">No ar desde</th><th className="pr-2">Impr.</th><th className="pr-2">Cliques</th><th className="pr-2">CTR</th><th className="pr-2">Gasto</th><th className="pr-2">Conversas</th><th className="pr-2">R$/conversa</th><th className="pr-2">Veredito</th><th></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((m) => {
                      const v = judgeAd(m, now);
                      const cpc = costPerConversation(m);
                      const manual = m.fonte === "manual";
                      const num = (k: keyof AdMetric, w = "w-20") => manual ? <Input type="number" min={0} step="any" className={`${w} !px-2 !py-1`} value={Number(m[k])} onChange={(e) => setM(m.id, { [k]: Number(e.target.value) } as Partial<AdMetric>)} /> : <span>{Number(m[k]).toLocaleString("pt-BR")}</span>;
                      return (
                        <tr key={m.id} className={m.status !== "ACTIVE" ? "opacity-60" : ""}>
                          <td className="py-2 pr-2">
                            {manual ? (
                              <div className="space-y-1">
                                <Input className="!px-2 !py-1" value={m.nome} placeholder="Nome" onChange={(e) => setM(m.id, { nome: e.target.value })} />
                                <Select className="!px-2 !py-1" value={m.campanha} onChange={(e) => setM(m.id, { campanha: e.target.value })}>
                                  <option value="reconhecimento">reconhecimento</option><option value="engajamento">engajamento</option><option value="vendas">vendas</option>
                                </Select>
                              </div>
                            ) : <span className="font-medium">{m.nome}</span>}
                          </td>
                          <td className="pr-2">{manual ? <Input type="date" className="!px-2 !py-1" value={m.noArDesde?.slice(0, 10) ?? ""} onChange={(e) => setM(m.id, { noArDesde: e.target.value })} /> : (m.noArDesde ? new Date(m.noArDesde).toLocaleDateString("pt-BR") : "—")}</td>
                          <td className="pr-2">{num("impressoes")}</td>
                          <td className="pr-2">{num("cliques", "w-16")}</td>
                          <td className="pr-2 font-medium">{fmtPct(m.ctr)}</td>
                          <td className="pr-2">{manual ? num("gasto") : fmtBRL(m.gasto)}</td>
                          <td className="pr-2">{num("conversas", "w-16")}</td>
                          <td className="pr-2">{cpc !== null ? fmtBRL(cpc) : "—"}</td>
                          <td className="pr-2" title={v.motivo}><Badge tone={VERDICT[v.acao].tone}>{VERDICT[v.acao].label}</Badge></td>
                          <td className="whitespace-nowrap">
                            <Button size="sm" disabled={busy === m.id} aria-label={m.status === "ACTIVE" ? "Pausar" : "Ativar"} onClick={() => toggle(m)}>{m.status === "ACTIVE" ? <Pause size={13} /> : <Play size={13} />}</Button>
                            {manual && <Button size="sm" variant="danger" className="ml-1" aria-label="Remover" onClick={() => update((x) => ({ ...x, metrics: x.metrics.filter((y) => y.id !== m.id) }))}><Trash2 size={13} /></Button>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <ul className="mt-3 space-y-1 text-xs text-muted">
                {rows.map((m) => { const v = judgeAd(m, now); return v.acao === "trocar" || v.acao === "aguardar" ? <li key={m.id}><b>{m.nome || "(sem nome)"}:</b> {v.motivo}</li> : null; })}
              </ul>
            </Card>
          );
        })
      )}

      <Card title="Ciclo contínuo" className="mt-2">
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg bg-surface-2 p-3"><p className="font-semibold">Semear</p><p className="text-muted">Crie sementes novas a cada 2–4 semanas, mesmo com boas no ar.</p></div>
          <div className="rounded-lg bg-surface-2 p-3"><p className="font-semibold">Medir</p><p className="text-muted">CTR e custo por conversa, toda semana. Não edite o que está rodando.</p></div>
          <div className="rounded-lg bg-surface-2 p-3"><p className="font-semibold">Renovar</p><p className="text-muted">Desative as fracas e caras; a campeã de hoje cansa amanhã (fadiga).</p></div>
        </div>
      </Card>
    </>
  );
}
