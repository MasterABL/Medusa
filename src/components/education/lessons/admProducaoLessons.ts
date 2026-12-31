import type { RichModuleLesson } from '../admRealLessons';

/**
 * Administração da Produção e Operações — Unidades I a VI
 * 100% baseado nos 6 PDFs reais da Profa. Ms. Giovana Gavioli Ribeiro da Silva (Cruzeiro do Sul Virtual)
 */
export const ADM_PRODUCAO_LESSONS: Record<string, RichModuleLesson> = {
  'fac-mod-1': {
    moduleId: 'fac-mod-1',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade I · Evolução da Produção: do Artesão à Produção Enxuta',
    estimatedDuration: '30 min',
    youtubeQuery: 'Administração da Produção evolução artesanato fordismo toyotismo aula',
    sessionObjective:
      'Entender de forma simples como o jeito de produzir mudou do artesão até a Toyota, a diferença entre produto e serviço e como a produção conversa com toda a empresa.',
    simpleAnalogy:
      'Pense na diferença entre um alfaiate que faz 1 terno sob medida do começo ao fim (artesão), uma fábrica fazendo 10.000 camisetas iguais todo dia (produção em massa) e uma hamburgueria que só grelha o lanche quando o pedido entra na tela para não sobrar nada (produção enxuta).',
    examTip:
      'Na prova A1/A2, quase sempre comparam Produção em Massa (estoques altos, tudo padronizado, foco em máquina) com Produção Enxuta/Toyota (estoques baixos, variedade, zero desperdício) — e cobram a diferença entre Produto e Serviço.',
    summaryPoints: [
      {
        id: 'u1-s1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'Do Artesão às 3 Revoluções Industriais',
        text: 'Antes das fábricas, o artesão fazia tudo sozinho (comprando material, produzindo e entregando), o que deixava o produto caro e demorado. A 1ª Revolução trouxe a máquina a vapor; a 2ª trouxe eletricidade e linha de montagem; a 3ª (pós-1945) trouxe computadores, robótica e automação.',
        icon: 'history_edu',
      },
      {
        id: 'u1-s2',
        timestamp: 420,
        formattedTime: '07:00',
        title: 'Taylor (Tempos e Movimentos) e Ford (Linha de Montagem)',
        text: 'Frederick Taylor cronometrou cada tarefa para eliminar movimentos inúteis e dividir o trabalho. Henry Ford aplicou isso na linha de montagem do Ford T (1908), barateando o carro e criando a produção em grande escala.',
        icon: 'precision_manufacturing',
      },
      {
        id: 'u1-s3',
        timestamp: 780,
        formattedTime: '13:00',
        title: 'Produção em Massa vs. Produção Enxuta (Toyota / Lean)',
        text: 'A Produção em Massa (EUA pós-guerra) usa máquinas pesadas, altos estoques e produtos iguais para nunca faltar. No Japão pós-guerra, sem capital nem espaço, a Toyota criou a Produção Enxuta: produzir só o necessário, sem desperdício e com mais variedade.',
        icon: 'compare_arrows',
      },
      {
        id: 'u1-s4',
        timestamp: 1140,
        formattedTime: '19:00',
        title: 'Produtos vs. Serviços e Integração na Empresa',
        text: 'Produto é físico (tangível), estocável e produzido longe do cliente. Serviço é intangível, não pode ser estocado e acontece junto com o cliente. A produção depende direto de Marketing, Finanças, RH e Logística.',
        icon: 'hub',
      },
    ],
    writtenLesson: {
      intro:
        'A função produção é simplesmente o jeito como uma empresa reúne pessoas, máquinas e materiais para entregar um produto ou serviço. Segundo Slack (citado no seu PDF da Unidade I), administrar a produção é cuidar dessas decisões no dia a dia.',
      blocks: [
        {
          id: 'u1-b1',
          type: 'concept',
          title: '1. Como chegamos às fábricas modernas (sem complicação)',
          body: 'No fim da Idade Média, quem produzia era o artesão (sapateiro, alfaiate, marceneiro): ele comprava o material, fazia a peça à mão e entregava ao cliente. Com a 1ª Revolução Industrial (máquina a vapor), o trabalho foi para fábricas. Na 2ª Revolução (eletricidade), surgiram carros acessíveis (Daimler/Benz e o Ford T de Henry Ford em 1908). Frederick Taylor estudou tempos e movimentos — dividindo o trabalho em tarefas simples para produzir muito mais rápido. Depois de 1945, a 3ª Revolução trouxe computadores, robótica e telecomunicações.',
        },
        {
          id: 'u1-b2',
          type: 'comparison',
          title: '2. Produção em Massa vs. Produção Enxuta (Lean)',
          body: 'Depois da 2ª Guerra Mundial, EUA e Japão tomaram caminhos opostos:',
          items: [
            {
              label: 'Produção em Massa (Ford / EUA)',
              text: 'Uso intensivo de máquinas, grande número de trabalhadores, produtos padronizados e altos estoques de matéria-prima e produtos acabados.',
            },
            {
              label: 'Produção Enxuta (Toyota / Japão)',
              text: 'Sem dinheiro nem espaço pós-guerra, focou em cortar desperdícios, manter estoques mínimos, equipes flexíveis e maior variedade de modelos.',
            },
          ],
        },
        {
          id: 'u1-b3',
          type: 'comparison',
          title: '3. Produto (Bem Físico) vs. Serviço',
          body: 'Entender essa diferença explica por que gerenciar uma fábrica é diferente de gerenciar um hospital ou salão:',
          items: [
            {
              label: 'Produto (Ex.: Celular, Embalagem)',
              text: 'Tangível (dá para tocar), estocável (fabrica hoje, vende depois) e com baixo contato do cliente durante a produção.',
            },
            {
              label: 'Serviço (Ex.: Dentista, Uber, Aula)',
              text: 'Intangível (é uma experiência), simultâneo (acontece com o cliente junto) e perecível (horário vazio não pode ser estocado).',
            },
          ],
        },
        {
          id: 'u1-b4',
          type: 'application',
          title: '4. A Produção integrada aos outros setores',
          body: 'A Produção conversa todo dia com RH (contratar/treinar equipe fixa ou temporária conforme picos), Logística (abastecer insumos e entregar produtos prontos), Marketing (saber o que o mercado quer) e Finanças (controlar caixa e custos).',
        },
      ],
    },
    flashcards: [
      { front: 'Como trabalhava o artesão antes das fábricas?', back: 'Fazia todo o processo sozinho, da compra da matéria-prima até a entrega final: alta personalização, mas caro e lento.' },
      { front: 'Qual foi a grande contribuição de Frederick Taylor?', back: 'Organização Racional do Trabalho: estudo de tempos e movimentos, divisão e especialização de tarefas.' },
      { front: 'Qual a diferença central entre Produção em Massa e Enxuta?', back: 'Massa = padronização + máquinas no limite + estoques altos. Enxuta = menos desperdício + estoques baixos + mais variedade.' },
      { front: 'Por que serviços não podem ser estocados?', back: 'Porque são intangíveis e consumidos no exato instante em que são prestados (simultaneidade e perecibilidade).' },
    ],
    exercises: [
      {
        id: 101,
        topic: 'Produção em Massa vs. Enxuta',
        question: 'No pós-guerra (anos 1950), por que o Japão criou a Produção Enxuta em vez de copiar a Produção em Massa americana?',
        options: [
          { id: 'u1-q1-a', letter: 'A', text: 'Tinha poucos recursos financeiros e pouco espaço, precisando eliminar desperdícios e evitar altos estoques.' },
          { id: 'u1-q1-b', letter: 'B', text: 'Queria fabricar apenas um único modelo padronizado em estoques gigantes.' },
          { id: 'u1-q1-c', letter: 'C', text: 'Não havia eletricidade no Japão nessa década.' },
          { id: 'u1-q1-d', letter: 'D', text: 'A produção enxuta proíbe máquinas e volta ao artesanato.' },
        ],
        correctOptionId: 'u1-q1-a',
        explanation: 'A escassez pós-guerra forçou a Toyota a eliminar desperdícios e estoques excessivos, dando origem à filosofia Lean.',
        confusionDiagnosis: 'Confundir Produção Enxuta com trabalho manual sem tecnologia.',
      },
      {
        id: 102,
        topic: 'Taylor e Ford',
        question: 'Qual contribuição pertence diretamente a Frederick Taylor?',
        options: [
          { id: 'u1-q2-a', letter: 'A', text: 'Criação do Just-in-Time japonês.' },
          { id: 'u1-q2-b', letter: 'B', text: 'Estudo de tempos e movimentos e divisão racional das tarefas.' },
          { id: 'u1-q2-c', letter: 'C', text: 'Invenção da máquina a vapor.' },
          { id: 'u1-q2-d', letter: 'D', text: 'Criação das corporações de artesãos.' },
        ],
        correctOptionId: 'u1-q2-b',
        explanation: 'Taylor sistematizou a análise científica do trabalho e o estudo de tempos e movimentos.',
        confusionDiagnosis: 'Confundir Taylor (tempos e movimentos) com Ford (linha de montagem móvel).',
      },
      {
        id: 103,
        topic: 'Produtos vs. Serviços',
        question: 'Um cliente corta o cabelo e avalia o resultado ao vivo durante o atendimento. Qual característica dos serviços aparece aí?',
        options: [
          { id: 'u1-q3-a', letter: 'A', text: 'Separação total entre cliente e processo.' },
          { id: 'u1-q3-b', letter: 'B', text: 'Estocabilidade de longo prazo.' },
          { id: 'u1-q3-c', letter: 'C', text: 'Simultaneidade (produção e consumo acontecem juntos, com feedback imediato).' },
          { id: 'u1-q3-d', letter: 'D', text: 'Produção contínua petroquímica.' },
        ],
        correctOptionId: 'u1-q3-c',
        explanation: 'Em serviços o cliente participa da produção e dá feedback em tempo real.',
        confusionDiagnosis: 'Achar que o feedback em serviços só ocorre após semanas como em bens estocados.',
      },
    ],
  },

  'fac-mod-2': {
    moduleId: 'fac-mod-2',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade II · Processo Produtivo, Os 4 Vs e Objetivos de Desempenho',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção processo produtivo 4 Vs objetivos de desempenho aula faculdade',
    sessionObjective: 'Entender o modelo Entrada → Transformação → Saída, os 4 Vs da produção e como os 5 Objetivos de Desempenho (Slack) guiam a estratégia.',
    simpleAnalogy: 'Imagine uma padaria: farinha e fermento são entradas; o padeiro e o forno fazem a transformação; o pão quentinho é a saída; e o elogio ou reclamação do cliente é o feedback que melhora a receita.',
    examTip: 'Decore os 4 Vs (Volume, Variedade, Variação da demanda, Visibilidade) e os 5 Objetivos de Slack (Qualidade, Velocidade, Confiabilidade, Flexibilidade, Custo).',
    summaryPoints: [
      { id: 'u2-s1', timestamp: 120, formattedTime: '02:00', title: 'Transformação + Feedback', text: 'Entradas (recursos transformados: materiais, informações, clientes + transformadores: pessoas e instalações) viram saídas. O feedback corrige processo ou insumos.', icon: 'sync_alt' },
      { id: 'u2-s2', timestamp: 480, formattedTime: '08:00', title: 'Os 4 Vs da Produção', text: 'Volume (escala), Variedade (quantos tipos), Variação da demanda (sazonalidade, ex.: hotel na praia) e Visibilidade (quanto o cliente vê da operação).', icon: 'tune' },
      { id: 'u2-s3', timestamp: 900, formattedTime: '15:00', title: 'Os 5 Objetivos de Desempenho (Slack)', text: 'Qualidade (certo), Velocidade (rápido), Confiabilidade (no prazo), Flexibilidade (mudar sem travar) e Custo (barato).', icon: 'workspace_premium' },
      { id: 'u2-s4', timestamp: 1320, formattedTime: '22:00', title: 'Estratégias de Produção', text: 'Decisões sobre fornecedores, estoques, planejamento/controle e melhoria contínua sempre refletem os objetivos escolhidos pela empresa.', icon: 'flag' },
    ],
    writtenLesson: {
      intro: 'A Unidade II abre o funcionamento interno de qualquer empresa (fábrica, loja, banco ou hospital) para mostrar como recursos viram entregas e onde a empresa escolhe competir.',
      blocks: [
        { id: 'u2-b1', type: 'concept', title: '1. Entrada → Transformação → Saída (com Feedback)', body: 'Recursos transformados são o que muda (matéria-prima, dados ou o próprio cliente no hospital). Recursos transformadores são quem executa (equipe e máquinas). Quando o cliente dá feedback negativo, a empresa age no treinamento ou na qualidade dos insumos; em serviços (como salão de cabeleireiro), o feedback é simultâneo.' },
        { id: 'u2-b2', type: 'comparison', title: '2. Os 4 Vs da Produção na prática', body: 'Os 4 Vs explicam o perfil operacional de cada negócio:', items: [
          { label: 'Volume & Variedade', text: 'Alto Volume + Baixa Variedade (fábrica de refrigerante) = padronização e custo baixo. Baixo Volume + Alta Variedade (marcenaria sob medida) = custo unitário maior.' },
          { label: 'Variação & Visibilidade', text: 'Alta Variação = hotel na praia (verão lotado, inverno vazio). Alta Visibilidade = cliente assiste ao serviço (recepção, salão), exigindo ótima apresentação e postura.' },
        ] },
        { id: 'u2-b3', type: 'formula', title: '3. Os 5 Objetivos de Desempenho (Slack)', formula: 'Qualidade · Velocidade · Confiabilidade · Flexibilidade · Custo', formulaLabel: 'Fazer certo · Fazer rápido · Cumprir prazo · Adaptar-se · Gastar menos', body: 'Melhorar os 4 primeiros reduz retrabalho, esperas, imprevistos e paradas de máquina — o que automaticamente derruba o Custo no fim das contas!' },
        {
          id: 'u2-b4',
          type: 'comparison',
          title: '4. Os 4 Processos de Manufatura (com exemplos visuais reais)',
          body: 'Cada tipo de fábrica se organiza conforme o volume e a variedade do que produz:',
          items: [
            {
              label: 'Projeto Único (Pontes, Navios, Prédios)',
              text: 'Produto exclusivo, sob encomenda e de grande porte. A equipe e os materiais vão até o local da obra; prazo longo e altíssima personalização.',
            },
            {
              label: 'Jobbing / Sob Medida (Móveis planejados, Ferramentaria)',
              text: 'Encomendas pequenas e personalizadas feitas por especialistas. Cada pedido exige um ajuste diferente das máquinas (alta variedade, baixo volume).',
            },
            {
              label: 'Produção em Massa (Carros, Eletrodomésticos)',
              text: 'Linha de montagem padronizada produzindo milhares de unidades muito parecidas com custo unitário baixo e ritmo constante.',
            },
            {
              label: 'Processo Contínuo (Refinarias, Usinas elétricas, Papel)',
              text: 'Fluxo ininterrupto 24h por dia em equipamentos altamente automatizados — parar a linha custa muito caro (volume altíssimo, variedade mínima).',
            },
          ],
        },
        {
          id: 'u2-b5',
          type: 'comparison',
          title: '5. Riscos Técnicos e de Mercado (sem complicação)',
          body: 'Ao investir em máquinas ou linhas rígidas, a empresa enfrenta dois riscos práticos:',
          items: [
            {
              label: 'Risco Técnico (Obsolescência Tecnológica)',
              text: 'Comprar uma máquina cara demais que fica ultrapassada antes de se pagar porque surgiu uma tecnologia mais rápida, econômica ou digital.',
            },
            {
              label: 'Risco de Mercado (Queda Súbita de Demanda)',
              text: 'O cliente mudar de gosto ou a economia esfriar de repente, deixando uma fábrica gigantesca parada com custo fixo alto rodando.',
            },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Quais são os 4 Vs da Produção?', back: 'Volume, Variedade, Variação da demanda e Visibilidade.' },
      { front: 'Quais são os 5 Objetivos de Desempenho de Slack?', back: 'Qualidade, Velocidade, Confiabilidade, Flexibilidade e Custo.' },
      { front: 'Qual a diferença entre Velocidade e Confiabilidade?', back: 'Velocidade é fazer rápido; Confiabilidade é cumprir exatamente o prazo prometido ao cliente.' },
    ],
    exercises: [
      {
        id: 201,
        topic: 'Os 4 Vs',
        question: 'Um hotel no litoral fica lotado em janeiro e com 20% de ocupação em junho. Qual dos 4 Vs aparece aí?',
        options: [
          { id: 'u2-q1-a', letter: 'A', text: 'Volume constante.' },
          { id: 'u2-q1-b', letter: 'B', text: 'Baixa visibilidade.' },
          { id: 'u2-q1-c', letter: 'C', text: 'Padronização contínua.' },
          { id: 'u2-q1-d', letter: 'D', text: 'Variação da demanda.' },
        ],
        correctOptionId: 'u2-q1-d',
        explanation: 'Oscilações fortes de procura ao longo do ano são alta Variação da demanda.',
        confusionDiagnosis: 'Confundir Variedade (tipos de produto) com Variação da demanda (sobe e desce da procura).',
      },
      {
        id: 202,
        topic: 'Objetivos de Desempenho',
        question: 'Uma transportadora promete 3 dias úteis e entrega no prazo em 99% dos pedidos. Qual objetivo ela domina?',
        options: [
          { id: 'u2-q2-a', letter: 'A', text: 'Confiabilidade.' },
          { id: 'u2-q2-b', letter: 'B', text: 'Visibilidade.' },
          { id: 'u2-q2-c', letter: 'C', text: 'Variedade.' },
          { id: 'u2-q2-d', letter: 'D', text: 'Custo fixo.' },
        ],
        correctOptionId: 'u2-q2-a',
        explanation: 'Confiabilidade significa honrar consistentemente o prazo combinado.',
        confusionDiagnosis: 'Trocar Confiabilidade (cumprir prazo) por Velocidade (ser rápido).',
      },
      {
        id: 203,
        topic: 'Recursos Transformados',
        question: 'Numa clínica médica, o paciente que entra com sintoma e sai tratado é classificado como:',
        options: [
          { id: 'u2-q3-a', letter: 'A', text: 'Recurso transformador.' },
          { id: 'u2-q3-b', letter: 'B', text: 'Recurso transformado (cliente).' },
          { id: 'u2-q3-c', letter: 'C', text: 'Estoque acabado.' },
          { id: 'u2-q3-d', letter: 'D', text: 'Ativo imobilizado.' },
        ],
        correctOptionId: 'u2-q3-b',
        explanation: 'Recursos transformados podem ser materiais, informações ou os próprios clientes.',
        confusionDiagnosis: 'Pensar que apenas matéria-prima física é recurso transformado.',
      },
    ],
  },

  'fac-mod-3': {
    moduleId: 'fac-mod-3',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade III · Projetos Produtivos, Tipos de Layout e Localização',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção tipos de layout arranjo físico posicional funcional celular produto aula',
    sessionObjective: 'Dominar os tipos de processos (manufatura e serviços), escolher o layout certo, balancear gargalos e entender Clusters e Condomínios Industriais.',
    simpleAnalogy: 'Layout é como arrumar uma cozinha: se pia, fogão e geladeira ficam bagunçados, você perde tempo andando. Na fábrica, o arranjo físico decide se o fluxo anda liso ou trava.',
    examTip: 'A questão clássica dá um exemplo (avião/navio, hospital, montadora, refinaria) e pergunta qual Layout ou Tipo de Processo está sendo usado!',
    showOperationsLab: true,
    summaryPoints: [
      { id: 'u3-s1', timestamp: 120, formattedTime: '02:00', title: '5 Processos de Manufatura + 3 de Serviços', text: 'Manufatura: Projeto (único), Jobbing (sob encomenda), Lotes (roupas/calçados), Massa (carros) e Contínuo (24h: refinarias, energia, siderúrgicas). Serviços: Profissionais, Loja de Serviços e Massa.', icon: 'factory' },
      { id: 'u3-s2', timestamp: 480, formattedTime: '08:00', title: 'Os 4 Layouts + Layout Combinado', text: 'Posição Fixa (avião/navio fica parado), Funcional/Processo (hospital/oficina), Celular (mini-células em U), Por Produto/Linha (montadora) e Combinado/Misto (início padrão + customização no fim).', icon: 'dashboard_customize' },
      { id: 'u3-s3', timestamp: 900, formattedTime: '15:00', title: 'Balanceamento e Sustentabilidade no Layout', text: 'Equilibrar folgas, gargalos e ociosidade — e reduzir materiais tóxicos, rejeitos e poluentes no projeto do arranjo.', icon: 'speed' },
      { id: 'u3-s4', timestamp: 1320, formattedTime: '22:00', title: 'Localização: Cluster vs. Condomínio Industrial', text: 'Cluster = região com várias empresas do ramo + universidades/fornecedores (ex.: Vale do Silício). Condomínio Industrial = fornecedores instalados dentro/ao lado da montadora.', icon: 'location_on' },
    ],
    writtenLesson: {
      intro: 'A Unidade III responde a 3 decisões estruturais da operação: qual tipo de processo adotar, como desenhar o espaço físico (Layout) e onde instalar a empresa (Localização).',
      blocks: [
        { id: 'u3-b1', type: 'concept', title: '1. Processos de Manufatura (do único ao 24h)', body: 'Projeto (produto único como ponte/navio) → Jobbing (encomendas sob medida) → Lotes/Bateladas (remessas de roupas/peças) → Massa (carros, eletrodomésticos) → Contínuo (fluxo ininterrupto 24h com alto capital: refinarias petroquímicas, usinas elétricas, siderúrgicas e fábricas de papel). Em massa/contínuo, o grande risco é obsolescência tecnológica ou queda súbita de demanda.' },
        { id: 'u3-b2', type: 'comparison', title: '2. Os Tipos de Layout (Arranjo Físico)', body: 'Reconheça cada um pelo exemplo:', items: [
          { label: 'Posição Fixa & Funcional', text: 'Posição Fixa: produto gigante fica parado e equipe vai até ele (aviões, navios). Funcional: agrupa áreas semelhantes (hospital: raio-x, UTI, laboratório).' },
          { label: 'Celular, Em Linha e Misto', text: 'Celular: células para famílias de itens. Em Linha (Produto): sequência fixa (montadora). Misto: combina dois layouts (ex.: início funcional + final em linha para rotular/embalar sob medida).' },
        ] },
        { id: 'u3-b3', type: 'application', title: '3. Localização: Cluster e Condomínio Industrial', body: 'Estar num Cluster traz fornecedores qualificados, pesquisa, reciclagem conjunta e compras em consórcio. No Condomínio Industrial (popular nas montadoras brasileiras nos anos 1990), os fornecedores operam dentro ou colados à fábrica da montadora entregando conjuntos montados direto na linha.' },
      ],
    },
    flashcards: [
      { front: 'Qual layout é usado na fabricação de aviões e navios?', back: 'Layout por Posição Fixa (Posicional): o produto fica parado e pessoas, peças e ferramentas vão até ele.' },
      { front: 'Dê 3 exemplos de Processo Contínuo.', back: 'Refinarias petroquímicas, usinas de eletricidade e siderúrgicas (fluxo 24h ininterrupto, alto volume e baixíssima variedade).' },
      { front: 'O que é Condomínio Industrial?', back: 'Fornecedores instalados dentro ou ao lado da planta de uma montadora para abastecer a linha com conjuntos prontos.' },
    ],
    exercises: [
      {
        id: 301,
        topic: 'Layout por Posição Fixa',
        question: 'Na montagem de aviões e navios, o produto permanece parado enquanto equipes e ferramentas circulam ao redor. Esse arranjo é:',
        options: [
          { id: 'u3-q1-a', letter: 'A', text: 'Layout Celular.' },
          { id: 'u3-q1-b', letter: 'B', text: 'Layout em Linha.' },
          { id: 'u3-q1-c', letter: 'C', text: 'Layout por Posição Fixa.' },
          { id: 'u3-q1-d', letter: 'D', text: 'Layout Contínuo.' },
        ],
        correctOptionId: 'u3-q1-c',
        explanation: 'Produtos grandes ou pesados demais para circular usam Layout por Posição Fixa.',
        confusionDiagnosis: 'Confundir montagem de avião (Posição Fixa) com esteira de carros (Por Produto/Linha).',
      },
      {
        id: 302,
        topic: 'Processo Contínuo',
        question: 'Refinarias petroquímicas e usinas elétricas operam 24h sem interrupção com altíssimo volume e baixíssima variedade. São exemplos de:',
        options: [
          { id: 'u3-q2-a', letter: 'A', text: 'Serviços Profissionais.' },
          { id: 'u3-q2-b', letter: 'B', text: 'Jobbing.' },
          { id: 'u3-q2-c', letter: 'C', text: 'Projeto.' },
          { id: 'u3-q2-d', letter: 'D', text: 'Processo Contínuo.' },
        ],
        correctOptionId: 'u3-q2-d',
        explanation: 'Fluxo ininterrupto + capital intensivo + baixíssima variedade = Processo Contínuo.',
        confusionDiagnosis: 'Confundir Massa (unidades separadas) com Contínuo (fluxo ininterrupto).',
      },
      {
        id: 303,
        topic: 'Condomínio Industrial',
        question: 'Quando uma montadora instala seus fornecedores de conjuntos dentro do próprio terreno da fábrica, temos um:',
        options: [
          { id: 'u3-q3-a', letter: 'A', text: 'Condomínio Industrial.' },
          { id: 'u3-q3-b', letter: 'B', text: 'Layout Funcional.' },
          { id: 'u3-q3-c', letter: 'C', text: 'Inventário Rotativo.' },
          { id: 'u3-q3-d', letter: 'D', text: 'Sistema Artesanal.' },
        ],
        correctOptionId: 'u3-q3-a',
        explanation: 'O Condomínio Industrial coloca fornecedores selecionados dentro ou adjacentes à planta principal.',
        confusionDiagnosis: 'Trocar Condomínio Industrial por Cluster regional.',
      },
    ],
  },

  'fac-mod-4': {
    moduleId: 'fac-mod-4',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade IV · PPCP I: Demanda, Árvore do Produto e Cálculo do MRP',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção PPCP MRP demanda dependente independente árvore do produto aula',
    sessionObjective: 'Separar demanda independente de dependente, diferenciar MRP I de MRP II e fazer a conta real de necessidades brutas, líquidas e lead time no MRP.',
    simpleAnalogy: 'Se você vende bolos, o cliente decide quantos bolos quer (demanda independente). Sabendo que fará 10 bolos, você calcula quantos ovos e farinha comprar e quantos dias antes pedir — isso é o MRP!',
    examTip: 'Exemplo real do seu PDF: Cadeira (item-pai) = 1 assento + 1 estrutura + 1 encosto + 8 parafusos (itens-filhos) com Lead Time de 3 semanas nos parafusos!',
    summaryPoints: [
      { id: 'u4-s1', timestamp: 120, formattedTime: '02:00', title: 'Demanda Independente vs. Dependente', text: 'Independente = produto final comprado pelo cliente (item-pai: Cadeira). Dependente = peças calculadas pela Árvore do Produto (itens-filhos: 8 parafusos por cadeira).', icon: 'account_tree' },
      { id: 'u4-s2', timestamp: 480, formattedTime: '08:00', title: 'MRP I vs. MRP II', text: 'MRP I (anos 1960) responde: O quê? Quanto? Quando? (materiais). MRP II (anos 1980/90) soma o "Como?" (capacidade de máquinas e recursos produtivos).', icon: 'inventory_2' },
      { id: 'u4-s3', timestamp: 900, formattedTime: '15:00', title: '3 Entradas Obrigatórias do MRP', text: '1) Programa Mestre de Produção (MPS), 2) Estrutura/Árvore do Produto (BOM) e 3) Registro de Estoques e pedidos a caminho.', icon: 'list_alt' },
      { id: 'u4-s4', timestamp: 1320, formattedTime: '22:00', title: 'Necessidade Líquida e Lead Time', text: 'Sem estoque de segurança, a necessidade líquida é a falta que sobra após descontar o estoque e os recebimentos disponíveis. Conte o lead time para trás a partir da data prevista para recebimento.', icon: 'calculate' },
    ],
    writtenLesson: {
      intro: 'A Unidade IV mostra como o PPCP e o MRP ajudam a planejar materiais para a montagem. O resultado depende dos registros de estoque, da previsão e do cumprimento dos prazos.',
      blocks: [
        { id: 'u4-b1', type: 'concept', title: '1. Item-Pai (Independente) vs. Itens-Filhos (Dependentes)', body: 'Você só precisa prever vendas do item final (a Cadeira). Os componentes (1 assento, 1 estrutura metálica, 1 encosto e 8 parafusos) têm demanda dependente: se a fábrica precisa entregar 900 cadeiras, precisa automaticamente de 7.200 parafusos (900 × 8).' },
        { id: 'u4-b2', type: 'formula', title: '2. Conta de Ouro do MRP (Exemplo dos Parafusos do PDF)', formula: 'Necessidade líquida = máx(0, necessidade bruta − estoque − recebimentos disponíveis)', formulaLabel: 'Semana de liberação = Semana de recebimento planejado − Lead Time', body: 'No exemplo da professora Giovana, 4.000 parafusos são consumidos na semana 5, restando 250. A montagem da semana 11 exige 3.200, então faltam 2.950. O plano prevê chegada na semana 10, uma semana antes do uso. Com três semanas de prazo, a ordem sai na semana 7. Se a fábrica aceitasse receber na própria semana 11, a ordem poderia sair na semana 8.' },
        { id: 'u4-b3', type: 'comparison', title: '3. MRP I vs. MRP II', body: 'Diferença direta que cai em prova:', items: [
          { label: 'MRP I', text: 'Planeja Materiais: O quê? Quanto? Quando?' },
          { label: 'MRP II', text: 'Planeja Recursos de Manufatura integrados: O quê? Quanto? Quando? + Como? (máquinas, equipe, capacidade).' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença entre MRP I e MRP II?', back: 'MRP I planeja materiais (O quê, Quanto, Quando). MRP II acrescenta "Como" (recursos produtivos, capacidade e integração da empresa).' },
      { front: 'Na produção de cadeiras, os 8 parafusos são demanda independente ou dependente?', back: 'Demanda dependente (item-filho), pois a quantidade depende de quantas cadeiras (item-pai) serão fabricadas.' },
      { front: 'Como calcular a Necessidade Líquida no MRP?', back: 'Necessidade Bruta menos Estoque Disponível e Recebimentos Programados.' },
    ],
    exercises: [
      {
        id: 401,
        topic: 'Lead Time no MRP',
        question: 'A montagem usa 3.200 parafusos na semana 11. Há 250 disponíveis e o plano prevê recebimento na semana 10. Com prazo de três semanas, quantos parafusos pedir e em qual semana liberar a ordem?',
        options: [
          { id: 'u4-q1-a', letter: 'A', text: 'Pedir 3.200 parafusos na própria Semana 11.' },
          { id: 'u4-q1-b', letter: 'B', text: 'Pedir 2.950 parafusos na semana 7.' },
          { id: 'u4-q1-c', letter: 'C', text: 'Pedir 3.450 parafusos na Semana 14.' },
          { id: 'u4-q1-d', letter: 'D', text: 'Não pedir nada.' },
        ],
        correctOptionId: 'u4-q1-b',
        explanation: 'A falta é de 3.200 − 250 = 2.950 unidades. Subtraia as três semanas de prazo da semana de recebimento planejado: 10 − 3 = 7.',
        confusionDiagnosis: 'Esquecer de descontar o estoque atual ou esquecer de recuar o Lead Time.',
      },
      {
        id: 402,
        topic: 'MRP II',
        question: 'Qual pergunta adicional o MRP II trouxe em relação ao MRP I?',
        options: [
          { id: 'u4-q2-a', letter: 'A', text: 'Cálculo manual sem computador.' },
          { id: 'u4-q2-b', letter: 'B', text: 'Apenas o nome do cliente final.' },
          { id: 'u4-q2-c', letter: 'C', text: '"Como?" — considerando recursos produtivos e capacidade da fábrica.' },
          { id: 'u4-q2-d', letter: 'D', text: 'Eliminou o cadastro de estoques.' },
        ],
        correctOptionId: 'u4-q2-c',
        explanation: 'O MRP II integrou o "Como" (capacidade de máquinas, mão de obra e recursos).',
        confusionDiagnosis: 'Achar que MRP I e MRP II têm exatamente o mesmo escopo.',
      },
    ],
  },

  'fac-mod-5': {
    moduleId: 'fac-mod-5',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade V · PPCP II: Setup, Capacidade, Gargalos, PERT-CPM e OPT',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção capacidade efetiva eficiência utilização setup PERT CPM caminho crítico OPT aula',
    sessionObjective: 'Calcular Capacidade Efetiva, Produção Real, Utilização e Eficiência; entender Setup/try-out, Caminho Crítico (PERT-CPM) e os passos do OPT.',
    simpleAnalogy: 'Seu carro tem velocímetro até 200 km/h (Capacidade Projetada). Numa estrada com pedágios e semáforos, você consegue manter 120 km/h (Capacidade Efetiva). Se pegou trânsito e furou o pneu, acabou andando a 60 km/h (Produção Real)!',
    examTip: 'Decore o exemplo real do PDF da Unidade V: 100h projetadas − 36h planejadas (setup/manutenção) = 64h Efetiva; − 34h não planejadas (quebra/falta) = 30h Real. Eficiência = Real ÷ Efetiva (30 ÷ 64)!',
    summaryPoints: [
      { id: 'u5-s1', timestamp: 120, formattedTime: '02:00', title: 'Tempo de Setup e Try-outs', text: 'Setup é o tempo gasto ajustando a máquina para produzir um novo lote até liberar produção normal — incluindo os try-outs (primeiras peças de teste).', icon: 'build' },
      { id: 'u5-s2', timestamp: 480, formattedTime: '08:00', title: 'Projetada, Efetiva, Real, Utilização e Eficiência', text: 'Efetiva = Projetada − Perdas Planejadas. Real = Efetiva − Perdas Não Planejadas. Eficiência = Real ÷ Efetiva. Utilização = Real ÷ Projetada.', icon: 'speed' },
      { id: 'u5-s3', timestamp: 900, formattedTime: '15:00', title: 'Método do Caminho Crítico (PERT-CPM)', text: 'Mapeia todas as tarefas de um projeto em rede. O Caminho Crítico é a sequência mais longa sem folga: se atrasar 1 dia nele, o projeto inteiro atrasa!', icon: 'timeline' },
      { id: 'u5-s4', timestamp: 1320, formattedTime: '22:00', title: 'OPT (Optimized Production Technology)', text: 'Base da Teoria das Restrições: 1) Identificar a restrição/gargalo, 2) Explorar o gargalo ao máximo, 3) Subordinar o resto da fábrica ao ritmo do gargalo, 4) Elevar a capacidade e repetir.', icon: 'filter_alt' },
    ],
    writtenLesson: {
      intro: 'Na Unidade V você sai da teoria de planejamento e aprende a medir quanto uma fábrica realmente entrega (e onde ela perde horas preciosas toda semana), além de controlar prazos com PERT-CPM e destravar gargalos com o OPT.',
      blocks: [
        { id: 'u5-b1', type: 'concept', title: '1. Setup, Try-out e Perdas Planejadas vs. Não Planejadas', body: 'Em fábricas que produzem por lotes, trocar de um produto para outro exige ajustar a máquina (Setup) e rodar peças-teste (try-outs). Isso, junto com manutenção preventiva e troca de turno, é perda PLANEJADA. Já quebra inesperada de máquina, falta de funcionário ou espera por material são perdas NÃO PLANEJADAS.' },
        { id: 'u5-b2', type: 'formula', title: '2. Conta Real do PDF da Unidade V (Martins & Laugeni)', formula: 'Efetiva = 100h − 36h = 64h  |  Real = 64h − 34h = 30h', formulaLabel: 'Eficiência = Real ÷ Efetiva = 30 ÷ 64 = 46,9%  ·  Utilização = Real ÷ Projetada = 30 ÷ 100 = 30%', body: 'Nunca misture os dois denominadores: Eficiência mede quão bem você aproveitou o tempo planejado (Efetiva); Utilização compara o que saiu de verdade com o máximo teórico da máquina (Projetada).' },
        { id: 'u5-b3', type: 'example', title: '3. Caminho Crítico (PERT-CPM) e OPT na prática', body: 'No PERT-CPM, se você reforma uma casa e "pintar a parede" depende de "levantar o muro e secar o reboco", essa cadeia sem folga é o Caminho Crítico — atrasou ela, atrasou a entrega. Já no OPT, o foco total é no gargalo: você desenha o fluxo, encontra a restrição, explora sem desperdiçar um minuto nela e subordina as demais etapas ao seu ritmo.' },
      ],
    },
    flashcards: [
      { front: 'O que é Tempo de Setup e o que são try-outs?', back: 'Setup é o tempo de preparação da máquina para um novo lote até liberar produção normal; try-outs são as primeiras peças produzidas para testar se o ajuste ficou bom.' },
      { front: 'Qual a diferença entre Eficiência e Utilização?', back: 'Eficiência = Produção Real ÷ Capacidade Efetiva. Utilização = Produção Real ÷ Capacidade Projetada.' },
      { front: 'O que acontece se uma tarefa do Caminho Crítico (PERT-CPM) atrasar 2 dias?', back: 'O projeto inteiro atrasa 2 dias, porque o Caminho Crítico tem folga zero!' },
      { front: 'Quais são os 3 primeiros passos do OPT?', back: '1) Identificar a restrição (gargalo), 2) Explorar a restrição ao máximo, 3) Subordinar todo o restante do processo ao ritmo dela.' },
    ],
    exercises: [
      {
        id: 5001,
        topic: 'Capacidade Efetiva e Eficiência',
        question: 'Uma máquina tem 100h semanais de capacidade projetada, 36h de paradas planejadas e 34h de paradas não planejadas. Qual é a Capacidade Efetiva e a Produção Real?',
        options: [
          { id: 'u5-q1-a', letter: 'A', text: 'Capacidade Efetiva = 100h; Produção Real = 70h.' },
          { id: 'u5-q1-b', letter: 'B', text: 'Capacidade Efetiva = 30h; Produção Real = 64h.' },
          { id: 'u5-q1-c', letter: 'C', text: 'Capacidade Efetiva = 66h; Produção Real = 36h.' },
          { id: 'u5-q1-d', letter: 'D', text: 'Capacidade Efetiva = 64h; Produção Real = 30h.' },
        ],
        correctOptionId: 'u5-q1-d',
        explanation: 'Efetiva = 100 − 36 = 64h. Produção Real = 64 − 34 = 30h.',
        confusionDiagnosis: 'Descontar as perdas não planejadas antes de calcular a Capacidade Efetiva.',
      },
      {
        id: 5002,
        topic: 'Setup e Try-out',
        question: 'Na preparação de uma máquina para trocar de lote, as primeiras peças feitas apenas para testar se o equipamento está calibrado chamam-se:',
        options: [
          { id: 'u5-q2-a', letter: 'A', text: 'Try-outs (parte do tempo de setup).' },
          { id: 'u5-q2-b', letter: 'B', text: 'Estoque de segurança.' },
          { id: 'u5-q2-c', letter: 'C', text: 'Demanda independente.' },
          { id: 'u5-q2-d', letter: 'D', text: 'Caminho crítico.' },
        ],
        correctOptionId: 'u5-q2-a',
        explanation: 'Conforme a Unidade V, o tempo de setup inclui os try-outs (peças iniciais de verificação).',
        confusionDiagnosis: 'Achar que o setup acaba antes do primeiro teste de qualidade.',
      },
      {
        id: 5003,
        topic: 'PERT-CPM',
        question: 'No Método do Caminho Crítico (PERT-CPM), por que o gestor vigia com máxima atenção as atividades do caminho crítico?',
        options: [
          { id: 'u5-q3-a', letter: 'A', text: 'Porque são as atividades mais baratas do projeto.' },
          { id: 'u5-q3-b', letter: 'B', text: 'Porque elas não têm folga: qualquer atraso nelas atrasa a entrega final do projeto.' },
          { id: 'u5-q3-c', letter: 'C', text: 'Porque podem ser puladas sem impacto.' },
          { id: 'u5-q3-d', letter: 'D', text: 'Porque têm folga infinita.' },
        ],
        correctOptionId: 'u5-q3-b',
        explanation: 'O caminho crítico é o trajeto mais longo da rede de atividades e possui folga zero.',
        confusionDiagnosis: 'Achar que caminho crítico é o caminho mais curto.',
      },
    ],
  },

  'fac-mod-6': {
    moduleId: 'fac-mod-6',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade VI · Qualidade, Tecnologia (CNC/Robótica), P+L e PNRS',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção controle de qualidade custos da qualidade produção mais limpa PNRS CNC aula',
    sessionObjective: 'Entender Qualidade e seus custos/indicadores, tecnologias de processo (CNC e Robótica), Melhoria Contínua, Produção mais Limpa (P+L) e a Lei da PNRS.',
    simpleAnalogy: 'Tratar poluição só depois que a fábrica já sujou a água ("fim de tubo") é igual enxugar gelo. A Produção mais Limpa (P+L) evita gerar o lixo já na raiz do processo!',
    examTip: 'A Unidade VI conecta Qualidade (custos de prevenção, avaliação e falhas), Tecnologia (CNC = Comando Numérico Computadorizado + Robótica) e Sustentabilidade (P+L previne na fonte vs. fim de tubo; PNRS = responsabilidade compartilhada pelos resíduos).',
    summaryPoints: [
      { id: 'u6-s1', timestamp: 120, formattedTime: '02:00', title: 'Qualidade, Custos e Indicadores', text: 'Qualidade é atender ou superar a expectativa do cliente (hoje amplificada por reviews online). Os custos dividem-se em Prevenção, Avaliação, Falhas Internas (retrabalho) e Falhas Externas (garantia/perda do cliente).', icon: 'verified' },
      { id: 'u6-s2', timestamp: 480, formattedTime: '08:00', title: 'Tecnologia de Processo: CNC e Robótica', text: 'Máquinas CNC (Comando Numérico Computadorizado) executam cortes/usinagem por código com altíssima precisão e menos perdas. A robótica assume tarefas repetitivas, pesadas ou perigosas.', icon: 'precision_manufacturing' },
      { id: 'u6-s3', timestamp: 900, formattedTime: '15:00', title: 'Melhoria Contínua (Kaizen / PDCA)', text: 'Buscar pequenas melhorias constantes todos os dias — envolvendo a equipe do chão de fábrica para cortar defeitos, tempo e desperdício.', icon: 'autorenew' },
      { id: 'u6-s4', timestamp: 1320, formattedTime: '22:00', title: 'Produção mais Limpa (P+L) e PNRS', text: 'Enquanto o tratamento "fim de tubo" limpa o resíduo depois que ele já foi gerado, a P+L redesenha o processo para não gerar resíduo. A PNRS (Lei 12.305/2010) cria logística reversa e responsabilidade compartilhada.', icon: 'eco' },
    ],
    writtenLesson: {
      intro: 'A última unidade fecha a disciplina olhando para o presente e o futuro das operações: entregar qualidade impecável com menos perdas usando automação (CNC/robôs) e produzindo sem destruir o meio ambiente.',
      blocks: [
        { id: 'u6-b1', type: 'concept', title: '1. Custos da Qualidade: prevenir custa muito menos que consertar', body: 'Investir em treinamento e manutenção (Prevenção) ou inspeção (Avaliação) é muito mais barato do que jogar peça fora na fábrica (Falha Interna) ou pior: deixar o produto quebrado chegar ao cliente (Falha Externa), queimando a reputação nas redes sociais em minutos.' },
        { id: 'u6-b2', type: 'comparison', title: '2. Tratamento "Fim de Tubo" vs. Produção mais Limpa (P+L)', body: 'Diferença importantíssima na Unidade VI:', items: [
          { label: 'Fim de Tubo (Reativo)', text: 'A fábrica gera o resíduo/efluente normalmente e só no final trata ou filtra para descartar dentro da lei.' },
          { label: 'Produção mais Limpa — P+L (Preventivo)', text: 'Repensa matérias-primas, máquinas (como CNC/laser) e processos para evitar gerar o resíduo desde o início e reaproveitar sobras.' },
        ] },
        { id: 'u6-b3', type: 'application', title: '3. CNC, Robótica e Política Nacional dos Resíduos Sólidos (PNRS)', body: 'Máquinas CNC seguem instruções digitais que reduzem erro humano e sucata. Já a PNRS responsabiliza fabricantes, importadores, distribuidores, comerciantes e consumidores pelo destino correto das embalagens e produtos após o uso (logística reversa).' },
      ],
    },
    flashcards: [
      { front: 'O que significa a sigla CNC na manufatura?', back: 'Comando Numérico Computadorizado — máquinas-ferramentas guiadas por instruções codificadas para máxima precisão e menos perdas.' },
      { front: 'Qual a diferença entre "Fim de Tubo" e Produção mais Limpa (P+L)?', back: 'Fim de tubo trata o resíduo depois de gerado; P+L atua preventivamente no processo para não gerar resíduo ou reaproveitá-lo.' },
      { front: 'Qual é o custo da qualidade mais caro para a empresa?', back: 'Falha Externa — quando o defeito chega ao cliente (devolução, garantia, processo e perda de reputação).' },
    ],
    exercises: [
      {
        id: 6001,
        topic: 'Produção mais Limpa (P+L)',
        question: 'Qual a principal diferença entre a abordagem "fim de tubo" e a Produção mais Limpa (P+L)?',
        options: [
          { id: 'u6-q1-a', letter: 'A', text: 'São sinônimos exatos.' },
          { id: 'u6-q1-b', letter: 'B', text: 'A P+L proíbe qualquer uso de tecnologia.' },
          { id: 'u6-q1-c', letter: 'C', text: 'Fim de tubo trata resíduos só após gerados; a P+L age preventivamente no processo para evitar a geração de resíduos.' },
          { id: 'u6-q1-d', letter: 'D', text: 'Fim de tubo só se aplica a escritórios.' },
        ],
        correctOptionId: 'u6-q1-c',
        explanation: 'A P+L foca na prevenção na fonte, enquanto fim de tubo apenas remedia depois que o poluente foi gerado.',
        confusionDiagnosis: 'Achar que P+L significa apenas instalar filtros no final da chaminé.',
      },
      {
        id: 6002,
        topic: 'Tecnologia de Processo (CNC)',
        question: 'Máquinas-ferramentas guiadas por instruções codificadas que aumentam precisão e reduzem perdas de material são chamadas de:',
        options: [
          { id: 'u6-q2-a', letter: 'A', text: 'Inventário Geral.' },
          { id: 'u6-q2-b', letter: 'B', text: 'DOAR.' },
          { id: 'u6-q2-c', letter: 'C', text: 'Grid Gerencial.' },
          { id: 'u6-q2-d', letter: 'D', text: 'CNC (Comando Numérico Computadorizado).' },
        ],
        correctOptionId: 'u6-q2-d',
        explanation: 'CNC usa código digital para controlar corte/usinagem com repetibilidade e menor desperdício.',
        confusionDiagnosis: 'Confundir siglas industriais (CNC) com siglas contábeis.',
      },
    ],
  },
};
