# Semeador

App pessoal para aplicar, no dia a dia, o método do *Playbook VSP (Venda Sem Parar)* num negócio local:
otimizar o perfil, espionar concorrentes, criar ofertas-semente, planejar e escrever posts e stories,
demarcar a região por CEP e montar/gerenciar a **tríade de campanhas** (Reconhecimento + Engajamento + Vendas)
no Meta Ads — com análise de CTR e troca de sementes.

> Uso pessoal. O conteúdo do método pertence ao autor do playbook; o app traz só checklists e regras
> resumidas para execução. Para entender o porquê de cada passo, leia o playbook original.

## O que o app faz

| Tela | O que tem |
| --- | --- |
| Painel | Nível e pontos, TPS da semana (“temperatura”), saúde do tráfego, missões, progresso nas 8 etapas, alertas |
| O método | Resumo de bolso: Teoria dos Degraus (Conhecer → Confiar → Comprar), TPS e rodízio, repetição, jornada, regras de análise, FAQ |
| Perfil | Diagnóstico do Instagram com nota de 0 a 10 (13 pontos) e o que arrumar primeiro; rascunho de @, nome e bio; sugestões com IA |
| Concorrentes | Ficha por concorrente, link direto para a Biblioteca de Anúncios, situação e oportunidade |
| Ofertas-semente | Cadastro com checklist dos 7 erros + requisitos; ideias com IA; vira post com 1 clique |
| Posts e calendário | Calendário semanal; editor de carrossel/reels com IA; slides 1080×1350 exportados em PNG; publicação no Instagram via API |
| Stories | Roteiro de 5 dias com IA, banco de ideias, envio para o calendário |
| Regiões (CEPs) | Cola o texto de sites de CEP e o app limpa para 5 dígitos; verificação na Meta |
| Campanhas | Tríade (um degrau por campanha): orçamentos (mín. R$ 6/dia cada), região, semente, mensagens do configurador de conversa (IA), **criação via API** (tudo pausado) ou **passo a passo manual** com checklist |
| Campanhas · Rodízio | Oferta nova entra **num conjunto novo** dentro das 3 campanhas existentes (via API ou checklist) — nunca uma 4ª campanha |
| Análise e rodízio | Métricas de 7 dias (API ou digitadas), **TPS** por anúncio e por oferta, CTR, custo por conversa, **rodízio semanal** (fica / sai / aguarda) com “Aprovar rodízio” |
| Saúde do tráfego | Auditoria da conta em 12 itens do método (automática pela API ou checklist manual), com % de saúde |
| Configurações | Dados do negócio, status das conexões, backup/restauração em JSON |

Sem nenhuma chave configurada o app funciona inteiro em **modo manual**. As chaves só ligam a IA e a Meta.

## Como rodar

Requer Node.js 20+.

```bash
cd vsp-app
npm install
cp .env.example .env.local   # preencha o que quiser usar
npm run dev                  # abre em http://localhost:3000
```

Para usar no celular na mesma rede Wi-Fi: `npm run dev -- -H 0.0.0.0` e abra `http://IP-DO-COMPUTADOR:3000`.

Se for publicar na internet (ex.: Vercel), **defina `APP_PASSWORD`** — sem ela qualquer pessoa com o link
poderia usar suas chaves e criar anúncios na sua conta.

### Onde ficam os dados

No navegador (localStorage). Exporte um backup em *Configurações → Backup* de vez em quando e para trocar de aparelho.
As chaves de API ficam só no servidor (`.env.local`), nunca no navegador.

## Ligar a IA (textos)

Crie uma chave em console.anthropic.com e coloque em `ANTHROPIC_API_KEY`. O modelo padrão é `claude-opus-5-5`
(troque com `AI_MODEL`). A IA escreve carrosséis, legendas, roteiros de reels e stories, ideias de semente,
sugestões de perfil e as mensagens automáticas do anúncio — sempre seguindo as regras da semente
(uma oferta específica, sem spoiler, sem cara de panfleto, CTA para mensagem e chamada para comentar).

## Ligar a Meta (anúncios e Instagram)

1. Instagram como **conta profissional**, ligado a uma **Página do Facebook**.
2. Em developers.facebook.com crie um app do tipo *Business* e adicione os produtos *Marketing API* e *Instagram Graph API*.
3. No Business Manager crie um **usuário do sistema**, dê acesso à conta de anúncios, à Página e ao Instagram, e gere um token com:
   `ads_management`, `ads_read`, `business_management`, `pages_show_list`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`.
4. Preencha no `.env.local`: `META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID` (sem `act_`), `META_PAGE_ID`, `META_IG_USER_ID`.
5. Abra *Configurações* — o app mostra se a conexão funcionou e o que falta.

### O que a integração faz

- **Cria a tríade** com os parâmetros do método: campanha com orçamento diário (CBO), sem data de término,
  região por CEP (resolvidos pela busca de localizações da Meta), posicionamentos sem Audience Network,
  Reconhecimento com alcance e frequência máx. 3 a cada 7 dias, Engajamento e Vendas otimizados para conversas
  em mensagem, e o **mesmo post existente do Instagram** como anúncio nas três.
  **Tudo nasce PAUSADO** — você confere no Gerenciador, monta o configurador de conversa com as mensagens
  geradas no app e ativa as três juntas.
- **Lê métricas** (últimos 7 dias por anúncio: impressões, cliques, CTR, gasto, conversas iniciadas) e **pausa/ativa** anúncios.
- **Publica** imagem ou carrossel no Instagram a partir de URLs públicas das imagens.

### TPS e rodízio

TPS = conversas iniciadas ÷ pessoas alcançadas × 100. O app soma a mesma oferta nas 3 campanhas
(pelo nome do anúncio, no formato `Oferta · etapa`) e, depois de 7 dias, classifica: **Bom ≥ 1,00**,
**Aceitável ≥ 0,50**, abaixo disso **Trocar**. Essas faixas são uma referência inicial, não vêm do
playbook — ajuste `tpsBom` e `tpsAceitavel` em `src/lib/method.ts` com os seus números.
Somar o alcance das 3 campanhas conta a mesma pessoa mais de uma vez; é uma aproximação.

### Limitações conhecidas

- A Meta muda nomes de campos com frequência. A criação via API **não foi testada contra uma conta real**
  durante o desenvolvimento; se alguma etapa falhar, o app mostra o erro da Meta e o passo a passo manual cobre o resto.
  A versão da API é configurável em `META_API_VERSION`.
- O configurador de conversa (mensagens automáticas) e o “permitir 5% em posicionamentos excluídos” são feitos no Gerenciador.
- O Instagram só publica imagens que estejam em URL pública https; reels/vídeo: publique pelo app do Instagram.
- O Instagram não aceita agendamento pela API: o calendário organiza, e você publica no dia.
- Região: você cola os CEPs (o app não escolhe CEPs pelo mapa da cidade).
- Missões e pontos são só seus, no seu navegador; não há ranking entre negócios.
- No iPhone, para usar como app: abra no Safari → Compartilhar → “Adicionar à Tela de Início”.

## Desenvolvimento

```bash
npm test        # regras de análise (CEPs, orçamento, veredito de CTR, alertas)
npm run lint
npm run build
```

Código principal: `src/lib/method.ts` (regras e checklists), `src/lib/analysis.ts` (cálculos),
`src/lib/meta.ts` (Marketing/Graph API), `src/lib/ai.ts` (geração de texto), `src/app/*` (telas).
