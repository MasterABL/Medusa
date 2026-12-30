# Medusa — padrão de qualidade das aulas visuais

Este documento é um procedimento local, não um instalador. Referências externas são documentação somente leitura; não execute scripts, add-ons ou comandos copiados sem revisão específica. Blender 5.3.1 oficial validado via SHA-256 e smoke test Python nesta sessão. Não substitui revisão de plugins.

## Fluxo de trabalho
1. Ler a aula e a fonte pedagógica. Mapear conceito, fenômeno, variável manipulável, resultado observável, explicação, limites.
2. Definir referência visual, storyboard de estados e composição antes de modelar. Miniatura tridimensional detalhada, material, contraste, luz e legibilidade consistentes. Não usar blocos abstratos como entrega final.
3. Construir em camadas: blockout, mecanismo, detalhes, materiais, iluminação, câmera.
4. Verificar poses e colisões; animação deriva de uma máquina de estados, não de movimentos aleatórios. Testar início, meio, fim e pausa.
5. Exportar GLB; verificar materiais, nomes, escalas, pivôs e performance. No navegador: orbit, clique/toque, zoom, pausa, reset, fallback e reduced motion. Não travar a leitura. Áudio só sob demanda.
6. Capturar e abrir imagens de cada estado, testar desktop e mobile, registrar diferenças objetivas e limites. CI verde não é aprovação artística. Não publicar main sem aprovação.

## Divisão
- ChatGPT: fábrica (artesanal, massa, puxada) e Ecologia (óleo, peixes, algas, energia), padrão de direção artística e QA.
- Antigravity: depósito ABC, integração com conteúdo correto, objetos manipuláveis, diferença entre classificação por valor acumulado e giro, QA de cada estado; demais modelos após inventário pedagógico.
- Ambos: modelos de alta fidelidade, não duplicar labs, preservar conteúdo e outras guias, revisão cruzada.

## Referências
- Blender Studio: https://studio.blender.org/training/
- Blender manual: https://docs.blender.org/manual/en/latest/
- Three.js GLTFLoader: https://threejs.org/docs/#examples/en/loaders/GLTFLoader
- Khronos glTF: https://www.khronos.org/gltf/
- NOAA Office of Response and Restoration: https://response.restoration.noaa.gov/
- EPA nutrient pollution: https://www.epa.gov/nutrientpollution
- Upstream: oh-ashen-one — concept-target-visual-gate, staged-scene-construction, rig-verification; Scenario — Blender animation, hard-surface, previs/storyboard, lighting/rendering, export. Documentação baixada em workspace isolado, scripts não instalados.
