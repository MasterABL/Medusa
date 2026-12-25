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

## 2. Sprint 1 — Espinha Dorsal Offline-First & Sync Canônico (Fases 0 + 1 + 2) — EM EXECUÇÃO

| Item | Escopo | Critério de Aceite |
|---|---|---|
| **Fase 0 — Fundação & Governança** | `docs/MEDUSA_MASTER_ROADMAP.md`, `docs/ABIMAEL_PREFERENCES.md`, reconciliação de `.ai/*.md` e espelho no IA-Hub. | Todas as IAs leem a mesma arquitetura, preferências e lista do que falta. |
| **Fase 1 — PWA Instalável + Offline Real** | `public/manifest.webmanifest`, ícones PNG 192/512, Service Worker enxuto (`public/sw.js` — cache só de shell estático, **nunca** `/api/*`), **Dexie (IndexedDB)** + **Outbox transacional** com UUID/`idempotency_key`. | App instalável em Android e Windows; abre em modo avião; mutações offline sobrevivem a fechar/reabrir. |
| **Fase 2 — Persistência Canônica Personal OS** | Tabelas Supabase `personal_os_items` + `personal_os_sync_ops` (RLS fail-closed, `version`, `idempotency_key`) + rota `/api/personal-os/sync` + integração no `PersonalOSProvider` com detecção explícita de conflito. | Criar/editar tarefa offline no celular → voltar online → sincroniza no notebook sem duplicar nem sobrescrever silenciosamente. |

---

## 3. Sprint 2 — Automação Cloud 24/7 & Notificações com App Fechado (Fase 3) — PRÓXIMA

- **O que falta fazer:**
  1. Ativar extensões **`pg_cron`** (1.6.4) e **`pg_net`** (0.20.4) já disponíveis no Supabase + usar `supabase_vault` (0.3.1 já instalado).
  2. Criar tabela de jobs duráveis (`personal_jobs` com `lease`, `attempts`, `retry/backoff` e `dead_letter`).
  3. Criar **Notification Router** + **Web Push (VAPID)** para entregar lembretes e alertas críticos no Android e Windows **com o navegador fechado**, sem expor dados sensíveis no payload.
  4. **Prova de Ouro:** lembrete dispara com o navegador fechado e chega como notificação no celular/PC sem duplicação.

---

## 4. Fases Futuras (Só Depois da Espinha Dorsal + Fase 3 Provadas)

### Fase 4 — Google OAuth Real (Gmail + Google Agenda + Google Tasks)
- **Impacto:** e-mails importantes (faculdade, faturas, consultas, entrevistas) e eventos do Google Calendar entram direto no Radar de Compromissos com segurança (OAuth próprio com `state` anti-CSRF, refresh tokens criptografados no backend, `users.watch` + `history.list` / `events.watch` + `syncToken`, sem depender do gatilho frágil do Apps Script).
- **Status:** `NÃO IMPLEMENTADO` (contratos locais já existem no domínio; falta OAuth próprio e webhooks reais).

### Fase 5 — Ponte Android / HyperOS & Smartwatch
- **Impacto:** permite que o Modo Foco converse com o celular (ex.: regras de Não Perturbe / notificações filtradas) e que sono/passos/treinos via Health Connect alimentem a guia Corpo e o Painel "Agora".
- **Como ultrapassar o limite da PWA no Android:**
  - **Caminho 5A (rápido, sem compilar APK):** ponte via **Tasker + AutoNotification** ou **MacroDroid** com permissões concedidas pelo usuário (`NotificationListenerService` + `ACCESS_NOTIFICATION_POLICY`), comunicando com endpoint autenticado do Medusa (processamento local, sem enviar OTP/conversas privadas para a nuvem).
  - **Caminho 5B (nativo completo, se precisar):** app Android leve (Kotlin / TWA + serviço nativo) empacotando a interface do Medusa com acesso direto às APIs oficiais `NotificationManager` (DND), `NotificationListenerService` e `Health Connect`.
- **Limite honesto:** depende das restrições de bateria do HyperOS/Xiaomi, das regras de OTP do Android 15 e do que o modelo do smartwatch realmente envia ao Health Connect (validar no hardware real antes de prometer).
- **Status:** `NÃO IMPLEMENTADO`.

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

## 5. Checklist Rápido de Pendências Externas do Dono
- [ ] **Google Apps Script (`Agente_Nuvem_24h.gs`):** mudar o gatilho de 1 min para **5–10 min** para não estourar a cota gratuita de 90 min/dia.
- [ ] **Cloudflare Workers AI (opcional):** se quiser ativar o 4º fallback gratuito (10k Neurons/dia) no `/api/ia`, criar um API Token com permissão `Workers AI: Read` na Cloudflare e salvar como `CLOUDFLARE_API_TOKEN` na Vercel (`CLOUDFLARE_AI_GATEWAY_URL` e `CLOUDFLARE_ACCOUNT_ID` já estão configurados!).
