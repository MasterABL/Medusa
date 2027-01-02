import type { RichModuleLesson } from '../admRealLessons';
import type { TrackModuleItem } from '../types';

export const HYDROLOGY_ID = 'enem-v2-hidrologia';
export const hydrologyModule: TrackModuleItem = {
  id: HYDROLOGY_ID, code: 'GEO', title: 'Ciclo hidrológico e bacias hidrográficas',
  status: 'in_progress', score: 'Disponível', date: 'Prática autoral', duration: '35 min',
};
export const hydrologyLesson: RichModuleLesson = {
  moduleId: HYDROLOGY_ID, disciplineCode: 'ENEM-GEO', discipline: 'Geografia',
  topic: hydrologyModule.title, estimatedDuration: '35 min', youtubeQuery: 'ciclo hidrológico bacias hidrográficas geografia',
  sessionObjective: 'Relacionar precipitação, infiltração e escoamento à organização de uma bacia.',
  simpleAnalogy: 'As vertentes conduzem a água superficial para canais que se encontram em um ponto de saída.',
  examTip: 'Identifique o divisor topográfico e diferencie infiltração de escoamento superficial.',
  summaryPoints: [
    { id: 'hyd-s1', timestamp: 0, formattedTime: '00:00', title: 'Precipitação', text: 'A água retorna à superfície pela chuva.', icon: 'water' },
    { id: 'hyd-s2', timestamp: 0, formattedTime: '00:00', title: 'Infiltração e escoamento', text: 'Parte da água entra no solo e parte escoa pelas vertentes.', icon: 'water' },
  ],
  writtenLesson: { intro: 'Uma bacia hidrográfica reúne a área que drena para uma saída comum. Observe o relevo e os caminhos da água.', blocks: [
    { id: 'hyd-b1', type: 'concept', title: 'Divisor de águas', body: 'A linha de maior altitude local separa o escoamento superficial de bacias vizinhas.' },
    { id: 'hyd-b2', type: 'concept', title: 'Infiltração', body: 'A água penetra no solo. Parte pode recarregar aquíferos e retornar aos rios.' },
    { id: 'hyd-b3', type: 'application', title: 'Uso do solo', body: 'Superfícies impermeáveis podem aumentar e acelerar o escoamento. A resposta depende da chuva, do solo e da drenagem.' },
  ] },
  flashcards: [{ front: 'O que delimita uma bacia superficial?', back: 'O divisor topográfico de águas.' }],
  exercises: [{
    id: 1, topic: 'Impermeabilização', question: 'Sob chuva semelhante, pavimentar uma área tende a aumentar qual fluxo?',
    options: [
      { id: 'hyd-q1a', letter: 'A', text: 'Escoamento superficial' },
      { id: 'hyd-q1b', letter: 'B', text: 'Infiltração local' },
      { id: 'hyd-q1c', letter: 'C', text: 'Recarga direta pelo pavimento impermeável' },
      { id: 'hyd-q1d', letter: 'D', text: 'Transpiração da vegetação removida' },
    ], correctOptionId: 'hyd-q1a', explanation: 'O pavimento reduz a entrada local de água no solo e favorece o escoamento.',
    confusionDiagnosis: 'Diferencie a água que entra no solo daquela que escoa pela superfície.',
  }],
};
