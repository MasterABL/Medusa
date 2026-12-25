# MEDUSA — Estado Atual (Reconciliado em 25/12/2026)

> Documento reconciliado com o HEAD real do repositório (`main`). Substitui snapshots antigos de setembro/2026.
> Para o plano completo e pendências, leia [`docs/MEDUSA_MASTER_ROADMAP.md`](../docs/MEDUSA_MASTER_ROADMAP.md).
> Para regras visuais e de UX do dono, leia [`docs/ABIMAEL_PREFERENCES.md`](../docs/ABIMAEL_PREFERENCES.md).

## Stack Real em Produção
- **Frontend:** Next.js `14.2.35`, React 18, TypeScript, Tailwind CSS `3.4.14`, Framer Motion `15`.
- **Runtime Produção:** Vercel (`nodeVersion: "24.x"`), Cron diário (`vercel.json` → `/api/iahub/v2/worker`).
- **Banco & Storage:** Supabase Postgres (`btngtvczeljxsjfxyyae`) com RLS fail-closed, `service_role` exclusivamente server-side, Storage privado `finance-documents` e extensões `supabase_vault` (ativa), `pg_cron` e `pg_net` (disponíveis).
- **IA & Privacidade:** Cloudflare AI Gateway (`medusa-gateway`, `collect_logs: false`), `aiPrivacyShield.ts` (pseudonimização reversível de PII), cascata `Gemini → Groq → OpenRouter → Workers AI → OpenAI`.

## O que está vivo em produção
- **Finanças OS:** 100% Supabase, paleta pastel, CRUD total, Pluggy Open Finance (Inter/Nubank/PicPay), upload CSV/OFX/PDF/foto, macro BrasilAPI/BCB/AwesomeAPI e simulador CBS/IBS/IS.
- **Educação:** FSRS (`ts-fsrs` + fila offline), NDoc (PDF/DOCX/XLSX), banco ENEM, Redação `LanguageTool PT-BR` + Diff visual, Inglês Shadowing (`FreeDictionaryAPI` + `Tatoeba` + `WaveSurfer.js`).
- **Hoje / Agenda / Mapas:** Open-Meteo, Feriados 2027 BrasilAPI, Roteamento Híbrido (Google Maps p/ ônibus + OSRM/Photon/OpenFreeMap grátis).
- **Personal OS Offline-First (Sprint 1):** PWA instalável (`manifest.webmanifest` + `sw.js`), Dexie (IndexedDB) + Outbox transacional + sync canônico no Supabase (`personal_os_items`, `personal_os_sync_ops`, `/api/personal-os/sync`).
- **Backends prontos p/ próximas guias:** Corpo (`/api/corpo/exercicios`), Espiritual (`/api/espiritual/biblia`), Guardian HITL (`/api/guardian/approvals`), Keepalive (`/api/health/keepalive`).
