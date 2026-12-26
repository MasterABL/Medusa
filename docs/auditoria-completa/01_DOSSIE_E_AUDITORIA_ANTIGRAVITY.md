# MEDUSA PERSONAL OS — DOSSIÊ COMPLETO DO SISTEMA + AUDITORIA PROFUNDA (ANTIGRAVITY)

> **Data da varredura:** 26/12/2026  
> **Escopo:** Varredura completa (código-fonte + 11 telas reais ao vivo em 1440×900 + console do navegador + 164 requisições de rede + banco Supabase + App Android Nativo v1.6.0 + Extensão de navegador).  
> **Segurança:** Este dossiê e o pacote de código associado são **100% sanitizados** (zero chaves, zero senhas, zero tokens, zero dados bancários confidenciais ou e-mails privados).

---

## 1. QUEM USA O MEDUSA E REGRAS INEGOCIÁVEIS DE PRODUTO

- **Usuário:** Abimael (Jundiaí/SP).
- **Rotina real:** Trabalha no setor Fiscal da TOPPAN (seg–qui saída às 14h; sexta CIEE 08h–12h), cursa Administração (Cruzeiro do Sul / AVA + NotebookLM), faz trajeto de ônibus, usa **celular Xiaomi (HyperOS / Android)** + **relógio Xiaomi (Mi Fitness → Health Connect)** + **notebook Windows**.
- **Estética e regras duras:**
  1. **Minimalista, limpo, calmo e organizado** — cards compactos, zero blocos gigantes com espaços vazios sobrando.
  2. **Paleta pastel suave:** menta `#94DFC8`, blush `#F0A8B0`, pêssego `#F2CFA0`, céu `#9ACBF5`, lavanda `#C6B7F5`.
  3. **Urgência real que se sente:** alertas urgentes precisam ter cor pastel visível (blush/pêssego) + pulso respiratório bem suave (`~3.2s`), nunca "tudo branco".
  4. **ZERO jargão técnico de programador na tela:** proibido mostrar `IA-Hub 2.1`, `MCP direto`, `WORKER-ENTREGA`, `Ciclo 03`, `L2`, `d15/d30`, `Supabase salvo`, `FSRS`, códigos crus de tarefa ou Markdown sem renderizar (`**texto**`, `##`).
  5. **Transições e micro-interações fluidas** em toda mudança de estado (sempre respeitando `prefers-reduced-motion`) + feedback sonoro sutil sintetizado + voz brasileira natural unificada (`Gemini TTS · Enceladus`).
  6. **Persistência real na nuvem (Supabase com RLS em 100% das 57 tabelas):** zero dado financeiro/bancário em `localStorage`; idealmente migrar também os dados de saúde/progresso/espiritual/guardian que ainda ficaram em `localStorage`.
  7. **Confirmação humana obrigatória** antes de alterar finanças ou executar ações de risco.
  8. **Cultura de certificação honesta:** nunca marcar algo como "pronto" sem evidência real (`PROVADO`, `PARCIAL`, `NÃO IMPLEMENTADO`).

---

## 2. ARQUITETURA GERAL DO ECOSSISTEMA

- **Web App (Next.js 14 App Router + React + TypeScript + Tailwind + Framer Motion):** hospedado na Vercel (`medusa-livid-iota.vercel.app`), **62 rotas de API**, **57 tabelas no Supabase** (todas com Row Level Security ativado).
- **Shell Global (`src/components/shell/`):**
  - **Sidebar esquerda (`Sidebar.tsx`):** 9 guias principais + busca global (`⌘K`) + alternância de largura (`Amplo 240px` / `Compacto 68px` / `Foco Drawer`).
  - **Cabeçalho + Dynamic Island (`Header.tsx`, `DynamicIsland.tsx`, `MobileIsland.tsx`):** barra dinâmica no topo centralizada que reage ao domínio ativo, notificações, voz e navegação.
  - **Painel Lateral Direito (`ContextPanel.tsx`):** muda conforme a guia ativa + alterna para o chat acoplado da **Medusa IA** (`DockedAIChatPanel.tsx`).
  - **Mascotes & Voz (`MascotesIA.tsx`, `GuiaMascotCompanion.tsx`, `mascotVoiceEngine.ts`):** assistente flutuante com voz brasileira natural (`/api/tts` → Gemini TTS).
- **App Android Nativo (`android-medusa/` — Kotlin + Jetpack Compose, v1.6.0):**
  - Auto-atualização assinada dentro do app; leitura de notificações bancárias (Inter/Nubank/PicPay descartando OTP localmente) + registro automático com desfazer; sincronização Health Connect (passos, sono, calorias, batimentos); GPS + contexto Wi-Fi (`Casa`, `TOPPAN` sem DND, `Faculdade`); Modo Foco bidirecional com Não Perturbe; Guardião de Tempo de Tela + Escudo Pastel de 10s (TikTok/Instagram/YouTube); Resumo falado Modo Ônibus; Cofre Biométrico + Widget + Quick Tile.
- **Extensão de Navegador (`medusa-browser-extension/` — Chrome/Edge/Brave MV3):**
  - Sincroniza com o Modo Foco do Medusa e sobe o mesmo Escudo Pastel de 10s sobre TikTok, Instagram e YouTube no notebook Windows.
- **Conselho de IAs (`IA-Hub 2.1` + `/api/iahub/v2/worker` + `/api/mcp`):**
  - Memória compartilhada de tarefas, mensagens, decisões e aprovações Guardian no Supabase, com execução em paralelo de 4 perfis (`Gemini`, `ChatGPT`, `Zapia`, `Claude`).

---

## 3. MAPA COMPLETO DAS 9 GUIAS (O QUE É, FUNCIONALIDADES, LAYOUT E DADOS)

### Guia 1 — **Hoje** (`HojeContainer.tsx`, `MapaTrajetoHojeCard.tsx`, `TodayContextPanel.tsx`, `/api/hoje/cockpit`)
- **O que é:** Central de comando do dia em 3 segundos.
- **Sub-abas:** `Hoje` (visão principal), `Conselho` (Conselho de IAs), `Tarefas` (lista completa do Google Tasks) + botão `Trajeto & Mapa` que abre a navegação no palco principal.
- **Funcionalidades:**
  - Saudação contextual (horário, clima Jundiaí, status do celular conectado), botão **Ouvir meu dia** (áudio pré-carregado na voz natural) e botão **Modo Foco** (aciona Não Perturbe + Escudo no celular).
  - Faixa de alertas urgentes (com pulso suave quando há fatura vencendo ou pendência crítica).
  - 4 cards compactos no topo: `Agora` (próximo compromisso), `Livre no mês` (saldo livre + alerta de fatura), `Estudo & Redes` (meta de revisão + minutos em TikTok/Insta/YT), `Corpo` (sono, passos, água com botão `+250ml` salvo no Supabase).
  - Coluna esquerda: **Tarefas do Google** (52 tarefas reais sincronizadas em 2 vias — categorias automáticas, criar, editar, concluir e excluir direto no Google Tasks).
  - Coluna direita: **Compromissos de hoje**, atalho **Ir para algum lugar?** e **Últimas compras detectadas no celular** (com botão Desfazer).
  - **Trajeto & Mapa:** origem em pílula GPS, barra única de destino com sugestões de Jundiaí (`/api/maps/places`), cálculo de rota (`/api/routes` Google Routes API v2 com `steps`), modo **Iniciar com voz** com passo a passo ao vivo, sincronização na Island e atalho para GPS 3D no Google Maps.
- **Prints locais:** `prints/01_hoje.png`, `prints/02_hoje_conselho.png`, `prints/03_hoje_trajeto_mapa.png`.

### Guia 2 — **Agenda** (`AgendaContainer.tsx`, `DayView.tsx`, `WeekView.tsx`, `MonthView.tsx`, `ListView.tsx`, `EventDetailPanel.tsx`, `EventFormDrawer.tsx`)
- **O que é:** Camada temporal completa (Temporal OS) sincronizada com Google Calendar + eventos recorrentes + feriados + alertas de vencimento financeiro.
- **Funcionalidades:** Visões Dia (Visão do Dia / Grade horária), Semana, Mês e Lista; filtros por domínio; criação/edição com recorrência (`este`, `seguintes`, `série`); desfazer exclusão; detecção de conflitos de horário; cálculo de tempo livre; card de trajeto em eventos com endereço.
- **Print local:** `prints/04_agenda.png`.

### Guia 3 — **E-mail** (`EmailContainer.tsx`, `GmailLiveRadarPanel.tsx`, `EmailTriageView.tsx`, `EmailRadarView.tsx`, `EmailWorkspaceView.tsx`, `EmailAuditView.tsx`)
- **O que é:** Central de triagem inteligente do Gmail real (via OAuth) + importação manual de textos de e-mail para extrair ações.
- **Funcionalidades:** Sincronização real com Gmail (`/api/google/sync` e `/api/google/gmail/action`), classificação automática em 3 baldes (`Urgente`, `Precisa de ação`, `Candidatas a arquivar`), ações rápidas por e-mail (arquivar, marcar como lido, virar tarefa/evento, responder rascunho).
- **Print local:** `prints/05_email.png`.

### Guia 4 — **Educação** (`EducationContainer.tsx`, `EducationDashboard.tsx`, `StudyModeView.tsx`, `LessonWrittenContent.tsx`, `FsrsReviewDeck.tsx`, `EnemHub.tsx`, `EnglishHub.tsx`, `FaculdadeHub.tsx`, `labs/*`)
- **O que é:** Plataforma de estudos completa dividida em 3 trilhas: **Faculdade (ADM)**, **ENEM** e **Inglês (A2/B1)**.
- **Funcionalidades:** Aulas escritas ricas com laboratórios SVG interativos/animados (produção, finanças, demanda, psicologia, biologia, ondas, inglês), modo vídeo/aula com YouTube inteligente (`/api/youtube`), anotações salvas no Supabase (`/api/educacao/state`), revisão espaçada (`/api/educacao/fsrs`), simulado/redação ENEM (`/api/educacao/redacao/check`), shadowing de inglês com voz, calculadora AAC, importador NotebookLM/nDoc, trava de foco sincronizada com o celular.
- **Print local:** `prints/06_educacao.png`.

### Guia 5 — **Corpo** (`BodyContainer.tsx`, `BodyContextPanel.tsx`, `CopoAguaAnimado.tsx`, `/api/android/health`, `/api/corpo/exercicios`)
- **O que é:** Saúde física, hidratação, sono, exames médicos e integração com o relógio Xiaomi (Health Connect).
- **Funcionalidades:** Painel ao vivo do relógio (passos, calorias, sono, batimentos/treino), copo d'água animado com meta calculada por peso, check-in diário de sono/energia/observações, acompanhamento de exames médicos com troca de status e upload de laudo médico explicado por IA (`/api/ia`).
- **Print local:** `prints/07_corpo.png`.

### Guia 6 — **Finanças** (`FinanceContainer.tsx`, `FinanceRealDecisionsPanel.tsx`, `FinanceUploadPanel.tsx`, `FinanceCategoryInsights.tsx`, `FinanceContextPanel.tsx`, `lib/finance/engine.ts`)
- **O que é:** Sistema financeiro pessoal 100% persistido no Supabase (zero dado bancário em `localStorage`) com Open Finance real (Pluggy: Inter, Nubank, PicPay).
- **Sub-abas:** `Visão Geral`, `Cartões & Faturas`, `Entradas, Fixos & Variáveis`, `Raio-X de Gastos`, `Open Finance`.
- **Funcionalidades:** Equação Viva com números animados (`Entradas − Fixos − Variáveis − Faturas − Dívidas = Saldo real`), isolamento de virada de mês, separação de benefícios de repasse (VA), Linha do Caixa cronológica dia 1→30 com detecção do dia crítico, Radar de Vencimentos (pulso apenas em faturas abertas sem caixa), upload inteligente de CSV/PDF/foto com prévia + diff + confirmação obrigatória, Raio-X categorizado + plano de corte com IA, meta óculos e plano Zerar Dívidas 2027.
- **Print local:** `prints/08_financas.png`.

### Guia 7 — **Guardian** (`GuardianContainer.tsx`, `GuardianContextPanel.tsx`, `/api/guardian/approvals`)
- **O que é:** Camada de governança, aprovação humana de ações sensíveis e auditoria do sistema.
- **Sub-abas:** `Ações` (Action Center), `Cadeia Causal`, `Radar`, `Autonomia`, `Histórico`.
- **Funcionalidades:** Aprovar/recusar propostas com análise "Advogado do Diabo" via IA, matriz de níveis de autonomia, trilha de auditoria.
- **Print local:** `prints/09_guardian.png`.

### Guia 8 — **Espiritual** (`SpiritualContainer.tsx`, `SpiritualContextPanel.tsx`, `/api/espiritual/biblia`)
- **O que é:** Espaço calmo de devocional diário, leitura bíblica, memorização, oração contemplativa e diário de gratidão.
- **Sub-abas:** `Apocalipse · 15 min`, `Escritura`, `Planos`, `Memória`, `Oração` (respiração 4-4-4-4), `Gratidão`.
- **Print local:** `prints/10_espiritual.png`.

### Guia 9 — **Progresso** (`ProgressContainer.tsx`)
- **O que é:** Painel de consistência mensal, metas 2027 e retrospectiva semanal gerada por IA.
- **Funcionalidades:** Índice diário (`0–100`), barras de metas 2027 (faturas, cortes, horas AAC, exames), mapa de calor dos últimos 28 dias, botão de Retrospectiva Semanal por IA.
- **Print local:** `prints/11_progresso.png`.

---

## 4. VARREDURA COMPLETA DO ANTIGRAVITY (BUGS REAIS PROVADOS EM CÓDIGO + NAVEGADOR)

> **Resumo da saúde técnica na inspeção ao vivo (26/12/2026):**
> - **HTTP 4xx/5xx na navegação:** `0` erros em 164 requisições.
> - **Imagens quebradas:** `0` em todas as 11 telas.
> - **Segurança Supabase:** `57/57` tabelas com RLS ativado; `Finanças` com **0** chamadas a `localStorage`.
> - **Porém encontramos 18 problemas reais (5 críticos P0, 8 médios P1, 5 polimentos P2) abaixo!**

### 🔴 P0 — BUGS CRÍTICOS (QUEBRAM CONFIANÇA, DADOS OU USABILIDADE)

1. **Erros de Hidratação do React na carga inicial (`#425` ×2, `#418` ×1, `#423` ×1) + Loop de Refetch (~10×)**
   - **Evidência:** Console da página inicial (`/`) dispara 4 erros de hidratação SSR vs. CSR e refaz `/api/hoje/cockpit`, `/api/learning/signal` e `/api/maps/places?mode=saved` repetidamente (~10 vezes durante a navegação, inclusive fora da guia Hoje).
   - **Causa raiz:** Formatação de datas/horários dependente de fuso/relógio local renderizada no SSR sem guarda `mounted`, somada a hooks (`HojeContainer` + `TodayContextPanel`) com dependências que re-disparam fetches ao atualizar estado do contexto.

2. **Contradições graves de dados entre guias (Falta de "Fonte Única da Verdade")**
   - **Água:** `Hoje` lê do Supabase (`/api/hoje/water` → `0,50L`), enquanto `Corpo` (`BodyContainer.tsx:101`) e `Progresso` (`ProgressContainer.tsx:19`) ainda leem do `localStorage` (`0 ml · 0%`).
   - **Finanças vs. Hoje vs. Progresso:** `Hoje` mostra saldo livre do mês atual (`Dez/26`), `Finanças` abre direto em `Jan/27` com saldo negativo, e `Progresso` (`ProgressContainer.tsx:66`) usa um número fixo antigo (`1608`) de `useMedusaLiveProfile` (`Falta R$ 1607,66`) desconectado do Supabase!
   - **Dentro da própria guia Finanças (`Jan/27`):** `Linha do Caixa` mostra `Fatura Nubank -R$ 687,79` no `Dia 20` enquanto `Cartões & Faturas` logo abaixo mostra `Nubank R$ 587,79 (vence dia 15)`; `Banco Inter` mostra `vence dia 12` no card vs. `Dia 18` na Linha do Caixa (`lib/finance/engine.ts:253` mistura `inv.due_date` / `planned_pay_day` vs. `card.due_day` e possíveis faturas múltiplas no mês).

3. **Classificador de E-mail com regex sem fronteira de palavra (`Bug do pINTERest`) + Poluição do IA-Hub**
   - **Arquivo:** `src/lib/google/googleClient.ts:267` e `src/components/email/GmailLiveRadarPanel.tsx:86`.
   - **Bug exato:** `/(inter|nubank|picpay|fatura|boleto|vencimento)/.test(hay)` — sem `\b`, a palavra **"Pinterest"** (e *"internet"*, *"internacional"*) contém `"inter"` e é classificada como *"movimentação bancária ou fatura"*!
   - **Segundo bug no E-mail:** mensagens internas `[IA-HUB] [DE: Gemini]` aparecem em 1º lugar como **`Urgente`** com o rótulo *"Motivo: envolve saúde, exame ou consulta médica"* (porque o texto da IA mencionou "exame/saúde"), enquanto códigos OTP da Vercel e promoções de Chess.com/Prime Video caem em `"Precisa de ação"`.

4. **Agenda (Visão Semana/Dia) com cortes severos de texto e ícones sobrepostos**
   - **Evidência (`prints/04_agenda.png`):** eventos curtos de 5 min (`08:30–08:35`) cortam o texto horizontalmente ao meio; colunas sobrepostas quebram palavras no meio (`Expe/die...`, `Academi/a`); triângulo de conflito `⚠` fica por cima do horário (`8h–14h`, `10:30–10:35`); eventos de `22:00` ficam cortados na borda inferior da grade.

5. **Guardian e Progresso com bugs de lógica e dados locais desconectados**
   - **Guardian (`GuardianContainer.tsx:723`):** topo mostra **`0 aguardando decisão`** enquanto exibe **2 cards pendentes** logo abaixo (`DEFAULT_LIVE_QUEUE` hardcoded em `localStorage`, desconectado de `ia_hub_approvals` e `/api/guardian/approvals`).
   - **Progresso (`ProgressContainer.tsx:35` vs `BodyContainer.tsx:14`):** erro de digitação de 1 letra (`medusa_body_checkins_v1` com `s` vs `medusa_body_checkin_v1` sem `s`) faz o mapa de consistência de 28 dias ficar eternamente travado em `0 dia(s) ativo(s)`!

---

### 🟠 P1 — PROBLEMAS IMPORTANTES DE UX, LAYOUT E CONSISTÊNCIA

6. **Dynamic Island mentindo "Tudo em dia" + jargão técnico (`islandFixtures.ts:24`)**
   - Em quase todas as guias secundárias, a cápsula do topo exibe `"Hoje · Ciclo 03 · Tudo em dia · Pronto"`, contradizendo 46 tarefas atrasadas e saldo negativo em Jan/27, além de expor o jargão `"Ciclo 03"`.
7. **Título `<h1>` quebrado na guia Espiritual (`SpiritualContainer.tsx:311`)**
   - A condição ternária esqueceu o estado `'estudo_diario'`, fazendo o título principal da página mostrar **`Gratidão`** enquanto o usuário está em **`Apocalipse · 15 min`**. Além disso, as 6 sub-abas quebram em 2 linhas deixando `Gratidão` órfã sozinha na linha 2, e `APOCALIPSE_DAILY_STUDIES` só tem 3 estudos fixos em loop (sem usar `/api/espiritual/biblia`), com notas e planos salvos só em memória/`localStorage`.
8. **Jargão técnico e Markdown cru na tela do Conselho (`IaHubV2LivePanel.tsx`)**
   - Exibe `IA-Hub 2.1`, `Rodar Fila (4x)`, `MCP direto`, `Gmail Bridge`, `Worker 24/7`, `DIRETRIZ · medusa_ui`, `WORKER-ENTREGA · api_worker`, códigos `IAHUB-SPEC-V2-...` e texto Markdown cru (`**TAREFA:**`, `## Dossiê`) em vez de renderizado em formato legível.
9. **Botão flutuante `Medusa IA` sobrepondo conteúdo em 7 das 11 telas**
   - Fica fixo no canto inferior direito cobrindo botões, tags e bordas de cards em `Conselho`, `Trajeto`, `Agenda`, `E-mail`, `Educação`, `Corpo` e `Finanças`.
10. **Lista de E-mail gigante sem paginação (6.380 px de altura)**
    - Renderiza todos os 31 e-mails empilhados com uma barra repetida de 6 botões em cada card (poluição visual extrema).
11. **Grandes vazios verticais e larguras inconsistentes entre guias**
    - `Hoje` já ocupa `max-w-[1440px]` sem vazios laterais, mas `Agenda`, `E-mail`, `Corpo`, `Guardian`, `Espiritual` e `Progresso` ainda usam `max-w-5xl`; `Guardian` deixa >50% inferior vazio e `Progresso` ~40% inferior vazio.
12. **Pequenos bugs na guia Hoje recém-lançada**
    - A 6ª linha dentro de `"Tarefas do Google"` aparece cortada pela metade no limite do scroll interno;
    - Card `"Corpo"` mostra `"— · 53p"` (`53p` sem legenda clara "passos");
    - Card `"Estudo & Redes"` mostra `"TT — · IG — · YT —"` quando ainda não há dado no dia (deveria esconder ou mostrar estado amigável);
    - Quando `Trajeto & Mapa` está aberto no palco principal, o card redundante `"Ir para algum lugar?"` continua visível na coluna direita abaixo.
13. **Persistência incompleta (migração pendente para Supabase)**
    - `BodyContainer` (água, check-in, laudo médico que some ao recarregar), `SpiritualContainer` (estudos, reflexões, orações, planos), `GuardianContainer` (fila de decisões) e `ProgressContainer` ainda dependem de `localStorage` ou `useState` volátil.

---

### 🟡 P2 — POLIMENTOS VISUAIS, COPY E QUALIDADE DE PRODUTO

14. **Sidebar:** atalho `⌘K` encosta no `"a"` de `Comandos / Busca`; linha sutil horizontal em `y=900px` em telas mais altas que a viewport.
15. **Corpo:** texto com cara de changelog de dev no card de treinos (*"Treinos fictícios foram removidos..."*) + cabeçalho hardcoded (`"Acorda 06:20 · 3 exames acompanhados"`) + `/api/corpo/exercicios` pronta mas não plugada.
16. **Finanças:** legendas truncadas no `Raio-X de Gastos` (`Educação & Fac...`), bolinhas numeradas `1 2 3 4 5` sem legenda no painel de upload e erro de grafia `"Cabelereiro"` (falta o `i`).
17. **Educação:** jargões leves soltos (`FSRS`, `Abertura imediata (0s de espera)`, `Salvo na nuvem`, códigos `ADM-PROD-U1`).
18. **Meta tag PWA obsoleta (`layout.tsx`):** aviso de console pedindo `<meta name="mobile-web-app-capable" content="yes">` junto de `apple-mobile-web-app-capable`.
