# PROMPT MESTRE — VARREDURA COMPLETA 360° DO MEDUSA PERSONAL OS (PARA TODAS AS IAs)

> **Instrução de uso:**
> - **IAs com acesso à internet (ChatGPT, Gemini, Claude Web, Kimi, Grok):** cole este prompt com o link temporário `/api/audit/pack?key=...` preenchido — elas conseguem abrir o dossiê e ler o código real módulo por módulo.
> - **Se alguma IA não conseguir abrir link:** anexe junto no chat os arquivos locais `01_DOSSIE_E_AUDITORIA_ANTIGRAVITY.md` e `02_CODIGO_FONTE_SANITIZADO.md` (pasta `docs/auditoria-completa/`) + os 11 prints da pasta `docs/auditoria-completa/prints/`.
> - **IAs com acesso direto ao repositório (Antigravity, Claude Code):** leiam o repositório diretamente + os 11 prints em `docs/auditoria-completa/prints/`.

---

## PROMPT PARA COPIAR E COLAR

Você foi convocado como **Arquiteto Principal de Produto, Engenheiro Sênior Full-Stack, Especialista em UX/UI Minimalista e Auditor de Segurança** para fazer uma **VARREDURA COMPLETA 360°** no **Medusa Personal OS** — o sistema operacional pessoal real do Abimael (Jundiaí/SP).

### 1. CONTEXTO REAL DO USUÁRIO E REGRAS INEGOCIÁVEIS
- **Rotina real:** Trabalha no setor Fiscal da TOPPAN (seg–qui saída às 14h; sexta CIEE 08h–12h), cursa Administração (Cruzeiro do Sul / AVA + NotebookLM), deslocamento de ônibus, usa **celular Xiaomi (HyperOS / Android)** + **relógio Xiaomi (Mi Fitness → Health Connect)** + **notebook Windows**.
- **Estética e regras duras (violar = reprovado):**
  1. Visual **minimalista, calmo, compacto e organizado** com **paleta pastel suave** (menta `#94DFC8`, blush `#F0A8B0`, pêssego `#F2CFA0`, céu `#9ACBF5`, lavanda `#C6B7F5`). Zero espaços vazios gigantes e zero cards inflados.
  2. **Urgência real que se sente:** alertas urgentes com contraste pastel visível (blush/pêssego) + pulso suave (`~3.2s`), nunca "tudo branco".
  3. **ZERO jargão técnico na interface:** nunca exibir `IA-Hub 2.1`, `MCP`, `WORKER-ENTREGA`, `Ciclo 03`, `L2`, `FSRS`, `d15/d30`, `Supabase salvo`, IDs técnicos ou Markdown cru (`**texto**`, `##`).
  4. **Transições, micro-interações e som suaves** (respeitando `prefers-reduced-motion`) + voz brasileira natural unificada (`Gemini TTS · Enceladus`).
  5. **Fonte única da verdade na nuvem (Supabase + RLS fail-closed):** zero dado financeiro/bancário em `localStorage`, e todos os números precisam bater entre `Hoje`, `Finanças`, `Corpo`, `Progresso`, `Guardian` e `Dynamic Island`.
  6. **Sinceridade radical:** não elogie por educação. Se algo estiver feio, bugado, frágil, duplicado ou inútil na prática, aponte na lata e proponha a solução exata (Antes vs. Depois).

### 2. COMO ACESSAR O DOSSIÊ, O CÓDIGO REAL E AS IMAGENS DO SITE
- **Se você consegue acessar URLs na internet:** abra primeiro o índice abaixo e depois leia os módulos de código necessários (`dossie`, `shell`, `hoje_maps`, `conselho_worker`, `agenda_email`, `financas`, `educacao`, `corpo_guardian_espiritual_progresso`, `android_extensao`):
  - **Índice completo:** `https://medusa-livid-iota.vercel.app/api/audit/pack?key=<INSIRA_A_CHAVE_TEMPORARIA>`
  - **Dossiê + Auditoria inicial (18 bugs já encontrados):** `https://medusa-livid-iota.vercel.app/api/audit/pack?key=<INSIRA_A_CHAVE_TEMPORARIA>&part=dossie`
- **Se você recebeu arquivos anexados:** leia `01_DOSSIE_E_AUDITORIA_ANTIGRAVITY.md` + `02_CODIGO_FONTE_SANITIZADO.md` e analise visualmente cada um dos **11 prints reais** anexados (`01_hoje.png` até `11_progresso.png`).
- **Se você tem acesso direto ao repositório:** inspecione o código-fonte real de todas as 9 guias, Shell, APIs, App Android (`android-medusa/`) e Extensão (`medusa-browser-extension/`).

### 3. AS 9 GUIAS + ECOSSISTEMA QUE VOCÊ DEVE VARRER POR INTEIRO
1. **Shell Global:** Sidebar, Header, Dynamic Island (Desktop + Mobile), Painel Lateral Direito, Botão flutuante Medusa IA, responsividade (desktop 1440px + celular 390px), performance e hidratação React.
2. **Hoje:** 4 cards do topo, Google Tasks (52 tarefas 2-vias), Compromissos, Compras do celular, **Conselho de IAs** e **Trajeto & Mapa** (autocomplete Jundiaí + passo a passo com voz + Island).
3. **Agenda:** Grade Dia/Semana/Mês/Lista, eventos curtos de 5 min, conflitos, recorrência, sincronização com Google Calendar e Finanças.
4. **E-mail:** Triagem Gmail real, classificador automático (`Urgente` / `Precisa de ação` / `Arquivar`), poluição visual e ações rápidas.
5. **Educação:** Faculdade ADM, ENEM, Inglês A2/B1, aulas interativas, revisão espaçada, trava de foco e anotações.
6. **Corpo:** Relógio Xiaomi (Health Connect), hidratação, check-in diário, exames médicos, laudos por IA e treinos.
7. **Finanças:** Equação Viva, Linha do Caixa, Cartões & Faturas (Inter/Nubank/PicPay via Pluggy), Radar de vencimentos, Upload CSV/PDF/foto com confirmação humana e Raio-X de gastos.
8. **Guardian:** Aprovações humanas reais, cadeia causal, autonomia, histórico e integração com o Conselho.
9. **Espiritual:** Estudo diário de Apocalipse (15 min), Escritura, Planos, Memória, Oração contemplativa e Gratidão.
10. **Progresso:** Índice diário, Metas 2027, Consistência 28 dias e Retrospectiva semanal por IA.
11. **App Android Nativo (v1.6.0) + Extensão do Navegador:** Notificações bancárias, Tempo de tela + Escudo Pastel 10s, Foco bidirecional, GPS/Wi-Fi (regra TOPPAN), Health Connect e Modo Ônibus.

### 4. O QUE QUERO NA SUA RESPOSTA (ESTRUTURA OBRIGATÓRIA)

**BLOCO 1 — BUGS NOVOS QUE VOCÊ ACHOU NO CÓDIGO E NOS PRINTS (NÃO REPITA SÓ OS 18 DO DOSSIÊ — APROFUNDE E CONTESTE!)**
Para cada bug encontrado:
- **Guia / Arquivo e linha exata (quando visível no código)**
- **Gravidade:** `P0 Crítico` | `P1 Alto` | `P2 Polimento`
- **O que está quebrado (Antes)** → **Correção cirúrgica exata (Depois)**

**BLOCO 2 — AUDITORIA VISUAL, LAYOUT, TRANSIÇÕES E POLUIÇÃO (GUIA POR GUIA)**
- Avalie os 11 prints (ou o layout descrito no código) com olhar de designer de app pago (Apple/Linear/Things/Notion).
- Aponte onde há espaço desperdiçado, texto cortado, contraste ruim, jargão técnico escondido, excesso de botões ou sobreposição (ex.: botão flutuante `Medusa IA`).

**BLOCO 3 — INTEGRAÇÃO REAL ENTRE AS 9 GUIAS (FAZER O MEDUSA FUNCIONAR COMO UM CÉREBRO SÓ)**
- Onde hoje uma guia contradiz a outra ou ignora um dado que outra guia já tem?
- Quais **5 conexões de alto impacto** fariam o Abimael sentir que o sistema realmente entende a vida dele no piloto automático (sem virar bagunça)?

**BLOCO 4 — SEGURANÇA, PRIVACIDADE E PERFORMANCE**
- Pontos de atenção reais em autenticação, cookies/CSRF, dados médicos/financeiros, `localStorage` residual, loops de requisição e tempo de carregamento.

**BLOCO 5 — PLANO DE EXECUÇÃO EM ONDAS (ORDEM EXATA PARA O ANTIGRAVITY CONSERTAR TUDO)**
- **Onda 1 (P0 — Estancar bugs graves e contradições de dados)**
- **Onda 2 (P1 — Limpeza visual, fim do jargão, layout unificado e UX fluida)**
- **Onda 3 (P2 — Inteligência conectada entre guias + polimento nível app pago)**

Seja direto, prático, profundo e fale em português natural do Brasil.
