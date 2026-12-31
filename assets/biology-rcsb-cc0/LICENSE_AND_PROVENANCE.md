# Modelos Biomédicos Abertos — RCSB PDB (CC0 1.0 Universal)

Arquivos científicos reais baixados diretamente do endpoint oficial do **RCSB Protein Data Bank** (`https://files.rcsb.org/download/`) e convertidos para **glTF/GLB** leve no Blender 5.3.1, com autorização do usuário para uso educacional no Medusa Learning OS.

## Licença e Política de Uso
- **Licença:** [CC0 1.0 Universal (Public Domain Dedication)](https://creativecommons.org/publicdomain/zero/1.0/)
- **Política oficial RCSB PDB:** https://www.rcsb.org/pages/usage-policy
- **Atribuição exigida:** Nenhuma obrigação legal (`CC0 1.0`). Como boa prática científica, recomenda-se citar os códigos PDB e autores originais abaixo.

## Inventário de Arquivos

| Arquivo | Origem Oficial | Formato | Tamanho | Cadeias / Peças Mantidas |
|---|---|---|---|---|
| `1IGT.pdb` | `https://files.rcsb.org/download/1IGT.pdb` | PDB (fonte) | 1.143.639 B | Estrutura experimental completa (Harris et al., 1997) |
| `igg-1igt.glb` | Derivado de `1IGT.pdb` (Blender 5.3.1) | GLB 2.0 | 247.284 B (~241 KB) | `IgG_LightChain_A`, `IgG_LightChain_C`, `IgG_HeavyChain_B`, `IgG_HeavyChain_D` (7.515 polígonos; águas `HOH` removidas) |
| `1B0G.pdb` | `https://files.rcsb.org/download/1B0G.pdb` | PDB (fonte) | 554.688 B | Complexo HLA-A2 + peptídeo (Ding et al., 1998) |
| `mhc-peptide-1b0g.glb` | Derivado de `1B0G.pdb` (Blender 5.3.1) | GLB 2.0 | 94.520 B (~92 KB) | `MHC_HLA_A2_HeavyChain` (Chain A), `MHC_Beta2_Microglobulin` (Chain B), `Antigen_Peptide` (Chain C) (2.759 polígonos; águas `HOH` removidas) |

## Pré-visualizações de Conferência
- `preview-igg-1igt.png` — Render local do `igg-1igt.glb` confirmando formato em Y intacto (braços Fab + haste Fc).
- `preview-mhc-peptide-1b0g.png` — Render local do `mhc-peptide-1b0g.glb` confirmando HLA-A2 + beta-2m + peptídeo.

## Como puxar para sua branch de aula (sem tocar na `main`)
```bash
git fetch origin assets/biology-rcsb-cc0
git checkout origin/assets/biology-rcsb-cc0 -- assets/biology-rcsb-cc0/igg-1igt.glb assets/biology-rcsb-cc0/mhc-peptide-1b0g.glb assets/biology-rcsb-cc0/LICENSE_AND_PROVENANCE.md
```
