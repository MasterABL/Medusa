import type { RichModuleLesson } from '../admRealLessons';
import type { TrackModuleItem } from '../types';
export const CARTOGRAPHY_ID = 'enem-v2-cartografia-curvas';
export const cartographyModule: TrackModuleItem = {
  id: CARTOGRAPHY_ID, code: 'GEO', title: 'Cartografia e curvas de nível',
  status: 'in_progress', score: 'Disponível', date: 'Prática autoral', duration: '35 min',
};
export const cartographyLesson: RichModuleLesson = {
  moduleId: CARTOGRAPHY_ID, disciplineCode: 'ENEM-GEO', discipline: 'Geografia',
  topic: cartographyModule.title, estimatedDuration: '35 min', youtubeQuery: 'cartografia curvas de nível relevo geografia',
  sessionObjective: 'Interpretar altitude, equidistância e declividade em um mapa topográfico.',
  simpleAnalogy: 'Imagine cortar um morro por planos horizontais e olhar os contornos de cima.',
  examTip: 'Com a mesma equidistância vertical, curvas próximas indicam maior declividade.',
  summaryPoints: [
    { id:'cart-s1',timestamp:0,formattedTime:'00:00',title:'Curvas de nível',text:'Cada curva une pontos de mesma altitude.',icon:'map' },
    { id:'cart-s2',timestamp:0,formattedTime:'00:00',title:'Declividade',text:'A distância horizontal entre curvas ajuda a interpretar a inclinação.',icon:'map' },
  ],
  writtenLesson: { intro:'Mapas topográficos representam o relevo em uma superfície plana.', blocks:[
    { id:'cart-b1',type:'concept',title:'Altitude e equidistância',body:'A equidistância é a diferença vertical entre curvas consecutivas.' },
    { id:'cart-b2',type:'concept',title:'Inclinação',body:'Para a mesma diferença de altitude, uma distância horizontal menor indica maior declividade.' },
    { id:'cart-b3',type:'example',title:'Perfil topográfico',body:'Entre duas curvas separadas por 20 m de altitude e 100 m horizontais, a declividade média é 20%.' },
  ]},
  flashcards:[{front:'O que une uma curva de nível?',back:'Pontos de mesma altitude.'}],
  exercises:[{id:1,topic:'Declividade',question:'Duas vertentes têm o mesmo desnível. Qual é mais íngreme?',
    options:[{id:'cart-a',letter:'A',text:'A de menor distância horizontal'},{id:'cart-b',letter:'B',text:'A de maior distância horizontal'}],
    correctOptionId:'cart-a',explanation:'O mesmo desnível em menor distância horizontal indica maior declividade.',
    confusionDiagnosis:'Compare o desnível e a distância horizontal na mesma unidade.'}],
};
