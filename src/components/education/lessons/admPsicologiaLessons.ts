import type { RichModuleLesson } from '../admRealLessons';

/**
 * Psicologia do Trabalho — Unidades I a VI
 * 100% baseado nos 6 PDFs reais da Profa. Dra. Gisele L. Fernandes (Cruzeiro do Sul Virtual)
 */
export const ADM_PSICOLOGIA_LESSONS: Record<string, RichModuleLesson> = {
  'psic-mod-1': {
    moduleId: 'psic-mod-1',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Unidade I · Da Psicologia Industrial à Psicologia do Trabalho',
    estimatedDuration: '30 min',
    youtubeQuery: 'Psicologia do Trabalho industrial organizacional Hawthorne Elton Mayo Eric Trist aula',
    sessionObjective: 'Distinguir as 3 fases históricas (Industrial, Organizacional e do Trabalho) e entender a importância de Hawthorne (Elton Mayo) e dos sistemas sociotécnicos (Eric Trist).',
    simpleAnalogy: 'Na Fase 1 (Industrial), a empresa olhava o funcionário como uma "peça da máquina" (igual ao filme Tempos Modernos). Na Fase 2 (Organizacional), percebeu que grupos e equipes importam. Na Fase 3 (do Trabalho), olha o ser humano inteiro, incluindo saúde mental e vida fora da fábrica.',
    examTip: 'Memorize os 3 marcos do PDF da Unidade I: 1) Industrial = Hugo Münsterberg + Hawthorne (Elton Mayo, 1927–1932: descobriu grupos informais); 2) Organizacional = Eric Trist / Instituto Tavistock (Minas de Haighmoore: sistema sociotécnico); 3) do Trabalho = saúde integral, globalização e reestruturação.',
    summaryPoints: [
      { id: 'p1-s1', timestamp: 120, formattedTime: '02:00', title: 'Fase 1 · Psicologia Industrial', text: 'Foco em seleção de pessoal (testes psicométricos, Hugo Münsterberg) e produtividade. Os estudos de Hawthorne ajudaram a colocar normas do grupo e relações sociais entre as hipóteses sobre desempenho no trabalho.', icon: 'factory' },
      { id: 'p1-s2', timestamp: 480, formattedTime: '08:00', title: 'Fase 2 · Psicologia Organizacional', text: 'Anos 1950–70: empresa como sistema sociotécnico (Eric Trist, Minas de Haighmoore, Tavistock). O homem não é extensão da máquina — a máquina serve ao homem; valoriza diversidade de funções.', icon: 'groups' },
      { id: 'p1-s3', timestamp: 900, formattedTime: '15:00', title: 'Fase 3 · Psicologia do Trabalho', text: 'Visão ampla de saúde (OMS), direitos do trabalhador, impactos de globalização, downsizing e equilíbrio entre trabalho e vida pessoal.', icon: 'favorite' },
    ],
    writtenLesson: {
      intro: 'A Unidade I conta como a psicologia dentro das empresas evoluiu de apenas "aplicar testes para escolher o operário mais rápido" até cuidar da saúde integral e das relações humanas no trabalho.',
      blocks: [
        { id: 'p1-b1', type: 'concept', title: '1. O que foi observado nos estudos de Hawthorne?', body: 'Os estudos nas instalações da Western Electric usaram métodos diferentes. Ensaios de iluminação examinaram condições físicas, enquanto observações em outros grupos registraram normas informais que regulavam o ritmo de trabalho. Como pausas, incentivos, seleção e supervisão também variavam, esses resultados não isolam uma única causa para mudanças de produtividade.' },
        { id: 'p1-b2', type: 'comparison', title: '2. As 3 Fases lado a lado', body: 'Não confunda as três fases na prova:', items: [
          { label: 'Industrial → Organizacional', text: 'Industrial: foco na tarefa e testes de seleção (mecanicismo criticado em Tempos Modernos). Organizacional: foco na estrutura, liderança e sistema sociotécnico (Eric Trist).' },
          { label: 'Psicologia do Trabalho', text: 'Fase atual: foca no trabalhador como sujeito completo, saúde física/mental, novos modelos de liderança e efeitos do downsizing/reestruturações.' },
        ] },
      ],
    },
    flashcards: [
      { front: 'O que a Experiência de Hawthorne revelou sobre os trabalhadores?', back: 'Que aspectos psicológicos e a organização informal dos grupos influenciam fortemente o comportamento e a produtividade — não apenas fatores físicos ou financeiros.' },
      { front: 'O que o enfoque sociotécnico (Eric Trist / Tavistock) mudou em relação ao mecanicismo?', back: 'Mostrou que o ser humano não é uma extensão da máquina — a máquina deve servir ao trabalhador, valorizando autonomia e diversidade de funções.' },
    ],
    exercises: [
      {
        id: 7101,
        topic: 'Experiência de Hawthorne',
        question: 'Qual foi a grande descoberta da Experiência de Hawthorne (1927–1932) destacada na Unidade I?',
        options: [
          { id: 'p1-q1-a', letter: 'A', text: 'Que apenas aumentar a iluminação da sala dobra a produção.' },
          { id: 'p1-q1-b', letter: 'B', text: 'A existência da organização informal e a forte influência de aspectos psicológicos e grupais na produção.' },
          { id: 'p1-q1-c', letter: 'C', text: 'Que trabalhadores não formam grupos dentro das empresas.' },
          { id: 'p1-q1-d', letter: 'D', text: 'Que o mecanicismo elimina qualquer problema humano.' },
        ],
        correctOptionId: 'p1-q1-b',
        explanation: 'As observações tornaram as normas informais e as relações sociais relevantes para estudar o desempenho no trabalho.',
        confusionDiagnosis: 'Achar que Hawthorne concluiu que apenas fatores físicos (iluminação) determinavam a produtividade.',
      },
      {
        id: 7102,
        topic: 'Sistema Sociotécnico (Eric Trist)',
        question: 'Na passagem da Psicologia Industrial para a Organizacional, qual mudança central foi trazida pelo enfoque sociotécnico (Eric Trist / Tavistock)?',
        options: [
          { id: 'p1-q2-a', letter: 'A', text: 'Tratar o trabalhador apenas como peça mecânica substituível.' },
          { id: 'p1-q2-b', letter: 'B', text: 'Eliminar qualquer tecnologia do chão de fábrica.' },
          { id: 'p1-q2-c', letter: 'C', text: 'Integrar sistema técnico e social, entendendo que a máquina serve ao ser humano e valorizando autonomia do grupo.' },
          { id: 'p1-q2-d', letter: 'D', text: 'Substituir equipes por trabalho estritamente isolado.' },
        ],
        correctOptionId: 'p1-q2-c',
        explanation: 'A abordagem sociotécnica integra tecnologia e relações humanas, superando a visão mecanicista de que o trabalhador é mera extensão da máquina.',
        confusionDiagnosis: 'Confundir a abordagem sociotécnica (Fase 2) com o taylorismo/mecanicismo (Fase 1).',
      },
    ],
  },

  'psic-mod-2': {
    moduleId: 'psic-mod-2',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Unidade II · Motivação, Ciclo Motivacional e Frustração',
    estimatedDuration: '30 min',
    youtubeQuery: 'Psicologia do Trabalho ciclo motivacional satisfação compensação frustração motivação intrínseca aula',
    sessionObjective: 'Entender que motivação é intrínseca (ninguém "motiva" o outro à força), percorrer o Ciclo Motivacional de Lewin e distinguir Satisfação, Compensação e Frustração.',
    simpleAnalogy: 'Você está tranquilo (equilíbrio). Bate a fome (estímulo/necessidade), dá um incômodo (tensão) e você vai comer (ação). Se come o que queria = Satisfação; se não tem pizza e come um pão = Compensação; se a geladeira está vazia = Frustração!',
    examTip: 'Ponto-chave do PDF da Unidade II: a motivação é INTRÍNSECA (vem de dentro). A empresa cria ESTÍMULOS/INCENTIVOS, mas não "injeta" motivação. Exemplo do PDF: alguns satisfazem a necessidade de escrever com caneta esferográfica; outros só com uma Montblanc!',
    summaryPoints: [
      { id: 'p2-s1', timestamp: 120, formattedTime: '02:00', title: 'O que É e o que NÃO É Motivação', text: 'Motivação é uma força interna (intrínseca) ligada às necessidades da pessoa. Prêmios e bônus são estímulos externos — só funcionam se conversarem com um motivo interno.', icon: 'bolt' },
      { id: 'p2-s2', timestamp: 480, formattedTime: '08:00', title: 'Psicanálise (Freud) vs. Análise do Comportamento (Skinner)', text: 'Na Psicanálise, motivação busca equilíbrio psíquico (homeostase); no Behaviorismo (Skinner), relaciona-se a operações estabelecedoras e reforço.', icon: 'psychology' },
      { id: 'p2-s3', timestamp: 900, formattedTime: '15:00', title: 'Ciclo Motivacional (Kurt Lewin)', text: 'Equilíbrio Interno → Estímulo/Incentivo → Necessidade (Motivo) → Tensão → Comportamento (Ação) → Resultado.', icon: 'loop' },
      { id: 'p2-s4', timestamp: 1320, formattedTime: '22:00', title: '3 Desfechos: Satisfação, Compensação ou Frustração', text: 'Se atende a necessidade = Satisfação (volta ao equilíbrio). Se substitui por algo parecido = Compensação. Se encontra barreira e não resolve = Frustração (gera tensão e estresse).', icon: 'mood' },
    ],
    writtenLesson: {
      intro: 'Todo gestor diz "preciso motivar minha equipe", mas a Unidade II corrige esse mito logo de cara: ninguém motiva ninguém de fora para dentro — o que você gerencia são estímulos e ambiente.',
      blocks: [
        { id: 'p2-b1', type: 'formula', title: '1. O Ciclo Motivacional (Lewin, 1942)', formula: 'Equilíbrio → Estímulo → Necessidade → Tensão → Ação → Satisfação / Compensação / Frustração', formulaLabel: 'Quando uma necessidade aparece, ela rompe o equilíbrio e gera tensão para agir', body: 'Como ilustra o PDF com o exemplo da caneta: duas pessoas precisam escrever, mas uma resolve com uma esferográfica comum e outra só se sente realizada com uma Montblanc — porque as necessidades e desejos são individuais!' },
        { id: 'p2-b2', type: 'comparison', title: '2. Satisfação vs. Compensação vs. Frustração', body: 'O que acontece quando a pessoa age para resolver sua necessidade?', items: [
          { label: 'Satisfação & Compensação', text: 'Satisfação: alcançou o objetivo e aliviou a tensão. Compensação: não conseguiu o alvo original, mas satisfez parcialmente com uma alternativa substituta.' },
          { label: 'Frustração', text: 'Uma barreira impediu a ação; a tensão não alivia e pode virar apatia, agressividade ou queda de rendimento no trabalho.' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Um chefe consegue "motivar" diretamente um funcionário?', back: 'Não diretamente: motivação é intrínseca. O gestor oferece estímulos/incentivos que podem despertar um motivo interno da pessoa.' },
      { front: 'Quais são os 3 possíveis desfechos do Ciclo Motivacional?', back: 'Satisfação (objetivo atingido), Compensação (substituição por outro objetivo) ou Frustração (barreira impede o alívio da tensão).' },
    ],
    exercises: [
      {
        id: 7201,
        topic: 'Ciclo Motivacional',
        question: 'Um funcionário quer uma promoção a gerente, mas a vaga é congelada; então ele aceita liderar um projeto especial para sentir reconhecimento. Qual desfecho do ciclo motivacional ocorreu?',
        options: [
          { id: 'p2-q1-a', letter: 'A', text: 'Equilíbrio estático sem tensão.' },
          { id: 'p2-q1-b', letter: 'B', text: 'Iniquidade positiva.' },
          { id: 'p2-q1-c', letter: 'C', text: 'Compensação (transferiu a satisfação para uma necessidade/objetivo substituto).' },
          { id: 'p2-q1-d', letter: 'D', text: 'Frustração irreversível.' },
        ],
        correctOptionId: 'p2-q1-c',
        explanation: 'Quando uma barreira impede o objetivo original e a pessoa alivia a tensão por meio de uma alternativa, ocorre Compensação.',
        confusionDiagnosis: 'Confundir Compensação (alvo substituto que alivia tensão) com Frustração (tensão presa sem alívio).',
      },
      {
        id: 7202,
        topic: 'Natureza Intrínseca da Motivação',
        question: 'Segundo a Unidade II, qual afirmação descreve corretamente o papel de um gestor diante da motivação da equipe?',
        options: [
          { id: 'p2-q2-a', letter: 'A', text: 'O gestor cria estímulos e condições de trabalho adequadas, pois a motivação em si é intrínseca a cada pessoa.' },
          { id: 'p2-q2-b', letter: 'B', text: 'O gestor injeta motivação diretamente nos colaboradores apenas com palestras.' },
          { id: 'p2-q2-c', letter: 'C', text: 'O mesmo estímulo financeiro produz exatamente o mesmo efeito em todas as pessoas.' },
          { id: 'p2-q2-d', letter: 'D', text: 'Motivação não possui relação com necessidades individuais.' },
        ],
        correctOptionId: 'p2-q2-a',
        explanation: 'A motivação nasce internamente a partir das necessidades de cada indivíduo; à organização cabe oferecer estímulos, reconhecimento e ambiente favorável.',
        confusionDiagnosis: 'Confundir estímulo/incentivo externo com a motivação intrínseca.',
      },
    ],
  },

  'psic-mod-3': {
    moduleId: 'psic-mod-3',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Unidade III · Teorias da Motivação: Maslow, Herzberg e Equidade',
    estimatedDuration: '30 min',
    youtubeQuery: 'Teorias da motivação Maslow Herzberg dois fatores teoria da equidade Adams aula',
    sessionObjective: 'Dominar as 3 teorias cobradas na Unidade III: Hierarquia das Necessidades (Maslow), Dois Fatores (Herzberg) e Teoria da Equidade (Adams).',
    simpleAnalogy: 'No experimento dos macacos-prego citado no seu PDF: enquanto os dois ganhavam pepino pela mesma tarefa, ambos ficavam felizes. Quando um começou a ganhar uva e o outro continuou no pepino, o segundo jogou o pepino fora revoltado — isso é a Teoria da Equidade!',
    examTip: 'A Unidade III cobra muito: 1) Os 5 degraus de Maslow; 2) Herzberg (pesquisa de Pittsburgh): Higiênicos (ambiente/salário/chefia) evitam insatisfação, Motivadores (cargo/crescimento/reconhecimento) geram satisfação; 3) Equidade: comparação justa entre esforço e recompensa.',
    summaryPoints: [
      { id: 'p3-s1', timestamp: 120, formattedTime: '02:00', title: 'Hierarquia das Necessidades (Maslow)', text: 'Base para o topo: Fisiológicas → Segurança → Sociais (afeto/pertencer) → Autoestima (status/reconhecimento) → Autorrealização.', icon: 'stacked_bar_chart' },
      { id: 'p3-s2', timestamp: 480, formattedTime: '08:00', title: 'Teoria dos Dois Fatores (Herzberg)', text: 'Pesquisa de Pittsburgh: Fatores Higiênicos (extrínsecos: salário, colegas, supervisão, ambiente) evitam insatisfação; Fatores Motivadores (intrínsecos: desafio, reconhecimento, crescimento) geram satisfação.', icon: 'balance' },
      { id: 'p3-s3', timestamp: 900, formattedTime: '15:00', title: 'Teoria da Equidade (Justiça Percebida)', text: 'Pessoas comparam o que entregam (esforço) com o que recebem (salário/reconhecimento) frente aos colegas. Se acharem injusto (iniquidade negativa), reduzem o esforço ou saem!', icon: 'gavel' },
    ],
    writtenLesson: {
      intro: 'A Unidade III traz as 3 teorias mais famosas de motivação no trabalho — e cada uma explica um pedaço real de por que alguém se engaja ou desanima na empresa.',
      blocks: [
        { id: 'p3-b1', type: 'comparison', title: '1. Herzberg (Dois Fatores): o que tira a raiva vs. o que dá gás', body: 'Herzberg descobriu que satisfação e insatisfação não são opostos na mesma régua:', items: [
          { label: 'Fatores Higiênicos (Extrínsecos)', text: 'Ambiente físico, supervisão, colegas, políticas e salário. Se ruins → geram insatisfação. Se bons → deixam a pessoa apenas neutra (sem reclamar).' },
          { label: 'Fatores Motivadores (Intrínsecos)', text: 'Conteúdo do trabalho, autonomia, responsabilidade, reconhecimento e aprendizado. São eles que geram satisfação verdadeira.' },
        ] },
        { id: 'p3-b2', type: 'example', title: '2. Teoria da Equidade (Experimento dos Macacos na Nature)', body: 'Como conta o PDF (Brosnan & Frans de Waal, Emory University), até macacos-prego rejeitam um pagamento justo (pepino) se veem o colega receber algo melhor (uva) pelo mesmo trabalho. Numa empresa, pagar menos ou reconhecer menos quem entrega igual destrói a motivação na hora!' },
      ],
    },
    flashcards: [
      { front: 'Na teoria de Herzberg, salário e ambiente são fatores higiênicos ou motivadores?', back: 'Higiênicos (extrínsecos): evitam insatisfação, mas sozinhos não criam motivação duradoura.' },
      { front: 'O que explica a Teoria da Equidade?', back: 'As pessoas comparam sua relação esforço/recompensa com a dos colegas; se percebem injustiça (iniquidade), tendem a reduzir o empenho ou buscar sair.' },
    ],
    exercises: [
      {
        id: 7301,
        topic: 'Teoria da Equidade',
        question: 'Um analista estava satisfeito com seu salário até descobrir que um colega recém-chegado na mesma função ganha 30% a mais entregando menos. Segundo a Unidade III, a queda de motivação dele é explicada pela:',
        options: [
          { id: 'p3-q1-a', letter: 'A', text: 'Teoria dos Traços.' },
          { id: 'p3-q1-b', letter: 'B', text: 'Produção em Massa.' },
          { id: 'p3-q1-c', letter: 'C', text: 'Suavização Exponencial.' },
          { id: 'p3-q1-d', letter: 'D', text: 'Teoria da Equidade (percepção de iniquidade negativa na comparação com o colega).' },
        ],
        correctOptionId: 'p3-q1-d',
        explanation: 'A percepção de injustiça na comparação esforço vs. recompensa é o núcleo da Teoria da Equidade.',
        confusionDiagnosis: 'Confundir Equidade com Pirâmide de Maslow.',
      },
      {
        id: 7302,
        topic: 'Herzberg',
        question: 'Segundo Herzberg (pesquisa de Pittsburgh), quais fatores estão ligados à SATISFAÇÃO real (fatores motivadores)?',
        options: [
          { id: 'p3-q2-a', letter: 'A', text: 'Apenas iluminação e ar-condicionado.' },
          { id: 'p3-q2-b', letter: 'B', text: 'Fatores intrínsecos ao cargo: realização, reconhecimento, responsabilidade e crescimento.' },
          { id: 'p3-q2-c', letter: 'C', text: 'Apenas regras burocráticas da empresa.' },
          { id: 'p3-q2-d', letter: 'D', text: 'Fatores estritamente higiênicos.' },
        ],
        correctOptionId: 'p3-q2-b',
        explanation: 'Fatores motivadores são intrínsecos ao trabalho em si; ambiente e supervisão são higiênicos.',
        confusionDiagnosis: 'Trocar fatores higiênicos (extrínsecos) por motivadores (intrínsecos).',
      },
    ],
  },

  'psic-mod-4': {
    moduleId: 'psic-mod-4',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Unidade IV · Liderança: Traços, Grid Gerencial, Situacional e Transformacional',
    estimatedDuration: '30 min',
    youtubeQuery: 'Teorias de liderança traços grid gerencial Blake Mouton situacional transacional transformacional aula',
    sessionObjective: 'Comparar as 4 grandes abordagens de liderança do PDF: Traços, Estilos (Grid Gerencial), Situacional/Contingencial e Transacional vs. Transformacional.',
    simpleAnalogy: 'Um chefe Transacional diz "bata a meta e ganhe bônus" (troca). Um líder Transformacional inspira o time a enxergar propósito, crescer e superar limites juntos.',
    examTip: 'Memorize os 4 blocos do PDF da Unidade IV: Traços = líder nasce pronto (físicos, habilidades, personalidade); Grid Gerencial (Blake & Mouton, 1 a 9) = foco em Pessoas vs. Tarefas; Situacional = adapta à maturidade e cenário; Transacional (troca/recompensa) vs. Transformacional (inspiração/mudança).',
    summaryPoints: [
      { id: 'p4-s1', timestamp: 120, formattedTime: '02:00', title: 'Teoria dos Traços (Líder Nato)', text: 'Acreditava que o líder já nasce pronto com traços físicos, habilidades e personalidade especiais — hoje superada por ignorar aprendizado e contexto.', icon: 'person' },
      { id: 'p4-s2', timestamp: 480, formattedTime: '08:00', title: 'Estilos e Grid Gerencial (Blake & Mouton)', text: 'Escala de 1 a 9 cruzando preocupação com Pessoas (vertical) e com Tarefas (horizontal): 1,1 Empobrecida; 9,1 Tarefa; 1,9 Clube de Campo; 5,5 Meio-termo; 9,9 Equipe.', icon: 'grid_on' },
      { id: 'p4-s3', timestamp: 900, formattedTime: '15:00', title: 'Enfoque Situacional / Contingencial', text: 'Não existe 1 estilo perfeito para tudo: em tarefa urgente e definida o líder dirige mais; com equipe madura buscando inovação, dá mais liberdade.', icon: 'tune' },
      { id: 'p4-s4', timestamp: 1320, formattedTime: '22:00', title: 'Liderança Transacional vs. Transformacional', text: 'Transacional opera na troca (meta cumprida = prêmio; falha = correção). Transformacional inspira visão, desenvolve pessoas e muda a cultura.', icon: 'auto_awesome' },
    ],
    writtenLesson: {
      intro: 'A Unidade IV mostra a evolução do que se entende por "bom líder" — saindo da ideia antiga de que liderança é dom de nascença até a liderança situacional e transformacional.',
      blocks: [
        { id: 'p4-b1', type: 'comparison', title: '1. Da Teoria dos Traços ao Enfoque Situacional', body: 'Compare como cada teoria enxerga a liderança:', items: [
          { label: 'Traços vs. Grid Gerencial', text: 'Traços: líder nasce pronto. Grid Gerencial (Blake & Mouton): comportamento aprendido medindo equilíbrio entre foco em Tarefas e foco em Pessoas (ideal 9,9).' },
          { label: 'Situacional vs. Transformacional', text: 'Situacional: adapta o jeito de liderar à equipe e urgência. Transformacional: engaja por visão, exemplo e desenvolvimento (indo além da troca Transacional).' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Qual era a premissa da Teoria dos Traços?', back: 'Que a liderança é nata (o líder já nasce pronto com traços físicos, habilidades e personalidade), sem depender de treinamento ou contexto.' },
      { front: 'Quais os dois eixos do Grid Gerencial de Blake e Mouton?', back: 'Preocupação com as Tarefas/Produção (eixo horizontal, 1 a 9) e Preocupação com as Pessoas (eixo vertical, 1 a 9).' },
      { front: 'Qual a diferença entre Liderança Transacional e Transformacional?', back: 'Transacional foca na troca (metas por recompensas/punições); Transformacional inspira propósito, visão e desenvolvimento da equipe.' },
    ],
    exercises: [
      {
        id: 7401,
        topic: 'Grid Gerencial',
        question: 'O Grid Gerencial de Blake e Mouton classifica o estilo do líder cruzando quais dois eixos (de 1 a 9)?',
        options: [
          { id: 'p4-q1-a', letter: 'A', text: 'Ativo Circulante e Passivo Circulante.' },
          { id: 'p4-q1-b', letter: 'B', text: 'Volume e Visibilidade.' },
          { id: 'p4-q1-c', letter: 'C', text: 'Atuação centrada nas Tarefas e atuação centrada nas Pessoas.' },
          { id: 'p4-q1-d', letter: 'D', text: 'Salário e Estoque.' },
        ],
        correctOptionId: 'p4-q1-c',
        explanation: 'Blake e Mouton cruzam foco em tarefas com foco em pessoas numa grade de 1 a 9.',
        confusionDiagnosis: 'Confundir Grid Gerencial com os 4 Vs de Produção.',
      },
      {
        id: 7402,
        topic: 'Liderança Situacional',
        question: 'Quando uma equipe é madura, comprometida e precisa inovar, o que sugere o Enfoque Situacional?',
        options: [
          { id: 'p4-q2-a', letter: 'A', text: 'Microgerenciamento rígido e autoritário.' },
          { id: 'p4-q2-b', letter: 'B', text: 'Um estilo mais participativo/delegativo, dando espaço e autonomia.' },
          { id: 'p4-q2-c', letter: 'C', text: 'Substituir a equipe inteira.' },
          { id: 'p4-q2-d', letter: 'D', text: 'Ignorar a situação e usar sempre o mesmo estilo.' },
        ],
        correctOptionId: 'p4-q2-b',
        explanation: 'Na abordagem situacional, o líder ajusta o grau de diretividade conforme a maturidade da equipe e a natureza da tarefa.',
        confusionDiagnosis: 'Achar que liderança situacional significa não ter critério.',
      },
    ],
  },

  'psic-mod-5': {
    moduleId: 'psic-mod-5',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Unidade V · Psicodinâmica do Trabalho e Estresse Organizacional',
    estimatedDuration: '30 min',
    youtubeQuery: 'Psicodinâmica do trabalho Dejours estresse ocupacional consequências físicas psicológicas comportamentais aula',
    sessionObjective: 'Entender a Psicodinâmica do Trabalho (prazer vs. sofrimento), o conceito dinâmico de estresse e suas 3 categorias de consequências (físicas, psicológicas e comportamentais).',
    simpleAnalogy: 'O trabalho pode ser fonte de orgulho e sentido (prazer) ou virar uma panela de pressão sem válvula (sofrimento/estresse) quando exige demais sem dar controle nem reconhecimento.',
    examTip: 'O Quadro 2 do PDF da Unidade V cai direto em prova! Separe bem as 3 consequências do estresse: Físicas (pressão alta, dor de cabeça), Psicológicas (ansiedade, depressão, procrastinação) e Comportamentais (absenteísmo, presenteísmo, turnover, distúrbio do sono)!',
    summaryPoints: [
      { id: 'p5-s1', timestamp: 120, formattedTime: '02:00', title: 'Psicodinâmica do Trabalho (Christophe Dejours)', text: 'Estuda como a organização do trabalho gera prazer ou sofrimento psíquico e quais defesas o trabalhador cria para suportar pressões.', icon: 'psychology_alt' },
      { id: 'p5-s2', timestamp: 480, formattedTime: '08:00', title: 'O que é Estresse (Robbins)', text: 'Condição dinâmica diante de uma oportunidade, limitação ou demanda percebida como importante e incerta ao mesmo tempo.', icon: 'bolt' },
      { id: 'p5-s3', timestamp: 900, formattedTime: '15:00', title: '3 Consequências do Estresse (Quadro 2 do PDF)', text: 'Físicas (dor de cabeça, pressão alta, risco cardíaco), Psicológicas (ansiedade, depressão, irritabilidade, procrastinação) e Comportamentais (absenteísmo, presenteísmo, turnover/rotatividade, insônia).', icon: 'health_and_safety' },
    ],
    writtenLesson: {
      intro: 'A Unidade V analisa o impacto emocional da rotina profissional — explicando por que o estresse não afeta só a saúde do funcionário, mas também custa caro para a empresa (faltas, turnover e queda de produtividade).',
      blocks: [
        { id: 'p5-b1', type: 'comparison', title: '1. Os 3 Grupos de Sintomas do Estresse (Quadro 2 do PDF)', body: 'Fácil de guardar para a prova e para a vida:', items: [
          { label: 'Físicos & Psicológicos', text: 'Físicos: dor de cabeça, pressão alta, problemas cardíacos, mudança no metabolismo. Psicológicos: ansiedade, tensão, depressão, irritabilidade e procrastinação.' },
          { label: 'Comportamentais (na empresa e em casa)', text: 'Queda de produtividade, Absenteísmo (faltas), Presenteísmo (ir trabalhar sem conseguir render), Rotatividade/Turnover, distúrbios do sono e alterações alimentares.' },
        ] },
      ],
    },
    flashcards: [
      { front: 'Qual a diferença entre Absenteísmo e Presenteísmo?', back: 'Absenteísmo é faltar ao trabalho. Presenteísmo é comparecer fisicamente, mas estar esgotado/adoecido e não conseguir render.' },
      { front: 'Cite 2 sintomas de cada grupo do estresse (Físico, Psicológico e Comportamental).', back: 'Físicos: dor de cabeça e pressão alta. Psicológicos: ansiedade e procrastinação. Comportamentais: insônia, absenteísmo e turnover.' },
    ],
    exercises: [
      {
        id: 7501,
        topic: 'Consequências do Estresse',
        question: 'No Quadro 2 da Unidade V, absenteísmo, presenteísmo, turnover (rotatividade) e distúrbios do sono são classificados como consequências:',
        options: [
          { id: 'p5-q1-a', letter: 'A', text: 'Apenas financeiras.' },
          { id: 'p5-q1-b', letter: 'B', text: 'Estímulos de produtividade.' },
          { id: 'p5-q1-c', letter: 'C', text: 'Fatores higiênicos positivos.' },
          { id: 'p5-q1-d', letter: 'D', text: 'Comportamentais do estresse.' },
        ],
        correctOptionId: 'p5-q1-d',
        explanation: 'Absenteísmo, presenteísmo, turnover e alterações no sono/alimentação compõem os sintomas comportamentais do estresse.',
        confusionDiagnosis: 'Misturar sintomas comportamentais (ações/hábitos) com físicos (pressão/dor de cabeça).',
      },
      {
        id: 7502,
        topic: 'Absenteísmo vs. Presenteísmo',
        question: 'Quando um colaborador comparece fisicamente ao expediente todos os dias, mas por exaustão emocional não consegue manter atenção nem produtividade, esse fenômeno é denominado:',
        options: [
          { id: 'p5-q2-a', letter: 'A', text: 'Presenteísmo.' },
          { id: 'p5-q2-b', letter: 'B', text: 'Turnover voluntário.' },
          { id: 'p5-q2-c', letter: 'C', text: 'Endomarketing.' },
          { id: 'p5-q2-d', letter: 'D', text: 'Liderança transformacional.' },
        ],
        correctOptionId: 'p5-q2-a',
        explanation: 'Presenteísmo é estar presente no posto de trabalho sem condições plenas de rendimento devido a sobrecarga, adoecimento ou esgotamento.',
        confusionDiagnosis: 'Confundir presenteísmo (estar lá sem conseguir render) com absenteísmo (falta física).',
      },
    ],
  },

  'psic-mod-6': {
    moduleId: 'psic-mod-6',
    disciplineCode: 'ADM-PSIC',
    discipline: 'Psicologia do Trabalho',
    topic: 'Unidade VI · Cultura, Endomarketing, Clima e Pesquisa de Clima',
    estimatedDuration: '30 min',
    youtubeQuery: 'Cultura organizacional clima organizacional pesquisa de clima endomarketing psicologia do trabalho aula',
    sessionObjective: 'Diferenciar Cultura de Clima, entender Endomarketing, por que mudar cultura é difícil e a regra de ouro da Pesquisa de Clima.',
    simpleAnalogy: 'Cultura é a personalidade da empresa (muda devagar). Clima é o humor do time hoje (muda rápido). Fazer Pesquisa de Clima e engavetar o resultado é igual perguntar a alguém o que está doendo e virar as costas!',
    examTip: 'Frase-chave do PDF da Unidade VI: "Pior do que não realizar uma Pesquisa de Clima é aplicá-la e não efetivar nenhuma ação de melhoria", porque isso cria expectativa e quebra a confiança da equipe!',
    summaryPoints: [
      { id: 'p6-s1', timestamp: 120, formattedTime: '02:00', title: 'Cultura Organizacional e Endomarketing', text: 'Cultura são os valores e hábitos compartilhados. O Endomarketing (marketing interno) fortalece essa cultura e alinha todas as áreas evitando "panelinhas" (subgrupos).', icon: 'apartment' },
      { id: 'p6-s2', timestamp: 480, formattedTime: '08:00', title: 'Mudança e Revaloração Cultural', text: 'Mudar cultura é lento e difícil porque mexe com hábitos enraizados, crenças e poder — exige exemplo da liderança e constância.', icon: 'change_circle' },
      { id: 'p6-s3', timestamp: 900, formattedTime: '15:00', title: 'Clima Organizacional e Marca Empregadora', text: 'Clima é a atmosfera psicológica sentida pelo time — impacta direto o desempenho, a retenção e até a atração de novos talentos no mercado.', icon: 'wb_sunny' },
      { id: 'p6-s4', timestamp: 1320, formattedTime: '22:00', title: 'Pesquisa de Clima Organizacional', text: 'Ferramenta estratégica para diagnosticar satisfação e dores — mas só funciona se gerar plano de ação real e devolutiva aos colaboradores.', icon: 'poll' },
    ],
    writtenLesson: {
      intro: 'A Unidade VI fecha Psicologia do Trabalho mostrando a cola invisível que mantém (ou destrói) uma equipe: Cultura, Clima e escuta real.',
      blocks: [
        { id: 'p6-b1', type: 'comparison', title: '1. Cultura vs. Clima + Papel do Endomarketing', body: 'Diferenças essenciais:', items: [
          { label: 'Cultura & Endomarketing', text: 'Cultura é a raiz profunda (valores/crenças). Endomarketing é o marketing voltado para o público interno para comunicar e fortalecer essa cultura.' },
          { label: 'Clima & Pesquisa de Clima', text: 'Clima é a percepção atual da equipe. A Pesquisa de Clima mede essa temperatura — e exige ações concretas depois para não gerar frustração.' },
        ] },
      ],
    },
    flashcards: [
      { front: 'O que é Endomarketing?', back: 'É o marketing institucional voltado para dentro da empresa (público interno), fortalecendo a cultura e alinhando as equipes.' },
      { front: 'O que é pior do que não fazer Pesquisa de Clima segundo a Unidade VI?', back: 'Fazer a pesquisa, criar expectativa nos colaboradores e não executar nenhuma ação de melhoria com os resultados.' },
    ],
    exercises: [
      {
        id: 7601,
        topic: 'Pesquisa de Clima',
        question: 'Segundo a Unidade VI, qual é o erro mais grave que uma organização pode cometer ao aplicar uma Pesquisa de Clima Organizacional?',
        options: [
          { id: 'p6-q1-a', letter: 'A', text: 'Garantir sigilo nas respostas.' },
          { id: 'p6-q1-b', letter: 'B', text: 'Dar devolutiva transparente ao time.' },
          { id: 'p6-q1-c', letter: 'C', text: 'Aplicar a pesquisa, criar expectativa nos colaboradores e não implementar nenhuma ação de melhoria.' },
          { id: 'p6-q1-d', letter: 'D', text: 'Medir clima periodicamente.' },
        ],
        correctOptionId: 'p6-q1-c',
        explanation: 'Perguntar e não agir quebra a credibilidade da gestão e piora ainda mais o clima.',
        confusionDiagnosis: 'Achar que aplicar o questionário sozinho já resolve o clima.',
      },
      {
        id: 7602,
        topic: 'Cultura vs. Clima Organizacional',
        question: 'Qual é a diferença fundamental entre Cultura Organizacional e Clima Organizacional?',
        options: [
          { id: 'p6-q2-a', letter: 'A', text: 'Cultura muda toda semana; clima nunca muda.' },
          { id: 'p6-q2-b', letter: 'B', text: 'Cultura envolve valores e crenças profundas de mudança lenta; clima é a percepção coletiva atual, mais sensível a eventos recentes.' },
          { id: 'p6-q2-c', letter: 'C', text: 'Ambos são sinônimos exatos.' },
          { id: 'p6-q2-d', letter: 'D', text: 'Clima existe apenas em indústrias e cultura apenas em serviços.' },
        ],
        correctOptionId: 'p6-q2-b',
        explanation: 'Cultura representa a identidade profunda da organização; clima reflete a atmosfera psicológica percebida no momento.',
        confusionDiagnosis: 'Tratar cultura e clima como se tivessem a mesma velocidade de mudança.',
      },
    ],
  },
};
