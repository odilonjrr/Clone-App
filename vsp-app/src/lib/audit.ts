// Auditoria da estrutura de campanhas contra as regras do método.
// Função pura (testada em audit.test.ts). Os dados vêm de meta.ts → auditSnapshot().
import { AUDIT_CHECKS, RULES, type TriadStage } from "./method.ts";
import { minBudgetForAds } from "./analysis.ts";

export type AuditCampaign = {
  id: string;
  name: string;
  objective: string;
  status: string; // effective_status
  dailyBudget: number | null; // R$
  lifetimeBudget: number | null; // R$
  stopTime: string | null;
};

export type AuditAdset = {
  id: string;
  campaignId: string;
  name: string;
  status: string;
  optimizationGoal: string;
  destinationType: string | null;
  frequency: { max: number; days: number } | null;
  hasZips: boolean;
  hasCityOrRadius: boolean;
  platforms: string[] | null; // null = posicionamento automático
  endTime: string | null;
};

export type AuditAd = { id: string; campaignId: string; adsetId: string; status: string };

export type AuditSnapshot = { campaigns: AuditCampaign[]; adsets: AuditAdset[]; ads: AuditAd[] };

export type AuditItem = { id: string; titulo: string; ajuda: string; ok: boolean; detalhe: string };

export type AuditResult = {
  itens: AuditItem[];
  saude: number; // 0–100
  triade: Partial<Record<TriadStage, AuditCampaign>>;
};

const STAGE_KEYS: Record<TriadStage, { chave: string; objetivo: string }> = {
  reconhecimento: { chave: "SER MAIS CONHECIDO", objetivo: "OUTCOME_AWARENESS" },
  engajamento: { chave: "SER DESEJADO", objetivo: "OUTCOME_ENGAGEMENT" },
  vendas: { chave: "SER LUCRATIVO", objetivo: "OUTCOME_SALES" },
};
const STAGES = Object.keys(STAGE_KEYS) as TriadStage[];

const isActive = (s: string) => s === "ACTIVE";
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

/** Encontra a campanha de cada degrau pelo nome (prefere a ativa). */
export function findTriad(campaigns: AuditCampaign[]): Partial<Record<TriadStage, AuditCampaign>> {
  const out: Partial<Record<TriadStage, AuditCampaign>> = {};
  for (const st of STAGES) {
    const hits = campaigns.filter((c) => norm(c.name).includes(STAGE_KEYS[st].chave));
    out[st] = hits.find((c) => isActive(c.status)) ?? hits[0];
  }
  return out;
}

const MESSAGING = (d: string | null) => !!d && (d.startsWith("MESSAGING") || ["WHATSAPP", "INSTAGRAM_DIRECT", "MESSENGER"].includes(d));

export function auditTriad(snap: AuditSnapshot): AuditResult {
  const triade = findTriad(snap.campaigns);
  const found = STAGES.filter((s) => triade[s]).map((s) => ({ stage: s, c: triade[s]! }));
  const triadIds = new Set(found.map((f) => f.c.id));
  const adsetsOf = (cid: string) => {
    const all = snap.adsets.filter((a) => a.campaignId === cid);
    const act = all.filter((a) => isActive(a.status));
    return act.length ? act : all;
  };
  const activeAdsOf = (cid: string) => snap.ads.filter((a) => a.campaignId === cid && isActive(a.status)).length;
  const missing = STAGES.filter((s) => !triade[s]).map((s) => `[${STAGES.indexOf(s) + 1}] ${STAGE_KEYS[s].chave}`);
  const nome = (st: TriadStage) => `[${STAGES.indexOf(st) + 1}]`;

  const checks: Record<string, () => { ok: boolean; detalhe: string }> = {
    tres_campanhas: () => ({ ok: missing.length === 0, detalhe: missing.length ? `Não encontrada: ${missing.join(", ")}.` : "As 3 campanhas foram encontradas." }),
    todas_ativas: () => {
      const off = found.filter((f) => !isActive(f.c.status)).map((f) => nome(f.stage));
      return { ok: missing.length === 0 && off.length === 0, detalhe: off.length ? `Desligada(s): ${off.join(", ")}.` : missing.length ? "Falta campanha." : "As 3 estão rodando." };
    },
    sem_quarta: () => {
      const extra = snap.campaigns.filter((c) => isActive(c.status) && !triadIds.has(c.id));
      return { ok: found.length > 0 && extra.length === 0, detalhe: extra.length ? `Campanha(s) extra ativa(s): ${extra.map((c) => c.name).join(", ")}.` : "Nenhuma campanha fora da estrutura." };
    },
    objetivos: () => {
      const bad = found.filter((f) => f.c.objective !== STAGE_KEYS[f.stage].objetivo).map((f) => `${nome(f.stage)} está como ${f.c.objective}`);
      return { ok: found.length === 3 && bad.length === 0, detalhe: bad.length ? bad.join("; ") + "." : found.length === 3 ? "Objetivos corretos." : "Falta campanha." };
    },
    orcamento: () => {
      const bad = found.filter((f) => f.c.lifetimeBudget || (f.c.dailyBudget ?? 0) < RULES.orcamentoMinimoDia).map((f) => (f.c.lifetimeBudget ? `${nome(f.stage)} usa orçamento vitalício` : f.c.dailyBudget === null ? `${nome(f.stage)} sem orçamento na campanha` : `${nome(f.stage)} com R$ ${f.c.dailyBudget}/dia`));
      return { ok: found.length === 3 && bad.length === 0, detalhe: bad.length ? bad.join("; ") + "." : found.length === 3 ? "Orçamentos diários ok." : "Falta campanha." };
    },
    sem_termino: () => {
      const bad = found.filter((f) => f.c.stopTime || adsetsOf(f.c.id).some((a) => a.endTime)).map((f) => nome(f.stage));
      return { ok: found.length > 0 && bad.length === 0, detalhe: bad.length ? `Com data de término: ${bad.join(", ")}.` : "Nenhuma data de término." };
    },
    frequencia: () => {
      const c = triade.reconhecimento;
      if (!c) return { ok: false, detalhe: "Campanha [1] não encontrada." };
      const sets = adsetsOf(c.id);
      const bad = sets.filter((a) => a.optimizationGoal !== "REACH" || !a.frequency || a.frequency.max > RULES.frequenciaMax || a.frequency.days < RULES.frequenciaDias);
      return { ok: sets.length > 0 && bad.length === 0, detalhe: sets.length === 0 ? "Sem conjuntos." : bad.length ? `Conjunto(s) fora da regra: ${bad.map((a) => a.name).join(", ")}.` : "Alcance com frequência controlada." };
    },
    destino_mensagem: () => {
      const sets = (["engajamento", "vendas"] as TriadStage[]).flatMap((s) => (triade[s] ? adsetsOf(triade[s]!.id) : []));
      const bad = sets.filter((a) => a.optimizationGoal !== "CONVERSATIONS" || !MESSAGING(a.destinationType));
      return { ok: !!triade.engajamento && !!triade.vendas && sets.length > 0 && bad.length === 0, detalhe: bad.length ? `Fora de “conversas em mensagem”: ${bad.map((a) => a.name).join(", ")}.` : sets.length ? "Destino em mensagem." : "Sem conjuntos." };
    },
    regiao_cep: () => {
      const sets = found.flatMap((f) => adsetsOf(f.c.id));
      const bad = sets.filter((a) => !a.hasZips || a.hasCityOrRadius);
      return { ok: sets.length > 0 && bad.length === 0, detalhe: bad.length ? `Sem CEP ou com cidade/raio: ${bad.map((a) => a.name).join(", ")}.` : sets.length ? "Só CEPs." : "Sem conjuntos." };
    },
    sem_audience_network: () => {
      const sets = found.flatMap((f) => adsetsOf(f.c.id));
      const bad = sets.filter((a) => !a.platforms || a.platforms.includes("audience_network"));
      return { ok: sets.length > 0 && bad.length === 0, detalhe: bad.length ? `Com Audience Network ou posicionamento automático: ${bad.map((a) => a.name).join(", ")}.` : sets.length ? "Posicionamentos ok." : "Sem conjuntos." };
    },
    anuncio_ativo: () => {
      const bad = found.filter((f) => activeAdsOf(f.c.id) === 0).map((f) => nome(f.stage));
      return { ok: found.length === 3 && bad.length === 0, detalhe: bad.length ? `Sem anúncio rodando: ${bad.join(", ")}.` : found.length === 3 ? "Todas com anúncio." : "Falta campanha." };
    },
    orcamento_por_anuncio: () => {
      const bad = found
        .filter((f) => f.c.dailyBudget !== null && f.c.dailyBudget < minBudgetForAds(activeAdsOf(f.c.id)))
        .map((f) => `${nome(f.stage)}: ${activeAdsOf(f.c.id)} anúncios pedem R$ ${minBudgetForAds(activeAdsOf(f.c.id))}/dia`);
      return { ok: found.length > 0 && bad.length === 0, detalhe: bad.length ? bad.join("; ") + "." : "Orçamento suficiente." };
    },
  };

  const itens = AUDIT_CHECKS.map((c) => ({ ...c, ...(checks[c.id]?.() ?? { ok: false, detalhe: "" }) }));
  const saude = Math.round((itens.filter((i) => i.ok).length / itens.length) * 100);
  return { itens, saude, triade };
}
