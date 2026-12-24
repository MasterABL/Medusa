import type { RichModuleLesson } from '../admRealLessons';

/**
 * Trilha Real Inglês A2 → B2 — 6 Módulos Progressivos Verificados
 * Base curricular verificada: Cambridge English Grammar Profile (EGP),
 * Council of Europe CEFR (A2/B1/B2) e British Council LearnEnglish.
 */
export const ENGLISH_REAL_LESSONS: Record<string, RichModuleLesson> = {
  'eng-mod-1': {
    moduleId: 'eng-mod-1',
    disciplineCode: 'ENG-A2',
    discipline: 'Inglês · CEFR A2',
    topic: 'A2 Consolidação · Past Simple vs. Past Continuous & Planos Futuros',
    estimatedDuration: '30 min',
    youtubeQuery: 'Past Simple vs Past Continuous and Going to vs Will English A2 lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · Council of Europe CEFR A2 · British Council',
    sessionObjective:
      'Consolidar a base A2 para contar histórias sem travar (Past Simple + Past Continuous) e escolher corretamente entre "going to", "will" e Present Continuous para falar de futuro.',
    simpleAnalogy:
      'Imagine uma cena de filme: o Past Continuous é o cenário rodando ao fundo ("I was cooking dinner...") e o Past Simple é a ação curta que interrompe a cena ("...when the phone rang").',
    examTip:
      'Erro clássico de brasileiros no A2→B1: usar "will" para planos já decididos ("I will travel next month"). Em inglês natural (Cambridge EGP A2), plano já decidido usa "going to" ou Present Continuous ("I\'m flying to SP on Friday").',
    summaryPoints: [
      {
        id: 'en1-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Past Continuous (cena longa) + Past Simple (interrupção)',
        text: 'Use "was/were + verb-ing" para a ação em andamento e Past Simple para o evento que a interrompeu: "I was studying when you called."',
        icon: 'history',
      },
      {
        id: 'en1-s2',
        timestamp: 420,
        formattedTime: '07:00',
        title: 'Going to vs. Present Continuous vs. Will',
        text: 'Decisão tomada NA HORA / promessa = "will" ("I\'ll get the door!"). Intenção/plano = "going to". Compromisso marcado com hora/lugar = Present Continuous ("I\'m meeting my doctor at 4").',
        icon: 'event',
      },
      {
        id: 'en1-s3',
        timestamp: 780,
        formattedTime: '13:00',
        title: 'Used to (hábitos do passado que acabaram)',
        text: 'Em A2/B1, "I used to live in Campinas" expressa um hábito passado que não existe mais. Negativa/pergunta perde o -d: "Did you use to...?"',
        icon: 'schedule',
      },
    ],
    writtenLesson: {
      intro:
        'Antes de saltar para o B1, o Cambridge English Grammar Profile (EGP) define dois alicerces obrigatórios no nível A2: narrar ações passadas combinando Past Simple + Past Continuous e distinguir intenções futuras de decisões espontâneas.',
      blocks: [
        {
          id: 'en1-b1',
          type: 'comparison',
          title: 'Os 3 Futuros do Inglês (A2 → B1)',
          body: 'Escolha o futuro pela intenção, não pela tradução literal do português:',
          items: [
            { label: 'WILL (decisão imediata / promessa)', text: '"Oh, we\'re out of coffee. I\'ll buy some on my way home." (decidiu na hora da fala).' },
            { label: 'BE GOING TO (plano / evidência)', text: '"I\'m going to finish my ADM degree." / "Look at those dark clouds — it\'s going to rain."' },
            { label: 'PRESENT CONTINUOUS (agenda fixa)', text: '"I\'m having an exam on January 6th at 4 p.m." (data/horário já marcados).' },
          ],
        },
        {
          id: 'en1-b2',
          type: 'example',
          title: 'Narrando seu dia no trabalho (Past Continuous + Past Simple)',
          body: '"While I was checking the invoices in Excel, the system crashed and I lost the unsaved filter." Note o padrão: While + Past Continuous, + Past Simple.',
        },
      ],
    },
    flashcards: [
      { front: 'Quando usar Past Continuous + Past Simple na mesma frase?', back: 'Past Continuous = ação longa ao fundo; Past Simple = ação curta que interrompe ("I was walking when it started to rain").' },
      { front: 'Qual futuro usar para um compromisso já agendado com hora marcada?', back: 'Present Continuous ("I\'m seeing the doctor at 4 p.m.").' },
      { front: 'Como fazer pergunta com "used to"?', back: '"Did you use to...?" (sem o -d final em "use", pois "did" já marca o passado).' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Past Continuous vs. Past Simple',
        question: 'Complete corretamente: "I _______ the financial report when the power _______ out."',
        options: [
          { id: 'en1-q1a', letter: 'A', text: 'was reviewing / went' },
          { id: 'en1-q1b', letter: 'B', text: 'reviewed / was going' },
          { id: 'en1-q1c', letter: 'C', text: 'was review / went' },
          { id: 'en1-q1d', letter: 'D', text: 'reviewing / goes' },
        ],
        correctOptionId: 'en1-q1a',
        explanation:
          'Revisar o relatório era a ação em andamento (was reviewing) quando a queda de energia a interrompeu (went out).',
        confusionDiagnosis:
          'Inverter qual ação estava em andamento e qual foi a interrupção súbita.',
      },
      {
        id: 2,
        topic: 'Future Forms (CEFR A2)',
        question:
          'Um amigo derruba café na mesa e você reage imediatamente: "Don\'t worry, I _______ grab some paper towels!" Qual opção soa natural?',
        options: [
          { id: 'en1-q2a', letter: 'A', text: "'m going to" },
          { id: 'en1-q2b', letter: 'B', text: "'ll (will)" },
          { id: 'en1-q2c', letter: 'C', text: 'am grabbing' },
          { id: 'en1-q2d', letter: 'D', text: 'grabbed' },
        ],
        correctOptionId: 'en1-q2b',
        explanation:
          'Para ofertas e decisões tomadas no exato instante da fala, usamos sempre "will" ("I\'ll grab...").',
        confusionDiagnosis:
          'Usar "going to" para uma reação instantânea que não tinha sido planejada antes.',
      },
    ],
  },

  'eng-mod-2': {
    moduleId: 'eng-mod-2',
    disciplineCode: 'ENG-A2B1',
    discipline: 'Inglês · Ponte A2 → B1',
    topic: 'Modals (must / have to / should) & Zero / First Conditional',
    estimatedDuration: '30 min',
    youtubeQuery: 'Must vs Have to and First Conditional English B1 grammar lesson',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR A2–B1 · British Council',
    sessionObjective:
      'Dominar a diferença real entre "mustn\'t" e "don\'t have to" (erro #1 em provas de nivelamento) e construir condições reais de causa e efeito com Zero e First Conditional.',
    simpleAnalogy:
      '"You mustn\'t park here" é PROIBIDO (leva multa). "You don\'t have to wear a tie" significa OPCIONAL (você não precisa, mas se quiser pode usar). Na afirmativa parecem irmãos; na negativa viram opostos!',
    examTip:
      'Na First Conditional, NUNCA coloque "will" dentro da cláusula do "if": diga "If it rains, I will stay home" (jamais "If it will rain...").',
    summaryPoints: [
      {
        id: 'en2-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Mustn\'t (Proibição) vs. Don\'t have to (Sem obrigação)',
        text: 'Afirmativa: "must" (obrigação interna/regra forte) e "have to" (obrigação externa). Negativa: "mustn\'t" = proibido; "don\'t have to" = não precisa.',
        icon: 'rule',
      },
      {
        id: 'en2-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Zero Conditional (Fatos) vs. First Conditional (Futuro real)',
        text: 'Zero: If + Present, Present ("If you heat water to 100°C, it boils"). First: If + Present, will + verb ("If I save R$ 300/month, I\'ll buy my glasses sooner").',
        icon: 'call_split',
      },
      {
        id: 'en2-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Unless = If... not',
        text: 'Marcador clássico de transição A2→B1: "We won\'t finish on time unless we start now" (= if we don\'t start now).',
        icon: 'compare_arrows',
      },
    ],
    writtenLesson: {
      intro:
        'Segundo o Cambridge EGP, a fronteira entre A2 e B1 passa pelo domínio preciso de verbos modais na negativa e de orações condicionais reais com "if", "when" e "unless".',
      blocks: [
        {
          id: 'en2-b1',
          type: 'comparison',
          title: 'Armadilha Clássica: Mustn\'t vs. Don\'t have to',
          body: 'Traduza o sentido, não a palavra isolada:',
          items: [
            { label: "MUSTN'T (Proibido fazer)", text: '"You mustn\'t share your password with anyone." (É proibido compartilhar).' },
            { label: "DON'T HAVE TO (Opcional)", text: '"You don\'t have to come to the office on Friday." (Não é obrigatório vir).' },
          ],
        },
        {
          id: 'en2-b2',
          type: 'formula',
          title: 'Estrutura da First Conditional (CEFR A2–B1)',
          formula: 'If + Present Simple ,  Subject + will / can / might + Base Verb',
          formulaLabel: 'Jamais use "will" logo após "if" ou "unless"',
          body: 'Use a First Conditional para resultados possíveis e reais no futuro: "If I study 25 minutes every day, my English will improve fast."',
        },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença entre "You mustn\'t go" e "You don\'t have to go"?', back: '"mustn\'t" = você está proibido de ir; "don\'t have to" = você não é obrigado a ir (é opcional).' },
      { front: 'Qual é o erro em "If I will have time, I will call you"?', back: 'Não se usa "will" na parte do "if". O correto é: "If I have time, I\'ll call you."' },
      { front: 'O que significa "unless" em uma condicional?', back: '"A menos que" (= if... not). Ex.: "Unless it rains, we\'ll walk."' },
    ],
    exercises: [
      {
        id: 1,
        topic: "Modals: mustn't vs. don't have to",
        question: 'The entrance to the museum is free on Sundays, so you _______ buy a ticket.',
        options: [
          { id: 'en2-q1a', letter: 'A', text: "mustn't" },
          { id: 'en2-q1b', letter: 'B', text: "don't have to" },
          { id: 'en2-q1c', letter: 'C', text: 'must' },
          { id: 'en2-q1d', letter: 'D', text: "shouldn't" },
        ],
        correctOptionId: 'en2-q1b',
        explanation:
          'A entrada é gratuita, então não há obrigação de comprar ingresso ("don\'t have to"). "Mustn\'t" significaria que é proibido.',
        confusionDiagnosis:
          'Usar "mustn\'t" achando que significa "não precisa".',
      },
      {
        id: 2,
        topic: 'First Conditional',
        question: 'Escolha a frase gramaticalmente correta no nível B1:',
        options: [
          { id: 'en2-q2a', letter: 'A', text: 'If she will finish early, she joins us.' },
          { id: 'en2-q2b', letter: 'B', text: 'If she finishes early, she will join us.' },
          { id: 'en2-q2c', letter: 'C', text: 'If she finished early, she will join us.' },
          { id: 'en2-q2d', letter: 'D', text: 'Unless she doesn\'t finish early, she will join us.' },
        ],
        correctOptionId: 'en2-q2b',
        explanation:
          'First Conditional = If + Present Simple ("finishes"), + will + verbo base ("will join").',
        confusionDiagnosis:
          'Colocar "will" dentro da oração condicional ou fazer dupla negativa com "unless + doesn\'t".',
      },
    ],
  },

  'eng-mod-3': {
    moduleId: 'eng-mod-3',
    disciplineCode: 'ENG-B1',
    discipline: 'Inglês · CEFR B1',
    topic: 'B1 Núcleo 1 · Present Perfect vs. Past Simple (for, since, already, yet)',
    estimatedDuration: '35 min',
    youtubeQuery: 'Present Perfect vs Past Simple Cambridge B1 lesson explained clearly',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1 Core Grammar',
    sessionObjective:
      'Vencer definitivamente a maior barreira de quem sai do A2 para o B1: saber exatamente quando usar Present Perfect ("have/has + V3") e quando usar Past Simple.',
    simpleAnalogy:
      'Pense no relógio: se o tempo JÁ FECHOU (yesterday, last week, in 2024, two days ago), é foto antiga → Past Simple. Se o tempo AINDA ESTÁ ABERTO ou o resultado importa AGORA ("I\'ve lost my keys", "I\'ve worked here since 2025"), é ponte com o presente → Present Perfect.',
    examTip:
      'No Cambridge B1 Preliminary (PET), jamais combine Present Perfect com marcador de tempo fechado: "I have seen him yesterday" está ERRADO. Diga "I saw him yesterday".',
    summaryPoints: [
      {
        id: 'en3-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Regra de Ouro: Tempo Fechado vs. Ponte com o Presente',
        text: 'Past Simple = "When?" definido e encerrado ("I paid the bill yesterday"). Present Perfect = experiência de vida, ação recente ou iniciada no passado e ativa hoje ("I have already paid the bill").',
        icon: 'timeline',
      },
      {
        id: 'en3-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'For (duração) vs. Since (ponto de início)',
        text: '"For" + quantidade de tempo ("for two years", "for 20 minutes"). "Since" + momento em que começou ("since January", "since 2024").',
        icon: 'hourglass_top',
      },
      {
        id: 'en3-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Just / Already / Yet + Present Perfect Continuous',
        text: '"Just" (acabou de acontecer), "already" (já — afirmativa), "yet" (ainda/já — negativa e pergunta, no final da frase). Para enfatizar a duração/esforço até agora: "I\'ve been studying for 2 hours."',
        icon: 'update',
      },
    ],
    writtenLesson: {
      intro:
        'Present Perfect vs. Past Simple é o divisor de águas clássico do nível B1 no Quadro Europeu Comum (CEFR). Em português, costumamos usar o passado simples para tudo — por isso precisamos treinar o gatilho de "tempo encerrado vs. tempo conectado ao agora".',
      blocks: [
        {
          id: 'en3-b1',
          type: 'comparison',
          title: 'Contraste Direto: Past Simple vs. Present Perfect',
          body: 'Veja como o sentido muda completamente:',
          items: [
            { label: 'Past Simple (encerrado)', text: '"I worked at Inapel for 2 years." (Não trabalho mais lá — capítulo encerrado).' },
            { label: 'Present Perfect (continua até hoje)', text: '"I have worked at Inapel since 2025." (Comecei em 2025 e AINDA trabalho lá).' },
          ],
        },
        {
          id: 'en3-b2',
          type: 'formula',
          title: 'Estrutura + Marcadores de Tempo',
          formula: 'have / has + Past Participle (V3)   ·   have / has + been + Verb-ing',
          formulaLabel: 'already / just (meio) · yet (fim de frase negativa/pergunta) · for (duração) · since (início)',
          body: 'Pergunta de experiência de vida: "Have you ever visited London?" — Se responder detalhando QUANDO foi, a segunda frase muda imediatamente para Past Simple: "Yes, I have! I went there in 2024."',
        },
      ],
    },
    flashcards: [
      { front: 'Por que "I have finished the course yesterday" está errado?', back: '"Yesterday" é tempo fechado/encerrado → exige Past Simple ("I finished the course yesterday").' },
      { front: 'Quando usar "for" e quando usar "since"?', back: '"For" + duração (for 3 months, for 2 hours). "Since" + ponto de partida (since Monday, since 2023).' },
      { front: 'Onde entra "yet" na frase?', back: 'No final de frases negativas e perguntas: "Have you finished yet?" / "Not yet."' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Present Perfect vs. Past Simple',
        question: 'Complete corretamente: "I _______ in Jundiaí since 2020, and last year I _______ my current job."',
        options: [
          { id: 'en3-q1a', letter: 'A', text: 'lived / have started' },
          { id: 'en3-q1b', letter: 'B', text: 'have lived / started' },
          { id: 'en3-q1c', letter: 'C', text: 'have lived / have started' },
          { id: 'en3-q1d', letter: 'D', text: 'live / started' },
        ],
        correctOptionId: 'en3-q1b',
        explanation:
          '"since 2020" conecta o passado ao presente → Present Perfect ("have lived"). "last year" é tempo encerrado → Past Simple ("started").',
        confusionDiagnosis:
          'Usar Present Simple ("I live since 2020" — erro clássico de tradução do português) ou usar Present Perfect com "last year".',
      },
      {
        id: 2,
        topic: 'For vs. Since & Yet',
        question: 'Complete: "She hasn\'t replied to my email _______, even though I sent it three days ago."',
        options: [
          { id: 'en3-q2a', letter: 'A', text: 'already' },
          { id: 'en3-q2b', letter: 'B', text: 'just' },
          { id: 'en3-q2c', letter: 'C', text: 'yet' },
          { id: 'en3-q2d', letter: 'D', text: 'since' },
        ],
        correctOptionId: 'en3-q2c',
        explanation:
          'Em frases negativas indicando algo que ainda não aconteceu até agora, usamos "yet" no final.',
        confusionDiagnosis:
          'Confundir "already" (afirmativa) com "yet" (negativa/pergunta).',
      },
    ],
  },

  'eng-mod-4': {
    moduleId: 'eng-mod-4',
    disciplineCode: 'ENG-B1',
    discipline: 'Inglês · CEFR B1',
    topic: 'B1 Núcleo 2 · Indirect Questions, Relative Clauses & Verb Patterns (-ing vs. to)',
    estimatedDuration: '35 min',
    youtubeQuery: 'Indirect Questions Relative Clauses and Gerund vs Infinitive B1 English',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1 Criterial Features',
    sessionObjective:
      'Dominar três recursos que o Cambridge EGP classifica como "criterial features" do nível B1: perguntas indiretas polidas, orações relativas (who/which/that/where) e verbos seguidos de -ing ou to + infinitivo.',
    simpleAnalogy:
      'Na pergunta indireta ("Could you tell me where the station is?"), a primeira parte ("Could you tell me") já faz o trabalho de pergunta — então a segunda parte relaxa e fica na ordem normal de frase afirmativa ("the station is", não "is the station").',
    examTip:
      'Atenção a verbos que mudam de sentido com -ing vs. to: "I stopped smoking" = parei de fumar para sempre. "I stopped to smoke" = parei o que estava fazendo PARA fumar!',
    summaryPoints: [
      {
        id: 'en4-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Indirect / Embedded Questions (Criterial B1)',
        text: 'Após "Could you tell me...", "Do you know...", "I was wondering if...", NÃO use "do/does/did" nem inverta o verbo: "Do you know what time the bus leaves?"',
        icon: 'help_outline',
      },
      {
        id: 'en4-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Relative Clauses (Defining vs. Non-defining)',
        text: 'Use "who" (pessoas), "which" (coisas), "where" (lugares) e "whose" (posse). Em orações entre vírgulas (informação extra), NUNCA use "that" — use "who" ou "which".',
        icon: 'link',
      },
      {
        id: 'en4-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Verb Patterns: -ing vs. to + infinitive',
        text: 'Sempre -ing: enjoy, avoid, finish, suggest, mind, look forward to. Sempre to + inf: decide, hope, manage, refuse, afford, offer.',
        icon: 'tune',
      },
    ],
    writtenLesson: {
      intro:
        'Para soar educado no trabalho e escrever textos coesos no nível B1, não basta ligar frases soltas com "and". Indirect Questions, Relative Clauses e Verb Patterns são os três pilares que dão fluidez real à sua fala e escrita (Cambridge EGP B1).',
      blocks: [
        {
          id: 'en4-b1',
          type: 'comparison',
          title: 'Pergunta Direta vs. Pergunta Indireta',
          body: 'Observe como o auxiliar "does" desaparece e o verbo ganha -s na indireta:',
          items: [
            { label: 'Direta (mais seca)', text: '"Where does the meeting take place?" / "Did he send the invoice?"' },
            { label: 'Indireta (polida B1)', text: '"Could you tell me where the meeting takes place?" / "Do you know if he sent the invoice?"' },
          ],
        },
        {
          id: 'en4-b2',
          type: 'comparison',
          title: 'Verbos que mudam de sentido (-ing vs. to)',
          body: 'Três pares famosos em exames Cambridge B1/B2:',
          items: [
            { label: 'STOP + -ing vs. STOP + to', text: '"Stop talking!" (pare de falar) vs. "He stopped to talk to me" (parou para conversar comigo).' },
            { label: 'REMEMBER + -ing vs. + to', text: '"I remember locking the door" (lembro da memória passada) vs. "Remember to lock the door" (não esqueça de trancar).' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Transforme em pergunta indireta: "What time does the bank close?"', back: '"Could you tell me what time the bank closes?" (sem "does" e verbo na ordem afirmativa).' },
      { front: 'Por que "My boss, that lives in São Paulo,..." está errado?', back: 'Em non-defining relative clauses (entre vírgulas), não se usa "that" — o correto é "who".' },
      { front: 'Qual a forma certa após "suggest" e "look forward to"?', back: 'Gerúndio (-ing): "I suggest checking the file" / "I look forward to hearing from you."' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Indirect Questions (CEFR B1)',
        question: 'Escolha a forma polida e gramaticalmente correta:',
        options: [
          { id: 'en4-q1a', letter: 'A', text: 'Do you know where is the HR office?' },
          { id: 'en4-q1b', letter: 'B', text: 'Do you know where the HR office is?' },
          { id: 'en4-q1c', letter: 'C', text: 'Do you know where does the HR office is?' },
          { id: 'en4-q1d', letter: 'D', text: 'Could you tell me where is located the HR office?' },
        ],
        correctOptionId: 'en4-q1b',
        explanation:
          'Na pergunta indireta ("Do you know..."), a cláusula embutida usa ordem afirmativa: sujeito + verbo ("where the HR office is").',
        confusionDiagnosis:
          'Inverter "is the HR office" dentro de uma pergunta indireta.',
      },
      {
        id: 2,
        topic: 'Verb Patterns (-ing vs. to)',
        question: 'Complete: "I look forward to _______ from you soon, and I suggest _______ the meeting to Thursday."',
        options: [
          { id: 'en4-q2a', letter: 'A', text: 'hear / move' },
          { id: 'en4-q2b', letter: 'B', text: 'hearing / moving' },
          { id: 'en4-q2c', letter: 'C', text: 'hear / to move' },
          { id: 'en4-q2d', letter: 'D', text: 'hearing / to move' },
        ],
        correctOptionId: 'en4-q2b',
        explanation:
          'Em "look forward to", o "to" é preposição → exige -ing ("hearing"). "Suggest" também pede gerúndio ("moving"), jamais "suggest to move".',
        confusionDiagnosis:
          'Ver "to" em "look forward to" e achar que é infinitivo, ou traduzir "sugiro mover" como "suggest to move".',
      },
    ],
  },

  'eng-mod-5': {
    moduleId: 'eng-mod-5',
    disciplineCode: 'ENG-B1B2',
    discipline: 'Inglês · Ponte B1 → B2',
    topic: 'Ponte B1→B2 · Second Conditional, Reported Speech & Past Modals of Deduction',
    estimatedDuration: '35 min',
    youtubeQuery: 'Second Conditional Reported Speech and Past Modals of Deduction B2 English',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · CEFR B1–B2 Transition',
    sessionObjective:
      'Construir hipóteses improváveis (Second Conditional), relatar o que alguém disse com ajuste de tempos (Reported Speech) e fazer deduções sobre o passado ("must have / might have / can\'t have").',
    simpleAnalogy:
      'Past Modals of Deduction são como ser detetive: você vê a rua molhada de manhã → "It must have rained last night" (quase 100% de certeza). Se a luz está apagada e ninguém atende → "They can\'t have stayed home" (impossível que tenham ficado).',
    examTip:
      'O oposto de "must have" (certeza positiva) NÃO é "mustn\'t have" — é "can\'t have" ("He can\'t have forgotten — I reminded him 5 minutes ago!").',
    summaryPoints: [
      {
        id: 'en5-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Second Conditional (Hipóteses imaginárias no presente/futuro)',
        text: 'If + Past Simple, would/could + base verb: "If I had more free time, I would learn Python." Para conselho: "If I were you, I\'d..."',
        icon: 'psychology',
      },
      {
        id: 'en5-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Reported Speech (Discurso Indireto & Backshift)',
        text: 'Ao relatar no passado ("He said that..."), o tempo verbal dá um passo atrás: Present → Past; Will → Would; Can → Could. Atenção: "say something" vs. "tell SOMEONE something".',
        icon: 'forum',
      },
      {
        id: 'en5-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Past Modals of Deduction (must / might / can\'t + have + V3)',
        text: 'Certeza que sim = "must have + V3". Possibilidade = "might/could have + V3". Certeza que NÃO = "can\'t have + V3".',
        icon: 'search',
      },
    ],
    writtenLesson: {
      intro:
        'A ponte do B1 para o B2 exige sair apenas do factual e entrar no terreno de hipóteses, relatos profissionais e deduções lógicas — três blocos centrais do Cambridge EGP B1–B2.',
      blocks: [
        {
          id: 'en5-b1',
          type: 'formula',
          title: 'Dedução sobre o Passado (CEFR B1–B2)',
          formula: 'must / might / could / can\'t  +  have  +  Past Participle (V3)',
          formulaLabel: '95% sim = must have · 50% = might/could have · 95% não = can\'t have',
          body: 'Exemplo no escritório: "The report isn\'t on the shared drive — she must have saved it locally" (certeza lógica) vs. "She can\'t have deleted it on purpose" (certeza negativa).',
        },
        {
          id: 'en5-b2',
          type: 'comparison',
          title: 'Say vs. Tell no Reported Speech',
          body: 'Erro super comum ao relatar reuniões:',
          items: [
            { label: 'SAY (+ that + frase)', text: '"The manager said (that) the deadline had changed." (Sem objeto pessoa direto).' },
            { label: 'TELL (+ PESSOA + that + frase)', text: '"The manager told ME (that) the deadline had changed." (Sempre exige dizer A QUEM).' },
          ],
        },
      ],
    },
    flashcards: [
      { front: 'Qual o oposto de "He must have missed the bus" (dedução negativa)?', back: '"He can\'t have missed the bus" (jamais "mustn\'t have" para dedução).' },
      { front: 'Qual a estrutura da Second Conditional?', back: 'If + Past Simple, would/could + verbo base ("If I lived closer, I would walk to work").' },
      { front: 'Qual a diferença obrigatória entre "say" e "tell" no Reported Speech?', back: '"Tell" sempre pede a pessoa logo depois ("He told me..."), enquanto "say" não ("He said that...").' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Past Modals of Deduction',
        question: 'Ana\'s desk is spotless and her coat is gone. She _______ home already.',
        options: [
          { id: 'en5-q1a', letter: 'A', text: 'must have gone' },
          { id: 'en5-q1b', letter: 'B', text: 'can\'t have gone' },
          { id: 'en5-q1c', letter: 'C', text: 'must go' },
          { id: 'en5-q1d', letter: 'D', text: 'must went' },
        ],
        correctOptionId: 'en5-q1a',
        explanation:
          'As pistas físicas levam a uma forte dedução sobre uma ação já ocorrida no passado → "must have + V3" ("must have gone").',
        confusionDiagnosis:
          'Usar "must go" (obrigação no presente) ou esquecer "have + particípio".',
      },
      {
        id: 2,
        topic: 'Reported Speech (Say vs. Tell)',
        question: 'Qual frase relata corretamente: Sarah said to me, "I will send the spreadsheet tomorrow"?',
        options: [
          { id: 'en5-q2a', letter: 'A', text: 'Sarah said me she will send the spreadsheet tomorrow.' },
          { id: 'en5-q2b', letter: 'B', text: 'Sarah told me she would send the spreadsheet the next day.' },
          { id: 'en5-q2c', letter: 'C', text: 'Sarah told that she would send the spreadsheet the next day.' },
          { id: 'en5-q2d', letter: 'D', text: 'Sarah said to me she sends the spreadsheet yesterday.' },
        ],
        correctOptionId: 'en5-q2b',
        explanation:
          '"Told me" + backshift ("will" → "would") + ajuste temporal ("tomorrow" → "the next day").',
        confusionDiagnosis:
          'Escrever "said me" ou "told that" sem especificar o interlocutor.',
      },
    ],
  },

  'eng-mod-6': {
    moduleId: 'eng-mod-6',
    disciplineCode: 'ENG-B2',
    discipline: 'Inglês · CEFR B2 (Meta)',
    topic: 'B2 Upper-Intermediate · Third/Mixed Conditionals, Concessive Clauses & Causatives',
    estimatedDuration: '40 min',
    youtubeQuery: 'Third and Mixed Conditionals Despite Although and Have Something Done B2 English',
    sourceVerification: 'Fonte: Cambridge English Grammar Profile (EGP) · Council of Europe CEFR B2 (Upper-Intermediate)',
    sessionObjective:
      'Alcançar estruturas características do nível B2 (Upper-Intermediate): arrependimentos e causas passadas com efeito hoje (Third/Mixed Conditionals), contraste elegante (although vs. despite) e causativa ("have/get something done").',
    simpleAnalogy:
      'Causative ("I had my glasses fixed") deixa claro que VOCÊ NÃO CONSERTOU os óculos com as próprias mãos — você pagou um profissional para fazer por você. Se disser "I fixed my glasses", parece que você pegou a chave de fenda!',
    examTip:
      'Clássico absoluto do Cambridge B2 First (FCE): "Although / Even though" + sujeito + verbo ("Although it was raining..."). Já "Despite / In spite of" + substantivo ou -ing ("Despite the rain..." / "Despite being tired..."). Nunca escreva "Despite of"!',
    summaryPoints: [
      {
        id: 'en6-s1',
        timestamp: 90,
        formattedTime: '01:30',
        title: 'Third & Mixed Conditionals (CEFR B2)',
        text: 'Third (passado → passado): "If I had studied earlier, I would have passed." Mixed (passado → consequência HOJE): "If I had started English at 15, I would be fluent now."',
        icon: 'alt_route',
      },
      {
        id: 'en6-s2',
        timestamp: 480,
        formattedTime: '08:00',
        title: 'Concessive Clauses: Although vs. Despite / In spite of',
        text: '"Although / Even though" exige oração completa (sujeito + verbo). "Despite / In spite of" exige substantivo, pronome ou verbo em -ing — ou "the fact that + oração".',
        icon: 'compare',
      },
      {
        id: 'en6-s3',
        timestamp: 840,
        formattedTime: '14:00',
        title: 'Causative (have / get something done) & Cleft Sentences',
        text: 'Serviço feito por terceiros: "I\'m going to get my eyes checked next week." Ênfase elegante (B2): "What I really need is a clear study plan."',
        icon: 'auto_awesome',
      },
    ],
    writtenLesson: {
      intro:
        'Chegar ao B2 (Upper-Intermediate) significa argumentar com nuances, expressar hipóteses complexas e conectar ideias contrastantes sem soar repetitivo. Estes três tópicos são alguns dos marcadores mais testados no Cambridge B2 First (FCE) e no CEFR B2.',
      blocks: [
        {
          id: 'en6-b1',
          type: 'comparison',
          title: 'Although / Even though vs. Despite / In spite of',
          body: 'Mesma ideia de contraste, gramática totalmente diferente:',
          items: [
            { label: 'Although / Even though (+ Sujeito + Verbo)', text: '"Even though the budget was tight, we delivered the project on schedule."' },
            { label: 'Despite / In spite of (+ Substantivo / -ing)', text: '"Despite the tight budget, we delivered..." / "In spite of working late, he stayed focused."' },
          ],
        },
        {
          id: 'en6-b2',
          type: 'formula',
          title: 'Mixed Conditional & Causative B2',
          formula: 'If + had + V3 ,  would + Base Verb (now)   ·   have / get + Object + V3',
          formulaLabel: 'Passado alterando o presente · Serviço realizado por terceiro',
          body: 'Exemplo de Mixed Conditional: "If I had saved money in January, I wouldn\'t be stressed about bills right now." Exemplo de Causative: "I had my laptop repaired yesterday."',
        },
      ],
    },
    flashcards: [
      { front: 'Qual o erro na frase "Despite of the rain, we went out"?', back: 'Nunca existe "Despite of"! Use "Despite the rain" ou "In spite of the rain".' },
      { front: 'Como dizer em inglês B2 que você mandou fazer um exame de vista (por um médico)?', back: '"I had my eyes tested" ou "I got my eyes checked" (Causative: have/get + objeto + V3).' },
      { front: 'Quando usar Mixed Conditional ("If + had V3, would + base verb")?', back: 'Quando uma escolha diferente no PASSADO teria gerado um resultado diferente NO PRESENTE ("If I had slept earlier, I wouldn\'t feel tired now").' },
    ],
    exercises: [
      {
        id: 1,
        topic: 'Concessive Clauses (CEFR B2)',
        question: 'Complete corretamente: "_______ having very little time, she managed to complete all six modules."',
        options: [
          { id: 'en6-q1a', letter: 'A', text: 'Although' },
          { id: 'en6-q1b', letter: 'B', text: 'Despite' },
          { id: 'en6-q1c', letter: 'C', text: 'Despite of' },
          { id: 'en6-q1d', letter: 'D', text: 'Even though' },
        ],
        correctOptionId: 'en6-q1b',
        explanation:
          'Logo após a lacuna há um verbo no gerúndio ("having"), sem sujeito+verbo conjugado → exige "Despite" (ou "In spite of").',
        confusionDiagnosis:
          'Usar "Although" antes de -ing ou inventar "Despite of".',
      },
      {
        id: 2,
        topic: 'Causative (have/get something done)',
        question: 'Você levou seus óculos na ótica para trocar as lentes. Como dizer isso naturalmente em B2?',
        options: [
          { id: 'en6-q2a', letter: 'A', text: 'I replaced my lenses by myself at the optician.' },
          { id: 'en6-q2b', letter: 'B', text: 'I had my glasses\' lenses replaced at the optician.' },
          { id: 'en6-q2c', letter: 'C', text: 'I had replaced my lenses yesterday.' },
          { id: 'en6-q2d', letter: 'D', text: 'I got replace my lenses.' },
        ],
        correctOptionId: 'en6-q2b',
        explanation:
          'Causative = have/get + objeto + Past Participle (V3): "I had my lenses replaced" indica que outra pessoa realizou o serviço para você.',
        confusionDiagnosis:
          'Confundir com Past Perfect ("I had replaced" = eu mesmo troquei).',
      },
      {
        id: 3,
        topic: 'Mixed Conditional (CEFR B2)',
        question: 'Complete para conectar uma decisão passada a um efeito AGORA: "If I _______ that course last year, I _______ a better salary today."',
        options: [
          { id: 'en6-q3a', letter: 'A', text: 'took / would have' },
          { id: 'en6-q3b', letter: 'B', text: 'had taken / would earn' },
          { id: 'en6-q3c', letter: 'C', text: 'had taken / would have earned' },
          { id: 'en6-q3d', letter: 'D', text: 'take / will earn' },
        ],
        correctOptionId: 'en6-q3b',
        explanation:
          'Condição irreal no passado ("had taken last year") + resultado irreal no presente ("would earn today") = Mixed Conditional.',
        confusionDiagnosis:
          'Usar "would have earned" (Third Conditional pura), que se refere apenas ao passado, ignorando o marcador "today".',
      },
    ],
  },
};
