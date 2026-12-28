import type { RichModuleLesson } from '../admRealLessons';

/**
 * Trilha Real Inglês — Foco Exclusivo e Profundo em CEFR A2 (5 unidades) e CEFR B1 (5 unidades)
 * Linguagem simples, prática e completa (zero jargão acadêmico desnecessário).
 * Base curricular verificada: Cambridge English Grammar Profile (EGP), Council of Europe CEFR A2–B1 e British Council.
 */
export const ENGLISH_REAL_LESSONS: Record<string, RichModuleLesson> = {
  // ========================== NÍVEL A2 (5 UNIDADES) ==========================
  'eng-mod-1': {
    moduleId: 'eng-mod-1',
    disciplineCode: 'ENG-A2',
    discipline: 'Inglês · A2 (Unidade 1/5)',
    topic: 'Presente Simples vs. Contínuo: Rotina, Trabalho e o que está acontecendo agora',
    estimatedDuration: '25 min',
    youtubeQuery: 'Present Simple vs Present Continuous English A2 lesson clear explanation',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR A2 · British Council',
    sessionObjective:
      'Nunca mais misturar "I work" com "I am working" — entender na prática quando falar de rotina fixa vs. ação temporária ou agora.',
    simpleAnalogy:
      'Present Simple é o seu "crachá" (quem você é e o que faz todo dia: "I work at Inapel"). Present Continuous é uma "foto de agora ou desta semana" ("I am studying for my exam this week").',
    examTip:
      'Verbos de sentimento/estado (know, want, need, understand, believe) quase nunca vão para -ing: diga "I understand now", e não "I am understanding".',
    summaryPoints: [
      { id: 'ea1-s1', timestamp: 60, formattedTime: '01:00', title: 'Rotina e fatos (Present Simple)', text: 'Use para hábitos e verdades: "I wake up at 6:20", "She works in Jundiaí". Lembre do -s em he/she/it!', icon: 'repeat' },
      { id: 'ea1-s2', timestamp: 360, formattedTime: '06:00', title: 'Agora ou fase temporária (Present Continuous)', text: 'Use am/is/are + verbo-ing para o que acontece agora ou neste mês: "I\'m taking ADM classes this semester."', icon: 'bolt' },
      { id: 'ea1-s3', timestamp: 720, formattedTime: '12:00', title: 'Verbos que não gostam de -ing (State Verbs)', text: 'Want, need, know, like, love, prefer, understand ficam no Present Simple mesmo falando de agora.', icon: 'block' },
    ],
    writtenLesson: {
      intro: 'Um dos erros mais comuns de quem está no A2 é usar "-ing" para tudo ou esquecer o "do/does" nas perguntas. Dominar essa diferença limpa metade dos erros da sua fala.',
      blocks: [
        {
          id: 'ea1-b1',
          type: 'comparison',
          title: 'Rotina fixa vs. Momento atual',
          body: 'Compare as duas frases e veja como o sentido muda na hora:',
          items: [
            { label: 'Present Simple (sempre / rotina)', text: '"I live in Jundiaí and I take the bus to work every day."' },
            { label: 'Present Continuous (agora / temporário)', text: '"I\'m staying at my cousin\'s house this week while my room is being painted."' },
          ],
        },
        {
          id: 'ea1-b2',
          type: 'example',
          title: 'Perguntas sem travar (Do / Does vs. Are / Is)',
          body: 'Rotina usa DO/DOES: "Do you work on Saturdays?" / "Does he speak English?". Ação agora usa AM/IS/ARE: "Are you working right now?".',
        },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença entre "I work here" e "I\'m working here"?', back: '"I work here" = emprego fixo/rotina. "I\'m working here" = temporário ou exatamente agora.' },
      { front: 'Por que "I am knowing the answer" está errado?', back: '"Know" é verbo de estado mental → sempre "I know the answer".' },
      { front: 'Como perguntar se alguém fala inglês no dia a dia?', back: '"Do you speak English?" (rotina/habilidade → usa DO).' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Present Simple vs. Continuous',
        question: 'Complete: "Normally I _______ coffee, but today I _______ green tea."',
        options: [
          { id: 'ea1-q1a', letter: 'A', text: 'drink / am drinking' },
          { id: 'ea1-q1b', letter: 'B', text: 'am drinking / drink' },
          { id: 'ea1-q1c', letter: 'C', text: 'drinks / drinking' },
          { id: 'ea1-q1d', letter: 'D', text: 'drink / drink' },
        ],
        correctOptionId: 'ea1-q1a',
        explanation: '"Normally" indica rotina (drink); "today" indica exceção temporária (am drinking).',
        confusionDiagnosis: 'Usar a mesma forma para rotina e exceção de hoje.',
      },
      {
        id: 2,
        topic: 'State Verbs (A2)',
        question: 'Qual frase está natural e correta em inglês?',
        options: [
          { id: 'ea1-q2a', letter: 'A', text: 'I am needing a new pair of glasses.' },
          { id: 'ea1-q2b', letter: 'B', text: 'I need a new pair of glasses.' },
          { id: 'ea1-q2c', letter: 'C', text: 'I am understanding your point now.' },
          { id: 'ea1-q2d', letter: 'D', text: 'Does she is working today?' },
        ],
        correctOptionId: 'ea1-q2b',
        explanation: '"Need" e "understand" são verbos de estado (normalmente não usam -ing), e "Does she is working?" mistura dois auxiliares incompatíveis (does + is). Logo, apenas "I need a new pair of glasses." está correta.',
        confusionDiagnosis: 'Traduzir "estou precisando" literalmente como "I am needing".',
      },
    ],
  },

  'eng-mod-2': {
    moduleId: 'eng-mod-2',
    disciplineCode: 'ENG-A2',
    discipline: 'Inglês · A2 (Unidade 2/5)',
    topic: 'Passado Simples vs. Passado Contínuo: Contando Histórias Sem Travar',
    estimatedDuration: '30 min',
    youtubeQuery: 'Past Simple vs Past Continuous storytelling English A2 lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR A2 · British Council',
    sessionObjective: 'Combinar Past Simple e Past Continuous para contar o que aconteceu no seu dia ou trabalho com naturalidade.',
    simpleAnalogy: 'Pense numa cena de filme: o Past Continuous é o que estava rolando ao fundo ("I was checking the invoices...") e o Past Simple é o que interrompeu ("...when the lights went out").',
    examTip: 'Quando usar "did" na pergunta ou negativa ("Did you go?", "I didn\'t see"), o verbo principal volta para a forma normal — nunca diga "Did you went?".',
    summaryPoints: [
      { id: 'ea2-s1', timestamp: 90, formattedTime: '01:30', title: 'Past Simple (ação concluída)', text: 'Regulares ganham -ed (worked, studied); irregulares mudam (go→went, see→saw, buy→bought, take→took).', icon: 'history' },
      { id: 'ea2-s2', timestamp: 420, formattedTime: '07:00', title: 'Past Continuous (ação em andamento)', text: 'was/were + verbo-ing: descreve o cenário ou uma ação interrompida no passado.', icon: 'movie' },
      { id: 'ea2-s3', timestamp: 780, formattedTime: '13:00', title: 'While vs. When', text: 'Dica simples: "While" geralmente vem antes da ação longa (While I was walking...); "When" geralmente antes da interrupção (when it started to rain).', icon: 'schedule' },
    ],
    writtenLesson: {
      intro: 'No nível A2, contar um acontecimento no passado com começo, meio e fim é essencial. O segredo é juntar o "pano de fundo" (was/were + -ing) com o "fato pontual" (Past Simple).',
      blocks: [
        {
          id: 'ea2-b1',
          type: 'example',
          title: 'Contando um imprevisto real',
          body: '"While I was organizing the spreadsheets yesterday, my computer froze and I lost 10 minutes of work." — Ação longa ao fundo: was organizing. Interrupções: froze, lost.',
        },
      ],
    },
    flashcards: [
      { front: 'Por que "Did you went to work yesterday?" está errado?', back: 'Quando usamos "did", o verbo volta ao normal: "Did you go to work yesterday?".' },
      { front: 'Qual a diferença entre "While" e "When" numa história?', back: '"While" puxa a ação longa (was/were + -ing); "When" puxa o corte/interrupção (Past Simple).' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Past Continuous + Past Simple',
        question: 'Complete: "I _______ home from work when I _______ an old friend on the bus."',
        options: [
          { id: 'ea2-q1a', letter: 'A', text: 'was going / met' },
          { id: 'ea2-q1b', letter: 'B', text: 'went / was meeting' },
          { id: 'ea2-q1c', letter: 'C', text: 'was go / met' },
          { id: 'ea2-q1d', letter: 'D', text: 'going / meet' },
        ],
        correctOptionId: 'ea2-q1a',
        explanation: 'Ir para casa estava em andamento (was going) quando encontrar o amigo aconteceu (met).',
        confusionDiagnosis: 'Inverter o cenário com a ação pontual.',
      },
    ],
  },

  'eng-mod-3': {
    moduleId: 'eng-mod-3',
    disciplineCode: 'ENG-A2',
    discipline: 'Inglês · A2 (Unidade 3/5)',
    topic: 'Falando de Futuro (going to / will / Present Continuous) + Hábitos (used to)',
    estimatedDuration: '25 min',
    youtubeQuery: 'Going to vs Will vs Present Continuous future English A2 lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR A2 · British Council',
    sessionObjective: 'Escolher o jeito certo de falar de futuro sem traduzir tudo com "will", e falar de hábitos antigos com "used to".',
    simpleAnalogy: '"Will" é reação na hora ("Deixa que eu atendo!"). "Going to" é plano seu ("Vou terminar a faculdade"). Present Continuous é evento já marcado na agenda ("Tenho exame dia 6 às 16h").',
    examTip: 'Não use "will" para um compromisso que já está marcado na sua agenda com dia e hora — use Present Continuous ("I\'m seeing the doctor on Jan 6th").',
    summaryPoints: [
      { id: 'ea3-s1', timestamp: 90, formattedTime: '01:30', title: 'WILL = decisão na hora / promessa', text: '"The phone is ringing — I\'ll get it!" / "I promise I\'ll send the file tonight."', icon: 'flash_on' },
      { id: 'ea3-s2', timestamp: 420, formattedTime: '07:00', title: 'GOING TO = intenção / plano', text: '"I\'m going to save money in 2027." Também serve para previsão com sinal visível ("Look at those clouds, it\'s going to rain").', icon: 'flag' },
      { id: 'ea3-s3', timestamp: 780, formattedTime: '13:00', title: 'USED TO = eu costumava (e não faço mais)', text: '"I used to sleep at 1 a.m." Na pergunta/negativa perde o -d: "Did you use to...?"', icon: 'history_toggle_off' },
    ],
    writtenLesson: {
      intro: 'Em português usamos "vou fazer" para quase tudo. Em inglês, escolher entre will, going to e Present Continuous mostra na hora se você decidiu agora ou se já estava planejado.',
      blocks: [
        {
          id: 'ea3-b1',
          type: 'comparison',
          title: 'Os 3 futuros em 1 olhada',
          body: 'Regra prática do dia a dia:',
          items: [
            { label: 'Decidiu AGORA → WILL', text: '"Oh, we\'re out of water. I\'ll grab a bottle."' },
            { label: 'Já planejou → GOING TO', text: '"I\'m going to cancel my gym membership tomorrow."' },
            { label: 'Marcado com hora → PRESENT CONT.', text: '"I\'m taking my chest exam on January 6th at 4 p.m."' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Quando usar "will" em vez de "going to"?', back: 'Quando você decide na hora da fala, oferece ajuda ou faz uma promessa ("I\'ll help you with that!").' },
      { front: 'Como dizer "eu costumava morar lá" e perguntar "você costumava..."?', back: '"I used to live there." / "Did you use to live there?" (sem o -d na pergunta).' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Future Forms (A2)',
        question: 'Um amigo diz: "My bag is super heavy!" Você oferece ajuda na hora: "Give it to me, I _______ carry it for you."',
        options: [
          { id: 'ea3-q1a', letter: 'A', text: "'ll (will)" },
          { id: 'ea3-q1b', letter: 'B', text: "'m going to" },
          { id: 'ea3-q1c', letter: 'C', text: 'carry' },
          { id: 'ea3-q1d', letter: 'D', text: 'used to' },
        ],
        correctOptionId: 'ea3-q1a',
        explanation: 'Oferta espontânea no momento da fala → sempre "will" ("I\'ll carry it").',
        confusionDiagnosis: 'Usar "going to" para uma reação imediata.',
      },
    ],
  },

  'eng-mod-4': {
    moduleId: 'eng-mod-4',
    disciplineCode: 'ENG-A2',
    discipline: 'Inglês · A2 (Unidade 4/5)',
    topic: 'Comparativos, Superlativos & Quantidades (much / many / a lot of / too / enough)',
    estimatedDuration: '25 min',
    youtubeQuery: 'Comparatives Superlatives Much Many Too Enough English A2 lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR A2 · British Council',
    sessionObjective: 'Comparar preços, rotas e opções sem errar ("cheaper" vs. "more expensive") e usar corretamente much, many, too e enough.',
    simpleAnalogy: 'Palavra curta ganha rabinho (-er / -est: fast → faster → the fastest). Palavra comprida ganha "more / the most" antes (expensive → more expensive). E nunca misture os dois ("more faster" não existe!).',
    examTip: 'Atenção à posição de ENOUGH: vem DEPOIS do adjetivo ("old enough", "fast enough"), mas ANTES do substantivo ("enough money", "enough time")!',
    summaryPoints: [
      { id: 'ea4-s1', timestamp: 90, formattedTime: '01:30', title: 'Comparativo e Superlativo + Irregulares', text: 'Curtos: -er / the -est. Longos: more / the most. Irregulares obrigatórios: good → better → the best; bad → worse → the worst.', icon: 'compare' },
      { id: 'ea4-s2', timestamp: 420, formattedTime: '07:00', title: 'Much (incontável) vs. Many (contável) vs. A lot of', text: 'Dinheiro, tempo, água = incontável (how much money?). Notas, dias, amigos = contável (how many days?). Na afirmativa, "a lot of" serve para tudo!', icon: 'calculate' },
      { id: 'ea4-s3', timestamp: 780, formattedTime: '13:00', title: 'Too (exagero negativo) vs. Enough (suficiente)', text: '"It\'s too expensive" (caro demais). "I don\'t have enough time" (tempo suficiente) / "It\'s good enough" (bom o suficiente).', icon: 'tune' },
    ],
    writtenLesson: {
      intro: 'No dia a dia você compara coisas o tempo todo: ônibus mais rápido, óculos mais barato, tempo suficiente para estudar. Este módulo fecha os detalhes essenciais do A2.',
      blocks: [
        {
          id: 'ea4-b1',
          type: 'comparison',
          title: 'Posição de ENOUGH (erro #1 no A2)',
          body: 'Decore estes dois exemplos e nunca mais erre:',
          items: [
            { label: 'ENOUGH + Substantivo', text: '"I have enough money" / "Do we have enough time?"' },
            { label: 'Adjetivo + ENOUGH', text: '"The room is quiet enough" / "Is the coffee hot enough?"' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Qual a posição correta de "enough" com "money" e com "good"?', back: '"enough money" (antes de substantivo) e "good enough" (depois de adjetivo).' },
      { front: 'Qual o comparativo e superlativo de "good" e "bad"?', back: 'good → better → the best | bad → worse → the worst.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Enough & Too (A2)',
        question: 'Escolha a frase correta:',
        options: [
          { id: 'ea4-q1a', letter: 'A', text: 'This jacket isn\'t enough warm for winter.' },
          { id: 'ea4-q1b', letter: 'B', text: 'This jacket isn\'t warm enough for winter.' },
          { id: 'ea4-q1c', letter: 'C', text: 'I don\'t have many money to buy it.' },
          { id: 'ea4-q1d', letter: 'D', text: 'This bus is more faster than the train.' },
        ],
        correctOptionId: 'ea4-q1b',
        explanation: 'Com adjetivos, "enough" vem depois ("warm enough"). Em C, "money" é incontável (usa "much", não "many"); em D, "more faster" é redundante (o correto é "faster").',
        confusionDiagnosis: 'Traduzir "suficientemente quente" na ordem do português ("enough warm").',
      },
    ],
  },

  'eng-mod-5': {
    moduleId: 'eng-mod-5',
    disciplineCode: 'ENG-A2',
    discipline: 'Inglês · A2 (Unidade 5/5 · Fechamento A2)',
    topic: 'Modais do Dia a Dia (must / have to / should) & Condicionais Zero e 1ª',
    estimatedDuration: '30 min',
    youtubeQuery: 'Must vs Have to Should and First Conditional English A2 B1 lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR A2–B1 Bridge',
    sessionObjective: 'Diferenciar proibição ("mustn\'t") de opção ("don\'t have to"), dar conselhos com "should" e montar condições reais com "if" e "unless".',
    simpleAnalogy: '"You mustn\'t park here" = proibido, leva multa! "You don\'t have to wear a tie" = opcional, você escolhe.',
    examTip: 'Na 1ª Condicional, não usamos "will" na oração com "if": diga "If it rains, I\'ll take an umbrella" (jamais "If it will rain...").',
    summaryPoints: [
      { id: 'ea5-s1', timestamp: 90, formattedTime: '01:30', title: "Mustn't (Proibido) vs. Don't have to (Opcional)", text: 'Na afirmativa, must e have to são parecidos; na negativa viram opostos completos!', icon: 'rule' },
      { id: 'ea5-s2', timestamp: 420, formattedTime: '07:00', title: 'Should = conselho amigável', text: '"You should sleep earlier" (você deveria dormir mais cedo — conselho, não ordem).', icon: 'tips_and_updates' },
      { id: 'ea5-s3', timestamp: 780, formattedTime: '13:00', title: '1ª Condicional (If + Presente, Will + Verbo)', text: 'Para causas e efeitos reais no futuro: "If I study 25 min a day, my English will improve fast."', icon: 'call_split' },
    ],
    writtenLesson: {
      intro: 'Esta unidade fecha o nível A2 e prepara sua entrada no B1. Você vai dominar regras, conselhos e planos condicionais do dia a dia.',
      blocks: [
        {
          id: 'ea5-b1',
          type: 'comparison',
          title: 'Proibição vs. Sem obrigação',
          body: 'Duas frases que todo aluno confunde até ver o exemplo:',
          items: [
            { label: "MUSTN'T (Proibido)", text: '"You mustn\'t share your bank password."' },
            { label: "DON'T HAVE TO (Não precisa)", text: '"You don\'t have to pay today — the due date is next week."' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença entre "mustn\'t" e "don\'t have to"?', back: '"mustn\'t" = proibido; "don\'t have to" = opcional / não é obrigatório.' },
      { front: 'Qual o erro em "If I will have time, I will study"?', back: 'Não se usa "will" depois de "if". Correto: "If I have time, I\'ll study."' },
    ],
    exercises: [
      {
        id: 1,
        topic: "Modals: mustn't vs. don't have to",
        question: 'The museum is free on Sundays, so you _______ buy a ticket.',
        options: [
          { id: 'ea5-q1a', letter: 'A', text: "mustn't" },
          { id: 'ea5-q1b', letter: 'B', text: "don't have to" },
          { id: 'ea5-q1c', letter: 'C', text: 'must' },
          { id: 'ea5-q1d', letter: 'D', text: "shouldn't" },
        ],
        correctOptionId: 'ea5-q1b',
        explanation: 'Se é gratuito, você não é obrigado a pagar ("don\'t have to").',
        confusionDiagnosis: 'Confundir "não precisa" com "é proibido".',
      },
    ],
  },

  // ========================== NÍVEL B1 (5 UNIDADES) ==========================
  'eng-mod-6': {
    moduleId: 'eng-mod-6',
    disciplineCode: 'ENG-B1',
    discipline: 'Inglês · B1 (Unidade 1/5)',
    topic: 'Present Perfect vs. Past Simple: O Divisor de Águas do B1 (for, since, already, yet)',
    estimatedDuration: '35 min',
    youtubeQuery: 'Present Perfect vs Past Simple Cambridge B1 lesson explained clearly',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1 Core',
    sessionObjective: 'Entender de uma vez por todas quando usar "I have done" vs. "I did" usando a regra simples do tempo aberto vs. fechado.',
    simpleAnalogy: 'Se o tempo JÁ FECHOU (yesterday, last week, in 2024), use Past Simple. Se o tempo AINDA ESTÁ ABERTO ou o efeito importa AGORA ("I\'ve lost my keys", "I\'ve lived here since 2020"), use Present Perfect.',
    examTip: 'Nunca junte Present Perfect com tempo fechado: "I have seen him yesterday" está errado — diga "I saw him yesterday".',
    summaryPoints: [
      { id: 'eb1-s1', timestamp: 90, formattedTime: '01:30', title: 'Tempo fechado vs. Ponte com o agora', text: 'Past Simple = capítulo encerrado ("I paid it yesterday"). Present Perfect = conectado ao presente ("I\'ve already paid it").', icon: 'timeline' },
      { id: 'eb1-s2', timestamp: 420, formattedTime: '07:00', title: 'For (duração) vs. Since (início)', text: '"for 2 years" (quanto tempo durou) vs. "since 2024" (quando começou).', icon: 'hourglass_top' },
      { id: 'eb1-s3', timestamp: 780, formattedTime: '13:00', title: 'Just / Already / Yet', text: '"Just" (acabou de acontecer), "already" (já — afirmativa), "yet" (ainda/já — final de negativa e pergunta).', icon: 'update' },
    ],
    writtenLesson: {
      intro: 'Present Perfect é a primeira grande virada do nível B1. Em português não temos um tempo igualzinho, por isso a regra de "tempo fechado vs. aberto" resolve 95% das dúvidas.',
      blocks: [
        {
          id: 'eb1-b1',
          type: 'comparison',
          title: 'Veja como muda a história',
          body: 'Mesma empresa, dois significados opostos:',
          items: [
            { label: 'Past Simple (não trabalha mais)', text: '"I worked at Inapel for 2 years."' },
            { label: 'Present Perfect (continua lá hoje)', text: '"I have worked at Inapel since 2025."' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Por que "I have finished yesterday" está errado?', back: '"Yesterday" é tempo fechado → exige Past Simple ("I finished yesterday").' },
      { front: 'Quando usar "for" e quando usar "since"?', back: '"For" + duração (for 3 months). "Since" + ponto de início (since Monday).' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Present Perfect vs. Past Simple',
        question: 'Complete: "I _______ in Jundiaí since 2020, and last year I _______ my current job."',
        options: [
          { id: 'eb1-q1a', letter: 'A', text: 'lived / have started' },
          { id: 'eb1-q1b', letter: 'B', text: 'have lived / started' },
          { id: 'eb1-q1c', letter: 'C', text: 'live / started' },
          { id: 'eb1-q1d', letter: 'D', text: 'have lived / have started' },
        ],
        correctOptionId: 'eb1-q1b',
        explanation: '"since 2020" conecta ao presente (have lived); "last year" fechou no passado (started).',
        confusionDiagnosis: 'Usar "I live since 2020" traduzindo do português ("moro desde 2020").',
      },
    ],
  },

  'eng-mod-7': {
    moduleId: 'eng-mod-7',
    disciplineCode: 'ENG-B1',
    discipline: 'Inglês · B1 (Unidade 2/5)',
    topic: 'Perguntas Indiretas Polidas & Conversa Natural no Trabalho',
    estimatedDuration: '30 min',
    youtubeQuery: 'Indirect Questions Polite English B1 conversation lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1 Criterial Feature',
    sessionObjective: 'Fazer perguntas e pedidos educados sem soar seco ("Could you tell me where...?") e usar expressões naturais de conversa.',
    simpleAnalogy: 'Em "Could you tell me where the station is?", a primeira metade ("Could you tell me") já faz o papel de pergunta — então a segunda metade fica na ordem normal ("the station is", não "is the station").',
    examTip: 'Nunca use "do/does/did" dentro da pergunta indireta: diga "Do you know what time the meeting starts?" (e não "...what time does the meeting start?").',
    summaryPoints: [
      { id: 'eb2-s1', timestamp: 90, formattedTime: '01:30', title: 'Ordem normal na pergunta indireta', text: 'Direta: "Where is the HR office?" → Indireta: "Could you tell me where the HR office is?"', icon: 'help_outline' },
      { id: 'eb2-s2', timestamp: 420, formattedTime: '07:00', title: 'Perguntas de Sim/Não usam IF', text: 'Direta: "Did he send the email?" → Indireta: "Do you know if he sent the email?"', icon: 'chat' },
      { id: 'eb2-s3', timestamp: 780, formattedTime: '13:00', title: 'Expressões para soar natural', text: 'Use "Well...", "Actually...", "I didn\'t quite catch that" (não entendi direito, pode repetir?) em vez de dizer apenas "What?".', icon: 'record_voice_over' },
    ],
    writtenLesson: {
      intro: 'No B1, o segredo para soar educado e confiante com gringos ou colegas de trabalho é suavizar perguntas diretas usando aberturas como "Could you tell me..." e "I was wondering if...".',
      blocks: [
        {
          id: 'eb2-b1',
          type: 'comparison',
          title: 'Seco vs. Natural e Educado',
          body: 'Veja a diferença de tom:',
          items: [
            { label: 'Direto demais', text: '"What time does the bus leave?" / "Repeat that!"' },
            { label: 'Educado (B1)', text: '"Could you tell me what time the bus leaves?" / "Sorry, I didn\'t quite catch that — could you repeat it?"' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Transforme em pergunta indireta: "What time does the bank close?"', back: '"Could you tell me what time the bank closes?" (sem "does"!).' },
      { front: 'Como pedir educadamente para alguém repetir algo que você não ouviu?', back: '"Sorry, I didn\'t quite catch that. Could you say it again?"' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Indirect Questions (B1)',
        question: 'Qual opção está correta e natural?',
        options: [
          { id: 'eb2-q1a', letter: 'A', text: 'Do you know where is the HR office?' },
          { id: 'eb2-q1b', letter: 'B', text: 'Do you know where the HR office is?' },
          { id: 'eb2-q1c', letter: 'C', text: 'Could you tell me what time does it starts?' },
          { id: 'eb2-q1d', letter: 'D', text: 'Do you know did he arrive?' },
        ],
        correctOptionId: 'eb2-q1b',
        explanation: 'Após "Do you know", a frase segue ordem afirmativa: "where the HR office is".',
        confusionDiagnosis: 'Inverter sujeito e verbo dentro de pergunta indireta.',
      },
    ],
  },

  'eng-mod-8': {
    moduleId: 'eng-mod-8',
    disciplineCode: 'ENG-B1',
    discipline: 'Inglês · B1 (Unidade 3/5)',
    topic: 'Conectando Ideias (who / which / where) & Verbos com -ing vs. to',
    estimatedDuration: '30 min',
    youtubeQuery: 'Relative Clauses who which that and Gerund vs Infinitive B1 English',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1',
    sessionObjective: 'Juntar frases curtas com "who/which/that/where" e saber quando o segundo verbo pede "-ing" ou "to".',
    simpleAnalogy: 'Em "I stopped smoking", você parou de fumar para sempre. Em "I stopped to smoke", você parou o que estava fazendo PARA fumar. Um "-ing" ou "to" muda a história inteira!',
    examTip: 'Depois de "suggest", "enjoy", "avoid", "finish" e "look forward to", use SEMPRE -ing ("I look forward to hearing from you").',
    summaryPoints: [
      { id: 'eb3-s1', timestamp: 90, formattedTime: '01:30', title: 'Who (pessoa), Which (coisa), Where (lugar), Whose (posse)', text: '"The teacher who helped me...", "The app which saves my notes...", "The city where I live...".', icon: 'link' },
      { id: 'eb3-s2', timestamp: 420, formattedTime: '07:00', title: 'Verbos que pedem -ing vs. to', text: '-ing: enjoy, avoid, finish, suggest, mind. to + verbo: decide, hope, plan, afford, offer, promise.', icon: 'tune' },
      { id: 'eb3-s3', timestamp: 780, formattedTime: '13:00', title: 'Stop / Remember com sentidos diferentes', text: '"Remember to lock the door" (não esqueça de trancar) vs. "I remember locking it" (lembro da cena na memória).', icon: 'psychology' },
    ],
    writtenLesson: {
      intro: 'Quem está no A2 fala em frases soltas ("I have a friend. He works in SP."). No B1 você conecta tudo com fluidez ("I have a friend who works in SP.") e domina as combinações de verbos.',
      blocks: [
        {
          id: 'eb3-b1',
          type: 'comparison',
          title: 'Lista de bolso: -ing vs. to',
          body: 'Os verbos que mais aparecem em conversas e e-mails B1:',
          items: [
            { label: 'Sempre -ING', text: 'enjoy doing, avoid doing, finish doing, suggest doing, look forward to hearing.' },
            { label: 'Sempre TO + verbo', text: 'decide to go, plan to study, hope to pass, manage to finish, afford to buy.' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Qual o jeito certo após "look forward to" e "suggest"?', back: 'Sempre -ing: "I look forward to hearing from you" / "I suggest starting early".' },
      { front: 'Qual a diferença entre "stop doing" e "stop to do"?', back: '"stop doing" = parar o hábito; "stop to do" = fazer uma pausa PARA fazer algo.' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Verb Patterns (-ing vs. to)',
        question: 'Complete: "I look forward to _______ from you, and I suggest _______ on Monday."',
        options: [
          { id: 'eb3-q1a', letter: 'A', text: 'hear / start' },
          { id: 'eb3-q1b', letter: 'B', text: 'hearing / starting' },
          { id: 'eb3-q1c', letter: 'C', text: 'hear / to start' },
          { id: 'eb3-q1d', letter: 'D', text: 'hearing / to start' },
        ],
        correctOptionId: 'eb3-q1b',
        explanation: 'Em "look forward to", o "to" funciona como preposição (por isso exige verbo em -ing: "hearing"); já "suggest" rege verbo em -ing ("starting") ou oração com "that", nunca infinitivo ("suggest to start").',
        confusionDiagnosis: 'Traduzir "sugiro começar" como "suggest to start".',
      },
    ],
  },

  'eng-mod-9': {
    moduleId: 'eng-mod-9',
    disciplineCode: 'ENG-B1',
    discipline: 'Inglês · B1 (Unidade 4/5)',
    topic: 'Hipóteses (2ª Condicional), Contar o que Disseram (say/tell) & Voz Passiva',
    estimatedDuration: '35 min',
    youtubeQuery: 'Second Conditional Reported Speech and Passive Voice B1 English lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1',
    sessionObjective: 'Falar de cenários imaginários ("If I had..."), relatar o que o chefe/colega disse sem errar say/tell e entender a voz passiva em notícias e trabalho.',
    simpleAnalogy: 'Voz passiva foca no RESULTADO e não em quem fez: "The invoice was paid yesterday" (o que importa é que a fatura foi paga!).',
    examTip: 'Nunca escreva "He said me" nem "He told that": use "He told ME (that)..." ou "He said (that)...".',
    summaryPoints: [
      { id: 'eb4-s1', timestamp: 90, formattedTime: '01:30', title: '2ª Condicional (E se...?)', text: 'If + Passado Simples, would + verbo: "If I had more free time, I would travel more." Conselho: "If I were you, I\'d..."', icon: 'alt_route' },
      { id: 'eb4-s2', timestamp: 420, formattedTime: '07:00', title: 'Say vs. Tell ao relatar conversas', text: '"Tell" sempre pede a pessoa logo depois ("She told me..."). "Say" não pede pessoa direta ("She said that...").', icon: 'forum' },
      { id: 'eb4-s3', timestamp: 780, formattedTime: '13:00', title: 'Voz Passiva (be + 3ª coluna)', text: '"Invoices are checked every day" (presente) / "The report was sent at 9 a.m." (passado).', icon: 'swap_horiz' },
    ],
    writtenLesson: {
      intro: 'No B1 você já consegue imaginar cenários, repassar recados de reuniões e ler relatórios/notícias em inglês onde a voz passiva aparece o tempo inteiro.',
      blocks: [
        {
          id: 'eb4-b1',
          type: 'comparison',
          title: 'Say vs. Tell sem errar nunca mais',
          body: 'Olhe o que vem logo depois do verbo:',
          items: [
            { label: 'TELL + PESSOA', text: '"My manager told ME that the meeting moved to Friday."' },
            { label: 'SAY + (that) + frase', text: '"My manager said (that) the meeting moved to Friday."' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Qual a fórmula da 2ª Condicional (hipótese imaginária)?', back: 'If + Passado Simples, would + verbo normal ("If I lived closer, I would walk to work").' },
      { front: 'Qual a regra rápida entre "say" e "tell"?', back: '"Tell" exige a pessoa logo depois (told me); "say" não (said that...).' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Say vs. Tell (B1)',
        question: 'Qual frase relata corretamente uma conversa no trabalho?',
        options: [
          { id: 'eb4-q1a', letter: 'A', text: 'Sarah said me she would send the report.' },
          { id: 'eb4-q1b', letter: 'B', text: 'Sarah told me she would send the report.' },
          { id: 'eb4-q1c', letter: 'C', text: 'Sarah told that she would send the report.' },
          { id: 'eb4-q1d', letter: 'D', text: 'Sarah say me the report is ready.' },
        ],
        correctOptionId: 'eb4-q1b',
        explanation: '"Told me" está correto porque "tell" vem seguido da pessoa.',
        confusionDiagnosis: 'Escrever "said me" traduzindo "disse-me".',
      },
    ],
  },

  'eng-mod-10': {
    moduleId: 'eng-mod-10',
    disciplineCode: 'ENG-B1',
    discipline: 'Inglês · B1 (Unidade 5/5 · Fechamento B1)',
    topic: 'Deduções Lógicas (must/might/can\'t have) & Conectivos de Fluência (although / however / unless)',
    estimatedDuration: '35 min',
    youtubeQuery: 'Past Modals of Deduction must might cant have and Linking Words B1 English',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1 Mastery',
    sessionObjective: 'Fechar o nível B1 com autonomia: deduzir o que aconteceu com pistas e conectar argumentos com "although", "however", "despite" e "unless".',
    simpleAnalogy: 'Você acorda e vê a rua toda molhada → "It must have rained last night!" (quase certeza que choveu). Se a luz está apagada e ninguém atende → "They can\'t have stayed home!" (impossível terem ficado).',
    examTip: 'O oposto de "must have" (certeza que sim) é "can\'t have" (certeza que não) — nunca "mustn\'t have". E nunca escreva "Despite of"!',
    summaryPoints: [
      { id: 'eb5-s1', timestamp: 90, formattedTime: '01:30', title: 'Deduções sobre o passado', text: 'Quase certeza que sim: "must have + V3". Talvez: "might/could have + V3". Impossível: "can\'t have + V3".', icon: 'search' },
      { id: 'eb5-s2', timestamp: 420, formattedTime: '07:00', title: 'Although vs. Despite vs. However', text: '"Although" + sujeito + verbo ("Although it was late..."). "Despite" + substantivo ou -ing ("Despite the rain..."). "However," inicia frase de contraste.', icon: 'compare_arrows' },
      { id: 'eb5-s3', timestamp: 780, formattedTime: '13:00', title: 'Checkpoint B1 Completo', text: 'Dominando as 10 unidades A2 + B1, você já consegue conversar no dia a dia, entender séries/vídeos com legenda em inglês e resolver 90% das questões de inglês do ENEM.', icon: 'verified' },
    ],
    writtenLesson: {
      intro: 'Esta unidade fecha o B1 completo! Aqui você junta deduções lógicas e conectivos que transformam frases soltas em respostas maduras e fluidas.',
      blocks: [
        {
          id: 'eb5-b1',
          type: 'comparison',
          title: 'Although vs. Despite (sem confusão)',
          body: 'Os dois significam "apesar de / embora", mas pedem estruturas diferentes:',
          items: [
            { label: 'ALTHOUGH (+ pessoa + verbo)', text: '"Although I was tired, I finished my 25-minute lesson."' },
            { label: 'DESPITE (+ coisa ou -ING)', text: '"Despite being tired, I finished my 25-minute lesson."' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Qual o oposto lógico de "He must have forgotten"?', back: '"He can\'t have forgotten" (certeza negativa — nunca "mustn\'t have").' },
      { front: 'Qual o erro em "Despite of the rain, I went out"?', back: '"Despite" nunca leva "of"! Diga "Despite the rain" ou "In spite of the rain".' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Deduções no Passado (B1)',
        question: 'Ana\'s desk is clean and her backpack is gone. She _______ home already.',
        options: [
          { id: 'eb5-q1a', letter: 'A', text: 'must have gone' },
          { id: 'eb5-q1b', letter: 'B', text: "can't have gone" },
          { id: 'eb5-q1c', letter: 'C', text: 'must went' },
          { id: 'eb5-q1d', letter: 'D', text: 'must go' },
        ],
        correctOptionId: 'eb5-q1a',
        explanation: 'As pistas levam a forte conclusão sobre algo que já aconteceu → "must have gone".',
        confusionDiagnosis: 'Usar "must go" (obrigação no presente) ou "must went".',
      },
      {
        id: 2,
        topic: 'Conectivos (Although vs. Despite)',
        question: 'Complete: "_______ having a busy week, he kept his study streak."',
        options: [
          { id: 'eb5-q2a', letter: 'A', text: 'Although' },
          { id: 'eb5-q2b', letter: 'B', text: 'Despite' },
          { id: 'eb5-q2c', letter: 'C', text: 'Despite of' },
          { id: 'eb5-q2d', letter: 'D', text: 'However' },
        ],
        correctOptionId: 'eb5-q2b',
        explanation: 'Antes de gerúndio ("having") ou substantivo sem sujeito+verbo, usamos "Despite" (nunca "Despite of"). "Although" exige sujeito + verbo, e "However" inicia uma oração independente de contraste.',
        confusionDiagnosis: 'Usar "Although" antes de -ing ou inventar "Despite of".',
      },
    ],
  },
};
