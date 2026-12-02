// Tipos compartilhados entre o cliente (armazenamento local) e o servidor (APIs).

export type Business = {
  nome: string;
  segmento: string; // ex.: "pizzaria", "salão de beleza", "pediatra"
  cidade: string;
  bairros: string;
  publico: string; // quem compra
  diferencial: string;
  whatsapp: string;
  instagram: string; // @ do perfil
  tom: string; // ex.: "descontraído", "acolhedor"
};

export type ProfileCheck = {
  answers: Record<string, boolean>;
  username: string;
  nomePerfil: string;
  bio: string;
  notes: string;
};

export type CompetitorLevel = "nao_anuncia" | "fraco" | "pesado" | "nao_verificado";

export type Competitor = {
  id: string;
  nome: string;
  instagram: string;
  direto: boolean; // concorrente direto ou indireto
  nivel: CompetitorLevel;
  qtdAnuncios: string;
  ofertas: string;
  observacoes: string;
  verificadoEm: string | null;
};

export type Seed = {
  id: string;
  titulo: string; // nome curto da oferta-semente
  oferta: string; // o que exatamente é oferecido
  beneficio: string; // benefício específico
  gatilhoComentario: string; // chamada para comentar (nome, código secreto etc.)
  cta: string; // chamada para mensagem
  formato: "carrossel" | "reels";
  checklist: Record<string, boolean>;
  status: "rascunho" | "publicada" | "no_ar" | "pausada" | "substituida";
  igMediaId: string; // id do post no Instagram quando publicado
  igPermalink: string;
  criadaEm: string;
  noArDesde: string | null;
};

export type Slide = { titulo: string; texto: string };

export type Post = {
  id: string;
  tipo: "carrossel" | "reels" | "story" | "imagem";
  tema: string;
  data: string; // YYYY-MM-DD planejada
  slides: Slide[];
  legenda: string;
  roteiro: string; // reels/stories
  seedId: string | null; // se este post é uma oferta-semente
  status: "ideia" | "pronto" | "publicado";
  imageUrls: string; // URLs públicas (uma por linha) para publicar via API
  igMediaId: string;
  publicadoEm: string | null;
};

export type Region = {
  id: string;
  nome: string;
  estado: string;
  cidade: string;
  ceps: string[]; // 5 primeiros dígitos
  observacoes: string;
};

export type TriadConfig = {
  regionId: string;
  seedId: string;
  igMediaId: string;
  orcamentoReconhecimento: number; // R$ por dia
  orcamentoEngajamento: number;
  orcamentoVendas: number;
  idadeMin: number;
  idadeMax: number;
  destinos: { instagram: boolean; messenger: boolean; whatsapp: boolean };
  mensagens: ConversationTemplate;
};

export type ConversationTemplate = {
  saudacao: string; // [A]
  afirmacao: string; // [B] botão de resposta rápida (afirmação, não pergunta)
  resposta: string; // [C]
  acompanhamento: string; // [E] após ~1 dia
};

export type CampaignRecord = {
  id: string;
  criadaEm: string;
  regionNome: string;
  seedTitulo: string;
  modo: "api" | "manual";
  metaIds: { etapa: string; campaignId?: string; adsetId?: string; adId?: string }[];
  checklist: Record<string, boolean>;
};

// Métricas de um anúncio (vindas da API ou digitadas à mão a partir do Gerenciador).
export type AdMetric = {
  id: string;
  adId: string; // id na Meta, quando houver
  nome: string;
  campanha: string; // "reconhecimento" | "engajamento" | "vendas" ou nome livre
  status: "ACTIVE" | "PAUSED" | string;
  noArDesde: string | null; // data em que começou a rodar
  impressoes: number;
  alcance: number;
  frequencia: number;
  cliques: number;
  ctr: number; // %
  gasto: number; // R$
  conversas: number;
  atualizadoEm: string;
  fonte: "api" | "manual";
};

export type JournalEntry = { id: string; data: string; texto: string };

// Registro de cada rodízio semanal aprovado.
export type RotationRecord = { id: string; data: string; sairam: string[]; tpsSemana: number | null };

// Última auditoria da conta (saúde do tráfego).
export type AuditRecord = {
  data: string | null;
  saude: number | null; // 0–100
  fonte: "api" | "manual";
  marcados: Record<string, boolean>; // checklist manual
};

export type AppData = {
  version: 1;
  business: Business;
  profile: ProfileCheck;
  competitors: Competitor[];
  seeds: Seed[];
  posts: Post[];
  regions: Region[];
  triad: TriadConfig;
  campaigns: CampaignRecord[];
  metrics: AdMetric[];
  stepsDone: Record<string, boolean>;
  journal: JournalEntry[];
  rodizios: RotationRecord[];
  auditoria: AuditRecord;
};
