// Regras e checklists do método, reescritos como itens acionáveis para o app.
// Os números (R$ 6/dia, 3x a cada 7 dias, CTR 1,5%, 3–5 sementes, 7 dias)
// são os parâmetros do playbook; ajuste em um só lugar se o seu caso pedir.

export const RULES = {
  orcamentoMinimoDia: 6, // R$ por campanha/conjunto
  anunciosPorOrcamentoMinimo: 2, // até 2 anúncios no mínimo; depois +R$6 por anúncio
  frequenciaMax: 3,
  frequenciaDias: 7,
  ctrMinimo: 1.5, // %, referência geral; varia por segmento
  diasParaAvaliar: 7,
  sementesAtivasMin: 3,
  sementesAtivasMax: 5,
  renovarSementesDias: [14, 28] as const,
  postsFeedPorSemana: 1,
  storiesPorSemana: 5,
  // TPS = conversas iniciadas ÷ pessoas alcançadas × 100.
  // As faixas abaixo são uma referência inicial (não vêm do playbook): ajuste com os seus números.
  tpsBom: 1.0,
  tpsAceitavel: 0.5,
  rodizioDias: 7, // a cada 7 dias: oferta fraca sai, oferta nova entra
};

// Etapas na ordem do playbook. "id" é usado para marcar progresso.
export const STEPS = [
  { id: "conceito", titulo: "Entender o conceito", href: "/metodo", desc: "Repetição, Percepção + Frequência = Desejo, e a jornada de compra." },
  { id: "negocio", titulo: "Cadastrar o negócio", href: "/configuracoes", desc: "Nome, segmento, bairros e público — a IA usa isso em tudo." },
  { id: "perfil", titulo: "Plano 1 · Otimizar o perfil", href: "/perfil", desc: "Check-up de @, nome, bio, foto, destaques, fixados e tipo de conta." },
  { id: "concorrentes", titulo: "Plano 2 · Espionar concorrentes", href: "/concorrentes", desc: "Biblioteca de Anúncios: quem anuncia, como e com quais ofertas." },
  { id: "sementes", titulo: "Plano 3 · Criar ofertas-semente", href: "/sementes", desc: "Ofertas específicas, sem erros, publicadas como carrossel ou reels." },
  { id: "regiao", titulo: "Demarcar o território (CEPs)", href: "/regioes", desc: "Lista de CEPs de 5 dígitos dos bairros que você quer dominar." },
  { id: "triade", titulo: "Plano 4 · Montar a tríade", href: "/campanhas", desc: "Reconhecimento + Engajamento + Vendas, juntos, mesma região e semente." },
  { id: "analise", titulo: "Plano 5 · Analisar e renovar", href: "/analise", desc: "TPS, CTR, custo por conversa e rodízio semanal das ofertas." },
] as const;

export const PROFILE_CHECKS: { id: string; grupo: string; texto: string; dica: string }[] = [
  { id: "username", grupo: "Ser encontrado", texto: "@ fácil de digitar e lembrar", dica: "Evite muitos números, símbolos e grafias difíceis." },
  { id: "nome", grupo: "Ser encontrado", texto: "Nome do perfil diz o que você é", dica: "Formato: Marca | O que faz (+ cidade se for local). Esse campo conta na busca." },
  { id: "bio_oque", grupo: "Bio", texto: "Bio diz o que o negócio faz", dica: "Em uma linha, sem frase de efeito vazia." },
  { id: "bio_quem", grupo: "Bio", texto: "Bio diz para quem é", dica: "" },
  { id: "bio_onde", grupo: "Bio", texto: "Bio diz onde fica (se é local)", dica: "" },
  { id: "bio_cta", grupo: "Bio", texto: "Bio tem chamada para ação (WhatsApp/link)", dica: "" },
  { id: "foto", grupo: "Aparência", texto: "Foto de perfil legível", dica: "Negócio: logo simples. Profissional: rosto, boa luz. Artesanal/atendimento: mostre o dono." },
  { id: "destaques", grupo: "Aparência", texto: "Destaques organizados", dica: "Depoimentos, apresentação, produtos/cardápio, bastidores, dúvidas, como comprar. Capas simples." },
  { id: "fixados", grupo: "Aparência", texto: "Post fixado estratégico", dica: "Funciona como a fachada: apresenta o negócio, o principal produto e prova social forte." },
  { id: "conta_prof", grupo: "Configuração", texto: "Conta Profissional ou Comercial", dica: "Nunca pessoal — sem isso não há anúncios nem métricas." },
  { id: "nao_catalogo", grupo: "Conteúdo", texto: "Feed não parece catálogo de preços", dica: "Misture prova social, bastidores, dicas e ofertas." },
  { id: "stories", grupo: "Rotina", texto: "Stories todos (ou quase todos) os dias úteis", dica: "" },
  { id: "feed_semanal", grupo: "Rotina", texto: "Pelo menos 1 post no feed por semana", dica: "Prefira carrossel (ou reels, se você é bom em vídeo)." },
];

// Os 7 erros a evitar numa oferta-semente + os 3 requisitos da estrutura.
export const SEED_CHECKS: { id: string; texto: string; ajuda: string }[] = [
  { id: "especifica", texto: "Oferece UMA coisa com benefício específico", ajuda: "Nada de listar vários produtos ou anúncio institucional." },
  { id: "nao_so_preco", texto: "Não é só preço/desconto", ajuda: "Pode ser promoção, mas o perfil não pode virar catálogo de descontos." },
  { id: "formato", texto: "Formato carrossel ou reels", ajuda: "Imagem única segura pouco a atenção e encarece o tráfego." },
  { id: "sem_spoiler", texto: "Não entrega tudo na arte", ajuda: "Condições, preços e detalhes técnicos vão para a conversa, não para a peça." },
  { id: "tem_cta", texto: "Tem chamada para ação clara", ajuda: "A pessoa precisa saber o que fazer: mandar mensagem." },
  { id: "organico", texto: "Parece conteúdo, não panfleto", ajuda: "Quanto menos cara de propaganda escancarada, melhor." },
  { id: "plano_b", texto: "Você sabe o que ajustar se flopar", ajuda: "Defina antes: troca de capa, de gancho ou da própria oferta." },
  { id: "post_existente", texto: "Vai rodar como post já publicado no Instagram", ajuda: "Concentra curtidas, comentários e views num único post." },
  { id: "mensagem_sem_link", texto: "Leva para WhatsApp/Direct/Messenger (sem link)", ajuda: "Para negócio local, link externo derruba o resultado." },
  { id: "chamada_comentario", texto: "Pede um comentário", ajuda: "Nome da loja, do produto, um código secreto — algo para memorizar." },
];

// Checklist manual da tríade (quando não há API conectada).
export type TriadStage = "reconhecimento" | "engajamento" | "vendas";

export const TRIAD: Record<TriadStage, { nome: string; degrau: string; papel: string; objetivo: string; meta: string; cor: string; volume: string }> = {
  reconhecimento: {
    nome: "[1] SER MAIS CONHECIDO",
    degrau: "Conhecer",
    papel: "Provoca a descoberta: alcança quem ainda não te conhece (ou te esqueceu).",
    objetivo: "Reconhecimento",
    meta: "Maximizar o alcance dos anúncios · frequência limite 3x a cada 7 dias",
    cor: "green",
    volume: "Volume alto",
  },
  engajamento: {
    nome: "[2] SER DESEJADO",
    degrau: "Confiar",
    papel: "Ativa o desejo: quem já te viu começa a comentar, perguntar e comprar.",
    objetivo: "Engajamento",
    meta: "Destinos das mensagens · Maximizar o número de conversas",
    cor: "amber",
    volume: "Volume médio",
  },
  vendas: {
    nome: "[3] SER LUCRATIVO",
    degrau: "Comprar",
    papel: "Resgata quem já se engajou e está com pressa de comprar.",
    objetivo: "Vendas",
    meta: "Destinos das mensagens · Maximizar o número de conversas",
    cor: "red",
    volume: "Volume baixo e ocasional",
  },
};

const comum = (stage: TriadStage) => [
  `Nome da campanha: ${TRIAD[stage].nome}`,
  "Orçamento da campanha (Advantage+) ligado, diário, a partir de R$ 6,00",
  "Sem data de término (campanha contínua)",
  "Localizações → Procurar → Localizações salvas → marque a lista de CEPs da região",
  "Nunca digite o nome da cidade nem use raio de alcance",
  "Sugestão de público Advantage+: deixe em branco (não recomendado no método)",
];

const anuncio = [
  "Identidade: Página do Facebook e conta do Instagram corretas",
  "Configuração do anúncio: Usar post existente → aba Instagram → o post da oferta-semente",
  "Desmarque “Anúncios com vários anunciantes”",
  "Chamada para ação: Enviar mensagem (Messenger, Instagram e WhatsApp)",
  "Aprimoramentos de criativo: só “Melhorias no texto” ligado; essenciais (comentários relevantes, aprimorar CTA) ligados",
];

export const TRIAD_STEPS: Record<TriadStage, string[]> = {
  reconhecimento: [
    "Gerenciador de Anúncios → Criar → objetivo Reconhecimento → Continuar",
    ...comum("reconhecimento"),
    "Conjunto: meta de desempenho “Maximizar o alcance dos anúncios”",
    "Controle de frequência: Limite · 3 vezes a cada 7 dias",
    "Criativo dinâmico: desativado",
    "Localizações → Editar → Adicionar localizações em massa → Códigos postais · Brasil → cole os CEPs → salve a lista com o nome da região",
    "Posicionamentos manuais: Facebook, Instagram, Messenger e WhatsApp; DESMARQUE Audience Network",
    "Deixe ativo “permitir até 5% do orçamento em posicionamentos excluídos”",
    ...anuncio,
    "Configurador de conversa → Editar: monte as mensagens geradas ao lado e salve o modelo",
    "Publicar",
  ],
  engajamento: [
    "Criar → objetivo Engajamento → “Campanha de engajamento manual” (se aparecer)",
    ...comum("engajamento"),
    "Conjunto: Local da conversão = Destinos das mensagens · Destino automático · Maximizar o número de conversas",
    "Posicionamentos → Mostrar mais configurações → DESMARQUE “Apps e sites”; deixe ativo o limite de 5%",
    ...anuncio,
    "Configurador de conversa → Modelos salvos → selecione o modelo criado na campanha 1",
    "Publicar",
  ],
  vendas: [
    "Criar → objetivo Vendas → Continuar",
    ...comum("vendas"),
    "Anúncios de catálogo Advantage+: desativado",
    "Conjunto: Destinos das mensagens · Destino automático · Maximizar o número de conversas",
    "Posicionamentos → Mostrar mais configurações → DESMARQUE “Apps e sites”; deixe ativo o limite de 5%",
    ...anuncio,
    "Configurador de conversa → Modelos salvos → o mesmo modelo",
    "Publicar",
  ],
};

export const FAQ = [
  { q: "É o mesmo anúncio nas 3 campanhas?", a: "Sim. A mesma oferta-semente nas três, rodando ao mesmo tempo. Muda o objetivo e o nível de consciência de quem cada uma alcança." },
  { q: "Posso fazer uma campanha primeiro e as outras depois?", a: "Não. A escada só funciona com os três degraus ao mesmo tempo: conhecido → desejado → comprado." },
  { q: "Mais de um anúncio por conjunto?", a: "Sim. R$ 6/dia cobre até 2 anúncios; some R$ 6 por anúncio a mais. Sementes competindo mostram a campeã." },
  { q: "Posso editar um anúncio que está rodando?", a: "Evite. Editar reinicia o aprendizado por mais ~7 dias. Só corrija erro de configuração." },
  { q: "Onde entra uma oferta nova?", a: "Nas 3 campanhas que já existem, cada uma num conjunto novo. Assim a oferta nova não atrapalha o aprendizado do que já está dando resultado." },
  { q: "Posso criar uma 4ª campanha ou começar tudo de novo?", a: "Não. São só as 3 campanhas, uma por degrau, sempre ligadas. O que muda toda semana são as ofertas dentro delas." },
  { q: "O que é TPS?", a: "Taxa de Performance: conversas iniciadas ÷ pessoas alcançadas × 100. Mostra, de cada 100 pessoas que viram a oferta, quantas chamaram você. É o número único para decidir o rodízio." },
  { q: "O anúncio pode levar para um site?", a: "Não. Destino sempre em mensagem (WhatsApp, Direct ou Messenger), nunca em link." },
  { q: "E se o primeiro mês não der retorno?", a: "É a “verba de guerra”: o nome está sendo criado e a conta aprendendo. Mantenha contínuo, atenda bem e fidelize." },
];

export const CONCEPTS = [
  {
    titulo: "Teoria dos Degraus",
    pontos: [
      "Ninguém compra de quem não conhece. A pessoa da sua região sobe três degraus.",
      "Degrau 1 · Conhecer → campanha [1] SER MAIS CONHECIDO: a região vê o seu negócio toda semana, sem cansar ninguém.",
      "Degrau 2 · Confiar → campanha [2] SER DESEJADO: quem já viu comenta, curte e chama; a oferta ganha prova social.",
      "Degrau 3 · Comprar → campanha [3] SER LUCRATIVO: quem já confia recebe a oferta e chama no WhatsApp ou Direct.",
      "Cada degrau é uma campanha fixa que nunca desliga.",
    ],
  },
  {
    titulo: "TPS e rodízio semanal",
    pontos: [
      "TPS = conversas iniciadas ÷ pessoas alcançadas × 100. Um número só para acompanhar.",
      "A cada 7 dias, leia a TPS de cada oferta: a boa continua, a fraca sai, uma nova entra.",
      "Oferta nova entra num conjunto novo, nas 3 campanhas, sem mexer no que está rodando.",
      "Nunca fique sem anúncio rodando: só desligue a fraca quando a nova estiver pronta.",
    ],
  },
  {
    titulo: "Lei da repetição",
    pontos: [
      "Quem vende mais é quem aparece mais, se repete mais e fica na cabeça.",
      "O problema raramente é o produto: é a baixa frequência no campo de visão do cliente.",
      "O melhor lugar para aparecer é o celular dele.",
    ],
  },
  {
    titulo: "Percepção + Frequência = Desejo",
    pontos: [
      "Percepção: aparecer e ser notado — antes disso, ser encontrável (perfil otimizado).",
      "Rotina: feed semanal (carrossel/reels), stories quase diários e tráfego pago com sementes.",
      "Frequência: para negócio local, aparecer pelo menos 3x por semana para quem ainda não te conhece.",
      "Desejo: quem vê várias vezes se envolve, memoriza e compra.",
    ],
  },
  {
    titulo: "Jornada de compra",
    pontos: [
      "1. Descoberta — nasce a necessidade.",
      "2. Busca ativa — a pessoa procura e pergunta.",
      "3. Comparação — preço, fotos, avaliações, distância, confiança.",
      "4. Compra.",
      "Quem só anuncia “Vendas” aparece só na comparação e atrai curiosos. A tríade cobre as 4 etapas.",
    ],
  },
  {
    titulo: "Oferta-semente",
    pontos: [
      "Um produto ou serviço usado como chamariz para trazer cliente novo (o “boi de piranha”).",
      "Não é para ficar rico com ela, e sim através dela: atrair, gerar a primeira experiência e começar o relacionamento.",
      "Primeira experiência impecável + mecanismo de recompra (fidelidade, cashback, grupo VIP, datas especiais).",
    ],
  },
];

// ---------- Auditoria da conta (saúde do tráfego) ----------
// Cada item é verificado automaticamente pela API (quando conectada) ou marcado à mão.
export const AUDIT_CHECKS: { id: string; titulo: string; ajuda: string }[] = [
  { id: "tres_campanhas", titulo: "As 3 campanhas existem, uma por degrau", ajuda: "[1] SER MAIS CONHECIDO, [2] SER DESEJADO e [3] SER LUCRATIVO." },
  { id: "todas_ativas", titulo: "As 3 campanhas estão ativas ao mesmo tempo", ajuda: "A escada só funciona com os três degraus ligados." },
  { id: "sem_quarta", titulo: "Nenhuma campanha extra ativa", ajuda: "Nada de quarta campanha: oferta nova entra num conjunto novo das 3." },
  { id: "objetivos", titulo: "Objetivos certos (Reconhecimento, Engajamento, Vendas)", ajuda: "Na ordem dos degraus 1, 2 e 3." },
  { id: "orcamento", titulo: `Orçamento diário da campanha a partir de R$ ${RULES.orcamentoMinimoDia}`, ajuda: "Orçamento da campanha (Advantage+), diário — não vitalício." },
  { id: "sem_termino", titulo: "Sem data de término", ajuda: "Campanha contínua: nunca desliga." },
  { id: "frequencia", titulo: `Reconhecimento: alcance com frequência máx. ${RULES.frequenciaMax}x a cada ${RULES.frequenciaDias} dias`, ajuda: "Meta “Maximizar o alcance” + controle de frequência." },
  { id: "destino_mensagem", titulo: "Engajamento e Vendas: destino em mensagem", ajuda: "Maximizar conversas. Nunca link para site." },
  { id: "regiao_cep", titulo: "Região por CEP (sem cidade nem raio)", ajuda: "Só a lista de CEPs da região." },
  { id: "sem_audience_network", titulo: "Sem Audience Network (apps e sites)", ajuda: "Posicionamentos: Facebook, Instagram, Messenger e WhatsApp." },
  { id: "anuncio_ativo", titulo: "Cada campanha tem anúncio rodando", ajuda: "Nunca fique sem oferta ativa." },
  { id: "orcamento_por_anuncio", titulo: "Orçamento cobre a quantidade de anúncios", ajuda: `R$ ${RULES.orcamentoMinimoDia}/dia para até ${RULES.anunciosPorOrcamentoMinimo} anúncios; + R$ ${RULES.orcamentoMinimoDia} por anúncio a mais.` },
];

// ---------- Missões e níveis (gamificação local) ----------
export const LEVELS: { nome: string; min: number }[] = [
  { nome: "Semente", min: 0 },
  { nome: "Broto", min: 60 },
  { nome: "Muda", min: 140 },
  { nome: "Árvore", min: 220 },
  { nome: "Pomar", min: 300 }, // máximo possível: 330 pontos
];
