/**
 * MEDUSA — EDUCAÇÃO / FIXTURES MULTI-TRILHA
 * ==============================================================================
 * REGRA DE AUDITORIA E TRANSPARÊNCIA:
 * Os dados abaixo são FIXTURES pré-definidas para as 3 trilhas oficiais do
 * Learning OS: Faculdade, Inglês e Vestibular.
 *
 * Taxonomia Estrita de Dados:
 * - FIXTURE: Metadados, currículos de módulos, 5 questões por trilha, diagnósticos
 *   e próxima data de revisão nominal.
 * - LOCAL STATE / DERIVED: Scores, anotações e respostas são computados em memória
 *   React durante a sessão ativa.
 * - NÃO IMPLEMENTADO: Persistência em banco de dados Supabase e processamento de
 *   voz real em backend (Whisper / TTS).
 * ==============================================================================
 */

import { StudyTrack, TrackDefinition, TrackModuleItem } from './types';
import { ENEM_EXPANSION_MODULES } from './lessons/enemExpansionLessons';
import { cartographyModule } from './lessons/cartographyLesson';

// Conteúdo real de Administração da Produção e Operações (6 PDFs reais — Profa. Giovana Gavioli / Cruzeiro do Sul Virtual)
const FACULDADE_ADM_PROD_MODULES: TrackModuleItem[] = [
  { id: 'fac-mod-1', code: 'ADM-PROD-U1', title: 'Unidade I · Evolução da Produção (Artesão → Massa → Enxuta)', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
  { id: 'fac-mod-2', code: 'ADM-PROD-U2', title: 'Unidade II · Processo Produtivo, Os 4 Vs e Objetivos de Desempenho', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 24 pág.', duration: '35 min' },
  { id: 'fac-mod-3', code: 'ADM-PROD-U3', title: 'Unidade III · Projetos Produtivos, Tipos de Layout e Localização', status: 'in_progress', score: 'Pendente', date: 'PDF Real · 22 pág.', duration: '35 min' },
  { id: 'fac-mod-4', code: 'ADM-PROD-U4', title: 'Unidade IV · PPCP I: Demanda, Árvore do Produto e Cálculo do MRP', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 24 pág.', duration: '35 min' },
  { id: 'fac-mod-5', code: 'ADM-PROD-U5', title: 'Unidade V · PPCP II: Setup, Capacidade, Gargalos, PERT-CPM e OPT', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 22 pág.', duration: '35 min' },
  { id: 'fac-mod-6', code: 'ADM-PROD-U6', title: 'Unidade VI · Qualidade, Tecnologia (CNC/Robótica), P+L e PNRS', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 24 pág.', duration: '35 min' },
];

// Psicologia do Trabalho (6 PDFs reais — Profa. Dra. Gisele L. Fernandes / Cruzeiro do Sul Virtual)
const FACULDADE_ADM_PSIC_MODULES: TrackModuleItem[] = [
  { id: 'psic-mod-1', code: 'ADM-PSIC-U1', title: 'Unidade I · Da Psicologia Industrial à Psicologia do Trabalho (Hawthorne/Trist)', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
  { id: 'psic-mod-2', code: 'ADM-PSIC-U2', title: 'Unidade II · Motivação, Ciclo Motivacional (Lewin) e Frustração', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 26 pág.', duration: '30 min' },
  { id: 'psic-mod-3', code: 'ADM-PSIC-U3', title: 'Unidade III · Teorias da Motivação: Maslow, Herzberg e Equidade', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
  { id: 'psic-mod-4', code: 'ADM-PSIC-U4', title: 'Unidade IV · Liderança: Traços, Grid Gerencial, Situacional e Transformacional', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
  { id: 'psic-mod-5', code: 'ADM-PSIC-U5', title: 'Unidade V · Psicodinâmica do Trabalho (Dejours) e Estresse Organizacional', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
  { id: 'psic-mod-6', code: 'ADM-PSIC-U6', title: 'Unidade VI · Cultura, Endomarketing, Clima e Pesquisa de Clima', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
];

// Gestão da Demanda e dos Estoques (6 PDFs reais — Prof. Ms. José Joaquim do Nascimento / Cruzeiro do Sul Virtual)
const FACULDADE_ADM_DEMANDA_MODULES: TrackModuleItem[] = [
  { id: 'dem-mod-1', code: 'ADM-DEM-U1', title: 'Unidade I · A Gestão do Estoque nas Empresas, CMV e Giro', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 28 pág.', duration: '30 min' },
  { id: 'dem-mod-2', code: 'ADM-DEM-U2', title: 'Unidade II · Custos de Manutenção, Carregamento (Cc) e Custo Total', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 28 pág.', duration: '35 min' },
  { id: 'dem-mod-3', code: 'ADM-DEM-U3', title: 'Unidade III · Previsão de Demanda, Suavização Exponencial e Erros', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 28 pág.', duration: '35 min' },
  { id: 'dem-mod-4', code: 'ADM-DEM-U4', title: 'Unidade IV · Ponto de Pedido (PP), Estoque Mínimo, MRP e LEC', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 27 pág.', duration: '35 min' },
  { id: 'dem-mod-5', code: 'ADM-DEM-U5', title: 'Unidade V · Inventário Físico, Inventário Rotativo e Acuracidade', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 23 pág.', duration: '30 min' },
  { id: 'dem-mod-6', code: 'ADM-DEM-U6', title: 'Unidade VI · Avaliação de Estoques: PEPS, UEPS, Custo Médio e Lucro', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 24 pág.', duration: '35 min' },
];

// Estrutura das Demonstrações Financeiras (6 PDFs reais — Prof. Wellington Rodrigues & Prof. João Luiz / Cruzeiro do Sul Virtual)
const FACULDADE_ADM_FIN_MODULES: TrackModuleItem[] = [
  { id: 'fin-mod-1', code: 'ADM-FIN-U1', title: 'Unidade I · Contabilidade: Usuários, Partidas Dobradas e Contas', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
  { id: 'fin-mod-2', code: 'ADM-FIN-U2', title: 'Unidade II · Balanço Patrimonial (Imobilizado/Intangível) e DRE', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 26 pág.', duration: '35 min' },
  { id: 'fin-mod-3', code: 'ADM-FIN-U3', title: 'Unidade III · DRA (Resultados Abrangentes) e DFC (Fluxos de Caixa)', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 24 pág.', duration: '35 min' },
  { id: 'fin-mod-4', code: 'ADM-FIN-U4', title: 'Unidade IV · DMPL (Mutações do PL) e DVA (Valor Adicionado)', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 26 pág.', duration: '35 min' },
  { id: 'fin-mod-5', code: 'ADM-FIN-U5', title: 'Unidade V · DOAR (Origens e Aplicações) e Capital Circulante Líquido', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 20 pág.', duration: '30 min' },
  { id: 'fin-mod-6', code: 'ADM-FIN-U6', title: 'Unidade VI · DFC/DVA na Prática, Notas Explicativas e Pareceres', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 22 pág.', duration: '35 min' },
];

// Temas Transversais (4 PDFs reais — Cruzeiro do Sul Virtual 2026/2)
const FACULDADE_ADM_TRANSV_MODULES: TrackModuleItem[] = [
  { id: 'transv-mod-1', code: 'ADM-TRV-U1', title: 'Unidade I · Direitos Humanos, DUDH, Diversidade e Proteção Legal', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 39 pág.', duration: '25 min' },
  { id: 'transv-mod-2', code: 'ADM-TRV-U2', title: 'Unidade II · História e Cultura Afro-Brasileira e Africana', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 50 pág.', duration: '25 min' },
  { id: 'transv-mod-3', code: 'ADM-TRV-U3', title: 'Unidade III · Questão Ambiental, Sustentabilidade, IBAMA e ISO', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 35 pág.', duration: '25 min' },
  { id: 'transv-mod-4', code: 'ADM-TRV-U4', title: 'Unidade IV · Prevenção ao Uso e Dependência de Álcool e Drogas', status: 'in_progress', score: 'Disponível', date: 'PDF Real · 38 pág.', duration: '25 min' },
];

export const TRACK_DEFINITIONS: Record<StudyTrack, TrackDefinition> = {
  faculdade: {
    id: 'faculdade',
    name: 'Faculdade',
    tagline: 'Administração (3º Semestre) · Cruzeiro do Sul Virtual',
    domainLabel: 'Ensino Superior · Bacharelado em Administração',
    accentColor: '#71DBD2',
    lesson: {
      track: 'faculdade',
      trackLabel: 'Faculdade',
      discipline: 'Administração da Produção',
      topic: 'PCP, Capacidade Produtiva, Gargalos e Takt Time',
      sessionObjective: 'Dominar o cálculo de capacidade efetiva, identificação de gargalos operacionais, Takt Time e lógica de programação no PCP/MRP.',
      estimatedDuration: '35 min',
      actualDurationSeconds: 2100,
      module: 'Administração da Produção e Operações · Unidade III',
      nextTopic: 'Administração da Produção · Lean Manufacturing, Just-in-Time e Qualidade (PDCA/5S)',
      nextTopicDescription: 'Eliminação dos 7 desperdícios, produção puxada (Kanban), melhoria contínua e ferramentas de qualidade.',
    },
    summaryPoints: [
      {
        id: 'fac-sum-1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'Sistema Produtivo: Entrada → Transformação → Saída',
        text: 'Toda operação converte recursos transformados (materiais, informações, clientes) usando recursos de transformação (instalações e equipe) para gerar bens ou serviços com valor agregado.',
        icon: 'precision_manufacturing',
      },
      {
        id: 'fac-sum-2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Capacidade Produtiva e Gargalo',
        text: 'A capacidade real da operação inteira é limitada pela etapa mais lenta (gargalo). Aumentar velocidade fora do gargalo só cria estoque intermediário sem aumentar a entrega final.',
        icon: 'speed',
      },
      {
        id: 'fac-sum-3',
        timestamp: 900,
        formattedTime: '15:00',
        title: 'Takt Time vs. Tempo de Ciclo',
        text: 'Takt Time = Tempo Disponível ÷ Demanda. Para atender o cliente no prazo sem horas extras, o tempo de ciclo do gargalo precisa ser menor ou igual ao Takt Time.',
        icon: 'timelapse',
      },
      {
        id: 'fac-sum-4',
        timestamp: 1380,
        formattedTime: '23:00',
        title: 'PCP, MRP e Produção Empurrada vs. Puxada',
        text: 'O PCP decide o quê, quanto e quando produzir. O MRP explode a lista de materiais a partir do Plano Mestre (MPS), enquanto o sistema puxado (Kanban/JIT) só produz quando a demanda dispara.',
        icon: 'inventory_2',
      },
    ],
    exerciseQuestions: [
      {
        id: 1,
        topic: 'Capacidade Produtiva e Gargalos',
        question:
          'Uma linha de operações possui 3 etapas em sequência: Separação (4 min/un), Montagem (7 min/un) e Expedição (5 min/un). Se a empresa investir para reduzir a Separação de 4 para 2 min/un sem alterar a Montagem, o que acontece com a produção final da linha?',
        options: [
          {
            id: 'opt-fac-1a',
            letter: 'A',
            text: 'A produção final permanece igual, pois a Montagem (7 min/un) continua sendo o gargalo que limita todo o fluxo.',
          },
          {
            id: 'opt-fac-1b',
            letter: 'B',
            text: 'A produção final dobra imediatamente, pois a primeira etapa ficou duas vezes mais rápida.',
          },
          {
            id: 'opt-fac-1c',
            letter: 'C',
            text: 'A produção final aumenta proporcionalmente à média aritmética das três etapas.',
          },
          {
            id: 'opt-fac-1d',
            letter: 'D',
            text: 'A Expedição passa a ser o novo gargalo da linha.',
          },
        ],
        correctOptionId: 'opt-fac-1a',
        explanation:
          'Pela Teoria das Restrições, qualquer ganho fora do gargalo não aumenta a saída do sistema — apenas acumula estoque em processo (WIP) antes da etapa mais lenta (Montagem).',
        confusionDiagnosis:
          'Achar que otimizar qualquer etapa melhora o resultado global. Em operações em série, apenas reduzir o tempo do gargalo eleva a capacidade da linha.',
      },
      {
        id: 2,
        topic: 'Cálculo de Takt Time',
        question:
          'Um setor opera 420 minutos úteis por dia e precisa entregar 70 pedidos diários. Qual é o Takt Time da operação?',
        options: [
          {
            id: 'opt-fac-2a',
            letter: 'A',
            text: '5 minutos por pedido.',
          },
          {
            id: 'opt-fac-2b',
            letter: 'B',
            text: '6 minutos por pedido (420 ÷ 70).',
          },
          {
            id: 'opt-fac-2c',
            letter: 'C',
            text: '7 minutos por pedido.',
          },
          {
            id: 'opt-fac-2d',
            letter: 'D',
            text: '0,16 minutos por pedido.',
          },
        ],
        correctOptionId: 'opt-fac-2b',
        explanation:
          'Takt Time = Tempo Disponível ÷ Demanda = 420 min ÷ 70 pedidos = 6 min/pedido. Isso significa que precisa sair 1 pedido pronto a cada 6 minutos para cumprir o prazo.',
        confusionDiagnosis:
          'Inverter a fração (Demanda ÷ Tempo dá taxa de produção por minuto, não Takt Time).',
      },
      {
        id: 3,
        topic: 'Eficiência vs. Utilização',
        question:
          'Uma fábrica tem capacidade projetada de 1.000 peças/dia, capacidade efetiva (descontando manutenções programadas e setups) de 800 peças/dia e produção real de 720 peças/dia. Qual é a Eficiência da operação?',
        options: [
          {
            id: 'opt-fac-3a',
            letter: 'A',
            text: '90% (720 ÷ 800), pois a eficiência compara a produção real com a capacidade efetiva.',
          },
          {
            id: 'opt-fac-3b',
            letter: 'B',
            text: '72% (720 ÷ 1.000), pois sempre se divide pela capacidade projetada.',
          },
          {
            id: 'opt-fac-3c',
            letter: 'C',
            text: '80% (800 ÷ 1.000), comparando efetiva com projetada.',
          },
          {
            id: 'opt-fac-3d',
            letter: 'D',
            text: '111% (800 ÷ 720).',
          },
        ],
        correctOptionId: 'opt-fac-3a',
        explanation:
          'Eficiência = Produção Real ÷ Capacidade Efetiva = 720 ÷ 800 = 90%. Já 72% (720 ÷ 1.000) é o índice de Utilização.',
        confusionDiagnosis:
          'Confundir Utilização (Real ÷ Projetada) com Eficiência (Real ÷ Efetiva) — pegadinha clássica nas provas A1/A2 de Administração da Produção.',
      },
      {
        id: 4,
        topic: 'Sistema Empurrado (MRP) vs. Puxado (JIT)',
        question:
          'Qual é a principal diferença operacional entre um sistema de produção empurrado (Push) e um sistema puxado (Pull / Just-in-Time)?',
        options: [
          {
            id: 'opt-fac-4a',
            letter: 'A',
            text: 'No sistema empurrado, produz-se a partir de previsão de demanda e planos antecipados; no puxado, a produção só é disparada pelo consumo real da etapa seguinte ou do cliente.',
          },
          {
            id: 'opt-fac-4b',
            letter: 'B',
            text: 'O sistema puxado exige estoques maiores para nunca parar a fábrica.',
          },
          {
            id: 'opt-fac-4c',
            letter: 'C',
            text: 'O sistema empurrado só existe em empresas de serviços.',
          },
          {
            id: 'opt-fac-4d',
            letter: 'D',
            text: 'Não há diferença prática: ambos produzem apenas após o pagamento do cliente.',
          },
        ],
        correctOptionId: 'opt-fac-4a',
        explanation:
          'Sistemas empurrados (ex.: MRP tradicional) programam lotes com base em previsão e empurram o material adiante. Sistemas puxados (Kanban/JIT) reduzem estoques produzindo conforme o consumo real.',
        confusionDiagnosis:
          'Inverter Push e Pull. Pense no supermercado: a gôndola vazia "puxa" a reposição do estoque.',
      },
      {
        id: 5,
        topic: 'Objetivos de Desempenho de Operações (Slack)',
        question:
          'Segundo Nigel Slack, quais são os cinco objetivos de desempenho fundamentais de qualquer operação produtiva?',
        options: [
          {
            id: 'opt-fac-5a',
            letter: 'A',
            text: 'Qualidade, Velocidade, Confiabilidade, Flexibilidade e Custo.',
          },
          {
            id: 'opt-fac-5b',
            letter: 'B',
            text: 'Lucro, Marketing, RH, Estoque e Logística.',
          },
          {
            id: 'opt-fac-5c',
            letter: 'C',
            text: 'Preço, Praça, Produto, Promoção e Pessoas.',
          },
          {
            id: 'opt-fac-5d',
            letter: 'D',
            text: 'Planejamento, Organização, Direção, Controle e Auditoria.',
          },
        ],
        correctOptionId: 'opt-fac-5a',
        explanation:
          'Os 5 objetivos de desempenho de operações (Slack) são: Qualidade (fazer certo), Velocidade (fazer rápido), Confiabilidade (fazer no prazo), Flexibilidade (mudar quando necessário) e Custo (fazer barato).',
        confusionDiagnosis:
          'Misturar os 5 objetivos de operações com os 4Ps de Marketing ou funções administrativas de Fayol (PODC).',
      },
    ],
    modules: FACULDADE_ADM_PROD_MODULES,
    writtenLesson: {
      intro:
        'Administração da Produção e Operações é a engenharia de decisões que transforma insumos em entregas reais — seja numa fábrica como a Toppan/Inapel ou num setor administrativo/fiscal. Dominar capacidade, gargalos, Takt Time e PCP faz você enxergar onde uma empresa perde tempo e dinheiro na prática.',
      explanationModes: {
        essencial: {
          intro:
            'Toda operação tem um ritmo exigido pelo cliente (Takt Time) e uma etapa mais lenta que dita o limite real de entrega (Gargalo). Controlar isso é o coração do PCP.',
          conceptSummary:
            'Regra de Ouro da Produção: melhorar uma etapa que não é gargalo não aumenta a entrega final — apenas cria filas e estoque parado.',
          formulaDisplay: {
            raw: 'Takt Time = Tempo Disponível ÷ Demanda',
            label: 'Ritmo necessário para atender 100% da demanda no prazo',
            tokens: [
              { symbol: 'Takt Time', meaning: 'Intervalo máximo entre uma entrega e outra', visualTarget: 'force' },
              { symbol: 'Tempo Disponível', meaning: 'Minutos úteis reais do turno (sem pausas)', visualTarget: 'spring' },
              { symbol: 'Demanda', meaning: 'Quantidade exigida pelo cliente no período', visualTarget: 'displacement' },
            ],
          },
          keyTakeaway:
            'Eficiência compara Produção Real ÷ Capacidade Efetiva; Utilização compara Produção Real ÷ Capacidade Projetada.',
          depthNotes: [
            'Gargalo: a estação com maior tempo de ciclo limita toda a linha produtiva.',
            'Push vs. Pull: MRP empurra por previsão; Kanban/JIT puxa pelo consumo real.',
          ],
        },
        explicativo: {
          intro:
            'Toda operação tem um ritmo exigido pelo cliente (Takt Time) e uma etapa mais lenta que dita o limite real de entrega (Gargalo). Controlar isso é o coração do PCP.',
          conceptSummary:
            'Regra de Ouro da Produção: melhorar uma etapa que não é gargalo não aumenta a entrega final — apenas cria filas e estoque parado.',
          formulaDisplay: {
            raw: 'Takt Time = Tempo Disponível ÷ Demanda',
            label: 'Ritmo necessário para atender 100% da demanda no prazo',
            tokens: [],
          },
          keyTakeaway:
            'Eficiência compara Produção Real ÷ Capacidade Efetiva; Utilização compara Produção Real ÷ Capacidade Projetada.',
        },
        tecnico: {
          intro:
            'Toda operação tem um ritmo exigido pelo cliente (Takt Time) e uma etapa mais lenta que dita o limite real de entrega (Gargalo).',
          conceptSummary:
            'Eficiência = Real ÷ Efetiva | Utilização = Real ÷ Projetada | Capacidade = Tempo Disponível ÷ Ciclo do Gargalo.',
          formulaDisplay: {
            raw: 'Eficiência = Produção Real ÷ Capacidade Efetiva',
            label: 'Indicador central de desempenho operacional',
            tokens: [],
          },
          keyTakeaway:
            'Se o Tempo de Ciclo do gargalo superar o Takt Time, a operação acumula atrasos ou precisa de hora extra/rebalanceamento.',
        },
        aprofundado: {
          intro:
            'Toda operação tem um ritmo exigido pelo cliente (Takt Time) e uma etapa mais lenta que dita o limite real de entrega (Gargalo).',
          conceptSummary:
            'Teoria das Restrições (Goldratt): 1) Identificar o gargalo, 2) Explorar ao máximo, 3) Subordinar o resto da linha, 4) Elevar a capacidade, 5) Repetir.',
          formulaDisplay: {
            raw: 'Eficiência da Linha = Σ(Tempos de Ciclo) ÷ (Nº Estações × Ciclo Gargalo)',
            label: 'Balanceamento de Linha e Teoria das Restrições',
            tokens: [],
          },
          keyTakeaway:
            'Balancear a linha redistribui tarefas do gargalo para estações ociosas, aumentando a saída sem comprar novas máquinas.',
        },
      },
      blocks: [
        {
          id: 'fac-block-1',
          type: 'concept',
          title: 'Sistemas Produtivos e os 5 Objetivos de Desempenho',
          body: 'Toda organização funciona pelo modelo Entrada → Transformação → Saída. Para competir bem, a produção busca equilibrar os 5 objetivos de Slack: Qualidade (fazer certo), Velocidade (fazer rápido), Confiabilidade (entregar no prazo), Flexibilidade (adaptar-se a mudanças) e Custo (operar com eficiência econômica).',
        },
        {
          id: 'fac-block-2',
          type: 'formula',
          title: 'Takt Time, Utilização e Eficiência',
          formula: 'Takt Time = Tempo Disponível ÷ Demanda',
          formulaLabel: 'Eficiência = Real ÷ Efetiva  ·  Utilização = Real ÷ Projetada',
          body: 'O Takt Time define a batida do relógio do cliente. Já a Capacidade Projetada é o máximo teórico da máquina; a Capacidade Efetiva desconta paradas planejadas (setup, manutenção); e a Produção Real é o que saiu de fato sem defeito.',
        },
        {
          id: 'fac-block-3',
          type: 'example',
          title: 'Exemplo Prático de Prova (A1 / A2)',
          body: 'Se um setor tem 420 min úteis por dia e demanda de 70 pedidos, o Takt Time é 6 min/pedido. Se a etapa de Montagem leva 6,5 min/pedido, ela é o gargalo e só consegue entregar 64 pedidos (420 ÷ 6,5 = 64,6). Solução: redistribuir parte da Montagem para a etapa mais folgada ou reduzir setup.',
        },
        {
          id: 'fac-block-4',
          type: 'comparison',
          title: 'Produção Empurrada (Push / MRP) vs. Puxada (Pull / JIT)',
          body: 'No PCP, escolher entre empurrar ou puxar define seu nível de estoque e agilidade.',
          items: [
            { label: 'Empurrada (Push / MRP)', text: 'Baseada em previsão de demanda e Plano Mestre (MPS). Boa para itens estáveis, mas gera risco de excesso de estoque se a previsão errar.' },
            { label: 'Puxada (Pull / Kanban-JIT)', text: 'Só produz quando o cliente ou a etapa seguinte consome. Reduz desperdício e capital parado, mas exige fornecedores confiáveis.' },
          ],
        },
      ],
    },
    tutorGreeting:
      'Olá! Posso te ajudar com Administração da Produção, cálculos de capacidade, PCP, ou qualquer disciplina do seu curso na Cruzeiro do Sul.',
    voiceEmphasis: false,
    nextReviewSuggestion: 'Amanhã às 10:00',
    notices: [],
    disciplines: [
      {
        code: 'ADM-PROD',
        title: 'Administração da Produção',
        dateRange: 'Cruzeiro do Sul · 6 PDFs Reais (2026/2)',
        credits: 4,
        isActive: true,
        focusTopic: 'Evolução, 4 Vs, Layouts, PPCP/MRP, PERT-CPM/OPT e Qualidade/P+L',
        focusObjective: 'Dominar todas as 6 Unidades reais da Profa. Giovana Gavioli (Unidades I–VI), da produção enxuta ao MRP, PERT-CPM, OPT e Produção mais Limpa.',
        focusDuration: '35 min',
        content: FACULDADE_ADM_PROD_MODULES,
        notices: [],
        noticeDetails: [],
        materials: [
          { id: 'adm-mat-1', name: 'Administracao_Producao_Unidade_I_a_IV.pdf', kind: 'pdf', sizeLabel: '4 PDFs' },
          { id: 'adm-mat-2', name: 'Administracao_Producao_Unidade_V_e_VI.pdf', kind: 'pdf', sizeLabel: '2 PDFs' },
        ],
        deadlines: [
          { id: 'adm-dl-1', label: 'Liberação 3º Semestre (Mensalidade R$ 270)', date: '10/Jan' },
        ],
      },
      {
        code: 'ADM-PSIC',
        title: 'Psicologia do Trabalho',
        dateRange: 'Cruzeiro do Sul · 6 PDFs Reais (2026/2)',
        credits: 4,
        isActive: false,
        focusTopic: 'Motivação, Liderança, Psicodinâmica e Cultura Organizacional',
        focusObjective: 'Dominar as 6 Unidades reais da Profa. Dra. Gisele Fernandes: Hawthorne, Ciclo Motivacional, Maslow/Herzberg/Equidade, Grid Gerencial, Estresse e Clima.',
        focusDuration: '30 min',
        content: FACULDADE_ADM_PSIC_MODULES,
        notices: [],
        noticeDetails: [],
        materials: [
          { id: 'psic-mat-1', name: 'Psicologia_do_Trabalho_Unidade_I_a_VI.pdf', kind: 'pdf', sizeLabel: '6 PDFs' },
        ],
        deadlines: [{ id: 'psic-dl-1', label: 'Revisão de Férias (Unidades I–VI)', date: '24/Dez – 04/Jan' }],
      },
      {
        code: 'ADM-DEMANDA',
        title: 'Gestão da Demanda e Estoques',
        dateRange: 'Cruzeiro do Sul · 6 PDFs Reais (2026/2)',
        credits: 4,
        isActive: false,
        focusTopic: 'Custos de Estoque, Suavização Exponencial, Ponto de Pedido e PEPS/UEPS',
        focusObjective: 'Dominar as 6 Unidades reais do Prof. José Joaquim: CMV/Giro, Custo de Carregamento, Previsão de Demanda, PP/LEC, Inventário Rotativo e PEPS/UEPS/Custo Médio.',
        focusDuration: '35 min',
        content: FACULDADE_ADM_DEMANDA_MODULES,
        notices: [],
        noticeDetails: [],
        materials: [
          { id: 'dem-mat-1', name: 'Gestao_da_Demanda_e_dos_Estoques_Unidade_I_a_VI.pdf', kind: 'pdf', sizeLabel: '6 PDFs' },
        ],
        deadlines: [{ id: 'dem-dl-1', label: 'Revisão de Férias (Unidades I–VI)', date: '24/Dez – 04/Jan' }],
      },
      {
        code: 'ADM-FIN',
        title: 'Demonstrações Financeiras',
        dateRange: 'Cruzeiro do Sul · 6 PDFs Reais (2026/2)',
        credits: 4,
        isActive: false,
        focusTopic: 'BP, DRE, DRA, DFC, DMPL, DVA, DOAR, Notas Explicativas e Pareceres',
        focusObjective: 'Dominar as 6 Unidades reais dos Profs. Wellington Rodrigues e João Luiz: partidas dobradas, Balanço/DRE, DRA/DFC, DMPL/DVA, DOAR/CCL e Auditoria.',
        focusDuration: '35 min',
        content: FACULDADE_ADM_FIN_MODULES,
        notices: [],
        noticeDetails: [],
        materials: [
          { id: 'fin-mat-1', name: 'Estrutura_Demonstracoes_Financeiras_Unidade_I_a_VI.pdf', kind: 'pdf', sizeLabel: '6 PDFs' },
        ],
        deadlines: [{ id: 'fin-dl-1', label: 'Revisão de Férias (Unidades I–VI)', date: '24/Dez – 04/Jan' }],
      },
      {
        code: 'ADM-TRANSV',
        title: 'Temas Transversais',
        dateRange: 'Cruzeiro do Sul · 4 PDFs Reais (2026/2)',
        credits: 2,
        isActive: false,
        focusTopic: 'Direitos Humanos, Cultura Afro-Brasileira, Sustentabilidade e Prevenção',
        focusObjective: 'Revisar os 4 PDFs oficiais de Temas Transversais (DUDH, Cultura Afro-Brasileira, IBAMA/CONAMA/ISO e Prevenção às Dependências).',
        focusDuration: '25 min',
        content: FACULDADE_ADM_TRANSV_MODULES,
        notices: [],
        noticeDetails: [],
        materials: [
          { id: 'trv-mat-1', name: 'Temas_Transversais_Unidade_I_a_IV.pdf', kind: 'pdf', sizeLabel: '4 PDFs' },
        ],
        deadlines: [{ id: 'trv-dl-1', label: 'Conteúdo Completo (Unidades I–IV)', date: '2026/2' }],
      },
    ],
  },

  ingles: {
    id: 'ingles',
    name: 'Inglês',
    tagline: 'Foco Profundo A2 & B1 · 10 Unidades Progressivas (Cambridge EGP & CEFR)',
    domainLabel: 'Idioma Global · Trilha Completa A2 → B1',
    accentColor: '#D0EAA3',
    lesson: {
      track: 'ingles',
      trackLabel: 'Inglês B1',
      discipline: 'Inglês · B1 (Unidade 1/5)',
      topic: 'Present Perfect vs. Past Simple: O Divisor de Águas do B1 (for, since, already, yet)',
      sessionObjective: 'Entender de uma vez por todas quando usar "I have done" vs. "I did" usando a regra simples do tempo aberto vs. fechado.',
      estimatedDuration: '35 min',
      actualDurationSeconds: 2100,
      module: 'B1 Core · Unidade 1/5',
      nextTopic: 'Inglês B1 · Perguntas Indiretas Polidas & Conversa Natural no Trabalho',
      nextTopicDescription: 'Fórmulas de polidez para pedidos indiretos ("Would you mind...", "Could you tell me..."), pedidos de esclarecimento e entonação natural.',
    },
    summaryPoints: [
      {
        id: 'ing-sum-1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Natural Turn-Taking in Conversations',
        text: 'Em conversas cotidianas em inglês, evite silêncios longos usando marcadores naturais de fala (e.g., "Well...", "Actually...", "To be honest...") enquanto formula sua resposta.',
        icon: 'record_voice_over',
      },
      {
        id: 'ing-sum-2',
        timestamp: 360,
        formattedTime: '06:00',
        title: 'Common Phrasal Verbs in Daily Talk',
        text: 'Expressões como "catch up", "run into", "figure out" e "call off" são essenciais para soar natural sem tradução palavra por palavra do português.',
        icon: 'chat',
      },
      {
        id: 'ing-sum-3',
        timestamp: 720,
        formattedTime: '12:00',
        title: 'Connected Speech & Word Reductions',
        text: 'Nativos conectam consoantes finais a vogais iniciais ("pick it up" soa como "pi-ki-tup") e reduzem preposições como "to" (/tə/) e "for" (/fər/).',
        icon: 'graphic_eq',
      },
      {
        id: 'ing-sum-4',
        timestamp: 1100,
        formattedTime: '18:20',
        title: 'Polite Inquiries and Softening',
        text: 'Suavizar declarações com "I was wondering if...", "Could you possibly..." em vez de comandos diretos ("Give me...") melhora a aceitação social e a naturalidade.',
        icon: 'sentiment_satisfied',
      },
    ],
    exerciseQuestions: [
      {
        id: 1,
        topic: 'Listening Comprehension & Context',
        question:
          'Você ouve a seguinte fala em um diálogo casual: "Hey Sarah, I completely lost track of time! Are you still up for catching that film tonight?" O que o falante está comunicando?',
        options: [
          {
            id: 'opt-ing-1a',
            letter: 'A',
            text: 'Ele perdeu o relógio e quer saber se o cinema ainda existe.',
          },
          {
            id: 'opt-ing-1b',
            letter: 'B',
            text: 'Ele se atrasou ou perdeu a noção das horas, mas ainda quer saber se Sarah tem interesse em ir ao cinema juntos.',
          },
          {
            id: 'opt-ing-1c',
            letter: 'C',
            text: 'Ele está cancelando o encontro porque o filme já terminou.',
          },
          {
            id: 'opt-ing-1d',
            letter: 'D',
            text: 'Ele está pedindo para Sarah comprar os ingressos pela internet.',
          },
        ],
        correctOptionId: 'opt-ing-1b',
        explanation:
          '"Lost track of time" é uma expressão idiomática muito comum que significa "perder a noção da hora". "To be up for something" significa estar disposto ou animado para fazer algo.',
        confusionDiagnosis:
          'Traduzir "track of time" literalmente como "trilha de tempo" ou achar que "catch a film" significa segurar algo físico, perdendo o sentido de ver um filme.',
      },
      {
        id: 2,
        topic: 'Situational Polite Response',
        question:
          'Um colega de trabalho lhe faz uma solicitação durante um dia atarefado: "Could you possibly look over this report before the two o\'clock meeting?" Qual é a resposta mais adequada e natural em um contexto profissional B1?',
        options: [
          {
            id: 'opt-ing-2a',
            letter: 'A',
            text: '"I am busy now, do it yourself."',
          },
          {
            id: 'opt-ing-2b',
            letter: 'B',
            text: '"Sure, I\'d be happy to. Just give me twenty minutes to wrap up what I\'m working on."',
          },
          {
            id: 'opt-ing-2c',
            letter: 'C',
            text: '"Yes, I look over report yesterday already."',
          },
          {
            id: 'opt-ing-2d',
            letter: 'D',
            text: '"No, because meetings are useless in my opinion."',
          },
        ],
        correctOptionId: 'opt-ing-2b',
        explanation:
          'A alternativa B usa estrutura polida e comum no ambiente corporativo internacional ("Sure, I\'d be happy to... Just give me... to wrap up..."), mantendo cordialidade e clareza de prazo.',
        confusionDiagnosis:
          'Usar respostas excessivamente rudes ou frases com gramática truncada ("I look over report yesterday").',
      },
      {
        id: 3,
        topic: 'Phrasal Verbs in Real Context',
        question:
          'Complete a lacuna na frase: "We spent two hours discussing the budget issue, but we still haven\'t _______ a feasible solution." Qual phrasal verb preenche a frase corretamente?',
        options: [
          {
            id: 'opt-ing-3a',
            letter: 'A',
            text: 'come up with (elaborar / propor)',
          },
          {
            id: 'opt-ing-3b',
            letter: 'B',
            text: 'run out of (ficar sem mantimentos)',
          },
          {
            id: 'opt-ing-3c',
            letter: 'C',
            text: 'give up on (desistir de)',
          },
          {
            id: 'opt-ing-3d',
            letter: 'D',
            text: 'look down on (menosprezar alguém)',
          },
        ],
        correctOptionId: 'opt-ing-3a',
        explanation:
          '"To come up with a solution/idea" significa propor, criar ou alcançar uma solução mentalmente. É a regência exata para problemas e ideias.',
        confusionDiagnosis:
          'Confundir phrasal verbs de três palavras com partículas parecidas (come up with vs. run out of).',
      },
      {
        id: 4,
        topic: 'Indirect Questions Structure',
        question:
          'Como transformar a pergunta direta "What time does the presentation start?" em uma pergunta indireta formal e polida?',
        options: [
          {
            id: 'opt-ing-4a',
            letter: 'A',
            text: '"Could you tell me what time does the presentation start?"',
          },
          {
            id: 'opt-ing-4b',
            letter: 'B',
            text: '"Could you tell me what time the presentation starts?"',
          },
          {
            id: 'opt-ing-4c',
            letter: 'C',
            text: '"Tell me what time is the start of presentation?"',
          },
          {
            id: 'opt-ing-4d',
            letter: 'D',
            text: '"What time presentation is starting, please tell?"',
          },
        ],
        correctOptionId: 'opt-ing-4b',
        explanation:
          'Em perguntas indiretas ("Could you tell me..."), a oração subordinada perde a inversão interrogativa e o auxiliar "does": o verbo volta para a ordem afirmativa direta ("the presentation starts").',
        confusionDiagnosis:
          'Manter o auxiliar interrogativo "does" dentro da pergunta indireta (erro comum: "Could you tell me what time does...").',
      },
      {
        id: 5,
        topic: 'Spoken Fluency & Clarification',
        question:
          'Durante uma conversa em inglês com ruído ambiente, você não compreendeu o último ponto mencionado. Qual frase expressa pedido de esclarecimento com cortesia e naturalidade?',
        options: [
          {
            id: 'opt-ing-5a',
            letter: 'A',
            text: '"What? Speak louder!"',
          },
          {
            id: 'opt-ing-5b',
            letter: 'B',
            text: '"I didn\'t quite catch that last point, would you mind repeating it?"',
          },
          {
            id: 'opt-ing-5c',
            letter: 'C',
            text: '"Your voice is bad, say again."',
          },
          {
            id: 'opt-ing-5d',
            letter: 'D',
            text: '"I do not understand anything you talked."',
          },
        ],
        correctOptionId: 'opt-ing-5b',
        explanation:
          '"I didn\'t quite catch that" é a forma mais natural e idiomática de expressar que não conseguiu ouvir ou compreender algo, seguida por "would you mind repeating it?" que denota alto grau de cortesia.',
        confusionDiagnosis:
          'Usar "What?" ou transferir a culpa para o interlocutor ("say again"), o que pode soar agressivo em conversas em inglês.',
      },
    ],
    modules: [
      {
        id: 'eng-mod-1',
        code: 'A2 · 1/5',
        title: 'A2 · Presente Simples vs. Contínuo (Rotina, Trabalho e Agora)',
        status: 'completed',
        score: 'Base A2',
        date: 'Cambridge EGP · CEFR A2',
        duration: '25 min',
        lessons: [
          { id: 'eng-mod-1-l1', title: 'Rotina fixa vs. o que acontece agora', status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-1-l2', title: 'Verbos de estado (know, need, want)', status: 'current', durationMinutes: 10 },
        ],
      },
      {
        id: 'eng-mod-2',
        code: 'A2 · 2/5',
        title: 'A2 · Passado Simples vs. Contínuo (Contando Histórias)',
        status: 'completed',
        score: 'Base A2',
        date: 'Cambridge EGP · CEFR A2',
        duration: '30 min',
        lessons: [
          { id: 'eng-mod-2-l1', title: 'Cenário ao fundo (was/were -ing) + interrupção', status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-2-l2', title: 'While vs. When & perguntas com Did', status: 'current', durationMinutes: 15 },
        ],
      },
      {
        id: 'eng-mod-3',
        code: 'A2 · 3/5',
        title: 'A2 · Futuro na Prática (going to / will / agenda) + used to',
        status: 'completed',
        score: 'Base A2',
        date: 'Cambridge EGP · CEFR A2',
        duration: '25 min',
        lessons: [
          { id: 'eng-mod-3-l1', title: 'Decisão na hora (will) vs. plano (going to)', status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-3-l2', title: 'Hábitos antigos com used to', status: 'current', durationMinutes: 10 },
        ],
      },
      {
        id: 'eng-mod-4',
        code: 'A2 · 4/5',
        title: 'A2 · Comparativos, Superlativos & Quantidades (much/many/enough)',
        status: 'completed',
        score: 'Base A2',
        date: 'Cambridge EGP · CEFR A2',
        duration: '25 min',
        lessons: [
          { id: 'eng-mod-4-l1', title: 'Comparando preços, rotas e opções', status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-4-l2', title: 'Much, Many, A lot of, Too e Enough', status: 'current', durationMinutes: 10 },
        ],
      },
      {
        id: 'eng-mod-5',
        code: 'A2 · 5/5',
        title: 'A2 · Modais (must/have to/should) & Condicionais Zero e 1ª',
        status: 'completed',
        score: 'Fechamento A2',
        date: 'Cambridge EGP · Ponte A2→B1',
        duration: '30 min',
        lessons: [
          { id: 'eng-mod-5-l1', title: "Mustn't (proibido) vs. Don't have to (opcional)", status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-5-l2', title: 'Zero & First Conditional com If e Unless', status: 'current', durationMinutes: 15 },
        ],
      },
      {
        id: 'eng-mod-6',
        code: 'B1 · 1/5',
        title: 'B1 · Present Perfect vs. Past Simple (for, since, already, yet)',
        status: 'in_progress',
        score: 'Núcleo B1',
        date: 'Cambridge EGP · CEFR B1 Core',
        duration: '35 min',
        lessons: [
          { id: 'eng-mod-6-l1', title: 'Tempo fechado vs. ponte com o presente', status: 'current', durationMinutes: 20 },
          { id: 'eng-mod-6-l2', title: 'For, Since, Just, Already e Yet', status: 'current', durationMinutes: 15 },
        ],
      },
      {
        id: 'eng-mod-7',
        code: 'B1 · 2/5',
        title: 'B1 · Perguntas Indiretas Polidas & Conversa Natural no Trabalho',
        status: 'in_progress',
        score: 'Disponível',
        date: 'Cambridge EGP · B1 Criterial',
        duration: '30 min',
        lessons: [
          { id: 'eng-mod-7-l1', title: 'Could you tell me...? sem inverter o verbo', status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-7-l2', title: 'Expressões naturais de esclarecimento e polidez', status: 'current', durationMinutes: 15 },
        ],
      },
      {
        id: 'eng-mod-8',
        code: 'B1 · 3/5',
        title: 'B1 · Conectando Ideias (who/which/where) & Verbos (-ing vs. to)',
        status: 'in_progress',
        score: 'Disponível',
        date: 'Cambridge EGP · CEFR B1',
        duration: '30 min',
        lessons: [
          { id: 'eng-mod-8-l1', title: 'Relative Clauses sem frases picadas', status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-8-l2', title: 'Stop/Remember/Suggest + -ing vs. to', status: 'current', durationMinutes: 15 },
        ],
      },
      {
        id: 'eng-mod-9',
        code: 'B1 · 4/5',
        title: 'B1 · Hipóteses (2ª Condicional), Say vs. Tell & Voz Passiva',
        status: 'in_progress',
        score: 'Disponível',
        date: 'Cambridge EGP · CEFR B1',
        duration: '35 min',
        lessons: [
          { id: 'eng-mod-9-l1', title: 'Second Conditional & relatos com say/tell', status: 'current', durationMinutes: 20 },
          { id: 'eng-mod-9-l2', title: 'Voz passiva em notícias e relatórios', status: 'current', durationMinutes: 15 },
        ],
      },
      {
        id: 'eng-mod-10',
        code: 'B1 · 5/5',
        title: "B1 · Deduções (must/might/can't have) & Conectivos (although/despite)",
        status: 'in_progress',
        score: 'Meta B1',
        date: 'Cambridge EGP · B1 Mastery',
        duration: '35 min',
        lessons: [
          { id: 'eng-mod-10-l1', title: 'Deduções lógicas sobre o passado', status: 'current', durationMinutes: 15 },
          { id: 'eng-mod-10-l2', title: 'Although vs. Despite vs. However', status: 'current', durationMinutes: 20 },
        ],
      },
    ],
    completedLessonsHistory: [
      { id: 'hist-1', title: 'Small talk & marcadores de conversa', moduleTitle: 'B1 Spoken Interaction', completedAt: 'Ontem às 18:40', durationMinutes: 30 },
      { id: 'hist-2', title: 'Lugares do dia a dia & preposições', moduleTitle: 'A2 Routine & Past Simple', completedAt: '10/Set', durationMinutes: 25 },
      { id: 'hist-3', title: 'Passado simples: verbos irregulares comuns', moduleTitle: 'A2 Routine & Past Simple', completedAt: '09/Set', durationMinutes: 30 },
      { id: 'hist-4', title: 'Revisão A1 & checkpoint de fluência', moduleTitle: 'A1 Fundamentals', completedAt: '05/Set', durationMinutes: 20 },
    ],
    writtenLesson: {
      intro:
        'Falar inglês naturalmente não é só saber gramática — é saber conduzir uma conversa: preencher silêncios, usar expressões idiomáticas do dia a dia e entender a fala conectada dos nativos. Esta aula cobre exatamente essas três camadas, na ordem em que elas aparecem numa conversa real.',
      explanationModes: {
        essencial: {
          intro: 'Em vez de traduzir mentalmente palavra por palavra, use expressões prontas de conexão como "Well..." e "Actually..." para falar com mais fluidez sem travar.',
          conceptSummary: 'Fluência Prática: marcadores curtos compram tempo para pensar e conectam frases de maneira natural.',
          keyTakeaway: 'Nenhum nativo fala em frases perfeitamente isoladas: eles conectam o final de uma palavra com o começo da outra.',
          depthNotes: ['Dica auditiva: ouça como "pick it up" soa como uma palavra só: "pi-ki-tup".'],
        },
        explicativo: {
          intro: 'A conversa em inglês depende de turn-taking: sinais que indicam quando você está ouvindo, quando está pensando e quando quer a vez de falar.',
          conceptSummary: 'Marcadores de Discurso & Phrasal Verbs: combinam significado idiomático e polidez comunicativa.',
          keyTakeaway: 'A suavização ("Could you please..." vs "Give me...") define o tom da relação interpessoal.',
          depthNotes: ['Phrasal verbs: "catch up", "call off", "run into" não podem ser traduzidos ao pé da letra.'],
        },
        tecnico: {
          intro: 'Análise fonética da fala conectada (Connected Speech): elisão, assimilação consonantal e redução de vogais fracas ao schwa (/ə/).',
          conceptSummary: 'Fonologia Aplicada: preposições átonas sofrem enfraquecimento rítmico ("to" vira /tə/, "for" vira /fər/).',
          keyTakeaway: 'O inglês é uma língua de ritmo acentual (stress-timed), enquanto o português é de ritmo silábico (syllable-timed).',
          depthNotes: ['Stress-timing: a distância temporal entre sílabas tônicas é constante, forçando a compressão das átonas.'],
        },
        aprofundado: {
          intro: 'Pragmática linguística e sociolinguística: registro informal, atenuadores epistêmicos (hedging) e adequação contextual em ambientes globais.',
          conceptSummary: 'Competência Pragmática: o domínio de marcadores modais e entonação ascendente/descendente para negociação de significado.',
          keyTakeaway: 'A fluência avançada (C1/C2) reside na habilidade de gerenciar a polidez negativa e evitar a imposição direta.',
          depthNotes: ['Hedging: uso de "I was wondering if...", "It seems like..." para mitigar riscos de conflito na comunicação corporativa.'],
        },
      },
      blocks: [
        {
          id: 'ing-block-1',
          type: 'concept',
          title: 'Natural Turn-Taking in Conversations',
          body: 'Em conversas cotidianas, silêncios longos soam estranhos enquanto você formula uma resposta. Nativos preenchem esse espaço com marcadores naturais de fala — "Well...", "Actually...", "To be honest..." — que sinalizam "estou pensando", sem quebrar o ritmo da troca.',
        },
        {
          id: 'ing-block-2',
          type: 'example',
          title: 'Phrasal Verbs do dia a dia',
          body: 'Expressões como "catch up" (colocar o papo em dia), "run into" (encontrar por acaso) e "call off" (cancelar) aparecem o tempo todo na fala informal. Traduzir palavra por palavra do português não funciona aqui — o significado é do conjunto, não das partes.',
        },
        {
          id: 'ing-block-3',
          type: 'concept',
          title: 'Connected Speech & Word Reductions',
          body: 'Nativos conectam a consoante final de uma palavra à vogal inicial da próxima — "pick it up" soa como "pi-ki-tup". Preposições curtas também reduzem: "to" vira /tə/, "for" vira /fər/. É por isso que o inglês falado soa "mais rápido" do que o inglês escrito sugere.',
        },
        {
          id: 'ing-block-4',
          type: 'comparison',
          title: 'Pedido direto vs. pedido suavizado',
          body: 'A mesma solicitação muda completamente de tom dependendo da estrutura escolhida — e isso importa socialmente, não só gramaticalmente.',
          items: [
            { label: 'Direto (comando)', text: '"Give me the report." — soa como uma ordem, raramente apropriado entre colegas.' },
            { label: 'Suavizado (pedido)', text: '"I was wondering if you could send me the report?" — a mesma solicitação, com muito mais aceitação social.' },
          ],
        },
        {
          id: 'ing-block-5',
          type: 'application',
          title: 'Juntando tudo numa resposta real',
          body: 'Uma resposta natural combina as três camadas: um marcador de abertura, o phrasal verb certo, e a pronúncia conectada. "Well, I totally lost track of time — are you still up for catching that film tonight?" soa natural porque usa as três ao mesmo tempo, não porque é gramaticalmente "correta".',
        },
      ],
    },
    tutorGreeting:
      'Olá! Sou seu parceiro de conversação e treinador de idioma. Posso ajudar você a praticar respostas, tirar dúvidas de vocabulário ou exercitar pronúncia e conversação oral.',
    voiceEmphasis: true,
    nextReviewSuggestion: 'Amanhã às 08:30',
    masteryDomains: [
      { id: 'ing-mastery-speaking', label: 'Speaking', percent: 62 },
      { id: 'ing-mastery-listening', label: 'Listening', percent: 74 },
      { id: 'ing-mastery-reading', label: 'Reading', percent: 81 },
      { id: 'ing-mastery-writing', label: 'Writing', percent: 55 },
    ],
    vocabulary: [
      {
        id: 'ing-voc-1',
        term: 'come up with',
        translation: 'propor, elaborar (uma ideia ou solução)',
        example: 'We need to come up with a plan before Friday.',
      },
      {
        id: 'ing-voc-2',
        term: 'run into',
        translation: 'encontrar alguém por acaso',
        example: 'I ran into my old teacher at the supermarket.',
      },
      {
        id: 'ing-voc-3',
        term: 'catch up',
        translation: 'colocar o papo em dia / recuperar o atraso',
        example: 'Let\'s catch up over coffee this weekend.',
      },
      {
        id: 'ing-voc-4',
        term: 'I was wondering if...',
        translation: 'fórmula educada para um pedido indireto',
        example: 'I was wondering if you could help me with this report.',
      },
      {
        id: 'ing-voc-5',
        term: 'I didn\'t quite catch that',
        translation: 'pedido educado de repetição/esclarecimento',
        example: 'Sorry, I didn\'t quite catch that — could you repeat it?',
      },
      {
        id: 'ing-voc-6',
        term: 'to wrap up',
        translation: 'finalizar, encerrar algo',
        example: 'Give me ten minutes to wrap up this email.',
      },
    ],
    // Expandido (Refinamento Visual §7.4) de 2 para 6 itens, cobrindo tipos pedagógicos
    // diferentes sobre o MESMO tema da aula (turn-taking, phrasal verbs, pedidos educados,
    // connected speech já estabelecidos em `summaryPoints`) — não conteúdo novo desconectado só
    // para aumentar a contagem. A arquitetura (`VoiceExerciseView.tsx`) já era genérica sobre
    // `prompts.length`; o limite de 2 era só o tamanho desta lista.
    voicePrompts: [
      {
        id: 'ing-voice-1',
        type: 'repeticao',
        instruction: 'Leia a frase em voz alta, com atenção à entonação natural.',
        targetPhrase: 'I was wondering if you could tell me what time the meeting starts.',
        simulatedTranscript: '"I was wondering if you could tell me what time the meeting starts."',
        feedback: 'Boa pronúncia. A entonação ficou natural, como em uma conversa real.',
      },
      {
        id: 'ing-voice-2',
        type: 'resposta_curta',
        instruction: 'Agora pratique um pedido de esclarecimento educado.',
        targetPhrase: 'Sorry, I didn\'t quite catch that. Could you say it again?',
        simulatedTranscript: '"Sorry, I didn\'t quite catch that. Could you say it again?"',
        feedback: 'Você foi compreendido. Essa é exatamente a forma natural de pedir para repetir.',
      },
      {
        id: 'ing-voice-3',
        type: 'pergunta_resposta',
        instruction: 'Responda com uma frase completa: "What time do you usually catch up with friends during the week?"',
        targetPhrase: 'I usually catch up with friends on Friday evenings, after work.',
        simulatedTranscript: '"I usually catch up with friends on Friday evenings, after work."',
        feedback: 'Ótima resposta completa — você usou "catch up" exatamente como praticamos no resumo da aula.',
      },
      {
        id: 'ing-voice-4',
        type: 'role_play',
        instruction: 'Role-play: um colega pede para você revisar um relatório antes da reunião das 14h. Responda educadamente aceitando, mas peça 20 minutos.',
        targetPhrase: 'Sure, I\'d be happy to. Just give me twenty minutes to wrap up what I\'m working on.',
        simulatedTranscript: '"Sure, I\'d be happy to. Just give me twenty minutes to wrap up what I\'m working on."',
        feedback: 'Muito natural — tom cordial e prazo claro, exatamente como em um ambiente profissional real.',
      },
      {
        id: 'ing-voice-5',
        type: 'pronuncia',
        instruction: 'Foco em connected speech: uma consoante final conectando com a vogal seguinte.',
        targetPhrase: 'Could you pick it up on your way home?',
        simulatedTranscript: '"Could you pick it up on your way home?"',
        feedback: 'Boa conexão entre "pick" e "it up" — soou como "pi-ki-tup", igual à fala nativa.',
      },
      {
        id: 'ing-voice-6',
        type: 'resposta_contextual',
        instruction: 'Contexto: você está em uma videochamada com ruído e perdeu o último ponto do colega. Responda de forma natural e educada.',
        targetPhrase: 'I\'m sorry, could you repeat that last part? The connection is a bit rough on my end.',
        simulatedTranscript: '"I\'m sorry, could you repeat that last part? The connection is a bit rough on my end."',
        feedback: 'Perfeito — você contextualizou o motivo do pedido, o que soa ainda mais natural em inglês profissional.',
      },
    ],
    immersionScenario: {
      title: 'Pedindo um café em Londres',
      setting: 'Você está em uma cafeteria e o atendente pergunta o que você deseja pedir.',
      turns: [
        {
          id: 'imm-1',
          speakerLine: '"Hi there! What can I get started for you today?"',
          userPromptHint: 'Peça um cappuccino e pergunte se eles têm leite de aveia.',
          simulatedTranscript: '"Hi, could I get a cappuccino, please? Do you have oat milk?"',
          feedback: 'Muito bem. Pedido claro e educado — exatamente como um falante nativo faria.',
        },
        {
          id: 'imm-2',
          speakerLine: '"Sure! For here or to go?"',
          userPromptHint: 'Diga que é para levar (to go).',
          simulatedTranscript: '"To go, please."',
          feedback: 'Perfeito. Resposta curta e natural, sem soar robotizada.',
        },
      ],
    },
  },

  vestibular: {
    id: 'vestibular',
    // "ENEM" por instrução explícita de produto (ENEM/Inglês/Faculdade) — o resto do conteúdo
    // desta trilha (tagline, domainLabel, lesson.*) já usava "ENEM" consistentemente; só este
    // campo `name` (usado em cabeçalhos/rótulos de sessão em toda a UI) ainda dizia
    // "Vestibular". O id interno permanece `vestibular` (StudyTrack) sem mudança de tipo.
    name: 'ENEM',
    // Simplificado (Refinamento Visual): "Matriz de Referência · Habilidades 01 a 04" era
    // jargão de taxonomia interna do exame, sem valor de decisão para o usuário (mesmo
    // problema de "Tempo Nominal do Ciclo" na Faculdade). "ENEM ·" também foi removido da
    // tagline por já estar redundante com o `h1` (que já mostra "ENEM").
    tagline: 'Alta Incidência Verificada · Raio X SAS Educação (2009–2024) & Matriz Inep',
    domainLabel: 'Preparação ENEM · 4 Áreas + Redação',
    accentColor: '#FFF18C',
    lesson: {
      track: 'vestibular',
      trackLabel: 'ENEM · Ciências da Natureza',
      discipline: 'ENEM · Física',
      topic: 'Ondulatória · Fenômenos e Aplicações no Cotidiano',
      sessionObjective: 'Resolver questões contextualizadas da Matriz de Referência do ENEM, aplicar v = λ · f e identificar distratores conceituais comuns em refração e difração.',
      estimatedDuration: '45 min',
      actualDurationSeconds: 2700,
      module: 'Caderno de Ouro ENEM · Habilidades 01 a 04',
      nextTopic: 'ENEM · Acústica, Efeito Doppler e Fenômenos Sonoros',
      nextTopicDescription: 'Ressonância sonora, timbre vs. altura, poluição sonora em centros urbanos e cálculo de frequência percebida em fontes móveis.',
    },
    summaryPoints: [
      {
        id: 'vest-sum-1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'Classificação de Ondas no ENEM',
        text: 'Ondas mecânicas transportam apenas energia e momentum através de meios materiais (ex: som, ondas no mar). Ondas eletromagnéticas propagam-se no vácuo com velocidade c ≈ 3·10⁸ m/s.',
        icon: 'waves',
      },
      {
        id: 'vest-sum-2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'A Equação Fundamental: v = λ · f',
        text: 'Regra de ouro das questões do ENEM: a frequência f depende exclusivamente da fonte emissora. Na refração (mudança de meio), f é constante; se v varia, λ varia na mesma proporção.',
        icon: 'calculate',
      },
      {
        id: 'vest-sum-3',
        timestamp: 950,
        formattedTime: '15:50',
        title: 'Fenômenos Ondulatórios Recorrentes',
        text: 'Difração (contorno de fendas da ordem de λ), Interferência (superposição construtiva/destrutiva) e Polarização (exclusiva de ondas transversais, muito cobrada em óculos 3D).',
        icon: 'grain',
      },
      {
        id: 'vest-sum-4',
        timestamp: 1420,
        formattedTime: '23:40',
        title: 'Diagnóstico de Distratores do ENEM',
        text: 'O distrator mais frequente no ENEM supõe que "a frequência do som muda ao entrar na água" ou que "ondas sonoras se propagam no vácuo cósmico". Atenção ao enunciado!',
        icon: 'fact_check',
      },
    ],
    exerciseQuestions: [
      {
        id: 1,
        topic: 'Natureza das Ondas Mecânicas no Vácuo',
        question:
          '(ENEM Adaptado) Em uma cena de ficção científica ambientada no espaço interestelar profundo (vácuo absoluto), uma nave alienígena explode a curta distância de uma estação orbital. Um astronauta dentro de seu traje observa o clarão luminoso da explosão e, em seguida, ouve um estrondo ensurdecedor. Do ponto de vista da física ondulatória, por que essa cena comete um erro conceitual?',
        options: [
          {
            id: 'opt-vest-1a',
            letter: 'A',
            text: 'Porque as ondas sonoras são longitudinais e mecânicas, exigindo colisões entre partículas materiais de um meio para propagar variações de pressão.',
          },
          {
            id: 'opt-vest-1b',
            letter: 'B',
            text: 'Porque no vácuo a velocidade do som é tão alta que o astronauta ouviria o som antes de enxergar o clarão luminoso.',
          },
          {
            id: 'opt-vest-1c',
            letter: 'C',
            text: 'Porque ondas eletromagnéticas e sonoras sofrem difração total nas paredes do traje espacial, impedindo a audição.',
          },
          {
            id: 'opt-vest-1d',
            letter: 'D',
            text: 'Porque a gravidade zero do espaço anula a amplitude de qualquer onda senoidal longitudinal.',
          },
        ],
        correctOptionId: 'opt-vest-1a',
        explanation:
          'Ondas sonoras são perturbações mecânicas de pressão que necessitam de átomos/moléculas para se propagar. No vácuo cósmico, não há meio material para transmitir a onda sonora.',
        confusionDiagnosis:
          'Distrator clássico do ENEM: associar som à luz. A luz da explosão é visível no vácuo (onda eletromagnética), mas o som mecânico é fisicamente impossível sem meio.',
      },
      {
        id: 2,
        topic: 'Refração e Conservação de Frequência',
        question:
          '(ENEM Adaptado) Um sonar emite um pulso sonoro que se propaga inicialmente no ar atmosférico (v ≈ 340 m/s) e em seguida penetra na água do mar, onde a velocidade de propagação salta para aproximadamente 1500 m/s. Em relação à frequência e ao comprimento de onda do pulso sonoro refratado na água, o que ocorre?',
        options: [
          {
            id: 'opt-vest-2a',
            letter: 'A',
            text: 'A frequência aumenta proporcionalmente à velocidade e o comprimento de onda permanece fixo.',
          },
          {
            id: 'opt-vest-2b',
            letter: 'B',
            text: 'A frequência permanece constante (determinada pela fonte emissora) e o comprimento de onda aumenta proporcionalmente.',
          },
          {
            id: 'opt-vest-2c',
            letter: 'C',
            text: 'A frequência e o comprimento de onda diminuem pela maior densidade da massa de água salgada.',
          },
          {
            id: 'opt-vest-2d',
            letter: 'D',
            text: 'O comprimento de onda diminui à metade e a frequência quadruplica para conservar a energia mecânica.',
          },
        ],
        correctOptionId: 'opt-vest-2b',
        explanation:
          'A frequência de uma onda é fixada unicamente pela fonte emissora e nunca varia com o meio. Pela equação fundamental v = λ · f, se a velocidade v cresceu no meio líquido, o comprimento de onda λ obrigatoriamente cresce na mesma proporção.',
        confusionDiagnosis:
          'O distrator mais escolhido pelos candidatos afirma que a frequência muda com a velocidade do meio. Lembre-se: meio dita velocidade e comprimento; fonte fixa a frequência.',
      },
      {
        id: 3,
        topic: 'Efeito Doppler em Veículos de Emergência',
        question:
          '(ENEM Adaptado) Uma ambulância emite som com frequência constante f₀ por sua sirene. Um pedestre parado na calçada observa o veículo se aproximar em alta velocidade e, logo após passar, se afastar. Como o pedestre percebe o som da sirene durante essa passagem?',
        options: [
          {
            id: 'opt-vest-3a',
            letter: 'A',
            text: 'Mais agudo (maior frequência percebida) durante a aproximação, e mais grave (menor frequência percebida) durante o afastamento.',
          },
          {
            id: 'opt-vest-3b',
            letter: 'B',
            text: 'Com velocidade de propagação maior durante a aproximação porque a velocidade da ambulância se soma à do som no ar.',
          },
          {
            id: 'opt-vest-3c',
            letter: 'C',
            text: 'Mais grave durante a aproximação devido à compressão do ar frontal.',
          },
          {
            id: 'opt-vest-3d',
            letter: 'D',
            text: 'Com a mesma frequência exata e inalterada, variando apenas o volume sonoro.',
          },
        ],
        correctOptionId: 'opt-vest-3a',
        explanation:
          'Pelo Efeito Doppler, quando a fonte se aproxima, as frentes de onda são comprimidas espacialmente, aumentando o número de cristas por segundo detectadas pelo ouvinte (tom mais agudo). No afastamento, as frentes se distanciam (tom mais grave).',
        confusionDiagnosis:
          'Achar que a velocidade do som muda no ar (distrator B). A velocidade do som depende apenas do meio atmosférico, não da velocidade do carro emissor.',
      },
      {
        id: 4,
        topic: 'Ondas Estacionárias e Instrumentos de Corda',
        question:
          '(ENEM Adaptado) Em um violão, uma corda de comprimento L fixa nas duas extremidades é dedilhada, emitindo sua nota fundamental. Nessa condição de vibração, a configuração geométrica da onda estacionária formada na corda possui:',
        options: [
          {
            id: 'opt-vest-4a',
            letter: 'A',
            text: 'Apenas ventres em toda a extensão da corda sem nenhum ponto em repouso.',
          },
          {
            id: 'opt-vest-4b',
            letter: 'B',
            text: 'Dois nós nas extremidades fixas (amplitude nula) e um ventre central (ponto de oscilação de amplitude máxima).',
          },
          {
            id: 'opt-vest-4c',
            letter: 'C',
            text: 'Três ventres centrais e nenhum ponto de interferência destrutiva.',
          },
          {
            id: 'opt-vest-4d',
            letter: 'D',
            text: 'Um nó móvel que corre de uma ponta a outra da escala do instrumento.',
          },
        ],
        correctOptionId: 'opt-vest-4b',
        explanation:
          'Nas extremidades fixas, o deslocamento é impedido, constituindo nós de interferência destrutiva. No primeiro harmônico (modo fundamental), a corda vibra com um único ventre central de amplitude máxima.',
        confusionDiagnosis:
          'Inverter nós (pontos parados de amplitude zero) com ventres (pontos de oscilação máxima).',
      },
      {
        id: 5,
        topic: 'Difração e Comprimento de Onda',
        question:
          '(ENEM Adaptado) Por que uma pessoa em uma sala consegue ouvir com clareza a voz de outra pessoa conversando no corredor ao lado através de uma porta aberta, mas não consegue enxergá-la pela mesma abertura?',
        options: [
          {
            id: 'opt-vest-5a',
            letter: 'A',
            text: 'Porque o comprimento de onda do som (ordem de decímetros a metros) é comparável à abertura da porta, sofrendo difração acentuada, enquanto a luz possui comprimento de onda submicrométrico.',
          },
          {
            id: 'opt-vest-5b',
            letter: 'B',
            text: 'Porque o som é uma onda eletromagnética e a luz é uma onda mecânica mais pesada.',
          },
          {
            id: 'opt-vest-5c',
            letter: 'C',
            text: 'Porque a luz sofre refração completa nas bordas da porta e se anula por polarização.',
          },
          {
            id: 'opt-vest-5d',
            letter: 'D',
            text: 'Porque a velocidade do som é maior que a da luz nas condições ambientais de uma sala.',
          },
        ],
        correctOptionId: 'opt-vest-5a',
        explanation:
          'A difração é a capacidade da onda de contornar obstáculos ou aberturas. O fenômeno é perceptível quando a dimensão do obstáculo d é da mesma ordem do comprimento de onda λ (d ~ λ). Para o som, λ está entre centímetros e metros (ordem da porta). Para a luz visível, λ é de centenas de nanômetros, comportando-se como raios em linha reta.',
        confusionDiagnosis:
          'Achar que a difração depende da velocidade da onda e não da relação dimensional entre o comprimento de onda e o obstáculo.',
      },
    ],
    modules: [
      {
        id: 'enem-mod-ondulatoria',
        code: 'FIS · Ondulatória',
        title: 'Ondulatória · Fenômenos, Equação v = λ·f e Aplicações no Cotidiano',
        status: 'in_progress',
        score: 'Recomendado',
        date: 'Matriz Inep H1/H17 · Física',
        duration: '35 min',
      },
      {
        id: 'enem-mod-1',
        code: 'MAT · ~14,8%',
        title: 'Proporcionalidade, Regra de Três, Escalas e Porcentagem (#1 Matemática)',
        status: 'in_progress',
        score: 'Prioridade #1',
        date: 'SAS/Inep 2009–2024 · Alta incidência',
        duration: '35 min',
      },
      {
        id: 'enem-mod-2',
        code: 'MAT · ~18,3%',
        title: 'Estatística (Média, Mediana, Moda), Gráficos e Probabilidade',
        status: 'in_progress',
        score: 'Prioridade #2',
        date: 'SAS/Inep 2009–2024 · 12,8% + 5,5%',
        duration: '35 min',
      },
      {
        id: 'enem-mod-3',
        code: 'LING · #1',
        title: 'Competência Leitora, Funções da Linguagem e Variação Linguística',
        status: 'in_progress',
        score: 'Disponível',
        date: 'Matriz Inep C1/C6/C8 · 500+ questões',
        duration: '30 min',
      },
      {
        id: 'enem-mod-4',
        code: 'HUM · Top',
        title: 'Era Vargas, Urbanização Brasileira e Filosofia Política (Contratualismo)',
        status: 'in_progress',
        score: 'Disponível',
        date: 'SAS/Inep 2009–2024 · Matriz C3/C5',
        duration: '35 min',
      },
      {
        id: 'enem-mod-5',
        code: 'NAT · Top 3',
        title: 'Ecologia, Funções Orgânicas e Eletrodinâmica (kWh e Potência)',
        status: 'in_progress',
        score: 'Disponível',
        date: 'SAS/Inep 2009–2024 · Líderes Natureza',
        duration: '40 min',
      },
      {
        id: 'enem-mod-6',
        code: 'RED · 1000',
        title: 'Redação Nota 900+ · As 5 Competências Oficiais e Fórmula da C5',
        status: 'in_progress',
        score: 'Essencial',
        date: 'Cartilha do Participante Inep/MEC',
        duration: '35 min',
      },
      ...ENEM_EXPANSION_MODULES,
      cartographyModule,
    ],
    writtenLesson: {
      intro:
        'Ondulatória é um dos temas mais recorrentes de Ciências da Natureza no ENEM justamente porque uma única equação — v = λ·f — resolve a maioria das questões, desde que você saiba identificar o que muda e o que permanece constante em cada situação.',
      explanationModes: {
        essencial: {
          intro: 'Uma onda transporta energia sem transportar matéria. O som precisa de ar para viajar; a luz viaja até pelo vácuo do espaço.',
          conceptSummary: 'A Fórmula Mágica: v = λ·f. Se a onda for mais rápida ou mais lenta, o tamanho dela (λ) muda junto.',
          formulaDisplay: {
            raw: 'v = λ · f',
            label: 'Velocidade = Comprimento de Onda × Frequência',
          },
          keyTakeaway: 'A cor da luz ou a nota do som (frequência) nunca muda ao mudar de meio — quem muda é a velocidade e o comprimento!',
          depthNotes: ['No ENEM: lembre-se de que no espaço vazio do cinema não há som de explosão real.'],
        },
        explicativo: {
          intro: 'Na Matriz de Referência do ENEM, a Ondulatória avalia a capacidade de relacionar propriedades físicas da onda com tecnologias cotidianas (Wi-Fi, ultrassom, micro-ondas).',
          conceptSummary: 'Refração e Conservação de Frequência: a frequência depende unicamente da fonte oscilatória original.',
          formulaDisplay: {
            raw: 'v = λ · f',
            label: 'v (m/s) = λ (metros) · f (Hertz)',
          },
          keyTakeaway: 'Quando a luz passa do ar para a água, ela desacelera (v diminui), logo seu comprimento de onda encurta (λ diminui), mantendo f constante.',
          depthNotes: ['Distratores: alternativas que dizem que a frequência muda na refração são sempre incorretas.'],
        },
        tecnico: {
          intro: 'Modelagem de ondas harmônicas unidimensionais: y(x,t) = A·sin(kx - ωt + φ), onde k = 2π/λ é o número de onda angular e ω = 2πf é a frequência angular.',
          conceptSummary: 'Relação de Dispersão e Velocidade de Fase: v_fase = ω/k = λ·f. O meio impõe a permissividade e a permeabilidade (ou elasticidade e densidade linear).',
          formulaDisplay: {
            raw: 'v = √(T / μ)  e  v = λ · f',
            label: 'Velocidade em Cordas Tensas (Fórmula de Taylor) e Equação Fundamental',
          },
          keyTakeaway: 'A velocidade de propagação de uma onda mecânica é propriedade intrínseca do meio elástico, independente da amplitude.',
          depthNotes: ['Interferência: superposição com diferença de caminho óptico Δr = m·λ (construtiva) ou (m + ½)λ (destrutiva).'],
        },
        aprofundado: {
          intro: 'Equação de Onda Clássica de d’Alembert: ∂²y/∂t² = v² (∂²y/∂x²). Solução por superposição de ondas progressivas e ondas estacionárias.',
          conceptSummary: 'Modos Normais e Espectro Eletromagnético: quantização de modos em cavidades ressonantes e relação de Planck-Einstein E = hf.',
          formulaDisplay: {
            raw: '∂²y/∂x² = (1/v²) · (∂²y/∂t²)',
            label: 'Equação Diferencial Parcial de Ondas de d’Alembert',
          },
          keyTakeaway: 'O princípio da superposição linear garante que múltiplas frequências trafeguem simultaneamente no mesmo meio sem se aniquilarem mutuamente (base das telecomunicações modernas).',
          depthNotes: ['Efeito Doppler: f\' = f·(v ± v_obs)/(v ∓ v_fonte) — desvio para o azul e desvio para o vermelho no Universo em expansão.'],
        },
      },
      blocks: [
        {
          id: 'vest-block-1',
          type: 'concept',
          title: 'Classificação de Ondas no ENEM',
          body: 'Ondas mecânicas (som, ondas no mar) transportam apenas energia e momentum através de um meio material — sem meio, não há propagação. Ondas eletromagnéticas (luz, rádio) se propagam também no vácuo, com velocidade c ≈ 3·10⁸ m/s.',
        },
        {
          id: 'vest-block-2',
          type: 'formula',
          title: 'A Equação Fundamental da Ondulatória',
          formula: 'v = λ · f',
          formulaLabel: 'v = velocidade · λ = comprimento de onda · f = frequência',
          body: 'Regra de ouro das questões do ENEM: a frequência f depende exclusivamente da fonte emissora, nunca do meio. Quando a onda muda de meio (refração) e a velocidade v muda, é o comprimento de onda λ que se ajusta na mesma proporção — não a frequência.',
        },
        {
          id: 'vest-block-3',
          type: 'example',
          title: 'Fenômenos Ondulatórios Recorrentes',
          body: 'Difração acontece quando o contorno de uma fenda é da ordem do comprimento de onda. Interferência é a superposição construtiva ou destrutiva de duas ondas. Polarização é exclusiva de ondas transversais — é o princípio por trás dos óculos 3D e de filtros polarizadores, um dos temas mais cobrados dessa área.',
        },
        {
          id: 'vest-block-4',
          type: 'application',
          title: 'Diagnóstico de Distratores do ENEM',
          body: 'O distrator mais frequente afirma que "a frequência do som muda ao entrar na água" (falso — é a velocidade e o comprimento de onda que mudam) ou que "ondas sonoras se propagam no vácuo cósmico" (impossível — som é onda mecânica, precisa de meio material). Reconhecer esses dois padrões já resolve boa parte das questões da Matriz.',
        },
      ],
    },
    tutorGreeting:
      'Olá! Sou seu mentor estratégico para o ENEM. Vamos analisar as questões pela Matriz de Referência, identificar os distratores clássicos e reforçar a fundamentação para garantir sua pontuação.',
    voiceEmphasis: false,
    nextReviewSuggestion: 'Amanhã às 07:30',
    masteryDomains: [
      { id: 'enem-mastery-natureza', label: 'Ciências da Natureza', percent: 78 },
      { id: 'enem-mastery-matematica', label: 'Matemática', percent: 58 },
      { id: 'enem-mastery-linguagens', label: 'Linguagens', percent: 70 },
      { id: 'enem-mastery-humanas', label: 'Ciências Humanas', percent: 66 },
    ],
    // Semana de referência: Seg 21/Set a Dom 27/Set · Hoje = Ter 22/Set (weekOffset 0).
    // weekOffset 1 = semana seguinte, só aparece no filtro "Mês" do Cronograma.
    cronograma: [
      {
        id: 'cron-0', date: '15/Set', weekday: 'Ter', weekOffset: 0,
        discipline: 'Todas as áreas', topic: 'Simulado · Linguagens e Códigos', subtopic: '45 questões, condições reais de prova',
        activityType: 'simulado', status: 'concluido', durationMinutes: 90,
        nextAction: 'Revisar as questões erradas do simulado',
      },
      {
        id: 'cron-1', date: '21/Set', weekday: 'Seg', weekOffset: 0,
        discipline: 'Humanas', topic: 'Revolução Industrial & Transformações Sociais', subtopic: 'Primeira e Segunda Revolução Industrial',
        activityType: 'aula', status: 'atrasado', durationMinutes: 35,
        nextAction: 'Retomar a aula e concluir os 3 exercícios pendentes',
      },
      {
        id: 'cron-2', date: '21/Set', weekday: 'Seg', weekOffset: 0,
        discipline: 'Matemática', topic: 'Função Afim', subtopic: 'Coeficientes, gráfico e taxa de variação',
        activityType: 'aula', status: 'concluido', durationMinutes: 30,
        nextAction: 'Revisão espaçada programada para domingo',
      },
      {
        id: 'cron-3', date: '22/Set', weekday: 'Ter', weekOffset: 0, isToday: true,
        discipline: 'Física', topic: 'Ondulatória', subtopic: 'v = λ·f e refração em meios distintos',
        activityType: 'aula', status: 'planejado', durationMinutes: 45, hasVideoResource: true,
        nextAction: 'Assistir a aula e responder 3 questões práticas',
      },
      {
        id: 'cron-4', date: '22/Set', weekday: 'Ter', weekOffset: 0, isToday: true,
        discipline: 'Química', topic: 'Estequiometria', subtopic: 'Balanceamento e proporções molares',
        activityType: 'exercicio', status: 'planejado', durationMinutes: 30,
        nextAction: 'Resolver a lista de 5 exercícios contextualizados',
      },
      {
        id: 'cron-5', date: '23/Set', weekday: 'Qua', weekOffset: 0,
        discipline: 'Biologia', topic: 'Genética Mendeliana', subtopic: '1ª e 2ª Leis de Mendel',
        activityType: 'video', status: 'planejado', durationMinutes: 25, hasVideoResource: true,
        nextAction: 'Assistir o vídeo indicado e fazer o resumo guiado',
      },
      {
        id: 'cron-6', date: '24/Set', weekday: 'Qui', weekOffset: 0,
        discipline: 'Todas as áreas', topic: 'Simulado · Ciências da Natureza', subtopic: '45 questões, condições reais de prova',
        activityType: 'simulado', status: 'planejado', durationMinutes: 90,
        nextAction: 'Reservar 90 min sem interrupções para o simulado',
      },
      {
        id: 'cron-7', date: '25/Set', weekday: 'Sex', weekOffset: 0,
        discipline: 'Linguagens', topic: 'Interpretação Textual', subtopic: 'Inferência e ambiguidade proposital',
        activityType: 'exercicio', status: 'planejado', durationMinutes: 30,
        nextAction: 'Resolver 5 questões de interpretação no estilo ENEM',
      },
      {
        id: 'cron-8', date: '26/Set', weekday: 'Sáb', weekOffset: 0,
        discipline: 'Redação', topic: 'Tema social contemporâneo', subtopic: 'Treino cronometrado, dissertativo-argumentativo',
        activityType: 'redacao', status: 'planejado', durationMinutes: 90,
        nextAction: 'Escrever a redação em 90 min e revisar a tese',
      },
      {
        id: 'cron-9', date: '27/Set', weekday: 'Dom', weekOffset: 0,
        discipline: 'Matemática', topic: 'Revisão Espaçada', subtopic: 'Cinemática e Funções — pontos de baixo domínio da semana',
        activityType: 'revisao', status: 'planejado', durationMinutes: 40,
        nextAction: 'Revisar os 2 tópicos com menor domínio da Semana 1',
      },
      {
        id: 'cron-10', date: '30/Set', weekday: 'Qua', weekOffset: 1,
        discipline: 'Física', topic: 'Acústica & Efeito Doppler', subtopic: 'Timbre, altura e frequência percebida',
        activityType: 'aula', status: 'planejado', durationMinutes: 45,
        nextAction: 'Assistir a aula e responder o checkpoint de fluência',
      },
      {
        id: 'cron-11', date: '03/Out', weekday: 'Sáb', weekOffset: 1,
        discipline: 'Todas as áreas', topic: 'Simulado Geral · 4 áreas', subtopic: 'Prova completa, condições reais de exame',
        activityType: 'simulado', status: 'planejado', durationMinutes: 240,
        nextAction: 'Bloquear a manhã inteira para o simulado completo',
      },
    ],
  },
};

// Aliases de retrocompatibilidade para componentes legados
export const LESSON_FIXTURE = TRACK_DEFINITIONS.faculdade.lesson;
export const INITIAL_SUMMARY_POINTS = TRACK_DEFINITIONS.faculdade.summaryPoints;
export const EXERCISE_QUESTIONS = TRACK_DEFINITIONS.faculdade.exerciseQuestions;
export const EDUCATION_TRACK_FIXTURE = TRACK_DEFINITIONS.faculdade.modules;
