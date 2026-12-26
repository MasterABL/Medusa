# MEDUSA PERSONAL OS — PLANO MESTRE CONSOLIDADO DAS 5 IAs (26/12/2026)

> **Fontes consolidadas:** Antigravity (código + 11 telas ao vivo + console/rede) · Claude (banco produção + 11 prints + código) · ChatGPT (repositório + banco produção + Android + extensão) · Gemini (código + prints) · Kimi (código + prints).
>
> **Veredito unânime das 5 IAs:** A base de segurança no Supabase está sólida (`57/57` tabelas com RLS, zero política aberta, zero função exposta) e `Finanças`/`Educação` têm ótimo nível, mas o Medusa ainda age como **4 sistemas separados** que às vezes se contradizem nos números. A prioridade absoluta agora é **Confiabilidade & Uma Única Verdade** antes de qualquer feature nova.

---

## ONDA 1 — P0: CONFIABILIDADE, VERDADE ÚNICA E SEGURANÇA (FAZER JÁ)

### 1.1 Segurança & Higiene imediata
- [ ] **Apagar rota temporária `/api/audit/pack`, `src/lib/audit/auditPackData.json` e revogar `MEDUSA_AUDIT_READ_KEY` na Vercel** (a chave já cumpriu o papel com todas as IAs).
- [ ] **Tirar endereço residencial hardcoded (`HOME_ADDRESS`)** de `src/components/hoje/MapaTrajetoHojeCard.tsx:9` (buscar de `medusa_saved_places` autenticado) e atualizar `TOPPAN` (sair de `Inapel`).
- [ ] **Mascarar códigos de segurança (Vercel/OpenAI/GitHub)** no servidor de E-mail (`googleClient.ts` / `GmailLiveRadarPanel.tsx`), nunca exibir código aberto nem botão de enviar para IA.
- [ ] **Blindar Extensão do Navegador (`medusa-browser-extension/`):**
  - Substituir `innerHTML` com `${reason}` por `textContent` em `shield-content.js:49` (elimina risco de XSS);
  - Centralizar o polling no `background.js` (parar fetch a cada 15s por aba);
  - Limitar passe de 5 min por site + cota diária (2/dia, igual Android) e manter último estado se houver erro de rede.

### 1.2 Dinheiro & Leitor de Compras (ZERO erro financeiro)
- [ ] **Consertar `BankNotificationParser.kt` (Android v1.6.1):**
  - Remover `"fatura"` de `purchaseHints` e remover `"limite disponível"` de `ignoreHints` (senão compra aprovada com saldo/limite é ignorada!);
  - Bloquear `"não aprovada"`, `"recusada"`, `"cancelada"`, `"estorno"`, `"fatura fechada"`, `"vence"`, `"vencimento"`, `"pagamento de fatura"`;
  - Corrigir `merchantRegex` para não capturar `"no cartão"` antes do nome da loja;
  - Criar suíte de testes unitários com frases reais dos 3 bancos (Inter, Nubank, PicPay).
- [ ] **Tornar `/api/android/expense-detect` e `/api/android/expense-confirm` à prova de mentira e duplicidade:**
  - Nunca engolir erro com `.catch(() => [])` e declarar sucesso;
  - Chave de deduplicação/idempotência para mesma notificação nunca lançar 2x;
  - **Decisão com Abimael:** manter registro automático atômico com Desfazer garantido OU voltar para proposta pendente antes de gravar em Finanças (ChatGPT e Claude recomendam confirmar antes; Abimael tinha pedido automático — confirmar preferência!).
- [ ] **Consertar contradição `Hoje` vs `Finanças` vs `Linha do Caixa` vs `Progresso`:**
  - `FinanceContainer.tsx:198-221` (`keyMilestones`): nunca somar 2 saídas do mesmo dia sob o rótulo de apenas `"Fatura Nubank"` (causa real do `-R$ 687,79` vs `R$ 587,79`!);
  - Criar `getDefaultReferenceMonth()` compartilhado em `src/lib/finance/engine.ts` para `Hoje` e `Finanças` olharem o **mesmo mês** (exibindo sempre o rótulo `Dez/26` ou `Jan/27`);
  - Corrigir **Fatura Atrasada** em `/api/hoje/cockpit` (`daysLeft < 0` → `"atrasada há X dias"`, nunca `"vence hoje"`, e manter no Radar de vencimentos até ser paga!);
  - Deixar explícito `"Vence dia X · pagamento planejado dia Y"`.

### 1.3 Fonte Única da Verdade (Fuso BRT, Água, Agenda, Island, Guardian, Progresso)
- [ ] **Criar `getTodayBrtIso()` (`America/Sao_Paulo`)** e substituir todos os `new Date().toISOString().slice(0, 10)` (mata o bug silencioso das 21h em 5 arquivos!).
- [ ] **Água e Check-in 100% no Supabase:** `BodyContainer` e `ProgressContainer` passam a ler/gravar via `/api/hoje/water` e tabela de check-in (eliminando `0,50L` vs `0 ml` e o typo `medusa_body_checkins_v1` vs `medusa_body_checkin_v1`).
- [ ] **Progresso 100% conectado ao banco:** remover o `1608` fixo e o `useMedusaLiveProfile` legado; puxar faturas reais de `/api/financas`, água/check-ins do banco, módulos concluídos de `medusa_education_state`.
- [ ] **Guardian 100% real:** remover `DEFAULT_LIVE_QUEUE` hardcoded em `localStorage`; ler de `/api/guardian/approvals` + `ia_hub_approvals`; contador derivado da mesma lista (`0` vs `2` nunca mais!).
- [ ] **Destravar a Dynamic Island (`DynamicIsland.tsx:41`):** rodar `routeIslandDefault()` em `'idle'` e `'active'`, remover `"Ciclo 03 · Tudo em dia"` de `islandFixtures.ts`, remover `setIslandState('idle')` de `GmailLiveRadarPanel.tsx:188`.
- [ ] **Unificar contagem da Agenda (10 / 11 / 12 → 1 só número):** subir `limit=50` em `/api/hoje/cockpit`, separar micro-pausas (<15 min) dos compromissos reais, corrigir `nextEvent` para não deixar evento `allDay` esconder compromisso com hora nem mostrar evento passado, e mudar título `"Agora"` → `"Próximo"` quando faltar >30 min.
- [ ] **Zerar erros de hidratação React (`#418/#425/#423`) e loops de refetch:** tirar leitura de `localStorage` do `useState` inicial de `EducationContainer.tsx`, guardar formatação de data em `useEffect`/`mounted`, criar `ProgressContextPanel` (parar de montar `TodayContextPanel` em `Progresso`), pausar pollings em `document.hidden`, e parar de baixar áudio Gemini TTS sozinho ao abrir `Hoje` (`HojeContainer.tsx:201`).
- [ ] **E-mail — matar bug do `pINTERest` e poluição do IA-Hub:**
  - Prefix `[IA-HUB]` sai da triagem urgente antes de qualquer regex;
  - Usar `\binter\b` nos 3 lugares (`googleClient.ts:267`, `GmailLiveRadarPanel.tsx:86`, `HojeContainer.tsx:107`);
  - Passar labels reais do Gmail (ex.: `CATEGORY_PROMOTIONS`) e trocar o default permissivo `'acao'` para `'informativo'/'arquivar'`.

### 1.4 Android Nativo (v1.6.1) + Migrações
- [ ] **Regras de Foco e DND (`FocusDndController.kt` + `BluetoothAndPowerReceiver.kt`):**
  - Checar regra **TOPPAN** no próprio controlador antes de ligar DND;
  - Expiração real do Foco no celular com confirmação (desliga DND ao acabar);
  - Não confundir DND manual com Foco do Medusa;
  - Filtrar Bluetooth por perfil de áudio (não disparar Modo Ônibus ao conectar relógio/carro);
  - Encerrar cronômetro de tela em `SCREEN_NON_INTERACTIVE` / `KEYGUARD_SHOWN` (`ScreenTimeGuardian.kt`);
  - No `HealthConnectSyncWorker.kt`, nunca sobrescrever dado válido com `0` quando faltar permissão ou falhar leitura;
  - Proteger token de pareamento com Android Keystore e não guardar corpo de mensagens privadas do WhatsApp no banco por padrão.
- [ ] **Reconciliar migrações SQL** (`supabase/migrations/` vs produção).

---

## ONDA 2 — P1: LIMPEZA VISUAL, ZERO JARGÃO E UX NÍVEL APP PAGO

- [ ] **Botão flutuante `Medusa IA`:** sair de cima dos cards (mover para o Header ou adicionar área segura + esconder ao rolar).
- [ ] **Guia Hoje:** agrupar `"Pausa para conversar com Deus · 4× hoje"`, substituir `"— · 53p"` por `"53 passos"`, esconder `"Ir para algum lugar?"` quando o mapa abrir (ou mapa substituir palco com botão "Voltar"), mostrar foco de 3–5 tarefas na primeira dobra + botão `"Arrumar atrasadas (46)"`.
- [ ] **Guia Agenda:** eventos ≤15 min viram faixas compactas de 1 linha (sem cortar texto), mover `⚠` sem cobrir horário, grade iniciando às `06:00` (para aparecer a oração das `06:30`), padding inferior após `22:00`, resolver conflito visual da rotina duplicada (`08:00–15:30` vs `8h–14h`), deletar hardcode de `formatAdaptiveTitle` e usar `ellipsis`.
- [ ] **Guia E-mail:** paginar em 8–10 por página, reduzir de 6 botões por card para 2 ações + menu `⋯` (`Excluir` longe de `Arquivar`), remover `"via ponte"`.
- [ ] **Guia Espiritual:** corrigir `<h1>` (`estudo_diario` → `"Apocalipse · 15 min"`, nunca `"Gratidão"`), caber as 6 abas em 1 única linha, remover texto falso `"Cifragem local mantida"`, ligar a `/api/espiritual/biblia` e salvar notas no Supabase.
- [ ] **Guia Conselho:** traduzir todo jargão (`IA-Hub 2.1`, `MCP direto`, `WORKER-ENTREGA`, `Rodar Fila (4x)`), renderizar Markdown com `FormattedChatText`, colocar metadados técnicos num botão `"Detalhes"` recolhido, corrigir `GEMIENI_API_KEY` e modelo inexistente `'gemini-3.5-flash-lite'` em `worker/route.ts`.
- [ ] **Guia Corpo:** datas relativas calculadas de verdade (sinalizar exames vencidos como atrasados), título honesto (não dizer `"ao vivo"` quando sono/FC estiverem vazios), plugar `/api/corpo/exercicios`, aviso de privacidade antes de enviar laudo médico à IA, remover copy de changelog (*"Treinos fictícios foram removidos..."*).
- [ ] **Padronizar largura canônica (`max-w-[1360px]`)** em todas as guias e preencher os espaços vazios de `Guardian` e `Progresso` com histórico real.

---

## ONDA 3 — P2: INTEGRAÇÕES "CÉREBRO ÚNICO" E POLIMENTO FINO

- [ ] **Sono curto (<6h no relógio)** → sugere dia leve em `Hoje` e bloco de revisão curta em `Educação`.
- [ ] **Exames médicos** → lembrete automático na `Agenda` e alerta quando vencer prazo de retirada.
- [ ] **Meta óculos** → só sugerir aporte quando o mês fechar positivo (nunca sugerir `+R$ 100` em mês com déficit).
- [ ] **Boleto/fatura real no Gmail** → ação de 1 toque para conferir/atualizar em `Finanças` via `Guardian`.
- [ ] **Polimentos finais:** corrigir `"Cabelereiro"` → `"Cabeleireiro"`, barra de passos nomeada no Upload de Finanças (no lugar de `1 2 3 4 5`), legenda completa no donut do Raio-X, meses dinâmicos em `Finanças` (não travar após Mai/27), limpar jargões de `Educação` (`FSRS`, `ADM-PROD-U1`, `0s de espera`), remover `Shell V2 Foundation` morto em `page.tsx`, ajustar `Busca ⌘K` na Sidebar e meta tag `mobile-web-app-capable`.
