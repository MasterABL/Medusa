# Padrão visual das aulas 3D

Abimael aprovou a direção visual em 02/01/2027. As cenas são curtas, têm movimento visível e acompanham explicações e exercícios.

## Vídeos e referências

- [Cidade 3D do Medusa](../public/lessons/humanas/urbanizacao.mp4) — tráfego, ônibus, pedestres, aves e câmera animados.
- [Ecologia cinematográfica](../public/lessons/ecologia-cinematica.mp4) — peixes em deslocamento no leito aquático, luz e partículas. A cena mostra o ambiente inicial.
- [Onda transversal](../public/lessons/onda-transversal.mp4) — marcadores oscilam em posições fixas enquanto a perturbação se propaga.
- [Referência visual do TikTok](https://www.tiktok.com/@gblasmar/video/7724330644712574209) — inspiração para iluminação, profundidade e riqueza de detalhes. Nenhuma imagem ou faixa de áudio foi incorporada.
- Referências de construção da ecologia — [modelagem de peixe](https://www.youtube.com/watch?v=gm-AxG5iFMc), [rig de peixe](https://www.youtube.com/watch?v=RW7mdcEoVNw), [flora](https://www.youtube.com/watch?v=nvOAxqbBi6s) e [luz submersa](https://www.youtube.com/watch?v=OeQfq-Sc-lM).

## Como foi feito

As cenas de Humanas usam Blender e Cycles, materiais PBR, veículos CC0 da Mint e texturas CC0 da Poly Haven. Câmera, tráfego e aves têm movimentos definidos por quadros-chave. O FFmpeg interpola e codifica os vídeos locais. Os laboratórios oferecem explicações por etapa e controles de reprodução.

## Era Vargas

A sequência acompanha uma perspectiva interpretativa do centro do Rio de Janeiro em 1930, 1942 e 1945. A primeira fase mostra a rua estreita, sobrados, telhados e bondes. A segunda apresenta demolições, andaimes e materiais de obra durante a abertura da Avenida Presidente Vargas. A terceira mostra a avenida aberta em 1944, com edifícios de épocas distintas e volumes escalonados. A Candelária serve de referência visual ao fundo. As roupas e os veículos são representativos. Modelos antigos permaneceram em circulação durante a guerra e em 1945. A perspectiva urbana resume obras realizadas ao longo de anos e não representa toda a cidade.

As transições por dissolução conectam os três períodos. Os botões do laboratório reproduzem a passagem para a etapa escolhida. A explicação política de cada etapa continua disponível junto ao vídeo.

Referências para a reconstrução

- [Biblioteca Nacional, fotografias do Rio de Janeiro de 1937 a 1945](https://brasilianafotografica.bn.gov.br/?tag=achados-e-perdidos-imagens-ineditas-do-rio-de-janeiro-1937-1945).
- [Arquivo Geral da Cidade, Memória da destruição](https://www.rio.rj.gov.br/dlstatic/10112/4204430/4101439/memoria_da_destruicao.pdf).
- [IPHAN, pareceres do Conselho Consultivo](https://portal.iphan.gov.br/uploads/publicacao/pareceres_conselho_consultivo_patrimonio_cultural_vol2.pdf#page=88).
- [PUCRS, estudo sobre vestuário no período](https://repositorio.pucrs.br/dspace/bitstream/10923/3923/1/000404322-Texto%2BCompleto-0.pdf#page=143).
- [PRF, atlas histórico da frota](https://www.gov.br/prf/pt-br/imagens/atlas-portal_interativo.pdf#page=16).
- [Estudo sobre a demolição de São Pedro dos Clérigos](https://www.scielo.br/j/rs/a/DFBhq5CpSJRt7WDwY7wLznd/?format=html).

Os três cartões do laboratório usam quadros do vídeo para comparar fachadas e veículos. A arquitetura moderna já existia em 1930 e os edifícios antigos permaneceram após 1944. A avenida representada resume uma transformação localizada do traçado urbano.

As referências orientaram a modelagem original. Fotografias de arquivo não foram incorporadas ao vídeo.

## Guia de produção para Educação

1. Defina o que o aluno deve conseguir observar e explicar. Escolha etapas com diferenças visíveis e registre os limites do modelo.
2. Pesquise fontes confiáveis e referências visuais. Para cenas históricas, confira arquitetura, transporte, objetos e vestuário na época e no lugar representados.
3. Monte a cena em escala no Blender. Use materiais com rugosidade, relevo e variação de cor. Distribua detalhes e iluminação para orientar o olhar.
4. Anime o processo principal e a câmera com quadros-chave. Em mudanças de período, mantenha uma perspectiva comparável e use dissoluções ou cortes identificáveis.
5. Renderize uma imagem de cada etapa primeiro. Confira enquadramento, proporções, detalhes e possíveis anacronismos antes de renderizar a sequência.
6. Exporte os quadros em Cycles e codifique o MP4 com FFmpeg. Confira o vídeo inteiro, os pontos de transição e a capa em telas pequenas.
7. Integre a mídia local à aula com controles acessíveis, explicações e uma pergunta de verificação. Rode typecheck, testes e build.
8. Registre fontes, licenças, comandos e limitações. Coordene arquivos e revisão com o Anti pelo IA-Hub.

Para reproduzir a Era Vargas, obtenha os recursos com `scripts/blender/fetch_humanas_assets.ps1` e execute `scripts/blender/render_era_vargas.ps1 -Blender <caminho-do-blender> -Ffmpeg <caminho-do-ffmpeg>`. Use `-EncodeOnly` quando os quadros já estiverem renderizados.

A onda usa a expressão senoidal de uma onda transversal progressiva em tempo desacelerado. Os marcadores mostram o movimento local da corda. O laboratório interativo permite variar frequência, amplitude e velocidade.

A cena de ecologia reutiliza os modelos do laboratório existente. O vídeo é uma ilustração cinematográfica do ambiente inicial. A simulação interativa continua disponível para experimentar óleo e nutrientes. Seus indicadores são didáticos e não representam previsões quantitativas.

## Próximas aulas

1. Identificar o processo que o estudante precisa observar e os limites da representação.
2. Reutilizar modelos existentes quando adequados, verificar licenças e documentar as fontes.
3. Animar objetos e câmera com propósito pedagógico. Conferir os quadros e a reprodução.
4. Integrar à aula com controles acessíveis, explicações e uma pergunta de verificação.
5. Validar em telas pequenas, executar testes e registrar a revisão com o Anti no IA-Hub.

Os scripts de Humanas estão em [scripts/blender](../scripts/blender/README-humanas.md). O filme de ecologia pode ser recriado com `blender -b -t 12 -P scripts/blender/ecology_film.py -- <saida.mp4>`. A saída bruta tem 4 quadros por segundo e pode ser interpolada com FFmpeg.

Para a onda, execute `blender -b -t 6 -P scripts/blender/wave_film.py -- <saida.mp4>`. A saída também usa 4 quadros por segundo antes da interpolação.

### Ciclo hidrológico e bacias hidrográficas

O filme `public/lessons/hidrologia-bacia.mp4` mostra uma bacia esquemática com relevo, afluentes, chuva e traçadores. A câmera percorre o vale. O laboratório oferece etapas, reprodução, balanço simplificado da chuva e questão com explicação. A cena não representa uma bacia real nem prevê vazões.

As geometrias e os materiais PBR procedurais são originais, gerados por `scripts/blender/hydrologic_basin.py`. Não há assets externos incorporados. A licença CC0 de eventuais assets externos deverá ser verificada antes de sua inclusão.

Fontes consultadas

- [USGS — Hydrologic Cycle](https://www.usgs.gov/centers/new-york-water-science-center/science/hydrologic-cycle)
- [USGS — Infiltration and the Water Cycle](https://www.usgs.gov/water-science-school/science/infiltration-and-water-cycle)
- [IGAM — Divisor de Água](https://sistemas.meioambiente.mg.gov.br/tesauro/vocab/?ark=ark%3A%2F99152%2Ft3qy9jrmzz7k15)

Para reproduzir, execute `scripts/blender/render_hydrology.ps1 -Blender <caminho-blender> -Ffmpeg <caminho-ffmpeg>`. O script renderiza quadros em Cycles, interpola para 12 fps e gera a capa.
