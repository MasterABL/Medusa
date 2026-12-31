import type { RichModuleLesson } from '../admRealLessons';
import type { TrackModuleItem } from '../types';

// Exercícios e explicações autorais, orientados pelos objetos de conhecimento da Matriz Inep.
// Não são questões oficiais nem representam cobertura integral do exame.
type Question = [string, string, string[], number, string, string];
type Unit = {
  id: string; code: string; subject: string; topic: string; concept: string;
  analogy: string; formula: string; example: string; application: string;
  contrast: [string,string]; questions: Question[];
};
const expandedWriting: Partial<Record<string, RichModuleLesson['writtenLesson']>> = {
  genetica: {
    intro: 'Siga uma ervilha da vagem até o núcleo de uma célula do embrião. Aí você pode comparar as duas versões do gene representadas por A e a.',
    blocks: [
      { id: 'enem-v2-genetica-b1', type: 'concept', title: 'O que é um alelo?', body: 'Um gene é um trecho de DNA com uma função. Um alelo é uma versão desse trecho. Imagine duas cópias do mesmo trecho em cromossomos homólogos. A posição é a mesma, mas a sequência de DNA pode variar. No desenho, as letras A e a são rótulos para essas versões.' },
      { id: 'enem-v2-genetica-b2', type: 'example', title: 'O que significam AA, Aa e aa?', body: 'Esses pares são genótipos. Cada letra é um alelo herdado por meio de um gameta. Na cor dos cotilédones da ervilha, usamos A para a versão dominante associada ao amarelo. AA e Aa são amarelas e aa é verde. Durante a maturação, a perda de clorofila deixa os cotilédones amarelos. No genótipo aa, a clorofila é retida, e eles ficam verdes. A cor observada é o fenótipo.' },
      { id: 'enem-v2-genetica-b3', type: 'application', title: 'Cruze duas plantas Aa', body: 'Cada planta pode transmitir A ou a com a mesma chance. Combine as duas possibilidades de cada planta. O quadro mostra AA, Aa, Aa e aa. Três das quatro combinações produzem amarelo e uma produz verde. A proporção é uma probabilidade para cada semente.' },
      { id: 'enem-v2-genetica-b4', type: 'concept', title: 'Por que existe variabilidade?', body: 'Alterações na sequência do DNA podem originar novas versões de um gene. A reprodução combina versões herdadas dos parentais de formas diferentes. Por isso, sementes da mesma vagem podem apresentar genótipos diferentes.' },
      { id: 'enem-v2-genetica-b5', type: 'application', title: 'Compare AA e Aa no modelo', body: 'Amplie até a etapa Alelo e alterne AA e Aa. Em AA, as duas cópias têm a mesma versão. Em Aa, as versões são diferentes. Explique por que ambas as sementes ainda aparecem amarelas.' },
    ],
  },
  'geometria-plana': {
    intro: 'Um terreno de 6 m por 4 m precisa de cerca e grama. A mesma planta responde a duas perguntas diferentes: quanto mede a volta e quanto cabe dentro?',
    blocks: [
      { id: 'enem-v2-geometria-plana-b1', type: 'concept', title: 'Cerca: some os lados', body: 'Comece em um canto e percorra o contorno uma vez. Você anda 6 m, 4 m, 6 m e 4 m. A soma é 20 m de cerca. O nome dessa medida é perímetro.' },
      { id: 'enem-v2-geometria-plana-b2', type: 'example', title: 'Grama: conte os quadrados', body: 'Divida o interior em quadrados de 1 m por 1 m. Há 4 fileiras de 6 quadrados, totalizando 24 m². O nome dessa medida é área. Se cortar o retângulo pela diagonal, cada triângulo fica com metade da área, 12 m². Para cercar o triângulo, conte os dois lados retos e também a diagonal.' },
      { id: 'enem-v2-geometria-plana-b3', type: 'example', title: 'Por que dobrar os lados quadruplica a área?', body: 'O terreno de 6 m por 4 m passa a medir 12 m por 8 m. A cerca passa de 20 m para 40 m. A superfície passa de 24 m² para 96 m². São duas vezes mais quadrados por fileira e duas vezes mais fileiras. Esse é o motivo de multiplicar 2 × 2.' },
      { id: 'enem-v2-geometria-plana-b4', type: 'application', title: 'Experimente na planta', body: 'Escolha “Cercar o contorno” e altere a ampliação de 1× para 3×. Depois escolha “Cobrir o interior”. Compare o que triplicou com o que ficou nove vezes maior.' },
      { id: 'enem-v2-geometria-plana-b5', type: 'example', title: 'E se o terreno tiver um canteiro circular?', body: 'O raio é a distância do centro à borda. Para cobrir um canteiro com 2 m de raio, use área = π × 2² = 4π m². Para contornar o canteiro, use 2 × π × 2 = 4π m. Mesmo que os números coincidam neste exemplo, as unidades e o que você está medindo são diferentes.' },
    ],
  },
  eletrodinamica: {
    intro: 'Comece com uma bateria, um fio, um resistor e uma chave. Para a corrente continuar passando, a carga precisa de um caminho fechado até o outro terminal da bateria.',
    blocks: [
      { id: 'enem-v2-eletrodinamica-b1', type: 'concept', title: 'Tensão, corrente e resistência', body: 'Tensão (V) indica a energia transferida por unidade de carga entre dois pontos. Corrente (A) mede quanta carga passa por um ponto a cada segundo. Resistência (Ω) indica quanto o componente se opõe à passagem da corrente. Para um resistor ôhmico vale I = U ÷ R. Com 12 V nas pontas de um resistor de 6 Ω, passam 2 A.' },
      { id: 'enem-v2-eletrodinamica-b2', type: 'example', title: 'Série: um caminho', body: 'Ligue dois resistores de 6 Ω um depois do outro. Eles somam 12 Ω. Com uma fonte de 12 V, passa 1 A em cada resistor. Abra a chave geral: o caminho se rompe e a corrente para nos dois.' },
      { id: 'enem-v2-eletrodinamica-b3', type: 'example', title: 'Paralelo: dois caminhos', body: 'Ligue os mesmos resistores em dois ramos, cada um entre os terminais da mesma bateria. Cada ramo recebe 12 V, então passam 2 A em cada um. No fio da bateria passam 4 A. Abra apenas o segundo ramo: sua corrente vira zero, e o primeiro continua com 2 A.' },
      { id: 'enem-v2-eletrodinamica-b4', type: 'application', title: 'Potência e energia na conta de luz', body: 'Potência é a velocidade com que a energia é transferida. Multiplique tensão e corrente para obter watts. Energia também depende de quanto tempo o aparelho ficou ligado. Um aparelho de 800 W equivale a 0,8 kW. Ligado por 2 horas, consome 0,8 × 2 = 1,6 kWh.' },
      { id: 'enem-v2-eletrodinamica-b5', type: 'application', title: 'Preveja o que acontece antes de abrir a chave', body: 'Na bancada, selecione paralelo e abra apenas a chave do segundo ramo. Confira a corrente do primeiro ramo e a corrente total. Em seguida, abra a chave geral. Explique por que a primeira mudança afeta só um ramo e a segunda afeta o circuito inteiro.' },
    ],
  },
};

const units: Unit[] = [
{
 id:'mecanica',code:'FIS',subject:'Física',topic:'Mecânica: movimento, forças e energia',
 concept:'Velocidade média é deslocamento dividido pelo intervalo de tempo; aceleração mede a variação da velocidade. A resultante das forças determina a aceleração, não a velocidade. Energia cinética depende do quadrado da velocidade.',
 analogy:'Um ônibus pode manter velocidade constante mesmo com motor ligado: tração e resistências se equilibram.',
 formula:'vₘ = Δs/Δt · ΣF = m·a · Ec = m·v²/2',
 example:'Um carrinho de 2 kg parte do repouso com força resultante constante de 6 N. A aceleração é 3 m/s². Após 4 s, v=12 m/s e Ec=144 J. A força atua por 24 m: trabalho 144 J.',
 application:'Em uma frenagem, o cinto exerce força que reduz a velocidade do ocupante junto com o veículo. Comparar distâncias de frenagem exige controlar velocidade e condições de atrito.',
 contrast:['Força resultante nula implica velocidade constante, inclusive zero.','Força resultante não nula implica aceleração; pode alterar módulo ou direção da velocidade.'],
 questions:[
 ['Cinemática','Um ônibus percorre 12 km em 24 min. Qual rapidez média?',['12 km/h','24 km/h','30 km/h','48 km/h'],2,'24 min = 0,4 h; 12/0,4 = 30 km/h.','Converter minutos em horas.'],
 ['Dinâmica','Uma caixa de 10 kg recebe 50 N para a direita e 20 N para a esquerda. Qual aceleração?',['3 m/s² para a direita','5 m/s² para a direita','7 m/s² para a esquerda','2 m/s² para a esquerda'],0,'Resultante = 50−20 = 30 N; a=30/10=3 m/s².','Somar forças opostas sem considerar sentido.'],
 ['Energia','Se a velocidade de um carro dobra sem mudar massa, sua energia cinética fica:',['igual','duas vezes maior','três vezes maior','quatro vezes maior'],3,'Ec é proporcional a v²; (2v)²=4v².','Tratar grandeza quadrática como linear.']
 ]},
{
 id:'estequiometria',code:'QUI',subject:'Química',topic:'Estequiometria: reações, mol e rendimento',
 concept:'Uma equação balanceada conserva os átomos e expressa proporções em mol. A massa molar converte massa em quantidade de matéria. O reagente limitante determina o produto máximo.',
 analogy:'Uma receita de dois ovos para um bolo não produz três bolos com apenas quatro ovos, mesmo havendo farinha sobrando.',
 formula:'n = m/M · rendimento = produto real/produto teórico × 100%',
 example:'2H₂ + O₂ → 2H₂O. Com 4 mol de H₂ e 1 mol de O₂, o oxigênio limita a reação. Consomem-se 2 mol de H₂ e formam-se 2 mol de água; sobram 2 mol de H₂.',
 application:'Em processos industriais, reagentes em excesso podem aumentar conversão, mas não alteram a razão exigida pela equação e podem exigir recuperação de material.',
 contrast:['Coeficientes indicam proporção molar, não razão direta de massas.','Índices do composto são parte da identidade química; não se alteram para balancear.'],
 questions:[
 ['Mol','Quantos mol há em 36 g de água (M=18 g/mol)?',['0,5','2','18','36'],1,'n=36/18=2 mol.','Confundir massa com quantidade de matéria.'],
 ['Reagente limitante','Em N₂+3H₂→2NH₃, misturam-se 2 mol N₂ e 3 mol H₂. Quantos mol NH₃ no máximo?',['1','3','4','2'],3,'H₂ limita; 3 mol H₂ geram 2 mol NH₃.','Usar o reagente em excesso para calcular produto.'],
 ['Rendimento','Produto teórico de 80 g; massa obtida de 60 g. Qual rendimento?',['75%','60%','80%','133%'],0,'60/80×100=75%.','Dividir produto teórico pelo real.']
 ]},
{
 id:'genetica',code:'BIO',subject:'Biologia',topic:'Genética: herança, DNA e variabilidade',
 concept:'Alelos são variantes de um gene. Genótipo é a composição genética e fenótipo resulta da interação entre genótipo e ambiente. Mendel descreve segregação dos alelos; a segregação independente pressupõe loci não ligados ou suficientemente distantes.',
 analogy:'Cada responsável recebe uma das duas versões de um manual e transmite uma versão a cada gameta; a combinação depende do acaso.',
 formula:'Aa × Aa → 1/4 AA, 1/2 Aa, 1/4 aa',
 example:'Se A é dominante completo sobre a, Aa × aa gera 1/2 Aa e 1/2 aa. A chance de fenótipo dominante é 50%, em cada descendente, independentemente dos anteriores.',
 application:'Testes genéticos, seleção agrícola e aconselhamento usam probabilidades; herança complexa, penetrância e ambiente impedem extrapolar todo traço ao modelo de um único gene.',
 contrast:['Dominante não quer dizer mais comum nem melhor.','Recessivo aparece no fenótipo no modelo simples quando não há alelo dominante.'],
 questions:[
 ['Herança','Aa × Aa com dominância completa: proporção fenotípica recessiva?',['25%','50%','75%','100%'],0,'Apenas aa, uma entre quatro combinações.','Confundir proporção genotípica e fenotípica.'],
 ['Probabilidade','Em Aa × aa, se os dois primeiros filhos são aa, chance do próximo ser Aa?',['0%','25%','50%','100%'],2,'Cada concepção é um evento independente nesse modelo.','Achar que eventos anteriores compensam o próximo.'],
 ['DNA','Por que indivíduos geneticamente idênticos podem apresentar diferenças fenotípicas?',['Porque DNA não contém genes','Porque ambiente e expressão gênica influenciam fenótipos','Porque todos os alelos são recessivos','Porque hereditariedade não existe'],1,'Fenótipos dependem de fatores genéticos e ambientais.','Reduzir características apenas ao genótipo.']
 ]},
{
 id:'geometria-plana',code:'MAT',subject:'Matemática',topic:'Geometria plana: áreas, perímetros e semelhança',
 concept:'Perímetro mede contorno; área mede superfície. Em figuras semelhantes com razão linear k, perímetros variam por k e áreas por k².',
 analogy:'Dobrar a largura e o comprimento de uma caixa de papelão plana quadruplica a superfície, não apenas duplica.',
 formula:'Aret=b·h · Atri=b·h/2 · Acírc=πr² · A₂/A₁=k²',
 example:'Um terreno retangular de 12×8 m tem 96 m² e 40 m de perímetro. Uma maquete em escala 1:100 mede 12×8 cm; a área é 96 cm², respeitando a razão quadrática.',
 application:'Calcule área útil separadamente de área total quando houver recortes ou obstáculos; só depois aplique custo por metro quadrado.',
 contrast:['Perímetro: unidades lineares, como m.','Área: unidades quadradas, como m².'],
 questions:[
 ['Área','Uma sala de 5×4 m tem um recorte de 2 m². Área útil?',['18 m²','20 m²','22 m²','16 m²'],0,'Área inicial 20 m² menos recorte 2 m² = 18 m².','Somar em vez de subtrair recorte.'],
 ['Semelhança','O lado de um quadrado aumenta 50%. Sua área aumenta quanto?',['50%','100%','125%','150%'],2,'(1,5)²=2,25; aumento=125%.','Aplicar razão linear à área.'],
 ['Círculo','Um disco tem raio 3 m. Qual área?',['6π m²','9π m²','3π m²','12π m²'],1,'Área = π vezes o raio ao quadrado: 9π m².','Confundir área e comprimento da circunferência.']
 ]},
{
 id:'eletrodinamica',code:'FIS',subject:'Física',topic:'Eletrodinâmica: circuitos, potência e consumo',
 concept:'Corrente é fluxo de carga por tempo. A tensão relaciona energia por carga e a resistência ôhmica relaciona tensão e corrente. Em série, corrente comum; em paralelo, tensão comum.',
 analogy:'Dois caminhos em paralelo permitem divisão do fluxo; interromper um não necessariamente interrompe o outro.',
 formula:'U=R·I · P=U·I · E=P·t',
 example:'Chuveiro de 5,5 kW usado 20 min por dia consome 5,5×(1/3)=1,83 kWh/dia; em 30 dias, 55 kWh. O custo depende da tarifa e encargos reais.',
 application:'Compare potência nominal e tempo real de uso; potência maior não significa sempre mais energia consumida quando a duração é menor.',
 contrast:['Série: R equivalente soma resistências.','Paralelo: 1/Req = soma de 1/R; Req fica abaixo da menor resistência positiva.'],
 questions:[
 ['Consumo','Aparelho de 800 W ligado 2 h consome:',['0,4 kWh','800 kWh','1,6 kWh','1600 kWh'],2,'800 W=0,8 kW; 0,8×2=1,6 kWh.','Confundir watts com quilowatts.'],
 ['Lei de Ohm','Em resistor de 6 Ω sob 12 V, corrente?',['2 A','0,5 A','72 A','18 A'],0,'I=12/6=2 A.','Multiplicar em vez de dividir.'],
 ['Paralelo','Dois resistores de 6 Ω em paralelo: resistência equivalente?',['12 Ω','6 Ω','1 Ω','3 Ω'],3,'1/Req=1/6+1/6=1/3.','Aplicar fórmula de série.']
 ]},
{
 id:'ecologia',code:'BIO',subject:'Biologia',topic:'Ecologia: fluxos de energia e impactos ambientais',
 concept:'Energia flui pela cadeia alimentar e parte se dissipa como calor; matéria circula por ciclos biogeoquímicos. Eutrofização envolve nutrientes, proliferação de algas e consumo de oxigênio por decomposição.',
 analogy:'Uma lagoa recebe fertilizante da chuva e cresce em algas; após decomposição, o oxigênio pode ficar insuficiente para peixes.',
 formula:'Produtores → consumidores → decompositores (matéria retorna aos ciclos)',
 example:'Com produção de 1.000 kJ e eficiência de transferência de 10% em um caso hipotético, consumidor primário recebe 100 kJ e secundário 10 kJ. A eficiência real varia.',
 application:'Tratamento de esgoto e redução do excesso de nutrientes na agricultura atacam a causa da eutrofização; retirar peixes mortos não resolve o excesso de nutrientes.',
 contrast:['Bioacumulação: substância se acumula em um organismo.','Biomagnificação: concentração aumenta em níveis tróficos superiores, para certas substâncias persistentes.'],
 questions:[
 ['Eutrofização','Após excesso de fosfato, algas crescem e morrem. Qual causa provável da queda de oxigênio?',['Evaporação de todo o oxigênio','Decomposição microbiana da matéria orgânica','Produção de fosfato pelos peixes','Desaparecimento total da luz'],1,'Decompositores aeróbios consomem oxigênio ao degradar matéria.','Confundir proliferação com mecanismo posterior.'],
 ['Energia','Em uma cadeia, produtores armazenam 5.000 kJ, transferência de 10% em cada nível. Consumidor secundário recebe:',['500 kJ','5.000 kJ','50 kJ','5 kJ'],2,'5.000×0,1×0,1=50 kJ.','Contar apenas uma transferência.'],
 ['Impactos','Qual ação ataca diretamente a origem de eutrofização causada por esgoto doméstico?',['Remover apenas algas','Aumentar a pesca','Adicionar mais fertilizantes','Tratar o esgoto antes do lançamento'],3,'Tratamento adequado reduz nutrientes e carga orgânica.','Tratar sintomas em vez da fonte.']
 ]},
{
 id:'organica',code:'QUI',subject:'Química',topic:'Química orgânica: funções e propriedades',
 concept:'Funções orgânicas são reconhecidas pelo grupo funcional. Álcool tem hidroxila ligada a carbono saturado; ácido carboxílico tem −COOH; éster tem −COO− entre grupos carbônicos.',
 analogy:'O grupo funcional funciona como uma característica estrutural que ajuda a prever propriedades, mas o tamanho da cadeia também influencia.',
 formula:'Ácido carboxílico + álcool ⇌ éster + água',
 example:'Ácido etanoico reage com etanol em condições adequadas, formando etanoato de etila e água. A reação é reversível; condições de equilíbrio importam.',
 application:'A polaridade e ligações de hidrogênio ajudam a explicar solubilidade e ebulição. Cadeias hidrocarbônicas longas tendem a reduzir solubilidade em água.',
 contrast:['Álcool: R−OH com OH em carbono saturado.','Ácido carboxílico: R−C(=O)−OH, grupo funcional diferente.'],
 questions:[
 ['Funções','Identifique CH₃COOH.',['Éster','Álcool','Ácido carboxílico','Cetona'],2,'O grupo −COOH identifica ácido carboxílico.','Reconhecer apenas a presença de OH.'],
 ['Esterificação','Ácido carboxílico reage com álcool para formar principalmente:',['Éster e água','Sal e gás hidrogênio','Cetona e oxigênio','Alceno e amônia'],0,'Esterificação é formação de éster e água, reversível.','Confundir esterificação e neutralização.'],
 ['Solubilidade','Dois álcoois com mesma função, um com cadeia maior. Em geral, o maior é:',['mais solúvel em água','sempre gasoso','idêntico em solubilidade','menos solúvel em água'],3,'A parte apolar maior desfavorece interação com água; ramificações também influenciam.','Ignorar a parcela apolar.']
 ]},
{
 id:'funcoes',code:'MAT',subject:'Matemática',topic:'Funções afim e quadrática: gráficos e aplicações',
 concept:'Função associa uma saída a cada entrada do domínio. Na função afim ax+b, a é a inclinação, b a interseção vertical. A quadrática ax²+bx+c (a≠0) tem parábola e vértice.',
 analogy:'Um transporte que cobra tarifa inicial e preço por km representa uma função afim.',
 formula:'f(x)=ax+b · xv=−b/(2a) · Δ=b²−4ac',
 example:'Uma tarifa de R$5 mais R$2 por km dá f(x)=5+2x. Em 8 km, R$21. O valor inicial não é zero; dobrar km não dobra o total.',
 application:'Em problemas de máximo e mínimo, determine o domínio físico e verifique o vértice e as extremidades permitidas.',
 contrast:['Afim: variação constante por unidade de x.','Quadrática: variação da inclinação; concavidade depende do sinal de a.'],
 questions:[
 ['Afim','f(x)=3x+8. Qual f(4)?',['20','12','32','15'],0,'Substitua x por 4: 3×4+8=20.','Ignorar o termo fixo.'],
 ['Vértice','f(x)=−x²+8x+1. Em qual x há máximo?',['−4','8','4','0'],2,'xv=−8/(2×−1)=4; a<0.','Inverter sinal do vértice.'],
 ['Interpretação','Uma tarifa de R$10 fixos mais R$3 por km muda para R$12 fixos, mantendo R$3/km. O gráfico:',['fica horizontal','sobe 2 unidades sem mudar inclinação','duplica a inclinação','passa pela origem'],1,'A inclinação permanece 3; intercepto aumenta 2.','Confundir tarifa inicial e taxa por km.']
 ]},
{
 id:'era-vargas',code:'HIS',subject:'História',topic:'Era Vargas: trabalho, Estado Novo e cidadania',
 concept:'A Era Vargas (1930–1945) teve Governo Provisório, período constitucional e Estado Novo. A legislação trabalhista ampliou direitos de parte dos trabalhadores urbanos, coexistindo com controle estatal sobre sindicatos, censura e autoritarismo.',
 analogy:'Uma política pública pode ampliar um direito e, ao mesmo tempo, limitar a liberdade política; analise os dois aspectos.',
 formula:'1930–1934: Provisório · 1934–1937: Constitucional · 1937–1945: Estado Novo',
 example:'A CLT de 1943 sistematizou normas de trabalho. Não significou cobertura universal: trabalhadores rurais e domésticos não tiveram a mesma proteção naquele momento. A propaganda oficial também associava direitos à figura do governo.',
 application:'Ao interpretar fonte histórica, observe quem produziu o documento, o público visado e o contexto. Uma propaganda estatal não é prova de consenso unânime.',
 contrast:['Direitos trabalhistas: mudanças na regulamentação das relações de trabalho.','Autoritarismo: censura, repressão e limitação da participação política.'],
 questions:[
 ['Estado Novo','Qual combinação caracteriza o Estado Novo?',['Pluralismo partidário irrestrito','Centralização política e censura','Fim de toda legislação trabalhista','Autonomia sindical plena'],1,'O regime instaurado em 1937 centralizou o poder e restringiu liberdades políticas.','Confundir política social com democracia plena.'],
 ['CLT','O que a consolidação das leis trabalhistas de 1943 demonstra?',['Universalização imediata de todos os direitos','Eliminação do trabalho assalariado','Organização de normas trabalhistas com cobertura desigual','Fim das instituições do Estado'],2,'A CLT sistematizou direitos e deveres, mas não abrangia igualmente todos os grupos.','Generalizar direitos a toda população.'],
 ['Fonte histórica','Ao analisar um cartaz oficial que celebra o governo, convém:',['identificar autor, propósito e contexto','tomar toda mensagem como verdade neutra','supor aprovação de toda sociedade','ignorar a data'],0,'A autoria, finalidade e contexto ajudam a compreender o caráter persuasivo da fonte.','Tratar propaganda como registro neutro.']
 ]},
{
 id:'urbanizacao',code:'GEO',subject:'Geografia',topic:'Urbanização brasileira e segregação socioespacial',
 concept:'Urbanização é o crescimento da proporção da população urbana. Expansão metropolitana pode produzir desigualdade no acesso à moradia, transporte, saneamento e emprego. Segregação socioespacial envolve organização desigual do espaço.',
 analogy:'Duas pessoas moram na mesma cidade, mas podem gastar tempos muito diferentes para chegar ao trabalho devido à localização da moradia e ao transporte.',
 formula:'Taxa de urbanização = população urbana / população total × 100%',
 example:'Em um município hipotético de 120 mil habitantes, 90 mil vivem na zona urbana: 90/120=75%. A taxa não informa sozinha a qualidade da infraestrutura.',
 application:'Compare mapas de renda, transporte e serviços públicos. Uma área distante pode ter moradia barata, mas custos elevados de deslocamento; não trate isso como causa única de segregação.',
 contrast:['Urbanização: aumento da proporção urbana.','Crescimento urbano: aumento absoluto da população ou da área urbana.'],
 questions:[
 ['Urbanização','Município com 80 mil habitantes, 60 mil urbanos. Qual taxa?',['75%','25%','60%','80%'],0,'60/80×100=75%.','Confundir parcela urbana e total.'],
 ['Segregação','Qual política tende a ampliar o acesso urbano a oportunidades?',['Isolar bairros de baixa renda','Reduzir o transporte coletivo','Concentrar serviços apenas no centro','Integrar moradia acessível e transporte coletivo'],3,'A integração de moradia e transporte reduz barreiras de acesso, embora não resolva sozinha a desigualdade.','Confundir infraestrutura seletiva com inclusão.'],
 ['Indicadores','Duas cidades têm 90% de população urbana. O indicador permite concluir que:',['têm renda idêntica','têm a mesma proporção urbana, não necessariamente a mesma infraestrutura','possuem área igual','não há desigualdade'],1,'A taxa mede participação da população urbana, não qualidade dos serviços.','Deduzir múltiplas características de um único indicador.']
 ]},
{
 id:'contratualismo',code:'FIL',subject:'Filosofia',topic:'Contratualismo: Hobbes, Locke e Rousseau',
 concept:'O contratualismo investiga a legitimidade do poder político mediante uma ideia de pacto. Hobbes destaca segurança e autoridade comum; Locke enfatiza direitos naturais e limites ao governo; Rousseau enfatiza soberania popular e vontade geral.',
 analogy:'Uma comunidade estabelece regras para convivência. Os pensadores divergem sobre o problema a resolver, os limites e quem deve governar.',
 formula:'Hobbes — segurança · Locke — direitos e consentimento · Rousseau — soberania popular',
 example:'Um governante viola direitos de seus cidadãos. Na perspectiva de Locke, o governo é um poder confiado para protegê-los, e a violação grave da confiança pode justificar resistência. Isso não é equivalente à defesa hobbesiana de uma autoridade comum capaz de evitar insegurança.',
 application:'Compare argumentos a respeito de poder, liberdade e legitimidade em vez de associar cada filósofo a uma frase isolada. A vontade geral em Rousseau não equivale à soma de preferências individuais.',
 contrast:['Locke: consentimento, direitos e limites ao poder.','Rousseau: soberania do povo e vontade geral dirigida ao interesse comum.'],
 questions:[
 ['Hobbes','Qual preocupação fundamenta a criação de uma autoridade comum na teoria de Hobbes?',['Ampliação irrestrita de conflitos','Garantia da segurança diante da insegurança do estado de natureza','Desaparecimento de toda regra','Supressão da convivência social'],1,'A autoridade comum é pensada como resposta à insegurança e ao conflito sem poder comum.','Confundir segurança com liberdade irrestrita.'],
 ['Locke','Qual princípio se associa à teoria política de Locke?',['Poder sem qualquer limite','Vontade individual do governante acima de direitos','Consentimento e proteção dos direitos naturais','Negação do direito de resistência em qualquer circunstância'],2,'O poder político é legitimado pelo consentimento e orientado à proteção de direitos.','Associar todos os contratualistas ao mesmo modelo.'],
 ['Rousseau','A vontade geral tem como referência:',['o interesse comum','apenas a vontade privada do governante','a soma automática de desejos particulares','o privilégio hereditário'],0,'A vontade geral se dirige ao interesse comum, diferindo da simples soma de vontades particulares.','Confundir vontade geral e vontade de todos.']
 ]}

];
export const ENEM_EXPANSION_LESSONS: Record<string,RichModuleLesson> = Object.fromEntries(units.map(u=>{
 const id='enem-v2-'+u.id;
 const lesson:RichModuleLesson={
 moduleId:id,disciplineCode:'ENEM-'+u.code,discipline:u.subject,topic:u.topic,estimatedDuration:'35 min',
 youtubeQuery:u.topic+' ENEM aula',sourceVerification:'Conteúdo autoral · escopo: Matriz de Referência do Enem (Inep)',
 sessionObjective:'Explicar e aplicar: '+u.topic,simpleAnalogy:u.analogy,examTip:'Identifique as grandezas ou relações antes de escolher uma resposta.',
 summaryPoints:[
 {id:id+'-s1',timestamp:0,formattedTime:'00:00',title:'Conceito',text:u.concept,icon:'school'},
 {id:id+'-s2',timestamp:0,formattedTime:'00:00',title:'Exemplo resolvido',text:u.example,icon:'calculate'}],
 writtenLesson:expandedWriting[u.id] ?? {intro:u.analogy,blocks:[
 {id:id+'-b1',type:'concept',title:'Entenda o conceito',body:u.concept},
 {id:id+'-b2',type:'formula',title:'Relação fundamental',formula:u.formula,body:'Identifique o significado dos termos e as condições de aplicação.'},
 {id:id+'-b3',type:'example',title:'Exemplo resolvido',body:u.example},
 {id:id+'-b4',type:'comparison',title:'Não confunda',body:'Compare as duas ideias antes de resolver.',items:u.contrast.map((text,i)=>({label:['Primeira ideia','Segunda ideia'][i],text}))},
 {id:id+'-b5',type:'application',title:'Aplicação e recuperação ativa',body:u.application+' Feche o resumo e explique com suas palavras antes de responder.'}]},
 flashcards:[{front:'Explique o conceito central de '+u.topic,back:u.concept},{front:'Qual diferença é importante neste tópico?',back:u.contrast.join(' ')}],
 exercises:u.questions.map(([topic,question,options,correct,explanation,confusionDiagnosis],i)=>({
 id:i+1,topic,question,options:options.map((text,j)=>({id:id+'-q'+(i+1)+'-'+j,letter: (['A','B','C','D'] as const)[j],text})),correctOptionId:id+'-q'+(i+1)+'-'+correct,explanation,confusionDiagnosis}))};
 return [id,lesson];
}));
export const ENEM_EXPANSION_MODULES:TrackModuleItem[]=units.map(u=>({id:'enem-v2-'+u.id,code:u.code,title:u.topic,status:'in_progress',score:'Disponível',date:'Matriz Inep · prática autoral',duration:'35 min'}));
