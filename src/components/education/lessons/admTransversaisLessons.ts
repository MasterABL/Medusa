import type { RichModuleLesson } from '../admRealLessons';

/**
 * Temas Transversais — Unidades I a IV
 * 100% baseado nos 4 PDFs reais baixados do Blackboard (Cruzeiro do Sul Virtual — 2026/2)
 */
export const ADM_TRANSVERSAIS_LESSONS: Record<string, RichModuleLesson> = {
  'transv-mod-1': {
    moduleId: 'transv-mod-1',
    disciplineCode: 'ADM-TRANSV',
    discipline: 'Temas Transversais',
    topic: 'Unidade I · Direitos Humanos, DUDH, Diversidade e Proteção Legal',
    estimatedDuration: '25 min',
    youtubeQuery: 'Direitos Humanos Declaração Universal 1948 cidadania dignidade aula',
    sessionObjective: 'Compreender a origem dos Direitos Humanos, a DUDH (1948), o Índice de Pobreza Multidimensional (IPM) e a proteção legal a minorias, povos indígenas e combate à tortura.',
    simpleAnalogy: 'Direitos Humanos são o "piso mínimo de dignidade" que vale para qualquer ser humano simplesmente por existir — independentemente de renda, origem, religião ou condição física.',
    examTip: 'Lembre dos marcos citados no PDF da Unidade I: DUDH (1948), Estatuto do Índio (Lei 6.001/1973 — direito à igualdade e à diferença), IPM (pobreza vai além da renda: inclui água, saneamento, saúde/educação) e crime de tortura inafiançável (CF Art. 5º XLIII e Lei 9.455/97).',
    summaryPoints: [
      { id: 't1-s1', timestamp: 120, formattedTime: '02:00', title: 'Declaração Universal dos Direitos Humanos (DUDH)', text: 'Nasce após os horrores da 2ª Guerra Mundial (1948) afirmando liberdade, igualdade, tolerância e dignidade universais.', icon: 'public' },
      { id: 't1-s2', timestamp: 480, formattedTime: '08:00', title: 'Pobreza Multidimensional (IPM) e Inclusão', text: 'Mede não só renda, mas acesso a água potável, saneamento, moradia, educação e saúde — base para políticas públicas e responsabilidade social.', icon: 'diversity_3' },
      { id: 't1-s3', timestamp: 840, formattedTime: '14:00', title: 'Povos Indígenas, Minorias e Proteção Constitucional', text: 'Estatuto do Índio (Lei 6.001/73) reconhece o direito de ser igual e diferente. A Constituição (Art. 5º, XLIII) define tortura como inafiançável e insuscetível de graça ou anistia; já o trabalho análogo à escravidão é crime grave previsto no Código Penal (Art. 149), sujeito inclusive à expropriação da propriedade (CF Art. 243), sem integrar o rol constitucional de crimes inafiançáveis do Art. 5º.', icon: 'gavel' },
    ],
    writtenLesson: {
      intro: 'A Unidade I (Prof. Paulo Celso Sanvito) conecta história dos Direitos Humanos com cidadania prática e responsabilidade ética nas empresas e na sociedade.',
      blocks: [
        { id: 't1-b1', type: 'concept', title: 'Direitos Humanos no dia a dia e nas organizações', body: 'Os Direitos Humanos protegem crianças, mulheres, pessoas com deficiência, povos indígenas e afrodescendentes, combatendo trabalho escravo contemporâneo e tortura (crime inafiançável e insuscetível de graça ou anistia na Constituição Federal).' },
      ],
    },
    flashcards: [
      { front: 'O que o Índice de Pobreza Multidimensional (IPM) avalia além da renda?', back: 'Acesso a água potável, saneamento básico, saúde, educação e condições dignas de moradia.' },
      { front: 'Como a Constituição Brasileira trata o crime de tortura?', back: 'Como crime inafiançável e insuscetível de graça ou anistia (Art. 5º, inciso XLIII).' },
    ],
    exercises: [
      {
        id: 9101,
        topic: 'Direitos Humanos',
        question: 'Segundo a Unidade I, reconhecer que os povos indígenas têm direito à igualdade e também o direito de manterem suas diferenças culturais está refletido em:',
        options: [
          { id: 't1-q1-a', letter: 'A', text: 'Na obrigação de apagar todas as culturas locais.' },
          { id: 't1-q1-b', letter: 'B', text: 'Na DUDH e no Estatuto do Índio (Lei 6.001/1973), protegendo identidade e diversidade.' },
          { id: 't1-q1-c', letter: 'C', text: 'Apenas em normas fiscais.' },
          { id: 't1-q1-d', letter: 'D', text: 'No Código de Trânsito.' },
        ],
        correctOptionId: 't1-q1-b',
        explanation: 'A proteção garante igualdade de direitos com respeito à identidade cultural própria.',
        confusionDiagnosis: 'Achar que igualdade significa apagar diferenças culturais.',
      },
      {
        id: 9102,
        topic: 'Pobreza Multidimensional (IPM)',
        question: 'Por que o Índice de Pobreza Multidimensional (IPM) é considerado mais abrangente do que medir apenas a renda monetária?',
        options: [
          { id: 't1-q2-a', letter: 'A', text: 'Porque considera apenas o PIB industrial.' },
          { id: 't1-q2-b', letter: 'B', text: 'Porque ignora saúde e educação.' },
          { id: 't1-q2-c', letter: 'C', text: 'Porque incorpora privações reais em saúde, educação, água potável, saneamento e moradia.' },
          { id: 't1-q2-d', letter: 'D', text: 'Porque substitui a Declaração Universal dos Direitos Humanos.' },
        ],
        correctOptionId: 't1-q2-c',
        explanation: 'O IPM avalia múltiplas dimensões de dignidade humana além da renda isolada.',
        confusionDiagnosis: 'Reduzir pobreza exclusivamente a renda mensal sem considerar acesso a serviços essenciais.',
      },
    ],
  },

  'transv-mod-2': {
    moduleId: 'transv-mod-2',
    disciplineCode: 'ADM-TRANSV',
    discipline: 'Temas Transversais',
    topic: 'Unidade II · História e Cultura Afro-Brasileira e Africana',
    estimatedDuration: '25 min',
    youtubeQuery: 'História e cultura afro-brasileira resistência capoeira formação do Brasil aula',
    sessionObjective: 'Compreender as raízes africanas na formação cultural brasileira, relatos históricos do tráfico atlântico e formas de resistência como comunidades e capoeira.',
    simpleAnalogy: 'A cultura brasileira — música, língua, culinária, dança e lutas sociais — carrega a marca viva dos povos africanos que resistiram e reconstruíram laços mesmo sob a escravidão.',
    examTip: 'O PDF da Unidade II destaca o relato biográfico de Mahommah G. Baquaqua (1854), a reconstrução de laços familiares/comunitários e a capoeira como expressão simultânea de cultura, música e autodefesa/resistência.',
    summaryPoints: [
      { id: 't2-s1', timestamp: 120, formattedTime: '02:00', title: 'Tráfico Atlântico e Relato de Baquaqua', text: 'O PDF traz a biografia de Mahommah G. Baquaqua (1854) mostrando o desenraizamento e a violência dos navios negreiros, onde muitos não sobreviviam à travessia.', icon: 'history_edu' },
      { id: 't2-s2', timestamp: 480, formattedTime: '08:00', title: 'Resistência, Comunidades e Capoeira', text: 'Mesmo com tentativas de dividir grupos, escravizados criaram redes de solidariedade, famílias, quilombos e a capoeira — que unia dança, ritmo e técnica de autodefesa.', icon: 'groups' },
    ],
    writtenLesson: {
      intro: 'A Unidade II (Profas. Andrea Borelli e Elisabete Guilherme) valoriza a contribuição estrutural das populações africanas e afro-brasileiras para a identidade e a história do Brasil.',
      blocks: [
        { id: 't2-b1', type: 'concept', title: 'Resistência Cultural e Formação Nacional', body: 'Longe de serem passivos, os povos africanos escravizados reconstruíram identidades, língua, religiosidade, família e formas de resistência como a capoeira (disfarçada em roda de dança e música, mas poderosa ferramenta de autodefesa).' },
      ],
    },
    flashcards: [
      { front: 'Por que a capoeira é destacada na Unidade II como símbolo de resistência?', back: 'Porque combinava dança, música e ritmo com movimentos ágeis de autodefesa usados para enfrentar perseguidores e preservar a cultura negra.' },
    ],
    exercises: [
      {
        id: 9201,
        topic: 'Cultura Afro-Brasileira',
        question: 'Na Unidade II, como a capoeira funcionava para os africanos escravizados e seus descendentes?',
        options: [
          { id: 't2-q1-a', letter: 'A', text: 'Apenas como esporte europeu importado no século XX.' },
          { id: 't2-q1-b', letter: 'B', text: 'Como ferramenta de controle dos senhores de engenho.' },
          { id: 't2-q1-c', letter: 'C', text: 'Como expressão cultural (música, dança, ritmo) e simultaneamente arte de autodefesa e resistência.' },
          { id: 't2-q1-d', letter: 'D', text: 'Sem nenhuma relação com a história afro-brasileira.' },
        ],
        correctOptionId: 't2-q1-c',
        explanation: 'A capoeira uniu expressão cultural, coletividade e técnica real de autodefesa.',
        confusionDiagnosis: 'Reduzir a capoeira apenas a entretenimento sem reconhecer seu papel histórico de resistência.',
      },
      {
        id: 9202,
        topic: 'Resistência e Formação Social',
        question: 'Qual é o papel histórico dos relatos biográficos (como o de Mahommah G. Baquaqua, 1854) e da formação de quilombos destacados na Unidade II?',
        options: [
          { id: 't2-q2-a', letter: 'A', text: 'Evidenciar a violência do tráfico atlântico e demonstrar agência, solidariedade e resistência ativa dos povos africanos.' },
          { id: 't2-q2-b', letter: 'B', text: 'Comprovar que não houve resistência durante o período escravista.' },
          { id: 't2-q2-c', letter: 'C', text: 'Mostrar que a cultura africana não influenciou a língua ou culinária brasileira.' },
          { id: 't2-q2-d', letter: 'D', text: 'Tratar exclusivamente da economia europeia do século XXI.' },
        ],
        correctOptionId: 't2-q2-a',
        explanation: 'Os registros históricos e quilombos demonstram a reconstrução de vínculos comunitários e a resistência contínua contra a escravidão.',
        confusionDiagnosis: 'Enxergar os povos escravizados como passivos na história brasileira.',
      },
    ],
  },

  'transv-mod-3': {
    moduleId: 'transv-mod-3',
    disciplineCode: 'ADM-TRANSV',
    discipline: 'Temas Transversais',
    topic: 'Unidade III · Questão Ambiental, Sustentabilidade, IBAMA e ISO',
    estimatedDuration: '25 min',
    youtubeQuery: 'Questão ambiental sustentabilidade política nacional meio ambiente IBAMA CONAMA ISO 14001 aula',
    sessionObjective: 'Entender os principais impactos ambientais industriais, o papel do IBAMA e do CONAMA na Política Nacional do Meio Ambiente e a padronização ISO (ISO 14001).',
    simpleAnalogy: 'Sustentabilidade é usar recursos hoje sem quebrar o planeta de amanhã — e para empresas, seguir normas como a ISO 14001 evita multas, reduz desperdício e abre portas no mercado.',
    examTip: 'Guarde as siglas do PDF da Unidade III: CONAMA (órgão consultivo e deliberativo), IBAMA (execução/relatório anual de qualidade ambiental) e ISO (criada em 1947; do grego "igualdade", padroniza gestão ambiental com a família ISO 14000).',
    summaryPoints: [
      { id: 't3-s1', timestamp: 120, formattedTime: '02:00', title: 'Impactos Industriais e Crescimento Desordenado', text: 'Poluição por óleos/graxas, vazamentos petrolíferos, pesca predatória, alto consumo elétrico do alumínio e ocupação desordenada do solo exigem gestão ambiental.', icon: 'eco' },
      { id: 't3-s2', timestamp: 480, formattedTime: '08:00', title: 'SISNAMA: CONAMA, IBAMA e Normas ISO', text: 'CONAMA delibera normas; IBAMA executa e divulga relatórios ambientais; a ISO (criada em 1947) cria padrões internacionais de gestão ambiental para empresas.', icon: 'verified' },
    ],
    writtenLesson: {
      intro: 'A Unidade III (Profa. Carla Caprara Parisi) mostra como cidadãos, governos e empresas dividem a responsabilidade pela sustentabilidade — conectando direto com a Produção mais Limpa (ADM).',
      blocks: [
        { id: 't3-b1', type: 'concept', title: 'Política Nacional do Meio Ambiente e Normalização ISO', body: 'O Brasil estrutura a proteção ambiental via SISNAMA (Conselho de Governo, CONAMA e IBAMA + Cadastro Técnico Federal). No setor empresarial, a ISO (International Organization for Standardization, 1947 — sigla inspirada no grego "igualdade") transforma princípios ambientais em normas auditáveis.' },
      ],
    },
    flashcards: [
      { front: 'Qual o papel do CONAMA e do IBAMA?', back: 'CONAMA é o órgão consultivo e deliberativo (cria resoluções/normas); IBAMA executa, fiscaliza e publica o Relatório de Qualidade do Meio Ambiente.' },
      { front: 'O que significa a escolha da sigla ISO (1947)?', back: 'Vem do grego "isos" (igualdade), refletindo a padronização internacional de normas técnicas e gerenciais.' },
    ],
    exercises: [
      {
        id: 9301,
        topic: 'Órgãos Ambientais',
        question: 'Na estrutura ambiental brasileira (SISNAMA — Lei 6.938/81) descrita na Unidade III, qual órgão atua como conselho consultivo e deliberativo?',
        options: [
          { id: 't3-q1-a', letter: 'A', text: 'Banco Central.' },
          { id: 't3-q1-b', letter: 'B', text: 'Conselho Fiscal S.A.' },
          { id: 't3-q1-c', letter: 'C', text: 'CVM.' },
          { id: 't3-q1-d', letter: 'D', text: 'CONAMA (Conselho Nacional do Meio Ambiente).' },
        ],
        correctOptionId: 't3-q1-d',
        explanation: 'O CONAMA é o órgão consultivo e deliberativo do SISNAMA; o IBAMA executa e fiscaliza.',
        confusionDiagnosis: 'Confundir CONAMA (deliberativo) com IBAMA (executor/fiscalizador).',
      },
      {
        id: 9302,
        topic: 'Gestão Ambiental e ISO 14001',
        question: 'Para uma indústria, adotar um Sistema de Gestão Ambiental alinhado à família ISO 14000 contribui diretamente para:',
        options: [
          { id: 't3-q2-a', letter: 'A', text: 'Aumentar o desperdício de energia e resíduos.' },
          { id: 't3-q2-b', letter: 'B', text: 'Reduzir impactos ambientais, prevenir multas regulatórias e elevar competitividade com processos auditáveis.' },
          { id: 't3-q2-c', letter: 'C', text: 'Dispensar licenciamento ambiental obrigatório.' },
          { id: 't3-q2-d', letter: 'D', text: 'Substituir as demonstrações financeiras.' },
        ],
        correctOptionId: 't3-q2-b',
        explanation: 'A família ISO 14000 padroniza controles ambientais, reduz desperdícios e fortalece conformidade legal e reputação.',
        confusionDiagnosis: 'Achar que certificação ISO substitui a legislação ambiental pública.',
      },
    ],
  },

  'transv-mod-4': {
    moduleId: 'transv-mod-4',
    disciplineCode: 'ADM-TRANSV',
    discipline: 'Temas Transversais',
    topic: 'Unidade IV · Prevenção ao Uso, Abuso e Dependência de Álcool e Drogas',
    estimatedDuration: '25 min',
    youtubeQuery: 'Prevenção uso abuso dependência álcool drogas políticas públicas trabalho aula',
    sessionObjective: 'Entender os fatores socioculturais das dependências (substâncias lícitas, ilícitas e hábitos), impactos no ambiente de trabalho e o papel das políticas públicas de prevenção e acolhimento.',
    simpleAnalogy: 'Dependência não é "falta de caráter" — é uma condição complexa de saúde e contexto social que exige prevenção, informação e rede pública de apoio, não só punição.',
    examTip: 'A Unidade IV enfatiza que dependências envolvem tanto drogas lícitas (álcool, tabaco, medicamentos) quanto ilícitas e hábitos compulsivos — e que políticas públicas universais e acolhimento são essenciais na prevenção.',
    summaryPoints: [
      { id: 't4-s1', timestamp: 120, formattedTime: '02:00', title: 'Drogas Lícitas, Ilícitas e Hábitos', text: 'O problema atravessa substâncias legais (álcool, fármacos), ilegais e dependências comportamentais, afetando vínculos familiares e profissionais.', icon: 'health_and_safety' },
      { id: 't4-s2', timestamp: 480, formattedTime: '08:00', title: 'Prevenção e Políticas Públicas no Trabalho', text: 'Enfrentar a dependência exige olhar sociocultural, serviços públicos gratuitos de saúde/atenção e postura preventiva e ética das empresas.', icon: 'support_agent' },
    ],
    writtenLesson: {
      intro: 'A Unidade IV (Profa. Dra. Eliane Ganev) prepara profissionais para lidar com respeito, ética e base técnica diante do uso abusivo e dependência de álcool, drogas e hábitos no ambiente de trabalho.',
      blocks: [
        { id: 't4-b1', type: 'concept', title: 'Olhar Sociocultural e Prevenção', body: 'A dependência impõe um modo de vida que aprisiona o indivíduo e afeta saúde e produtividade. A abordagem moderna combina educação preventiva, redução de estigma e fortalecimento de redes públicas de atenção.' },
      ],
    },
    flashcards: [
      { front: 'A prevenção às dependências trata apenas de drogas ilícitas?', back: 'Não! Abrange drogas lícitas (álcool, tabaco, medicamentos), ilícitas e também dependências comportamentais/hábitos.' },
    ],
    exercises: [
      {
        id: 9401,
        topic: 'Prevenção às Dependências',
        question: 'Segundo a Unidade IV, uma abordagem adequada ao abuso de álcool e drogas no ambiente profissional e social deve priorizar:',
        options: [
          { id: 't4-q1-a', letter: 'A', text: 'Ignorar completamente substâncias lícitas como o álcool.' },
          { id: 't4-q1-b', letter: 'B', text: 'Tratar dependência apenas como problema isolado sem impacto social.' },
          { id: 't4-q1-c', letter: 'C', text: 'Prevenção, compreensão dos fatores socioculturais e acesso a políticas públicas e redes de atenção.' },
          { id: 't4-q1-d', letter: 'D', text: 'Substituir atendimento de saúde por silêncio.' },
        ],
        correctOptionId: 't4-q1-c',
        explanation: 'A prevenção eficaz integra olhar sociocultural, educação e redes públicas/institucionais de atenção.',
        confusionDiagnosis: 'Focar apenas em substâncias ilícitas esquecendo o peso do álcool e de hábitos compulsivos.',
      },
      {
        id: 9402,
        topic: 'Substâncias Lícitas vs. Ilícitas',
        question: 'No contexto de saúde do trabalhador abordado na Unidade IV, por que substâncias lícitas (como álcool e certos medicamentos) exigem atenção preventiva equivalente?',
        options: [
          { id: 't4-q2-a', letter: 'A', text: 'Porque são aceitas socialmente, mas também podem gerar dependência, acidentes e adoecimento quando usadas de forma abusiva.' },
          { id: 't4-q2-b', letter: 'B', text: 'Porque substâncias lícitas não causam nenhum efeito no organismo.' },
          { id: 't4-q2-c', letter: 'C', text: 'Porque afetam apenas quem não trabalha.' },
          { id: 't4-q2-d', letter: 'D', text: 'Porque dispensam acompanhamento médico.' },
        ],
        correctOptionId: 't4-q2-a',
        explanation: 'A legalidade de uma substância não elimina o risco de uso abusivo, dependência e impactos na segurança do trabalho.',
        confusionDiagnosis: 'Acreditar que apenas drogas ilícitas provocam dependência química ou riscos laborais.',
      },
    ],
  },
};
