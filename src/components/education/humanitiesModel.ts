export type HumanitiesTopic = 'contratualismo' | 'era-vargas' | 'urbanizacao';

export const humanitiesTopics: Record<HumanitiesTopic, {
  title: string;
  context: string;
  cases: { title: string; period: string; claim: string; question: string; options: string[]; correct: number; explanation: string }[];
}> = {
  contratualismo: {
    title: 'Compare os contratos sociais',
    context: 'As três teorias usam um contrato hipotético para justificar a autoridade política. Compare a origem e os limites do poder.',
    cases: [
      { title: 'Hobbes', period: '1651 · Leviatã', claim: 'A insegurança do estado de natureza motiva a instituição de um soberano capaz de garantir a paz.', question: 'Qual problema orienta a criação do soberano?', options: ['Garantir segurança diante do conflito', 'Eliminar toda autoridade', 'Preservar privilégios feudais'], correct: 0, explanation: 'A autorização do soberano busca escapar da insegurança. O direito de autopreservação não desaparece.' },
      { title: 'Locke', period: '1689 · Segundo tratado', claim: 'O governo recebe poder limitado para proteger a vida, a liberdade e a propriedade.', question: 'Quando a resistência ao governo pode ser justificada?', options: ['Sempre que uma lei desagrada', 'Quando o governo viola a confiança e os direitos', 'Somente quando o soberano morre'], correct: 1, explanation: 'O poder político é um encargo limitado. A violação da confiança pode justificar resistência.' },
      { title: 'Rousseau', period: '1762 · Do contrato social', claim: 'A soberania pertence ao povo e a vontade geral se orienta ao interesse comum.', question: 'O que distingue a vontade geral?', options: ['A soma automática de interesses privados', 'A preferência pessoal do governante', 'A orientação ao bem comum'], correct: 2, explanation: 'A vontade geral visa o interesse comum e não equivale simplesmente à soma das vontades particulares.' },
    ],
  },
  'era-vargas': {
    title: 'Trabalho e cidadania na Era Vargas',
    context: 'Explore marcos do período e diferencie direitos trabalhistas, participação política e limites autoritários.',
    cases: [
      { title: 'Governo Provisório', period: '1930–1934', claim: 'Após a Revolução de 1930, o governo centraliza poder e cria o Ministério do Trabalho, Indústria e Comércio.', question: 'Que mudança caracteriza esse início?', options: ['Criação do Ministério do Trabalho', 'Promulgação da CLT', 'Fim do Estado Novo'], correct: 0, explanation: 'O Ministério foi criado em 1930. A CLT seria promulgada em 1943.' },
      { title: 'Estado Novo', period: '1937–1945', claim: 'A ditadura fecha o Congresso, censura a imprensa e controla sindicatos. A CLT é promulgada em 1943.', question: 'Como interpretar a coexistência de direitos e autoritarismo?', options: ['Direitos garantiam eleições livres', 'A legislação coexistiu com restrições políticas', 'Não houve legislação trabalhista'], correct: 1, explanation: 'A consolidação trabalhista ocorreu sob um regime que restringia liberdades políticas e autonomia sindical.' },
      { title: 'Redemocratização', period: '1945', claim: 'A deposição de Vargas encerra o Estado Novo e abre caminho para eleições presidenciais.', question: 'Qual evento marca a transição?', options: ['A criação do Estado Novo', 'A extinção imediata da CLT', 'O fim da ditadura e a convocação eleitoral'], correct: 2, explanation: 'O Estado Novo terminou em 1945. A legislação trabalhista continuou em vigor.' },
    ],
  },
  urbanizacao: {
    title: 'Leia a cidade e a segregação',
    context: 'Compare situações urbanas hipotéticas. A localização da moradia, do emprego e do transporte afeta o acesso à cidade.',
    cases: [
      { title: 'Moradia e emprego', period: 'Cenário 1', claim: 'Uma família mora longe dos empregos e depende de ônibus com poucas linhas. O tempo de deslocamento limita o acesso a serviços.', question: 'Qual fator ajuda a explicar a segregação socioespacial?', options: ['Distribuição desigual de moradia e oportunidades', 'Apenas o tamanho da população', 'A existência de bairros por si só'], correct: 0, explanation: 'Renda, mercado de terras e políticas urbanas influenciam a distribuição espacial das oportunidades.' },
      { title: 'Transporte coletivo', period: 'Cenário 2', claim: 'Uma nova linha conecta a periferia a um polo de empregos. O acesso melhora se tarifa, frequência e integração forem adequadas.', question: 'O que é necessário observar além da distância?', options: ['Somente a altura dos prédios', 'Tarifa, frequência e integração', 'Apenas a cor dos ônibus'], correct: 1, explanation: 'A acessibilidade depende do custo e do tempo total da viagem, incluindo espera e conexões.' },
      { title: 'Valorização imobiliária', period: 'Cenário 3', claim: 'Uma área recebe infraestrutura e fica mais valorizada. Sem políticas de permanência, moradores de baixa renda podem ser deslocados.', question: 'Qual consequência pode ocorrer?', options: ['Desaparecimento automático da desigualdade', 'Aumento obrigatório da renda de todos', 'Pressão de deslocamento de moradores'], correct: 2, explanation: 'A valorização pode elevar aluguéis e custos. O deslocamento depende das condições locais e das políticas de habitação.' },
    ],
  },
};

export function gradeHumanities(topic: HumanitiesTopic, index: number, answer: number) {
  const item = humanitiesTopics[topic]?.cases[index];
  return Boolean(item && Number.isInteger(answer) && answer === item.correct);
}

/** Tempo de viagem de ida em minutos para um cenário didático simplificado. */
export function urbanTravelMinutes(distanceKm: number, speedKmh: number, waitMinutes: number, transferMinutes: number) {
  if (![distanceKm, speedKmh, waitMinutes, transferMinutes].every(Number.isFinite)
    || distanceKm < 0 || speedKmh <= 0 || waitMinutes < 0 || transferMinutes < 0) return null;
  return Math.round((distanceKm / speedKmh * 60 + waitMinutes + transferMinutes) * 10) / 10;
}
