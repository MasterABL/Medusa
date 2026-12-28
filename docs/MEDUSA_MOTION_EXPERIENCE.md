# Medusa Motion Experience

A frente `renascimento/motion-experience` parte de `ceb302a5981f2cfe335815dfe8d48ffde3e33040` no PR #47. A revisão da pilha segue pelo [PR #48](https://github.com/MasterABL/Medusa/pull/48). O [arquivo separado no Figma](https://www.figma.com/design/sXGccb5Py4c6QBJGABIUuJ) contém tokens, variantes, telas responsivas e o fluxo Hoje → Agenda → Estudo.

## Comportamento

| Superfície | Implementação |
| --- | --- |
| Movimento | `src/lib/medusaMotion.ts` centraliza duração, curvas, mola, deslocamento, pressão e prioridade. `src/app/medusa-motion.css` aplica as variações por domínio. |
| Guias | O marcador viaja entre destinos no menu e no dock. O conteúdo novo entra imediatamente com deslocamento apropriado à guia. A Island fica montada durante a troca. |
| Island | Informa contexto, conexão, retorno de ações e atividade em curso. Clique, Enter e toque abrem os detalhes. No celular, arraste para abrir ou recolher. Esc retorna o foco ao botão quando necessário. |
| Concorrência | O estado de erro tem prioridade sobre atenção, sucesso e contexto. A fila tem três espaços e consolida repetições. Chat e estudo têm atividades separadas. |
| Estudo | A Island acompanha o cronômetro, oferece pausa e retomada e mostra o progresso da trava. Para solicitar fim da trava, encaminha ao botão com confirmação por pressão prolongada. |
| Reprodução | A Island acompanha a saída do motor de voz dos mascotes. O traçado vem do AnalyserNode e para quando a página fica em segundo plano ou o sistema pede menos movimento. A fala por síntese do navegador fica sem traçado. |
| Finanças | O Rio usa os saldos projetados já calculados, com marcadores e lista de eventos para leitura de valores exatos. |
| Corpo e oração | A meta de hidratação só aparece com volume confirmado. A expansão da respiração contemplativa usa transformações e preserva a contagem no modo reduzido. |
| Laboratório | `/dev/motion` fica atrás do acesso do proprietário e usa dados de demonstração. Botões de teste ficam nessa rota. |

A implementação aproveita Framer Motion, CSS, SVG e o motor de áudio existentes. Sons de início, pausa e retomada usam envelopes próprios e ficam desligados até o usuário ativar Sessão de estudo no controle de som. Rive permanece disponível para assets validados. A interface principal usa o estado do motor de voz, do cronômetro, da rede e das operações existentes. O exercício de pronúncia informa microfone ativo quando o navegador confirma a captura. A sincronização aparece enquanto há alterações pendentes em processamento; o laboratório oferece uma demonstração independente dos serviços.

## Retomada Windows e Antigravity

O terminal local falhou antes de executar comandos porque o helper `codex-windows-sandbox-setup.exe` estava ausente. O trabalho foi gravado na branch remota isolada. Na retomada, confirme o checkout e abra um worktree com `git fetch origin renascimento/motion-experience` e `git worktree add --track -b renascimento/motion-local ../Medusa-motion origin/renascimento/motion-experience`. A branch local com sufixo `motion-local` evita sobrepor outra frente.

Arquivos de maior convergência para revisão com Antigravity são `ShellContext.tsx`, `src/components/financas/FinanceContainer.tsx`, `StudyModeView.tsx`, `WeekView.tsx` e o motor de voz. O teste de Chromium usa duas instâncias locais com sessão efêmera, sem dados da conta e sem acessos externos. A evidência disponível deve ser lida na execução do [GitHub Actions](https://github.com/MasterABL/Medusa/actions/workflows/medusa-motion-qa.yml) e no PR.

## Referências de movimento

- Continuidade entre a ação e seu resultado. [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)
- Hierarquia e densidade de navegação. [Linear](https://linear.app/changelog/2024-03-20-new-linear-ui)
- Movimento contextual e formas expressivas. [Material Design](https://m3.material.io/styles/motion/overview)
- Reações dirigidas por estados. [Rive](https://rive.app/docs/runtimes/state-machines)
