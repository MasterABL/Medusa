import type { RichModuleLesson } from '../admRealLessons';

/**
 * Trilha Real ENEM — 6 Unidades de Alta Incidência Verificadas
 * Base estatística verificada: Raio X do ENEM (SAS Educação, edições 2009–2024)
 * e Matriz de Referência Oficial do Inep / Cartilha do Participante.
 */
export const ENEM_REAL_LESSONS: Record<string, RichModuleLesson> = {
  'enem-mod-ondulatoria': {
    moduleId: 'enem-mod-ondulatoria',
    disciplineCode: 'ENEM-FIS',
    discipline: 'Física · Ondulatória (ENEM)',
    topic: 'Ondulatória · Fenômenos, Equação v = λ·f e Aplicações no Cotidiano',
    estimatedDuration: '35 min',
    youtubeQuery: 'Ondulatória ENEM equação fundamental refração difração polarização aula',
    sourceVerification: 'Fonte: Matriz de Referência ENEM (Inep/MEC) · Habilidades H1 e H17 · Física Ondulatória',
    sessionObjective:
      'Dominar a equação fundamental v = λ·f em meios homogêneos, identificar a invariância da frequência na refração e reconhecer difração, interferência e polarização no ENEM.',
    simpleAnalogy:
      'A frequência (f) é o ritmo da batida de quem toca o tambor (a fonte). Mudar do ar para a água muda a velocidade (v) e estica ou encolhe o passo da onda (λ), mas o ritmo da fonte (f) não muda.',
    examTip:
      'Na refração de ondas (ar → água, por exemplo), a frequência f é SEMPRE determinada pela fonte e permanece constante. Se v muda, λ varia na mesma proporção (λ = v / f).',
    summaryPoints: [
      {
        id: 'ond-s1',
        timestamp: 120,
        formattedTime: '02:00',
        title: 'Ondas Mecânicas vs. Eletromagnéticas',
        text: 'Ondas mecânicas (som, corda, mar) exigem meio material para propagar energia sem transportar matéria. Ondas eletromagnéticas (luz, rádio, micro-ondas) propagam-se também no vácuo (c ≈ 3·10⁸ m/s).',
        icon: 'waves',
      },
      {
        id: 'ond-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Equação Fundamental: v = λ · f (e λ = v / f)',
        text: 'Em um meio homogêneo não-dispersivo, a velocidade v depende do meio e a frequência f depende da fonte. Na refração, f permanece constante e λ se ajusta proporcionalmente a v.',
        icon: 'calculate',
      },
      {
        id: 'ond-s3',
        timestamp: 900,
        formattedTime: '15:00',
        title: 'Difração, Interferência e Polarização',
        text: 'Difração: contornar obstáculos com dimensão comparável a λ (por isso ouvimos som atrás da porta, mas não vemos a luz contornar). Polarização: exclusiva de ondas transversais (ex.: óculos 3D e filtros polaroides).',
        icon: 'grain',
      },
    ],
    writtenLesson: {
      intro:
        'Ondulatória é um dos tópicos de Física mais recorrentes no ENEM. Quase todas as questões se apoiam em dois pilares: o que define v, f e λ na relação v = λ·f e como identificar fenômenos ondulatórios em situações reais.',
      blocks: [
        {
          id: 'ond-b1',
          type: 'formula',
          title: 'Relação Fundamental da Ondulatória',
          formula: 'v = λ · f   ⇔   λ = v / f',
          formulaLabel: 'v (m/s) depende do meio · f (Hz) depende da fonte · λ (m) se ajusta',
          body: 'Se a fonte dobra a frequência f mantendo o mesmo meio (v constante), o comprimento de onda λ cai pela metade. Se a onda entra em outro meio (refração), v muda e λ muda na mesma proporção, mas f continua igual.',
        },
        {
          id: 'ond-b2',
          type: 'concept',
          title: 'Fenômenos Ondulatórios Clássicos do ENEM',
          body: 'Difração ocorre de forma acentuada quando a abertura tem ordem de grandeza próxima de λ (som contorna portas; luz visível tem λ ~ 500 nm e quase não difrata em portas). Polarização só existe em ondas transversais — ondas sonoras no ar são longitudinais e NÃO podem ser polarizadas.',
        },
      ],
    },
    flashcards: [
      { front: 'Na refração de uma onda do ar para a água, qual grandeza permanece constante?', back: 'A frequência (f), pois depende exclusivamente da fonte emissora.' },
      { front: 'Por que o som no ar não pode ser polarizado?', back: 'Porque o som no ar é uma onda longitudinal, e apenas ondas transversais sofrem polarização.' },
      { front: 'Em um mesmo meio homogêneo, o que acontece com λ se a fonte dobra a frequência f?', back: 'λ cai pela metade, pois v depende do meio (permanece constante) e λ = v / f.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Refração e Frequência',
        question:
          '(ENEM Adaptado) Um pulso sonoro passa do ar (v ≈ 340 m/s) para a água (v ≈ 1.500 m/s). O que ocorre com sua frequência e com seu comprimento de onda na água?',
        options: [
          { id: 'ond-q1a', letter: 'A', text: 'A frequência permanece constante e o comprimento de onda aumenta.' },
          { id: 'ond-q1b', letter: 'B', text: 'A frequência aumenta na mesma proporção da velocidade e λ permanece constante.' },
          { id: 'ond-q1c', letter: 'C', text: 'A frequência diminui e o comprimento de onda diminui.' },
          { id: 'ond-q1d', letter: 'D', text: 'Ambas as grandezas permanecem inalteradas.' },
        ],
        correctOptionId: 'ond-q1a',
        explanation:
          'Na refração, a frequência f é determinada pela fonte e permanece constante. Como v aumenta ao passar do ar para a água e λ = v / f, o comprimento de onda λ aumenta proporcionalmente.',
        confusionDiagnosis:
          'Achar que o aumento de velocidade na água altera a frequência da fonte sonora.',
      },
      {
        id: 2,
        topic: 'Difração Ondulatória',
        question:
          'Por que conseguimos ouvir alguém falando atrás de uma porta entreaberta, mas não conseguimos enxergar essa pessoa sem linha direta de visão?',
        options: [
          { id: 'ond-q2a', letter: 'A', text: 'Porque o comprimento de onda do som é comparável à largura da abertura, facilitando a difração, ao contrário da luz visível.' },
          { id: 'ond-q2b', letter: 'B', text: 'Porque o som viaja mais rápido do que a luz no ar.' },
          { id: 'ond-q2c', letter: 'C', text: 'Porque a luz não sofre nenhum fenômeno ondulatório.' },
          { id: 'ond-q2d', letter: 'D', text: 'Porque o som é uma onda eletromagnética transversal.' },
        ],
        correctOptionId: 'ond-q2a',
        explanation:
          'A difração é acentuada quando a abertura tem ordem de grandeza próxima de λ. O som audível tem λ de centímetros a metros (ordem da porta), enquanto a luz visível tem λ de centenas de nanômetros.',
        confusionDiagnosis:
          'Confundir velocidade de propagação com capacidade de difração.',
      },
    ],
  },

  'enem-mod-1': {
    moduleId: 'enem-mod-1',
    disciplineCode: 'ENEM-MAT',
    discipline: 'ENEM · Matemática',
    topic: 'Proporcionalidade, Regra de Três, Escalas e Porcentagem',
    estimatedDuration: '35 min',
    youtubeQuery: 'Razão Proporção Escalas e Porcentagem ENEM matemática aula completa',
    sourceVerification: 'Fonte: Raio X do ENEM (SAS Educação 2009–2024) · ~14,8% das questões de Matemática (#1 em incidência) · Matriz Inep C1/C4',
    sessionObjective:
      'Dominar o tema #1 de Matemática no ENEM: grandezas direta e inversamente proporcionais, escalas cartográficas (linear, área e volume) e aumentos/descontos percentuais sucessivos.',
    simpleAnalogy:
      'Pense numa receita de bolo para 4 pessoas: para fazer para 8, você dobra cada ingrediente (diretamente proporcional). Já se 2 pedreiros levantam um muro em 6 dias, 4 pedreiros levam 3 dias — dobrou a equipe, caiu o tempo pela metade (inversamente proporcional).',
    examTip:
      'Pegadinha clássica do ENEM: quando a escala de um mapa é 1:100, o comprimento multiplica por 100, mas a ÁREA multiplica por 100² = 10.000 e o VOLUME por 100³ = 1.000.000. Sempre cheque a unidade (cm → m → km)!',
    summaryPoints: [
      {
        id: 'em1-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Direta vs. Inversamente Proporcional',
        text: 'Duas grandezas são diretamente proporcionais quando a razão y/x é constante (crescem juntas). São inversamente proporcionais quando o produto x·y é constante (uma dobra, a outra cai pela metade).',
        icon: 'balance',
      },
      {
        id: 'em1-s2',
        timestamp: 420,
        formattedTime: '07:00',
        title: 'Escalas: Comprimento (E), Área (E²) e Volume (E³)',
        text: 'Escala E = desenho / real. Para área (m², km²), use E² = Área_desenho / Área_real. Para volume (cm³, L, m³), use E³. Lembre: 1 km = 100.000 cm.',
        icon: 'map',
      },
      {
        id: 'em1-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Fatores de Multiplicação em Porcentagem',
        text: 'Aumento de 15% = multiplicar por 1,15. Desconto de 20% = multiplicar por 0,80. Descontos sucessivos nunca se somam: 20% seguido de 10% resulta em 0,80 × 0,90 = 0,72 (28% de desconto real, não 30%).',
        icon: 'percent',
      },
      {
        id: 'em1-s4',
        timestamp: 1200,
        formattedTime: '20:00',
        title: 'Regra de Três Composta sem Decoreba',
        text: 'Isole a grandeza com X e compare cada outra coluna separadamente com X (mantendo o resto fixo): se for direta, mantém a fração; se for inversa, inverte a fração e multiplica.',
        icon: 'calculate',
      },
    ],
    writtenLesson: {
      intro:
        'Segundo o levantamento Raio X do ENEM (SAS Educação, 2009–2024), Razão, Proporção, Escalas e Porcentagem formam o bloco #1 de Matemática (~14,8% das questões). São questões de alto valor na TRI (Teoria de Resposta ao Item): acertá-las garante coerência pedagógica e eleva sua nota mesmo em provas difíceis.',
      blocks: [
        {
          id: 'em1-b1',
          type: 'concept',
          title: '1. O coração da proporcionalidade no ENEM',
          body: 'Em quase toda prova do ENEM, os enunciados contextualizam proporções com consumo de combustível, dosagem de remédios, receitas, divisão de lucros ou fluxo de torneiras. Antes de montar a conta, faça a pergunta de ouro: "Se eu DOBRAR esta grandeza, a minha resposta DOBRA ou CAI PELA METADE?". Só isso evita 90% dos erros de regra de três.',
        },
        {
          id: 'em1-b2',
          type: 'formula',
          title: 'Escala Linear, Superficial e Volumétrica',
          formula: 'E = d / D   ·   E² = a / A   ·   E³ = v / V',
          formulaLabel: '1 m = 100 cm · 1 km = 1.000 m = 100.000 cm · 1 m³ = 1.000 L',
          body: 'Se uma maquete está na escala 1:50, cada 1 cm na maquete vale 50 cm reais. Porém, se o enunciado pedir a área de um terreno ou o volume de uma piscina na maquete, você OBRIGATORIAMENTE eleva o fator 50 ao quadrado (2.500) para área ou ao cubo (125.000) para volume.',
        },
        {
          id: 'em1-b3',
          type: 'example',
          title: 'Exemplo visual 1 · Porcentagem sucessiva (sem cair na pegadinha)',
          body: 'Produto de R$ 200 → sobe +20% (× 1,20) → vai para R$ 240 → cai -20% (× 0,80) → termina em R$ 192.\nVisualmente: [R$ 200] ──×1,20──▶ [R$ 240] ──×0,80──▶ [R$ 192] (resultado real: -4%, nunca volta ao zero!).',
        },
        {
          id: 'em1-b3b',
          type: 'example',
          title: 'Exemplo visual 2 · Mapa em Escala 1:50.000',
          body: '1 cm no mapa = 50.000 cm reais = 500 metros = 0,5 km.\nSe a distância entre dois pontos no mapa mede 6 cm:\n[6 cm no papel] × [0,5 km/cm] = 3 km reais.\nE se for um terreno quadrado de 2 cm × 2 cm (4 cm² no papel)? 4 × (0,5 km)² = 4 × 0,25 = 1 km²!',
        },
        {
          id: 'em1-b4',
          type: 'comparison',
          title: 'Armadilhas que mais derrubam candidatos',
          body: 'Confira antes de marcar a alternativa no gabarito:',
          items: [
            {
              label: 'Somar porcentagens sucessivas',
              text: 'Errado: +10% e +10% = +20%. Certo: 1,10 × 1,10 = 1,21 (+21%).',
            },
            {
              label: 'Esquecer conversão de unidades em Escala',
              text: 'Errado: dividir cm por km diretamente. Certo: converta tudo para cm (1 km = 10⁵ cm) antes de simplificar.',
            },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença prática entre grandezas direta e inversamente proporcionais?', back: 'Direta: y/x = k (sobem juntas). Inversa: x·y = k (uma sobe e a outra cai na mesma proporção).' },
      { front: 'Numa escala 1:200, por quanto multiplico a área do desenho para obter a área real?', back: 'Por 200² = 40.000 (pois área é bidimensional, eleva-se a escala ao quadrado).' },
      { front: 'Subir 25% e depois cair 20% volta ao preço original?', back: 'Sim! 1,25 × 0,80 = 1,00. Já subir 20% e cair 20% dá 1,20 × 0,80 = 0,96 (-4%).' },
      { front: 'Quantos centímetros existem em 1 quilômetro?', back: '100.000 cm (10⁵ cm). Essencial em questões de mapas do ENEM.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Escala Cartográfica',
        question:
          '(ENEM Adaptado) Em um mapa na escala 1:250.000, a distância em linha reta entre duas cidades mede 6 cm. Qual é a distância real aproximada entre essas cidades, em quilômetros?',
        options: [
          { id: 'em1-q1a', letter: 'A', text: '1,5 km' },
          { id: 'em1-q1b', letter: 'B', text: '15 km' },
          { id: 'em1-q1c', letter: 'C', text: '150 km' },
          { id: 'em1-q1d', letter: 'D', text: '25 km' },
        ],
        correctOptionId: 'em1-q1b',
        explanation:
          'Distância real = 6 × 250.000 cm = 1.500.000 cm. Como 1 km = 100.000 cm, dividimos por 100.000 (cortamos 5 zeros): 15 km.',
        confusionDiagnosis:
          'Errar a quantidade de zeros na conversão de cm para km (1 m = 100 cm e 1 km = 1.000 m → total 5 zeros).',
      },
      {
        id: 2,
        topic: 'Escala Volumétrica',
        question:
          '(ENEM Adaptado) Uma maquete de reservatório foi construída na escala 1:20. Se o reservatório na maquete comporta 50 cm³ de água, qual é a capacidade real do reservatório?',
        options: [
          { id: 'em1-q2a', letter: 'A', text: '1.000 cm³ (1 litro)' },
          { id: 'em1-q2b', letter: 'B', text: '20.000 cm³ (20 litros)' },
          { id: 'em1-q2c', letter: 'C', text: '400.000 cm³ (400 litros)' },
          { id: 'em1-q2d', letter: 'D', text: '4.000.000 cm³ (4.000 litros)' },
        ],
        correctOptionId: 'em1-q2c',
        explanation:
          'Para volume, usamos E³ = 20³ = 8.000. Logo, Volume real = 50 × 8.000 = 400.000 cm³. Como 1.000 cm³ = 1 L, temos 400 litros.',
        confusionDiagnosis:
          'Multiplicar o volume apenas pela escala linear 20 (dando 1 L) ou por 20² (dando 20 L) em vez de 20³.',
      },
      {
        id: 3,
        topic: 'Porcentagens Sucessivas',
        question:
          'Uma loja anunciou um produto com 20% de desconto e, para pagamento via Pix, oferece mais 10% de desconto sobre o valor já reduzido. Qual é o desconto total equivalente?',
        options: [
          { id: 'em1-q3a', letter: 'A', text: '30%' },
          { id: 'em1-q3b', letter: 'B', text: '28%' },
          { id: 'em1-q3c', letter: 'C', text: '25%' },
          { id: 'em1-q3d', letter: 'D', text: '32%' },
        ],
        correctOptionId: 'em1-q3b',
        explanation:
          'Fator final = 0,80 × 0,90 = 0,72. O cliente paga 72% do preço original, logo o desconto real é 100% − 72% = 28%.',
        confusionDiagnosis:
          'Somar 20% + 10% = 30%, ignorando que o segundo desconto incide sobre um valor já menor.',
      },
      {
        id: 4,
        topic: 'Grandezas Inversamente Proporcionais',
        question:
          'Se 6 analistas auditam um lote de notas fiscais em 10 horas, em quantas horas 15 analistas, com o mesmo ritmo, auditariam o mesmo lote?',
        options: [
          { id: 'em1-q4a', letter: 'A', text: '4 horas' },
          { id: 'em1-q4b', letter: 'B', text: '25 horas' },
          { id: 'em1-q4c', letter: 'C', text: '6 horas' },
          { id: 'em1-q4d', letter: 'D', text: '5 horas' },
        ],
        correctOptionId: 'em1-q4a',
        explanation:
          'Mais analistas → menos tempo (inversamente proporcional). Produto constante: 6 × 10 = 15 × t → 60 = 15t → t = 4 horas.',
        confusionDiagnosis:
          'Montar regra de três direta (15×10/6 = 25h), o que não faz sentido lógico: mais gente não pode demorar mais tempo.',
      },
    ],
  },

  'enem-mod-2': {
    moduleId: 'enem-mod-2',
    disciplineCode: 'ENEM-MAT',
    discipline: 'ENEM · Matemática',
    topic: 'Estatística (Média, Mediana, Moda), Gráficos e Probabilidade',
    estimatedDuration: '35 min',
    youtubeQuery: 'Estatística Média Mediana Moda e Probabilidade ENEM aula completa',
    sourceVerification: 'Fonte: Raio X do ENEM (SAS Educação 2009–2024) · Estatística ~12,8% + Probabilidade ~5,5% · Matriz Inep C6/C7',
    sessionObjective:
      'Calcular média aritmética e ponderada, encontrar a mediana sem cair na pegadinha da lista desordenada, interpretar gráficos e resolver probabilidade básica e condicional no padrão ENEM.',
    simpleAnalogy:
      'Imagine 4 estagiários ganhando R$ 1.500 e 1 diretor ganhando R$ 24.000. A MÉDIA salarial dá R$ 6.000 (parece que todos ganham bem, mas é ilusão!). Já a MEDIANA (o valor do meio em ordem) é R$ 1.500 — mostra a realidade sem distorção de extremos.',
    examTip:
      'A pegadinha #1 de Mediana no ENEM é dar uma tabela ou gráfico fora de ordem crescente. Se você pegar o elemento do meio sem ordenar os valores primeiro, erra a questão na hora!',
    summaryPoints: [
      {
        id: 'em2-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Média Aritmética vs. Ponderada',
        text: 'Média simples soma tudo e divide pela quantidade. Na ponderada, cada valor é multiplicado pelo seu peso (ou frequência) e dividido pela SOMA DOS PESOS.',
        icon: 'functions',
      },
      {
        id: 'em2-s2',
        timestamp: 420,
        formattedTime: '07:00',
        title: 'Mediana e Moda (Sempre Ordene Primeiro!)',
        text: 'Moda é o valor mais frequente. Mediana é o termo central após ordenar os dados: com n ímpar, é o termo do meio; com n par, é a média dos dois centrais.',
        icon: 'sort',
      },
      {
        id: 'em2-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Probabilidade: Favoráveis ÷ Possíveis + Complementar',
        text: 'P(A) = casos favoráveis / espaço amostral. Regra de ouro: quando o enunciado pede "pelo menos um", quase sempre é 5x mais rápido calcular 1 − P(nenhum).',
        icon: 'casino',
      },
      {
        id: 'em2-s4',
        timestamp: 1200,
        formattedTime: '20:00',
        title: 'Leitura Crítica de Gráficos e Tabelas',
        text: 'Antes de fazer contas, leia o TÍTULO, as UNIDADES DOS EIXOS (milhares? milhões? %) e verifique se o eixo Y começa em zero.',
        icon: 'bar_chart',
      },
    ],
    writtenLesson: {
      intro:
        'Somando Estatística (~12,8%) e Probabilidade (~5,5%), este bloco representa quase 1 em cada 5 questões de Matemática do ENEM (SAS Educação, 2009–2024). São questões rápidas se você dominar ordem de dados, soma dos pesos e probabilidade complementar.',
      blocks: [
        {
          id: 'em2-b1',
          type: 'concept',
          title: '1. Quando usar Média, Mediana ou Moda',
          body: 'A Média usa todos os números, mas sofre forte puxão de valores muito altos ou baixos (outliers). A Mediana ignora extremos e representa o centro real da distribuição. A Moda aponta o item mais popular (ex.: qual tamanho de tênis a loja precisa repor primeiro).',
        },
        {
          id: 'em2-b2',
          type: 'formula',
          title: 'Probabilidade e Evento Complementar',
          formula: 'P(A) = n(A) / n(Ω)   ·   P(pelo menos 1) = 1 − P(nenhum)',
          formulaLabel: 'Eventos independentes ("E"): multiplica · Mutuamente exclusivos ("OU"): soma',
          body: 'No ENEM, a probabilidade condicional reduz o denominador (espaço amostral): se a pergunta diz "sabendo que o aluno sorteado é do turno da noite...", o denominador passa a ser APENAS o total de alunos da noite, não a escola inteira.',
        },
        {
          id: 'em2-b3',
          type: 'example',
          title: 'Exemplo rápido de Mediana com lista par',
          body: 'Vendas diárias na semana (fora de ordem): 12, 8, 20, 10, 15, 10. Passo 1 — Ordene: 8, 10, 10, 12, 15, 20. Passo 2 — São 6 valores (par), então pegue os dois do meio (3º e 4º = 10 e 12): Mediana = (10 + 12)/2 = 11. Moda = 10.',
        },
      ],
    },
    flashcards: [
      { front: 'Qual o primeiro passo obrigatório antes de achar a Mediana?', back: 'Colocar todos os valores em ordem crescente (ou decrescente).' },
      { front: 'Como calcular a Mediana quando a quantidade de dados é PAR?', back: 'Faça a média aritmética dos dois termos centrais da lista ordenada.' },
      { front: 'Qual o atalho quando uma questão de probabilidade pede "pelo menos um"?', back: 'Calcular o evento complementar: P(pelo menos 1) = 1 − P(nenhum).' },
      { front: 'Na Probabilidade Condicional ("sabendo que..."), o que muda na fração?', back: 'O denominador (espaço amostral) é restringido apenas ao grupo que satisfaz a condição dada.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Mediana com Dados Desordenados',
        question:
          '(ENEM Adaptado) As notas de um aluno em 6 simulados foram: 640, 720, 580, 700, 660 e 720. Qual é a mediana dessas notas?',
        options: [
          { id: 'em2-q1a', letter: 'A', text: '640' },
          { id: 'em2-q1b', letter: 'B', text: '680' },
          { id: 'em2-q1c', letter: 'C', text: '700' },
          { id: 'em2-q1d', letter: 'D', text: '670' },
        ],
        correctOptionId: 'em2-q1b',
        explanation:
          'Ordenando: 580, 640, 660, 700, 720, 720. Os dois termos centrais são 660 e 700. Mediana = (660 + 700)/2 = 680.',
        confusionDiagnosis:
          'Calcular a média (670) ou pegar o 3º e 4º termos sem ordenar (580 e 700 → 640).',
      },
      {
        id: 2,
        topic: 'Probabilidade Condicional',
        question:
          'Numa turma de 40 alunos, 24 estudam Administração e 16 estudam Contabilidade. Entre os de Administração, 6 falam inglês B2. Entre os de Contabilidade, 4 falam inglês B2. Sorteando-se ao acaso um aluno que FALA inglês B2, qual a probabilidade de ele ser de Administração?',
        options: [
          { id: 'em2-q2a', letter: 'A', text: '6/40 (15%)' },
          { id: 'em2-q2b', letter: 'B', text: '6/24 (25%)' },
          { id: 'em2-q2c', letter: 'C', text: '6/10 (60%)' },
          { id: 'em2-q2d', letter: 'D', text: '24/40 (60%)' },
        ],
        correctOptionId: 'em2-q2c',
        explanation:
          'Como já sabemos que o sorteado fala inglês B2, o espaço amostral reduz para 6 + 4 = 10 alunos. Desses 10, 6 são de Administração → 6/10 = 60%.',
        confusionDiagnosis:
          'Dividir pelo total da turma (40) em vez de restringir ao grupo que atende à condição (10 alunos que falam B2).',
      },
      {
        id: 3,
        topic: 'Média Ponderada',
        question:
          'Uma disciplina avalia com peso 4 na Prova A1 e peso 6 na Prova A2. Se um estudante tirou 7,0 na A1 e 9,0 na A2, qual é sua média final?',
        options: [
          { id: 'em2-q3a', letter: 'A', text: '8,0' },
          { id: 'em2-q3b', letter: 'B', text: '8,2' },
          { id: 'em2-q3c', letter: 'C', text: '7,8' },
          { id: 'em2-q3d', letter: 'D', text: '8,5' },
        ],
        correctOptionId: 'em2-q3b',
        explanation:
          'Média ponderada = (7×4 + 9×6) / (4 + 6) = (28 + 54) / 10 = 82 / 10 = 8,2.',
        confusionDiagnosis:
          'Fazer média simples (7+9)/2 = 8,0, esquecendo que a A2 tem peso maior (60%).',
      },
    ],
  },

  'enem-mod-3': {
    moduleId: 'enem-mod-3',
    disciplineCode: 'ENEM-LING',
    discipline: 'ENEM · Linguagens',
    topic: 'Competência Leitora, Funções da Linguagem e Variação Linguística',
    estimatedDuration: '30 min',
    youtubeQuery: 'Funções da Linguagem e Variação Linguística ENEM aula completa',
    sourceVerification: 'Fonte: Raio X do ENEM (SAS Educação 2009–2024) · Competência Leitora (#1 geral em Linguagens) · Matriz Inep C1/C6/C8',
    sessionObjective:
      'Aumentar precisão e velocidade em Linguagens identificando os 6 tipos de função da linguagem (Jakobson), variação linguística (sem preconceito linguístico) e o método de leitura orientada pelo comando.',
    simpleAnalogy:
      'A linguagem funciona como a roupa que você veste: você não vai de terno à praia nem de chinelo à entrevista. Falar gíria com amigos não é "errado" — é apenas uma variedade adequada àquela situação (adequação linguística).',
    examTip:
      'Na prova de Linguagens do ENEM, leia SEMPRE o comando da questão ANTES do texto-base e desconfie de alternativas com palavras absolutas ("nunca", "exclusivamente", "erro gramatical inadmissível") quando o tema for variação linguística.',
    summaryPoints: [
      {
        id: 'em3-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Estratégia ENEM: Comando → Fonte → Texto → Eliminação',
        text: 'Ler o comando primeiro diz exatamente o que caçar no texto (intenção, público-alvo, recurso expressivo), economizando até 40 minutos no 1º dia de prova.',
        icon: 'menu_book',
      },
      {
        id: 'em3-s2',
        timestamp: 420,
        formattedTime: '07:00',
        title: 'As 6 Funções da Linguagem (Roman Jakobson)',
        text: 'Referencial (informação/notícia), Emotiva (1ª pessoa/eu), Conativa/Apelativa (convencer o leitor/propaganda), Fática (testar canal: "Alô?"), Metalinguística (código explicando o código: dicionário) e Poética (beleza/ritmo da mensagem).',
        icon: 'record_voice_over',
      },
      {
        id: 'em3-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Variação Linguística & Adequação (Matriz C8)',
        text: 'A língua varia por região (diatópica), grupo social/idade (diastrática), época (diacrônica) e situação (diafásica). O ENEM valoriza adequação ao contexto e combate o preconceito linguístico.',
        icon: 'diversity_3',
      },
      {
        id: 'em3-s4',
        timestamp: 1200,
        formattedTime: '20:00',
        title: 'Gêneros Textuais e Intertextualidade',
        text: 'Todo gênero tem função social clara (crônica, charge, editorial, campanha pública). Intertextualidade pode ser explícita (citação/paródia) ou implícita (alusão).',
        icon: 'article',
      },
    ],
    writtenLesson: {
      intro:
        'Competência Leitora (interpretação, inferência e funções textuais) soma mais de 500 questões ao longo das edições do ENEM — sendo de longe o bloco de maior peso do 1º dia (SAS Educação, 2009–2024). Dominar Funções da Linguagem e Variação Linguística converte leitura longa em pontos seguros.',
      blocks: [
        {
          id: 'em3-b1',
          type: 'comparison',
          title: 'Mapa Rápido das 6 Funções da Linguagem (Jakobson)',
          body: 'Todo texto pode ter mais de uma função, mas o ENEM pergunta qual é a PREDOMINANTE:',
          items: [
            { label: 'Referencial & Emotiva', text: 'Referencial = foco no fato objetivo (notícia, bula). Emotiva = foco no emissor/sentimentos ("Eu sinto...", diário).' },
            { label: 'Conativa & Fática', text: 'Conativa/Apelativa = foco no receptor, verbos no imperativo ("Compre!", campanhas). Fática = abrir/manter contato ("Oi, tudo bem?").' },
            { label: 'Metalinguística & Poética', text: 'Metalinguística = poema falando sobre escrever poemas, filme sobre cinema. Poética = foco na estética, rimas, jogos de palavras.' },
          ],
        },
        {
          id: 'em3-b2',
          type: 'concept',
          title: 'Variação Linguística na Matriz do Inep (Competência 8)',
          body: 'Para a linguística moderna — e para a banca do ENEM — não existe "falar errado" quando há comunicação efetiva entre falantes nativos: existe variedade padrão (exigida na redação, entrevistas e documentos formais) e variedades não padrão (regionais, coloquiais, digitais). Julgar alguém como "inferior" pelo sotaque ou fala regional é preconceito linguístico.',
        },
      ],
    },
    flashcards: [
      { front: 'Qual função da linguagem predomina num poema que discute o próprio ato de fazer poesia?', back: 'Função Metalinguística (o código explicando ou refletindo sobre o próprio código).' },
      { front: 'Qual função predomina em campanhas de vacinação com verbos no imperativo ("Vacine-se!")?', back: 'Função Conativa ou Apelativa (foco no receptor para persuadir ou orientar ação).' },
      { front: 'Qual é a postura oficial do ENEM sobre variedades regionais e coloquiais da língua?', back: 'São legítimas como patrimônio cultural; o critério é a adequação situacional, nunca o preconceito linguístico.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Funções da Linguagem',
        question:
          'Uma campanha do Ministério da Saúde exibe o texto: "Não deixe o mosquito nascer. Elimine água parada no seu quintal hoje mesmo!". Qual função da linguagem predomina nesse texto?',
        options: [
          { id: 'em3-q1a', letter: 'A', text: 'Função Emotiva, por expressar a emoção do redator.' },
          { id: 'em3-q1b', letter: 'B', text: 'Função Conativa (Apelativa), por direcionar-se ao interlocutor com verbos no imperativo visando mudar seu comportamento.' },
          { id: 'em3-q1c', letter: 'C', text: 'Função Metalinguística, por definir o significado da palavra mosquito.' },
          { id: 'em3-q1d', letter: 'D', text: 'Função Fática, por apenas testar o canal de comunicação.' },
        ],
        correctOptionId: 'em3-q1b',
        explanation:
          'Verbos no imperativo ("Não deixe", "Elimine") e pronome voltado ao leitor ("seu") caracterizam a função conativa/apelativa, típica de campanhas públicas e publicidade.',
        confusionDiagnosis:
          'Confundir função referencial (apenas informar um dado) com conativa (chamar o leitor diretamente para uma ação).',
      },
      {
        id: 2,
        topic: 'Variação Linguística',
        question:
          'Em uma crônica literária, o autor reproduz a fala coloquial de moradores do interior paulista usando termos como "ocê" e "mó". Do ponto de vista linguístico cobrado no ENEM, esse recurso:',
        options: [
          { id: 'em3-q2a', letter: 'A', text: 'Empobrece a obra literária por descumprir a gramática normativa.' },
          { id: 'em3-q2b', letter: 'B', text: 'Confere verossimilhança, identidade cultural e adequação estilística às personagens retratadas.' },
          { id: 'em3-q2c', letter: 'C', text: 'Impede a compreensão da mensagem por leitores de outras regiões.' },
          { id: 'em3-q2d', letter: 'D', text: 'Demonstra desconhecimento da norma padrão por parte do escritor.' },
        ],
        correctOptionId: 'em3-q2b',
        explanation:
          'Na literatura, o registro regional/coloquial é recurso expressivo legítimo que valoriza a identidade sociocultural dos falantes.',
        confusionDiagnosis:
          'Tratar qualquer desvio da norma culta em texto literário ou conversa informal como erro.',
      },
      {
        id: 3,
        topic: 'Função Metalinguística',
        question:
          'Um verbete de dicionário que explica o significado da palavra "verbete" exemplifica qual função da linguagem?',
        options: [
          { id: 'em3-q3a', letter: 'A', text: 'Metalinguística' },
          { id: 'em3-q3b', letter: 'B', text: 'Fática' },
          { id: 'em3-q3c', letter: 'C', text: 'Emotiva' },
          { id: 'em3-q3d', letter: 'D', text: 'Apelativa' },
        ],
        correctOptionId: 'em3-q3a',
        explanation:
          'Usar a língua para explicar a própria língua é a definição exata da função metalinguística.',
        confusionDiagnosis:
          'Confundir com função referencial; dicionários e gramáticas são os exemplos clássicos de metalinguagem.',
      },
    ],
  },

  'enem-mod-4': {
    moduleId: 'enem-mod-4',
    disciplineCode: 'ENEM-HUM',
    discipline: 'ENEM · Ciências Humanas',
    topic: 'Era Vargas, Urbanização Brasileira e Filosofia Política (Contratualismo)',
    estimatedDuration: '35 min',
    youtubeQuery: 'Era Vargas e Filosofia Contratualista Hobbes Locke Rousseau ENEM aula',
    sourceVerification: 'Fonte: Raio X do ENEM (SAS Educação 2009–2024) · Top temas de História, Geografia e Filosofia Política · Matriz Inep C3/C5',
    sessionObjective:
      'Conectar os três pilares de maior incidência em Humanas no ENEM: Era Vargas (1930–1945), urbanização acelerada no Brasil e o Contratualismo (Hobbes, Locke e Rousseau).',
    simpleAnalogy:
      'Os contratualistas explicam por que aceitamos leis e governo: para Hobbes, sem Estado vira guerra de todos contra todos; para Locke, o Estado existe para proteger vida, liberdade e propriedade; para Rousseau, o governo só é legítimo quando obedece à vontade geral do povo.',
    examTip:
      'A Era Vargas aparece quase todo ano no ENEM ligando direitos trabalhistas (CLT, 1943) ao controle político/propaganda (DIP, censura no Estado Novo). Cuidado para não tratar a CLT como "presente sem luta" — ela respondeu a pressões operárias e serviu de projeto de conciliação/controle estatal.',
    summaryPoints: [
      {
        id: 'em4-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'As 3 Fases da Era Vargas (1930–1945)',
        text: 'Governo Provisório (1930–34: Ministério do Trabalho, Código Eleitoral/voto feminino 1932), Constitucional (1934–37: polarização ANL vs. AIB) e Estado Novo (1937–45: ditadura, DIP, CLT 1943, CSN/industrialização).',
        icon: 'history_edu',
      },
      {
        id: 'em4-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Urbanização Brasileira e Macrocefalia Urbana',
        text: 'A partir de 1950, a industrialização no Sudeste e a mecanização no campo provocaram êxodo rural acelerado, gerando metrópoles inchadas, gentrificação e segregação socioespacial.',
        icon: 'location_city',
      },
      {
        id: 'em4-s3',
        timestamp: 900,
        formattedTime: '15:00',
        title: 'Contratualismo: Hobbes vs. Locke vs. Rousseau',
        text: 'Hobbes = Estado absolutista para garantir segurança (O Leviatã). Locke = Liberalismo, direitos naturais e direito de resistência. Rousseau = Democracia direta e Vontade Geral (O Contrato Social).',
        icon: 'gavel',
      },
    ],
    writtenLesson: {
      intro:
        'Em Ciências Humanas, o ENEM cruza História do Brasil, Geografia Urbana e Filosofia Política dentro da mesma prova — especialmente na Competência 3 (instituições políticas e Estado) e Competência 5 (cidadania e democracia).',
      blocks: [
        {
          id: 'em4-b1',
          type: 'comparison',
          title: 'Os 3 Contratualistas em 1 minuto',
          body: 'Todos partem do "estado de natureza" para justificar o "contrato social", mas chegam a modelos de Estado opostos:',
          items: [
            { label: 'Thomas Hobbes (1588–1679)', text: '"O homem é o lobo do homem". Sem Estado forte (absolutismo), há insegurança permanente. O pacto entrega poder ao soberano em troca de paz.' },
            { label: 'John Locke (1632–1704)', text: 'Pai do liberalismo político. O Estado existe para proteger vida, liberdade e propriedade; se virar tirania, o povo tem direito à revolta.' },
            { label: 'Jean-Jacques Rousseau (1712–1778)', text: 'O ser humano nasce bom e a desigualdade nasce com a propriedade privada. A soberania pertence ao povo (vontade geral).' },
          ],
        },
        {
          id: 'em4-b2',
          type: 'concept',
          title: 'Trabalhismo e Estado Novo (1937–1945)',
          body: 'Durante o Estado Novo, Getúlio Vargas combinou forte censura e propaganda (DIP — Departamento de Imprensa e Propaganda, Hora do Brasil) com avanço da industrialização de base (CSN em Volta Redonda, Vale do Rio Doce) e a consolidação da CLT (1943), criando sindicatos atrelados ao Ministério do Trabalho (peleguismo).',
        },
      ],
    },
    flashcards: [
      { front: 'Qual era o papel do DIP no Estado Novo (1937–1945)?', back: 'Departamento de Imprensa e Propaganda: censurava opositores e promovia a imagem de Vargas como "pai dos pobres".' },
      { front: 'Para John Locke, qual é a principal finalidade do Estado?', back: 'Proteger os direitos naturais: vida, liberdade e propriedade privada.' },
      { front: 'O que caracteriza a urbanização brasileira a partir da década de 1950?', back: 'Êxodo rural rápido e desordenado ligado à industrialização no Sudeste, gerando periferização e déficit de infraestrutura.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Filosofia Política · Contratualismo',
        question:
          '(ENEM Adaptado) Para qual pensador contratualista a autoridade do governo só é legítima enquanto protege os direitos naturais à vida, à liberdade e à propriedade, cabendo aos cidadãos o direito de resistência caso o governante aja com tirania?',
        options: [
          { id: 'em4-q1a', letter: 'A', text: 'Thomas Hobbes' },
          { id: 'em4-q1b', letter: 'B', text: 'John Locke' },
          { id: 'em4-q1c', letter: 'C', text: 'Nicolau Maquiavel' },
          { id: 'em4-q1d', letter: 'D', text: 'Aristóteles' },
        ],
        correctOptionId: 'em4-q1b',
        explanation:
          'John Locke (Segundo Tratado sobre o Governo) defende a limitação do poder estatal pelos direitos naturais e o direito de rebelião contra governos tirânicos.',
        confusionDiagnosis:
          'Confundir Locke (limita o Estado) com Hobbes (defende Estado absoluto para manter a ordem).',
      },
      {
        id: 2,
        topic: 'Era Vargas · Trabalhismo',
        question:
          'A Consolidação das Leis do Trabalho (CLT, 1943) durante o Estado Novo esteve historicamente associada a:',
        options: [
          { id: 'em4-q2a', letter: 'A', text: 'Total autonomia sindical e liberdade irrestrita de greve.' },
          { id: 'em4-q2b', letter: 'B', text: 'Reconhecimento de direitos trabalhistas combinado ao enquadramento estatal dos sindicatos e à propaganda política do regime.' },
          { id: 'em4-q2c', letter: 'C', text: 'Extinção da indústria nacional em favor exclusiva da cafeicultura.' },
          { id: 'em4-q2d', letter: 'D', text: 'Privatização completa das empresas estatais de base.' },
        ],
        correctOptionId: 'em4-q2b',
        explanation:
          'O trabalhismo varguista combinou concessão de direitos sociais urbanos (salário mínimo, férias, CLT) com controle sindical (imposto sindical e vinculação ao Estado) e proibição de greves no Estado Novo.',
        confusionDiagnosis:
          'Achar que o Estado Novo era uma democracia sindical aberta — era uma ditadura que usava o trabalhismo como base de legitimação.',
      },
    ],
  },

  'enem-mod-5': {
    moduleId: 'enem-mod-5',
    disciplineCode: 'ENEM-NAT',
    discipline: 'ENEM · Ciências da Natureza',
    topic: 'Ecologia, Funções Orgânicas e Eletrodinâmica (Top 3 Natureza)',
    estimatedDuration: '40 min',
    youtubeQuery: 'Ecologia Funções Orgânicas e Eletrodinâmica ENEM revisão completa',
    sourceVerification: 'Fonte: Raio X do ENEM (SAS Educação 2009–2024) · #1 Biologia (Ecologia), #1 Química Orgânica e #1 Física (Eletrodinâmica)',
    sessionObjective:
      'Dominar os três conteúdos líderes em Ciências da Natureza no ENEM: impactos ambientais/ecologia, identificação de funções orgânicas e cálculo de potência/consumo elétrico (kWh).',
    simpleAnalogy:
      'Eutrofização é como jogar excesso de fertilizante num aquário: as algas explodem, tampam a luz, morrem, e as bactérias que as decompõem consomem todo o oxigênio da água — sufocando os peixes. Já na Eletrodinâmica, seu chuveiro de 5.500 W ligado por 1 hora consome 5,5 kWh na conta de luz.',
    examTip:
      'Em Eletrodinâmica no ENEM, quase sempre cobram Energia (kWh) = Potência (kW) × Tempo (h). Não esqueça de dividir Watts por 1.000 para virar kW e dividir minutos por 60 para virar horas!',
    summaryPoints: [
      {
        id: 'em5-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Ecologia (#1 em Biologia): Eutrofização & Magnificação Trófica',
        text: 'Eutrofização = excesso de nutrientes (esgoto/fertilizantes) → boom de algas → queda de O₂. Magnificação trófica = poluentes não biodegradáveis — como o metal pesado mercúrio e o inseticida organoclorado DDT — se acumulam em maior concentração no topo da cadeia alimentar.',
        icon: 'eco',
      },
      {
        id: 'em5-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Funções Orgânicas Essenciais',
        text: 'Álcool (–OH em C saturado), Fenol (–OH no anel aromático), Ácido Carboxílico (–COOH), Éster (–COO–, aromas), Amina (–NH₂) e Amida (–CONH₂).',
        icon: 'science',
      },
      {
        id: 'em5-s3',
        timestamp: 900,
        formattedTime: '15:00',
        title: 'Eletrodinâmica: U = R·i, P = U·i e Consumo em kWh',
        text: 'Em paralelo (tomadas da casa), a tensão U é igual para todos e a corrente se divide. Em série, a corrente i é igual e a tensão se divide. Energia: E(kWh) = P(kW) × Δt(h).',
        icon: 'bolt',
      },
    ],
    writtenLesson: {
      intro:
        'Em Ciências da Natureza (45 questões), Ecologia lidera Biologia, Química Orgânica lidera Química e Eletrodinâmica/Ondulatória lideram Física (Raio X do ENEM — SAS Educação 2009–2024).',
      blocks: [
        {
          id: 'em5-b1',
          type: 'formula',
          title: 'Fórmulas-Chave de Eletrodinâmica no ENEM',
          formula: 'U = R · i   ·   P = U · i = U² / R   ·   E(kWh) = P(kW) · Δt(h)',
          formulaLabel: '1 kW = 1.000 W · Chuveiro no modo INVERNO tem MENOR resistência R para gerar MAIOR potência P',
          body: 'Pegadinha clássica do chuveiro elétrico: a tensão da rede (127 V ou 220 V) é fixa. Como P = U² / R, para esquentar MAIS (maior potência no inverno), a resistência elétrica R precisa ser MENOR (fio mais curto)!',
        },
        {
          id: 'em5-b2',
          type: 'concept',
          title: 'Magnificação Trófica vs. Fluxo de Energia',
          body: 'Atenção à inversão de sentido: a ENERGIA diminui ao subir na cadeia alimentar (cerca de 10% passa ao próximo nível trófico). Já substâncias não biodegradáveis (mercúrio de garimpo, microplásticos, DDT) AUMENTAM de concentração do fitoplâncton até o predador de topo (peixes grandes, aves, humanos).',
        },
      ],
    },
    flashcards: [
      { front: 'No chuveiro elétrico (tensão fixa U), o modo INVERNO tem resistência maior ou menor?', back: 'MENOR resistência! Como P = U²/R, diminuir R aumenta a potência P (mais calor).' },
      { front: 'Na magnificação trófica, qual nível da cadeia concentra mais mercúrio?', back: 'Os consumidores de topo (predadores maiores), pois o metal não é biodegradado e acumula a cada nível.' },
      { front: 'Como diferenciar um Álcool de um Fenol na fórmula estrutural?', back: 'Álcool tem –OH ligado a carbono saturado; Fenol tem –OH ligado diretamente ao anel benzênico (aromático).' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Consumo de Energia Elétrica (kWh)',
        question:
          '(ENEM Adaptado) Um chuveiro de 4.800 W é usado por 15 minutos por dia durante 30 dias. Se o kWh custa R$ 0,80, qual será o gasto mensal aproximado apenas com esse chuveiro?',
        options: [
          { id: 'em5-q1a', letter: 'A', text: 'R$ 28,80' },
          { id: 'em5-q1b', letter: 'B', text: 'R$ 36,00' },
          { id: 'em5-q1c', letter: 'C', text: 'R$ 115,20' },
          { id: 'em5-q1d', letter: 'D', text: 'R$ 14,40' },
        ],
        correctOptionId: 'em5-q1a',
        explanation:
          'P = 4,8 kW. Tempo total = 15 min × 30 = 450 min = 7,5 horas. Energia = 4,8 × 7,5 = 36 kWh. Custo = 36 × R$ 0,80 = R$ 28,80.',
        confusionDiagnosis:
          'Esquecer de converter 15 minutos em horas (0,25 h) ou confundir 36 kWh com R$ 36,00.',
      },
      {
        id: 2,
        topic: 'Ecologia · Eutrofização',
        question:
          'O despejo contínuo de esgoto doméstico sem tratamento em um lago provoca proliferação intensa de algas na superfície e posterior mortandade de peixes. Qual é a causa direta da morte dos peixes?',
        options: [
          { id: 'em5-q2a', letter: 'A', text: 'Excesso de gás oxigênio liberado pelas algas.' },
          { id: 'em5-q2b', letter: 'B', text: 'Consumo acentuado de oxigênio dissolvido por bactérias aeróbicas decompositoras após a morte das algas.' },
          { id: 'em5-q2c', letter: 'C', text: 'Aumento súbito da salinidade da água doce.' },
          { id: 'em5-q2d', letter: 'D', text: 'Redução da temperatura média do lago.' },
        ],
        correctOptionId: 'em5-q2b',
        explanation:
          'Na eutrofização, a decomposição aeróbica da matéria orgânica (algas mortas) esgota o O₂ dissolvido na água (hipóxia/anóxia), matando peixes e organismos aeróbicos.',
        confusionDiagnosis:
          'Achar que as algas envenenam os peixes por excesso de oxigênio.',
      },
    ],
  },

  'enem-mod-6': {
    moduleId: 'enem-mod-6',
    disciplineCode: 'ENEM-RED',
    discipline: 'ENEM · Redação',
    topic: 'Redação Nota 900+ · As 5 Competências Oficiais do Inep',
    estimatedDuration: '35 min',
    youtubeQuery: 'Redação ENEM 5 competências proposta de intervenção nota 1000 aula',
    sourceVerification: 'Fonte: Cartilha do Participante — Redação no ENEM (Inep/MEC)',
    sessionObjective:
      'Dominar exatamente os critérios oficiais da grade de correção do Inep (C1 a C5), estruturar 4 parágrafos equilibrados e gabaritar os 200 pontos da Competência 5 (Proposta de Intervenção).',
    simpleAnalogy:
      'A redação do ENEM não é uma prova de "escrever bonito": é um checklist técnico de 5 caixas de 200 pontos cada. Se você entrega os 5 elementos da Proposta de Intervenção na conclusão e conecta todos os parágrafos, já garante 400 pontos sólidos (C4 + C5) antes mesmo de brilhar no repertório.',
    examTip:
      'Regra oficial do Inep para 200 pontos na Competência 5: sua proposta de intervenção precisa conter OS 5 ELEMENTOS EXPLÍCITOS: 1) Agente (quem), 2) Ação (o quê), 3) Meio/Modo (por meio de quê), 4) Finalidade (para quê) e 5) Detalhamento de um deles!',
    summaryPoints: [
      {
        id: 'em6-s1',
        timestamp: 60,
        formattedTime: '01:00',
        title: 'C1 e C2 (400 pts): Norma Culta + Tema & Repertório Produtivo',
        text: 'C1 tolera no máximo 2 desvios leves de gramática para 200 pts. C2 exige abordagem completa do tema (todas as palavras-chave da frase!) + repertório legitimado, pertinente e produtivo.',
        icon: 'spellcheck',
      },
      {
        id: 'em6-s2',
        timestamp: 420,
        formattedTime: '07:00',
        title: 'C3 (200 pts): Projeto de Texto & Argumentação sem Lacunas',
        text: 'Apresente 2 causas/teses na introdução (D1 e D2) e desenvolva cada uma em seu respectivo parágrafo com explicação + consequência.',
        icon: 'account_tree',
      },
      {
        id: 'em6-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'C4 (200 pts): Coesão com Conectivos Obrigatórios',
        text: 'Para 200 pontos na C4, use operadores argumentativos no início de pelo menos 2 parágrafos (ex.: "Ademais,", "Portanto,") e evite repetir palavras próximas.',
        icon: 'link',
      },
      {
        id: 'em6-s4',
        timestamp: 1200,
        formattedTime: '20:00',
        title: 'C5 (200 pts): Fórmula dos 5 Elementos na Conclusão',
        text: 'Agente (Ministério da Educação) + Ação (deve promover...) + Meio ("por meio de...") + Finalidade ("a fim de...") + Detalhamento (explicação entre vírgulas ou exemplo concreto).',
        icon: 'verified',
      },
    ],
    writtenLesson: {
      intro:
        'A Redação sozinha vale até 1.000 pontos e tem peso decisivo em quase todos os cursos do Sisu e ProUni. Baseada na Cartilha Oficial do Participante (Inep/MEC), esta aula traduz as 5 competências em um roteiro replicável de 4 parágrafos (Introdução, D1, D2 e Conclusão).',
      blocks: [
        {
          id: 'em6-b1',
          type: 'comparison',
          title: 'Grade Oficial Inep (5 × 200 = 1.000 pontos)',
          body: 'Veja o que o corretor checa em cada competência:',
          items: [
            { label: 'C1 + C2 (400 pts)', text: 'C1: domínio da modalidade escrita formal. C2: compreensão do tema, estrutura dissertativo-argumentativa e repertório sociocultural produtivo.' },
            { label: 'C3 + C4 (400 pts)', text: 'C3: seleção, relação e organização dos argumentos (projeto de texto). C4: mecanismos linguísticos de coesão intra e interparágrafos.' },
            { label: 'C5 (200 pts)', text: 'Proposta de intervenção respeitando os direitos humanos com 5 elementos: Agente + Ação + Meio/Modo + Finalidade + Detalhamento.' },
          ],
        },
        {
          id: 'em6-b2',
          type: 'example',
          title: 'Modelo de Conclusão gabaritando os 5 elementos da C5',
          body: '"Portanto, o Ministério da Educação [AGENTE] — órgão responsável pela formulação de políticas pedagógicas nacionais [DETALHAMENTO] — deve implementar oficinas de educação financeira e digital [AÇÃO], por meio da atualização curricular e parcerias com escolas públicas [MEIO/MODO], a fim de preparar jovens para escolhas conscientes no mercado [FINALIDADE]." → 200/200 na C5.',
        },
      ],
    },
    flashcards: [
      { front: 'Quais são os 5 elementos obrigatórios da Competência 5 (Proposta de Intervenção)?', back: 'Agente, Ação, Meio/Modo, Finalidade (efeito) e Detalhamento.' },
      { front: 'Na C4 (Coesão), o que garante nota 200 nos inícios de parágrafo?', back: 'Usar operadores argumentativos interparágrafos em pelo menos dois parágrafos (ex.: "Além disso,", "Portanto,"), além de boa coesão interna.' },
      { front: 'O que torna um repertório "produtivo" na Competência 2?', back: 'Quando ele não é apenas citado de enfeite, mas explicitamente conectado à tese e ao problema discutido no parágrafo.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Competência 5 · Proposta de Intervenção',
        question:
          'Leia a proposta: "O Governo Federal deve ampliar o acesso à internet gratuita em escolas rurais por meio de parcerias com operadoras, a fim de reduzir a desigualdade educacional." Qual dos 5 elementos obrigatórios da C5 está FALTANDO para fechar 200 pontos?',
        options: [
          { id: 'em6-q1a', letter: 'A', text: 'Agente' },
          { id: 'em6-q1b', letter: 'B', text: 'Meio/Modo' },
          { id: 'em6-q1c', letter: 'C', text: 'Finalidade' },
          { id: 'em6-q1d', letter: 'D', text: 'Detalhamento (de um dos outros 4 elementos)' },
        ],
        correctOptionId: 'em6-q1d',
        explanation:
          'Temos Agente (Governo Federal), Ação (ampliar acesso), Meio (por meio de parcerias) e Finalidade (a fim de reduzir desigualdade). Falta apenas um Detalhamento (ex.: explicar como serão essas parcerias ou qual órgão executa).',
        confusionDiagnosis:
          'Achar que 4 elementos bastam para 200 pontos — sem o 5º elemento (Detalhamento), a C5 trava em 160 pontos.',
      },
      {
        id: 2,
        topic: 'Competência 2 · Repertório Produtivo',
        question:
          'Qual situação caracteriza um repertório "legitimado, pertinente e produtivo" segundo a Cartilha do Inep?',
        options: [
          { id: 'em6-q2a', letter: 'A', text: 'Copiar um dado estatístico diretamente dos textos motivadores.' },
          { id: 'em6-q2b', letter: 'B', text: 'Citar a Constituição Federal de 1988 (art. 6º) e demonstrar, no parágrafo, como a omissão estatal impede esse direito no tema proposto.' },
          { id: 'em6-q2c', letter: 'C', text: 'Citar uma frase famosa sem relacioná-la com o restante do parágrafo.' },
          { id: 'em6-q2d', letter: 'D', text: 'Usar apenas experiências pessoais sem base sociocultural.' },
        ],
        correctOptionId: 'em6-q2b',
        explanation:
          'A CF/88 é legitimada (área do Direito), pertinente ao tema e produtiva quando articulada diretamente à argumentação do parágrafo.',
        confusionDiagnosis:
          'Repertório "de bolso" jogado no texto sem conexão com a tese perde produtividade na C2/C3.',
      },
    ],
  },
};
