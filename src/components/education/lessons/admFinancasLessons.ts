import type { RichModuleLesson } from '../admRealLessons';

/**
 * Estrutura das Demonstrações Financeiras — Unidades I a VI
 * 100% baseado nos 6 PDFs reais do Prof. Me. Wellington Rodrigues Silva Souza e Prof. Dr. João Luiz de Souza Lima (Cruzeiro do Sul Virtual)
 */
export const ADM_FINANCAS_LESSONS: Record<string, RichModuleLesson> = {
  'fin-mod-1': {
    moduleId: 'fin-mod-1',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Unidade I · Contabilidade: Usuários, Partidas Dobradas e Contas Contábeis',
    estimatedDuration: '30 min',
    youtubeQuery: 'Contabilidade usuários informação contábil partidas dobradas contas patrimoniais resultado aula',
    sessionObjective: 'Entender quem usa as demonstrações contábeis, como funciona o lançamento de eventos à vista vs. a prazo e classificar contas patrimoniais e de resultado.',
    simpleAnalogy: 'A Contabilidade é o idioma oficial do dinheiro da empresa: cada usuário lê uma página diferente — o banco olha se vai receber o empréstimo de volta, o governo olha o lucro tributável e o funcionário olha se a empresa tem caixa para pagar salários.',
    examTip: 'No seu PDF da Unidade I, preste atenção no lançamento à vista vs. a prazo (ex.: conta de energia elétrica de R$ 1.000): se paga a prazo, primeiro nasce "Contas a Pagar"; só quando sai o dinheiro é que se faz a baixa debitando Contas a Pagar e creditando Caixa!',
    summaryPoints: [
      { id: 'f1-s1', timestamp: 120, formattedTime: '02:00', title: 'Usuários da Informação Contábil (Tabela do PDF)', text: 'Acionistas querem dividendos/valorização; bancos/emprestadores olham fluxo de caixa futuro para receber juros; governo olha lucro tributável e valor adicionado; empregados olham segurança de salários.', icon: 'groups' },
      { id: 'f1-s2', timestamp: 480, formattedTime: '08:00', title: 'Registro de Eventos (Origem vs. Aplicação)', text: 'Todo lançamento tem Origem (de onde veio o recurso) e Aplicação (onde foi usado). Ex.: pagar R$ 1.000 de energia a prazo → aplica em Despesa e origina obrigação em Contas a Pagar.', icon: 'swap_horiz' },
      { id: 'f1-s3', timestamp: 900, formattedTime: '15:00', title: 'Contas Patrimoniais vs. Contas de Resultado', text: 'Patrimoniais vão para o Balanço (Ativo, Passivo e PL). De Resultado vão para a DRE (Receitas e Despesas — zeradas no fim do exercício para apurar lucro ou prejuízo).', icon: 'account_tree' },
    ],
    writtenLesson: {
      intro: 'A Unidade I dá a base sem enrolação para entender todas as demonstrações financeiras seguintes: para quem a contabilidade fala, como cada evento vira lançamento e o que é cada tipo de conta.',
      blocks: [
        { id: 'f1-b1', type: 'concept', title: '1. Quem lê as Demonstrações Financeiras (e o que busca)', body: 'Acionista minoritário quer fluxo regular de dividendos; acionista majoritário busca lucro por ação e valor de mercado; bancos olham capacidade de gerar caixa para devolver capital + juros; governo analisa tributos e valor adicionado; funcionários buscam estabilidade de emprego e salários.' },
        { id: 'f1-b2', type: 'example', title: '2. Exemplo Real do PDF: Conta de Luz de R$ 1.000 à vista vs. a prazo', body: 'À vista: Despesa de Energia a Caixa = R$ 1.000 (saiu dinheiro direto). A prazo: primeiro lança Despesa de Energia a Contas a Pagar = R$ 1.000; no mês seguinte, ao quitar o boleto, faz a baixa: aplica o recurso em Contas a Pagar (diminui a dívida) com origem no Caixa!' },
        { id: 'f1-b3', type: 'comparison', title: '3. O que é Receita de verdade?', body: 'Cuidado com uma pegadinha clássica da Unidade I:', items: [
          { label: 'É Receita (vai na DRE)', text: 'Vendas de mercadorias, prestação de serviços e até rendimentos de aplicações financeiras (elevam o patrimônio pela atividade da empresa).' },
          { label: 'NÃO é Receita (vai no PL)', text: 'Injeção de dinheiro novo dos sócios (aumento de capital social) — isso aumenta o Patrimônio Líquido, mas não é receita operacional!' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Dinheiro novo investido pelos sócios na empresa é considerado Receita na DRE?', back: 'NÃO! Injeções de capital dos acionistas aumentam o Patrimônio Líquido (Capital Social), mas não são Receita.' },
      { front: 'O que um banco (emprestador) mais busca ao ler as demonstrações financeiras?', back: 'Capacidade de geração de fluxos de caixa futuros suficientes para devolver o empréstimo + juros com segurança.' },
    ],
    exercises: [
      {
        id: 8101,
        topic: 'Contas de Receita vs. Capital',
        question: 'Qual dos eventos abaixo NÃO é considerado uma Conta de Receita segundo a Unidade I?',
        options: [
          { id: 'f1-q1-a', letter: 'A', text: 'Injeção de novo capital feita pelos próprios sócios/acionistas na empresa.' },
          { id: 'f1-q1-b', letter: 'B', text: 'Venda de mercadorias ao cliente.' },
          { id: 'f1-q1-c', letter: 'C', text: 'Prestação de serviços faturada.' },
          { id: 'f1-q1-d', letter: 'D', text: 'Rendimento de aplicação financeira da empresa.' },
        ],
        correctOptionId: 'f1-q1-a',
        explanation: 'Aporte de capital dos sócios entra no Patrimônio Líquido, nunca como receita na DRE.',
        confusionDiagnosis: 'Achar que todo dinheiro que entra na conta bancária é receita.',
      },
    ],
  },

  'fin-mod-2': {
    moduleId: 'fin-mod-2',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Unidade II · Balanço Patrimonial (Imobilizado/Intangível) e DRE',
    estimatedDuration: '35 min',
    youtubeQuery: 'Balanço Patrimonial ativo imobilizado intangível DRE estrutura societária aula',
    sessionObjective: 'Ler a estrutura societária do Balanço Patrimonial (Ativo, Passivo, PL) e a cascata completa da DRE até o Resultado Líquido.',
    simpleAnalogy: 'Balanço Patrimonial é a FOTO do patrimônio em 31/12. A DRE é o FILME de tudo o que a empresa vendeu e gastou de 01/01 a 31/12 para chegar ao lucro ou prejuízo!',
    examTip: 'Atenção ao destaque do Prof. Wellington na Unidade II: IMOBILIZADO não significa "imóvel que não se mexe"! Veículos de entrega, cadeiras e espelhos de um salão de beleza são Imobilizado porque são bens físicos usados para operar a empresa!',
    summaryPoints: [
      { id: 'f2-s1', timestamp: 120, formattedTime: '02:00', title: 'Ativo Circulante vs. Não Circulante', text: 'Circulante vira dinheiro/realiza em até 12 meses. Não Circulante inclui Realizável a Longo Prazo, Investimentos, Imobilizado (bens corpóreos operacionais) e Intangível (marcas, softwares, patentes).', icon: 'account_balance' },
      { id: 'f2-s2', timestamp: 480, formattedTime: '08:00', title: 'Imobilizado ≠ Apenas Imóveis!', text: 'Qualquer bem físico destinado à operação ou administração (frota de caminhões, cadeiras do salão, máquinas, prédio próprio) é Ativo Imobilizado.', icon: 'local_shipping' },
      { id: 'f2-s3', timestamp: 900, formattedTime: '15:00', title: 'Cascata Oficial da DRE', text: 'Receita Líquida − CMV/CPV = Lucro Bruto − Despesas Operacionais = Resultado antes do Financeiro ± Resultado Financeiro = Resultado antes dos Tributos − IR/CSLL = Resultado Líquido.', icon: 'receipt_long' },
    ],
    writtenLesson: {
      intro: 'A Unidade II trata das duas demonstrações mais usadas no mundo corporativo: o Balanço Patrimonial e a Demonstração do Resultado do Exercício (DRE).',
      blocks: [
        { id: 'f2-b1', type: 'concept', title: '1. Imobilizado vs. Intangível (sem cair na pegadinha)', body: 'No Ativo Não Circulante: Imobilizado são bens corpóreos (físicos) usados para manter o negócio rodando — por exemplo, a frota de veículos de uma transportadora ou as cadeiras e espelhos de um salão. Já o Intangível também serve à operação, mas não tem corpo físico (marcas, patentes, licenças de software).' },
        { id: 'f2-b2', type: 'formula', title: '2. Estrutura Oficial da DRE (Unidade II)', formula: 'Receita Líquida − Custos = Lucro Bruto → − Desp. Operacionais ± Financeiro − Tributos = Lucro Líquido', formulaLabel: 'Regime de Competência: reconhece pela data do fato gerador (nota/serviço), não do caixa', body: 'Essa ordem permite enxergar exatamente onde a empresa ganhou ou perdeu dinheiro: se o Lucro Bruto é alto mas o Lucro Líquido é negativo, o problema está nas despesas administrativas ou nos juros de dívidas (Resultado Financeiro)!' },
      ],
    },
    flashcards: [
      { front: 'Uma frota de caminhões de uma transportadora entra em Estoque ou Ativo Imobilizado?', back: 'Ativo Imobilizado! Imobilizado são todos os bens físicos usados para operar o negócio (não significa apenas prédios/imóveis).' },
      { front: 'Qual a diferença entre Ativo Imobilizado e Ativo Intangível?', back: 'Ambos servem à operação da empresa, mas Imobilizado tem substância física (máquinas, veículos) e Intangível não tem corpo físico (marcas, softwares, patentes).' },
    ],
    exercises: [
      {
        id: 8201,
        topic: 'Ativo Imobilizado',
        question: 'Segundo a Unidade II, veículos de entrega de uma transportadora e cadeiras/espelhos de um salão de cabeleireiro são classificados no Balanço Patrimonial como:',
        options: [
          { id: 'f2-q1-a', letter: 'A', text: 'Ativo Não Circulante — Imobilizado (bens corpóreos usados na manutenção operacional do negócio).' },
          { id: 'f2-q1-b', letter: 'B', text: 'Ativo Intangível.' },
          { id: 'f2-q1-c', letter: 'C', text: 'Passivo Circulante.' },
          { id: 'f2-q1-d', letter: 'D', text: 'Receita Financeira.' },
        ],
        correctOptionId: 'f2-q1-a',
        explanation: 'Imobilizado engloba todos os bens físicos destinados à operação ou administração, mesmo que possam se movimentar (como veículos).',
        confusionDiagnosis: 'Achar que "imobilizado" significa apenas imóveis que não saem do lugar.',
      },
    ],
  },

  'fin-mod-3': {
    moduleId: 'fin-mod-3',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Unidade III · DRA (Resultados Abrangentes) e DFC (Fluxos de Caixa)',
    estimatedDuration: '35 min',
    youtubeQuery: 'Demonstração dos Resultados Abrangentes DRA e Demonstração dos Fluxos de Caixa DFC direto indireto aula',
    sessionObjective: 'Entender o papel da DRA (ganhos/perdas que vão direto ao PL sem passar pela DRE) e estruturar a DFC nas 3 atividades (Operacional, Investimento, Financiamento).',
    simpleAnalogy: 'A DFC é o extrato bancário organizado em 3 gavetas: dinheiro do dia a dia da empresa (Operacional), compra/venda de máquinas e prédios (Investimento) e empréstimos/sócios (Financiamento).',
    examTip: 'A DRA começa no Resultado Líquido da DRE e soma "Outros Resultados Abrangentes" (como ajustes de avaliação patrimonial e variação cambial de investidas no exterior). Já na DFC, o Método Direto mostra entradas/saídas brutas e o Indireto parte do Lucro Líquido ajustando itens sem caixa (como depreciação)!',
    summaryPoints: [
      { id: 'f3-s1', timestamp: 120, formattedTime: '02:00', title: 'Demonstração dos Resultados Abrangentes (DRA)', text: 'Mostra o Lucro Líquido da DRE somado a ganhos/perdas ainda não realizados que afetam o Patrimônio Líquido (ex.: Ajuste de Avaliação Patrimonial).', icon: 'layers' },
      { id: 'f3-s2', timestamp: 480, formattedTime: '08:00', title: 'Por que investidores amam a DFC?', text: 'Lucro contábil na DRE pode estar preso em contas a receber; a DFC mostra dinheiro vivo entrando e saindo — essencial para avaliar se a empresa paga contas e dividendos.', icon: 'payments' },
      { id: 'f3-s3', timestamp: 900, formattedTime: '15:00', title: 'As 3 Caixas da DFC (Operacional, Investimento, Financiamento)', text: 'Operacional (clientes, fornecedores, salários); Investimento (compra/venda de imobilizado/participações); Financiamento (empréstimos, pagamento de principal, dividendos/aumento de capital).', icon: 'account_balance_wallet' },
    ],
    writtenLesson: {
      intro: 'A Unidade III traz duas demonstrações que respondem ao que a DRE sozinha não conta: variações patrimoniais fora do lucro tradicional (DRA) e o dinheiro real no caixa (DFC).',
      blocks: [
        { id: 'f3-b1', type: 'comparison', title: '1. DFC: Método Direto vs. Método Indireto', body: 'Os dois chegam exatamente ao mesmo saldo de caixa operacional, mas por caminhos diferentes:', items: [
          { label: 'Método Direto', text: 'Lista diretamente o dinheiro recebido de clientes menos o dinheiro pago a fornecedores, salários e impostos.' },
          { label: 'Método Indireto', text: 'Parte do Lucro Líquido da DRE, soma de volta despesas que não tiraram dinheiro do caixa (ex.: depreciação) e ajusta variações de contas a receber, estoques e fornecedores.' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Quais são os 3 grupos da Demonstração dos Fluxos de Caixa (DFC)?', back: 'Atividades Operacionais, Atividades de Investimento e Atividades de Financiamento.' },
      { front: 'O que a DRA (Demonstração dos Resultados Abrangentes) acrescenta à DRE?', back: 'Parte do Resultado Líquido da DRE e soma os "Outros Resultados Abrangentes" (ganhos/perdas que vão direto para o PL, como Ajuste de Avaliação Patrimonial).' },
    ],
    exercises: [
      {
        id: 8301,
        topic: 'DFC — Classificação de Fluxos',
        question: 'Na DFC, o pagamento pela compra de uma nova máquina industrial e a captação de um empréstimo bancário entram, respectivamente, em:',
        options: [
          { id: 'f3-q1-a', letter: 'A', text: 'Atividades de Investimento e Atividades de Financiamento.' },
          { id: 'f3-q1-b', letter: 'B', text: 'Ambas em Atividades Operacionais.' },
          { id: 'f3-q1-c', letter: 'C', text: 'Financiamento e Operacional.' },
          { id: 'f3-q1-d', letter: 'D', text: 'Nenhuma entra na DFC.' },
        ],
        correctOptionId: 'f3-q1-a',
        explanation: 'Compra de imobilizado (máquina) = Investimento; captação de empréstimo = Financiamento.',
        confusionDiagnosis: 'Misturar financiamento bancário com investimento produtivo.',
      },
    ],
  },

  'fin-mod-4': {
    moduleId: 'fin-mod-4',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Unidade IV · DMPL (Mutações do PL) e DVA (Valor Adicionado)',
    estimatedDuration: '35 min',
    youtubeQuery: 'DMPL demonstração mutações patrimônio líquido e DVA valor adicionado aula',
    sessionObjective: 'Entender todas as colunas da DMPL (capital, reservas, lucros, dividendos) e a lógica social/econômica da DVA (quanto de riqueza foi criada e quem recebeu).',
    simpleAnalogy: 'A DMPL é o histórico detalhado da "conta dos sócios" durante o ano. Já a DVA é o bolo de riqueza que a empresa assou no ano e o tamanho da fatia que foi para Empregados, Governo, Bancos e Sócios.',
    examTip: 'A DVA tem 2 blocos que sempre caem: I) Geração do Valor Adicionado (Receitas − Insumos de terceiros − Depreciação + Receitas financeiras) e II) Distribuição (Pessoal, Governo/Impostos, Juros/Aluguéis e Lucros/Dividendos) — os dois totais SEMPRE batem igual!',
    summaryPoints: [
      { id: 'f4-s1', timestamp: 120, formattedTime: '02:00', title: 'DMPL (Mutações do Patrimônio Líquido)', text: 'Mostra saldo inicial, movimentações (aumento de capital, lucro do ano, constituição de reservas, pagamento de dividendos) e saldo final de cada conta do PL.', icon: 'table_chart' },
      { id: 'f4-s2', timestamp: 480, formattedTime: '08:00', title: 'DVA (Demonstração do Valor Adicionado)', text: 'Obrigatória para companhias abertas no Brasil: mede a riqueza econômica criada pela empresa e como ela foi distribuída à sociedade.', icon: 'pie_chart' },
    ],
    writtenLesson: {
      intro: 'Enquanto a DRE foca no lucro que sobra para o dono, a DMPL explica o que aconteceu com o patrimônio dos sócios e a DVA amplia a lente para a sociedade inteira.',
      blocks: [
        { id: 'f4-b1', type: 'formula', title: 'Estrutura da DVA (Modelo FIPECAFI/CVM)', formula: 'Valor Adicionado a Distribuir = Pessoal + Governo (Impostos) + Juros/Aluguéis + Lucros/Dividendos', formulaLabel: 'Total gerado (Parte I) = Total distribuído (Parte II)', body: 'Repare na beleza da DVA: os impostos pagos ao governo e os salários dos funcionários não aparecem como "peso morto", mas como fatias da riqueza que a empresa gerou e distribuiu na economia!' },
      ],
    },
    flashcards: [
      { front: 'Quais são os 4 grupos que recebem a distribuição da riqueza na DVA?', back: '1) Remuneração do Trabalho (Pessoal), 2) Governo (Impostos/Tributos), 3) Remuneração de Capital de Terceiros (Juros e Aluguéis) e 4) Remuneração de Capital Próprio (Dividendos e Lucros Retidos).' },
      { front: 'O que a DMPL mostra que o Balanço sozinho não detalha?', back: 'Explica passo a passo como cada conta do Patrimônio Líquido (Capital, Reservas, Lucros, Dividendos) mudou do início até o fim do ano.' },
    ],
    exercises: [
      {
        id: 8401,
        topic: 'DVA',
        question: 'Na segunda parte da DVA (Distribuição do Valor Adicionado), a riqueza gerada pela empresa é dividida entre:',
        options: [
          { id: 'f4-q1-a', letter: 'A', text: 'Pessoal (trabalho), Governo (tributos), Capital de Terceiros (juros/aluguéis) e Capital Próprio (lucros/dividendos).' },
          { id: 'f4-q1-b', letter: 'B', text: 'Apenas fornecedores de matéria-prima.' },
          { id: 'f4-q1-c', letter: 'C', text: 'Apenas o Ativo Imobilizado.' },
          { id: 'f4-q1-d', letter: 'D', text: 'Somente bancos estrangeiros.' },
        ],
        correctOptionId: 'f4-q1-a',
        explanation: 'A DVA distribui 100% do Valor Adicionado entre Trabalho, Governo, Terceiros e Sócios.',
        confusionDiagnosis: 'Confundir insumos de fornecedores (deduzidos na Parte I) com distribuição de valor adicionado (Parte II).',
      },
    ],
  },

  'fin-mod-5': {
    moduleId: 'fin-mod-5',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Unidade V · DOAR (Origens e Aplicações) e Capital Circulante Líquido (CCL)',
    estimatedDuration: '30 min',
    youtubeQuery: 'DOAR demonstração das origens e aplicações de recursos capital circulante líquido CCL aula',
    sessionObjective: 'Entender a finalidade da DOAR, calcular o Capital Circulante Líquido (CCL = AC − PC) e separar o que é Origem vs. Aplicação de Recursos.',
    simpleAnalogy: 'CCL (Capital Circulante Líquido) é a sua "folga financeira de curto prazo": tudo o que você tem para receber/usar em até 12 meses menos tudo o que vence em até 12 meses. A DOAR explicava exatamente por que essa folga cresceu ou encolheu no ano!',
    examTip: 'A DOAR deixou de ser obrigatória com a Lei 11.638/2007 (substituída pela DFC), mas continua importantíssima gerencialmente e cai muito na Unidade V: CCL = Ativo Circulante − Passivo Circulante; comprar Imobilizado ou distribuir dividendos são APLICAÇÕES (reduzem o CCL)!',
    summaryPoints: [
      { id: 'f5-s1', timestamp: 120, formattedTime: '02:00', title: 'Finalidade da DOAR e do CCL', text: 'Evidenciar como e por que variou o Capital Circulante Líquido (CCL = Ativo Circulante − Passivo Circulante), avaliando a folga financeira de curto prazo.', icon: 'compare_arrows' },
      { id: 'f5-s2', timestamp: 480, formattedTime: '08:00', title: 'Origens vs. Aplicações de Recursos', text: 'Origens aumentam o CCL (lucro das operações, aumento de capital, empréstimos de longo prazo). Aplicações reduzem o CCL (dividendos distribuídos, compra de imobilizado, redução de dívida de longo prazo).', icon: 'swap_vert' },
    ],
    writtenLesson: {
      intro: 'Mesmo substituída pela DFC como demonstração obrigatória no Brasil, a DOAR é estudada na Unidade V porque ensina uma lógica financeira poderosa: de onde veio o dinheiro de longo prazo e onde ele foi aplicado.',
      blocks: [
        { id: 'f5-b1', type: 'formula', title: 'Capital Circulante Líquido (CCL)', formula: 'CCL = Ativo Circulante − Passivo Circulante  |  ΔCCL = Origens − Aplicações', formulaLabel: 'CCL positivo = folga financeira de curto prazo', body: 'Se as Origens superam as Aplicações, o CCL aumenta (mais folga no curto prazo). Se a empresa compra muitas máquinas à vista (Aplicação) ou distribui muito dividendo sem trazer recurso longo, o CCL encolhe!' },
      ],
    },
    flashcards: [
      { front: 'O que significa CCL (Capital Circulante Líquido) na DOAR?', back: 'Ativo Circulante menos Passivo Circulante — representa a folga financeira de curto prazo da empresa.' },
      { front: 'Comprar um imóvel/máquina para o Ativo Imobilizado é Origem ou Aplicação na DOAR?', back: 'Aplicação de recursos (consome recursos de curto prazo e tende a reduzir o CCL).' },
    ],
    exercises: [
      {
        id: 8501,
        topic: 'DOAR e CCL',
        question: 'Na estrutura da DOAR vista na Unidade V, qual item representa uma APLICAÇÃO de recursos (reduzindo o CCL)?',
        options: [
          { id: 'f5-q1-a', letter: 'A', text: 'Aquisição de direitos do Ativo Imobilizado e distribuição de dividendos.' },
          { id: 'f5-q1-b', letter: 'B', text: 'Aumento de capital em dinheiro pelos sócios.' },
          { id: 'f5-q1-c', letter: 'C', text: 'Captação de empréstimo de longo prazo.' },
          { id: 'f5-q1-d', letter: 'D', text: 'Lucro líquido gerado nas operações.' },
        ],
        correctOptionId: 'f5-q1-a',
        explanation: 'Dividendos distribuídos, compra de imobilizado e redução de passivo de longo prazo são Aplicações de recursos.',
        confusionDiagnosis: 'Confundir Origem (traz folga ao CCL) com Aplicação (consome recursos do CCL).',
      },
    ],
  },

  'fin-mod-6': {
    moduleId: 'fin-mod-6',
    disciplineCode: 'ADM-FIN',
    discipline: 'Demonstrações Financeiras',
    topic: 'Unidade VI · DFC e DVA na Prática, Notas Explicativas e Pareceres',
    estimatedDuration: '35 min',
    youtubeQuery: 'Notas explicativas parecer auditoria conselho fiscal DFC DVA contabilidade aula',
    sessionObjective: 'Consolidar a montagem prática da DFC e DVA (FIPECAFI/CVM), entender para que servem as Notas Explicativas, o Conselho Fiscal e os 3 parágrafos do Parecer de Auditoria.',
    simpleAnalogy: 'As tabelas contábeis são os números; as Notas Explicativas são a "bula" que explica como aqueles números foram calculados; e o Parecer de Auditoria é o selo independente dizendo se dá para confiar neles!',
    examTip: 'Três pontos certos do PDF da Unidade VI: 1) Conselho Fiscal tem no mínimo 3 e no máximo 5 membros; 2) Notas Explicativas complementam e esclarecem critérios contábeis/contingências; 3) Parecer de Auditoria tem 3 parágrafos (Identificação/Responsabilidades, Extensão dos trabalhos e Opinião)!',
    summaryPoints: [
      { id: 'f6-s1', timestamp: 120, formattedTime: '02:00', title: 'Elaboração Prática de DFC e DVA (FIPECAFI/CVM)', text: 'Montagem passo a passo: Receita − CMV − Serviços de Terceiros = Valor Adicionado Bruto − Depreciação = VA Líquido + Receitas Financeiras = VA a Distribuir.', icon: 'calculate' },
      { id: 'f6-s2', timestamp: 480, formattedTime: '08:00', title: 'Notas Explicativas', text: 'Esclarecem critérios de avaliação de estoques, taxas de depreciação, garantias, processos judiciais e eventos subsequentes que os números sozinhos não contam.', icon: 'description' },
      { id: 'f6-s3', timestamp: 900, formattedTime: '15:00', title: 'Conselho Fiscal e Parecer de Auditoria (3 Parágrafos)', text: 'Conselho Fiscal (3 a 5 membros + suplentes) fiscaliza atos da administração. O Parecer de Auditoria traz 3 blocos: 1) Identificação/Responsabilidades, 2) Extensão dos trabalhos e 3) Opinião sobre as demonstrações.', icon: 'verified_user' },
    ],
    writtenLesson: {
      intro: 'A Unidade VI fecha a disciplina unindo a prática da DFC/DVA com a governança que dá credibilidade às demonstrações financeiras: Notas Explicativas, Conselho Fiscal e Auditoria Independente.',
      blocks: [
        { id: 'f6-b1', type: 'concept', title: 'Os 3 Parágrafos do Parecer de Auditoria Independente', body: 'Segundo o Prof. João Luiz no seu PDF da Unidade VI, o parecer de auditoria organiza-se em 3 parágrafos claros: 1º) identifica as demonstrações auditadas e separa a responsabilidade da administração (elaborar) da responsabilidade do auditor (opinar); 2º) explica a extensão e normas dos testes realizados; 3º) expressa formalmente a opinião do auditor (sem ressalva, com ressalva, adversa ou abstenção).' },
      ],
    },
    flashcards: [
      { front: 'Quantos membros compõem o Conselho Fiscal segundo a Lei das S.A. (Unidade VI)?', back: 'No mínimo 3 e no máximo 5 membros (e suplentes em igual número), eleitos pela assembleia-geral.' },
      { front: 'Quais são os 3 parágrafos básicos do Parecer de Auditoria?', back: '1) Identificação das demonstrações e responsabilidades; 2) Extensão dos trabalhos; 3) Opinião sobre as Demonstrações Contábeis.' },
    ],
    exercises: [
      {
        id: 8601,
        topic: 'Parecer de Auditoria',
        question: 'Conforme a Unidade VI, qual é o papel dos três parágrafos básicos de um Parecer de Auditoria?',
        options: [
          { id: 'f6-q1-a', letter: 'A', text: 'Identificar demonstrações/responsabilidades, descrever a extensão dos trabalhos e expressar a opinião sobre as demonstrações.' },
          { id: 'f6-q1-b', letter: 'B', text: 'Apenas listar os nomes dos funcionários da fábrica.' },
          { id: 'f6-q1-c', letter: 'C', text: 'Substituir o Balanço Patrimonial e a DRE.' },
          { id: 'f6-q1-d', letter: 'D', text: 'Definir o preço de venda dos produtos.' },
        ],
        correctOptionId: 'f6-q1-a',
        explanation: 'O parecer identifica demonstrações/responsabilidades, relata a extensão da auditoria e emite a opinião independente.',
        confusionDiagnosis: 'Achar que o auditor elabora a contabilidade — quem elabora é a administração; o auditor opina.',
      },
    ],
  },
};
