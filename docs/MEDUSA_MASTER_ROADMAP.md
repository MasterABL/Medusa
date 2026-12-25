# MEDUSA — Master Roadmap (De Site para Personal OS)

> **Última atualização:** 25/12/2026 · **Commit base:** `091ab3c` + Sprint 1 (Fases 0–2)
> **Regra de uso:** Este arquivo é a fonte oficial do que já está **PROVADO**, do que está **EM ANDAMENTO** e do que **FALTA FAZER**. Todas as IAs do Conselho (Antigravity, Claude, ChatGPT, Gemini e Zapia) devem consultá-lo sempre que o Abimael perguntar *"o que falta?"* ou planejar a próxima entrega.
> **Preferências de design e UX:** ver [`docs/ABIMAEL_PREFERENCES.md`](./ABIMAEL_PREFERENCES.md).

---

## 1. Estado Atual Provado em Produção (Dez/2026)

| Domínio / Camada | Status | O que está rodando de verdade |
|---|---|---|
| **Shell, Layout & Dynamic Island** | PROVADO | Next.js `14.2.35` + React 18 + Node `24.x` na Vercel; painéis laterais canônicos sem sobreposição; Island persistente ligada a dados reais. |
| **Autenticação & Segurança P0** | PROVADO | Opção A (sessão de dono em cookie `HttpOnly` + revogação no banco + CSRF + rate limit atômico + `SUPABASE_SERVICE_ROLE_KEY` server-only). |
| **Finanças OS (Tons Pastéis)** | PROVADO | 100% Supabase (zero dado bancário em `localStorage`), CRUD completo, Equação Viva isolada por mês, Radar 15 dias, Pluggy Open Finance (Inter/Nubank/PicPay), Upload CSV + OFX (FITID) + PDF + foto com prévia/diff + BrasilAPI/BCB SGS/AwesomeAPI + Simulador CBS/IBS/IS. |
| **Cérebro `/api/ia` + Privacidade** | PROVADO | **Cloudflare AI Gateway** (`medusa-gateway`, `collect_logs: false`), **Privacy Shield PII reversível** (`aiPrivacyShield.ts`), anexos PDF/DOCX/XLSX/CSV/OFX, cascata resiliente (`Gemini → Groq → OpenRouter → Workers AI → OpenAI`). |
| **Educação (3 Trilhas Plugadas)** | PROVADO | Revisão Espaçada científica **FSRS** (`ts-fsrs` + fila offline-first + Supabase), Leitor **NDoc** (PDF/DOCX/XLSX), Questões reais **ENEM** + **Redação 900+** (`LanguageTool PT-BR` + Diff palavra por palavra), **Inglês Shadowing** (`FreeDictionaryAPI` + `Tatoeba` + `WaveSurfer.js` + gravador de voz). |
| **Hoje / Rotas / Clima** | PROVADO | **Open-Meteo** (Jundiaí), **Feriados Nacionais 2027** (BrasilAPI), **Roteamento Híbrido** (ônibus Jundiaí via Google Maps GTFS; carro/a pé via OSRM grátis; autocomplete via Photon grátis; estilos OpenFreeMap). |
| **Corpo, Espiritual & Guardian DB** | PARCIAL (Backend pronto) | Tabelas + APIs prontas (`/api/corpo/exercicios`, `/api/espiritual/biblia`, `/api/guardian/approvals` com `idempotency_key` + `pg_try_advisory_xact_lock`, `/api/health/keepalive`). Falta ligar a UI dessas guias quando formos focar nelas. |
| **IA-Hub 2.1 (Conselho)** | PROVADO | Memória compartilhada no Supabase + MCP (`/api/mcp`) + Cron diário Vercel. *(Pendência manual externa: ajustar trigger do Google Apps Script de 1 min para 5–10 min).* |

---

## 2. Sprint 1 — Espinha Dorsal Offline-First & Sync Canônico (Fases 0 + 1 + 2) — CONCLUÍDA (`684ac17`)

| Item | Status | O que foi entregue |
|---|---|---|
| **Fase 0 — Fundação & Governança** | PROVADO | `docs/MEDUSA_MASTER_ROADMAP.md`, `docs/ABIMAEL_PREFERENCES.md`, `.ai/*.md` reconciliados e espelho no IA-Hub (`MEDUSA-SOURCE-OF-TRUTH`). |
| **Fase 1 — PWA Instalável + Offline Real** | PROVADO | `manifest.webmanifest`, ícones PNG 192/512, `sw.js` seguro (nunca faz cache de `/api/*`), **Dexie (IndexedDB)** + **Outbox transacional** (`localDb.ts`, `syncEngine.ts`). |
| **Fase 2 — Persistência Canônica Personal OS** | PROVADO | Tabelas `personal_os_items` + `personal_os_sync_ops` (RLS fail-closed) + `/api/personal-os/sync` com idempotência e detecção explícita de conflito + `PersonalOSContext.tsx`. |

---

## 3. Sprint 2 — Automação Cloud 24/7 & Notificações com App Fechado (Fase 3) — CONCLUÍDA & PROVADA (`6baaf89` + `f16cfa8`)

- **Certificação real (25/12/2026):** Web Push 24/7 testado pelo Abimael em produção (`personal_push_subscriptions = 1 aparelho ativo`, `personal_notification_log = entrega registrada`, `pg_cron` 5 min ativo no Supabase).
- **O que foi entregue:**
  1. Extensões **`pg_cron` (1.6.4)** e **`pg_net` (0.20.4)** ativadas no Supabase + segredo guardado no **`supabase_vault`**.
  2. Cron 24/7 `medusa-personal-os-jobs-5m` (`*/5 * * * *`) rodando no Postgres — dispara HTTP via `pg_net` **somente** quando há job vencido ou no check diário das 08h BRT.
  3. Tabelas `personal_os_jobs` (lease atômico `claim_personal_os_jobs` com `FOR UPDATE SKIP LOCKED`, retry exponencial e `dead_letter`), `personal_push_subscriptions` e `personal_notification_log`.
  4. **Notification Router + Web Push (VAPID real configurado na Vercel):** rotas `/api/push/subscribe`, `/api/personal-os/jobs` e `/api/personal-os/jobs/run` + sanitização anti-PII na tela bloqueada + auto-registro nas Configurações.

---

## 4. Sprint 3 — Google OAuth Real (Gmail + Google Agenda + Google Tasks) (Fase 4) — IMPLEMENTADA

- **O que foi entregue:**
  1. Migração `medusa_fase4_google_oauth` no Supabase (5 tabelas RLS fail-closed: `google_oauth_connections`, `google_oauth_states`, `google_synced_events`, `google_synced_emails`, `google_synced_tasks` + RPC atômica `consume_google_oauth_state`).
  2. Criptografia **AES-256-GCM** (`src/lib/google/tokenCrypto.ts`) com chave dedicada `GOOGLE_OAUTH_TOKEN_KEY` (salva criptografada na Vercel) + fluxo OAuth 2.0 com **PKCE S256**, `state` anti-CSRF de uso único e refresh automático (`src/lib/google/googleClient.ts`).
  3. Rotas reais: `/api/google/status`, `/api/google/oauth/start`, `/api/google/oauth/callback`, `/api/google/sync`, `/api/google/disconnect`, `/api/google/gmail/action` (ler corpo completo, arquivar e mover para lixeira direto na API do Gmail).
  4. Integração nativa em **Configurações & Conexões**, **Radar de E-mail**, **Agenda** (eventos Google Calendar) e **Resumo matinal 08h BRT** (`pg_cron`).
  5. Middleware ajustado para liberar rotas autenticadas por segredo de máquina (`/api/personal-os/jobs/run`, `/api/health/keepalive`, `/api/google/sync`) e assets PWA (`/manifest.webmanifest`, `/sw.js`).
- **Status:** `PROVADO COM LIMITAÇÕES DECLARADAS` — backend, banco, criptografia, UI e testes prontos; falta apenas o Abimael criar o **OAuth Client ID** no Google Cloud Console (2 min) e colar `GOOGLE_OAUTH_CLIENT_ID` e `GOOGLE_OAUTH_CLIENT_SECRET` na Vercel para clicar em **Conectar conta Google**.

---

## 5. Fases Futuras (O que ainda falta construir)

### Fase 5 — App Android Nativo Completo (DECISÃO DO DONO: Caminho 5B) — BASE ENTREGUE
- **Decisão confirmada pelo Abimael (25/12/2026):** Caminho Nativo Completo (casca Android Kotlin + Compose + Custom Tabs/PWA + `NotificationListenerService` + Não Perturbe + `Health Connect`).
- **O que foi entregue (25/12/2026):**
  1. **Notificações Personalizadas das IAs (MCP + Medusa IA):** ferramenta `schedule_owner_notification` no `/api/mcp` + diretiva natural na Medusa IA (`/api/ia`), com 3 travas reais: anti-spam diário (`8/dia`), silêncio noturno (`22h–07h BRT`, salvo `critical`) e mascaramento anti-PII + valores `R$` na tela bloqueada.
  2. **Backend Bridge Android no Supabase + Next.js:** migração `medusa_fase5b_android_bridge` (4 tabelas RLS fail-closed: `android_device_links`, `android_captured_notifications`, `android_health_snapshots`, `android_focus_commands`) + rotas `/api/android/{pair,notifications,health,focus}` (token revogável SHA-256 + filtro duplo anti-OTP) + UI de pareamento e controle Não Perturbe em **Configurações & Conexões**.
  3. **App Android Nativo (`android-medusa/`):** projeto Kotlin/Compose/Gradle completo com `MedusaNotificationListenerService`, `FocusDndController`, `HealthConnectSyncWorker` (baseado na doc oficial do Health Connect MCP) e workflow gratuito **GitHub Actions** (`.github/workflows/android-apk.yml`) que compila o `.apk` na nuvem sem precisar instalar Android Studio no PC.
- **Status:** `PROVADO COM LIMITAÇÕES DECLARADAS` — backend, testes Vitest, build Next.js e código Kotlin prontos; falta compilar o `.apk` pelo GitHub Actions (já configurado) e instalar/parear fisicamente no celular HyperOS para validar leitura real de Health Connect e DND.

### Fase 6 — App Desktop Windows (Tauri v2)
- **Impacto:** atalho global no Windows (ex.: capturar tarefa/ideia de qualquer programa), ícone na bandeja e inicialização com o PC — só construir se depois da PWA instalada você sentir falta disso.
- **Status:** `NÃO IMPLEMENTADO`.

### Fase 7 — Inteligência Avançada & Recursos de Alto Impacto
- **Painel "Agora" contextual (P0):** cruza compromisso atual + prazo + clima + ônibus + energia para recomendar a única próxima ação certa.
- **Modo Foco coordenado (P1):** cria `FocusSession` no banco, coordena regras nos dispositivos autorizados e alimenta Educação/Progresso.
- **Captura Universal (P1):** texto/voz em 3 segundos numa inbox única que classifica automaticamente em tarefa, gasto, nota ou compromisso.
- **Briefing adaptativo diário (P1)** na guia Hoje + **ActivityWatch** (opcional) + **Second Brain / RAG** sobre notas e documentos.
- **Expansão de bases & UI das guias restantes:** expandir seeds de ENEM (100+ questões), Exercícios PT-BR (800+) e Bíblia (livros completos) + polir UI das guias Hoje, Agenda, Corpo, Espiritual e Guardian seguindo `ABIMAEL_PREFERENCES.md`.
- **Status:** `PARCIAL / FUTURO`.

---

## 6. Checklist Rápido de Pendências Externas do Dono
- [ ] **Google Cloud Console (Fase 4 — 2 min):** criar um **ID do cliente OAuth 2.0 (Aplicativo da Web)** com URI de redirecionamento `https://medusa-livid-iota.vercel.app/api/google/oauth/callback` e enviar `GOOGLE_OAUTH_CLIENT_ID` e `GOOGLE_OAUTH_CLIENT_SECRET` (ou colar na Vercel) para liberar o botão **Conectar conta Google**.
- [ ] **Google Apps Script (`Agente_Nuvem_24h.gs`):** após ativar o Google OAuth acima, o Apps Script deixa de ser necessário para o Gmail (ou mude o gatilho para 10 min enquanto usa no IA-Hub).
- [ ] **Cloudflare Workers AI (opcional):** se quiser ativar o 4º fallback gratuito (10k Neurons/dia) no `/api/ia`, criar um API Token com permissão `Workers AI: Read` na Cloudflare e salvar como `CLOUDFLARE_API_TOKEN` na Vercel (`CLOUDFLARE_AI_GATEWAY_URL` e `CLOUDFLARE_ACCOUNT_ID` já estão configurados!).
