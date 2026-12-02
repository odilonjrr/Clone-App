// Funções puras de análise — testadas em analysis.test.ts.
import { RULES, PROFILE_CHECKS, SEED_CHECKS, LEVELS } from "./method.ts";
import type { AdMetric, AppData, Post, Seed } from "./types.ts";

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
/** Nota do perfil de 0 a 10 (uma casa decimal). */
export const profileNota = (a: Record<string, boolean>) => Math.round(profileScore(a)) / 10;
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

// ---------- TPS e rodízio semanal ----------

/** TPS = conversas iniciadas ÷ pessoas alcançadas × 100. Null sem alcance. */
export function tps(conversas: number, alcance: number): number | null {
  return alcance > 0 ? +((conversas / alcance) * 100).toFixed(2) : null;
}

export type TpsNivel = "bom" | "aceitavel" | "trocar";
export function tpsNivel(v: number, bom = RULES.tpsBom, aceitavel = RULES.tpsAceitavel): TpsNivel {
  return v >= bom ? "bom" : v >= aceitavel ? "aceitavel" : "trocar";
}

/** Nome da oferta a partir do nome do anúncio ("Oferta · etapa" → "Oferta"). */
export function offerKey(nomeAnuncio: string): string {
  return (nomeAnuncio.split(" · ")[0] || nomeAnuncio).trim() || "(sem nome)";
}

export type OfferRow = {
  oferta: string;
  ads: AdMetric[];
  alcance: number;
  conversas: number;
  gasto: number;
  tps: number | null;
  nivel: TpsNivel | null;
  dias: number | null; // há quantos dias a oferta roda (anúncio mais antigo)
  pronta: boolean; // já tem os dias mínimos para avaliar
};

export type Rotation = {
  ofertas: OfferRow[];
  ficam: OfferRow[];
  saem: OfferRow[];
  aguardam: OfferRow[];
  tpsSemana: number | null;
  /** Se todas as ofertas avaliadas saírem, a conta ficaria sem anúncio: a nova precisa entrar antes. */
  precisaNovaAntes: boolean;
};

/** Agrupa os anúncios ATIVOS por oferta (a mesma oferta roda nas 3 campanhas) e decide o rodízio.
 *  Obs.: somar o alcance das 3 campanhas conta a mesma pessoa mais de uma vez — é uma aproximação. */
export function weeklyRotation(metrics: AdMetric[], now: Date): Rotation {
  const ativos = metrics.filter((m) => m.status === "ACTIVE");
  const groups = new Map<string, AdMetric[]>();
  for (const m of ativos) {
    const k = offerKey(m.nome);
    groups.set(k, [...(groups.get(k) ?? []), m]);
  }
  const ofertas: OfferRow[] = [...groups].map(([oferta, ads]) => {
    const alcance = ads.reduce((a, m) => a + m.alcance, 0);
    const conversas = ads.reduce((a, m) => a + m.conversas, 0);
    const gasto = ads.reduce((a, m) => a + m.gasto, 0);
    const v = tps(conversas, alcance);
    const datas = ads.map((m) => m.noArDesde).filter((x): x is string => !!x);
    const dias = datas.length ? Math.max(...datas.map((d) => daysBetween(d, now))) : null;
    return { oferta, ads, alcance, conversas, gasto, tps: v, nivel: v === null ? null : tpsNivel(v), dias, pronta: dias === null || dias >= RULES.rodizioDias };
  });
  ofertas.sort((a, b) => (b.tps ?? -1) - (a.tps ?? -1));
  const aguardam = ofertas.filter((o) => !o.pronta || o.tps === null);
  const saem = ofertas.filter((o) => o.pronta && o.nivel === "trocar");
  const ficam = ofertas.filter((o) => !aguardam.includes(o) && !saem.includes(o));
  const alc = ofertas.reduce((a, o) => a + o.alcance, 0);
  const conv = ofertas.reduce((a, o) => a + o.conversas, 0);
  return { ofertas, ficam, saem, aguardam, tpsSemana: tps(conv, alc), precisaNovaAntes: saem.length > 0 && ficam.length + aguardam.length === 0 };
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

// ---------- Missões, pontos e nível ----------

export type Mission = { id: string; titulo: string; desc: string; href: string; pontos: number; feito: boolean; semanal: boolean };

export function missions(d: AppData, now: Date): Mission[] {
  const week = weekDays(now);
  const seteDias = now.getTime() - 7 * DAY;
  const feedSemana = d.posts.some((p) => p.tipo !== "story" && p.status === "publicado" && p.publicadoEm && week.includes(isoDate(new Date(p.publicadoEm))));
  const diasStories = new Set(d.posts.filter((p) => p.tipo === "story" && week.includes(p.data)).map((p) => p.data)).size;
  const noAr = d.seeds.filter((s) => s.status === "no_ar").length;
  const ultimaAnalise = d.metrics.map((m) => new Date(m.atualizadoEm).getTime()).sort().at(-1) ?? 0;
  const ultimoRodizio = d.rodizios.map((r) => new Date(r.data).getTime()).sort().at(-1) ?? 0;
  const auditOk = d.auditoria.saude !== null && d.auditoria.saude >= 90 && !!d.auditoria.data && new Date(d.auditoria.data).getTime() >= seteDias;
  const m = (id: string, titulo: string, desc: string, href: string, pontos: number, feito: boolean, semanal = false): Mission => ({ id, titulo, desc, href, pontos, feito, semanal });
  return [
    m("negocio", "Cadastrar o negócio", "Nome e segmento preenchidos.", "/configuracoes", 20, !!(d.business.nome && d.business.segmento)),
    m("perfil", "Perfil nota 8+", "Check-up do Instagram com nota 8 ou mais.", "/perfil", 30, profileNota(d.profile.answers) >= 8),
    m("concorrentes", "Espionar 3 concorrentes", "Três fichas na Biblioteca de Anúncios.", "/concorrentes", 20, d.competitors.length >= 3),
    m("semente", "Primeira oferta-semente", "Uma semente com checklist 80%+.", "/sementes", 30, d.seeds.some((s) => seedScore(s) >= 80)),
    m("regiao", "Demarcar a região", "Uma região com CEPs.", "/regioes", 20, d.regions.some((r) => r.ceps.length > 0)),
    m("triade", "Montar as 3 campanhas", "Estrutura criada (API ou passo a passo).", "/campanhas", 50, d.campaigns.length > 0),
    m("sementes_ar", `Manter ${RULES.sementesAtivasMin}–${RULES.sementesAtivasMax} ofertas no ar`, "Ofertas com status “no ar”.", "/sementes", 30, noAr >= RULES.sementesAtivasMin && noAr <= RULES.sementesAtivasMax, true),
    m("feed", "Post no feed da semana", "Pelo menos 1 publicado nesta semana.", "/posts", 20, feedSemana, true),
    m("stories", `Stories em ${RULES.storiesPorSemana} dias`, "Planejados no calendário desta semana.", "/stories", 20, diasStories >= RULES.storiesPorSemana, true),
    m("analise", "Ler os números da semana", "Métricas atualizadas nos últimos 7 dias.", "/analise", 20, ultimaAnalise >= seteDias, true),
    m("rodizio", "Fazer o rodízio de ofertas", "Rodízio aprovado nos últimos 7 dias.", "/analise", 30, ultimoRodizio >= seteDias, true),
    m("auditoria", "Saúde do tráfego 90%+", "Auditoria feita nos últimos 7 dias.", "/auditoria", 40, auditOk, true),
  ];
}

export function level(pontos: number): { nome: string; proximo: { nome: string; faltam: number } | null } {
  let i = 0;
  for (let j = 0; j < LEVELS.length; j++) if (pontos >= LEVELS[j].min) i = j;
  const nx = LEVELS[i + 1];
  return { nome: LEVELS[i].nome, proximo: nx ? { nome: nx.nome, faltam: nx.min - pontos } : null };
}
