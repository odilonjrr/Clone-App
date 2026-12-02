"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Rocket, ListChecks, Trash2, RefreshCcw } from "lucide-react";
import { nowIso, uid, update, useData } from "@/lib/store";
import { RULES, TRIAD, TRIAD_STEPS, type TriadStage } from "@/lib/method";
import { fmtBRL } from "@/lib/analysis";
import type { CampaignRecord, ConversationTemplate, TriadConfig } from "@/lib/types";
import { AiButton, Badge, Button, Card, CheckItem, CopyButton, Field, Input, Notice, PageHeader, Select, Textarea, useAi, useStatus } from "@/components/ui";

type IgMedia = { id: string; caption?: string; media_type: string; permalink: string; timestamp: string; thumbnail_url?: string; media_url?: string };
const STAGES: TriadStage[] = ["reconhecimento", "engajamento", "vendas"];
const BUDGET_KEY: Record<TriadStage, keyof TriadConfig> = { reconhecimento: "orcamentoReconhecimento", engajamento: "orcamentoEngajamento", vendas: "orcamentoVendas" };

export default function Campanhas() {
  const d = useData();
  const status = useStatus();
  const t = d.triad;
  const region = d.regions.find((r) => r.id === t.regionId);
  const seed = d.seeds.find((s) => s.id === t.seedId);
  const ai = useAi<ConversationTemplate>("conversa");
  const [media, setMedia] = useState<IgMedia[] | null>(null);
  const [mediaErr, setMediaErr] = useState("");
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState<{ tone: "ok" | "err" | "warn"; msg: string } | null>(null);
  const [manualId, setManualId] = useState<string | null>(null);

  const setT = (patch: Partial<TriadConfig>) => update((x) => ({ ...x, triad: { ...x.triad, ...patch } }));
  const setMsg = (patch: Partial<ConversationTemplate>) => setT({ mensagens: { ...t.mensagens, ...patch } });

  const metaOk = Boolean(status?.meta.ok);
  useEffect(() => {
    if (!metaOk) return;
    fetch("/api/meta/media")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setMedia(j.media);
      })
      .catch((e) => setMediaErr(e instanceof Error ? e.message : String(e)));
  }, [metaOk]);

  const total = STAGES.reduce((s, st) => s + Number(t[BUDGET_KEY[st]]), 0);
  const problems = [
    !region && "Escolha a região (lista de CEPs).",
    region && region.ceps.length === 0 && "A região escolhida não tem CEPs.",
    !seed && "Escolha a oferta-semente.",
    ...STAGES.filter((st) => Number(t[BUDGET_KEY[st]]) < RULES.orcamentoMinimoDia).map((st) => `Orçamento de ${TRIAD[st].objetivo} abaixo de R$ ${RULES.orcamentoMinimoDia},00.`),
    !t.destinos.instagram && !t.destinos.messenger && !t.destinos.whatsapp && "Marque pelo menos um destino de mensagem.",
  ].filter(Boolean) as string[];

  const criarApi = async () => {
    if (!region || !seed) return;
    if (!t.igMediaId) return setResult({ tone: "err", msg: "Escolha o post da semente no Instagram." });
    if (!confirm(`Criar 3 campanhas PAUSADAS na sua conta de anúncios, total ${fmtBRL(total)}/dia quando ativadas?`)) return;
    setCreating(true);
    setResult(null);
    try {
      const z = await fetch("/api/meta/zips", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ceps: region.ceps }) });
      const zj = await z.json();
      if (!z.ok) throw new Error(zj.error);
      const res = await fetch("/api/meta/triad", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          regionNome: region.nome || "Região",
          zipKeys: zj.found.map((f: { key: string }) => f.key),
          igMediaId: t.igMediaId,
          seedTitulo: seed.titulo,
          orcamentos: { reconhecimento: t.orcamentoReconhecimento, engajamento: t.orcamentoEngajamento, vendas: t.orcamentoVendas },
          idadeMin: t.idadeMin,
          idadeMax: t.idadeMax,
          destinos: t.destinos,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      const results = j.results as { etapa: string; campaignId?: string; adsetId?: string; adId?: string; erro?: string }[];
      const rec: CampaignRecord = { id: uid(), criadaEm: nowIso(), regionNome: region.nome, seedTitulo: seed.titulo, modo: "api", metaIds: results, checklist: {} };
      update((x) => ({
        ...x,
        campaigns: [rec, ...x.campaigns],
        stepsDone: { ...x.stepsDone, triade: true },
        seeds: x.seeds.map((s) => (s.id === seed.id ? { ...s, igMediaId: t.igMediaId } : s)),
      }));
      const erros = results.filter((r) => r.erro);
      setResult(
        erros.length
          ? { tone: "warn", msg: `Criadas com ${erros.length} erro(s): ${erros.map((e) => `${e.etapa}: ${e.erro}`).join(" | ")}. Termine essas etapas no Gerenciador usando o passo a passo manual.` }
          : { tone: "ok", msg: `Tríade criada e PAUSADA${zj.missing.length ? ` (CEPs não encontrados: ${zj.missing.join(", ")})` : ""}. Agora, no Gerenciador: confira, monte o configurador de conversa com as mensagens abaixo e ative as 3 juntas.` },
      );
    } catch (e) {
      setResult({ tone: "err", msg: e instanceof Error ? e.message : String(e) });
    } finally {
      setCreating(false);
    }
  };

  const iniciarManual = () => {
    const rec: CampaignRecord = { id: uid(), criadaEm: nowIso(), regionNome: region?.nome ?? "", seedTitulo: seed?.titulo ?? "", modo: "manual", metaIds: [], checklist: {} };
    update((x) => ({ ...x, campaigns: [rec, ...x.campaigns] }));
    setManualId(rec.id);
  };
  const manual = d.campaigns.find((c) => c.id === manualId) ?? d.campaigns.find((c) => c.modo === "manual" && Object.keys(c.checklist).length < STAGES.reduce((s, st) => s + TRIAD_STEPS[st].length, 0));

  return (
    <>
      <PageHeader title="Plano 4 · A tríade de campanhas" desc="Três campanhas rodando juntas, na mesma região, com a mesma oferta-semente. Começar só por “Vendas” é o erro clássico: você só aparece na comparação e atrai curiosos." />

      <div className="grid gap-4 md:grid-cols-3">
        {STAGES.map((st) => (
          <div key={st} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Degrau {STAGES.indexOf(st) + 1} · {TRIAD[st].degrau} · {TRIAD[st].objetivo}</p>
            <p className="mt-1 font-semibold">{TRIAD[st].nome}</p>
            <p className="mt-1 text-sm text-muted">{TRIAD[st].papel}</p>
            <p className="mt-2 text-xs">{TRIAD[st].meta} · {TRIAD[st].volume}</p>
            <div className="mt-3">
              <Field label="R$ por dia">
                <Input type="number" min={RULES.orcamentoMinimoDia} step={1} value={Number(t[BUDGET_KEY[st]])} onChange={(e) => setT({ [BUDGET_KEY[st]]: Number(e.target.value) } as Partial<TriadConfig>)} />
              </Field>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">Total: <b>{fmtBRL(total)}/dia</b> · ~{fmtBRL(total * 30)}/mês. Mínimo R$ {RULES.orcamentoMinimoDia},00 por campanha (até 2 anúncios; +R$ 6 por anúncio extra). Primeiro mês = verba de guerra.</p>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="1 · Região e semente">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Região (CEPs)">
              <Select value={t.regionId} onChange={(e) => setT({ regionId: e.target.value })}>
                <option value="">Escolha…</option>
                {d.regions.map((r) => <option key={r.id} value={r.id}>{r.nome || "(sem nome)"} · {r.ceps.length} CEPs</option>)}
              </Select>
            </Field>
            <Field label="Oferta-semente">
              <Select value={t.seedId} onChange={(e) => {
                const s = d.seeds.find((x) => x.id === e.target.value);
                setT({ seedId: e.target.value, igMediaId: s?.igMediaId || t.igMediaId });
              }}>
                <option value="">Escolha…</option>
                {d.seeds.filter((s) => s.status !== "substituida").map((s) => <option key={s.id} value={s.id}>{s.titulo || "(sem título)"}</option>)}
              </Select>
            </Field>
            <Field label="Idade mínima"><Input type="number" min={13} max={65} value={t.idadeMin} onChange={(e) => setT({ idadeMin: Number(e.target.value) })} /></Field>
            <Field label="Idade máxima"><Input type="number" min={13} max={65} value={t.idadeMax} onChange={(e) => setT({ idadeMax: Number(e.target.value) })} /></Field>
          </div>
          <p className="mt-3 text-sm font-medium">Destinos das mensagens</p>
          <div className="flex flex-wrap gap-4 text-sm">
            {(["instagram", "messenger", "whatsapp"] as const).map((k) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" className="accent-[var(--brand)]" checked={t.destinos[k]} onChange={(e) => setT({ destinos: { ...t.destinos, [k]: e.target.checked } })} />
                {k === "instagram" ? "Direct do Instagram" : k === "messenger" ? "Messenger" : "WhatsApp"}
              </label>
            ))}
          </div>
          {d.regions.length === 0 && <p className="mt-3 text-sm">Sem regiões ainda — <Link href="/regioes" className="underline">crie uma</Link>.</p>}
          {d.seeds.length === 0 && <p className="mt-1 text-sm">Sem sementes ainda — <Link href="/sementes" className="underline">crie uma</Link>.</p>}

          {metaOk && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium">Post da semente no Instagram (usar post existente)</p>
              {mediaErr && <Notice tone="err">{mediaErr}</Notice>}
              {!media && !mediaErr && <p className="text-sm text-muted">Carregando seus posts…</p>}
              {media && <MediaPicker media={media} value={t.igMediaId} onChange={(id) => setT({ igMediaId: id })} />}
            </div>
          )}
        </Card>

        <Card title="2 · Configurador de conversa" actions={<AiButton loading={ai.loading} disabled={!status?.ai} onClick={async () => { const r = await ai.run(d.business, seed ? `Oferta-semente: ${seed.oferta}. Benefício: ${seed.beneficio}.` : ""); if (r) setMsg(r); }}>Gerar mensagens</AiButton>}>
          {ai.error && <div className="mb-2"><Notice tone="err">{ai.error}</Notice></div>}
          <div className="space-y-3">
            <MsgField label="[A] Saudação automática" hint="Personalize — não use a padrão." value={t.mensagens.saudacao} onChange={(v) => setMsg({ saudacao: v })} />
            <MsgField label="[B] Resposta rápida (afirmação, não pergunta)" hint={`${t.mensagens.afirmacao.length}/80 · ex.: “Sim! Já quero comprar!”`} value={t.mensagens.afirmacao} onChange={(v) => setMsg({ afirmacao: v.slice(0, 80) })} short />
            <MsgField label="[C] Resposta automática ao toque em [B]" value={t.mensagens.resposta} onChange={(v) => setMsg({ resposta: v })} />
            <MsgField label="[E] Mensagem de acompanhamento (após ~1 dia)" hint="[D] Ative “Mensagem de acompanhamento” no Gerenciador." value={t.mensagens.acompanhamento} onChange={(v) => setMsg({ acompanhamento: v })} />
          </div>
          <p className="mt-3 text-xs text-muted">[F] Salve o modelo com um nome fixo (ex.: “Modelo Semeador”) para reutilizar nas campanhas 2 e 3 em “Modelos salvos”.</p>
        </Card>
      </div>

      <Card title="3 · Criar" className="mt-4">
        {problems.length > 0 && <div className="mb-3 space-y-1">{problems.map((p) => <Notice key={p} tone="warn">{p}</Notice>)}</div>}
        <div className="flex flex-wrap gap-2">
          {metaOk && (
            <Button variant="primary" disabled={creating || problems.length > 0 || !t.igMediaId} onClick={criarApi}>
              <Rocket size={15} /> {creating ? "Criando…" : "Criar as 3 campanhas na Meta (pausadas)"}
            </Button>
          )}
          <Button onClick={iniciarManual} disabled={problems.length > 0}><ListChecks size={15} /> Passo a passo manual no Gerenciador</Button>
        </div>
        {!metaOk && <p className="mt-2 text-sm text-muted">Meta não conectada: use o passo a passo — o app vai marcando o que você já fez.</p>}
        {result && <div className="mt-3"><Notice tone={result.tone}>{result.msg}</Notice></div>}
        <div className="mt-3"><Notice>Campanhas são <b>contínuas</b>: sem data de término. Quem liga e desliga nunca estabiliza. Ignore avisos da Meta sobre público pequeno — o território é delimitado de propósito.</Notice></div>
      </Card>

      <NovaOferta metaOk={metaOk} media={media} />

      {manual && (
        <Card title={`Passo a passo · ${manual.regionNome || "região"} · ${manual.seedTitulo || "semente"}`} className="mt-4">
          <div className="grid gap-4 lg:grid-cols-3">
            {STAGES.map((st) => (
              <div key={st}>
                <p className="mb-1 font-semibold">{TRIAD[st].nome}</p>
                {TRIAD_STEPS[st].map((step, i) => {
                  const key = `${st}:${i}`;
                  return (
                    <CheckItem key={key} checked={Boolean(manual.checklist[key])} label={step}
                      onChange={(v) => update((x) => {
                        const campaigns = x.campaigns.map((c) => (c.id === manual.id ? { ...c, checklist: { ...c.checklist, [key]: v } } : c));
                        const done = campaigns.some((c) => STAGES.every((s) => TRIAD_STEPS[s].every((_, j) => c.checklist[`${s}:${j}`])));
                        return { ...x, campaigns, stepsDone: { ...x.stepsDone, triade: x.stepsDone.triade || done } };
                      })} />
                  );
                })}
              </div>
            ))}
          </div>
          {region && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">CEPs da região: <CopyButton text={region.ceps.join("\n")} label="Copiar CEPs" /></div>}
        </Card>
      )}

      {d.campaigns.length > 0 && (
        <Card title="Histórico" className="mt-4">
          <ul className="divide-y divide-line text-sm">
            {d.campaigns.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <button className="min-w-0 text-left" onClick={() => c.modo === "manual" && setManualId(c.id)}>
                  {new Date(c.criadaEm).toLocaleDateString("pt-BR")} · {c.regionNome || "—"} · {c.seedTitulo || "—"}
                  {c.metaIds.length > 0 && <span className="block text-xs text-muted">{c.metaIds.map((m) => `${m.etapa}: ${m.campaignId ?? "erro"}`).join(" · ")}</span>}
                </button>
                <span className="flex items-center gap-2">
                  <Badge tone={c.modo === "api" ? "brand" : "neutral"}>{c.modo === "api" ? "via API" : "manual"}</Badge>
                  <Button size="sm" variant="danger" aria-label="Remover do histórico" onClick={() => confirm("Remover do histórico do app? (não apaga nada na Meta)") && update((x) => ({ ...x, campaigns: x.campaigns.filter((y) => y.id !== c.id) }))}><Trash2 size={13} /></Button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

function MediaPicker({ media, value, onChange }: { media: IgMedia[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
      {media.map((m) => (
        <button key={m.id} onClick={() => onChange(m.id)} className={`overflow-hidden rounded-lg border-2 text-left ${value === m.id ? "border-brand" : "border-transparent"}`} title={m.caption}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.thumbnail_url || m.media_url} alt={m.caption?.slice(0, 60) || "post"} className="aspect-square w-full object-cover" />
          <span className="block truncate px-1 py-0.5 text-[10px] text-muted">{new Date(m.timestamp).toLocaleDateString("pt-BR")} · {m.media_type}</span>
        </button>
      ))}
    </div>
  );
}

const NOVA_OFERTA_PASSOS = [
  "Publique a oferta nova no Instagram (carrossel ou reels) antes de anunciar",
  "No Gerenciador, abra a campanha [1] SER MAIS CONHECIDO → duplique um conjunto que está rodando (ou crie um novo) — NÃO edite o que está no ar",
  "No conjunto novo: mesma lista de CEPs, mesma frequência 3x/7 dias; troque só o anúncio para “Usar post existente” → o post novo",
  "Repita nas campanhas [2] SER DESEJADO e [3] SER LUCRATIVO (destino em mensagem, mesmo modelo de conversa)",
  "Confira se o orçamento da campanha cobre os anúncios ativos (R$ 6/dia até 2; +R$ 6 por anúncio a mais)",
  "Só depois que a nova estiver no ar, desligue a oferta fraca (Análise → Aprovar rodízio)",
];

/** Rodízio: oferta nova entra num conjunto novo das 3 campanhas existentes. Nunca uma 4ª campanha. */
function NovaOferta({ metaOk, media }: { metaOk: boolean; media: IgMedia[] | null }) {
  const d = useData();
  const [seedId, setSeedId] = useState("");
  const [igMediaId, setIgMediaId] = useState("");
  const [ativar, setAtivar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ tone: "ok" | "err" | "warn"; msg: string } | null>(null);
  const [passos, setPassos] = useState<Record<number, boolean>>({});
  const t = d.triad;
  const region = d.regions.find((r) => r.id === t.regionId);
  const seed = d.seeds.find((s) => s.id === seedId);
  const media_ = igMediaId || seed?.igMediaId || "";

  const enviar = async () => {
    if (!region || !seed || !media_) return;
    if (!confirm(`Colocar “${seed.titulo}” num conjunto novo de cada uma das 3 campanhas${ativar ? " JÁ ATIVO" : " (pausado)"}?`)) return;
    setBusy(true);
    setRes(null);
    try {
      const z = await fetch("/api/meta/zips", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ceps: region.ceps }) });
      const zj = await z.json();
      if (!z.ok) throw new Error(zj.error);
      const r = await fetch("/api/meta/offer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          regionNome: region.nome || "Região", zipKeys: zj.found.map((f: { key: string }) => f.key), igMediaId: media_, seedTitulo: seed.titulo,
          orcamentos: { reconhecimento: 0, engajamento: 0, vendas: 0 }, idadeMin: t.idadeMin, idadeMax: t.idadeMax, destinos: t.destinos, ativar,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const results = j.results as { etapa: string; erro?: string }[];
      update((x) => ({
        ...x,
        seeds: x.seeds.map((s) => (s.id === seed.id ? { ...s, igMediaId: media_, status: ativar ? "no_ar" : s.status, noArDesde: ativar ? nowIso() : s.noArDesde } : s)),
        campaigns: [{ id: uid(), criadaEm: nowIso(), regionNome: region.nome, seedTitulo: `${seed.titulo} (oferta nova)`, modo: "api", metaIds: results, checklist: {} }, ...x.campaigns],
      }));
      const erros = results.filter((x) => x.erro);
      setRes(erros.length ? { tone: "warn", msg: `Com erro em: ${erros.map((e) => `${e.etapa}: ${e.erro}`).join(" | ")}` } : { tone: "ok", msg: ativar ? "Oferta nova no ar nas 3 campanhas." : "Oferta nova criada PAUSADA nas 3 campanhas. Confira no Gerenciador e ative." });
    } catch (e) {
      setRes({ tone: "err", msg: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card id="nova-oferta" title={<span className="flex items-center gap-2"><RefreshCcw size={16} /> Rodízio · colocar oferta nova</span>} className="mt-4">
      <p className="mb-3 text-sm text-muted">Oferta nova entra <b>num conjunto novo</b> dentro das 3 campanhas que já existem — sem mexer no que está dando resultado e sem criar uma 4ª campanha. Usa a região e os destinos configurados acima.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Oferta nova">
          <Select value={seedId} onChange={(e) => { setSeedId(e.target.value); setIgMediaId(""); }}>
            <option value="">Escolha…</option>
            {d.seeds.filter((s) => s.status === "rascunho" || s.status === "publicada").map((s) => <option key={s.id} value={s.id}>{s.titulo || "(sem título)"}</option>)}
          </Select>
        </Field>
        <Field label="Região"><Input readOnly value={region ? `${region.nome} · ${region.ceps.length} CEPs` : "Escolha a região no passo 1"} /></Field>
      </div>
      {metaOk ? (
        <>
          {media && seed && <div className="mt-3"><p className="mb-2 text-sm font-medium">Post da oferta nova</p><MediaPicker media={media} value={media_} onChange={setIgMediaId} /></div>}
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[var(--brand)]" checked={ativar} onChange={(e) => setAtivar(e.target.checked)} /> Já entrar ativa (as campanhas já estão rodando)</label>
          <div className="mt-3"><Button variant="primary" disabled={busy || !seed || !region || !media_} onClick={enviar}><Rocket size={15} /> {busy ? "Enviando…" : "Colocar nas 3 campanhas"}</Button></div>
          {res && <div className="mt-3"><Notice tone={res.tone}>{res.msg}</Notice></div>}
        </>
      ) : (
        <div className="mt-3">
          {NOVA_OFERTA_PASSOS.map((p, i) => <CheckItem key={i} checked={!!passos[i]} label={p} onChange={(v) => setPassos({ ...passos, [i]: v })} />)}
        </div>
      )}
    </Card>
  );
}

function MsgField({ label, hint, value, onChange, short }: { label: string; hint?: string; value: string; onChange: (v: string) => void; short?: boolean }) {
  return (
    <Field label={label} hint={hint}>
      <div className="flex gap-2">
        {short ? <Input value={value} onChange={(e) => onChange(e.target.value)} /> : <Textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} />}
        {value && <CopyButton text={value} label="" />}
      </div>
    </Field>
  );
}
