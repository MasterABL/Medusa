# Contratos de Integração — Intelligence & Reliability ↔ Motion Experience (Codex)

> **Autor:** Antigravity (`feat/intelligence-reliability-core`, base `d2af0ed` — PR #46)  
> **Parceiro:** Codex (`renascimento/motion-experience`)  
> **Regra de isolamento:** Nenhum arquivo de UI/Design/Motion (`/dev/identidade`, Dynamic Island, mascotes, design tokens, animações ou layout global) foi alterado nesta frente.

---

## 1. Endpoints Estáveis Disponíveis para a UI / Dynamic Island / Mascotes

### 1.1 `GET /api/health/system`
Retorna o estado real das integrações, erros recentes (24h) e circuit breakers sem expor credenciais.

```json
{
  "ok": true,
  "overallStatus": "healthy | degraded | action_required | disconnected",
  "checkedAt": "2026-12-28T14:00:00.000Z",
  "recentClientErrors24h": 0,
  "integrations": [
    {
      "id": "google | medusa_vivo | android | ai_providers",
      "label": "Google (Agenda, Gmail e Tarefas)",
      "status": "healthy",
      "lastSyncAt": "2026-12-28T13:45:00.000Z",
      "autoRecoverable": true,
      "humanActionHint": null,
      "detail": "Conectado e atualizado."
    }
  ],
  "circuitBreakers": [
    {
      "service": "google_sync",
      "state": "closed | open | half_open",
      "consecutiveFailures": 0,
      "recoveryCount": 1
    }
  ]
}
```

**Uso recomendado pelo Codex:**
- **Dynamic Island:** mostrar indicador discreto apenas quando `overallStatus === "action_required"` (evitar ruído em falhas transitórias `autoRecoverable: true`).
- **Mascotes:** nunca afirmar "sincronizado" se `status !== "healthy"`.

---

### 1.2 `GET /api/intelligence/brief` (`?fresh=1` opcional)
Retorna o snapshot determinístico do **Intelligence Core** (custo zero de LLM, cache de 60s com singleflight):

```json
{
  "ok": true,
  "snapshot": {
    "evaluatedAtIso": "2026-12-28T11:00:00-03:00",
    "isQuietHours": false,
    "happeningNow": [],
    "upNext": { "id": "ev-1", "title": "TOPPAN", "domain": "work", "startMinutes": 480, "endMinutes": 960 },
    "conflicts": [],
    "freeWindows": [
      {
        "startMinutes": 600,
        "endMinutes": 720,
        "durationMinutes": 120,
        "suitableForStudy": true,
        "reason": "Janela livre real fora de deslocamento (10:00–12:00)."
      }
    ],
    "needsAttention": [
      {
        "id": "inv-1-2026-12-28",
        "category": "invoice_due",
        "title": "Fatura PicPay em atraso",
        "reason": "A fatura do PicPay venceu em 2026-12-25 e segue em aberto.",
        "context": "Finanças · vencimento real no Supabase",
        "priority": "critical",
        "validUntilIso": "2026-12-28T23:59:59-03:00",
        "suggestedAction": { "label": "Conferir em Finanças", "route": "financas", "actionType": "open_finance_invoice" },
        "autonomyLevel": "L3",
        "requiresApproval": true,
        "reversible": false
      }
    ],
    "canDefer": [],
    "requiresApproval": []
  }
}
```

---

## 2. Prioridade de Notificações & Avaliação de Firebase Cloud Messaging (FCM)

### Estado atual (Medusa Vivo)
- **Web Push (`personal_push_subscriptions`):** agora prioriza assinaturas móveis (`android|iphone|xiaomi|mobile`) e evita disparo redundante no notebook quando o celular aceita o push (mantendo o notebook como fallback automático caso o celular falhe).
- **Expiração & Dead-Letter:** jobs expirados (`isNotificationJobExpired`) não são entregues horas depois; jobs em `dead_letter` só são elegíveis para recuperação após resfriamento mínimo de 30 min (`isDeadLetterEligibleForRecovery`), prevenindo loops.
- **Android Nativo (`v1.8.0` + PR #38):** usa `WorkManager` + feed paginado com cursor de precisão em microssegundos e deduplicação por ID.

### Avaliação Técnica: Firebase Cloud Messaging (FCM) no HyperOS
- **Problema do `WorkManager` puro no Xiaomi HyperOS:** o HyperOS pode postergar jobs periódicos de 15 min para 30–60+ min com a tela bloqueada em modo economia de bateria.
- **Solução recomendada (custo R$ 0 no plano Spark do Firebase):** adicionar FCM (`FirebaseMessagingService`) como **wake-up trigger silencioso** (payload data-only sem PII/valores financeiros) que acorda o app no Xiaomi em < 3s para buscar o job no feed autenticado (`/api/android/notifications/feed`).
- **Por que NÃO foi ativado automaticamente nesta branch:** exige ação humana autorizada para criar/vincular `google-services.json` no console Firebase e cadastrar a credencial server-side (`FCM_SERVICE_ACCOUNT`) na Vercel. Sem essa autorização, manter `WorkManager` + Web Push priorizado no celular evita serviços externos não autorizados.

---

## 3. Plano de Integração das Duas Frentes

1. **Ordem de merge sugerida (pelo proprietário):**
   - Consolidar pilha `#39 → #46` na `main` (base `d2af0ed`).
   - Revisar e mesclar `feat/intelligence-reliability-core` (apenas backend/lib/docs/migrations, zero conflito visual).
   - Revisar e mesclar `renascimento/motion-experience` (UI/Design/Motion do Codex), que pode passar a consumir `/api/health/system` e `/api/intelligence/brief` incrementalmente.
2. **Migração revisável (NÃO aplicada em produção):**
   - `supabase/migrations/20261228140000_intelligence_reliability_foundation.sql` — revisar e aplicar somente quando autorizado.
