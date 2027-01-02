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

A onda usa a expressão senoidal de uma onda transversal progressiva em tempo desacelerado. Os marcadores mostram o movimento local da corda. O laboratório interativo permite variar frequência, amplitude e velocidade.

A cena de ecologia reutiliza os modelos do laboratório existente. O vídeo é uma ilustração cinematográfica do ambiente inicial. A simulação interativa continua disponível para experimentar óleo e nutrientes. Seus indicadores são didáticos e não representam previsões quantitativas.

## Próximas aulas

### Ciclo hidrológico e bacias hidrográficas

O filme `public/lessons/hidrologia-bacia.mp4` mostra uma bacia esquemática com relevo, afluentes, chuva e traçadores. A câmera percorre o vale. O laboratório oferece etapas, reprodução, balanço simplificado da chuva e questão com explicação. A cena não representa uma bacia real nem prevê vazões.

As geometrias e os materiais PBR procedurais são originais, gerados por `scripts/blender/hydrologic_basin.py`. Não há assets externos incorporados. A licença CC0 de eventuais assets externos deverá ser verificada antes de sua inclusão.

Fontes consultadas

- [USGS — Hydrologic Cycle](https://www.usgs.gov/centers/new-york-water-science-center/science/hydrologic-cycle)
- [USGS — Infiltration and the Water Cycle](https://www.usgs.gov/water-science-school/science/infiltration-and-water-cycle)
- [IGAM — Divisor de Água](https://sistemas.meioambiente.mg.gov.br/tesauro/vocab/?ark=ark%3A%2F99152%2Ft3qy9jrmzz7k15)

Para reproduzir, execute `scripts/blender/render_hydrology.ps1 -Blender <caminho-blender> -Ffmpeg <caminho-ffmpeg>`. O script renderiza quadros em Cycles, interpola para 12 fps e gera a capa.

1. Identificar o processo que o estudante precisa observar e os limites da representação.
2. Reutilizar modelos existentes quando adequados, verificar licenças e documentar as fontes.
3. Animar objetos e câmera com propósito pedagógico. Conferir os quadros e a reprodução.
4. Integrar à aula com controles acessíveis, explicações e uma pergunta de verificação.
5. Validar em telas pequenas, executar testes e registrar a revisão com o Anti no IA-Hub.

Os scripts de Humanas estão em [scripts/blender](../scripts/blender/README-humanas.md). O filme de ecologia pode ser recriado com `blender -b -t 12 -P scripts/blender/ecology_film.py -- <saida.mp4>`. A saída bruta tem 4 quadros por segundo e pode ser interpolada com FFmpeg.

Para a onda, execute `blender -b -t 6 -P scripts/blender/wave_film.py -- <saida.mp4>`. A saída também usa 4 quadros por segundo antes da interpolação.
