# Medusa Lesson Visual Studio — Piloto 02: Gestão da Demanda e Estoques (Curva ABC & Inventário Rotativo)

## Vínculo curricular real
- **Disciplina:** Gestão da Demanda e Estoques (`ADM-DEMANDA`)
- **Módulo alvo:** `dem-mod-5` — *Unidade V · Inventário Físico, Inventário Rotativo e Acuracidade* (integrado ao laboratório de Curva ABC em `AdmDemandaLabs.tsx`)
- **Objetivo pedagógico específico:** Demonstrar visualmente como a classificação **Curva ABC** organiza um depósito real para reduzir deslocamento nos itens de maior impacto financeiro e definir a frequência do **Inventário Rotativo** (contagem cíclica sem fechar a empresa).

## Dados e hipóteses didáticas (ilustrativos, sem dados pessoais)
| Área no depósito | Faixa Curva ABC | Posição física | Frequência de Inventário Rotativo | Representação visual na cena 3D |
| --- | --- | --- | --- | --- |
| **Doca · Expedição** | Entrada/saída de pedidos | Extrema esquerda (`x = -5.85`) | Conferência no embarque | Piso demarcado amarelo, porta seccional, bolardos, totem de inventário com status verde e palete conferido |
| **01 Zona A · Alto Giro** | ~20% dos itens · ~80% do valor | Mais próxima da doca (`x = -1.60`) | **Semanal** (prioridade máxima) | Porta-paletes com longarinas laranja segurança, torre âmbar, caixas grandes de alto valor; slot inferior esquerdo recém-retirado pela empilhadeira |
| **02 Zona B · Giro Médio** | ~30% dos itens · ~15% do valor | Corredor central (`x = +1.90`) | **Mensal** | Porta-paletes azul-petróleo industrial, torre verde, caixas médias em paletes de madeira |
| **03 Zona C · Baixo Giro** | ~50% dos itens · ~5% do valor | Fundo do depósito (`x = +5.40`) | **Trimestral** | Porta-paletes aço escuro, maior densidade de caixas menores em 3 níveis (estoque de reserva) |

- **Fórmula ligada à aula (`dem-mod-5`):** `Acuracidade (%) = (Itens com saldo correto ÷ Total de itens contados) × 100`.
- **Hipótese observável:** ao posicionar a **Zona A** colada à **Doca de Expedição**, a empilhadeira percorre a menor distância possível nos itens que respondem por 80% do valor movimentado — e a equipe consegue auditar semanalmente poucos SKUs críticos sem parar o depósito.

## Assets e objetos nomeados no GLB (pronto para viewer 3D com zoom por estação)
- **Render estático (WebP):** `public/lessons/medusa-deposito-abc.webp` (`1400×680`, ~60 KB, Cycles + AgX, 96 samples + OpenImageDenoise).
- **Modelo 3D web (GLB com Draco):** `public/lessons/medusa-deposito-abc.glb` (~1,41 MB, 144 frames @ 24fps).
- **Script reproduzível:** `scripts/lesson-visuals/warehouse_abc.py` (compatível com Blender 4.3+ e 5.3+ em qualquer idioma).
- **Arquivo `.blend` fonte:** preservado em pasta privada local (fora do repositório Git).

### Hierarquia principal de nós no GLB
- `Doca_Expedicao` — plataforma, portal, porta seccional, bolardos, `Totem_Base`/`Totem_Screen` e `Doca_Palete_Pronto_Root`
- `ZonaA_Prateleira` — porta-paletes Zona A (`ZonaA_Header`, `ZonaA_Beacon_Light`, `ZonaA_Palete_L*`)
- `ZonaB_Prateleira` — porta-paletes Zona B (`ZonaB_Header`, `ZonaB_Beacon_Light`, `ZonaB_Palete_L*`)
- `ZonaC_Prateleira` — porta-paletes Zona C (`ZonaC_Header`, `ZonaC_Beacon_Light`, `ZonaC_Palete_L*`)
- `Empilhadeira_Root` *(animado em `location.x`, frames 1–144)* — `Empilhadeira_Chassi`, `Empilhadeira_Contrapeso`, `Empilhadeira_Pneu_*`, `Empilhadeira_Mastro_*`, `Empilhadeira_Giroflex`
  - `Empilhadeira_Garfos_Root` *(animado em `location.z`, frames 1–144)* — `Empilhadeira_Garfo_*` + `Palete_A_Movel_Root`

## Reprodução local
```bash
blender -b --python scripts/lesson-visuals/warehouse_abc.py -- --out ./tmp-warehouse-out --mode still
```
*(Use `--mode all` para também renderizar o loop animado WebM de 6s.)*

## Escopo e isolamento desta branch
- Branch isolada sem alterações em `LessonWrittenContent.tsx`, `FactoryVisualLesson.tsx` ou no viewer 3D.
- Sem fundo temático geral (adiado).
- Inspeção visual validada em desktop (`1280×800`, `830×403`) e celular (`390×844`, `356×173`) em claro e escuro, com `overflowX = 0` e proporção `1400×680` preservada sem corte.
