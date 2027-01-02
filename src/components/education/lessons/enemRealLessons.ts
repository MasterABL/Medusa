import type { RichModuleLesson } from '../admRealLessons';

/**
 * ENEM — 7 unidades; recorte de preparação, não a matriz completa
 * Referência de escopo: Matriz de Referência do Enem (Inep). Os exercícios são autorais de estilo ENEM.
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
    sourceVerification: 'Escopo: Matriz de Referência do Enem (Inep) · Física Ondulatória',
    sessionObjective:
      'Dominar a equação fundamental v = λ·f em meios homogêneos, identificar a invariância da frequência na refração e reconhecer difração, interferência e polarização no ENEM.',
    simpleAnalogy:
      'A frequência (f) é o ritmo da batida de quem toca o tambor (a fonte). Mudar do ar para a água muda a velocidade (v) e estica ou encolhe o passo da onda (λ), mas o ritmo da fonte (f) não muda.',
    examTip:
      'Em uma interface estacionária, a frequência da onda transmitida permanece igual à da incidente. Se v muda, λ varia na mesma proporção (λ = v / f).',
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
        text: 'Em um meio homogêneo não-dispersivo, a velocidade v depende do meio e a frequência f depende da fonte. Na refração em interface estacionária, f permanece constante e λ se ajusta proporcionalmente a v.',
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
        'Nesta unidade, estude dois pilares da ondulatória: o que define v, f e λ na relação v = λ·f e como identificar fenômenos ondulatórios em situações reais.',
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
        {
          "id": "ond-r1",
          "type": "concept",
          "title": "Ler uma onda antes de calcular",
          "body": "Amplitude mede o afastamento máximo do equilíbrio; comprimento de onda é a distância entre pontos consecutivos em mesma fase; frequência é a quantidade de ciclos por segundo. Período T=1/f. Uma onda de 4 Hz tem período de 0,25 s. Não confunda o tempo entre duas cristas que passam por um ponto com a distância entre elas."
        },
        {
          "id": "ond-r2",
          "type": "example",
          "title": "Exemplo resolvido — som passando de meio",
          "body": "Uma fonte emite 500 Hz. No ar (340 m/s), λ=340/500=0,68 m. Na água (1500 m/s), λ=1500/500=3 m. A frequência é igual em ambos para uma interface parada. A velocidade muda, não a quantidade de ciclos por segundo."
        },
        {
          "id": "ond-r3",
          "type": "application",
          "title": "Leia o gráfico e teste o simulador",
          "body": "No gráfico espacial, meça crista a crista para obter λ. No gráfico temporal, meça o intervalo entre cristas para obter T. Altere a frequência no simulador de ondas: em meio não dispersivo de velocidade fixa, o comprimento de onda deve diminuir ao elevar f. Interferência construtiva ocorre quando oscilações em fase reforçam a amplitude; em oposição de fase, reduzem-na.",
          "items": [
            {
              "label": "Frequência",
              "text": "Ciclos por segundo: Hz."
            },
            {
              "label": "Comprimento de onda",
              "text": "Distância entre pontos em mesma fase: m."
            },
            {
              "label": "Período",
              "text": "Tempo de um ciclo: T=1/f."
            }
          ]
        },
      ],
    },
    flashcards: [
      { front: 'Na refração de uma onda do ar para a água, qual grandeza permanece constante?', back: 'A frequência (f), para interface estacionária e fonte estável.' },
      { front: 'Por que o som no ar não pode ser polarizado?', back: 'Porque o som no ar é uma onda longitudinal, e apenas ondas transversais sofrem polarização.' },
      { front: 'Em um mesmo meio homogêneo não dispersivo, o que acontece com λ se a fonte dobra a frequência f?', back: 'λ cai pela metade, pois v depende do meio (permanece constante) e λ = v / f.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Refração e Frequência',
        question:
          '(Questão autoral de prática) Uma onda sonora periódica passa do ar (v ≈ 340 m/s) para a água (v ≈ 1.500 m/s). O que ocorre com sua frequência e com seu comprimento de onda na água?',
        options: [
          { id: 'ond-q1a', letter: 'A', text: 'A frequência permanece constante e o comprimento de onda aumenta.' },
          { id: 'ond-q1b', letter: 'B', text: 'A frequência aumenta na mesma proporção da velocidade e λ permanece constante.' },
          { id: 'ond-q1c', letter: 'C', text: 'A frequência diminui e o comprimento de onda diminui.' },
          { id: 'ond-q1d', letter: 'D', text: 'Ambas as grandezas permanecem inalteradas.' },
        ],
        correctOptionId: 'ond-q1a',
        explanation:
          'Em uma interface estacionária, a frequência f permanece constante. Como v aumenta ao passar do ar para a água e λ = v / f, o comprimento de onda λ aumenta proporcionalmente.',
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
      {
        "id": 3,
        "topic": "Período e comprimento de onda",
        "question": "Uma onda em uma corda tem velocidade 12 m/s e frequência 3 Hz. Qual é seu comprimento de onda e período?",
        "options": [
          {
            "id": "ond-q3a",
            "letter": "A",
            "text": "4 m e 1/3 s"
          },
          {
            "id": "ond-q3b",
            "letter": "B",
            "text": "36 m e 3 s"
          },
          {
            "id": "ond-q3c",
            "letter": "C",
            "text": "4 m e 3 s"
          },
          {
            "id": "ond-q3d",
            "letter": "D",
            "text": "1/4 m e 1/3 s"
          }
        ],
        "correctOptionId": "ond-q3a",
        "explanation": "Use v=λ·f: λ=12/3=4 m. O período é o inverso da frequência: T=1/3 s, aproximadamente 0,33 s.",
        "confusionDiagnosis": "Confundir período com frequência ou multiplicar velocidade pela frequência."
      },
      {
        "id": 4,
        "topic": "Interferência",
        "question": "Duas ondas iguais chegam em oposição de fase ao mesmo ponto. O que acontece instantaneamente com a amplitude resultante?",
        "options": [
          {
            "id": "ond-q4a",
            "letter": "A",
            "text": "Dobra"
          },
          {
            "id": "ond-q4b",
            "letter": "B",
            "text": "É nula"
          },
          {
            "id": "ond-q4c",
            "letter": "C",
            "text": "A frequência dobra"
          },
          {
            "id": "ond-q4d",
            "letter": "D",
            "text": "A velocidade zera"
          }
        ],
        "correctOptionId": "ond-q4b",
        "explanation": "As perturbações se somam com sinais opostos; para amplitudes iguais, cancelam-se naquele ponto.",
        "confusionDiagnosis": "Confundir superposição com alteração do meio."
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
    sourceVerification: 'Escopo: Matriz de Referência do Enem (Inep) · questões autorais para prática',
    sessionObjective:
      'Resolver problemas de grandezas direta e inversamente proporcionais, escalas cartográficas (linear, área e volume) e aumentos/descontos percentuais sucessivos.',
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
        'Razões, proporções, escalas e porcentagens fazem parte da matriz do Enem. Comece pela relação entre grandezas, explicite as unidades e só depois calcule. A TRI não atribui um valor fixo por acerto nem garante nota por um tema.',
      blocks: [
        {
          id: 'em1-b1',
          type: 'concept',
          title: '1. O coração da proporcionalidade no ENEM',
          body: 'Em quase toda prova do ENEM, os enunciados contextualizam proporções com consumo de combustível, dosagem de remédios, receitas, divisão de lucros ou fluxo de torneiras. Antes de montar a conta, faça a pergunta de ouro: "Se eu DOBRAR esta grandeza, a minha resposta DOBRA ou CAI PELA METADE?". Verifique se a razão ou o produto realmente se mantém constante; nem toda relação é proporcional.',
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
          body: 'Um produto de R$ 200 aumenta 20% e passa a custar R$ 240. Depois recebe desconto de 20% sobre esse novo preço. O preço final é R$ 192, uma redução de 4% em relação ao preço inicial. Altere os percentuais abaixo para comparar.',
        },
        {
          id: 'em1-b3b',
          type: 'example',
          title: 'Exemplo visual 2 · Mapa em Escala 1:50.000',
          body: 'Em escala 1:50.000, cada centímetro no mapa representa 0,5 km na realidade. Uma distância de 6 cm corresponde a 3 km. Para áreas, aplique o fator ao quadrado: um terreno de 2 cm por 2 cm representa 1 km². Experimente alterar a distância ou o lado.',
        },
        {
          id: 'em1-b3c',
          type: 'example',
          title: 'Exemplo visual 3 · Equipe de auditoria fiscal',
          body: 'Quatro analistas conferem um lote em 12 horas, com produtividade igual e trabalho perfeitamente divisível. São 48 pessoas-hora. Experimente aumentar a equipe: 8 analistas gastariam 6 horas. O produto equipe × tempo é constante.',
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
        {
          "id": "em1-r1",
          "type": "example",
          "title": "Diagnóstico: a relação é proporcional?",
          "body": "Uma tarifa de entrega é R$ 8 fixos mais R$ 2 por quilômetro. Para 2 km, custa R$ 12; para 4 km, R$ 16. Dobrar a distância não dobra o total, porque há parcela fixa. Compare y/x antes de usar regra de três."
        },
        {
          "id": "em1-r2",
          "type": "example",
          "title": "Exemplo resolvido — produtividade e unidade",
          "body": "Uma equipe de 5 pessoas confere 150 notas em 3 horas. Mantida a taxa de cada pessoa, são 150/(5×3)=10 notas por pessoa-hora. Com 4 pessoas por 2 horas, 4×2×10=80 notas. Escreva as unidades ao lado dos números para identificar a relação."
        },
        {
          "id": "em1-r3",
          "type": "application",
          "title": "Aplicação no caderno",
          "body": "Sem consultar a solução, calcule o preço final de um produto de R$ 240 com desconto de 15% e aumento de 10% sobre o preço reduzido. Solução para conferência: 240×0,85×1,10=R$ 224,40. Compare com 240: redução de 6,5%, não 5%.",
          "items": [
            {
              "label": "Direta",
              "text": "Razão constante y/x."
            },
            {
              "label": "Inversa",
              "text": "Produto constante x·y."
            },
            {
              "label": "Taxa fixa",
              "text": "Não é diretamente proporcional ao total."
            }
          ]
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
          '(Questão autoral de prática) Em um mapa na escala 1:250.000, a distância em linha reta entre duas cidades mede 6 cm. Qual é a distância real aproximada entre essas cidades, em quilômetros?',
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
          '(Questão autoral de prática) Uma maquete de reservatório foi construída na escala 1:20. Se o reservatório na maquete comporta 50 cm³ de água, qual é a capacidade real do reservatório?',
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
      {
        "id": 5,
        "topic": "Proporção e taxa fixa",
        "question": "Uma corrida custa R$ 6 fixos mais R$ 3 por quilômetro. Quanto custam 4 km?",
        "options": [
          {
            "id": "em1-q5a",
            "letter": "A",
            "text": "R$ 12"
          },
          {
            "id": "em1-q5b",
            "letter": "B",
            "text": "R$ 24"
          },
          {
            "id": "em1-q5c",
            "letter": "C",
            "text": "R$ 18"
          },
          {
            "id": "em1-q5d",
            "letter": "D",
            "text": "R$ 9"
          }
        ],
        "correctOptionId": "em1-q5c",
        "explanation": "6+3×4=18. A taxa fixa impede proporcionalidade direta entre custo e distância.",
        "confusionDiagnosis": "Ignorar a taxa fixa."
      },
      {
        "id": 6,
        "topic": "Produtividade",
        "question": "Uma equipe de 3 pessoas confere 180 documentos em 4 horas, com produtividade uniforme. Quantos documentos 5 pessoas conferem em 2 horas?",
        "options": [
          {
            "id": "em1-q6a",
            "letter": "A",
            "text": "90"
          },
          {
            "id": "em1-q6b",
            "letter": "B",
            "text": "120"
          },
          {
            "id": "em1-q6c",
            "letter": "C",
            "text": "300"
          },
          {
            "id": "em1-q6d",
            "letter": "D",
            "text": "150"
          }
        ],
        "correctOptionId": "em1-q6d",
        "explanation": "180/(3×4)=15 por pessoa-hora; 15×5×2=150.",
        "confusionDiagnosis": "Multiplicar só pela quantidade de pessoas, ignorando o tempo."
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
    sourceVerification: 'Escopo: Matriz de Referência do Enem (Inep) · questões autorais para prática',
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
        text: 'Quando os resultados elementares têm a mesma chance, P(A) = casos favoráveis / total. Para "pelo menos um", o complemento 1 − P(nenhum) costuma simplificar o cálculo.',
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
        'Estatística descreve dados; probabilidade expressa incerteza. Nesta unidade, pratique medidas de tendência central, leitura de gráficos e interpretação do espaço amostral.',
      blocks: [
        {
          id: 'em2-b1',
          type: 'concept',
          title: '1. Quando usar Média, Mediana ou Moda',
          body: 'A Média usa todos os números, mas sofre forte puxão de valores muito altos ou baixos (outliers). A mediana depende da posição dos dados ordenados; é menos sensível a valores extremos, mas nem sempre representa melhor a distribuição. A Moda aponta o item mais popular (ex.: qual tamanho de tênis a loja precisa repor primeiro).',
        },
        {
          id: 'em2-b2',
          type: 'formula',
          title: 'Probabilidade e Evento Complementar',
          formula: 'P(A) = n(A) / n(Ω) (equiprováveis) · P(A|B) = P(A∩B)/P(B) · P(A ∪ B)=P(A)+P(B)−P(A∩B)',
          formulaLabel: 'P(A∩B)=P(A)·P(B) apenas quando independentes; se P(B)>0, use a probabilidade condicional.',
          body: 'No ENEM, a probabilidade condicional reduz o denominador (espaço amostral): se a pergunta diz "sabendo que o aluno sorteado é do turno da noite...", o denominador passa a ser APENAS o total de alunos da noite, não a escola inteira.',
        },
        {
          id: 'em2-b3',
          type: 'example',
          title: 'Exemplo rápido de Mediana com lista par',
          body: 'Vendas diárias na semana (fora de ordem): 12, 8, 20, 10, 15, 10. Passo 1 — Ordene: 8, 10, 10, 12, 15, 20. Passo 2 — São 6 valores (par), então pegue os dois do meio (3º e 4º = 10 e 12): Mediana = (10 + 12)/2 = 11. Moda = 10.',
        },
        {
          "id": "em2-r1",
          "type": "example",
          "title": "Média simples, ponderada e dispersão",
          "body": "Para 2, 4 e 9, a média é 5 e a mediana é 4. Se as quantidades forem 2 unidades a R$ 4 e 3 a R$ 10, o preço médio ponderado será (2×4+3×10)/5=7,60. Dois grupos podem ter mesma média e dispersões diferentes. Compare amplitude e distribuição."
        },
        {
          "id": "em2-r2",
          "type": "example",
          "title": "Probabilidade sem reposição",
          "body": "Uma caixa contém 3 peças boas e 2 com defeito. Sem reposição, a probabilidade de duas boas é (3/5)×(2/4)=3/10. O segundo denominador mudou porque uma peça saiu. Com reposição, seria (3/5)²=9/25."
        },
        {
          "id": "em2-r3",
          "type": "application",
          "title": "Leitura crítica de gráficos",
          "body": "Uma taxa passa de 10% para 15%. São 5 pontos percentuais, ou aumento relativo de 50%: (15−10)/10. Eixos cortados podem exagerar a impressão visual. Leia intervalo, denominador e unidade antes de comparar.",
          "items": [
            {
              "label": "10% → 15%",
              "text": "Aumento de 5 pontos percentuais."
            },
            {
              "label": "Variação relativa",
              "text": "(15−10)/10=50%."
            }
          ]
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
          '(Questão autoral de prática) As notas de um aluno em 6 simulados foram: 640, 720, 580, 700, 660 e 720. Qual é a mediana dessas notas?',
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
          { id: 'em2-q2d', letter: 'D', text: '4/10 (40%)' },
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
      {
        "id": 4,
        "topic": "Probabilidade sem reposição",
        "question": "Uma urna tem 4 bolas azuis e 2 vermelhas. Retiram-se duas, sem reposição. Qual a chance de as duas serem vermelhas?",
        "options": [
          {
            "id": "em2-q4a",
            "letter": "A",
            "text": "1/9"
          },
          {
            "id": "em2-q4b",
            "letter": "B",
            "text": "2/15"
          },
          {
            "id": "em2-q4c",
            "letter": "C",
            "text": "1/15"
          },
          {
            "id": "em2-q4d",
            "letter": "D",
            "text": "1/3"
          }
        ],
        "correctOptionId": "em2-q4c",
        "explanation": "(2/6)×(1/5)=2/30=1/15.",
        "confusionDiagnosis": "Tratar retiradas sem reposição como independentes."
      },
      {
        "id": 5,
        "topic": "Pontos percentuais",
        "question": "A aprovação passa de 40% para 50%. Qual o aumento relativo?",
        "options": [
          {
            "id": "em2-q5a",
            "letter": "A",
            "text": "10%"
          },
          {
            "id": "em2-q5b",
            "letter": "B",
            "text": "20%"
          },
          {
            "id": "em2-q5c",
            "letter": "C",
            "text": "50%"
          },
          {
            "id": "em2-q5d",
            "letter": "D",
            "text": "25%"
          }
        ],
        "correctOptionId": "em2-q5d",
        "explanation": "(50−40)/40=0,25. A diferença é 10 pontos percentuais.",
        "confusionDiagnosis": "Confundir variação relativa com pontos percentuais."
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
    sourceVerification: 'Escopo: Matriz de Referência do Enem (Inep) · questões autorais para prática',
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
        text: 'Ler o comando primeiro diz exatamente o que caçar no texto (intenção, público-alvo, recurso expressivo), ajudando a localizar a evidência necessária.',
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
        text: 'Gêneros textuais têm funções sociais que dependem do contexto (crônica, charge, editorial, campanha pública). Intertextualidade pode ser explícita (citação/paródia) ou implícita (alusão).',
        icon: 'article',
      },
    ],
    writtenLesson: {
      intro:
        'Nesta unidade, você vai aprender a justificar uma interpretação com marcas do próprio texto, distinguir funções da linguagem e reconhecer o registro adequado ao contexto. As funções podem coexistir; procure a finalidade predominante.',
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
          body: 'As variedades linguísticas têm regras próprias e valor social. A escrita formal segue convenções específicas, mas inadequação a um registro não significa inferioridade do falante. Julgar alguém como "inferior" pelo sotaque ou fala regional é preconceito linguístico.',
        },
        {
          "id": "em3-r1",
          "type": "concept",
          "title": "Método de interpretação em quatro passos",
          "body": "Leia o comando, identifique gênero e interlocutor, localize trecho que sustenta sua hipótese, elimine alternativas que extrapolam ou contradizem o texto. Inferência exige indício; opinião pessoal não substitui evidência."
        },
        {
          "id": "em3-r2",
          "type": "example",
          "title": "Exemplo autoral — sentido implícito",
          "body": "Texto: “O ônibus chegou no horário. Pena que era o de ontem.” O contraste entre pontualidade e atraso absurdo cria ironia e critica a irregularidade do serviço. A frase literal inicial não indica elogio."
        },
        {
          "id": "em3-r3",
          "type": "application",
          "title": "Adequação em contextos reais",
          "body": "Compare “manda o XML quando der” (mensagem informal) e “Solicito o envio do XML para conferência” (comunicação profissional). Ambos comunicam a solicitação; muda o registro e a relação com o destinatário. Reescreva uma mensagem informal em registro formal sem mudar sua intenção.",
          "items": [
            {
              "label": "Informal",
              "text": "A linguagem pode ser adequada a uma conversa."
            },
            {
              "label": "Formal",
              "text": "A escrita profissional prioriza clareza e convenções do registro."
            }
          ]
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
      {
        "id": 4,
        "topic": "Ironia",
        "question": "Leia: “Ótimo, mais uma reunião que poderia ter sido um e-mail.” Qual o efeito de sentido?",
        "options": [
          {
            "id": "em3-q4a",
            "letter": "A",
            "text": "Elogio literal da reunião"
          },
          {
            "id": "em3-q4b",
            "letter": "B",
            "text": "Crítica irônica à falta de necessidade"
          },
          {
            "id": "em3-q4c",
            "letter": "C",
            "text": "Descrição neutra do horário"
          },
          {
            "id": "em3-q4d",
            "letter": "D",
            "text": "Definição da palavra reunião"
          }
        ],
        "correctOptionId": "em3-q4b",
        "explanation": "O elogio aparente contrasta com a crítica à reunião desnecessária.",
        "confusionDiagnosis": "Interpretar apenas a expressão “Ótimo”."
      },
      {
        "id": 5,
        "topic": "Inferência",
        "question": "Um aviso na biblioteca diz “Silêncio: há gente lendo.” A justificativa produz qual efeito?",
        "options": [
          {
            "id": "em3-q5a",
            "letter": "A",
            "text": "Explica por que se pede silêncio"
          },
          {
            "id": "em3-q5b",
            "letter": "B",
            "text": "Define o significado de ler"
          },
          {
            "id": "em3-q5c",
            "letter": "C",
            "text": "Narra um acontecimento passado"
          },
          {
            "id": "em3-q5d",
            "letter": "D",
            "text": "Apresenta estatística"
          }
        ],
        "correctOptionId": "em3-q5a",
        "explanation": "A segunda parte explicita a razão da solicitação; o aviso busca orientar comportamento.",
        "confusionDiagnosis": "Classificar o texto pela presença de um verbo isolado."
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
    sourceVerification: 'Escopo: Matriz de Referência do Enem (Inep) · questões autorais para prática',
    sessionObjective:
      'Interpretar três temas de Humanas: Era Vargas (1930–1945), urbanização acelerada no Brasil e o Contratualismo (Hobbes, Locke e Rousseau).',
    simpleAnalogy:
      'Os contratualistas explicam por que aceitamos leis e governo: para Hobbes, sem Estado vira guerra de todos contra todos; para Locke, o Estado existe para proteger vida, liberdade e propriedade; para Rousseau, o governo só é legítimo quando obedece à vontade geral do povo.',
    examTip:
      'Questões sobre a Era Vargas podem ligar direitos trabalhistas (CLT, 1943) ao controle político/propaganda (DIP, censura no Estado Novo). Cuidado para não tratar a CLT como "presente sem luta" — ela respondeu a pressões operárias e serviu de projeto de conciliação/controle estatal.',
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
        text: 'A partir de 1950, a industrialização no Sudeste e a mecanização no campo provocaram êxodo rural acelerado, contribuindo para expansão urbana desigual, periferização e segregação socioespacial. Gentrificação é um processo distinto de valorização que pode deslocar moradores.',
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
            { label: 'Thomas Hobbes (1588–1679)', text: 'Sem autoridade comum, o conflito é uma possibilidade constante. O pacto autoriza um soberano com poder amplo para assegurar a paz.' },
            { label: 'John Locke (1632–1704)', text: 'Pai do liberalismo político. O Estado existe para proteger vida, liberdade e propriedade; se virar tirania, o povo tem direito à revolta.' },
            { label: 'Jean-Jacques Rousseau (1712–1778)', text: 'A desigualdade social é histórica; a propriedade é central em sua crítica. A soberania pertence ao povo: vontade geral busca o interesse comum, não a simples soma de vontades individuais.' },
          ],
        },
        {
          id: 'em4-b2',
          type: 'concept',
          title: 'Trabalhismo e Estado Novo (1937–1945)',
          body: 'Durante o Estado Novo, Getúlio Vargas combinou forte censura e propaganda (DIP — Departamento de Imprensa e Propaganda, Hora do Brasil) com avanço da industrialização de base (CSN em Volta Redonda, Vale do Rio Doce) e a consolidação da CLT (1943), criando sindicatos atrelados ao Ministério do Trabalho (peleguismo).',
        },
        {
          "id": "em4-r1",
          "type": "concept",
          "title": "Linha do tempo — fatos e contexto",
          "body": "1930: mudança de governo e centralização; 1932: Código Eleitoral e ampliação do voto feminino; 1934: Constituição; 1937: golpe e ditadura do Estado Novo; 1943: CLT; 1945: fim do Estado Novo; 1951–1954: segundo governo Vargas, por eleição. Direitos sociais e repressão política coexistiram; não confunda os dois períodos."
        },
        {
          "id": "em4-r2",
          "type": "example",
          "title": "Urbanização não é sinônimo de industrialização",
          "body": "Urbanização é o aumento da proporção de pessoas nas cidades. Industrialização é ampliação da produção industrial. Migração, emprego, mecanização rural e serviços interagem. Periferização descreve expansão e concentração de moradia em áreas afastadas; segregação é distribuição desigual de recursos e grupos pelo espaço urbano."
        },
        {
          "id": "em4-r3",
          "type": "application",
          "title": "Aplicação — interprete conflitos de ideias",
          "body": "Imagine duas propostas de organização política: A defende poder concentrado para reduzir a insegurança; B limita o governo para proteger direitos. A aproxima-se de Hobbes; B de Locke. Para Rousseau, pergunte se a lei expressa o interesse comum. Explique a diferença sem tratar os autores como slogans.",
          "items": [
            {
              "label": "Hobbes",
              "text": "Segurança mediante autoridade comum."
            },
            {
              "label": "Locke",
              "text": "Direitos naturais, governo limitado e resistência."
            },
            {
              "label": "Rousseau",
              "text": "Soberania popular e interesse comum."
            }
          ]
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
          '(Questão autoral de prática) Para qual pensador contratualista a autoridade do governo só é legítima enquanto protege os direitos naturais à vida, à liberdade e à propriedade, cabendo aos cidadãos o direito de resistência caso o governante aja com tirania?',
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
      {
        "id": 3,
        "topic": "Geografia urbana",
        "question": "Uma cidade cresce com moradias distantes dos empregos e transporte insuficiente. Qual consequência esse padrão tende a intensificar?",
        "options": [
          {
            "id": "em4-q3a",
            "letter": "A",
            "text": "Redução automática de deslocamentos"
          },
          {
            "id": "em4-q3b",
            "letter": "B",
            "text": "Distribuição igual dos serviços"
          },
          {
            "id": "em4-q3c",
            "letter": "C",
            "text": "Segregação socioespacial"
          },
          {
            "id": "em4-q3d",
            "letter": "D",
            "text": "Fim da urbanização"
          }
        ],
        "correctOptionId": "em4-q3c",
        "explanation": "A localização desigual dos serviços e das oportunidades amplia diferenças de acesso.",
        "confusionDiagnosis": "Confundir crescimento físico com acesso universal."
      },
      {
        "id": 4,
        "topic": "Rousseau",
        "question": "Na teoria de Rousseau, qual conceito relaciona a legitimidade da lei ao interesse comum dos cidadãos?",
        "options": [
          {
            "id": "em4-q4a",
            "letter": "A",
            "text": "Vontade geral"
          },
          {
            "id": "em4-q4b",
            "letter": "B",
            "text": "Propriedade como direito absoluto"
          },
          {
            "id": "em4-q4c",
            "letter": "C",
            "text": "Monarquia hereditária"
          },
          {
            "id": "em4-q4d",
            "letter": "D",
            "text": "Acordo comercial"
          }
        ],
        "correctOptionId": "em4-q4a",
        "explanation": "A vontade geral busca o interesse comum e sustenta a soberania popular.",
        "confusionDiagnosis": "Confundir interesse geral com vontade individual ou majoritária em qualquer situação."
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
    sourceVerification: 'Escopo: Matriz de Referência do Enem (Inep) · questões autorais para prática',
    sessionObjective:
      'Compreender três conteúdos de Ciências da Natureza: impactos ambientais/ecologia, identificação de funções orgânicas e cálculo de potência/consumo elétrico (kWh).',
    simpleAnalogy:
      'Eutrofização é como jogar excesso de fertilizante num aquário: as algas explodem, tampam a luz, morrem, e as bactérias que as decompõem consomem todo o oxigênio da água — sufocando os peixes. Já na Eletrodinâmica, seu chuveiro de 5.500 W ligado por 1 hora consome 5,5 kWh na conta de luz.',
    examTip:
      'Em Eletrodinâmica no ENEM, quase sempre cobram Energia (kWh) = Potência (kW) × Tempo (h). Não esqueça de dividir Watts por 1.000 para virar kW e dividir minutos por 60 para virar horas!',
    summaryPoints: [
      {
        id: 'em5-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Ecologia: Eutrofização & Magnificação Trófica',
        text: 'Eutrofização = excesso de nutrientes (esgoto/fertilizantes) → boom de algas → queda de O₂. Magnificação trófica = poluentes não biodegradáveis — como o metal pesado mercúrio e o inseticida organoclorado DDT — se acumulam em maior concentração no topo da cadeia alimentar.',
        icon: 'eco',
      },
      {
        id: 'em5-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Funções Orgânicas Essenciais',
        text: 'Álcool (OH em carbono saturado), fenol (OH ligado diretamente ao anel aromático), ácido carboxílico (COOH), éster (C(=O)–O–C), amina (nitrogênio ligado a carbono sem carbonila adjacente) e amida (C(=O)–N). Aminas/amidas podem ter substituintes no nitrogênio.',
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
        'Esta unidade apresenta três tópicos da matriz de Ciências da Natureza: ecologia, funções orgânicas e eletrodinâmica. Estude cada um separadamente e use os exemplos para conectar conceitos à vida cotidiana.',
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
          body: 'Atenção à inversão de sentido: A energia disponível tende a diminuir nos níveis tróficos; 10% é uma aproximação didática, não uma constante. Biomagnificação é o aumento da concentração de determinados contaminantes persistentes (como metilmercúrio e DDT) ao longo da cadeia. Não ocorre com todo poluente.',
        },
        {
          "id": "em5-r1",
          "type": "concept",
          "title": "Química — identificar funções orgânicas",
          "body": "Procure o grupo funcional antes de contar carbonos. CH₃CH₂OH: álcool (OH em carbono saturado); C₆H₅OH: fenol; CH₃COOH: ácido carboxílico; CH₃COOCH₃: éster; CH₃CONH₂: amida; CH₃NH₂: amina. Ácido e éster têm dois oxigênios, mas o ácido possui OH na carboxila e o éster possui O ligado a outro carbono."
        },
        {
          "id": "em5-r2",
          "type": "example",
          "title": "Ecologia — caminho do nitrogênio ao oxigênio",
          "body": "Nutrientes em excesso favorecem crescimento de algas; a biomassa e matéria orgânica aumentam. Decomposição por microrganismos aeróbios consome oxigênio dissolvido. Hipóxia prejudica organismos aquáticos. Tratamento de esgoto e manejo de fertilizantes reduzem a entrada de nutrientes."
        },
        {
          "id": "em5-r3",
          "type": "example",
          "title": "Física — energia elétrica resolvida",
          "body": "Um aparelho de 1200 W fica ligado por 30 min/dia durante 10 dias. P=1,2 kW; t=0,5×10=5 h; E=1,2×5=6 kWh. A custo hipotético de R$ 0,80/kWh, resulta R$ 4,80 sem tarifas adicionais. P mede taxa de uso de energia; kWh mede energia, não potência."
        },
        {
          "id": "em5-r4",
          "type": "application",
          "title": "Aplicação — circuito e segurança",
          "body": "Dois resistores iguais em paralelo têm resistência equivalente R/2; em série, 2R. Para uma fonte ideal de tensão fixa, a corrente total é maior no paralelo. Use apenas o simulador ou circuitos didáticos de baixa tensão; não teste em tomada ou chuveiro real.",
          "items": [
            {
              "label": "Série",
              "text": "Mesma corrente; R_eq=R₁+R₂."
            },
            {
              "label": "Paralelo",
              "text": "Mesma tensão; 1/R_eq=1/R₁+1/R₂."
            },
            {
              "label": "Energia",
              "text": "E=P·t, kWh com kW e horas."
            }
          ]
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
          '(Questão autoral de prática) Um chuveiro de 4.800 W é usado por 15 minutos por dia durante 30 dias. Se o kWh custa R$ 0,80, qual será o gasto mensal aproximado apenas com esse chuveiro?',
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
      {
        "id": 3,
        "topic": "Funções orgânicas",
        "question": "A molécula CH₃–C(=O)–O–CH₃ pertence a qual função?",
        "options": [
          {
            "id": "em5-q3a",
            "letter": "A",
            "text": "Álcool"
          },
          {
            "id": "em5-q3b",
            "letter": "B",
            "text": "Éster"
          },
          {
            "id": "em5-q3c",
            "letter": "C",
            "text": "Ácido carboxílico"
          },
          {
            "id": "em5-q3d",
            "letter": "D",
            "text": "Amida"
          }
        ],
        "correctOptionId": "em5-q3b",
        "explanation": "A carbonila ligada a oxigênio que se liga a outro carbono caracteriza éster.",
        "confusionDiagnosis": "Confundir éster com ácido, que teria OH ligado à carbonila."
      },
      {
        "id": 4,
        "topic": "Resistência equivalente",
        "question": "Dois resistores de 12 Ω são conectados em paralelo. Qual a resistência equivalente?",
        "options": [
          {
            "id": "em5-q4a",
            "letter": "A",
            "text": "24 Ω"
          },
          {
            "id": "em5-q4b",
            "letter": "B",
            "text": "12 Ω"
          },
          {
            "id": "em5-q4c",
            "letter": "C",
            "text": "6 Ω"
          },
          {
            "id": "em5-q4d",
            "letter": "D",
            "text": "144 Ω"
          }
        ],
        "correctOptionId": "em5-q4c",
        "explanation": "1/R_eq=1/12+1/12=1/6; R_eq=6 Ω.",
        "confusionDiagnosis": "Somar resistências em paralelo como se fossem série."
      },
      {
        "id": 5,
        "topic": "Biomagnificação",
        "question": "Em uma cadeia contaminada por metilmercúrio, por que predadores de topo podem acumular concentrações maiores?",
        "options": [
          {
            "id": "em5-q5a",
            "letter": "A",
            "text": "Consomem muitos organismos contaminados e o composto é eliminado lentamente"
          },
          {
            "id": "em5-q5b",
            "letter": "B",
            "text": "Produzem mercúrio ao respirar"
          },
          {
            "id": "em5-q5c",
            "letter": "C",
            "text": "Recebem toda energia do nível anterior"
          },
          {
            "id": "em5-q5d",
            "letter": "D",
            "text": "Transformam oxigênio em metal"
          }
        ],
        "correctOptionId": "em5-q5a",
        "explanation": "O contaminante pode persistir nos tecidos e aumentar de concentração ao longo das relações alimentares.",
        "confusionDiagnosis": "Confundir transferência de contaminante com fluxo de energia."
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
    sourceVerification: 'Referência: Cartilha da redação Enem 2026 (Inep) · critérios oficiais, exemplos autorais',
    sessionObjective:
      'Compreender os critérios do Inep, planejar uma tese com argumentos e elaborar intervenção relacionada ao problema e respeitosa dos direitos humanos. Quatro parágrafos são uma opção de organização.',
    simpleAnalogy:
      'A redação do ENEM não é uma prova de "escrever bonito": é um checklist técnico de 5 caixas de 200 pontos cada. A presença de elementos de intervenção e conectivos não garante pontuação: é preciso avaliar a adequação, a coerência e o desenvolvimento do texto inteiro.',
    examTip:
      'Para planejar uma intervenção detalhada e articulada ao texto, confira cinco elementos: 1) Agente (quem), 2) Ação (o quê), 3) Meio/Modo (por meio de quê), 4) Finalidade (para quê) e 5) Detalhamento de um deles!',
    summaryPoints: [
      {
        id: 'em6-s1',
        timestamp: 60,
        formattedTime: '01:00',
        title: 'C1 e C2 (400 pts): Norma Culta + Tema & Repertório Produtivo',
        text: 'C1 avalia domínio da modalidade escrita formal; a pontuação depende do desempenho global, não de uma cota simples de erros. C2 exige abordagem completa do tema (todas as palavras-chave da frase!) + repertório legitimado, pertinente e produtivo.',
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
        title: 'C4 (200 pts): Coesão e Relações de Sentido',
        text: 'Use operadores e retomadas que expressem relações coerentes (causa, contraste, conclusão e adição). Não há garantia de nota pelo número de conectivos.',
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
        'A redação do Enem vale até 1.000 pontos e possui cinco competências. Pesos de processos seletivos variam conforme o edital. Baseada na Cartilha Oficial do Participante (Inep/MEC), esta aula traduz as 5 competências em um roteiro replicável de 4 parágrafos (Introdução, D1, D2 e Conclusão).',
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
          title: 'Exemplo de conclusão com cinco elementos da intervenção',
          body: '"Portanto, o Ministério da Educação [AGENTE] — órgão responsável pela formulação de políticas pedagógicas nacionais [DETALHAMENTO] — deve implementar oficinas de educação financeira e digital [AÇÃO], por meio da atualização curricular e parcerias com escolas públicas [MEIO/MODO], a fim de preparar jovens para escolhas conscientes no mercado [FINALIDADE]." O exemplo identifica os elementos; a pontuação depende da adequação ao tema, do desenvolvimento e dos direitos humanos.',
        },
        {
          "id": "em6-r1",
          "type": "concept",
          "title": "Planeje a tese antes de escrever",
          "body": "Tema autoral: desafios para reduzir o desperdício de alimentos. Recorte: desperdício nas etapas de consumo e distribuição. Tese: planejamento doméstico insuficiente e falhas na destinação de excedentes agravam o problema. Cada argumento precisa responder ao tema, ter explicação e sustentar uma conclusão."
        },
        {
          "id": "em6-r2",
          "type": "example",
          "title": "Argumento desenvolvido — exemplo autoral",
          "body": "A compra sem planejamento pode aumentar sobras porque consumidores adquirem produtos além da necessidade. A ausência de conservação adequada acelera a perda de alimentos. Assim, ações de orientação e organização das compras podem atuar na origem do desperdício. A relação causa–mecanismo–consequência é mais útil que uma citação solta."
        },
        {
          "id": "em6-r3",
          "type": "application",
          "title": "Treino progressivo — antes da redação completa",
          "body": "Em 10 min, delimite tema e tese; em 15 min, desenvolva um argumento com justificativa concreta; em 10 min, esboce intervenção ligada à causa; nos últimos 5 min, releia concordância, repetição, coerência e direitos humanos. Compare o esboço à Cartilha do Inep; não atribua nota automática sem avaliação do texto inteiro.",
          "items": [
            {
              "label": "Tese",
              "text": "Ponto de vista que responde ao tema."
            },
            {
              "label": "Argumento",
              "text": "Justificativa conectada à tese."
            },
            {
              "label": "Intervenção",
              "text": "Ação articulada ao problema, respeitando direitos humanos."
            }
          ]
        },
      ],
    },
    flashcards: [
      { front: 'Quais são os 5 elementos obrigatórios da Competência 5 (Proposta de Intervenção)?', back: 'Agente, Ação, Meio/Modo, Finalidade (efeito) e Detalhamento.' },
      { front: 'O que favorece a coesão na C4?', back: 'Usar operadores e retomadas coerentes dentro e entre os parágrafos; nenhum número de conectivos garante nota.' },
      { front: 'O que torna um repertório "produtivo" na Competência 2?', back: 'Quando ele não é apenas citado de enfeite, mas explicitamente conectado à tese e ao problema discutido no parágrafo.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Competência 5 · Proposta de Intervenção',
        question:
          'Leia a proposta: "O Governo Federal deve ampliar o acesso à internet gratuita em escolas rurais por meio de parcerias com operadoras, a fim de reduzir a desigualdade educacional." Qual elemento da intervenção ainda não está explicitado?',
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
          'Confundir finalidade com detalhamento de um dos elementos. O exemplo isolado não permite prever a nota da competência.',
      },
      {
        id: 2,
        topic: 'Competência 2 · Repertório Produtivo',
        question:
          'Qual situação caracteriza um repertório "legitimado, pertinente e produtivo" segundo a Cartilha do Inep?',
        options: [
          { id: 'em6-q2a', letter: 'A', text: 'Copiar um dado estatístico diretamente dos textos motivadores.' },
          { id: 'em6-q2b', letter: 'B', text: 'Relacionar um direito social previsto no art. 6º da Constituição ao problema discutido, explicando o vínculo com a tese.' },
          { id: 'em6-q2c', letter: 'C', text: 'Citar uma frase famosa sem relacioná-la com o restante do parágrafo.' },
          { id: 'em6-q2d', letter: 'D', text: 'Usar apenas experiências pessoais sem base sociocultural.' },
        ],
        correctOptionId: 'em6-q2b',
        explanation:
          'A CF/88 é legitimada (área do Direito), pertinente ao tema e produtiva quando articulada diretamente à argumentação do parágrafo.',
        confusionDiagnosis:
          'Repertório "de bolso" jogado no texto sem conexão com a tese perde produtividade na C2/C3.',
      },
      {
        "id": 3,
        "topic": "Projeto de texto",
        "question": "A tese afirma que desperdício decorre de má conservação e compras sem planejamento. Qual desenvolvimento está mais coerente?",
        "options": [
          {
            "id": "em6-q3a",
            "letter": "A",
            "text": "Narrar uma viagem sem conexão"
          },
          {
            "id": "em6-q3b",
            "letter": "B",
            "text": "Explicar conservação, compras e consequências"
          },
          {
            "id": "em6-q3c",
            "letter": "C",
            "text": "Falar apenas de tecnologia sem relação"
          },
          {
            "id": "em6-q3d",
            "letter": "D",
            "text": "Repetir a tese integralmente"
          }
        ],
        "correctOptionId": "em6-q3b",
        "explanation": "O argumento desenvolve as causas propostas e explica como se relacionam ao problema.",
        "confusionDiagnosis": "Confundir repetição da tese com desenvolvimento."
      },
      {
        "id": 4,
        "topic": "Coesão",
        "question": "Complete: “A família planejou as compras; ___, armazenou os alimentos de forma inadequada.” Qual conectivo expressa contraste?",
        "options": [
          {
            "id": "em6-q4a",
            "letter": "A",
            "text": "Portanto"
          },
          {
            "id": "em6-q4b",
            "letter": "B",
            "text": "Porque"
          },
          {
            "id": "em6-q4c",
            "letter": "C",
            "text": "Contudo"
          },
          {
            "id": "em6-q4d",
            "letter": "D",
            "text": "Além disso"
          }
        ],
        "correctOptionId": "em6-q4c",
        "explanation": "Contudo marca contraste entre o planejamento e a falha de conservação.",
        "confusionDiagnosis": "Escolher conectivo sem verificar a relação de sentido."
      },
    ],
  },
};
