// Funções puras de análise — testadas em analysis.test.ts.
import { RULES, PROFILE_CHECKS, SEED_CHECKS } from "./method.ts";
import type { AdMetric, Post, Seed } from "./types.ts";

export const DAY = 24 * 60 * 60 * 1000;

export function daysBetween(fromIso: string, to: Date): number {
  return Math.floor((to.getTime() - new Date(fromIso).getTime()) / DAY);
}

/** Normaliza uma lista colada de CEPs: aceita "04102-000", "04102", vírgulas, quebras de linha.
 *  Devolve os 5 primeiros dígitos, sem repetição, na ordem em que aparecem. */
export function parseCeps(raw: string): { ceps: string[]; invalidos: string[] } {
  const parts = raw.split(/[\s,;]+/).map((p) => p.trim()).filter(Boolean);
  const ceps: string[] = [];
  const invalidos: string[] = [];
  for (const p of parts) {
    const digits = p.replace(/\D/g, "");
    if (digits.length === 5 || digits.length === 8) {
      const five = digits.slice(0, 5);
      if (!ceps.includes(five)) ceps.push(five);
    } else {
      invalidos.push(p);
    }
  }
  return { ceps, invalidos };
}

/** Orçamento diário mínimo de um conjunto, dado o número de anúncios. */
export function minBudgetForAds(numAds: number): number {
  const extra = Math.max(0, numAds - RULES.anunciosPorOrcamentoMinimo);
  return RULES.orcamentoMinimoDia * (1 + extra);
}

export function score(answers: Record<string, boolean>, ids: { id: string }[]): number {
  if (ids.length === 0) return 0;
  const ok = ids.filter((c) => answers[c.id]).length;
  return Math.round((ok / ids.length) * 100);
}

export const profileScore = (a: Record<string, boolean>) => score(a, PROFILE_CHECKS);
export const seedScore = (s: Pick<Seed, "checklist">) => score(s.checklist, SEED_CHECKS);

export type SeedVerdict = {
  acao: "aguardar" | "manter" | "trocar" | "sem_dados";
  motivo: string;
};

/** Regra de ouro: CTR abaixo do mínimo após 7 dias rodando → trocar. Antes disso, aguardar. */
export function judgeAd(m: AdMetric, now: Date, ctrMin = RULES.ctrMinimo): SeedVerdict {
  if (m.impressoes <= 0) return { acao: "sem_dados", motivo: "Sem impressões ainda." };
  const dias = m.noArDesde ? daysBetween(m.noArDesde, now) : null;
  if (dias !== null && dias < RULES.diasParaAvaliar) {
    return { acao: "aguardar", motivo: `Rodando há ${dias} dia(s). Avalie após ${RULES.diasParaAvaliar} dias — e não edite, isso reinicia o aprendizado.` };
  }
  if (m.ctr < ctrMin) {
    return { acao: "trocar", motivo: `CTR ${fmtPct(m.ctr)} abaixo de ${fmtPct(ctrMin)}. Desative e coloque uma semente nova no lugar (sem ficar sem anúncio ativo).` };
  }
  return { acao: "manter", motivo: `CTR ${fmtPct(m.ctr)} dentro da referência.` };
}

export function costPerConversation(m: AdMetric): number | null {
  return m.conversas > 0 ? m.gasto / m.conversas : null;
}

export type Alert = { nivel: "info" | "aviso" | "erro"; texto: string };

/** Alertas gerais da operação: quantidade de sementes, renovação, frequência de posts. */
export function operationAlerts(input: { metrics: AdMetric[]; seeds: Seed[]; posts: Post[]; now: Date }): Alert[] {
  const { metrics, seeds, posts, now } = input;
  const alerts: Alert[] = [];

  const ativos = metrics.filter((m) => m.status === "ACTIVE");
  const porCampanha = new Map<string, number>();
  for (const m of ativos) porCampanha.set(m.campanha, (porCampanha.get(m.campanha) ?? 0) + 1);
  for (const [camp, n] of porCampanha) {
    if (n < RULES.sementesAtivasMin) alerts.push({ nivel: "aviso", texto: `“${camp}” tem ${n} semente(s) ativa(s). O ideal é ${RULES.sementesAtivasMin} a ${RULES.sementesAtivasMax}.` });
    if (n > RULES.sementesAtivasMax) alerts.push({ nivel: "info", texto: `“${camp}” tem ${n} sementes ativas. Desative as mais caras e fracas até ficar com ${RULES.sementesAtivasMax}.` });
  }
  if (metrics.length > 0 && ativos.length === 0) {
    alerts.push({ nivel: "erro", texto: "Nenhum anúncio ativo. O método pede campanhas contínuas — nunca fique sem semente rodando." });
  }

  const ultimaSemente = seeds
    .map((s) => s.criadaEm)
    .sort()
    .at(-1);
  if (seeds.length === 0) {
    alerts.push({ nivel: "aviso", texto: "Você ainda não tem ofertas-semente. Crie a primeira em Sementes." });
  } else if (ultimaSemente && daysBetween(ultimaSemente, now) > RULES.renovarSementesDias[1]) {
    alerts.push({ nivel: "aviso", texto: `A semente mais nova tem ${daysBetween(ultimaSemente, now)} dias. Crie novas a cada 2–4 semanas: sementes cansam (fadiga).` });
  }

  const seteDiasAtras = new Date(now.getTime() - 7 * DAY);
  const feedSemana = posts.filter(
    (p) => p.tipo !== "story" && p.status === "publicado" && p.publicadoEm && new Date(p.publicadoEm) >= seteDiasAtras,
  ).length;
  if (posts.length > 0 && feedSemana < RULES.postsFeedPorSemana) {
    alerts.push({ nivel: "aviso", texto: "Nenhum post no feed nos últimos 7 dias. Regra: publicar pelo menos 1 por semana." });
  }
  return alerts;
}

/** Datas (YYYY-MM-DD) da semana de segunda a domingo que contém `d`. */
export function weekDays(d: Date): string[] {
  const day = (d.getDay() + 6) % 7; // 0 = segunda
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
  return Array.from({ length: 7 }, (_, i) => isoDate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
}

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function fmtPct(n: number): string {
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

export function fmtBRL(n: number): string {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Link de busca na Biblioteca de Anúncios da Meta (todos os anúncios, Brasil). */
export function adLibraryUrl(q: string): string {
  const params = new URLSearchParams({
    active_status: "active",
    ad_type: "all",
    country: "BR",
    q,
    search_type: "keyword_unordered",
    media_type: "all",
  });
  return `https://www.facebook.com/ads/library/?${params.toString()}`;
}
