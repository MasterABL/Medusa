# MEDUSA — Arquitetura Oficial (Reconciliada em 25/12/2026)

Ver plano completo em [`docs/MEDUSA_MASTER_ROADMAP.md`](../docs/MEDUSA_MASTER_ROADMAP.md) e diretrizes de design em [`docs/ABIMAEL_PREFERENCES.md`](../docs/ABIMAEL_PREFERENCES.md).

## Arquitetura em 3 Camadas
1. **Cliente (PWA Offline-First):** Next.js App Router + `manifest.webmanifest` + Service Worker estático (`public/sw.js` — nunca faz cache de `/api/*`) + **Dexie (IndexedDB)** com tabela de réplica local e **Outbox transacional** (`idempotency_key` + `base_version`).
2. **Núcleo Nuvem (Fonte de Verdade):** Supabase Postgres com RLS fail-closed (`service_role` somente em Route Handlers autenticados por cookie de dono Opção A) + `/api/personal-os/sync` + Cloudflare AI Gateway (`collect_logs: false`) + Privacy Shield reversível no `/api/ia`. Na Fase 3: `pg_cron` + `pg_net` + Notification Router (Web Push VAPID).
3. **Pontes Externas & Nativas:** Pluggy Open Finance, BrasilAPI/BCB/AwesomeAPI, Open-Meteo, Google Maps (ônibus GTFS) + OSRM/Photon/OpenFreeMap, LanguageTool, FreeDictionaryAPI/Tatoeba; e nas Fases 4–6: Google OAuth próprio, Ponte Android (Tasker/MacroDroid → nativo se necessário) e Tauri v2 (se necessário).

## Invariantes de Segurança
- ZERO dado bancário/financeiro em `localStorage`.
- `SUPABASE_SERVICE_ROLE_KEY` nunca exposta ao cliente.
- Toda mutação offline carrega `idempotency_key` única e `base_version` para impedir duplicatas e sobrescrita silenciosa.
- Ações sensíveis passam pelo Guardian (`guardian_approvals` com `payload_hash` + trava atômica `pg_try_advisory_xact_lock`).
