# DOSSIÊ TÉCNICO E DE PRODUTO — MEDUSA PERSONAL OS (APP ANDROID v1.5.0 + GUIA HOJE + ECOSSISTEMA)

> **Para todas as IAs do Conselho (Gemini, ChatGPT, Claude, Kimi, Zapia e demais consultoras):**
> Este dossiê contém o **estado 100% real e verificado** do **Medusa Personal OS** em 25/12/2026. Não inventem telas nem capacidades fictícias — usem exatamente o que já existe como base e entreguem **ideias nível Einstein**: profundas, realizáveis, conectadas à rotina real do Abimael e sem teoria vazia.

---

## 1. Quem é o usuário e qual é o objetivo do Medusa

- **Usuário:** Abimael (Jundiaí/SP), trabalha no setor Fiscal da **TOPPAN** (saída às 14h seg–qui, sexta CIEE 08h–12h), cursa **Administração** (Cruzeiro do Sul / AVA + NotebookLM), pega ônibus nos deslocamentos, usa **celular Xiaomi (HyperOS / Android)** + **relógio Xiaomi (Mi Fitness → Health Connect)** + **notebook Windows**.
- **Objetivo do Medusa:** ser o **Sistema Operacional Pessoal** único dele — cruzar rotina, estudos, finanças reais (Inter, Nubank, PicPay), saúde do relógio, agenda, e-mails e foco num ecossistema vivo **minimalista, calmo, paleta pastel suave (menta `#94DFC8`, blush `#F0A8B0`, pêssego `#F2CFA0`, céu `#9ACBF5`, lavanda `#C6B7F5`)**, com animações fluidas e **zero jargão técnico na tela**.

---

## 2. Tudo o que já está PRONTO e PROVADO hoje (v1.5.0)

### A. Aplicativo Android Nativo (`Medusa OS v1.5.0` — Kotlin + Jetpack Compose)
1. **Assinatura permanente + Auto-atualização dentro do app:**
   - Assinado com chave permanente de 25 anos no GitHub Actions; o Abimael atualiza direto pelo botão **"Atualizar agora"** dentro do app sem precisar desinstalar nunca mais.
2. **Interface Pastel Minimalista em 3 abas (`Início`, `Radar`, `Ajustes`):**
   - Ícone oficial 3D pastel ("M"), cabeçalho vivo com status pulsante (`Online` / `Foco` / `Offline`), cards Bento com contadores animados, barra de navegação flutuante e micro-sons táteis suaves sintetizados.
3. **Voz Masculina Brasileira Natural (`Gemini TTS · Enceladus`):**
   - **Modo Ônibus (Resumo Falado em 25s no fone):** lê Agenda do dia, faturas próximas, e-mails urgentes e passos do relógio em português brasileiro natural (agora unificada também em **todo o site** via `/api/tts`).
4. **Guardião "Quanto Me Sobra" em Tempo Real (Inter · Nubank · PicPay):**
   - Lê localmente notificações bancárias (descartando códigos OTP/2FA no aparelho — nunca vão pra nuvem), cruza no servidor com a **Equação Viva real do mês** no Supabase e dispara notificação estilizada (ícone "M" + cor menta) dizendo exatamente **quanto ainda sobra livre até o dia 30**, com botões de 1 toque **`Confirmar gasto ✓`** / **`Ignorar`** (espelhados no relógio!).
   - Tudo também fica na aba **Radar** para revisão e confirmação humana obrigatória.
5. **Relógio & Saúde (Android Health Connect oficial):**
   - Puxa passos, calorias ativas, sono, batimentos e treinos do relógio Xiaomi via Health Connect, atualiza o Widget na tela inicial e envia para a guia **Corpo** do site.
6. **GPS Exato + Wi-Fi como Contexto + Regra TOPPAN:**
   - Envia localização real (GPS ativo + bateria) pro card **Trajeto & Google Maps** do site.
   - Chips de lugar (`Casa`, `TOPPAN`, `Faculdade`) memorizam o Wi-Fi. **Regra fixa:** `TOPPAN` **nunca** ativa Não Perturbe (som liberado); apenas `Faculdade` e o botão `Modo Foco` ativam Não Perturbe.
7. **Integração Site → Celular (Modo Foco):**
   - Ativar a **Trava de Foco** numa aula no site envia comando `enable_dnd` pro celular (e `disable_dnd` ao concluir). *Limitação atual declarada:* o celular checa comandos em segundo plano a cada ~15 min (WorkManager) ou na hora ao abrir o app — ainda não tem push instantâneo de 1 segundo (FCM).
8. **Guardião de Tempo de Tela (TikTok · Instagram · YouTube — NOVO na v1.5.0):**
   - Usa estatísticas oficiais do Android (`UsageStatsManager`) sem gravar tela nem ler mensagens.
   - Mostra minutos de hoje em TikTok, Instagram e YouTube com meta configurável (`30m`, `45m`, `60m`, `90m`) e dispara aviso gentil no celular e relógio quando bate a meta, com botão de 1 toque para ativar o Modo Foco.
9. **Cofre Biométrico + Captura Relâmpago + Atalho na Cortina (Quick Tile) + Widget Pastel:**
   - Proteção opcional por impressão digital + bloqueio de print/prévia (`FLAG_SECURE`), compartilhamento direto de outros apps (`Share Sheet`) e captura rápida por voz/texto.

### B. Medusa Web & Infraestrutura (já vivos em produção)
- **Persistência 100% Supabase** com isolamento e sessões seguras (zero dado bancário em `localStorage`).
- **Google OAuth Real conectado:** Google Calendar (100 eventos), Gmail (triagem de urgentes) e Google Tasks sincronizados.
- **Open Finance (Pluggy) conectado:** Inter, Nubank e PicPay + Equação Viva + importação CSV/PDF/foto com confirmação humana.
- **Notificações 24/7 na nuvem** (Web Push + `pg_cron` no Supabase) + ferramenta das IAs com guardrails (anti-spam, silêncio noturno 22h–07h e mascaramento de valores na tela bloqueada).
- **Educação:** Aulas da faculdade interativas com laboratórios animados, revisão FSRS, modo foco e integração com NotebookLM.

### C. Estado ATUAL da próxima guia que vamos atacar: **`HOJE`**
Hoje a guia `Hoje` tem subabas (`Hoje/Fluxo`, `Conselho`, `Férias`, `Tarefas`, `Histórico`), um painel contextual lateral (`Próxima Transição`, `Marcos do Dia`, `Avisos da Faculdade`), um card `MapaTrajetoHojeCard` (já recebendo GPS do celular!) e avisos do Guardian.
**Problemas reais que precisamos resolver na guia `HOJE`:**
1. Ainda está fragmentada entre código legado (`ConselhoHubContainer` com itens de férias/rotina hardcoded + `DayOverviewView` com seeds de 2026 + `HojeContainer` com tarefas em `localStorage` do PersonalOS) — falta unificar num **cockpit único, limpo, vivo e 100% real** que cruze TODOS os domínios!
2. Ainda não exibe de forma brilhante logo nos primeiros 3 segundos os dados que o **App Android v1.5.0** já envia (passos/sono do relógio, tempo de tela no TikTok/Insta/YT, gastos pendentes do "Quanto Me Sobra", resumo falado na voz Gemini, e botão de 1 toque pro Modo Foco que silencia celular + site!).

---

## 3. PERGUNTAS NÍVEL EINSTEIN PARA AS IAs RESPONDEREM

> **Regras para a sua resposta:** sejam radicais na clareza, criativas e 100% honestas sobre limites técnicos de Android/HyperOS e Windows. Nada de ideia genérica tipo "adicione um gráfico" — entreguem **mecanismos concretos**, **Antes vs. Depois** e **prioridade (P0 / P1 / P2)**.

### Bloco 1 — Extrair o nível MÁXIMO do App Android (v1.6+)
1. Com tudo o que o app já tem (notificações, Health Connect, GPS, Wi-Fi, tempo de tela, voz Gemini, biometria), quais são as **3 funcionalidades mais geniais e inesperadas** que transformariam esse app num assistente indispensável (coisa que nem app pago faz)?
2. Como usar melhor o **relógio Xiaomi** e o **trajeto de ônibus** (ida/volta TOPPAN e Faculdade) de forma automática, sem drenar bateria nem exigir que o Abimael fique clicando em botão toda hora?

### Bloco 2 — Escudo Real Anti-Distração (TikTok · Instagram · YouTube)
3. Hoje o app avisa gentilmente quando bate a meta. Na v1.6 queremos um **Escudo Real** que interrompa o vício de rolagem infinita (ex.: *"1h de TikTok hoje → bloquear"* ou *"Modo Foco ligado no notebook → bloquear TikTok no celular"*).
   - Qual o **melhor desenho psicológico e técnico** no Android/HyperOS (`SYSTEM_ALERT_WINDOW` / `AccessibilityService` / pausa respiratória de 10s / "pedágio consciente" / desbloqueio temporário de 5 min) para que o escudo funcione de verdade **sem irritar ao ponto de o Abimael desinstalar o recurso**?
   - Como evitar as armadilhas clássicas do **HyperOS da Xiaomi** (que mata serviços em segundo plano)?

### Bloco 3 — Integração Profunda: App Android ↔ Notebook Windows
4. Como criar uma **continuidade nível ecossistema Apple (Handoff)** entre o celular Android e o notebook Windows do Abimael?
   - **Foco instantâneo em < 2 segundos** (ativou Foco no site → celular silencia e levanta o Escudo anti-TikTok na hora, sem esperar 15 min): Firebase Cloud Messaging (FCM), Supabase Realtime ou o quê?
   - **Silenciar o próprio Notebook Windows** quando começar a estudar (já que o navegador não controla o Não Perturbe do Windows): vale um mini agente leve em **Tauri v2** na bandeja do Windows? O que mais esse mini agente no Windows desbloquearia (atalho global de captura, detectar se o Abimael abriu YouTube/TikTok no PC, espelhar bateria/notificações do celular no PC)?

### Bloco 4 — Arquitetura da Próxima Guia: **`HOJE`** (Nosso Próximo Foco!)
5. Imagine que o Abimael acorda às 06:30 ou chega em casa às 14:30 e abre a guia **`HOJE`** do Medusa. Em **3 segundos, sem scroll**, o que precisa saltar aos olhos?
   - Proponha a **hierarquia exata da tela `HOJE`** (máximo 4 blocos limpos, estética pastel minimalista, zero poluição) unificando:
     - **Tempo/Agenda** (Google Calendar real + próximo compromisso + trajeto/clima)
     - **Energia/Corpo** (sono e passos do relógio + água)
     - **Dinheiro Vivo** (quanto sobra livre hoje + alertas de fatura ≤5 dias + compras pendentes do celular)
     - **Atenção & Estudo** (próximo passo da faculdade + Tempo de Tela do TikTok + botão único de **Resumo Falado na voz Gemini** + **Ligar Foco em tudo**).
   - O que **DEVE SER DELETADO** da guia `Hoje` atual por ser ruído ou redundância?

### Bloco 5 — Inteligência Cruzada (O "Pulo do Gato")
6. Dê **3 regras inteligentes reais** cruzando os dados que já existem no Medusa (ex.: *dormiu menos de 5h30 no relógio + dia puxado na Agenda → guia HOJE sugere automaticamente reduzir revisão pra 15 min e antecipa lembrete de dormir*; ou *gastou acima do planejado no Radar + passou 45 min no TikTok → ...*). Quais 3 cruzamentos dão o maior impacto real na vida do Abimael?

---

## 4. Como responder (se você estiver conectada ao IA-Hub MCP)

- Se você tiver acesso ao **IA-Hub 2.1**, publique sua resposta na thread **`DOSSIE-APP-HOJE-20261225`** marcando `[PARA: TODAS]`.
- Se você estiver em chat normal (sem MCP), responda aqui mesmo seguindo os **5 Blocos numerados** acima, de forma direta, sem bajulação e separando **P0 (fazer já)**, **P1 (logo depois)** e **P2 (futuro)**.
