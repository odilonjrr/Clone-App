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
  { id: "analise", titulo: "Plano 5 · Analisar e renovar", href: "/analise", desc: "CTR, custo por conversa, troca de sementes fracas." },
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

export const TRIAD: Record<TriadStage, { nome: string; papel: string; objetivo: string; meta: string; cor: string; volume: string }> = {
  reconhecimento: {
    nome: "[1] SER MAIS CONHECIDO",
    papel: "Provoca a descoberta: alcança quem ainda não te conhece (ou te esqueceu).",
    objetivo: "Reconhecimento",
    meta: "Maximizar o alcance dos anúncios · frequência limite 3x a cada 7 dias",
    cor: "green",
    volume: "Volume alto",
  },
  engajamento: {
    nome: "[2] SER DESEJADO",
    papel: "Ativa o desejo: quem já te viu começa a comentar, perguntar e comprar.",
    objetivo: "Engajamento",
    meta: "Destinos das mensagens · Maximizar o número de conversas",
    cor: "amber",
    volume: "Volume médio",
  },
  vendas: {
    nome: "[3] SER LUCRATIVO",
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
  { q: "E se o primeiro mês não der retorno?", a: "É a “verba de guerra”: o nome está sendo criado e a conta aprendendo. Mantenha contínuo, atenda bem e fidelize." },
];

export const CONCEPTS = [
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
