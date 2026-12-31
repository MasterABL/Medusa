# Citologia e imunologia — cenas Blender

As seis cenas abaixo são modelos autorais gerados com Blender 4.3.2 pelo script `scripts/education/blender_enem_biology_models.py` e exportados como GLB com animações. O visualizador carrega todas as faixas de animação da cena e oferece rotação, zoom, reprodução, pausa, reinício e linha do tempo.

| Aula | Cena | Conteúdo visual |
| --- | --- | --- |
| Citologia | Célula em corte | Janela de corte, núcleo/nucléolo, mitocôndrias com cristas, retículo, ribossomos, Golgi e vesícula em trânsito |
| Citologia | Organelas cooperando | Separação visual de organelas, vesículas em rota e partículas didáticas de ATP |
| Citologia | Membrana | Bicamada de fosfolipídios com duas caudas por cabeça, canal, bomba, íons e ATP |
| Imunologia | Barreira e invasão | Epitélio, patógeno animado, macrófago, pseudópodes e sinais imunes |
| Imunologia | Reconhecimento | Patógeno com antígenos, estrutura IgG 1IGT e complexo MHC-peptídeo 1B0G integrados à cena |
| Imunologia | Memória vacinal | Antígeno vacinal, célula B de memória, diferenciação em plasmócito e secreção de anticorpos |

## Pesquisa visual e técnica

O IA-Hub/Antigravity indicou como referências: Harvard BioVisions e XVIVO para iluminação e leitura visual de processos celulares; NIH 3D para modelos biomédicos revisados; RCSB PDB para estruturas de anticorpos e MHC; e os canais CG Figures e Brady Johnston para técnicas de Blender. Foram integradas à etapa de reconhecimento as estruturas oficiais RCSB PDB 1IGT (IgG intacta) e 1B0G (MHC classe I com peptídeo antigênico), convertidas para GLB. O Antigravity entregou os GLBs, os arquivos-fonte PDB e a documentação CC0 na pasta `assets/biology-rcsb-cc0/`; as cópias servidas pela aula estão em `public/lessons/igg-1igt.glb` e `public/lessons/mhc-peptide-1b0g.glb`. As demais cenas são autorais.

Links: [NIH 3D](https://3d.nih.gov/), [RCSB PDB](https://www.rcsb.org/), [XVIVO — The Inner Life of the Cell](https://www.xvivo.com/examples/the-inner-life-of-the-cell/). A licença e procedência exatas dos dois modelos estão em [`assets/biology-rcsb-cc0/LICENSE_AND_PROVENANCE.md`](../assets/biology-rcsb-cc0/LICENSE_AND_PROVENANCE.md).

## Limites didáticos

As estruturas e movimentos são esquemáticos, não estão em escala e não simulam dinâmica molecular ou taxas biológicas reais. Os GLBs 1IGT e 1B0G preservam as cadeias moleculares de origem como malhas simplificadas; não são uma simulação atômica. A cena de membrana agrupa transporte por canal e bomba para comparação visual; a interação não mede gradientes nem consumo de ATP. A cena imune comprime processos que acontecem em diferentes tecidos e escalas de tempo.

## Rede

O ambiente de execução bloqueia acesso direto aos sites de busca e vídeo pela política de egress publicada. A pesquisa e a obtenção autorizada dos dois modelos CC0 foram feitas pelo Antigravity via IA-Hub, conforme autorização do usuário; a restrição deste ambiente não foi contornada.
