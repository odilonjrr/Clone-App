import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Business } from "./types";

const MODEL = process.env.AI_MODEL || "claude-opus-5-5";

export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

// Regras do método em forma de instrução para o modelo. Texto fixo (fica no cache de prompt).
const SYSTEM = `Você escreve conteúdo de Instagram e anúncios para negócios e serviços LOCAIS no Brasil, em português do Brasil.

Princípios que guiam tudo o que você escreve:
- Repetição vence: o negócio precisa ser visto várias vezes, de vários jeitos. Percepção + frequência geram desejo.
- A jornada de compra é descoberta → busca ativa → comparação → compra. O conteúdo deve provocar a descoberta (mostrar o problema/necessidade e que o negócio é a melhor opção), não só competir em preço.
- Teoria dos Degraus: a pessoa da região sobe três degraus — Conhecer, Confiar, Comprar. Cada oferta roda nos três ao mesmo tempo, então precisa funcionar para quem nunca viu o negócio e também para quem já está quase comprando.
- O que se mede é a TPS (conversas iniciadas ÷ pessoas alcançadas): o texto existe para fazer a pessoa CHAMAR no WhatsApp/Direct, não para ganhar clique.
- Oferta-semente: UMA oferta específica, com benefício claro, usada como chamariz para trazer cliente novo e gerar a primeira experiência. Não precisa dar lucro sozinha.
- Erros proibidos numa oferta-semente: oferta só de preço/desconto; anúncio genérico ou institucional listando vários produtos; imagem única (prefira carrossel ou reels); entregar tudo na arte (condições, preços e detalhes técnicos ficam para a conversa); faltar chamada para ação; cara de panfleto.
- Sempre: chamada para mandar mensagem (WhatsApp/Direct) — nunca link externo — e uma chamada para comentar que provoque curiosidade ou memorização (nome da loja, do produto, um código secreto).
- Tom de conteúdo orgânico, humano, de quem conversa com o vizinho. Nada de autoelogio vazio ("o melhor da cidade", "qualidade e excelência").
- Seja específico ao segmento e ao bairro do negócio. Nunca invente prêmios, números, depoimentos ou preços que não foram informados; quando precisar de um dado que não tem, use um marcador entre colchetes, ex.: [preço], [endereço].`;

function businessBlock(b: Business): string {
  return [
    `Negócio: ${b.nome || "[nome]"}`,
    `Segmento: ${b.segmento || "[segmento]"}`,
    `Cidade/bairros: ${[b.cidade, b.bairros].filter(Boolean).join(" — ") || "[local]"}`,
    `Público: ${b.publico || "[público]"}`,
    `Diferencial: ${b.diferencial || "[diferencial]"}`,
    `Instagram: ${b.instagram || "[@]"}`,
    `Tom de voz: ${b.tom || "próximo e direto"}`,
  ].join("\n");
}

const slide = z.object({ titulo: z.string(), texto: z.string() });

export const SCHEMAS = {
  carrossel: z.object({
    slides: z.array(slide).describe("5 a 8 slides. Slide 1 = gancho forte; último = chamada para mensagem + chamada para comentar."),
    legenda: z.string(),
    sugestaoVisual: z.string().describe("Como fotografar/montar as imagens, em 2-3 frases."),
  }),
  reels: z.object({
    gancho: z.string().describe("Primeiros 3 segundos."),
    roteiro: z.array(z.object({ cena: z.string(), fala: z.string() })),
    legenda: z.string(),
  }),
  stories: z.object({
    dias: z.array(
      z.object({
        dia: z.string(),
        sequencia: z.array(z.object({ tipo: z.string().describe("foto, vídeo, enquete, caixinha, quiz..."), texto: z.string() })),
      }),
    ),
  }),
  sementes: z.object({
    ideias: z.array(
      z.object({
        titulo: z.string(),
        oferta: z.string(),
        beneficio: z.string(),
        gatilhoComentario: z.string(),
        cta: z.string(),
        porque: z.string().describe("Por que atrai cliente novo nesse segmento."),
      }),
    ),
  }),
  perfil: z.object({
    username: z.array(z.string()).describe("3 sugestões de @"),
    nomePerfil: z.array(z.string()).describe("3 sugestões no formato Marca | O que faz"),
    bio: z.array(z.string()).describe("3 bios de até 150 caracteres: o que faz, para quem, onde, CTA"),
    destaques: z.array(z.string()),
    postFixado: z.string().describe("Roteiro de um carrossel para fixar: apresentação, principal produto, prova social."),
  }),
  conversa: z.object({
    saudacao: z.string().describe("Mensagem automática ao abrir a conversa. Personalizada, curta."),
    afirmacao: z.string().describe("Botão de resposta rápida: uma AFIRMAÇÃO que leva à compra, até 80 caracteres, não uma pergunta."),
    resposta: z.string().describe("Resposta automática quando o cliente toca no botão."),
    acompanhamento: z.string().describe("Mensagem de acompanhamento enviada ~1 dia depois se a pessoa não escreveu."),
  }),
  legenda: z.object({ legendas: z.array(z.string()).describe("3 opções") }),
} as const;

export type AiKind = keyof typeof SCHEMAS;

const TASKS: Record<AiKind, string> = {
  carrossel: "Escreva um carrossel para o feed.",
  reels: "Escreva um roteiro de reels de 15 a 30 segundos.",
  stories: "Monte sequências de stories para os dias pedidos (padrão: 5 dias úteis), 3 a 6 stories por dia, misturando bastidores, prova social, interação (enquete/caixinha) e lembrete da oferta.",
  sementes: "Sugira 5 ofertas-semente diferentes para este negócio.",
  perfil: "Faça sugestões para otimizar o perfil do Instagram deste negócio.",
  conversa: "Escreva as mensagens automáticas do configurador de conversa do anúncio de mensagem.",
  legenda: "Escreva legendas para o post descrito.",
};

export async function generate(kind: AiKind, business: Business, pedido: string) {
  const client = new Anthropic();
  const schema = SCHEMAS[kind];
  const message = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(schema) },
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: `${TASKS[kind]}\n\n<negocio>\n${businessBlock(business)}\n</negocio>\n\n<pedido>\n${pedido || "(sem detalhes extras)"}\n</pedido>`,
      },
    ],
  });
  if (message.stop_reason === "refusal") throw new Error("O modelo recusou este pedido. Reformule e tente de novo.");
  if (message.stop_reason === "max_tokens") throw new Error("Resposta longa demais. Peça menos itens.");
  if (!message.parsed_output) throw new Error("A IA não devolveu o formato esperado. Tente de novo.");
  return message.parsed_output as z.infer<(typeof SCHEMAS)[typeof kind]>;
}
