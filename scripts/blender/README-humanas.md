# Animações de Ciências Humanas

As cenas são produzidas em Blender 5.3 e entregues como vídeos locais sem áudio. O laboratório permite reproduzir, pausar e buscar trechos, com explicações e exercícios em português.

## Reprodução

Execute `fetch_humanas_assets.ps1` para obter os recursos de origem. O diretório padrão é `%TEMP%/medusa-humanas-assets`. A variável `MEDUSA_HUMANAS_ASSETS` permite usar outro diretório.

Execute `render_humanas.ps1` com os caminhos locais de Blender e FFmpeg nos parâmetros `-Blender` e `-Ffmpeg`. O script renderiza quadros em Cycles e usa interpolação do FFmpeg para suavizar a reprodução. A renderização pode demorar vários minutos em CPU.

Para a reconstrução da Era Vargas, use `render_era_vargas.ps1 -Blender <caminho> -Ffmpeg <caminho>`. O script produz três fases em Blender, interpola os quadros e aplica dissoluções entre elas. A opção `-EncodeOnly` reutiliza os quadros existentes em `%TEMP%/medusa-vargas/frames`. As fontes históricas e os limites da reconstrução estão em [Padrão visual das aulas 3D](../../docs/MEDUSA_PADRAO_AULAS_3D.md).

## Recursos e referências

- Texturas e árvore de [Poly Haven](https://polyhaven.com/license), disponibilizadas sob CC0.
- Veículos de [Mint](https://mint.gg/free-3d-vehicle-models), disponibilizados como modelos CC0. Os endereços específicos estão no script de obtenção.
- Referências pedagógicas incluem [IBGE](https://www.ibge.gov.br/), [FGV CPDOC](https://cpdoc.fgv.br/), [OpenStax](https://openstax.org/details/books/introduction-sociology-3e) e [USGS](https://www.usgs.gov/).

As cenas são ilustrações autorais e simplificadas. A referência visual indicada pelo usuário inspirou a atenção à iluminação e à riqueza de detalhes. Nenhuma imagem ou faixa de áudio do vídeo foi incorporada.
