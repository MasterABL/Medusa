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
  fisiologia: { intro: 'Acompanhe uma refeição: nutrientes entram, o sangue os distribui, as células usam oxigênio e os rins ajudam a regular o meio interno.', blocks: [
    { id:'bio-fisio-1',type:'concept',title:'Homeostase: manter condições internas',body:'Homeostase é o conjunto de ajustes que mantém variáveis internas em faixas compatíveis com a vida. Temperatura, glicose e água variam, mas sistemas de controle detectam desvios e acionam respostas.' },
    { id:'bio-fisio-2',type:'example',title:'Depois de comer: glicose no sangue',body:'A digestão transforma parte dos carboidratos em glicose, absorvida no intestino e transportada pelo sangue. Quando a glicemia sobe, o pâncreas libera insulina. Muitas células aumentam a captação e o fígado armazena glicose como glicogênio; a glicemia tende a cair.' },
    { id:'bio-fisio-3',type:'comparison',title:'Dois sinais, efeitos diferentes',body:'Insulina e glucagon são hormônios pancreáticos com efeitos opostos na regulação da glicemia.',items:[{label:'Insulina',text:'Favorece captação de glicose por tecidos e armazenamento, reduzindo a glicemia.'},{label:'Glucagon',text:'Estimula o fígado a disponibilizar glicose, elevando a glicemia quando necessário.'}] },
    { id:'bio-fisio-4',type:'concept',title:'Respiração e circulação cooperam',body:'Nos pulmões, oxigênio passa dos alvéolos para o sangue e dióxido de carbono faz o caminho inverso. O coração impulsiona o sangue, que entrega oxigênio aos tecidos. Células usam oxigênio na respiração celular para liberar energia dos nutrientes.' },
    { id:'bio-fisio-5',type:'application',title:'Rim: filtra, recupera e elimina',body:'O rim filtra o plasma e depois reabsorve substâncias úteis e parte da água. A urina final elimina resíduos e participa do controle de água e sais. Filtrar não significa perder tudo: reabsorção seletiva é essencial.' },
  ]},
  citologia: { intro:'Use o mapa de uma célula como uma cidade funcional: membrana controla trocas, núcleo guarda instruções e organelas realizam tarefas.', blocks:[
    {id:'bio-cito-1',type:'concept',title:'Membrana: fronteira seletiva',body:'A membrana plasmática é uma bicamada de lipídios com proteínas. Ela delimita a célula e controla a entrada e saída de substâncias; não é uma parede totalmente fechada.'},
    {id:'bio-cito-2',type:'comparison',title:'Três jeitos de atravessar',body:'O sentido do gradiente e o gasto de energia distinguem os transportes.',items:[{label:'Difusão simples',text:'Moléculas pequenas e adequadas atravessam a bicamada a favor do gradiente, sem ATP.'},{label:'Difusão facilitada',text:'Proteínas de canal ou carreadoras ajudam a passagem a favor do gradiente, sem gasto direto de ATP.'},{label:'Transporte ativo',text:'Proteínas usam energia para levar substâncias contra o gradiente; exemplo: bomba de sódio e potássio.'}]},
    {id:'bio-cito-3',type:'concept',title:'Organelas têm tarefas diferentes',body:'Ribossomos montam proteínas; retículo endoplasmático participa da produção e transporte; complexo golgiense modifica e encaminha moléculas. Mitocôndrias realizam etapas da respiração celular. Em células vegetais, cloroplastos fazem fotossíntese.'},
    {id:'bio-cito-4',type:'example',title:'Por que a água entra em uma célula?',body:'Na osmose, água atravessa uma membrana seletiva em resposta a diferenças de concentração efetiva de solutos. Em meio hipertônico, a água tende a sair da célula; em meio hipotônico, tende a entrar. O efeito depende do tipo celular e da parede celular.'},
    {id:'bio-cito-5',type:'application',title:'Preveja o efeito de uma solução',body:'Compare a concentração de solutos fora e dentro da célula. Se o meio externo for hipertônico, desenhe setas de água para fora e explique a mudança de volume. Não diga que o sal “puxa” água: é o movimento líquido de água através da membrana.'},
  ]},
  imunologia: { intro:'Uma vacina funciona como treino imunológico: apresenta um alvo seguro ou uma instrução para reconhecê-lo, antes de uma exposição futura.', blocks:[
    {id:'bio-imuno-1',type:'concept',title:'Defesa inata e defesa adaptativa',body:'A imunidade inata responde rapidamente com barreiras, inflamação e células fagocitárias. A adaptativa reconhece alvos específicos; linfócitos B produzem anticorpos e linfócitos T coordenam respostas ou destroem células infectadas.'},
    {id:'bio-imuno-2',type:'comparison',title:'Antígeno e anticorpo',body:'A interação específica ajuda o sistema imune a reconhecer estruturas.',items:[{label:'Antígeno',text:'Estrutura reconhecida como alvo por componentes do sistema imune.'},{label:'Anticorpo',text:'Proteína produzida por células B diferenciadas que se liga a um alvo específico; isso pode neutralizar ou marcar o alvo.'}]},
    {id:'bio-imuno-3',type:'example',title:'Como a vacina prepara uma resposta',body:'A vacinação apresenta antígenos ou instruções para produzi-los sem causar a doença pretendida. Células de memória podem permanecer. Em uma exposição posterior, a resposta específica tende a ser mais rápida e eficaz.'},
    {id:'bio-imuno-4',type:'concept',title:'Vacina e soro não são a mesma intervenção',body:'Vacina promove imunização ativa: o organismo monta sua resposta e pode formar memória. Soro fornece anticorpos prontos, produz efeito imediato e temporário e não cria a mesma memória imunológica.'},
    {id:'bio-imuno-5',type:'application',title:'Por que cobertura coletiva importa?',body:'Quando muitas pessoas estão imunizadas, cadeias de transmissão podem ficar interrompidas com mais frequência, protegendo inclusive quem não pode receber certas vacinas. A proteção varia com doença, vacina, cobertura e contexto; não é absoluta.'},
  ]},
  solucoes: { intro:'Uma solução é uma mistura homogênea. Para entender sua concentração, acompanhe quanto soluto foi dissolvido em determinado volume final.', blocks:[
    {id:'qui-sol-1',type:'concept',title:'Soluto, solvente e solução',body:'Soluto é a substância dispersa; solvente é o meio que dissolve; solução é a mistura homogênea resultante. A concentração relaciona quantidade de soluto a uma quantidade definida de solução ou solvente.'},
    {id:'qui-sol-2',type:'formula',title:'Concentração comum',formula:'C = m/V',body:'C em g/L, massa m do soluto em gramas e volume final V da solução em litros. Prepare 10 g de sal em volume final de 0,5 L: C = 10/0,5 = 20 g/L.'},
    {id:'qui-sol-3',type:'example',title:'Diluição: entra solvente, o soluto fica',body:'Ao diluir, a quantidade de soluto permanece a mesma, mas o volume aumenta e a concentração diminui. Se 100 mL de solução 2 mol/L forem diluídos até 500 mL, C₁V₁=C₂V₂: C₂=0,4 mol/L.'},
    {id:'qui-sol-4',type:'concept',title:'pH indica acidez em escala logarítmica',body:'Em água, pH está relacionado à concentração de íons H₃O⁺. A 25 °C, pH menor que 7 caracteriza meio ácido, 7 neutro e maior que 7 básico. Uma unidade de pH corresponde a fator dez na concentração de H₃O⁺.'},
    {id:'qui-sol-5',type:'application',title:'Leia o rótulo e cuide das unidades',body:'Antes de substituir valores, confira se volume está em L ou mL e se massa está em g ou mg. Converta para unidades compatíveis; depois interprete o resultado como concentração, não como massa total.'},
  ]},
  termoquimica: { intro:'Uma reação também pode ser acompanhada pelo calor: compare a energia absorvida ou liberada com o que entra e sai do sistema.', blocks:[
    {id:'qui-termo-1',type:'concept',title:'Sistema, vizinhança e calor',body:'Sistema é a parte estudada; vizinhança é o entorno. Calor é energia transferida por diferença de temperatura, não uma substância guardada dentro do corpo. Reação exotérmica transfere energia ao entorno; endotérmica absorve energia.'},
    {id:'qui-termo-2',type:'comparison',title:'Sinal de ΔH',body:'Use o sinal da variação de entalpia para classificar a troca de energia em pressão constante.',items:[{label:'Exotérmica',text:'ΔH < 0: produtos ficam com menor entalpia; energia é liberada para a vizinhança.'},{label:'Endotérmica',text:'ΔH > 0: produtos ficam com maior entalpia; energia é absorvida do entorno.'}]},
    {id:'qui-termo-3',type:'example',title:'Calorimetria: água aquece',body:'Se 200 g de água aumentam 5 °C, use Q=m·c·ΔT. Com c=4,2 J/(g·°C), Q=200×4,2×5=4.200 J absorvidos pela água. O sinal para a reação que forneceu esse calor é oposto, sob essa convenção.'},
    {id:'qui-termo-4',type:'concept',title:'Pilhas: reação química gera corrente',body:'Em uma pilha, uma reação espontânea transfere elétrons por um circuito externo. Oxidação ocorre no ânodo, redução no cátodo. Elétrons circulam no fio do ânodo para o cátodo; íons no eletrólito mantêm o balanço de cargas.'},
    {id:'qui-termo-5',type:'application',title:'Energia da ligação e ambiente',body:'Queimar combustível libera energia química, mas também pode emitir poluentes e gases de efeito estufa. Eficiência energética e impacto ambiental são perguntas diferentes: avalie ambas.'},
  ]},
  interacoes: { intro:'A forma e as interações entre partículas explicam por que algumas substâncias evaporam fácil, se dissolvem em água ou podem ser separadas por destilação.', blocks:[
    {id:'qui-inter-1',type:'concept',title:'Interações entre moléculas',body:'Forças intermoleculares atuam entre partículas. Dispersão de London ocorre em todas as partículas; interações dipolo-dipolo aparecem entre moléculas polares; ligação de hidrogênio é uma interação particularmente forte quando H está ligado a N, O ou F.'},
    {id:'qui-inter-2',type:'example',title:'Compare ebulição e polaridade',body:'Em moléculas de tamanho semelhante, interações mais intensas costumam exigir mais energia para separar partículas e elevar a temperatura de ebulição. Tamanho, forma e polaridade também importam; não use uma regra isolada sem comparar estruturas.'},
    {id:'qui-inter-3',type:'concept',title:'“Semelhante dissolve semelhante”',body:'Água é polar e tende a interagir bem com íons e moléculas polares. Óleos são majoritariamente apolares e tendem a se misturar com solventes apolares. É uma orientação útil, não uma lei absoluta.'},
    {id:'qui-inter-4',type:'comparison',title:'Escolha a separação pela propriedade',body:'Métodos físicos exploram diferenças de propriedades sem transformar os componentes em outras substâncias.',items:[{label:'Filtração',text:'Retém sólido não dissolvido e deixa o fluido atravessar o filtro.'},{label:'Destilação',text:'Aproveita diferenças de volatilidade e temperaturas de ebulição.'},{label:'Decantação',text:'Separa fases com densidades diferentes após repouso, como água e óleo.'}]},
    {id:'qui-inter-5',type:'application',title:'Planeje a separação de areia, sal e água',body:'Filtre para reter a areia. Depois, use destilação simples: a água vaporiza e é condensada, enquanto o sal fica no recipiente. Explique qual propriedade física fundamenta cada etapa.'},
  ]},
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
 ]},
{id:'fisiologia',code:'BIO',subject:'Biologia',topic:'Fisiologia humana: sistemas e homeostase',concept:'Sistemas digestório, respiratório, circulatório, urinário e endócrino cooperam. Homeostase é a regulação de condições internas, como temperatura, glicemia, água e sais.',analogy:'Uma equipe de logística: o intestino recebe nutrientes, o sangue distribui e órgãos reguladores ajustam o que circula.',formula:'glicemia ↑ → insulina ↑ → captação/armazenamento de glicose ↑',example:'Após uma refeição, a glicose absorvida eleva a glicemia. Insulina favorece captação pelos tecidos e armazenamento no fígado; depois, a glicemia tende a diminuir.',application:'Em diabetes, investigue a produção/ação da insulina e a glicemia; diferencie causa fisiológica, sinal medido e tratamento.',contrast:['Insulina tende a reduzir a glicemia.','Glucagon tende a elevar a glicemia ao mobilizar reservas hepáticas.'],questions:[['Controle','Qual resposta ocorre tipicamente após a glicemia aumentar?',['Aumento de insulina e captação/armazenamento de glicose','Parada da circulação','Redução da filtração renal a zero','Produção de anticorpos'],0,'Insulina ajuda tecidos e fígado a retirar glicose do sangue.','Confundir controle hormonal com transporte de oxigênio.'],['Respiração','Onde ocorre a troca de gases entre ar e sangue?',['Alvéolos pulmonares','Estômago','Ureteres','Tendões'],0,'A parede dos alvéolos permite difusão de O₂ e CO₂.','Confundir ventilação com troca gasosa.'],['Excreção','Qual processo ajuda a recuperar água e moléculas úteis após a filtração renal?',['Reabsorção tubular','Fotossíntese','Coagulação','Digestão mecânica'],0,'A reabsorção devolve substâncias do filtrado ao sangue.','Supor que tudo que é filtrado vira urina.']]},
{id:'citologia',code:'BIO',subject:'Biologia',topic:'Citologia: organelas e transporte pela membrana',concept:'A membrana plasmática controla trocas seletivamente; organelas executam funções distintas, como síntese de proteínas, respiração celular e fotossíntese.',analogy:'A célula é um sistema de setores conectados: a membrana regula entradas, o núcleo guarda instruções e organelas executam tarefas.',formula:'passivo: a favor do gradiente · ativo: contra gradiente, com energia',example:'Na osmose, água atravessa membrana seletiva: tende a sair da célula em meio hipertônico e a entrar em meio hipotônico.',application:'Compare soluções por concentração efetiva de solutos e preveja o fluxo líquido de água sem tratar a membrana como totalmente impermeável.',contrast:['Difusão facilitada usa proteínas, mas não ATP diretamente.','Transporte ativo pode mover substâncias contra o gradiente usando energia.'],questions:[['Membrana','Qual transporte pode ocorrer contra o gradiente com gasto energético?',['Transporte ativo','Difusão simples','Osmose sempre','Difusão facilitada'],0,'Proteínas de transporte ativo usam energia para mover substâncias contra o gradiente.','Confundir uso de proteína com gasto de energia.'],['Organelas','Qual organela realiza etapas da respiração celular?',['Mitocôndria','Complexo golgiense','Lisossomo','Centríolo'],0,'Mitocôndrias participam da respiração celular.','Atribuir toda produção de energia a uma organela sem contexto.'],['Osmose','Célula animal em meio hipotônico tende a:',['receber água e aumentar de volume','perder água e encolher','permanecer sem trocas','produzir parede celular'],0,'A água tende a entrar quando o meio externo é menos concentrado em solutos.','Inverter o sentido do movimento líquido de água.']]},
{id:'imunologia',code:'BIO',subject:'Biologia',topic:'Imunologia: vacinas, anticorpos e saúde',concept:'A imunidade inata responde rapidamente; a adaptativa reconhece alvos específicos e pode formar memória. Vacinas estimulam imunização ativa, enquanto soros fornecem anticorpos prontos.',analogy:'Uma vacina é um treino seguro do sistema de defesa, que pode guardar células de memória para uma exposição futura.',formula:'vacina → resposta própria + possível memória · soro → anticorpos prontos',example:'Após vacinação, células de memória podem permitir resposta específica mais rápida quando o organismo encontra o agente correspondente.',application:'Relacione vacinação à proteção individual e coletiva, considerando que eficácia, duração e cobertura variam entre doenças e vacinas.',contrast:['Vacina: imunização ativa, resposta do organismo e possibilidade de memória.','Soro: imunização passiva, ação imediata e temporária.'],questions:[['Imunização','Qual diferença principal entre vacina e soro?',['Vacina estimula resposta própria; soro fornece anticorpos prontos','Ambos fornecem a mesma memória permanente','Soro sempre previne qualquer infecção','Vacina é antibiótico'],0,'A vacina estimula imunização ativa; o soro fornece anticorpos.','Confundir prevenção vacinal e tratamento antibiótico.'],['Anticorpo','Anticorpos são produzidos por células derivadas de:',['Linfócitos B','Hemácias','Neurônios','Plaquetas'],0,'Linfócitos B podem se diferenciar em células produtoras de anticorpos.','Atribuir a produção a qualquer célula sanguínea.'],['Saúde coletiva','Maior cobertura vacinal pode ajudar a:',['interromper cadeias de transmissão com mais frequência','eliminar a necessidade de saneamento','garantir proteção absoluta para todos','substituir todo cuidado médico'],0,'Mais pessoas imunizadas pode reduzir oportunidades de transmissão, dependendo da doença e vacina.','Tomar redução de risco como proteção absoluta.']]},
{id:'solucoes',code:'QUI',subject:'Química',topic:'Soluções: concentração, diluição e pH',concept:'Concentração relaciona quantidade de soluto a volume ou massa definidos. Diluir aumenta o volume sem alterar a quantidade de soluto; pH relaciona-se à concentração de H₃O⁺.',analogy:'Uma bebida fica menos concentrada ao adicionar água, embora a quantidade inicial de açúcar permaneça.',formula:'C=m/V · C₁V₁=C₂V₂ na diluição',example:'Dilua 100 mL de solução 2 mol/L até 500 mL: C₂=2×100/500=0,4 mol/L.',application:'Converta mL para L quando necessário e identifique se o problema pede concentração comum, molaridade ou pH.',contrast:['Concentração mede proporção.','Quantidade total de soluto não diminui na diluição ideal.'],questions:[['Concentração','10 g de soluto em 0,5 L de solução: concentração comum?',['20 g/L','5 g/L','0,05 g/L','10,5 g/L'],0,'C=10/0,5=20 g/L.','Dividir pelo volume em mL sem converter.'],['Diluição','100 mL de 2 mol/L levados a 500 mL resultam em:',['0,4 mol/L','10 mol/L','2,5 mol/L','1,0 mol/L'],0,'C₂=C₁V₁/V₂=0,4 mol/L.','Aumentar concentração quando se adiciona solvente.'],['pH','A 25 °C, solução de pH 3 é:',['ácida','neutra','básica','sem íons'],0,'pH abaixo de 7 indica meio ácido nas condições indicadas.','Tratar escala de pH como linear.']]},
{id:'termoquimica',code:'QUI',subject:'Química',topic:'Termoquímica e eletroquímica: calor e pilhas',concept:'Em pressão constante, ΔH negativo indica processo exotérmico e positivo endotérmico. Pilhas convertem energia química em elétrica por reações de oxidação e redução.',analogy:'Uma pilha é uma reação espontânea conduzida por um caminho externo, fazendo elétrons percorrerem um fio.',formula:'Q=m·c·ΔT · ΔH<0 exotérmica · oxidação no ânodo',example:'200 g de água aquecidos 5 °C absorvem 4.200 J se c=4,2 J/(g·°C); o sistema que forneceu esse calor perde energia.',application:'Em uma pilha, identifique quem oxida, quem reduz e o sentido dos elétrons no circuito externo.',contrast:['Exotérmica transfere energia ao entorno.','Endotérmica absorve energia do entorno.'],questions:[['Calorimetria','200 g de água, c=4,2 J/g°C, ΔT=5°C. Q?',['4.200 J','42 J','840 J','1.000 J'],0,'Q=200×4,2×5=4.200 J.','Esquecer a massa ou a variação de temperatura.'],['Entalpia','Para processo exotérmico, ΔH é:',['negativo','positivo','sempre zero','igual ao pH'],0,'Produtos têm menor entalpia; ΔH<0.','Confundir calor liberado com calor absorvido.'],['Pilhas','Em uma pilha, oxidação ocorre no:',['ânodo','cátodo','eletrólito apenas','fio externo'],0,'A definição eletroquímica: oxidação no ânodo.','Trocar ânodo e cátodo.']]},
{id:'interacoes',code:'QUI',subject:'Química',topic:'Forças intermoleculares e separação de misturas',concept:'Interações entre partículas influenciam volatilidade e solubilidade. Métodos como filtração, destilação e decantação separam misturas explorando propriedades físicas.',analogy:'A atração entre partículas ajuda a prever se substâncias se misturam e quanta energia será necessária para separá-las.',formula:'polar tende a dissolver polar · apolar tende a dissolver apolar',example:'Para separar areia, sal e água, filtre a areia e depois destile a água da solução salina.',application:'Escolha o método pela propriedade explorada: tamanho de partícula, diferença de ebulição ou densidade/fases.',contrast:['Filtração retém sólido não dissolvido.','Destilação separa componentes com volatilidades diferentes.'],questions:[['Separação','Como separar areia de água?',['Filtração','Destilação fracionada','Cromatografia gasosa','Fusão'],0,'A areia fica retida no filtro.','Escolher método sem considerar tamanho das partículas.'],['Misturas','Água e óleo tendem a formar fases separadas porque:',['suas interações e polaridades diferem','ambos evaporam','têm mesma densidade','água é apolar'],0,'Água polar e óleo majoritariamente apolar interagem pouco.','Achar que densidade determina miscibilidade.'],['Interações','Ligação de hidrogênio ocorre quando H está ligado diretamente a:',['N, O ou F','qualquer metal','carbono em todo caso','gases nobres'],0,'A interação forte ocorre tipicamente com H ligado a N, O ou F.','Confundir ligação covalente com força entre moléculas.']]}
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
