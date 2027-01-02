'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';

export type SceneName = 'urbanizacao' | 'era-vargas' | 'contratualismo' | 'socializacao' | 'tectonica' | 'industrializacao' | 'estratificacao';
type Stage = { title: string; detail: string };

const scenes: Record<SceneName, { title: string; note: string; stages: Stage[] }> = {
  tectonica: {
    title: 'Geografia física · Convergência de placas',
    note: 'Corte esquemático de uma margem convergente oceânica e continental. Escalas de tempo e espessura são simplificadas.',
    stages: [
      { title: 'Placas distintas', detail: 'A litosfera oceânica e a continental se encontram sobre o manto. As placas incluem a crosta e a porção rígida do manto superior.' },
      { title: 'Subducção', detail: 'Na convergência, a placa oceânica mais densa mergulha sob a continental. O movimento ocorre ao longo de milhões de anos.' },
      { title: 'Relevo e vulcanismo', detail: 'A convergência pode deformar a margem e favorecer vulcanismo. A água liberada pela placa subductada facilita a fusão parcial no manto acima.' },
    ],
  },
  industrializacao: {
    title: 'História · Industrialização e cidade',
    note: 'Cenário histórico esquemático da industrialização. A sequência varia entre regiões e não representa uma cidade específica.',
    stages: [
      { title: 'Produção dispersa', detail: 'Oficinas e produção doméstica convivem com atividades agrícolas e comerciais.' },
      { title: 'Fábricas', detail: 'A mecanização e a concentração de trabalhadores transformam ritmos e relações de produção.' },
      { title: 'Circulação urbana', detail: 'A atração de empregos pode ampliar bairros operários. Moradia, saneamento e direitos do trabalho tornam-se questões públicas.' },
    ],
  },
  estratificacao: {
    title: 'Sociologia · Desigualdade de acesso',
    note: 'Bairros e trajetos hipotéticos. As cores distinguem áreas, sem atribuir características naturais ou fixas aos moradores.',
    stages: [
      { title: 'Posições sociais', detail: 'Renda, escolaridade, ocupação e outras dimensões influenciam oportunidades. A estratificação envolve relações sociais e históricas.' },
      { title: 'Recursos e acesso', detail: 'Serviços e redes de transporte podem estar distribuídos de forma desigual. Compare distâncias e condições de acesso.' },
      { title: 'Mobilidade', detail: 'Trajetórias podem mudar com políticas públicas, redes sociais e condições econômicas. Um deslocamento individual não elimina desigualdades estruturais.' },
    ],
  },
  urbanizacao: {
    title: 'A cidade em movimento',
    note: 'Cidade hipotética. Observe a rede viária, os edifícios e os deslocamentos em uma cidade hipotética.',
    stages: [
      { title: 'Uso do solo', detail: 'Moradias e atividades se distribuem pelo território. Observe a distância entre os bairros.' },
      { title: 'Circulação urbana', detail: 'A concentração de empregos e serviços pode aumentar a necessidade de deslocamentos.' },
      { title: 'Acessibilidade', detail: 'As vias conectam áreas da cidade. A acessibilidade também depende da tarifa, frequência e tempo de espera.' },
    ],
  },
  'era-vargas': {
    title: 'Instituições e trabalho na Era Vargas',
    note: 'Reconstrução interpretativa do centro do Rio de Janeiro. A transformação mais visível foi a abertura da avenida, inaugurada em 1944. Carros antigos continuaram em circulação em 1945, especialmente após as restrições da guerra.',
    stages: [
      { title: '1930 · Governo Provisório', detail: 'A criação do Ministério do Trabalho integra a reorganização do Estado e das relações de trabalho.' },
      { title: '1937–1943 · Estado Novo', detail: 'As demolições e obras transformam o centro do Rio. A centralização autoritária e a censura coexistem com a legislação trabalhista. A CLT é promulgada em 1943.' },
      { title: '1945 · Transição', detail: 'O Estado Novo termina e eleições são convocadas. A legislação trabalhista permanece.' },
    ],
  },
  contratualismo: {
    title: 'Da ação individual à autoridade política',
    note: 'Modelo conceitual de uma assembleia. O contrato social é uma hipótese filosófica, sem uma assembleia histórica única.',
    stages: [
      { title: 'Indivíduos', detail: 'O ponto de partida varia entre os autores. Hobbes destaca a insegurança, Locke os direitos e Rousseau a soberania popular.' },
      { title: 'Associação', detail: 'O acordo hipotético explica a legitimidade da autoridade. Compare quem autoriza o poder em cada teoria.' },
      { title: 'Instituição', detail: 'Hobbes privilegia a paz, Locke limita o governo e Rousseau vincula a soberania ao povo. As soluções divergem.' },
    ],
  },
  socializacao: {
    title: 'Sociologia · Aprender a viver em sociedade',
    note: 'Modelo esquemático de socialização. Família, escola e trabalho são exemplos de instituições, com trajetórias diversas e sobrepostas.',
    stages: [
      { title: 'Família e convivência', detail: 'A socialização primária envolve linguagem, normas e vínculos aprendidos nas primeiras relações sociais.' },
      { title: 'Escola e grupos', detail: 'Na socialização secundária, novos grupos apresentam papéis e expectativas. A aprendizagem envolve negociação e diversidade.' },
      { title: 'Trabalho e sociedade', detail: 'A socialização continua ao longo da vida. Instituições influenciam oportunidades e normas, que também podem ser transformadas pelas pessoas.' },
    ],
  },
};

const vargasComparison = [
  { year: '1930', image: '1930', buildings: 'Rua estreita, sobrados baixos, telhados e fachadas ornamentadas.', cars: 'Carros de cabine alta, faróis separados e estribos.' },
  { year: '1942', image: '1942', buildings: 'Demolições abrem espaço para a avenida. Paredes expostas e andaimes marcam as obras.', cars: 'Veículos dos anos 1930 seguem nas ruas durante a guerra.' },
  { year: '1945', image: '1945', buildings: 'A avenida larga convive com construções antigas e edifícios de linhas verticais e volumes escalonados.', cars: 'Carrocerias mais baixas e arredondadas aparecem ao lado de modelos antigos.' },
];


export default function HumanitiesDiorama({ scene }: { scene: SceneName }) {
  return <DioramaSession key={scene} scene={scene} />;
}

function DioramaSession({ scene }: { scene: SceneName }) {
  const video = useRef<HTMLVideoElement>(null);
  const [position, setPosition] = useState(0);
  const [failed, setFailed] = useState(false);
  const data = scenes[scene];
  const isVargas = scene === 'era-vargas';
  const stage = isVargas
    ? (position * 14 < 4.5 ? 0 : position * 14 < 9.5 ? 1 : 2)
    : Math.min(2, Math.floor(position * 3));

  function seekTo(index: number) {
    const player = video.current;
    if (!player || !Number.isFinite(player.duration)) return;
    if (isVargas) {
      const time = [0, 4, 9][index];
      player.currentTime = Math.min(player.duration - .02, time);
      setPosition(time / player.duration);
      if (index > 0) void player.play().catch(() => {
        player.currentTime = [0, 5, 10][index];
        setPosition(player.currentTime / player.duration);
      });
      else player.pause();
      return;
    }
    player.currentTime = Math.min(player.duration - .02, player.duration * (index / 3));
    setPosition(index / 3);
  }

  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-slate-950 text-slate-100" aria-label={data.title}>
      <div className="px-4 py-3">
        <p className="text-xs uppercase tracking-widest text-cyan-300">Laboratório 3D</p>
        <h3 className="mt-1 font-semibold">{data.title}</h3>
      </div>
      {failed ? (
        <p className="px-4 py-8 text-sm text-amber-200">Não foi possível carregar a animação. Consulte as etapas abaixo.</p>
      ) : (
        <video
          ref={video}
          className="block aspect-video w-full bg-slate-900"
          src={`/lessons/humanas/${scene}.mp4`}
          poster={`/lessons/humanas/${scene}.jpg`}
          controls playsInline preload="metadata"
          aria-label={`Animação 3D — ${data.title}`}
          onError={() => setFailed(true)}
          onTimeUpdate={event => {
            const player = event.currentTarget;
            if (player.duration > 0) setPosition(Math.min(.999, player.currentTime / player.duration));
          }}
        />
      )}
      <div className="space-y-3 p-4">
        {isVargas ? (
          <div className="grid gap-2 sm:grid-cols-3" aria-label="Comparação visual das épocas">
            {vargasComparison.map((item, index) => (
              <button key={item.year} type="button" onClick={() => seekTo(index)}
                aria-pressed={stage === index}
                className={`overflow-hidden rounded-lg border text-left ${stage === index ? 'border-cyan-400' : 'border-white/15'}`}>
                <Image src={`/lessons/humanas/vargas-${item.image}.jpg`} alt={`Cena urbana de ${item.year}`}
                  width={480} height={270} unoptimized className="aspect-video w-full object-cover" />
                <span className="block space-y-1 p-3 text-xs leading-relaxed">
                  <strong className="block text-sm text-cyan-200">{item.year}</strong>
                  <span className="block">{item.buildings}</span>
                  <span className="block text-slate-300">{item.cars}</span>
                </span>
              </button>
            ))}
          </div>
        ) : <div className="flex flex-wrap gap-2" aria-label="Etapas da animação">
          {data.stages.map((item, index) => (
            <button key={item.title} type="button" onClick={() => seekTo(index)}
              aria-pressed={stage === index}
              className={`rounded-full border px-3 py-1.5 text-xs ${stage === index ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200' : 'border-white/15 text-slate-300'}`}>
              {index + 1}. {item.title}
            </button>
          ))}
        </div>}
        <p className="text-sm leading-relaxed">{data.stages[stage].detail}</p>
        <p className="text-xs leading-relaxed text-slate-400">{data.note}</p>
        {isVargas && (
          <p className="text-xs text-slate-400">
            Fontes históricas ·{' '}
            <a className="underline" href="https://brasilianafotografica.bn.gov.br/?tag=achados-e-perdidos-imagens-ineditas-do-rio-de-janeiro-1937-1945" target="_blank" rel="noreferrer">Biblioteca Nacional</a>
            {' · '}
            <a className="underline" href="https://www.rio.rj.gov.br/dlstatic/10112/4204430/4101439/memoria_da_destruicao.pdf" target="_blank" rel="noreferrer">Arquivo da cidade</a>
            {' · '}
            <a className="underline" href="https://www.gov.br/prf/pt-br/imagens/atlas-portal_interativo.pdf#page=16" target="_blank" rel="noreferrer">Frota histórica</a>
          </p>
        )}
      </div>
    </section>
  );
}
