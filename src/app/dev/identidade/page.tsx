const directions = [
  ['Maré', '#123f3b', '#94dfc8', 'Uma água-viva desenhada com uma única onda e três fios de luz. A curva também marca o ritmo das transições.', 'Hoje · Rotina'],
  ['Órbita', '#322952', '#c6b7f5', 'Elipses que se cruzam em torno de uma tarefa. Um ritmo mais geométrico para o estudo.', 'Educação · Memória'],
  ['Aurora', '#532e36', '#f2cfa0', 'Um horizonte em camadas, com contraste quente e letras editoriais para uma leitura tranquila.', 'Espiritual · Leitura'],
];
export default function BrandLab() {
  return <main className="mx-auto w-full max-w-5xl p-6">
    <p className="text-text-muted text-sm">Caderno de identidade</p>
    <h1 className="text-3xl font-semibold my-4">Três ritmos para o Medusa</h1>
    <div className="grid gap-5 2xl:grid-cols-3">{directions.map(([name,ink,tint,description,label],i)=>
      <article key={name} className="rounded-3xl overflow-hidden border border-border bg-surface">
        <div style={{background:ink,color:tint}} className="flex items-center gap-4 p-7">
          <svg width="72" height="72" viewBox="0 0 64 64" aria-hidden>
            {i===0 ? <image href="/icons/mare.svg" width="64" height="64"/> : i===1 ?
              <g stroke="currentColor" strokeWidth="3" fill="none">{[30,90,150].map(angle=><ellipse key={angle} cx="32" cy="32" rx="29" ry="12" transform={`rotate(${angle} 32 32)`}/>)}</g> :
              <path fill="currentColor" d="M4 36a28 28 0 0 1 56 0ZM7 41h50l-6 5H13ZM17 51h30l-7 5H24Z"/>}
          </svg>
          <span style={{fontFamily:i===2?'Georgia':undefined,letterSpacing:i===1?'.1em':'-.05em'}} className="text-3xl font-semibold">Medusa</span>
        </div>
        <div className="p-6"><h2 className="font-semibold">{name}{!i && ' · Escolhida para o app'}</h2>
          <p className="my-3 text-sm leading-relaxed">{description}</p>
          <span className="text-xs rounded-full px-3 py-2 inline-block" style={{background:tint,color:ink}}>{label}</span></div>
      </article>)}</div>
  </main>;
}
