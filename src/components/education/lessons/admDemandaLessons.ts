import type { RichModuleLesson } from '../admRealLessons';

/**
 * Gestão da Demanda e dos Estoques — Unidades I a VI
 * 100% baseado nos 6 PDFs reais do Prof. Ms. José Joaquim do Nascimento (Cruzeiro do Sul Virtual)
 */
export const ADM_DEMANDA_LESSONS: Record<string, RichModuleLesson> = {
  'dem-mod-1': {
    moduleId: 'dem-mod-1',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Unidade I · A Gestão do Estoque nas Empresas, CMV e Giro',
    estimatedDuration: '30 min',
    youtubeQuery: 'Gestão de Estoques logística integrada política de estoques CMV giro de estoque aula',
    sessionObjective: 'Entender o dilema central dos estoques (não faltar nem travar dinheiro), o papel na Logística Integrada e calcular CMV e Giro de Estoque.',
    simpleAnalogy: 'Estoque é como a despensa da sua casa: se acabar o arroz na hora do almoço você passa aperto (falta); mas se comprar 50 sacos de uma vez, gasta todo o salário e ainda corre risco de estragar (capital parado).',
    examTip: 'Fórmulas reais do PDF da Unidade I: CMV = Estoque Inicial + Compras − Estoque Final, e Giro de Estoque (GE) = CMV ÷ Estoque Médio!',
    summaryPoints: [
      { id: 'd1-s1', timestamp: 120, formattedTime: '02:00', title: 'Estoque na Logística Integrada', text: 'Gestão de estoques é um pilar da Logística Integrada que equilibra abastecimento da fábrica/vendas com o mínimo de capital parado.', icon: 'local_shipping' },
      { id: 'd1-s2', timestamp: 480, formattedTime: '08:00', title: 'O Dilema do Gestor (Dias / Wanke)', text: 'Falta de estoque para a fábrica e perde vendas; excesso de estoque congela dinheiro que poderia render em outro lugar.', icon: 'balance' },
      { id: 'd1-s3', timestamp: 900, formattedTime: '15:00', title: 'Política de Estoque Sob Medida', text: 'Não existe fórmula única: cada segmento (mercado, farmácia, autopeças, fábrica) adota política e método de controle compatíveis com seus produtos.', icon: 'policy' },
      { id: 'd1-s4', timestamp: 1320, formattedTime: '22:00', title: 'CMV e Giro de Estoque (GE)', text: 'CMV = Estoque Inicial + Compras − Estoque Final. Giro de Estoque = CMV ÷ Estoque Médio — mostra quantas vezes o estoque "girou" (virou venda) no período.', icon: 'autorenew' },
    ],
    writtenLesson: {
      intro: 'Na Unidade I, o Prof. José Joaquim mostra por que o estoque é um dos temas mais sensíveis de qualquer empresa: ele garante a venda, mas também prende o dinheiro da empresa nas prateleiras.',
      blocks: [
        { id: 'd1-b1', type: 'concept', title: '1. Por que existem estoques e qual o dilema?', body: 'Estoques existem para proteger a empresa contra atrasos de fornecedores, aproveitar descontos de compra e atender clientes imediatamente. Porém, como explicam Wanke e Dias no seu PDF, estoque ocioso é dinheiro parado sem retorno — por isso a política de estoque precisa achar o ponto de equilíbrio.' },
        { id: 'd1-b2', type: 'formula', title: '2. CMV e Giro de Estoque (Equações do PDF)', formula: 'CMV = EI + Compras − EF   |   Giro = CMV ÷ Estoque Médio', formulaLabel: 'Quanto maior o Giro, mais rápido o dinheiro investido volta para o caixa', body: 'Exemplo simples: uma loja começou o ano com R$ 50 mil de estoque, comprou R$ 200 mil e terminou com R$ 70 mil. CMV = 50 + 200 − 70 = R$ 180 mil. Estoque Médio = (50 + 70) ÷ 2 = R$ 60 mil. Giro = 180 ÷ 60 = 3 giros ao ano (a cada 4 meses o estoque inteiro renova!).' },
      ],
    },
    flashcards: [
      { front: 'Qual é o grande dilema da gestão de estoques?', back: 'Evitar falta de mercadoria (que para a produção e perde vendas) sem deixar excesso de dinheiro parado em estoque ocioso.' },
      { front: 'Como calcular o CMV (Custo das Mercadorias Vendidas)?', back: 'CMV = Estoque Inicial + Compras de Mercadorias − Estoque Final.' },
      { front: 'Como calcular o Giro de Estoque (GE)?', back: 'GE = CMV ÷ Estoque Médio. Quanto maior o giro, mais eficiente o uso do capital.' },
    ],
    exercises: [
      {
        id: 6101,
        topic: 'CMV e Giro de Estoque',
        question: 'Uma loja tinha R$ 40.000 de Estoque Inicial, comprou R$ 160.000 no ano e terminou com R$ 60.000 de Estoque Final. Qual foi o CMV e o Giro de Estoque?',
        options: [
          { id: 'd1-q1-a', letter: 'A', text: 'CMV = R$ 260.000 e Giro = 5,2 vezes.' },
          { id: 'd1-q1-b', letter: 'B', text: 'CMV = R$ 140.000 e Giro = 2,8 vezes (140.000 ÷ 50.000).' },
          { id: 'd1-q1-c', letter: 'C', text: 'CMV = R$ 100.000 e Giro = 1,0 vez.' },
          { id: 'd1-q1-d', letter: 'D', text: 'CMV = R$ 160.000 e Giro = 4,0 vezes.' },
        ],
        correctOptionId: 'd1-q1-b',
        explanation: 'CMV = 40.000 + 160.000 − 60.000 = R$ 140.000. Estoque Médio = (40.000 + 60.000) ÷ 2 = R$ 50.000. Giro = 140.000 ÷ 50.000 = 2,8.',
        confusionDiagnosis: 'Somar o Estoque Final em vez de subtrair na fórmula do CMV.',
      },
      {
        id: 6102,
        topic: 'Logística Integrada',
        question: 'O que acontece quando uma empresa mantém estoques muito acima da sua necessidade real?',
        options: [
          { id: 'd1-q2-a', letter: 'A', text: 'Aumenta automaticamente o giro de estoque para o infinito.' },
          { id: 'd1-q2-b', letter: 'B', text: 'Elimina todos os custos de manutenção.' },
          { id: 'd1-q2-c', letter: 'C', text: 'Imobiliza capital que poderia gerar retorno e eleva custos de armazenagem e risco de perda.' },
          { id: 'd1-q2-d', letter: 'D', text: 'Dispensa qualquer política de estoque.' },
        ],
        correctOptionId: 'd1-q2-c',
        explanation: 'Estoque ocioso congela caixa e custa caro para guardar, segurar e controlar.',
        confusionDiagnosis: 'Achar que "estoque cheio sempre é bom".',
      },
    ],
  },

  'dem-mod-2': {
    moduleId: 'dem-mod-2',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Unidade II · Custos de Manutenção, Carregamento e Custo Total',
    estimatedDuration: '35 min',
    youtubeQuery: 'Custos de manutenção de estoques custo de pedido custo de carregamento custo total aula',
    sessionObjective: 'Calcular custo de carregamento (Cc), separar custos fixos/variáveis de pedido e dominar a equação do Custo Total de Estoque.',
    simpleAnalogy: 'Guardar um produto na loja não sai de graça: você paga aluguel da prateleira + seguro + o juro do dinheiro que ficou empatado naquele produto em vez de estar rendendo no banco.',
    examTip: 'Exemplo real do seu PDF da Unidade II: sapato de R$ 25,00, armazenagem Ca = R$ 10,60 e juros i = 12% a.a. → Custo de Carregamento Cc = 10,60 + (0,12 × 25) = R$ 13,60 por par/ano!',
    summaryPoints: [
      { id: 'd2-s1', timestamp: 120, formattedTime: '02:00', title: 'Peso dos Estoques nos Ativos', text: 'Estoques costumam representar mais de 15% dos ativos na indústria e mais de 25% no varejo — mexer nisso impacta direto o lucro.', icon: 'payments' },
      { id: 'd2-s2', timestamp: 480, formattedTime: '08:00', title: 'Custos de Aquisição / Pedido (Fixos vs. Variáveis)', text: 'Fixos acontecem mesmo sem comprar (salários de compras, sistema); variáveis só aparecem quando você emite o pedido (fretes especiais, inspeção).', icon: 'shopping_cart' },
      { id: 'd2-s3', timestamp: 900, formattedTime: '15:00', title: 'Custo de Carregamento (Cc)', text: 'Cc = Ca + i × P (custo físico de armazenar + taxa de juros sobre o capital empatado no preço unitário P).', icon: 'calculate' },
      { id: 'd2-s4', timestamp: 1320, formattedTime: '22:00', title: 'Equação do Custo Total (Ct)', text: 'Ct = (B·D / Q) + (Pu·I·t·Q / 2) + Cf — soma o custo de fazer pedidos + custo de carregar o estoque médio (Q/2) + custos fixos.', icon: 'functions' },
    ],
    writtenLesson: {
      intro: 'Muita gente olha só o preço de compra de um produto e esquece quanto custa mantê-lo guardado até vender. A Unidade II ensina a calcular esses custos invisíveis.',
      blocks: [
        { id: 'd2-b1', type: 'formula', title: '1. Custo de Carregamento (Exemplo do Sapato do PDF)', formula: 'Cc = Ca + (i × P)', formulaLabel: 'Ca = custo de armazenagem · i = taxa de juros · P = preço unitário', body: 'No exemplo real do Prof. José Joaquim: se armazenar um sapato custa Ca = R$ 10,60/ano, o sapato custa P = R$ 25,00 e a taxa de juros é i = 12% (0,12), então Cc = 10,60 + (0,12 × 25) = R$ 13,60/ano só para manter 1 par guardado!' },
        { id: 'd2-b2', type: 'formula', title: '2. Equação do Custo Total de Estoque', formula: 'Ct = (B × D ÷ Q) + (Pu × I × t × Q ÷ 2) + Cf', formulaLabel: '1º termo = Custo dos Pedidos · 2º termo = Custo de Armazenamento · Cf = Custo Fixo', body: 'Repare na gangorra: se você compra lotes grandes (Q alto), faz menos pedidos no ano (1º termo cai), mas guarda muito estoque médio Q/2 (2º termo sobe!). O segredo é equilibrar os dois.' },
      ],
    },
    flashcards: [
      { front: 'Como calcular o Custo de Carregamento unitário (Cc)?', back: 'Cc = Ca + (i × P), somando o custo físico de armazenagem (Ca) com o custo de oportunidade do capital empatado (juros i × preço P).' },
      { front: 'Por que o custo de pedido varia inversamente ao tamanho do lote Q?', back: 'Quanto maior a quantidade Q comprada de cada vez, menos pedidos você precisa emitir no ano (D ÷ Q diminui).' },
    ],
    exercises: [
      {
        id: 6201,
        topic: 'Custo de Carregamento',
        question: 'Um produto custa P = R$ 25,00, tem custo de armazenagem Ca = R$ 10,60/ano e taxa de juros i = 12% ao ano. Qual é o Custo de Carregamento (Cc) por unidade/ano?',
        options: [
          { id: 'd2-q1-a', letter: 'A', text: 'R$ 13,60 (10,60 + 0,12 × 25,00).' },
          { id: 'd2-q1-b', letter: 'B', text: 'R$ 35,60.' },
          { id: 'd2-q1-c', letter: 'C', text: 'R$ 10,60.' },
          { id: 'd2-q1-d', letter: 'D', text: 'R$ 3,00.' },
        ],
        correctOptionId: 'd2-q1-a',
        explanation: 'Cc = 10,60 + (0,12 × 25) = 10,60 + 3,00 = R$ 13,60 por unidade/ano.',
        confusionDiagnosis: 'Esquecer de multiplicar a taxa de juros i pelo preço unitário P.',
      },
      {
        id: 6202,
        topic: 'Custos Fixos vs. Variáveis de Pedido',
        question: 'Fretes especiais de entrega e inspeção que só acontecem quando um pedido de compra é emitido são classificados como:',
        options: [
          { id: 'd2-q2-a', letter: 'A', text: 'Custos variáveis de aquisição/pedido.' },
          { id: 'd2-q2-b', letter: 'B', text: 'Custos fixos independentes de pedido.' },
          { id: 'd2-q2-c', letter: 'C', text: 'Receita financeira.' },
          { id: 'd2-q2-d', letter: 'D', text: 'Patrimônio Líquido.' },
        ],
        correctOptionId: 'd2-q2-a',
        explanation: 'Gastos disparados exclusivamente pela emissão/recebimento de um pedido são custos variáveis de aquisição.',
        confusionDiagnosis: 'Confundir salários fixos do setor de compras com fretes variáveis por pedido.',
      },
    ],
  },

  'dem-mod-3': {
    moduleId: 'dem-mod-3',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Unidade III · Previsão de Demanda, Suavização Exponencial e Erros',
    estimatedDuration: '35 min',
    youtubeQuery: 'Previsão de demanda métodos qualitativos quantitativos média móvel suavização exponencial aula',
    sessionObjective: 'Escolher entre métodos qualitativos (ex.: predileção/especialistas) e quantitativos (média móvel, suavização exponencial e mínimos quadrados) e controlar o erro da previsão.',
    simpleAnalogy: 'Prever vendas é como olhar a previsão do tempo antes de sair: você olha o histórico dos últimos dias (quantitativo) e também ouve a experiência de quem conhece o bairro (qualitativo).',
    examTip: 'Conta real do seu PDF da Unidade III (Suavização Exponencial pós-Páscoa): α = 0,10, Demanda real = 1.000, Previsão anterior = 1.050 → Nova previsão = 0,10×1000 + 0,90×1050 = 1.045 unidades!',
    summaryPoints: [
      { id: 'd3-s1', timestamp: 120, formattedTime: '02:00', title: 'Todos os Setores Usam a Previsão', text: 'Finanças projeta fluxo de caixa, RH planeja contratações e Estoques planejam compras a partir da previsão de demanda (Ritzman).', icon: 'hub' },
      { id: 'd3-s2', timestamp: 480, formattedTime: '08:00', title: 'Métodos Qualitativos vs. Quantitativos', text: 'Qualitativos (ex.: Predileção de funcionários experientes, Delphi) servem quando não há histórico. Quantitativos dividem-se em Séries Temporais (histórico) e Causais (relação linear com variáveis).', icon: 'insights' },
      { id: 'd3-s3', timestamp: 900, formattedTime: '15:00', title: 'Suavização Exponencial (Fórmula-Chave)', text: 'Pdi = α · Di-1 + (1 − α) · Pi-1. O peso α (entre 0 e 1) define quanto você confia na venda real mais recente vs. na previsão anterior.', icon: 'functions' },
      { id: 'd3-s4', timestamp: 1320, formattedTime: '22:00', title: 'Mínimos Quadrados e Controle do Erro', text: 'Mínimos quadrados traça a reta de tendência. Medir o erro (Real − Previsto) evita repetir desvios mês após mês.', icon: 'trending_up' },
    ],
    writtenLesson: {
      intro: 'Sem uma boa previsão de demanda, a fábrica contrata errado, Finanças erra o caixa e o almoxarifado compra demais ou de menos. A Unidade III organiza as técnicas para prever com método.',
      blocks: [
        { id: 'd3-b1', type: 'comparison', title: '1. Métodos Qualitativos vs. Quantitativos', body: 'Quando usar cada abordagem:', items: [
          { label: 'Qualitativos (Opinião / Predileção)', text: 'Usam a experiência de vendedores, gestores e especialistas — ótimos para lançamentos sem histórico.' },
          { label: 'Quantitativos (Matemáticos)', text: 'Séries Temporais (Média Móvel, Suavização Exponencial, Mínimos Quadrados) e Causais (correlacionam vendas com juros, renda, clima).' },
        ] },
        { id: 'd3-b2', type: 'formula', title: '2. Suavização Exponencial (Exemplo Real do PDF)', formula: 'Pdi = α × Di-1 + (1 − α) × Pi-1', formulaLabel: 'α = constante de ajuste · Di-1 = demanda real anterior · Pi-1 = previsão anterior', body: 'Exemplo do Prof. José Joaquim: se α = 10% (0,10), a demanda real do mês passado foi 1.000 un e a previsão anterior era 1.050 un → Pdi = (0,10 × 1.000) + (0,90 × 1.050) = 100 + 945 = 1.045 unidades!' },
      ],
    },
    flashcards: [
      { front: 'Como funciona a fórmula da Suavização Exponencial?', back: 'Pdi = α × (Demanda real anterior) + (1 − α) × (Previsão anterior).' },
      { front: 'O que é o método da Predileção (qualitativo)?', back: 'Funcionários experientes que conhecem o mercado e fatores de venda estimam a demanda futura com base na vivência prática.' },
    ],
    exercises: [
      {
        id: 6301,
        topic: 'Suavização Exponencial',
        question: 'Usando Suavização Exponencial com α = 0,10, demanda real anterior de 1.000 unidades e previsão anterior de 1.050 unidades, qual é a previsão para o próximo mês?',
        options: [
          { id: 'd3-q1-a', letter: 'A', text: '1.045 unidades (0,10 × 1.000 + 0,90 × 1.050).' },
          { id: 'd3-q1-b', letter: 'B', text: '1.005 unidades.' },
          { id: 'd3-q1-c', letter: 'C', text: '1.025 unidades.' },
          { id: 'd3-q1-d', letter: 'D', text: '1.150 unidades.' },
        ],
        correctOptionId: 'd3-q1-a',
        explanation: '0,10 × 1.000 = 100; 0,90 × 1.050 = 945; soma = 1.045 unidades.',
        confusionDiagnosis: 'Trocar o peso de α (0,10) com (1 − α) (0,90).',
      },
      {
        id: 6302,
        topic: 'Classificação dos Métodos',
        question: 'Os métodos quantitativos de previsão de demanda dividem-se em dois grandes grupos:',
        options: [
          { id: 'd3-q2-a', letter: 'A', text: 'Métodos de Séries Temporais e Métodos Causais.' },
          { id: 'd3-q2-b', letter: 'B', text: 'PEPS e UEPS.' },
          { id: 'd3-q2-c', letter: 'C', text: 'Inventário Geral e Rotativo.' },
          { id: 'd3-q2-d', letter: 'D', text: 'Ativo e Passivo.' },
        ],
        correctOptionId: 'd3-q2-a',
        explanation: 'Conforme a Unidade III, os métodos quantitativos subdividem-se em Séries Temporais e Causais.',
        confusionDiagnosis: 'Misturar métodos de previsão de demanda com métodos de avaliação contábil de estoque.',
      },
    ],
  },

  'dem-mod-4': {
    moduleId: 'dem-mod-4',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Unidade IV · Ponto de Pedido (PP), Estoque Mínimo, MRP e LEC',
    estimatedDuration: '35 min',
    youtubeQuery: 'Ponto de pedido estoque mínimo segurança lote econômico de compra LEC MRP aula',
    sessionObjective: 'Calcular exatamente quando comprar (Ponto de Pedido), quanto manter de colchão (Estoque Mínimo/Segurança) e quanto comprar de cada vez (LEC).',
    simpleAnalogy: 'Ponto de Pedido é a luz amarela da reserva do carro: ela acende antes do tanque zerar para dar tempo de você chegar ao posto (Tempo de Reposição) sem ficar na mão!',
    examTip: 'Fórmula real da Unidade IV: PP = (CMM × TR) + E.MIN — onde CMM é consumo médio mensal (ou diário), TR é tempo de reposição e E.MIN é o estoque mínimo (segurança)!',
    summaryPoints: [
      { id: 'd4-s1', timestamp: 120, formattedTime: '02:00', title: 'Ponto de Pedido (PP)', text: 'Indica a quantidade física no estoque que dispara um novo pedido de compra para que a entrega chegue antes de faltar (Wanke).', icon: 'notifications_active' },
      { id: 'd4-s2', timestamp: 480, formattedTime: '08:00', title: 'Estoque Mínimo (Segurança) e Grau de Atendimento', text: 'Fornecedores atrasam e vendas oscilam — o Estoque Mínimo absorve essas falhas para manter alto Grau de Atendimento (não perder o cliente).', icon: 'shield' },
      { id: 'd4-s3', timestamp: 900, formattedTime: '15:00', title: 'Lote Econômico de Compras (LEC)', text: 'Calcula o tamanho ideal do pedido que minimiza a soma dos custos de pedir e armazenar.', icon: 'functions' },
      { id: 'd4-s4', timestamp: 1320, formattedTime: '22:00', title: 'Sistema MRP no Controle de Estoques', text: 'Simula materiais necessários comparando ordens de produção com estoque disponível e prazos de entrega (Ching).', icon: 'account_tree' },
    ],
    writtenLesson: {
      intro: 'A Unidade IV responde às duas perguntas operacionais mais importantes do comprador: "Quando eu disparo o pedido?" (Ponto de Pedido) e "Qual o tamanho ideal do lote?" (LEC).',
      blocks: [
        { id: 'd4-b1', type: 'formula', title: '1. Ponto de Pedido (Equação do PDF)', formula: 'PP = (CMM × TR) + E.MIN', formulaLabel: 'CMM = Consumo Médio · TR = Tempo de Reposição · E.MIN = Estoque Mínimo (Segurança)', body: 'Na prática: se você consome 20 unidades/dia, o fornecedor demora 5 dias (TR = 5) e seu Estoque Mínimo de segurança é 30 unidades, então PP = (20 × 5) + 30 = 130 unidades. Bateu 130 na prateleira, dispara a compra!' },
        { id: 'd4-b2', type: 'concept', title: '2. Por que o Estoque de Segurança existe?', body: 'No mundo ideal, o caminhão do fornecedor chegaria no exato minuto em que a última peça fosse vendida. Na vida real (como cita Tadeu no seu PDF), prazos falham e o consumo oscila — o Estoque Mínimo é o seguro contra a ruptura.' },
        { id: 'd4-b3', type: 'formula', title: '3. Lote Econômico de Compras (LEC) na prática', formula: 'LEC = √((2 × D × Cp) ÷ Ca)', formulaLabel: 'D = Demanda anual · Cp = Custo por pedido · Ca = Custo de armazenagem unitário/ano', body: 'Exemplo industrial: demanda D = 10.000 un/ano, custo por pedido Cp = R$ 80 e custo de armazenagem Ca = R$ 4/un/ano → LEC = √((2 × 10.000 × 80) ÷ 4) = √400.000 ≈ 632 unidades por pedido.' },
      ],
    },
    flashcards: [
      { front: 'Qual a fórmula do Ponto de Pedido (PP)?', back: 'PP = (CMM × TR) + E.MIN (Consumo Médio × Tempo de Reposição + Estoque Mínimo).' },
      { front: 'Para que serve o Estoque Mínimo (Segurança)?', back: 'Proteger a empresa contra atrasos do fornecedor e picos imprevistos de consumo, mantendo o Grau de Atendimento ao cliente.' },
    ],
    exercises: [
      {
        id: 6401,
        topic: 'Ponto de Pedido',
        question: 'Um item tem consumo médio de 20 un/dia, tempo de reposição de 5 dias e estoque mínimo de segurança de 30 unidades. Qual é o Ponto de Pedido (PP)?',
        options: [
          { id: 'd4-q1-a', letter: 'A', text: '100 unidades.' },
          { id: 'd4-q1-b', letter: 'B', text: '55 unidades.' },
          { id: 'd4-q1-c', letter: 'C', text: '300 unidades.' },
          { id: 'd4-q1-d', letter: 'D', text: '130 unidades ((20 × 5) + 30).' },
        ],
        correctOptionId: 'd4-q1-d',
        explanation: 'PP = (20 × 5) + 30 = 100 + 30 = 130 unidades.',
        confusionDiagnosis: 'Esquecer de somar o Estoque Mínimo (E.MIN).',
      },
      {
        id: 6402,
        topic: 'Lote Econômico de Compras (LEC)',
        question: 'Se o custo de armazenagem unitário (Ca) aumenta significativamente, o que tende a acontecer com o Lote Econômico de Compras (LEC)?',
        options: [
          { id: 'd4-q2-a', letter: 'A', text: 'O LEC aumenta para encher ainda mais o galpão.' },
          { id: 'd4-q2-b', letter: 'B', text: 'O LEC diminui, pois fica mais caro manter estoque médio alto.' },
          { id: 'd4-q2-c', letter: 'C', text: 'O LEC não depende do custo de armazenagem.' },
          { id: 'd4-q2-d', letter: 'D', text: 'O LEC passa a ser sempre igual à demanda anual.' },
        ],
        correctOptionId: 'd4-q2-b',
        explanation: 'Como Ca está no denominador da fórmula LEC = √(2·D·Cp / Ca), quanto mais caro armazenar, menor deve ser o lote comprado por vez.',
        confusionDiagnosis: 'Confundir efeito do custo de pedido (numerador) com custo de armazenagem (denominador).',
      },
    ],
  },

  'dem-mod-5': {
    moduleId: 'dem-mod-5',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Unidade V · Inventário Físico, Inventário Rotativo e Acuracidade',
    estimatedDuration: '30 min',
    youtubeQuery: 'Inventário físico de estoques inventário rotativo geral acuracidade divergência aula',
    sessionObjective: 'Diferenciar Inventário Geral de Inventário Rotativo, organizar uma contagem sem caos e calcular a acuracidade do estoque.',
    simpleAnalogy: 'Inventário Geral é fechar a loja inteira no fim do ano para contar cada parafuso. Inventário Rotativo é contar um pedaço pequeno toda semana sem precisar fechar as portas!',
    examTip: 'Acuracidade = (Itens com saldo correto ÷ Total de itens contados) × 100. Contar o item quando ele bate o estoque mínimo economiza tempo da equipe!',
    summaryPoints: [
      { id: 'd5-s1', timestamp: 120, formattedTime: '02:00', title: 'Por que fazer Inventário Físico?', text: 'Furtos, erros de digitação e perdas fazem o saldo do sistema divergir da prateleira — sem conferência real, a empresa vende o que não tem (Ching).', icon: 'fact_check' },
      { id: 'd5-s2', timestamp: 480, formattedTime: '08:00', title: 'Inventário Geral vs. Rotativo (Cíclico)', text: 'Geral conta tudo de uma vez (normalmente no fim do ano, parando a operação). Rotativo conta grupos periodicamente sem parar a empresa, priorizando itens críticos ou no ponto mínimo.', icon: 'autorenew' },
      { id: 'd5-s3', timestamp: 900, formattedTime: '15:00', title: 'Organização Prática da Contagem', text: 'Agrupar itens iguais, usar cartões de identificação, liberar corredores para a equipe e isolar itens que não entram na contagem.', icon: 'checklist' },
      { id: 'd5-s4', timestamp: 1320, formattedTime: '22:00', title: 'Acuracidade e Análise de Divergências', text: 'Mede quanto o sistema bate com o físico. Quando há diferença, não basta ajustar o número: precisa descobrir a causa (erro de código de barras, recebimento ou furto).', icon: 'verified' },
    ],
    writtenLesson: {
      intro: 'De nada adianta ter o melhor ERP do mundo se o computador diz que existem 50 peças na prateleira e na hora de entregar ao cliente só existem 32. A Unidade V resolve isso com Inventário Físico.',
      blocks: [
        { id: 'd5-b1', type: 'comparison', title: '1. Inventário Geral vs. Inventário Rotativo', body: 'Compare as duas formas clássicas de contar estoque:', items: [
          { label: 'Inventário Geral (Periódico)', text: 'Conta 100% do almoxarifado de uma vez (geralmente anual). Exige parar recebimento/expedição e mobiliza muita gente.' },
          { label: 'Inventário Rotativo (Permanente)', text: 'Contagens contínuas programadas por grupo ou quando o item atinge o estoque mínimo (mais rápido de contar!) — mantém a loja funcionando.' },
        ] },
        { id: 'd5-b2', type: 'formula', title: '2. Índice de Acuracidade do Estoque', formula: 'Acuracidade (%) = (Itens Corretos ÷ Total de Itens Contados) × 100', formulaLabel: 'Meta de excelência operacional costuma ficar acima de 95%–98%', body: 'Se você contou 200 SKUs e 190 bateram exatamente com o sistema, sua acuracidade é (190 ÷ 200) × 100 = 95%. Nos 10 itens divergentes, investiga-se a raiz do erro.' },
      ],
    },
    flashcards: [
      { front: 'Qual a vantagem do Inventário Rotativo sobre o Geral?', back: 'Não precisa parar a empresa inteira, corrige divergências rapidamente ao longo do ano e pode contar itens quando o saldo está baixo (no estoque mínimo).' },
      { front: 'O que mede a Acuracidade do Estoque?', back: 'O percentual de confiabilidade entre o saldo registrado no sistema e a quantidade real encontrada fisicamente na prateleira.' },
    ],
    exercises: [
      {
        id: 6501,
        topic: 'Inventário Rotativo',
        question: 'Por que realizar a conferência rotativa quando um item atinge o estoque mínimo gera economia para o almoxarifado?',
        options: [
          { id: 'd5-q1-a', letter: 'A', text: 'Porque dispensa o uso de qualquer sistema.' },
          { id: 'd5-q1-b', letter: 'B', text: 'Porque há poucas unidades físicas na prateleira naquele momento, tornando a contagem muito mais rápida e precisa.' },
          { id: 'd5-q1-c', letter: 'C', text: 'Porque elimina a necessidade de comprar o item.' },
          { id: 'd5-q1-d', letter: 'D', text: 'Porque obriga a fechar a empresa por 5 dias.' },
        ],
        correctOptionId: 'd5-q1-b',
        explanation: 'Contar no nível mínimo (segurança) exige contar poucas peças e ainda evita erro justo na hora da reposição.',
        confusionDiagnosis: 'Confundir inventário rotativo com fechamento geral anual.',
      },
      {
        id: 6502,
        topic: 'Acuracidade do Estoque',
        question: 'Em uma contagem cíclica de 250 SKUs, 235 bateram exatamente com o saldo do ERP e 15 apresentaram divergência. Qual foi o índice de acuracidade?',
        options: [
          { id: 'd5-q2-a', letter: 'A', text: '85%.' },
          { id: 'd5-q2-b', letter: 'B', text: '90%.' },
          { id: 'd5-q2-c', letter: 'C', text: '94% (235 ÷ 250 × 100).' },
          { id: 'd5-q2-d', letter: 'D', text: '98%.' },
        ],
        correctOptionId: 'd5-q2-c',
        explanation: 'Acuracidade = (Itens corretos ÷ Total contado) × 100 = (235 ÷ 250) × 100 = 94%.',
        confusionDiagnosis: 'Dividir os itens divergentes pelos corretos em vez de dividir corretos pelo total.',
      },
    ],
  },

  'dem-mod-6': {
    moduleId: 'dem-mod-6',
    disciplineCode: 'ADM-DEMANDA',
    discipline: 'Gestão da Demanda e Estoques',
    topic: 'Unidade VI · Avaliação de Estoques: PEPS, UEPS, Custo Médio e Lucro',
    estimatedDuration: '35 min',
    youtubeQuery: 'Critérios avaliação de estoques PEPS FIFO UEPS LIFO custo médio ponderado CMV lucro aula',
    sessionObjective: 'Calcular fichas de estoque pelos métodos PEPS, UEPS e Custo Médio Ponderado e entender como o critério escolhido muda o CMV, o imposto e o lucro.',
    simpleAnalogy: 'Você comprou 100 camisetas a R$ 20 e depois 120 a R$ 22. Quando vender 1 camiseta hoje, qual custo você coloca na conta: a mais antiga (PEPS), a mais cara/recente (UEPS) ou a média de tudo (Custo Médio)?',
    examTip: 'No Brasil, o Fisco (Receita Federal) aceita PEPS e Custo Médio Ponderado — NÃO aceita UEPS para fins fiscais de IRPJ porque em época de inflação o UEPS joga o custo mais alto no CMV e reduz o lucro tributável!',
    summaryPoints: [
      { id: 'd6-s1', timestamp: 120, formattedTime: '02:00', title: 'PEPS / FIFO (Primeiro que Entra, Primeiro que Sai)', text: 'As saídas usam o custo das compras mais antigas. Na inflação, o estoque final fica com valor mais alto, o CMV fica menor e o lucro contábil parece maior.', icon: 'first_page' },
      { id: 'd6-s2', timestamp: 480, formattedTime: '08:00', title: 'UEPS / LIFO (Último que Entra, Primeiro que Sai)', text: 'As saídas usam o custo das compras mais recentes (mais caro na inflação). O estoque final fica menor e o lucro tributável cai — por isso NÃO é aceito pelo Fisco brasileiro.', icon: 'last_page' },
      { id: 'd6-s3', timestamp: 900, formattedTime: '15:00', title: 'Custo Médio Ponderado (Exemplo Real do PDF)', text: '100 un × R$ 20 (R$ 2.000) + 120 un × R$ 22 (R$ 2.640) = 220 un por R$ 4.640 → Custo Médio = R$ 4.640 ÷ 220 = R$ 21,09/un!', icon: 'calculate' },
      { id: 'd6-s4', timestamp: 1320, formattedTime: '22:00', title: 'Impacto na Margem de Lucro', text: 'Lucro Bruto = Receita Bruta de Venda (RBV) − CMV. Escolher PEPS, UEPS ou Média muda o CMV e, portanto, muda o lucro apurado no período!', icon: 'trending_up' },
    ],
    writtenLesson: {
      intro: 'Essa unidade liga direto Gestão de Estoques com Contabilidade e Fiscal (sua área!). O jeito como você precifica as saídas do estoque altera o lucro da DRE e os impostos.',
      blocks: [
        { id: 'd6-b1', type: 'comparison', title: '1. Os 3 Métodos na Ponta da Língua', body: 'Em um cenário de preços subindo (inflação):', items: [
          { label: 'PEPS (FIFO) & Custo Médio', text: 'Aceitos pelo Fisco no Brasil. PEPS deixa o CMV menor (usa custo antigo) e estoque final mais alto. Custo Médio suaviza os preços recalculando a média a cada nova compra.' },
          { label: 'UEPS (LIFO)', text: 'Usa o custo mais recente (mais alto) na venda, reduzindo o lucro contábil e o valor do estoque final — proibido para fins fiscais no Brasil.' },
        ] },
        { id: 'd6-b2', type: 'example', title: '2. Conta Real do PDF (Ficha de Custo Médio)', body: 'Dia 03/12: comprou 100 un a R$ 20,00 = R$ 2.000,00. Dia 10/12: comprou 120 un a R$ 22,00 = R$ 2.640,00. Novo saldo: 220 unidades somando R$ 4.640,00 → Custo Médio = 4.640 ÷ 220 = R$ 21,09 por unidade. Se vender 250 unidades a R$ 70,00 com custo médio de R$ 59,30 (outro exemplo do PDF): RBV = R$ 17.500,00 − CMV R$ 14.825,00 = Lucro Bruto de R$ 2.675,00!' },
      ],
    },
    flashcards: [
      { front: 'Quais critérios de avaliação de estoques são aceitos pelo Fisco no Brasil?', back: 'PEPS (FIFO) e Custo Médio Ponderado. O UEPS (LIFO) não é aceito para apuração do Imposto de Renda.' },
      { front: 'Na inflação, qual método gera o MENOR CMV e o MAIOR lucro contábil?', back: 'PEPS (FIFO), porque dá baixa primeiro nos lotes mais antigos e mais baratos.' },
    ],
    exercises: [
      {
        id: 6601,
        topic: 'Custo Médio Ponderado',
        question: 'Uma empresa comprou 100 unidades a R$ 20,00 (R$ 2.000) e depois 120 unidades a R$ 22,00 (R$ 2.640). Qual é o novo Custo Médio unitário?',
        options: [
          { id: 'd6-q1-a', letter: 'A', text: 'R$ 21,09 (R$ 4.640 ÷ 220 unidades).' },
          { id: 'd6-q1-b', letter: 'B', text: 'R$ 21,00 (média simples de 20 e 22).' },
          { id: 'd6-q1-c', letter: 'C', text: 'R$ 22,00.' },
          { id: 'd6-q1-d', letter: 'D', text: 'R$ 20,00.' },
        ],
        correctOptionId: 'd6-q1-a',
        explanation: 'Custo Médio Ponderado divide o valor total em estoque (R$ 4.640) pela quantidade total (220 un) = R$ 21,09.',
        confusionDiagnosis: 'Fazer média aritmética simples (20 + 22) ÷ 2 = 21 ignorando que foram compradas quantidades diferentes!',
      },
      {
        id: 6602,
        topic: 'PEPS vs. UEPS na Inflação e Regra Fiscal',
        question: 'Em cenário de preços crescentes (inflação), por que o método UEPS resulta em estoque final menor, CMV maior e NÃO é aceito para fins fiscais de IRPJ no Brasil?',
        options: [
          { id: 'd6-q2-a', letter: 'A', text: 'Porque o UEPS não registra compras.' },
          { id: 'd6-q2-b', letter: 'B', text: 'Porque o UEPS usa sempre o menor preço histórico.' },
          { id: 'd6-q2-c', letter: 'C', text: 'Porque baixa primeiro os custos mais recentes (mais caros) no CMV, reduzindo o lucro tributável.' },
          { id: 'd6-q2-d', letter: 'D', text: 'Porque aumenta artificialmente o preço de venda.' },
        ],
        correctOptionId: 'd6-q2-c',
        explanation: 'No UEPS (Último que Entra, Primeiro que Sai), os lotes mais caros saem primeiro no CMV, derrubando o lucro tributável — por isso a legislação fiscal brasileira (RIR/IRPJ) admite PEPS e Custo Médio Ponderado, vedando UEPS.',
        confusionDiagnosis: 'Inverter PEPS (antigo sai primeiro) com UEPS (recente sai primeiro).',
      },
    ],
  },
};
