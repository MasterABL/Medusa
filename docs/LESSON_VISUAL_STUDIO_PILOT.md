# Medusa Lesson Visual Studio — piloto 01

## Regra de qualidade
Nenhuma aula recebe uma imagem genérica apenas por pertencer a determinada disciplina. Os recursos devem ser mapeados por moduleId e demonstrar um conceito específico. A ambientação deve apoiar a leitura, sem competir com o texto, com contraste preservado, sem recorte do objeto, sem autoplay de áudio, sem sobreposição da voz da Medusa. A cor não substitui rótulos. Revisões têm versão visual menor e recuperação ativa. Nada de exemplos de dados pessoais simulados.

## Piloto: Administração da Produção U1 (fac-mod-1)
Cena industrial autoral em Blender 4.3.2 (Cycles), 3 estações com esteiras de roletes, caixas/estoque, prensa, painéis, sinalização. Cena matemática simplificada: chegada de 6 peças/min, prensa de 3, acabamento de 6. Visualização em vídeo representa o estado inicial; controles seguintes calculam a fila de maneira determinística a cada minuto; não são telemetria da cena 3D. Som mecânico sintético opcional, iniciado por gesto; sem música. O vídeo é acionado pelo usuário e não se repete automaticamente. Preserva aulas, provas, progresso, revisão e cronograma. As quatro imagens abstratas genéricas do #78 são ocultadas enquanto aguardam substituições específicas; não são apagadas do repositório.

## Pipeline
1. Roteiro/objetivo da unidade, erro comum, hipótese testável.
2. Storyboard e layout, Figma/Stitch quando disponíveis.
3. Blender Python/headless em arquivo isolado; modelos detalhados, iluminação, materiais, câmera; render e inspeção visual antes de integrar. Não instalar add-ons desconhecidos nem expor portas.
4. Exportar GLB para visualizador interativo futuro com controles de câmera e movimento sob demanda; no piloto vídeo WebM leve + foto WebP, não um viewer 3D ao vivo. Reproduzir o modelo com `blender -b --python scripts/lesson-visuals/factory.py`, preferencialmente copiando o script a uma pasta de saída descartável.
5. Interação determinística, áudio opcional, alternativas acessíveis, testes de celular/desktop, movimento reduzido; conteúdo principal permanece acessível sem WebGL.
6. Próximos modelos: Ecologia (lago, algas, zooplâncton, peixe, decompositores, energia vs matéria; hipótese), Inglês (cenas cotidianas, áudio natural e microfone com limites), DRE (fluxo de faturamento/custos/despesas usando exemplo fiscal), Demanda e Estoques (depósito, giro e Curva ABC baseada em números ilustrativos), outras aulas uma por uma.

## Referências pesquisadas
- Blender manual, render por linha de comando: https://docs.blender.org/manual/en/latest/advanced/command_line/render.html
- MV ARTZ, loop de fábrica com Geometry Nodes: https://www.youtube.com/watch?v=oWtef6oCHGo
- MV ARTZ, fábrica modular: https://www.youtube.com/watch?v=IY0OMDq6_uY
- Blender MCP com inspeção de ângulos/renders, exemplo comunitário (não instalado): https://github.com/EduardKononov/blender-mcp
- Skill comunitária de QA/Blender (não instalada): https://github.com/ildargiv/blender-mcp-skill
- Asset validation/engine budgets (não instalado): https://github.com/yi00it/blender-asset-mcp

## Validação local
Render final inspecionado; export GLB com 332 meshes e 9 clips; WebM ~8 s; tsc isolado do componente e três testes Vitest de simulação passaram. Integração completa no #78, CI, QA visual autenticado e reprodução no navegador ainda exigem conferência. Não publicar main.
