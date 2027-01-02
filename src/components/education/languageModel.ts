export const functions = [
 {id:'ref',name:'Referencial',focus:'Contexto',medium:'Notícia',title:'Biblioteca amplia horário',before:'A partir de segunda, a biblioteca municipal funcionará ',clue:'das 8h às 20h',after:'.',why:'A informação verificável sobre o horário é o centro da mensagem.'},
 {id:'emo',name:'Emotiva',focus:'Emissor',medium:'Diário',title:'30 de dezembro',before:'Hoje, ',clue:'senti uma alegria imensa',after:' ao terminar meu primeiro livro.',why:'A experiência subjetiva e o sentimento de quem escreve predominam.'},
 {id:'con',name:'Conativa',focus:'Receptor',medium:'Campanha',title:'Um livro. Novos mundos.',before:'',clue:'Doe um livro',after:' e ajude a ampliar o acesso à leitura.',why:'O imperativo mobiliza o destinatário para uma ação.'},
 {id:'fat',name:'Fática',focus:'Canal',medium:'Ligação',title:'Conexão de voz',before:'Alô? ',clue:'Está me ouvindo?',after:' A ligação caiu?',why:'A mensagem testa se o canal de comunicação continua funcionando.'},
 {id:'meta',name:'Metalinguística',focus:'Código',medium:'Dicionário',title:'leitura',before:'substantivo feminino. ',clue:'Ação ou efeito de ler.',after:'',why:'O próprio idioma é utilizado para explicar o significado de uma palavra.'},
 {id:'poe',name:'Poética',focus:'Mensagem',medium:'Poema autoral',title:'Livro aberto',before:'Na página em branco, ',clue:'o silêncio semeia palavras',after:'.',why:'A metáfora e a escolha expressiva das palavras valorizam a forma da mensagem.'}
] as const;
export const variations = [
 {name:'Regional',type:'Diatópica',context:'Mesmo alimento, regiões diferentes',a:'Mandioca',b:'Aipim',why:'São denominações regionais da mesma raiz; não existe uma variedade superior.'},
 {name:'Social',type:'Diastrática',context:'Vocabulário de grupos profissionais',a:'Emitir a NF-e',b:'Fazer a nota fiscal',why:'O vocabulário especializado de um grupo pode ser traduzido para interlocutores de fora dele.'},
 {name:'Histórica',type:'Diacrônica',context:'A língua ao longo do tempo',a:'Vossa mercê',b:'Você',why:'O tratamento se transformou ao longo do tempo; formas antigas têm valor histórico.'},
 {name:'Situacional',type:'Diafásica',context:'Mensagem para colega e e-mail formal',a:'Me manda o XML quando der?',b:'Solicito o envio do XML para conferência.',why:'A intenção é semelhante, mas o registro muda conforme o contexto e o interlocutor.'}
] as const;
export const scenarios = [
 {text:'A praça ganhou 12 novas árvores em dezembro.',clue:'12 novas árvores',answer:'ref',explanation:'O foco é comunicar um dado verificável.'},
 {text:'Traga sua garrafa reutilizável e reduza o descarte.',clue:'Traga sua garrafa reutilizável',answer:'con',explanation:'O imperativo solicita que o leitor adote uma ação.'},
 {text:'Alô, você ainda está aí?',clue:'você ainda está aí?',answer:'fat',explanation:'A pergunta verifica a continuidade do contato.'},
 {text:'O ônibus chegou no horário. Pena que era o de ontem.',clue:'Pena que era o de ontem',answer:'irony',explanation:'A segunda frase contradiz a impressão inicial de pontualidade e critica o atraso.'}
] as const;
export function gradeLanguage(index:number,choice:string){const s=scenarios[index];return Boolean(s&&s.answer===choice)}
