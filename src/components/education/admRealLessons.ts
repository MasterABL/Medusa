import { ExerciseQuestion, LiveSummaryPoint, WrittenLesson } from './types';

export interface RichModuleLesson {
  moduleId: string;
  disciplineCode: string;
  discipline: string;
  topic: string;
  estimatedDuration: string;
  youtubeQuery: string;
  sessionObjective: string;
  /** Analogia simples do dia a dia para fixar a ideia central em 15 segundos */
  simpleAnalogy: string;
  /** Dica prática de prova A1/A2 da Cruzeiro do Sul */
  examTip: string;
  summaryPoints: LiveSummaryPoint[];
  writtenLesson: WrittenLesson;
  flashcards: Array<{ front: string; back: string }>;
  exercises: ExerciseQuestion[];
  showOperationsLab?: boolean;
}

/**
 * Aulas completas e acessíveis construídas diretamente dos 4 PDFs reais de
 * Administração da Produção (Profa. Giovana Gavioli — Cruzeiro do Sul Virtual)
 * + módulos completos de Psicologia do Trabalho, Gestão da Demanda e Demonstrações Financeiras.
 */
export const ADM_REAL_LESSONS: Record<string, RichModuleLesson> = {
  // ============================================================================
  // ADM-PROD · UNIDADE I (PDF REAL: 20 páginas — Evolução da Produção)
  // ============================================================================
  'fac-mod-1': {
    moduleId: 'fac-mod-1',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade I · Evolução da Produção: do Artesão à Produção Enxuta',
    estimatedDuration: '30 min',
    youtubeQuery: 'Administração da Produção evolução artesanato fordismo toyotismo aula',
    sessionObjective:
      'Entender de forma simples como o jeito de produzir mudou do artesão até o modelo Toyota, a diferença entre produto e serviço e como a produção conversa com toda a empresa.',
    simpleAnalogy:
      'Pense na diferença entre um alfaiate que faz 1 terno sob medida do começo ao fim (artesão), uma fábrica fazendo 10.000 camisetas iguais todo dia (produção em massa) e uma hamburgueria que só grelha o lanche quando o pedido entra na tela para não sobrar nada (produção enxuta).',
    examTip:
      'Na prova A1/A2, quase sempre comparam Produção em Massa (estoques altos, tudo padronizado, foco em máquina) com Produção Enxuta/Toyota (estoques baixos, variedade, zero desperdício) — e cobram as 4 diferenças entre Produto e Serviço.',
    summaryPoints: [
      {
        id: 'u1-s1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'Do Artesão às Revoluções Industriais',
        text: 'Antes das fábricas, o artesão fazia tudo sozinho (comprando material, produzindo e entregando), o que deixava o produto caro e demorado. A 1ª Revolução trouxe a máquina a vapor; a 2ª trouxe eletricidade e linha de montagem; a 3ª trouxe computadores, robótica e automação.',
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
        text: 'A Produção em Massa (EUA pós-guerra) usa máquinas pesadas, altos estoques e produtos iguais para nunca faltar. No Japão pós-guerra, sem dinheiro e sem espaço, a Toyota criou a Produção Enxuta: produzir só o necessário, sem desperdício e com mais variedade.',
        icon: 'compare_arrows',
      },
      {
        id: 'u1-s4',
        timestamp: 1140,
        formattedTime: '19:00',
        title: 'Produtos vs. Serviços e Integração na Empresa',
        text: 'Produto é físico (tangível), você pode estocar e produzir longe do cliente. Serviço é intangível, não pode ser estocado e acontece junto com o cliente (ex.: corte de cabelo). A produção depende direto de Marketing, Finanças, RH e Logística.',
        icon: 'hub',
      },
    ],
    writtenLesson: {
      intro:
        'A função produção é simplesmente o jeito como uma empresa reúne pessoas, máquinas e materiais para entregar um produto ou serviço. Segundo Slack (citado no seu PDF da Unidade I), administrar a produção é cuidar dessas decisões no dia a dia. Para entender como as empresas funcionam hoje, vale enxergar o caminho desde o artesão até a Toyota.',
      blocks: [
        {
          id: 'u1-b1',
          type: 'concept',
          title: '1. Como chegamos às fábricas modernas (sem complicação)',
          body: 'No fim da Idade Média, quem produzia era o artesão (sapateiro, alfaiate, marceneiro): ele comprava o material, fazia a peça à mão e entregava ao cliente. Era personalizado, mas lento e caro. Com a 1ª Revolução Industrial (máquina a vapor), o trabalho saiu de casa e foi para fábricas. Na 2ª Revolução (eletricidade), surgiram carros acessíveis (Daimler/Benz e o Ford T de Henry Ford em 1908). Frederick Taylor entrou estudando tempos e movimentos — dividindo o trabalho em tarefas simples e repetitivas para produzir muito mais rápido. Depois de 1945, a 3ª Revolução trouxe computadores, robótica e comunicação instantânea.',
        },
        {
          id: 'u1-b2',
          type: 'comparison',
          title: '2. Produção em Massa vs. Produção Enxuta (Lean)',
          body: 'Depois da 2ª Guerra Mundial, os EUA precisavam abastecer o mercado rapidamente (Massa), enquanto o Japão estava quebrado e sem espaço para guardar estoque (Enxuta). Veja a diferença na prática:',
          items: [
            {
              label: 'Produção em Massa (Ford / EUA)',
              text: 'Muitas máquinas e trabalhadores, produtos bem padronizados (pouca variedade), estoques enormes de matéria-prima e de produto pronto. Objetivo: manter a máquina girando 100% do tempo.',
            },
            {
              label: 'Produção Enxuta (Toyota / Japão)',
              text: 'Foco em cortar desperdícios, estoques mínimos (só produz o que o mercado pede), trabalhadores multifuncionais e mais variedade de modelos para agradar o cliente.',
            },
          ],
        },
        {
          id: 'u1-b3',
          type: 'comparison',
          title: '3. Produto (Bem Físico) vs. Serviço',
          body: 'Toda empresa entrega um bem físico, um serviço, ou um pacote com os dois (como um restaurante: comida + atendimento).',
          items: [
            {
              label: 'Produto (Ex.: Celular, Embalagem)',
              text: 'Você consegue tocar (tangível), fabricar hoje e vender mês que vem (estocável), e o cliente geralmente não assiste à fabricação.',
            },
            {
              label: 'Serviço (Ex.: Dentista, Uber, Aula)',
              text: 'É uma experiência (intangível), acontece na hora com o cliente presente (simultaneidade) e se o horário passar vazio não dá para estocar (perecibilidade).',
            },
          ],
        },
        {
          id: 'u1-b4',
          type: 'application',
          title: '4. A Produção não trabalha sozinha na empresa',
          body: 'No seu trabalho real (como numa indústria como a Toppan/Inapel), a Produção conversa todo dia com os outros setores: com Marketing (saber o que o cliente quer comprar), Finanças (ter caixa e controlar custos), RH (contratar ou treinar operadores conforme a demanda) e Logística (garantir que a matéria-prima chegue e o produto acabado seja entregue sem atraso).',
        },
      ],
    },
    flashcards: [
      {
        front: 'Qual era a principal característica do trabalho do artesão antes das fábricas?',
        back: 'Ele fazia todo o processo sozinho (da compra da matéria-prima até a entrega final), com alta personalização, mas custo alto e baixo volume.',
      },
      {
        front: 'O que Frederick Taylor introduziu na Administração da Produção?',
        back: 'A Organização Racional do Trabalho: estudo de tempos e movimentos, divisão de tarefas e especialização para aumentar a eficiência.',
      },
      {
        front: 'Qual a diferença central entre Produção em Massa e Produção Enxuta (Toyota)?',
        back: 'Massa foca em padronização, máquinas no máximo e estoques altos. Enxuta foca em eliminar desperdícios, estoques baixos e mais variedade.',
      },
      {
        front: 'Por que um serviço não pode ser estocado como um produto físico?',
        back: 'Porque o serviço é intangível e consumido no mesmo momento em que é produzido (simultaneidade e perecibilidade — ex.: assento vazio em um voo perdido).',
      },
    ],
    exercises: [
      {
        id: 101,
        topic: 'Produção em Massa vs. Produção Enxuta',
        question:
          'No pós-guerra (anos 1950), por que o Japão desenvolveu a Produção Enxuta (base do Lean) em vez de copiar exatamente a Produção em Massa americana?',
        options: [
          {
            id: 'u1-q1-a',
            letter: 'A',
            text: 'Porque o Japão tinha poucos recursos financeiros e pouco espaço físico, precisando eliminar desperdícios e evitar altos estoques.',
          },
          {
            id: 'u1-q1-b',
            letter: 'B',
            text: 'Porque os japoneses queriam fabricar apenas um único modelo de carro preto em grandes estoques.',
          },
          {
            id: 'u1-q1-c',
            letter: 'C',
            text: 'Porque não existia eletricidade nas fábricas japonesas nessa década.',
          },
          {
            id: 'u1-q1-d',
            letter: 'D',
            text: 'Porque a produção enxuta proíbe o uso de máquinas e volta ao artesanato manual.',
          },
        ],
        correctOptionId: 'u1-q1-a',
        explanation:
          'Sem capital sobrando nem espaço para estocar grandes lotes, a Toyota precisou criar um sistema que produzisse com menos estoque, menos desperdício e mais flexibilidade.',
        confusionDiagnosis: 'Confundir Produção Enxuta com trabalho artesanal. Enxuta usa tecnologia, mas sem excesso de estoque.',
      },
      {
        id: 102,
        topic: 'Taylor e Ford',
        question:
          'Qual contribuição é atribuída diretamente a Frederick Taylor na evolução da produção?',
        options: [
          { id: 'u1-q2-a', letter: 'A', text: 'Criação do Just-in-Time japonês na Toyota.' },
          {
            id: 'u1-q2-b',
            letter: 'B',
            text: 'Estudo de tempos e movimentos, divisão de tarefas e organização racional do trabalho.',
          },
          { id: 'u1-q2-c', letter: 'C', text: 'Invenção da máquina a vapor na 1ª Revolução Industrial.' },
          { id: 'u1-q2-d', letter: 'D', text: 'Criação do modelo de produção artesanal medieval.' },
        ],
        correctOptionId: 'u1-q2-b',
        explanation:
          'Taylor sistematizou a análise científica do trabalho (tempos e movimentos + divisão de tarefas), que depois potencializou a linha de montagem de Ford.',
        confusionDiagnosis: 'Trocar Taylor (estudo de tempos e tarefas) por Ford (linha de montagem móvel do Ford T).',
      },
      {
        id: 103,
        topic: 'Produtos vs. Serviços',
        question:
          'Um cliente vai a um salão cortar o cabelo e já avalia a qualidade enquanto o serviço acontece. Qual característica dos serviços aparece claramente nesse exemplo?',
        options: [
          { id: 'u1-q3-a', letter: 'A', text: 'Estocabilidade: o corte pode ser guardado para a semana seguinte.' },
          { id: 'u1-q3-b', letter: 'B', text: 'Tangibilidade absoluta sem presença do cliente.' },
          {
            id: 'u1-q3-c',
            letter: 'C',
            text: 'Simultaneidade (produção e consumo acontecem ao mesmo tempo, com feedback imediato).',
          },
          { id: 'u1-q3-d', letter: 'D', text: 'Produção em massa sem contato humano.' },
        ],
        correctOptionId: 'u1-q3-c',
        explanation:
          'Em serviços, produzir e consumir ocorrem juntos, na frente do cliente, permitindo feedback instantâneo.',
        confusionDiagnosis: 'Achar que o feedback em serviços só chega semanas depois como em produtos vendidos no varejo.',
      },
      {
        id: 104,
        topic: 'Função Produção nas Organizações',
        question:
          'Se a área de Produção prevê um pico de pedidos no Natal e precisa de operadores temporários, com qual departamento ela precisa alinhar diretamente essa ação?',
        options: [
          { id: 'u1-q4-a', letter: 'A', text: 'Recursos Humanos (contratação/treinamento de pessoal temporário).' },
          { id: 'u1-q4-b', letter: 'B', text: 'Apenas Jurídico Tributário.' },
          { id: 'u1-q4-c', letter: 'C', text: 'Nenhum, pois a produção contrata de forma isolada.' },
          { id: 'u1-q4-d', letter: 'D', text: 'Apenas Contabilidade Fiscal.' },
        ],
        correctOptionId: 'u1-q4-a',
        explanation:
          'Conforme a Unidade I, Produção e Recursos Humanos trabalham juntos na contratação, treinamento ou ajuste de equipe fixa e temporária conforme a demanda.',
        confusionDiagnosis: 'Enxergar a produção como setor isolado em vez de integrado a RH, Logística, Marketing e Finanças.',
      },
      {
        id: 105,
        topic: 'Princípios da Produção em Massa',
        question:
          'Qual das características abaixo NÃO faz parte dos princípios clássicos da Produção em Massa?',
        options: [
          { id: 'u1-q5-a', letter: 'A', text: 'Altos estoques de matérias-primas e produtos acabados.' },
          { id: 'u1-q5-b', letter: 'B', text: 'Uso intensivo de máquinas e grande número de trabalhadores.' },
          { id: 'u1-q5-c', letter: 'C', text: 'Foco em eficiência produtiva com produtos padronizados.' },
          {
            id: 'u1-q5-d',
            letter: 'D',
            text: 'Estoque zero e customização exclusiva feita à mão para cada cliente.',
          },
        ],
        correctOptionId: 'u1-q5-d',
        explanation:
          'A Produção em Massa trabalha justamente com altos estoques e produtos padronizados — o oposto de estoque zero e peças exclusivas.',
        confusionDiagnosis: 'Não ler o "NÃO" no enunciado e marcar uma característica verdadeira da produção em massa.',
      },
    ],
  },

  // ============================================================================
  // ADM-PROD · UNIDADE II (PDF REAL: 24 páginas — Processo Produtivo, 4 Vs, Slack)
  // ============================================================================
  'fac-mod-2': {
    moduleId: 'fac-mod-2',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade II · Processo Produtivo, Os 4 Vs e Objetivos de Desempenho',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção processo de transformação 4 Vs objetivos de desempenho Slack aula',
    sessionObjective:
      'Entender como funciona o modelo Entrada → Transformação → Saída, os 4 Vs da produção e como os 5 Objetivos de Desempenho (Slack) definem a estratégia da empresa.',
    simpleAnalogy:
      'Imagine uma padaria: farinha, água e fermento são as entradas; o forno e o padeiro transformam tudo; o pão quentinho é a saída; e a cara de satisfação (ou reclamação) do cliente é o feedback que ajusta a receita de amanhã.',
    examTip:
      'Decore os 4 Vs (Volume, Variedade, Variação da demanda, Visibilidade) e os 5 Objetivos de Desempenho de Slack (Qualidade, Velocidade, Confiabilidade, Flexibilidade e Custo) — é o assunto que mais cai na Unidade II!',
    summaryPoints: [
      {
        id: 'u2-s1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'Processo de Transformação + Feedback',
        text: 'Toda operação recebe entradas (recursos transformados: materiais, informações ou clientes + recursos transformadores: equipe e instalações), processa e entrega saídas. O feedback do cliente mostra o que melhorar.',
        icon: 'sync_alt',
      },
      {
        id: 'u2-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Os 4 Vs da Produção',
        text: 'Toda operação varia em 4 dimensões: Volume (quanto produz), Variedade (quantos tipos diferentes), Variação da demanda (se oscila muito no ano, como hotel na praia) e Visibilidade (quanto o cliente vê o processo acontecendo).',
        icon: 'tune',
      },
      {
        id: 'u2-s3',
        timestamp: 900,
        formattedTime: '15:00',
        title: 'Os 5 Objetivos de Desempenho (Slack)',
        text: 'Qualidade (fazer certo), Velocidade (fazer rápido), Confiabilidade (cumprir o prazo combinado), Flexibilidade (adaptar-se sem travar) e Custo (gastar menos para oferecer preço competitivo).',
        icon: 'workspace_premium',
      },
      {
        id: 'u2-s4',
        timestamp: 1320,
        formattedTime: '22:00',
        title: 'Estratégias de Produção na Prática',
        text: 'Nenhuma empresa consegue ser a melhor nos 5 objetivos ao mesmo tempo. A estratégia escolhe quais são prioridade (ex.: fast-food prioriza velocidade e custo; hospital prioriza qualidade e confiabilidade).',
        icon: 'flag',
      },
    ],
    writtenLesson: {
      intro:
        'Se a Unidade I mostrou a história das fábricas, a Unidade II abre o capô de qualquer empresa (fábrica, banco, loja ou hospital) para mostrar como ela transforma recursos em resultado e como decide onde ser excelente.',
      blocks: [
        {
          id: 'u2-b1',
          type: 'concept',
          title: '1. Entrada → Transformação → Saída (com Feedback)',
          body: 'Pense em dois tipos de entrada: os "recursos transformados" (o que muda — matéria-prima, dados ou o próprio cliente no hospital) e os "recursos transformadores" (quem faz a mudança acontecer — funcionários e máquinas). Depois da entrega, vem o feedback: se o cliente elogia, reforçamos o padrão; se reclama, corrigimos o processo ou trocamos o fornecedor. Em serviços (como um corte de cabelo), esse feedback acontece ao vivo!',
        },
        {
          id: 'u2-b2',
          type: 'comparison',
          title: '2. Os 4 Vs da Produção (fácil de lembrar com exemplos)',
          body: 'Os 4 Vs explicam por que uma lanchonete de rede funciona diferente de um restaurante de luxo:',
          items: [
            {
              label: 'Volume & Variedade',
              text: 'Volume alto + Variedade baixa (ex.: fábrica de refrigerante) = tudo repetitivo e custo unitário baixo. Volume baixo + Variedade alta (ex.: marcenaria sob medida) = mais artesanal e custo maior.',
            },
            {
              label: 'Variação da Demanda & Visibilidade',
              text: 'Variação alta = hotel na praia (lotado no verão, vazio no inverno, exige flexibilidade). Visibilidade alta = cliente vê tudo (salão, recepção de hotel), exigindo equipe simpática e ambiente organizado.',
            },
          ],
        },
        {
          id: 'u2-b3',
          type: 'formula',
          title: '3. Os 5 Objetivos de Desempenho de Nigel Slack',
          formula: 'Qualidade · Velocidade · Confiabilidade · Flexibilidade · Custo',
          formulaLabel: 'Fazer certo · Fazer rápido · Fazer no prazo · Mudar quando preciso · Fazer barato',
          body: 'Repare numa pegadinha boa: quando você melhora Qualidade (menos retrabalho), Velocidade (menos espera), Confiabilidade (menos imprevisto) e Flexibilidade (trocas rápidas sem parar a fábrica), todos os 4 ajudam a baixar o Custo lá no final!',
        },
        {
          id: 'u2-b4',
          type: 'example',
          title: '4. Exemplo Prático de Estratégia',
          body: 'Compare duas empresas: um Pronto-Socorro não pode errar diagnóstico (Qualidade) nem demorar (Velocidade). Já um supermercado atacadista foca em Custo baixo e Confiabilidade de estoque. As decisões estratégicas de fornecedores, estoques e planejamento sempre seguem esses objetivos escolhidos.',
        },
      ],
    },
    flashcards: [
      {
        front: 'Qual a diferença entre Recursos Transformados e Recursos Transformadores?',
        back: 'Transformados são o que muda no processo (materiais, informações, clientes). Transformadores são quem executa a mudança (pessoas e instalações/máquinas).',
      },
      {
        front: 'Quais são os 4 Vs da Produção?',
        back: 'Volume, Variedade, Variação da demanda e Visibilidade.',
      },
      {
        front: 'O que significa "Visibilidade" nos 4 Vs?',
        back: 'Quanto do processo produtivo o cliente enxerga acontecendo (alta em um restaurante aberto ou hospital; baixa numa fábrica fechada).',
      },
      {
        front: 'Quais são os 5 Objetivos de Desempenho de Slack?',
        back: 'Qualidade (certo), Velocidade (rápido), Confiabilidade (no prazo), Flexibilidade (adaptar) e Custo (barato).',
      },
    ],
    exercises: [
      {
        id: 201,
        topic: 'Os 4 Vs da Produção',
        question:
          'Um hotel no litoral fica com 100% de ocupação em janeiro e apenas 20% em junho. Qual dimensão dos 4 Vs descreve exatamente esse desafio?',
        options: [
          { id: 'u2-q1-a', letter: 'A', text: 'Variação da demanda (sazonalidade/oscilação ao longo do tempo).' },
          { id: 'u2-q1-b', letter: 'B', text: 'Volume fixo sem sazonalidade.' },
          { id: 'u2-q1-c', letter: 'C', text: 'Baixa visibilidade.' },
          { id: 'u2-q1-d', letter: 'D', text: 'Padronização contínua.' },
        ],
        correctOptionId: 'u2-q1-a',
        explanation:
          'Quando a procura sobe e desce drasticamente conforme a época do ano, a operação enfrenta alta Variação da demanda.',
        confusionDiagnosis: 'Confundir Variedade (tipos de produtos) com Variação da demanda (oscilação na quantidade procurada).',
      },
      {
        id: 202,
        topic: 'Objetivos de Desempenho (Slack)',
        question:
          'Uma transportadora promete entregar encomendas em 3 dias úteis e cumpre rigorosamente esse prazo em 99% dos pedidos. Qual objetivo de desempenho ela está entregando com excelência?',
        options: [
          { id: 'u2-q2-a', letter: 'A', text: 'Confiabilidade (entregar exatamente no prazo prometido).' },
          { id: 'u2-q2-b', letter: 'B', text: 'Flexibilidade de produto.' },
          { id: 'u2-q2-c', letter: 'C', text: 'Visibilidade de atendimento.' },
          { id: 'u2-q2-d', letter: 'D', text: 'Custo variável.' },
        ],
        correctOptionId: 'u2-q2-a',
        explanation:
          'Confiabilidade é cumprir a promessa feita ao cliente (entregar no prazo combinado, sem falhar).',
        confusionDiagnosis: 'Confundir Velocidade (ser rápido) com Confiabilidade (cumprir o prazo combinado).',
      },
      {
        id: 203,
        topic: 'Processo de Transformação',
        question:
          'Em uma clínica médica, o paciente entra com um sintoma e sai tratado após o atendimento dos médicos e equipamentos. Nessa operação, o paciente é classificado como:',
        options: [
          { id: 'u2-q3-a', letter: 'A', text: 'Recurso transformado (cliente sendo processado/atendido).' },
          { id: 'u2-q3-b', letter: 'B', text: 'Recurso transformador (equipamento).' },
          { id: 'u2-q3-c', letter: 'C', text: 'Estoque de matéria-prima.' },
          { id: 'u2-q3-d', letter: 'D', text: 'Custo fixo indireto.' },
        ],
        correctOptionId: 'u2-q3-a',
        explanation:
          'Recursos transformados podem ser materiais, informações ou os próprios clientes (hospitais, escolas, hotéis).',
        confusionDiagnosis: 'Achar que só matéria-prima física pode ser recurso transformado.',
      },
      {
        id: 204,
        topic: 'Impacto nos Custos',
        question:
          'Como melhorar Qualidade e Flexibilidade dentro de uma fábrica acaba reduzindo o Custo total?',
        options: [
          {
            id: 'u2-q4-a',
            letter: 'A',
            text: 'Menos erros eliminam retrabalho e desperdício, e trocas rápidas evitam máquina parada.',
          },
          { id: 'u2-q4-b', letter: 'B', text: 'Aumentando o preço final para o consumidor.' },
          { id: 'u2-q4-c', letter: 'C', text: 'Eliminando qualquer inspeção no processo.' },
          { id: 'u2-q4-d', letter: 'D', text: 'Aumentando o estoque parado no almoxarifado.' },
        ],
        correctOptionId: 'u2-q4-a',
        explanation:
          'Qualidade corta retrabalho/refugo e Flexibilidade reduz tempo perdido em setups — ambos derrubam o custo operacional.',
        confusionDiagnosis: 'Achar que qualidade sempre aumenta custo; na verdade, a falta de qualidade (retrabalho) é que custa caro.',
      },
      {
        id: 205,
        topic: 'Estratégia de Produção',
        question:
          'Qual afirmação resume corretamente a relação entre os 4 Vs e o custo unitário de produção?',
        options: [
          {
            id: 'u2-q5-a',
            letter: 'A',
            text: 'Em geral, alto volume e baixa variedade permitem maior padronização e menor custo por unidade.',
          },
          { id: 'u2-q5-b', letter: 'B', text: 'Alta variedade e baixo volume sempre geram o menor custo unitário.' },
          { id: 'u2-q5-c', letter: 'C', text: 'Os 4 Vs não influenciam o custo do produto.' },
          { id: 'u2-q5-d', letter: 'D', text: 'Alta variação de demanda reduz custos de contratação.' },
        ],
        correctOptionId: 'u2-q5-a',
        explanation:
          'Alto volume + baixa variedade diluem custos fixos e automatizam tarefas repetitivas, baixando o custo unitário.',
        confusionDiagnosis: 'Inverter a relação entre variedade e custo unitário.',
      },
    ],
  },

  // ============================================================================
  // ADM-PROD · UNIDADE III (PDF REAL: 22 páginas — Projetos, Layout, Localização)
  // ============================================================================
  'fac-mod-3': {
    moduleId: 'fac-mod-3',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade III · Projetos Produtivos, Tipos de Layout e Localização',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção tipos de layout arranjo físico posicional funcional celular produto aula',
    sessionObjective:
      'Dominar os tipos de processos (manufatura e serviços), escolher o layout (arranjo físico) certo para cada operação, balancear gargalos e entender decisões de localização (clusters e condomínios industriais).',
    simpleAnalogy:
      'Layout é como organizar uma cozinha: se a geladeira fica longe da pia e do fogão, você perde tempo andando à toa. Numa fábrica é igual — o jeito de posicionar máquinas e pessoas define se o fluxo anda liso ou trava no gargalo.',
    examTip:
      'A questão clássica da Unidade III dá um exemplo real (navio/avião, hospital, montadora de carros, oficina) e pede qual dos 4 Layouts (Posicional, Funcional, Celular ou Por Produto) está sendo usado!',
    showOperationsLab: true,
    summaryPoints: [
      {
        id: 'u3-s1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'Tipos de Processo: Manufatura e Serviços',
        text: 'Na manufatura: Projeto (único, ex. ponte), Jobbing (sob encomenda, ex. gráfica rápida), Lotes (ex. roupas), Massa (ex. carros) e Contínuo (24h sem parar, ex. refinaria/siderúrgica). Em serviços: Profissionais, Loja de Serviços e Massa.',
        icon: 'factory',
      },
      {
        id: 'u3-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Os 4 Tipos de Layout (Arranjo Físico)',
        text: 'Posição Fixa (o produto fica parado e a equipe vai até ele: avião/navio); Funcional/Processo (máquinas parecidas juntas: hospital/oficina); Celular (mini-fábricas por família de produtos); Por Produto/Linha (sequência fixa: montadora).',
        icon: 'dashboard_customize',
      },
      {
        id: 'u3-s3',
        timestamp: 900,
        formattedTime: '15:00',
        title: 'Balanceamento, Gargalos e Sustentabilidade no Layout',
        text: 'Um bom layout reduz movimentação inútil, equilibra gargalos e ociosidade (Takt Time) e ainda reduz rejeitos, materiais tóxicos e desperdício de energia/água.',
        icon: 'speed',
      },
      {
        id: 'u3-s4',
        timestamp: 1320,
        formattedTime: '22:00',
        title: 'Localização: Clusters e Condomínio Industrial',
        text: 'Onde instalar a empresa muda frete, mão de obra e impostos. Clusters (ex.: Vale do Silício) reúnem empresas do mesmo ramo com universidades e fornecedores; Condomínio Industrial coloca fornecedores dentro/ao lado da montadora.',
        icon: 'location_on',
      },
    ],
    writtenLesson: {
      intro:
        'Depois de saber o que a empresa produz (Unidades I e II), a Unidade III responde a 3 perguntas bem práticas: qual formato de processo usar, como distribuir máquinas/setores no espaço (Layout) e em qual cidade/região instalar a empresa (Localização).',
      blocks: [
        {
          id: 'u3-b1',
          type: 'concept',
          title: '1. Os 5 Processos de Manufatura (do único ao 24h sem parar)',
          body: 'Quanto maior o volume e menor a variedade, mais automatizado é o processo: 1) Projeto (produto único e grande, como um navio ou prédio); 2) Jobbing (pequenas encomendas personalizadas, como um marceneiro); 3) Lotes/Bateladas (produz uma remessa de cada tamanho/cor, como fábrica de tênis); 4) Massa (milhares de itens quase iguais, como carros ou embalagens); 5) Contínuo (fluxo ininterrupto 24h com alto investimento em máquinas, como refinarias de petróleo, usinas de energia, siderúrgicas e fábricas de papel).',
        },
        {
          id: 'u3-b2',
          type: 'comparison',
          title: '2. Os 4 Layouts (Arranjos Físicos) que você precisa reconhecer de cara',
          body: 'Arranjo físico é o mapa de onde fica cada máquina, mesa ou setor. Veja como reconhecer cada um na prova:',
          items: [
            {
              label: 'Posição Fixa (Posicional)',
              text: 'O produto é grande ou pesado demais para se mexer — pessoas, ferramentas e peças vão até ele. Exemplos: construção de avião, navio, prédio ou cirurgia.',
            },
            {
              label: 'Funcional (Por Processo)',
              text: 'Agrupa equipamentos ou especialistas parecidos no mesmo setor. Exemplos: hospital (ala de raio-x, laboratório, UTI) ou oficina mecânica.',
            },
            {
              label: 'Celular',
              text: 'Cria pequenas "células" em U com máquinas diferentes juntas para produzir uma família específica de peças do início ao fim, reduzindo deslocamentos.',
            },
            {
              label: 'Por Produto (Em Linha) ou Misto',
              text: 'As máquinas ficam na sequência exata da montagem (ex.: montadora de carros, refeitório self-service). Layouts combinados/mistos misturam dois tipos (ex.: início funcional e finalização em linha para customizar embalagem).',
            },
          ],
        },
        {
          id: 'u3-b3',
          type: 'formula',
          title: '3. Balanceamento de Linha, Gargalo e Takt Time',
          formula: 'Takt Time = Tempo Disponível ÷ Demanda',
          formulaLabel: 'A capacidade real de toda a linha é sempre limitada pela etapa mais lenta (Gargalo)',
          body: 'Use o simulador interativo acima! Como destaca o PDF da Unidade III, todo arranjo físico precisa equilibrar folgas, gargalos, restrições e ociosidade — além de cuidar de fatores ambientais (menos poluentes, menos rejeitos e descarte correto).',
        },
        {
          id: 'u3-b4',
          type: 'application',
          title: '4. Localização Inteligente: Cluster vs. Condomínio Industrial',
          body: 'Escolher onde montar a fábrica vai além do aluguel barato. Duas estratégias famosas no seu material: Cluster (várias empresas do mesmo setor na mesma região, como o Vale do Silício ou polos calçadistas, gerando mão de obra especializada, pesquisa e compras conjuntas) e Condomínio Industrial (muito usado por montadoras de carros no Brasil desde os anos 1990: os fornecedores de peças ficam instalados dentro ou colados na fábrica da montadora, entregando conjuntos prontos na hora certa).',
        },
      ],
    },
    flashcards: [
      {
        front: 'Quando uma empresa usa Layout por Posição Fixa? Dê 2 exemplos.',
        back: 'Quando o produto é grande ou pesado demais para se mover, então pessoas e materiais vão até ele. Ex.: construção de aviões, navios ou edifícios.',
      },
      {
        front: 'Qual a característica do processo de manufatura Contínuo?',
        back: 'Altíssimo volume, baixíssima variedade, operação 24h ininterrupta e alto investimento em máquinas. Ex.: refinarias, siderúrgicas e energia elétrica.',
      },
      {
        front: 'O que é um Condomínio Industrial?',
        back: 'Modelo usado por montadoras no Brasil onde fornecedores escolhidos se instalam dentro ou ao lado da fábrica principal para entregar conjuntos prontos com rapidez.',
      },
      {
        front: 'Qual a vantagem de instalar a empresa em um Cluster?',
        back: 'Acesso a fornecedores qualificados, instituições de pesquisa, mão de obra já adaptada, cooperação e até compras/exportações em consórcio.',
      },
    ],
    exercises: [
      {
        id: 301,
        topic: 'Tipos de Layout',
        question:
          'Na fabricação de grandes aviões comerciais e navios, a estrutura principal permanece parada enquanto equipes, ferramentas e peças se deslocam até ela. Esse arranjo físico é chamado de:',
        options: [
          { id: 'u3-q1-a', letter: 'A', text: 'Layout por Posição Fixa (Posicional).' },
          { id: 'u3-q1-b', letter: 'B', text: 'Layout em Linha (Por Produto).' },
          { id: 'u3-q1-c', letter: 'C', text: 'Layout Celular.' },
          { id: 'u3-q1-d', letter: 'D', text: 'Layout Contínuo.' },
        ],
        correctOptionId: 'u3-q1-a',
        explanation:
          'Quando o produto não pode circular pela fábrica por tamanho ou peso, usa-se o Layout por Posição Fixa.',
        confusionDiagnosis: 'Confundir produto grande (Posição Fixa) com montagem de carros em esteira (Por Produto/Linha).',
      },
      {
        id: 302,
        topic: 'Processos de Manufatura',
        question:
          'Refinarias petroquímicas, usinas elétricas e siderúrgicas operam de forma ininterrupta com altíssimo volume e baixíssima variedade. Qual tipo de processo é esse?',
        options: [
          { id: 'u3-q2-a', letter: 'A', text: 'Processo Contínuo.' },
          { id: 'u3-q2-b', letter: 'B', text: 'Processo por Projeto.' },
          { id: 'u3-q2-c', letter: 'C', text: 'Jobbing sob encomenda.' },
          { id: 'u3-q2-d', letter: 'D', text: 'Serviços Profissionais.' },
        ],
        correctOptionId: 'u3-q2-a',
        explanation:
          'O processo Contínuo tem fluxo ininterrupto, capital intensivo, alto volume e mínima variedade.',
        confusionDiagnosis: 'Confundir Produção em Massa (unidades discretas como carros) com Contínuo (fluxo ininterrupto como petróleo/energia).',
      },
      {
        id: 303,
        topic: 'Localização e Condomínio Industrial',
        question:
          'Uma montadora instala seus principais fornecedores de bancos, painéis e escapamentos dentro do próprio terreno da fábrica para abastecer a linha na hora exata. Esse modelo é chamado de:',
        options: [
          { id: 'u3-q3-a', letter: 'A', text: 'Condomínio Industrial.' },
          { id: 'u3-q3-b', letter: 'B', text: 'Layout Funcional.' },
          { id: 'u3-q3-c', letter: 'C', text: 'Produção Artesanal.' },
          { id: 'u3-q3-d', letter: 'D', text: 'Demanda Independente.' },
        ],
        correctOptionId: 'u3-q3-a',
        explanation:
          'No Condomínio Industrial, os fornecedores ficam dentro ou adjacentes à planta da montadora, integrando logística e produção.',
        confusionDiagnosis: 'Confundir Condomínio Industrial (fornecedores dentro da planta da montadora) com Cluster (região inteira com várias empresas do ramo).',
      },
      {
        id: 304,
        topic: 'Gargalo e Balanceamento',
        question:
          'Uma linha tem 3 estações: Corte (4 min), Montagem (7 min) e Embalagem (4 min). Se acelerarmos o Corte para 2 min sem mexer na Montagem, o que acontece com a entrega final?',
        options: [
          {
            id: 'u3-q4-a',
            letter: 'A',
            text: 'Não aumenta nada: a Montagem (7 min) continua sendo o gargalo e só vai acumular peça parada antes dela.',
          },
          { id: 'u3-q4-b', letter: 'B', text: 'A entrega final dobra imediatamente.' },
          { id: 'u3-q4-c', letter: 'C', text: 'A Embalagem vira o novo gargalo.' },
          { id: 'u3-q4-d', letter: 'D', text: 'O Takt Time cai pela metade.' },
        ],
        correctOptionId: 'u3-q4-a',
        explanation:
          'Apenas reduzir o tempo do gargalo (etapa mais lenta) aumenta a capacidade global da linha.',
        confusionDiagnosis: 'Achar que melhorar qualquer etapa aumenta o total produzido no fim do dia.',
      },
      {
        id: 305,
        topic: 'Layout Combinado / Misto',
        question:
          'Quando faz sentido uma empresa usar um Layout Combinado (Misto)?',
        options: [
          {
            id: 'u3-q5-a',
            letter: 'A',
            text: 'Quando a produção começa igual para todos os produtos, mas no final precisa de customizações (como rótulos ou embalagens diferentes por cliente).',
          },
          { id: 'u3-q5-b', letter: 'B', text: 'Quando a empresa não tem planta nem espaço físico.' },
          { id: 'u3-q5-c', letter: 'C', text: 'Apenas em empresas que fabricam navios.' },
          { id: 'u3-q5-d', letter: 'D', text: 'Quando não existe nenhum controle de qualidade.' },
        ],
        correctOptionId: 'u3-q5-a',
        explanation:
          'Layouts combinados somam vantagens de dois formatos (por exemplo, base funcional + finalização em linha customizada).',
        confusionDiagnosis: 'Achar que toda fábrica é obrigada a escolher apenas 1 layout puro.',
      },
    ],
  },

  // ============================================================================
  // ADM-PROD · UNIDADE IV (PDF REAL: 24 páginas — PPCP, Demanda & MRP)
  // ============================================================================
  'fac-mod-4': {
    moduleId: 'fac-mod-4',
    disciplineCode: 'ADM-PROD',
    discipline: 'Administração da Produção',
    topic: 'Unidade IV · PPCP, Demanda e Cálculo Prático do MRP',
    estimatedDuration: '35 min',
    youtubeQuery: 'Administração da Produção PPCP MRP demanda dependente independente árvore do produto aula',
    sessionObjective:
      'Entender o papel do PPCP, separar demanda independente de dependente, diferenciar MRP I de MRP II e fazer a conta real de necessidades brutas, líquidas e lead time no MRP.',
    simpleAnalogy:
      'Imagine que você vende bolos de aniversário. O cliente decide quantos bolos quer (demanda independente). Sabendo que vai fazer 10 bolos, você calcula exatamente quantos ovos e quilos de farinha precisa comprar e quantos dias antes pedir ao fornecedor para não faltar na hora de assar — isso é o MRP!',
    examTip:
      'No seu PDF da Unidade IV, o exemplo central é a Cadeira (item-pai) feita de 1 assento, 1 estrutura, 1 encosto e 8 parafusos (itens-filhos) com prazo de entrega (Lead Time) de 3 semanas. Entender essa conta garante os pontos mais difíceis da prova!',
    summaryPoints: [
      {
        id: 'u4-s1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'O que faz o PPCP?',
        text: 'Planejamento, Programação e Controle da Produção decide o que produzir, quanto, quando e com quais recursos — conectando a previsão de vendas ao chão de fábrica para entregar no prazo sem faltar nem sobrar estoque.',
        icon: 'calendar_month',
      },
      {
        id: 'u4-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Demanda Independente (Item-Pai) vs. Dependente (Itens-Filhos)',
        text: 'Independente vem direto do mercado/cliente (ex.: a Cadeira pronta). Dependente é calculada a partir do item-pai usando a Árvore do Produto (ex.: 1 cadeira exige 1 assento, 1 encosto, 1 estrutura e 8 parafusos).',
        icon: 'account_tree',
      },
      {
        id: 'u4-s3',
        timestamp: 900,
        formattedTime: '15:00',
        title: 'MRP I vs. MRP II',
        text: 'O MRP I (anos 1960) responde: O quê? Quanto? Quando? (materiais). O MRP II (anos 1980/90) evoluiu para responder também "Como?" — integrando capacidade de máquinas, mão de obra e recursos produtivos da empresa.',
        icon: 'inventory_2',
      },
      {
        id: 'u4-s4',
        timestamp: 1320,
        formattedTime: '22:00',
        title: 'Lógica da Tabela MRP (Lead Time na prática)',
        text: 'Necessidade Líquida = Necessidade Bruta − Estoque Disponível − Recebimentos Programados. Depois você volta no calendário o prazo de entrega do fornecedor (Lead Time) para saber em qual semana liberar o pedido!',
        icon: 'calculate',
      },
    ],
    writtenLesson: {
      intro:
        'A Unidade IV é a parte mais prática e "mão na massa" da disciplina: como planejar compras e produção semana a semana sem parar a fábrica por falta de um parafuso — e sem gastar uma fortuna em estoque parado.',
      blocks: [
        {
          id: 'u4-b1',
          type: 'concept',
          title: '1. Demanda Independente vs. Dependente (Exemplo da Cadeira do PDF)',
          body: 'Nem tudo na empresa precisa ser "adivinhado" por previsão de vendas. Você faz previsão apenas do produto final que o cliente compra — a Cadeira (Demanda Independente / item-pai). Depois que você sabe quantas cadeiras vai fabricar, não precisa adivinhar quantos parafusos vai usar: basta multiplicar pela receita (Árvore do Produto / BOM). Se cada cadeira usa 8 parafusos, 500 cadeiras exigem exatamente 4.000 parafusos (Demanda Dependente / itens-filhos).',
        },
        {
          id: 'u4-b2',
          type: 'comparison',
          title: '2. Evolução: MRP I vs. MRP II',
          body: 'Nos anos 1960 o MRP era feito à mão; hoje roda em sistemas ERP. Entenda o salto do MRP I para o MRP II:',
          items: [
            {
              label: 'MRP I (Materiais)',
              text: 'Focado no planejamento das necessidades de materiais. Responde a 3 perguntas: O quê comprar/produzir? Quanto? Quando?',
            },
            {
              label: 'MRP II (Recursos de Manufatura)',
              text: 'Amplia o sistema para a empresa inteira e adiciona a 4ª pergunta: Como? (verifica se há máquinas, horas de trabalho e recursos produtivos suficientes).',
            },
          ],
        },
        {
          id: 'u4-b3',
          type: 'formula',
          title: '3. A Conta de Ouro do MRP',
          formula: 'Necessidade Líquida = Necessidade Bruta − (Estoque + Recebimentos)',
          formulaLabel: 'Semana de Liberação do Pedido = Semana Necessária − Lead Time (prazo de entrega)',
          body: 'O MRP cruza 3 entradas obrigatórias: 1) Programa Mestre de Produção (MPS — o que entregar e quando), 2) Estrutura/Árvore do Produto (quantas peças vão em cada unidade) e 3) Registro de Estoques (o que já tem no galpão e o que já está a caminho).',
        },
        {
          id: 'u4-b4',
          type: 'example',
          title: '4. Exemplo Real da Tabela do PDF (Parafusos com Lead Time de 3 semanas)',
          body: 'Para entregar cadeiras na Semana 12, você precisa de 3.200 parafusos prontos na Semana 11 (1 semana antes para montar). Se já restam 250 parafusos em estoque, sua Necessidade Líquida é 3.200 − 250 = 2.950 parafusos. Como o fornecedor demora 3 semanas para entregar (Lead Time = 3), você precisa liberar o pedido de compra de 2.950 parafusos lá na Semana 7/8 — se esperar a Semana 11, a fábrica para!',
        },
      ],
    },
    flashcards: [
      {
        front: 'Na produção de cadeiras, qual é o item de demanda independente e quais são de demanda dependente?',
        back: 'Independente (item-pai): a Cadeira pronta. Dependente (itens-filhos): assento, encosto, estrutura metálica e parafusos.',
      },
      {
        front: 'Qual pergunta o MRP II acrescentou ao MRP I?',
        back: 'O MRP I responde "O quê, Quanto e Quando" (materiais). O MRP II acrescenta "Como" (recursos produtivos: máquinas, equipe e capacidade).',
      },
      {
        front: 'Como calcular a Necessidade Líquida no MRP?',
        back: 'Necessidade Bruta menos o Estoque Disponível e menos os Recebimentos Programados que já estão chegando.',
      },
      {
        front: 'Para que serve o Lead Time na tabela do MRP?',
        back: 'É o prazo de entrega/fabricação. Você subtrai o Lead Time da data em que precisa da peça para saber em qual semana liberar a ordem de compra ou produção.',
      },
    ],
    exercises: [
      {
        id: 401,
        topic: 'Demanda Independente vs. Dependente',
        question:
          'Uma fábrica monta cadeiras, sendo que cada cadeira usa 8 parafusos. De acordo com o PPCP/MRP, os parafusos representam:',
        options: [
          {
            id: 'u4-q1-a',
            letter: 'A',
            text: 'Demanda dependente (item-filho), pois a quantidade necessária depende diretamente de quantas cadeiras serão produzidas.',
          },
          { id: 'u4-q1-b', letter: 'B', text: 'Demanda independente (item-pai), prevista de forma isolada no mercado.' },
          { id: 'u4-q1-c', letter: 'C', text: 'Serviço intangível.' },
          { id: 'u4-q1-d', letter: 'D', text: 'Custo fixo irrelevante para o MRP.' },
        ],
        correctOptionId: 'u4-q1-a',
        explanation:
          'Componentes usados na montagem de um produto final sempre têm demanda dependente, calculada pela Árvore do Produto.',
        confusionDiagnosis: 'Inverter item-pai (produto final vendido ao cliente) com item-filho (peças/componentes).',
      },
      {
        id: 402,
        topic: 'Cálculo de Necessidade Líquida e Lead Time',
        question:
          'Você precisa de 3.200 parafusos na Semana 11, já tem 250 em estoque e o fornecedor demora 3 semanas para entregar (Lead Time = 3). Quanto e quando você deve pedir?',
        options: [
          { id: 'u4-q2-a', letter: 'A', text: 'Pedir 2.950 parafusos na Semana 8 (ou 7 com folga de recebimento).' },
          { id: 'u4-q2-b', letter: 'B', text: 'Pedir 3.200 parafusos na Semana 11.' },
          { id: 'u4-q2-c', letter: 'C', text: 'Pedir 3.450 parafusos na Semana 14.' },
          { id: 'u4-q2-d', letter: 'D', text: 'Não precisa pedir nada porque já tem 250 em estoque.' },
        ],
        correctOptionId: 'u4-q2-a',
        explanation:
          'Necessidade líquida = 3.200 − 250 = 2.950 unidades. Descontando o Lead Time de 3 semanas antes da Semana 11, o pedido sai na Semana 8 (ou Semana 7 se precisar chegar na Semana 10).',
        confusionDiagnosis: 'Esquecer de descontar o estoque atual ou esquecer de recuar o Lead Time no calendário.',
      },
      {
        id: 403,
        topic: 'MRP I vs. MRP II',
        question:
          'Qual a principal evolução do MRP II em relação ao MRP I?',
        options: [
          {
            id: 'u4-q3-a',
            letter: 'A',
            text: 'Além de planejar materiais (o quê, quanto, quando), o MRP II integra recursos produtivos e capacidade (como produzir).',
          },
          { id: 'u4-q3-b', letter: 'B', text: 'O MRP II voltou a ser calculado manualmente sem computadores.' },
          { id: 'u4-q3-c', letter: 'C', text: 'O MRP II ignora estoques disponíveis.' },
          { id: 'u4-q3-d', letter: 'D', text: 'Não há diferença entre MRP I e MRP II.' },
        ],
        correctOptionId: 'u4-q3-a',
        explanation:
          'O MRP II (Manufacturing Resource Planning) expandiu o cálculo de materiais para incluir capacidade de máquinas, mão de obra e integração entre setores.',
        confusionDiagnosis: 'Achar que MRP II significa apenas "versão paga em Excel" do MRP I.',
      },
      {
        id: 404,
        topic: 'Entradas do MRP',
        question:
          'Quais são as 3 informações-chave que alimentam o cálculo do MRP?',
        options: [
          {
            id: 'u4-q4-a',
            letter: 'A',
            text: 'Programa Mestre de Produção (MPS), Árvore/Estrutura do Produto (BOM) e Registros de Estoque.',
          },
          { id: 'u4-q4-b', letter: 'B', text: 'Apenas folha de pagamento e campanhas de redes sociais.' },
          { id: 'u4-q4-c', letter: 'C', text: 'Somente o preço da concorrência.' },
          { id: 'u4-q4-d', letter: 'D', text: 'Apenas o layout do escritório administrativo.' },
        ],
        correctOptionId: 'u4-q4-a',
        explanation:
          'Sem saber o que entregar (MPS), o que vai dentro do produto (Árvore/BOM) e o que já existe guardado (Estoques), o MRP não consegue calcular compras.',
        confusionDiagnosis: 'Esquecer que o Registro de Estoque é indispensável para transformar necessidade bruta em líquida.',
      },
      {
        id: 405,
        topic: 'Risco de Estoque Excedente',
        question:
          'Na tabela do MRP da Unidade IV, o que acontece quando chegam 4.000 parafusos semanas antes do necessário e sobram paradas em estoque?',
        options: [
          {
            id: 'u4-q5-a',
            letter: 'A',
            text: 'A empresa carrega estoque excedente, imobilizando dinheiro e gerando custos de armazenagem.',
          },
          { id: 'u4-q5-b', letter: 'B', text: 'O lucro aumenta automaticamente sem nenhum custo.' },
          { id: 'u4-q5-c', letter: 'C', text: 'Os parafusos viram demanda independente.' },
          { id: 'u4-q5-d', letter: 'D', text: 'O Lead Time do fornecedor cai para zero.' },
        ],
        correctOptionId: 'u4-q5-a',
        explanation:
          'Estoque excedente custa caro (capital parado, espaço, seguro e risco de obsolescência) — por isso o PPCP busca equilibrar abastecimento sem exagero.',
        confusionDiagnosis: 'Achar que quanto maior o estoque antecipado, sempre melhor para a empresa.',
      },
    ],
  },

  // ============================================================================
  // ADM-PSIC · PSICOLOGIA DO TRABALHO
  // ============================================================================
  'psic-mod-1': {
    moduleId: 'psic-mod-1',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Teorias da Motivação: Maslow, Herzberg e McClelland',
    estimatedDuration: '25 min',
    youtubeQuery: 'Psicologia do Trabalho teorias motivação Maslow Herzberg McClelland administração aula',
    sessionObjective: 'Entender o que realmente motiva pessoas no trabalho e por que aumentar só o salário nem sempre gera engajamento duradouro.',
    simpleAnalogy:
      'Pense no trabalho como uma casa: salário justo e ambiente seguro são o alicerce (se faltar, a casa cai — fatores higiênicos). Reconhecimento, aprendizado e autonomia são a decoração e o conforto que fazem você querer ficar ali (fatores motivacionais).',
    examTip:
      'A pegadinha clássica de Herzberg: salário e condições físicas evitam INSATISFAÇÃO (higiênicos), mas o que gera SATISFAÇÃO real são crescimento, desafio e reconhecimento (motivacionais).',
    summaryPoints: [
      { id: 'ps1-1', timestamp: 120, formattedTime: '02:00', title: 'Pirâmide de Maslow (5 níveis)', text: 'As necessidades humanas sobem de Fisiológicas e Segurança até Sociais, Estima e Autorrealização.', icon: 'stacked_bar_chart' },
      { id: 'ps1-2', timestamp: 480, formattedTime: '08:00', title: 'Teoria dos Dois Fatores (Herzberg)', text: 'Fatores Higiênicos (salário, chefe, ambiente) evitam reclamação; Fatores Motivacionais (autonomia, reconhecimento, carreira) geram engajamento.', icon: 'balance' },
      { id: 'ps1-3', timestamp: 840, formattedTime: '14:00', title: 'Necessidades Adquiridas (McClelland)', text: 'Cada pessoa se move mais por 3 impulsos: Realização (bater metas difíceis), Afiliação (pertencer ao grupo) ou Poder (influenciar/liderar).', icon: 'psychology' },
    ],
    writtenLesson: {
      intro:
        'Por que duas pessoas com o mesmo salário têm desempenhos totalmente diferentes? A Psicologia do Trabalho responde isso com 3 teorias clássicas que todo administrador precisa dominar na prática e nas provas.',
      blocks: [
        {
          id: 'ps1-b1',
          type: 'concept',
          title: '1. Pirâmide de Maslow na vida real',
          body: 'Ninguém pensa em "propósito de carreira" se não consegue pagar o aluguel ou está com medo de ser demitido amanhã. Maslow organizou isso em 5 degraus: 1) Fisiológicas (salário básico, descanso), 2) Segurança (estabilidade, plano de saúde), 3) Sociais (amizades e pertencimento na equipe), 4) Estima (reconhecimento, respeito) e 5) Autorrealização (crescer e fazer algo com significado).',
        },
        {
          id: 'ps1-b2',
          type: 'comparison',
          title: '2. Herzberg: Higiênicos vs. Motivacionais',
          body: 'Herzberg descobriu que o oposto de "satisfação" não é "insatisfação" — são dois botões separados:',
          items: [
            { label: 'Fatores Higiênicos (Extrínsecos)', text: 'Salário, benefícios, ar-condicionado, regras da empresa. Se forem ruins, revoltam a equipe; se forem ótimos, apenas deixam o ambiente neutro.' },
            { label: 'Fatores Motivacionais (Intrínsecos)', text: 'Trabalho interessante, responsabilidade, reconhecimento e chance de crescer. São eles que fazem a pessoa vestir a camisa.' },
          ],
        },
        {
          id: 'ps1-b3',
          type: 'example',
          title: '3. McClelland na hora de liderar',
          body: 'Um funcionário com forte necessidade de Realização ama desafios com meta clara; quem tem alta Afiliação brilha cuidando do clima e trabalhando em equipe; quem tem alta necessidade de Poder gosta de coordenar projetos e tomar decisões.',
        },
      ],
    },
    flashcards: [
      { front: 'Na teoria de Herzberg, salário é fator higiênico ou motivacional?', back: 'Higiênico! Salário ruim gera insatisfação imediata, mas salário bom sozinho apenas evita reclamação — não garante motivação profunda.' },
      { front: 'Quais são os 3 impulsos da teoria de McClelland?', back: 'Realização (desafios/metas), Afiliação (relacionamentos) e Poder (influência/liderança).' },
      { front: 'Qual a ordem da Pirâmide de Maslow (da base ao topo)?', back: 'Fisiológicas → Segurança → Sociais → Estima → Autorrealização.' },
    ],
    exercises: [
      {
        id: 501,
        topic: 'Herzberg',
        question: 'Uma empresa reformou o refeitório e ajustou o salário ao mercado. Os funcionários pararam de reclamar, mas continuam sem entusiasmo. Segundo Herzberg, isso ocorre porque:',
        options: [
          { id: 'ps1-q1-a', letter: 'A', text: 'Foram ajustados fatores higiênicos (que tiram insatisfação), faltando fatores motivacionais como autonomia e crescimento.' },
          { id: 'ps1-q1-b', letter: 'B', text: 'Salário é o único fator motivacional existente.' },
          { id: 'ps1-q1-c', letter: 'C', text: 'Fatores higiênicos não existem em empresas privadas.' },
          { id: 'ps1-q1-d', letter: 'D', text: 'A pirâmide de Maslow proíbe reformas.' },
        ],
        correctOptionId: 'ps1-q1-a',
        explanation: 'Herzberg mostra que fatores higiênicos removem a insatisfação, enquanto fatores intrínsecos (reconhecimento, desafio, desenvolvimento) criam motivação real.',
        confusionDiagnosis: 'Achar que dinheiro sozinho resolve falta de engajamento segundo Herzberg.',
      },
      {
        id: 502,
        topic: 'McClelland',
        question: 'Um analista busca constantemente metas desafiadoras e feedback rápido sobre seu próprio desempenho. Em McClelland, qual necessidade predomina nele?',
        options: [
          { id: 'ps1-q2-a', letter: 'A', text: 'Necessidade de Realização.' },
          { id: 'ps1-q2-b', letter: 'B', text: 'Necessidade de Afiliação.' },
          { id: 'ps1-q2-c', letter: 'C', text: 'Necessidade Fisiológica.' },
          { id: 'ps1-q2-d', letter: 'D', text: 'Necessidade de Segurança.' },
        ],
        correctOptionId: 'ps1-q2-a',
        explanation: 'Pessoas orientadas à Realização preferem desafios moderados, responsabilidade pessoal e feedback objetivo.',
        confusionDiagnosis: 'Misturar termos de Maslow (segurança/fisiológica) com os 3 impulsos de McClelland.',
      },
      {
        id: 503,
        topic: 'Maslow',
        question: 'Qual degrau da Pirâmide de Maslow envolve estabilidade no emprego, contrato CLT e proteção física?',
        options: [
          { id: 'ps1-q3-a', letter: 'A', text: 'Segurança.' },
          { id: 'ps1-q3-b', letter: 'B', text: 'Estima.' },
          { id: 'ps1-q3-c', letter: 'C', text: 'Autorrealização.' },
          { id: 'ps1-q3-d', letter: 'D', text: 'Social.' },
        ],
        correctOptionId: 'ps1-q3-a',
        explanation: 'Estabilidade, previsibilidade e proteção formam o segundo nível (Segurança).',
        confusionDiagnosis: 'Confundir Segurança (estabilidade) com Fisiológicas (sobrevivência imediata).',
      },
    ],
  },

  'psic-mod-2': {
    moduleId: 'psic-mod-2',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Clima, Cultura Organizacional e Estilos de Liderança',
    estimatedDuration: '30 min',
    youtubeQuery: 'Psicologia do Trabalho clima cultura organizacional estilos de liderança aula',
    sessionObjective: 'Diferenciar Cultura (raiz profunda) de Clima (temperatura do momento) e escolher o estilo de liderança certo para cada equipe.',
    simpleAnalogy:
      'Cultura é a personalidade da empresa (muda devagar, ao longo de anos). Clima é o humor do dia (pode mudar numa semana se entrar um chefe tóxico ou se a equipe bater a meta).',
    examTip: 'Nunca confunda Clima (percepção temporária) com Cultura (valores e hábitos profundos) — essa diferença cai em quase toda prova!',
    summaryPoints: [
      { id: 'ps2-1', timestamp: 120, formattedTime: '02:00', title: 'Cultura vs. Clima Organizacional', text: 'Cultura são os valores, crenças e "jeito de fazer as coisas" (estável). Clima é como a equipe está se sentindo agora diante dessa cultura e da gestão.', icon: 'wb_sunny' },
      { id: 'ps2-2', timestamp: 480, formattedTime: '08:00', title: 'Estilos de Liderança', text: 'Autocrática (chefe decide tudo), Democrática (ouve e envolve o time), Liberal/Laissez-faire (deixa livre) e Situacional (adapta o estilo à maturidade do colaborador).', icon: 'groups' },
    ],
    writtenLesson: {
      intro: 'Quando você entra numa empresa nova, logo percebe se o ambiente é leve ou tenso (Clima) e quais regras invisíveis realmente valem ali dentro (Cultura).',
      blocks: [
        {
          id: 'ps2-b1',
          type: 'comparison',
          title: 'Cultura vs. Clima em 10 segundos',
          body: 'Use a metáfora do tempo meteorológico:',
          items: [
            { label: 'Cultura Organizacional', text: 'É a identidade profunda: valores reais, rituais, história e o que é premiado ou punido. Demora anos para mudar.' },
            { label: 'Clima Organizacional', text: 'É a fotografia emocional do momento (motivação, confiança, estresse). Muda rápido conforme decisões da liderança.' },
          ],
        },
        {
          id: 'ps2-b2',
          type: 'example',
          title: 'Liderança Situacional na prática',
          body: 'Para um aprendiz no 1º mês (muita vontade, pouca prática), o líder precisa direcionar passo a passo. Para um analista experiente, microgerenciar desmotiva — o líder deve delegar autonomia.',
        },
      ],
    },
    flashcards: [
      { front: 'Qual muda mais rápido: Clima ou Cultura Organizacional?', back: 'Clima! Clima é a percepção momentânea da equipe; Cultura são os valores e hábitos profundos que levam anos para mudar.' },
      { front: 'O que propõe a Liderança Situacional?', back: 'Não existe um único estilo perfeito: o líder adapta o nível de direção e apoio conforme a maturidade e experiência de cada pessoa na tarefa.' },
    ],
    exercises: [
      {
        id: 511,
        topic: 'Clima vs. Cultura',
        question: 'Uma mudança abrupta na chefia deixou a equipe tensa e insegura em apenas duas semanas. O que foi impactado imediatamente?',
        options: [
          { id: 'ps2-q1-a', letter: 'A', text: 'O Clima Organizacional (percepção imediata do ambiente).' },
          { id: 'ps2-q1-b', letter: 'B', text: 'A Cultura histórica de 30 anos já foi substituída.' },
          { id: 'ps2-q1-c', letter: 'C', text: 'O Balanço Patrimonial.' },
          { id: 'ps2-q1-d', letter: 'D', text: 'O Lead Time do MRP.' },
        ],
        correctOptionId: 'ps2-q1-a',
        explanation: 'O clima reage imediatamente a eventos e estilo de liderança; a cultura é estrutural e lenta para mudar.',
        confusionDiagnosis: 'Usar clima e cultura como sinônimos.',
      },
      {
        id: 512,
        topic: 'Liderança Situacional',
        question: 'Para um colaborador experiente e autônomo, qual abordagem da Liderança Situacional tende a funcionar melhor?',
        options: [
          { id: 'ps2-q2-a', letter: 'A', text: 'Delegar com objetivos claros e autonomia.' },
          { id: 'ps2-q2-b', letter: 'B', text: 'Controlar cada clique e exigir aprovação para tarefas rotineiras.' },
          { id: 'ps2-q2-c', letter: 'C', text: 'Aplicar liderança autocrática rígida.' },
          { id: 'ps2-q2-d', letter: 'D', text: 'Nunca dar nenhum objetivo.' },
        ],
        correctOptionId: 'ps2-q2-a',
        explanation: 'Alta maturidade técnica e motivacional pede delegação com clareza de metas.',
        confusionDiagnosis: 'Achar que liderar bem significa mandar igualmente em iniciantes e veteranos.',
      },
    ],
  },

  'psic-mod-3': {
    moduleId: 'psic-mod-3',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Comunicação Interna, Conflitos e Saúde Mental no Trabalho',
    estimatedDuration: '25 min',
    youtubeQuery: 'Psicologia do Trabalho comunicação conflitos síndrome de burnout saúde mental aula',
    sessionObjective: 'Identificar ruídos de comunicação, transformar conflitos em melhoria e reconhecer sinais de estresse ocupacional e Burnout.',
    simpleAnalogy: 'Conflito de ideias (discutir o melhor processo) é saudável; conflito pessoal (atacar a pessoa) destrói o time.',
    examTip: 'Síndrome de Burnout (esgotamento profissional) envolve 3 pilares: exaustão emocional, distanciamento/cinismo e queda na realização pessoal.',
    summaryPoints: [
      { id: 'ps3-1', timestamp: 120, formattedTime: '02:00', title: 'Ruídos de Comunicação', text: 'Comunicação eficaz exige clareza, escuta ativa e confirmação (feedback) — nunca assumir que o outro entendeu só porque o e-mail foi enviado.', icon: 'forum' },
      { id: 'ps3-2', timestamp: 480, formattedTime: '08:00', title: 'Burnout e Qualidade de Vida no Trabalho (QVT)', text: 'Sobrecarga crônica sem autonomia nem descanso leva ao Burnout. QVT atua na prevenção com limites saudáveis, clareza de papéis e apoio.', icon: 'health_and_safety' },
    ],
    writtenLesson: {
      intro: 'Grande parte dos problemas nas empresas não nasce de falta técnica, mas de ruídos na comunicação, conflitos mal resolvidos e sobrecarga emocional.',
      blocks: [
        { id: 'ps3-b1', type: 'concept', title: 'Conflito Funcional vs. Disfuncional', body: 'Conflito funcional foca em soluções e melhora processos. Conflito disfuncional vira disputa de ego, trava decisões e adoece a equipe.' },
        { id: 'ps3-b2', type: 'example', title: 'Os 3 sinais do Burnout', body: '1) Exaustão emocional constante (acordar já esgotado), 2) Despersonalização/distanciamento frio do trabalho e das pessoas, 3) Sensação de baixa realização profissional.' },
      ],
    },
    flashcards: [
      { front: 'Quais são os 3 sinais clássicos da Síndrome de Burnout?', back: 'Exaustão emocional, distanciamento/cinismo (despersonalização) e sensação de baixa realização pessoal.' },
      { front: 'Todo conflito numa equipe é ruim?', back: 'Não! Conflito funcional (debate de ideias com respeito) melhora decisões; o prejudicial é o conflito disfuncional (ataque pessoal).' },
    ],
    exercises: [
      {
        id: 521,
        topic: 'Burnout',
        question: 'Exaustão emocional crônica ligada ao trabalho, distanciamento afetivo e queda na sensação de realização caracterizam:',
        options: [
          { id: 'ps3-q1-a', letter: 'A', text: 'Síndrome de Burnout.' },
          { id: 'ps3-q1-b', letter: 'B', text: 'Produção em Massa.' },
          { id: 'ps3-q1-c', letter: 'C', text: 'Liderança Democrática.' },
          { id: 'ps3-q1-d', letter: 'D', text: 'Curva ABC.' },
        ],
        correctOptionId: 'ps3-q1-a',
        explanation: 'Esses são exatamente os 3 critérios diagnósticos clássicos do Burnout.',
        confusionDiagnosis: 'Confundir cansaço pontual de um dia cheio com esgotamento crônico (Burnout).',
      },
    ],
  },

  // ============================================================================
  // ADM-DEMANDA · GESTÃO DA DEMANDA E DOS ESTOQUES
  // ============================================================================
  'dem-mod-1': {
    moduleId: 'dem-mod-1',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Previsão de Demanda, Tendência e Sazonalidade',
    estimatedDuration: '30 min',
    youtubeQuery: 'Gestão de Estoques previsão de demanda média móvel sazonalidade tendência aula',
    sessionObjective: 'Entender os 4 componentes da demanda e como prever vendas com métodos qualitativos e quantitativos (Média Móvel e Suavização Exponencial).',
    simpleAnalogy: 'Se você vende sorvete, a demanda sobe todo verão (sazonalidade). Se o bairro ganha 5 prédios novos, a venda média sobe ano após ano (tendência).',
    examTip: 'Saiba diferenciar Tendência (crescimento/queda contínua), Sazonalidade (repete em datas fixas do ano) e Aleatoriedade (imprevistos).',
    summaryPoints: [
      { id: 'dm1-1', timestamp: 120, formattedTime: '02:00', title: 'Os 4 Padrões da Demanda', text: 'Tendência (direção de longo prazo), Sazonalidade (picos previsíveis como Páscoa/Natal), Ciclicidade (economia) e Aleatoriedade (ruído imprevisível).', icon: 'trending_up' },
      { id: 'dm1-2', timestamp: 480, formattedTime: '08:00', title: 'Métodos Qualitativos vs. Quantitativos', text: 'Qualitativos usam opinião de especialistas/vendedores (ex.: Método Delphi, bom para produto novo). Quantitativos usam histórico matemático (ex.: Média Móvel).', icon: 'calculate' },
    ],
    writtenLesson: {
      intro: 'Prever demanda não é adivinhar o futuro com 100% de certeza, mas reduzir o erro ao máximo para não faltar produto na prateleira nem encalhar dinheiro no estoque.',
      blocks: [
        { id: 'dm1-b1', type: 'concept', title: 'Média Móvel na prática', body: 'Para prever as vendas de abril usando Média Móvel de 3 meses, você soma Janeiro + Fevereiro + Março e divide por 3. É simples e funciona muito bem para produtos de venda estável.' },
        { id: 'dm1-b2', type: 'comparison', title: 'Qualitativo vs. Quantitativo', body: 'Quando usar cada um?', items: [
          { label: 'Qualitativo (Ex.: Delphi)', text: 'Quando o produto é lançamento e não existe histórico de vendas.' },
          { label: 'Quantitativo (Ex.: Média Móvel)', text: 'Quando já existem meses/anos de vendas registradas.' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença entre Tendência e Sazonalidade?', back: 'Tendência é o crescimento ou queda contínua ao longo do tempo. Sazonalidade são picos/quedas que se repetem em épocas fixas (Natal, verão, volta às aulas).' },
      { front: 'Quando usar previsão qualitativa em vez de quantitativa?', back: 'Quando não há dados históricos confiáveis (como no lançamento de um produto totalmente novo).' },
    ],
    exercises: [
      {
        id: 601,
        topic: 'Média Móvel',
        question: 'Uma loja vendeu 100 unidades em Jan, 120 em Fev e 140 em Mar. Qual a previsão para Abril usando Média Móvel simples de 3 meses?',
        options: [
          { id: 'dm1-q1-a', letter: 'A', text: '120 unidades ((100 + 120 + 140) ÷ 3).' },
          { id: 'dm1-q1-b', letter: 'B', text: '140 unidades.' },
          { id: 'dm1-q1-c', letter: 'C', text: '360 unidades.' },
          { id: 'dm1-q1-d', letter: 'D', text: '100 unidades.' },
        ],
        correctOptionId: 'dm1-q1-a',
        explanation: '(100 + 120 + 140) ÷ 3 = 360 ÷ 3 = 120 unidades.',
        confusionDiagnosis: 'Esquecer de dividir a soma pelo número de períodos (3).',
      },
    ],
  },

  'dem-mod-2': {
    moduleId: 'dem-mod-2',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Classificação ABC, Giro de Estoque e Estoque de Segurança',
    estimatedDuration: '35 min',
    youtubeQuery: 'Gestão de Estoques Curva ABC giro de estoque estoque de segurança aula',
    sessionObjective: 'Aplicar a Curva ABC (Pareto 80/20) para priorizar controle de estoque, calcular Giro de Estoque e dimensionar Estoque de Segurança.',
    simpleAnalogy: 'Na sua casa, poucos itens custam caro (celular, notebook — Classe A) e você vigia bem; dezenas de itens custam centavos (clips, elásticos — Classe C) e não vale perder horas contando um por um.',
    examTip: 'Classe A = poucos itens (~20% da quantidade) que concentram a MAIOR parte do valor financeiro (~80% do faturamento/custo)!',
    summaryPoints: [
      { id: 'dm2-1', timestamp: 120, formattedTime: '02:00', title: 'Curva ABC (Princípio de Pareto)', text: 'Classe A: ~20% dos itens = ~80% do valor (controle rígido). Classe B: intermediários. Classe C: ~50% dos itens = ~5% do valor (controle simples).', icon: 'bar_chart' },
      { id: 'dm2-2', timestamp: 480, formattedTime: '08:00', title: 'Giro de Estoque e Estoque de Segurança', text: 'Giro = Consumo (ou CMV) ÷ Estoque Médio (quanto maior o giro, mais rápido o dinheiro volta). Estoque de Segurança protege contra atraso do fornecedor ou pico inesperado de venda.', icon: 'autorenew' },
    ],
    writtenLesson: {
      intro: 'Controlar 5.000 itens com o mesmo rigor desperdiça tempo. A Curva ABC mostra onde está o dinheiro de verdade para você focar energia no que importa.',
      blocks: [
        { id: 'dm2-b1', type: 'formula', title: 'Giro de Estoque', formula: 'Giro = Consumo Anual ÷ Estoque Médio', formulaLabel: 'Quanto maior o giro, menos tempo o capital fica parado no almoxarifado', body: 'Se uma loja vende R$ 120.000/ano (a custo) mantendo um estoque médio de R$ 20.000, o estoque gira 6 vezes ao ano (ou a cada 2 meses).' },
        { id: 'dm2-b2', type: 'example', title: 'Para que serve o Estoque de Segurança?', body: 'Se o fornecedor promete entregar em 5 dias, mas às vezes atrasa 2 dias, o Estoque de Segurança é o "colchão" que impede a ruptura (ficar sem produto para vender).' },
      ],
    },
    flashcards: [
      { front: 'O que caracteriza os itens Classe A na Curva ABC?', back: 'Poucos itens em quantidade (~20%), mas responsáveis pela maior parte do valor financeiro (~70%–80%). Exigem controle rígido e frequente.' },
      { front: 'Como calcular o Giro de Estoque?', back: 'Consumo (ou Custo das Mercadorias Vendidas) dividido pelo Estoque Médio.' },
    ],
    exercises: [
      {
        id: 611,
        topic: 'Curva ABC',
        question: 'Em uma análise ABC de um almoxarifado, os itens Classe A representam:',
        options: [
          { id: 'dm2-q1-a', letter: 'A', text: 'Pequena parcela dos itens que concentra a maior parte do valor financeiro investido.' },
          { id: 'dm2-q1-b', letter: 'B', text: 'Os itens mais baratos e menos importantes.' },
          { id: 'dm2-q1-c', letter: 'C', text: 'Itens vencidos para descarte.' },
          { id: 'dm2-q1-d', letter: 'D', text: 'Apenas embalagens plásticas.' },
        ],
        correctOptionId: 'dm2-q1-a',
        explanation: 'A Curva ABC prioriza pelo valor total (quantidade × custo unitário), destacando na Classe A os poucos itens de maior impacto financeiro.',
        confusionDiagnosis: 'Achar que Classe A significa "maior quantidade física" em vez de "maior valor financeiro".',
      },
      {
        id: 612,
        topic: 'Giro de Estoque',
        question: 'Se o consumo anual de um item é 600 unidades e o estoque médio mantido é 100 unidades, qual é o Giro de Estoque anual?',
        options: [
          { id: 'dm2-q2-a', letter: 'A', text: '6 giros por ano.' },
          { id: 'dm2-q2-b', letter: 'B', text: '60 giros por ano.' },
          { id: 'dm2-q2-c', letter: 'C', text: '0,16 giros por ano.' },
          { id: 'dm2-q2-d', letter: 'D', text: '500 giros por ano.' },
        ],
        correctOptionId: 'dm2-q2-a',
        explanation: 'Giro = 600 ÷ 100 = 6 vezes ao ano.',
        confusionDiagnosis: 'Inverter a divisão (100 ÷ 600).',
      },
    ],
  },

  'dem-mod-3': {
    moduleId: 'dem-mod-3',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Lote Econômico de Compra (LEC) e Ponto de Pedido',
    estimatedDuration: '35 min',
    youtubeQuery: 'Lote Econômico de Compra LEC ponto de pedido gestão de estoques aula',
    sessionObjective: 'Calcular a quantidade ideal de cada pedido (LEC) e o momento exato de disparar uma nova compra (Ponto de Pedido).',
    simpleAnalogy: 'Se você vai ao mercado todo dia comprar 1 pão, gasta tempo/frete demais (custo de pedido). Se compra 100 pães de uma vez, estraga tudo (custo de armazenagem). O LEC acha o ponto exato do meio!',
    examTip: 'Ponto de Pedido = (Consumo diário × Tempo de entrega) + Estoque de Segurança.',
    summaryPoints: [
      { id: 'dm3-1', timestamp: 120, formattedTime: '02:00', title: 'Lote Econômico de Compra (LEC)', text: 'Equilibra o Custo de Pedir (frete, burocracia) com o Custo de Armazenar (espaço, capital parado) para achar o menor custo total.', icon: 'functions' },
      { id: 'dm3-2', timestamp: 480, formattedTime: '08:00', title: 'Ponto de Pedido (PP)', text: 'É o nível mínimo de estoque que dispara uma nova compra para que a entrega chegue antes do estoque zerar.', icon: 'notifications_active' },
    ],
    writtenLesson: {
      intro: 'Duas perguntas decidem o lucro de quem controla estoques: "Quanto comprar de cada vez?" (LEC) e "Em que momento fazer o pedido?" (Ponto de Pedido).',
      blocks: [
        { id: 'dm3-b1', type: 'formula', title: 'Ponto de Pedido (PP)', formula: 'PP = (C × TR) + ES', formulaLabel: 'C = consumo diário · TR = tempo de reposição (dias) · ES = estoque de segurança', body: 'Exemplo: se você usa 10 caixas por dia, o fornecedor demora 4 dias para entregar e seu estoque de segurança é 15 caixas, então PP = (10 × 4) + 15 = 55 caixas. Quando o estoque bater 55, dispara o pedido!' },
      ],
    },
    flashcards: [
      { front: 'Qual é a fórmula do Ponto de Pedido?', back: 'PP = (Consumo médio × Tempo de Reposição) + Estoque de Segurança.' },
      { front: 'Quais dois custos o Lote Econômico de Compra (LEC) equilibra?', back: 'Custo de Pedido (comprar muitas vezes sai caro) vs. Custo de Armazenagem (comprar demais de uma vez ocupa espaço e trava caixa).' },
    ],
    exercises: [
      {
        id: 621,
        topic: 'Ponto de Pedido',
        question: 'Um item tem consumo de 10 un/dia, tempo de entrega de 4 dias e estoque de segurança de 15 unidades. Qual o Ponto de Pedido?',
        options: [
          { id: 'dm3-q1-a', letter: 'A', text: '55 unidades ((10 × 4) + 15).' },
          { id: 'dm3-q1-b', letter: 'B', text: '40 unidades.' },
          { id: 'dm3-q1-c', letter: 'C', text: '29 unidades.' },
          { id: 'dm3-q1-d', letter: 'D', text: '150 unidades.' },
        ],
        correctOptionId: 'dm3-q1-a',
        explanation: 'PP = (10 × 4) + 15 = 40 + 15 = 55 unidades.',
        confusionDiagnosis: 'Esquecer de somar o estoque de segurança.',
      },
    ],
  },

  // ============================================================================
  // ADM-FIN · ESTRUTURA DAS DEMONSTRAÇÕES FINANCEIRAS
  // ============================================================================
  'fin-mod-1': {
    moduleId: 'fin-mod-1',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Balanço Patrimonial: Ativo, Passivo e Patrimônio Líquido',
    estimatedDuration: '30 min',
    youtubeQuery: 'Estrutura das Demonstrações Financeiras Balanço Patrimonial ativo passivo patrimônio líquido aula',
    sessionObjective: 'Ler um Balanço Patrimonial sem medo, entender a equação contábil fundamental e diferenciar curto prazo (Circulante) de longo prazo (Não Circulante).',
    simpleAnalogy:
      'O Balanço Patrimonial é uma FOTO do seu patrimônio hoje: de um lado tudo o que você tem e vai receber (Ativo); do outro tudo o que deve a terceiros (Passivo) e o que realmente sobra sendo seu (Patrimônio Líquido).',
    examTip: 'Ativo = Passivo + Patrimônio Líquido SEMPRE fecha igual. Circulante = até 12 meses (próximo exercício); Não Circulante = acima de 12 meses.',
    summaryPoints: [
      { id: 'fn1-1', timestamp: 120, formattedTime: '02:00', title: 'Equação Fundamental da Contabilidade', text: 'Ativo (bens + direitos) = Passivo (obrigações com terceiros) + Patrimônio Líquido (capital dos sócios + lucros acumulados).', icon: 'account_balance' },
      { id: 'fn1-2', timestamp: 480, formattedTime: '08:00', title: 'Circulante vs. Não Circulante', text: 'Circulante vence ou vira dinheiro em até 12 meses (caixa, estoque, fornecedores). Não Circulante passa de 12 meses (máquinas, imóveis, financiamentos longos).', icon: 'schedule' },
    ],
    writtenLesson: {
      intro: 'Se você trabalha com notas fiscais e faturamento no dia a dia, entender o Balanço Patrimonial é o que conecta um boleto ou nota ao retrato completo da saúde financeira da empresa.',
      blocks: [
        { id: 'fn1-b1', type: 'formula', title: 'Equação Patrimonial', formula: 'Ativo = Passivo + Patrimônio Líquido', formulaLabel: 'Aplicação de Recursos (Ativo) = Origem de Recursos (Passivo + PL)', body: 'Todo dinheiro que entra na empresa veio de terceiros (Passivo: bancos, fornecedores, impostos a pagar) ou dos sócios (Patrimônio Líquido) e foi aplicado em algum bem ou direito (Ativo: caixa, estoque, clientes a receber, máquinas).' },
        { id: 'fn1-b2', type: 'example', title: 'Exemplo Prático Rápido', body: 'Se uma empresa tem R$ 500 mil de Ativo total e deve R$ 320 mil no Passivo, o Patrimônio Líquido dela é exatamente R$ 180 mil (500 − 320).' },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença entre Balanço Patrimonial e DRE?', back: 'Balanço é uma FOTO do patrimônio numa data específica (Ativo, Passivo, PL). DRE é um FILME do resultado durante o período (Receitas − Despesas = Lucro/Prejuízo).' },
      { front: 'O que entra no Ativo Circulante?', back: 'Bens e direitos que já são dinheiro ou devem virar dinheiro em até 12 meses (caixa, bancos, clientes a receber, estoques).' },
    ],
    exercises: [
      {
        id: 701,
        topic: 'Equação Patrimonial',
        question: 'Uma empresa possui Ativo total de R$ 400.000 e Passivo (obrigações) de R$ 260.000. Qual é o valor do Patrimônio Líquido?',
        options: [
          { id: 'fn1-q1-a', letter: 'A', text: 'R$ 140.000.' },
          { id: 'fn1-q1-b', letter: 'B', text: 'R$ 660.000.' },
          { id: 'fn1-q1-c', letter: 'C', text: 'R$ 260.000.' },
          { id: 'fn1-q1-d', letter: 'D', text: 'R$ 400.000.' },
        ],
        correctOptionId: 'fn1-q1-a',
        explanation: 'PL = Ativo − Passivo = 400.000 − 260.000 = R$ 140.000.',
        confusionDiagnosis: 'Somar Ativo + Passivo em vez de subtrair.',
      },
    ],
  },

  'fin-mod-2': {
    moduleId: 'fin-mod-2',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'DRE, DMPL e DVA — Leitura e Interpretação Prática',
    estimatedDuration: '35 min',
    youtubeQuery: 'DRE DMPL DVA demonstrações financeiras contabilidade explicação simples aula',
    sessionObjective: 'Entender a cascata da DRE (da Receita Bruta ao Lucro Líquido), o que a DMPL mostra sobre o Patrimônio Líquido e como a DVA mostra a riqueza gerada e distribuída.',
    simpleAnalogy:
      'A DRE é o extrato de resultados do ano (vendeu quanto, pagou quanto de imposto/custo e sobrou quanto de lucro). A DMPL explica o que mudou no capital dos sócios, e a DVA mostra quem ficou com a riqueza gerada (governo, funcionários, bancos e sócios).',
    examTip: 'Regime de Competência na DRE: a venda entra quando a nota fiscal é emitida (fato gerador), mesmo que o cliente só pague em 30 dias!',
    summaryPoints: [
      { id: 'fn2-1', timestamp: 120, formattedTime: '02:00', title: 'Cascata da DRE', text: 'Receita Bruta − Deduções/Impostos = Receita Líquida − CMV/CPV = Lucro Bruto − Despesas Operacionais = Lucro Operacional (LAJIR) ± Financeiro − IR/CSLL = Lucro Líquido.', icon: 'receipt_long' },
      { id: 'fn2-2', timestamp: 480, formattedTime: '08:00', title: 'DMPL e DVA', text: 'DMPL detalha todas as movimentações do Patrimônio Líquido (lucros, dividendos, reservas). DVA mostra quanto de riqueza a empresa criou e como dividiu entre governo (impostos), pessoal, juros e acionistas.', icon: 'pie_chart' },
    ],
    writtenLesson: {
      intro: 'Vender muito não garante lucro — e ter lucro na DRE não significa ter dinheiro no caixa hoje. Entender DRE, DMPL e DVA faz você ler os números reais de qualquer negócio.',
      blocks: [
        { id: 'fn2-b1', type: 'formula', title: 'Estrutura Básica da DRE', formula: 'Receita Líquida − CMV = Lucro Bruto → − Despesas = Lucro Líquido', formulaLabel: 'Regime de Competência (pela data da venda/despesa, não do pagamento)', body: 'Por exemplo: se a empresa vendeu R$ 100 mil, pagou R$ 15 mil de impostos sobre vendas (Receita Líquida = R$ 85 mil), o custo do produto (CMV) foi R$ 50 mil (Lucro Bruto = R$ 35 mil) e as despesas fixas foram R$ 20 mil, o lucro antes do IR é R$ 15 mil.' },
        { id: 'fn2-b2', type: 'comparison', title: 'DMPL vs. DVA', body: 'Duas demonstrações que caem direto na faculdade:', items: [
          { label: 'DMPL (Mutações do PL)', text: 'Mostra o que entrou e saiu do Patrimônio Líquido no ano: aumento de capital, reservas legais, lucro retido e dividendos pagos.' },
          { label: 'DVA (Valor Adicionado)', text: 'Mostra a riqueza econômica gerada pela empresa e quem recebeu cada fatia: Empregados, Governo (tributos), Bancos (juros) e Sócios.' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Na DRE, qual a diferença entre Receita Bruta e Receita Líquida?', back: 'Receita Líquida = Receita Bruta menos devoluções, abatimentos e impostos sobre vendas (ICMS, PIS, Cofins, futura CBS/IBS).' },
      { front: 'O que a DVA (Demonstração do Valor Adicionado) evidencia?', back: 'A riqueza total gerada pela empresa no período e como ela foi distribuída entre funcionários, governo, financiadores e sócios.' },
      { front: 'O que a DMPL acompanha?', back: 'Todas as alterações nas contas do Patrimônio Líquido durante o exercício (capital social, reservas, lucros acumulados e dividendos).' },
    ],
    exercises: [
      {
        id: 711,
        topic: 'DRE e Regime de Competência',
        question: 'Uma empresa emitiu nota fiscal e entregou mercadorias em dezembro, mas só vai receber o boleto do cliente em janeiro. Quando essa receita entra na DRE?',
        options: [
          { id: 'fn2-q1-a', letter: 'A', text: 'Em dezembro (Regime de Competência — data do fato gerador).' },
          { id: 'fn2-q1-b', letter: 'B', text: 'Apenas em janeiro quando o dinheiro cair na conta.' },
          { id: 'fn2-q1-c', letter: 'C', text: 'Metade em dezembro e metade em janeiro.' },
          { id: 'fn2-q1-d', letter: 'D', text: 'Não entra na DRE, apenas na DVA.' },
        ],
        correctOptionId: 'fn2-q1-a',
        explanation: 'A DRE segue o Regime de Competência (reconhece receitas e despesas no mês em que ocorrem, independente do pagamento).',
        confusionDiagnosis: 'Confundir DRE (Regime de Competência) com Fluxo de Caixa / DFC (Regime de Caixa).',
      },
      {
        id: 712,
        topic: 'DVA',
        question: 'Qual demonstração evidencia quanto da riqueza gerada pela empresa foi destinada ao Governo (impostos), aos Funcionários (salários) e aos Sócios?',
        options: [
          { id: 'fn2-q2-a', letter: 'A', text: 'DVA (Demonstração do Valor Adicionado).' },
          { id: 'fn2-q2-b', letter: 'B', text: 'Balanço Patrimonial.' },
          { id: 'fn2-q2-c', letter: 'C', text: 'MRP II.' },
          { id: 'fn2-q2-d', letter: 'D', text: 'Curva ABC.' },
        ],
        correctOptionId: 'fn2-q2-a',
        explanation: 'A DVA detalha exatamente a geração e distribuição da riqueza entre os agentes econômicos.',
        confusionDiagnosis: 'Confundir DVA com DMPL (que acompanha apenas o Patrimônio Líquido).',
      },
    ],
  },

  'fin-mod-3': {
    moduleId: 'fin-mod-3',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Demonstração dos Fluxos de Caixa (DFC) e Indicadores',
    estimatedDuration: '35 min',
    youtubeQuery: 'Demonstração dos Fluxos de Caixa DFC operacional investimento financiamento indicadores liquidez aula',
    sessionObjective: 'Entender as 3 caixas da DFC (Operacional, Investimento e Financiamento) e calcular Liquidez Corrente.',
    simpleAnalogy: 'A DFC é o extrato bancário organizado em 3 gavetas: dinheiro do negócio rodando (Operacional), compra/venda de máquinas e bens (Investimento) e empréstimos/sócios (Financiamento).',
    examTip: 'Liquidez Corrente = Ativo Circulante ÷ Passivo Circulante. Acima de 1,0 indica folga para pagar dívidas de curto prazo!',
    summaryPoints: [
      { id: 'fn3-1', timestamp: 120, formattedTime: '02:00', title: 'As 3 Atividades da DFC', text: 'Operacionais (clientes, fornecedores, salários), Investimento (compra/venda de máquinas e imóveis) e Financiamento (empréstimos, pagamento de dívidas e dividendos).', icon: 'payments' },
      { id: 'fn3-2', timestamp: 480, formattedTime: '08:00', title: 'Liquidez Corrente', text: 'Ativo Circulante ÷ Passivo Circulante: mostra quantos reais a empresa tem no curto prazo para cada R$ 1,00 que vence em até 12 meses.', icon: 'monitoring' },
    ],
    writtenLesson: {
      intro: 'Uma empresa pode ter lucro na DRE e quebrar por falta de caixa se vender tudo a prazo e pagar tudo à vista. A DFC acompanha o dinheiro real entrando e saindo.',
      blocks: [
        { id: 'fn3-b1', type: 'formula', title: 'Índice de Liquidez Corrente', formula: 'Liquidez Corrente = Ativo Circulante ÷ Passivo Circulante', formulaLabel: '> 1,0 = folga no curto prazo · < 1,0 = alerta de caixa no curto prazo', body: 'Se o Ativo Circulante é R$ 150 mil e o Passivo Circulante é R$ 100 mil, a Liquidez Corrente é 1,50 — para cada R$ 1 de dívida vencendo no ano, a empresa tem R$ 1,50 de curto prazo.' },
      ],
    },
    flashcards: [
      { front: 'Quais são os 3 grupos da Demonstração dos Fluxos de Caixa (DFC)?', back: 'Atividades Operacionais, Atividades de Investimento e Atividades de Financiamento.' },
      { front: 'O que significa uma Liquidez Corrente de 1,50?', back: 'Que a empresa possui R$ 1,50 em Ativo Circulante para cada R$ 1,00 de dívidas de curto prazo (Passivo Circulante).' },
    ],
    exercises: [
      {
        id: 721,
        topic: 'DFC',
        question: 'A compra à vista de uma máquina nova para a fábrica entra em qual grupo da DFC?',
        options: [
          { id: 'fn3-q1-a', letter: 'A', text: 'Atividades de Investimento (saída de caixa para ativo imobilizado).' },
          { id: 'fn3-q1-b', letter: 'B', text: 'Atividades de Financiamento.' },
          { id: 'fn3-q1-c', letter: 'C', text: 'Atividades Operacionais.' },
          { id: 'fn3-q1-d', letter: 'D', text: 'Não entra na DFC.' },
        ],
        correctOptionId: 'fn3-q1-a',
        explanation: 'Compra ou venda de máquinas, veículos e imóveis (ativo não circulante) compõe o Fluxo de Investimento.',
        confusionDiagnosis: 'Confundir compra de máquina (Investimento) com empréstimo bancário (Financiamento).',
      },
    ],
  },
};

export function getRealModuleLesson(moduleId: string | null | undefined): RichModuleLesson | null {
  if (!moduleId) return null;
  return ADM_REAL_LESSONS[moduleId] || null;
}
