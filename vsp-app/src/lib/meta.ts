import "server-only";
// Cliente mínimo da Graph API / Marketing API da Meta.
// Tudo que é criado nasce PAUSADO: você revisa no Gerenciador de Anúncios e ativa.
// IMPORTANTE: a Meta muda campos com frequência. Se uma chamada falhar, a mensagem de
// erro da Meta é mostrada no app e o modo manual (checklist) continua disponível.

const VERSION = process.env.META_API_VERSION || "v24.0";
const BASE = `https://graph.facebook.com/${VERSION}`;

export type MetaEnv = { token: string; adAccount: string; pageId: string; igUserId: string };

export function metaEnv(): MetaEnv | null {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) return null;
  return {
    token,
    adAccount: (process.env.META_AD_ACCOUNT_ID || "").replace(/^act_/, ""),
    pageId: process.env.META_PAGE_ID || "",
    igUserId: process.env.META_IG_USER_ID || "",
  };
}

export class MetaError extends Error {
  constructor(message: string, public detail?: unknown) {
    super(message);
  }
}

type Params = Record<string, string | number | boolean | object | undefined>;

function encode(params: Params): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    p.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
  }
  return p;
}

async function call<T>(method: "GET" | "POST", path: string, env: MetaEnv, params: Params = {}): Promise<T> {
  const body = encode({ ...params, access_token: env.token });
  const url = method === "GET" ? `${BASE}/${path}?${body}` : `${BASE}/${path}`;
  const res = await fetch(url, {
    method,
    body: method === "POST" ? body : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string; error_user_msg?: string; error_user_title?: string } } & T;
  if (!res.ok || json.error) {
    const e = json.error;
    throw new MetaError(e?.error_user_msg || e?.message || `Erro ${res.status} na Meta`, e);
  }
  return json;
}

const reais = (v: number) => Math.round(v * 100); // a API usa centavos

// ---------- Leitura básica ----------

export async function checkConnection(env: MetaEnv) {
  const me = await call<{ id: string; name: string }>("GET", "me", env, { fields: "id,name" });
  const account = env.adAccount
    ? await call<{ name: string; currency: string; account_status: number }>("GET", `act_${env.adAccount}`, env, { fields: "name,currency,account_status" })
    : null;
  return { me, account };
}

export async function searchZips(env: MetaEnv, ceps: string[]) {
  const found: { cep: string; key: string; nome: string }[] = [];
  const missing: string[] = [];
  for (const cep of ceps) {
    const r = await call<{ data: { key: string; name: string; primary_city?: string; region?: string }[] }>("GET", "search", env, {
      type: "adgeolocation",
      location_types: ["zip"],
      q: cep,
      country_code: "BR",
      limit: 5,
    });
    const hit = r.data.find((d) => d.name.replace(/\D/g, "").startsWith(cep)) ?? r.data[0];
    if (hit) found.push({ cep, key: hit.key, nome: [hit.name, hit.primary_city, hit.region].filter(Boolean).join(" · ") });
    else missing.push(cep);
  }
  return { found, missing };
}

export type IgMedia = { id: string; caption?: string; media_type: string; media_url?: string; thumbnail_url?: string; permalink: string; timestamp: string; like_count?: number; comments_count?: number };

export async function listIgMedia(env: MetaEnv): Promise<IgMedia[]> {
  if (!env.igUserId) throw new MetaError("Defina META_IG_USER_ID para listar seus posts.");
  const r = await call<{ data: IgMedia[] }>("GET", `${env.igUserId}/media`, env, {
    fields: "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count",
    limit: 30,
  });
  return r.data;
}

// ---------- Publicação no Instagram ----------

async function waitContainer(env: MetaEnv, id: string) {
  for (let i = 0; i < 20; i++) {
    const s = await call<{ status_code?: string }>("GET", id, env, { fields: "status_code" });
    if (!s.status_code || s.status_code === "FINISHED") return;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new MetaError(`A Meta não conseguiu processar a mídia (${s.status_code}).`);
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new MetaError("A Meta demorou demais para processar a mídia. Tente publicar de novo em alguns minutos.");
}

/** Publica imagem única ou carrossel (2 a 10 imagens). As URLs precisam ser públicas (https). */
export async function publishToInstagram(env: MetaEnv, imageUrls: string[], caption: string) {
  if (!env.igUserId) throw new MetaError("Defina META_IG_USER_ID para publicar.");
  if (imageUrls.length === 0) throw new MetaError("Informe pelo menos uma URL de imagem pública.");
  if (imageUrls.length > 10) throw new MetaError("O carrossel aceita no máximo 10 imagens.");
  let creationId: string;
  if (imageUrls.length === 1) {
    const c = await call<{ id: string }>("POST", `${env.igUserId}/media`, env, { image_url: imageUrls[0], caption });
    creationId = c.id;
  } else {
    const children: string[] = [];
    for (const url of imageUrls) {
      const c = await call<{ id: string }>("POST", `${env.igUserId}/media`, env, { image_url: url, is_carousel_item: true });
      children.push(c.id);
    }
    for (const id of children) await waitContainer(env, id);
    const c = await call<{ id: string }>("POST", `${env.igUserId}/media`, env, { media_type: "CAROUSEL", children: children.join(","), caption });
    creationId = c.id;
  }
  await waitContainer(env, creationId);
  const pub = await call<{ id: string }>("POST", `${env.igUserId}/media_publish`, env, { creation_id: creationId });
  const info = await call<{ permalink?: string }>("GET", pub.id, env, { fields: "permalink" }).catch(() => ({ permalink: "" }));
  return { id: pub.id, permalink: info.permalink || "" };
}

// ---------- Tríade de campanhas ----------

export type TriadInput = {
  regionNome: string;
  zipKeys: string[];
  igMediaId: string;
  seedTitulo: string;
  orcamentos: { reconhecimento: number; engajamento: number; vendas: number };
  idadeMin: number;
  idadeMax: number;
  destinos: { instagram: boolean; messenger: boolean; whatsapp: boolean };
};

type Stage = "reconhecimento" | "engajamento" | "vendas";

const STAGES: Record<Stage, { nome: string; objective: string }> = {
  reconhecimento: { nome: "[1] SER MAIS CONHECIDO", objective: "OUTCOME_AWARENESS" },
  engajamento: { nome: "[2] SER DESEJADO", objective: "OUTCOME_ENGAGEMENT" },
  vendas: { nome: "[3] SER LUCRATIVO", objective: "OUTCOME_SALES" },
};

function destinationType(d: TriadInput["destinos"]): string {
  const ig = d.instagram, ms = d.messenger, wa = d.whatsapp;
  if (ig && ms && wa) return "MESSAGING_INSTAGRAM_DIRECT_MESSENGER_WHATSAPP";
  if (ig && ms) return "MESSAGING_INSTAGRAM_DIRECT_MESSENGER";
  if (ig && wa) return "MESSAGING_INSTAGRAM_DIRECT_WHATSAPP";
  if (ms && wa) return "MESSAGING_MESSENGER_WHATSAPP";
  if (wa) return "WHATSAPP";
  if (ig) return "INSTAGRAM_DIRECT";
  return "MESSENGER";
}

function ctaFor(d: TriadInput["destinos"]) {
  // A Meta escolhe o app de destino quando há vários; o tipo de CTA segue o principal.
  if (d.whatsapp && !d.instagram && !d.messenger) return { type: "WHATSAPP_MESSAGE" };
  if (d.instagram && !d.messenger && !d.whatsapp) return { type: "INSTAGRAM_MESSAGE" };
  return { type: "MESSAGE_PAGE" };
}

function targeting(input: TriadInput) {
  return {
    geo_locations: { zips: input.zipKeys.map((key) => ({ key })) },
    age_min: input.idadeMin,
    age_max: input.idadeMax,
    // Posicionamentos manuais: sem Audience Network ("apps e sites").
    publisher_platforms: ["facebook", "instagram", "messenger"],
    facebook_positions: ["feed", "story", "facebook_reels", "search"],
    instagram_positions: ["stream", "story", "reels", "explore", "explore_home"],
    messenger_positions: ["story"],
    targeting_automation: { advantage_audience: 0 },
  };
}

export type TriadResult = { etapa: Stage; campaignId?: string; adsetId?: string; adId?: string; erro?: string }[];

export async function createTriad(env: MetaEnv, input: TriadInput): Promise<TriadResult> {
  if (!env.adAccount || !env.pageId || !env.igUserId) {
    throw new MetaError("Defina META_AD_ACCOUNT_ID, META_PAGE_ID e META_IG_USER_ID antes de criar campanhas.");
  }
  if (input.zipKeys.length === 0) throw new MetaError("Nenhum CEP válido encontrado na Meta para essa região.");
  const act = `act_${env.adAccount}`;
  const start = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  // Criativo único reaproveitado nas 3 campanhas (mesmo post = comentários e curtidas concentrados).
  const creative = await call<{ id: string }>("POST", `${act}/adcreatives`, env, {
    name: `Semente · ${input.seedTitulo}`,
    object_id: env.pageId,
    instagram_user_id: env.igUserId,
    source_instagram_media_id: input.igMediaId,
    call_to_action: ctaFor(input.destinos),
    contextual_multi_ads: { enroll_status: "OPT_OUT" },
  });

  const results: TriadResult = [];
  for (const etapa of ["reconhecimento", "engajamento", "vendas"] as Stage[]) {
    const r: TriadResult[number] = { etapa };
    results.push(r);
    try {
      const camp = await call<{ id: string }>("POST", `${act}/campaigns`, env, {
        name: `${STAGES[etapa].nome} · ${input.regionNome}`,
        objective: STAGES[etapa].objective,
        status: "PAUSED",
        special_ad_categories: [],
        daily_budget: reais(input.orcamentos[etapa]),
        bid_strategy: "LOWEST_COST_WITHOUT_CAP",
      });
      r.campaignId = camp.id;

      const adset: Params =
        etapa === "reconhecimento"
          ? {
              optimization_goal: "REACH",
              billing_event: "IMPRESSIONS",
              frequency_control_specs: [{ event: "IMPRESSIONS", interval_days: 7, max_frequency: 3 }],
              promoted_object: { page_id: env.pageId },
            }
          : {
              optimization_goal: "CONVERSATIONS",
              billing_event: "IMPRESSIONS",
              destination_type: destinationType(input.destinos),
              promoted_object: { page_id: env.pageId },
            };

      const as = await call<{ id: string }>("POST", `${act}/adsets`, env, {
        name: `${input.regionNome} · ${etapa}`,
        campaign_id: camp.id,
        status: "PAUSED",
        start_time: start, // sem end_time: campanha contínua
        targeting: targeting(input),
        ...adset,
      });
      r.adsetId = as.id;

      const ad = await call<{ id: string }>("POST", `${act}/ads`, env, {
        name: `${input.seedTitulo} · ${etapa}`,
        adset_id: as.id,
        creative: { creative_id: creative.id },
        status: "PAUSED",
      });
      r.adId = ad.id;
    } catch (e) {
      r.erro = e instanceof Error ? e.message : String(e);
    }
  }
  return results;
}

// ---------- Métricas e status ----------

export type AdInsight = {
  adId: string;
  nome: string;
  campanha: string;
  status: string;
  criadoEm: string | null;
  impressoes: number;
  alcance: number;
  frequencia: number;
  cliques: number;
  ctr: number;
  gasto: number;
  conversas: number;
};

export async function adInsights(env: MetaEnv, datePreset = "last_7d"): Promise<AdInsight[]> {
  if (!env.adAccount) throw new MetaError("Defina META_AD_ACCOUNT_ID.");
  const act = `act_${env.adAccount}`;
  const ads = await call<{ data: { id: string; name: string; effective_status: string; created_time: string; campaign?: { name: string } }[] }>(
    "GET",
    `${act}/ads`,
    env,
    { fields: "id,name,effective_status,created_time,campaign{name}", limit: 200, effective_status: ["ACTIVE", "PAUSED", "CAMPAIGN_PAUSED", "ADSET_PAUSED"] },
  );
  const ins = await call<{ data: Record<string, unknown>[] }>("GET", `${act}/insights`, env, {
    level: "ad",
    date_preset: datePreset,
    fields: "ad_id,impressions,reach,frequency,clicks,ctr,spend,actions",
    limit: 500,
  });
  const byAd = new Map(ins.data.map((d) => [String(d.ad_id), d]));
  return ads.data.map((a) => {
    const d = byAd.get(a.id) ?? {};
    const actions = (d.actions as { action_type: string; value: string }[] | undefined) ?? [];
    const conv = actions.find((x) => x.action_type === "onsite_conversion.messaging_conversation_started_7d");
    return {
      adId: a.id,
      nome: a.name,
      campanha: a.campaign?.name ?? "",
      status: a.effective_status === "ACTIVE" ? "ACTIVE" : "PAUSED",
      criadoEm: a.created_time ?? null,
      impressoes: Number(d.impressions ?? 0),
      alcance: Number(d.reach ?? 0),
      frequencia: Number(d.frequency ?? 0),
      cliques: Number(d.clicks ?? 0),
      ctr: Number(d.ctr ?? 0),
      gasto: Number(d.spend ?? 0),
      conversas: Number(conv?.value ?? 0),
    };
  });
}

export async function setStatus(env: MetaEnv, objectId: string, status: "ACTIVE" | "PAUSED") {
  return call<{ success: boolean }>("POST", objectId, env, { status });
}
