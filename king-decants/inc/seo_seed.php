<?php
/**
 * King Decants — inc/seo_seed.php
 * ---------------------------------------------------------------------------
 * Conteúdo inicial de SEO/GEO, inserido UMA vez pela migração v11 (inc/migrate.php)
 * quando as tabelas estão vazias. Tudo pode ser editado no admin:
 *   - Perguntas frequentes (Admin -> Perguntas frequentes)
 *   - Textos das páginas de coleção (Admin -> Coleções)
 *   - Artigos do blog (Admin -> Blog) — entram como RASCUNHO para revisão.
 * Textos educativos e gerais; números de rendimento são aproximados e dito assim.
 * ---------------------------------------------------------------------------
 */

/** Perguntas frequentes: [escopo, pergunta, resposta]. Escopo: home | product */
function seo_seed_faqs(): array
{
    return [
        ['home', 'O que é um decant de perfume?',
         'Decant é uma porção de perfume transferida do frasco original para um frasco menor, geralmente com borrifador. Assim você usa a mesma fragrância por vários dias, pagando menos do que pelo frasco inteiro.'],
        ['home', 'O decant é feito a partir do perfume original?',
         'Sim. Cada decant da King Decants e Perfumaria é envasado a partir do frasco original, com lote registrado. A fragrância é a mesma do frasco; muda apenas o tamanho da embalagem.'],
        ['home', 'Quantos borrifos tem um decant de 5 ml e de 10 ml?',
         'Um borrifo libera, em média, cerca de 0,1 ml. Por isso um decant de 5 ml rende aproximadamente 50 borrifos e um de 10 ml, aproximadamente 100. O número exato varia conforme o borrifador.'],
        ['home', 'Vocês entregam para todo o Brasil?',
         'Sim, enviamos para todo o Brasil. O valor e o prazo do frete aparecem no checkout assim que você informa o CEP.'],
        ['home', 'Quais são as formas de pagamento?',
         'PIX e cartão de crédito, em ambiente seguro, com o pagamento processado pela InfinitePay.'],
        ['home', 'Como conservar meu decant?',
         'Guarde o decant longe do sol, do calor e da umidade (evite o banheiro e o carro), sempre com a tampa fechada. Assim a fragrância se mantém por muito mais tempo.'],
        ['product', 'Quanto tempo dura um decant?',
         'Depende de quanto você usa. Um decant de 5 ml tem cerca de 50 borrifos: usando 2 borrifos por dia, ele dura em torno de 25 dias. Um de 10 ml dura aproximadamente o dobro.'],
        ['product', 'A fragrância do decant é igual à do frasco?',
         'Sim. O decant é envasado a partir do frasco original, então a fragrância é a mesma; muda apenas o tamanho da embalagem.'],
        ['product', 'Qual o prazo de entrega?',
         'O prazo depende do CEP e da forma de envio escolhida. Ele aparece no checkout antes do pagamento, junto com o valor do frete.'],
    ];
}

/** Textos das páginas de coleção: slug => [titulo SEO, meta descrição, H1, introdução] */
function seo_seed_collections(): array
{
    return [
        'floral' => [
            'Perfumes Florais em Decant | King Decants e Perfumaria',
            'Decants de perfumes florais com notas de rosa, jasmim, flor de laranjeira e peônia. Experimente fragrâncias florais em 5 ml e 10 ml antes de comprar o frasco.',
            'Perfumes florais em decant',
            "Os perfumes florais têm como protagonistas as notas de flores, como rosa, jasmim, flor de laranjeira, tuberosa e peônia. São fragrâncias românticas e versáteis, que vão do delicado ao marcante.\n\nEm decant, você experimenta cada floral na pele por vários dias antes de investir no frasco inteiro.",
        ],
        'amadeirado' => [
            'Perfumes Amadeirados em Decant | King Decants e Perfumaria',
            'Decants de perfumes amadeirados com notas de sândalo, cedro, vetiver e patchouli. Fragrâncias elegantes e duradouras em 5 ml e 10 ml.',
            'Perfumes amadeirados em decant',
            "Os perfumes amadeirados trazem notas de madeiras como sândalo, cedro, vetiver e patchouli. Costumam ser elegantes, quentes e de boa fixação, ótimos para quem gosta de presença.\n\nEm decant, você descobre qual amadeirado combina com você sem comprar o frasco inteiro.",
        ],
        'fresco' => [
            'Perfumes Frescos e Cítricos em Decant | King Decants e Perfumaria',
            'Decants de perfumes frescos com notas cítricas, aquáticas e aromáticas, como bergamota, limão e lavanda. Ideais para o dia a dia e o calor.',
            'Perfumes frescos e cítricos em decant',
            "Os perfumes frescos reúnem notas cítricas (bergamota, limão, laranja), aquáticas e aromáticas (como lavanda e menta). São leves, limpos e perfeitos para o dia a dia e para os dias quentes.\n\nEm decant, você tem várias opções frescas para alternar durante a semana.",
        ],
        'noturno' => [
            'Perfumes para a Noite em Decant | King Decants e Perfumaria',
            'Decants de perfumes intensos para a noite, com baunilha, âmbar, especiarias e oud. Fragrâncias marcantes para encontros e eventos.',
            'Perfumes para a noite em decant',
            "Os perfumes noturnos são mais intensos e envolventes, com notas como baunilha, âmbar, especiarias, couro e oud. São escolhas marcantes para encontros, festas e eventos à noite.\n\nEm decant, você testa a intensidade de cada um na pele antes de escolher o seu favorito.",
        ],
        'assinatura' => [
            'Assinatura King: Seleção de Decants | King Decants e Perfumaria',
            'Assinatura King: a seleção especial de decants da King Decants e Perfumaria, com fragrâncias marcantes escolhidas para quem quer ser lembrado.',
            'Assinatura King: seleção especial de decants',
            "A coleção Assinatura King reúne as fragrâncias que mais representam a nossa marca: perfumes marcantes, sofisticados e feitos para deixar presença.\n\nEm decant, você conhece cada uma delas na pele antes de investir no frasco inteiro.",
        ],
    ];
}

/**
 * Artigos do blog (RASCUNHO). Campos: slug, type (pilar|cluster|pergunta), parent (slug do pilar),
 * title, meta, takeaways (um por linha), body (markdown simples), steps (um por linha), faq [[p, r]...]
 */
function seo_seed_posts(): array
{
    return [
        [
            'slug' => 'guia-decants-de-perfume', 'type' => 'pilar', 'parent' => null,
            'title' => 'Guia completo dos decants de perfume',
            'meta' => 'Entenda o que é um decant de perfume, por que vale a pena, quanto rende cada tamanho e como conservar. Guia completo da King Decants e Perfumaria.',
            'takeaways' => "Decant é uma porção de perfume transferida do frasco original para um frasco menor, geralmente com borrifador.\nServe para conhecer uma fragrância por vários dias antes de investir no frasco inteiro.\nUm decant de 5 ml rende cerca de 50 borrifos; um de 10 ml, cerca de 100.\nPara conservar, guarde longe do sol e do calor, com a tampa sempre fechada.",
            'body' => "## O que é um decant\n\nA palavra vem do francês *décanter*, que significa transferir um líquido de um recipiente para outro. No mundo dos perfumes, decant é uma porção da fragrância retirada do frasco original e colocada em um frasco menor, normalmente com borrifador.\n\nA fragrância é a mesma do frasco; o que muda é o tamanho da embalagem e o preço.\n\n## Por que comprar decants\n\n- **Testar na pele por vários dias:** uma borrifada na loja não mostra como o perfume evolui ao longo do dia.\n- **Ter mais variedade gastando menos:** você monta uma coleção com fragrâncias para ocasiões diferentes.\n- **Praticidade:** o frasco pequeno vai na bolsa, na mochila ou na mala de viagem.\n\n## Tamanhos de decant e rendimento\n\n### Quantos borrifos rende cada tamanho\n\nUm borrifo libera, em média, cerca de 0,1 ml. Com essa referência:\n\n- **5 ml:** aproximadamente 50 borrifos.\n- **10 ml:** aproximadamente 100 borrifos.\n\nOs números são aproximados e variam conforme o borrifador. Veja mais em [Quantos borrifos tem um decant de 5 ml?](blog:quantos-borrifos-decant-5ml).\n\n## Como escolher seu primeiro decant\n\nComece pela família olfativa de que você mais gosta. Se ainda não sabe, leia [Famílias olfativas: floral, amadeirado, fresco e noturno](blog:familias-olfativas) e conheça as coleções [Floral](colecao:floral), [Amadeirado](colecao:amadeirado), [Fresco](colecao:fresco) e [Noturno](colecao:noturno).\n\nVale também entender a diferença entre as [concentrações de perfume](blog:concentracoes-de-perfume), que influenciam a intensidade e a duração na pele.\n\n## Como conservar o decant\n\nO perfume é sensível à luz, ao calor e ao ar. Seguindo alguns cuidados simples, ele mantém as características por muito mais tempo.\n\n[[passo-a-passo]]",
            'steps' => "Guarde o decant em local escuro, como uma gaveta ou caixa.\nMantenha longe de fontes de calor: evite o carro, a janela e o banheiro.\nFeche bem a tampa depois de cada uso para reduzir o contato com o ar.\nTransporte em pé, dentro de uma nécessaire, para evitar vazamentos.",
            'faq' => [
                ['Decant é perfume original?', 'O decant é envasado a partir do frasco original, então a fragrância é a mesma. Na King Decants e Perfumaria, cada decant é envasado a partir do frasco original, com lote registrado.'],
                ['Vale a pena comprar decant?', 'Vale para quem quer conhecer uma fragrância antes de comprar o frasco inteiro, ter mais variedade gastando menos ou levar o perfume na bolsa e em viagens.'],
            ],
        ],
        [
            'slug' => 'familias-olfativas', 'type' => 'cluster', 'parent' => 'guia-decants-de-perfume',
            'title' => 'Famílias olfativas: floral, amadeirado, fresco e noturno',
            'meta' => 'Conheça as principais famílias olfativas dos perfumes (floral, amadeirada, fresca e as fragrâncias noturnas) e descubra qual combina com você.',
            'takeaways' => "Famílias olfativas agrupam perfumes pelas notas que predominam.\nFlorais destacam flores como rosa e jasmim; amadeirados, madeiras como sândalo e cedro.\nFrescos reúnem notas cítricas, aquáticas e aromáticas.\nPerfumes noturnos costumam ser mais intensos, com baunilha, âmbar, especiarias e oud.",
            'body' => "## O que são famílias olfativas\n\nAs famílias olfativas são uma forma de agrupar os perfumes pelas notas que mais se destacam. Elas ajudam a entender o seu gosto e a escolher novas fragrâncias com mais segurança.\n\n## Floral\n\nTêm como protagonistas as flores: rosa, jasmim, flor de laranjeira, tuberosa e peônia, entre outras. São versáteis e vão do delicado ao marcante. Veja a coleção [Floral](colecao:floral).\n\n## Amadeirado\n\nTrazem madeiras como sândalo, cedro, vetiver e patchouli. Costumam ser elegantes e de boa fixação. Veja a coleção [Amadeirado](colecao:amadeirado).\n\n## Fresco\n\nReúnem notas cítricas (bergamota, limão, laranja), aquáticas e aromáticas, como lavanda. São leves e ótimas para o dia a dia e para o calor. Veja a coleção [Fresco](colecao:fresco).\n\n## Noturno\n\nNão é uma família técnica, mas um estilo: fragrâncias mais intensas e envolventes, geralmente com baunilha, âmbar, especiarias, couro ou oud. Veja a coleção [Noturno](colecao:noturno).\n\n## Como descobrir a sua família preferida\n\nPense nos perfumes de que você já gostou e repare nas notas em comum. Experimentar decants de famílias diferentes é a forma mais barata de testar na pele. Volte ao [guia completo dos decants](blog:guia-decants-de-perfume).",
            'steps' => '',
            'faq' => [
                ['Qual família olfativa é melhor para o dia a dia?', 'As fragrâncias frescas e as florais mais leves costumam funcionar bem no dia a dia e em dias quentes.'],
                ['Qual família olfativa é melhor para a noite?', 'Fragrâncias mais intensas, com baunilha, âmbar, especiarias ou oud, costumam ser as preferidas para a noite e para eventos.'],
            ],
        ],
        [
            'slug' => 'concentracoes-de-perfume', 'type' => 'cluster', 'parent' => 'guia-decants-de-perfume',
            'title' => 'Concentrações de perfume: Parfum, EDP, EDT e Colônia',
            'meta' => 'Entenda a diferença entre Parfum, Eau de Parfum (EDP), Eau de Toilette (EDT) e Eau de Cologne e como a concentração afeta intensidade e duração.',
            'takeaways' => "A concentração indica a proporção de óleos aromáticos no perfume.\nDo mais concentrado ao mais leve: Parfum, Eau de Parfum, Eau de Toilette e Eau de Cologne.\nMais concentração costuma significar mais intensidade e duração, mas a fixação também depende das notas.\nAs faixas de porcentagem são aproximadas e variam entre as marcas.",
            'body' => "## O que é a concentração de um perfume\n\nÉ a proporção de óleos aromáticos (a essência) diluída no álcool. Ela aparece no rótulo com nomes como Parfum, Eau de Parfum ou Eau de Toilette.\n\n## As principais concentrações\n\nFaixas aproximadas, que variam entre as marcas:\n\n- **Parfum (ou Extrait):** em geral acima de 20%. A mais intensa.\n- **Eau de Parfum (EDP):** cerca de 15% a 20%. Equilíbrio entre intensidade e duração.\n- **Eau de Toilette (EDT):** cerca de 5% a 15%. Mais leve, boa para o dia.\n- **Eau de Cologne (EDC):** cerca de 2% a 5%. Leve e refrescante.\n\n## Concentração e duração na pele\n\nQuanto maior a concentração, maior tende a ser a intensidade. Mas a duração também depende das notas: notas cítricas evaporam mais rápido, enquanto madeiras, âmbar e baunilha fixam por mais tempo. Veja também [como fazer o perfume durar mais na pele](blog:como-fazer-perfume-durar-mais).\n\n## Qual escolher\n\nPara o dia e o calor, EDT e colônias são boas opções. Para a noite e o frio, EDP e Parfum costumam se destacar. Saiba mais no [guia completo dos decants](blog:guia-decants-de-perfume).",
            'steps' => '',
            'faq' => [
                ['Qual a diferença entre EDP e EDT?', 'O Eau de Parfum (EDP) tem maior concentração de essência que o Eau de Toilette (EDT), por isso costuma ser mais intenso e durar mais na pele.'],
            ],
        ],
        [
            'slug' => 'quantos-borrifos-decant-5ml', 'type' => 'pergunta', 'parent' => 'guia-decants-de-perfume',
            'title' => 'Quantos borrifos tem um decant de 5 ml?',
            'meta' => 'Um decant de 5 ml tem cerca de 50 borrifos. Veja quanto rende cada tamanho de decant e quantos dias ele dura no seu uso.',
            'takeaways' => "Um decant de 5 ml rende aproximadamente 50 borrifos.\nIsso considera cerca de 0,1 ml por borrifo, média comum dos borrifadores.\nUsando 2 borrifos por dia, um decant de 5 ml dura em torno de 25 dias.\nUm decant de 10 ml rende aproximadamente o dobro.",
            'body' => "## Resposta rápida\n\nUm decant de **5 ml tem aproximadamente 50 borrifos**, considerando que cada borrifo libera cerca de 0,1 ml. O número exato varia conforme o borrifador.\n\n## Quanto rende cada tamanho\n\n- **5 ml:** cerca de 50 borrifos.\n- **10 ml:** cerca de 100 borrifos.\n\n## Quantos dias dura\n\nDepende de quantos borrifos você usa por dia:\n\n- 1 borrifo por dia: cerca de 50 dias (5 ml).\n- 2 borrifos por dia: cerca de 25 dias (5 ml).\n- 3 borrifos por dia: cerca de 16 dias (5 ml).\n\n## Qual tamanho escolher\n\nO de 5 ml é ideal para conhecer a fragrância. Se você já sabe que gosta e usa com frequência, o de 10 ml rende mais. Volte ao [guia completo dos decants](blog:guia-decants-de-perfume).",
            'steps' => '',
            'faq' => [
                ['Quantos borrifos tem um decant de 10 ml?', 'Aproximadamente 100 borrifos, considerando cerca de 0,1 ml por borrifo.'],
            ],
        ],
        [
            'slug' => 'como-fazer-perfume-durar-mais', 'type' => 'pergunta', 'parent' => 'guia-decants-de-perfume',
            'title' => 'Como fazer o perfume durar mais na pele?',
            'meta' => 'Dicas práticas para o perfume durar mais na pele: hidratação, pontos de aplicação, cuidados com a fricção e com a conservação do frasco.',
            'takeaways' => "Aplique o perfume na pele limpa e hidratada, de preferência após o banho.\nPrefira os pontos de pulso: pescoço, atrás das orelhas e parte interna dos pulsos.\nNão esfregue os pulsos depois de aplicar.\nGuarde o perfume longe da luz e do calor para preservar a fragrância.",
            'body' => "## Por que o perfume some rápido\n\nA duração depende da concentração do perfume, das notas da fragrância e também da sua pele: peles secas costumam reter menos o perfume. Entenda as [concentrações de perfume](blog:concentracoes-de-perfume).\n\n## Passo a passo para o perfume durar mais\n\n[[passo-a-passo]]\n\n## Cuidados que fazem diferença\n\n- **Roupas:** o tecido retém o perfume, mas teste antes em uma área escondida, porque algumas fragrâncias podem manchar tecidos claros.\n- **Quantidade:** mais borrifos não significam mais duração, e sim mais intensidade no começo.\n- **Conservação:** um perfume guardado no calor perde qualidade mais rápido. Veja como [conservar seus decants](blog:guia-decants-de-perfume).",
            'steps' => "Tome banho e seque bem a pele.\nHidrate a pele com um hidratante sem perfume.\nAplique o perfume nos pontos de pulso: pescoço, atrás das orelhas e parte interna dos pulsos.\nNão esfregue os pulsos: deixe a fragrância secar naturalmente.\nSe quiser, borrife levemente na roupa, depois de testar em uma área escondida do tecido.",
            'faq' => [
                ['Passar hidratante ajuda o perfume a durar mais?', 'Sim. A pele hidratada costuma reter melhor o perfume. Prefira um hidratante sem fragrância para não misturar os cheiros.'],
            ],
        ],
    ];
}
