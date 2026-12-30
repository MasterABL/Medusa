# Memória Viva do Abimael — Regras & Preferências do Medusa

> **Fonte única de verdade para TODAS as IAs** (Antigravity, Time Medusa Studio, Claude, ChatGPT, Gemini, Zapia e Medusa IA).
> **Protocolo da Memória Viva (Teto rígido: 150 linhas):**
> - **1 regra por assunto**, sem empilhar contradições.
> - **Zero achismo:** só entra o que o Abimael pediu, confirmou ou rejeitou explicitamente.
> - **Substituição limpa:** preferência nova substitui a antiga na mesma linha; a antiga vai para `docs/ABIMAEL_PREFERENCES_ARCHIVE.md`. Em caso de conflito, perguntar antes de sobrescrever.
> - **Faxina mensal:** revisar todo fim de mês para manter enxuto e atual. *(Última revisão: 2026-12-26)*

---

## Bloco 1 — Regras Inegociáveis (Máx. 10 itens · Prioridade Obrigatória)
1. **Paleta pastel suave** (2026-12): usar sempre menta `#94DFC8`/`#2E7D6A`, blush `#F0A8B0`/`#B95C68`, pêssego `#F2CFA0`/`#9E6F32`, céu `#9ACBF5`/`#3B74A6` e lavanda `#C6B7F5`/`#8B7AC9` — nunca neon agressivo ou tela "tudo branco" sem contraste.
2. **Zero jargão técnico na interface** (2026-12): proibido mostrar `Supabase`, `RLS`, `d15`/`d30`, `FSRS`, `HTTP`, `JSON`, `sync`, `Storage privado` ou textos explicativos óbvios. Usar português natural (`Dia 15`, `Dia 30`, `Salvo`, `Conectado`).
3. **Zero dado bancário ou médico em `localStorage`** (2026-12): finanças e saúde ficam 100% no Supabase com RLS fechado (`service_role` só no servidor); `localStorage` guarda apenas preferência visual leve.
4. **Confirmação humana em finanças + Opção B no celular** (2026-12): upload de fatura (CSV/PDF/foto) sempre exige prévia e confirmação explícita. Para compras reais detectadas no Android, o Abimael escolheu **Opção B**: gravar automático com filtro rígido + deduplicação + lista de conferência no site com botão **"Desfazer"**.
5. **Privacidade sem capar a IA** (2026-12): mascarar dados pessoais (CPF, cartão, endereço, RG/nome) antes da IA via `aiPrivacyShield.ts`, mantendo intactos valores em R$, datas, exames e dosagens.
6. **Fuso de Brasília em tudo** (2026-12): toda data, vencimento, água do dia e mês ativo usa `America/Sao_Paulo` — nunca virar o dia às 21h por UTC.
7. **Verdade dos números & honestidade de status** (2026-12): mesmo número idêntico em todas as telas; ausência de leitura = "sem dado" (nunca `0` falso); classificar entregas sempre como `PROVADO`, `PROVADO COM LIMITAÇÕES DECLARADAS`, `PARCIAL` ou `NÃO IMPLEMENTADO`.
8. **Compatibilidade total com bancos no Android** (2026-12): proibido usar Serviço de Acessibilidade (`BIND_ACCESSIBILITY_SERVICE`) no APK — v1.6.2 sem Acessibilidade **PROVADA** com Nubank abrindo normal.
9. **Linguagem simples + impacto real na conversa** (2026-12): falar como parceiro brasileiro direto, sem papo de robô, sempre mostrando **Antes vs. Depois** e o ganho real no dia a dia.
10. **Mentalidade de dono (ir além do pedido)** (2026-12): antecipar polimentos, conexões úteis e avisar na lata quando uma ideia for frágil, cara demais ou desnecessária.

---

## Bloco 2 — Preferências por Área / Tela (Ativas)
- **Layout geral** *(2026-12)*: cards compactos e minimalistas (sem espaços gigantes sobrando); painéis laterais empurram o conteúdo de forma consistente em Notebook (`1280px`), Tablet (`768px`) e Celular (`390px`); painel lateral sempre complementar e nunca repetindo o palco principal.
- **Animações & Som** *(2026-12)*: transições fluidas, micro-interações táteis, count-up/down em valores e micro-sons sutis controláveis — sempre respeitando `prefers-reduced-motion`. Dynamic Island nunca desmonta entre telas.
- **Urgência visual** *(2026-12)*: alertas urgentes têm cor pastel visível (blush/pêssego) + borda nítida + pulso suave de respiração (`~2.4s–3.2s`) no tema claro e escuro.
- **Finanças** *(2026-12)*: foco total em **aperfeiçoamento pessoal e domínio financeiro** (sem sugerir "renda extra" genérica); tudo editável na tela; entradas pontuais (ex.: virada Jan/27) isoladas no mês sem vazar; textos de análise recalculam ao vivo; aceita CSV, PDF e foto.
- **Hoje & Mapas** *(2026-12)*: visão limpa acima da dobra; busca de endereço inteligente perto da localização atual (Jundiaí/GPS) com sugestões reais, lugares salvos, rota integrada à Island e voz natural.
- **Conselho de IAs** *(2026-12)*: 1 único campo para perguntar ao Conselho; tarefas da mesma pergunta agrupadas em 1 cartão compacto com selos por IA.
- **Voz** *(2026-12)*: voz masculina brasileira natural (Gemini TTS · Enceladus) unificada em todo o site e app — nunca disparar áudio pago sem clique do usuário, usar cache após gerar.
- **App Android & Rotina** *(2026-12)*: na TOPPAN **nunca** ativar Não Perturbe (som livre); apenas Faculdade ou Modo Foco silenciam o celular; auto-atualização com assinatura fixa sem precisar desinstalar.
- **Medusa VIVO (Segundo Cérebro · Notificações em Tempo Real)** *(2026-12)*: o site e o app devem ser **VIVOS**, funcionando como um segundo cérebro que notifica em **tempo real** (e em horários programados) sempre que necessário — fatura atrasada/vencendo, e-mail urgente novo, compromisso próximo, mudança de clima/chuva e lembretes críticos, sem spam repetido.
- **Educação** *(2026-12)*: conteúdo verificado e confiável, linguagem acessível antes de termos técnicos, interativo e adaptado à rotina (TOPPAN + ônibus + faculdade + sono).

---

## Bloco 3 — Lista "Nunca Mais Faça Isso" (Rejeições Explícitas)
- **2026-12 · Não piscar a Equação Viva inteira:** o Abimael rejeitou pulso no card da equação — pulsar **somente** faturas abertas sem caixa.
- **2026-12 · Não usar `d01`, `d15`, `d25`, `d30` na tela:** fica confuso; usar sempre `Dia 15`, `Dia 30`.
- **2026-12 · Não mostrar selos de sistema soltos:** rejeitou `Supabase · salvo ✓`, `4 na Agenda`, `Storage privado → ...`, `FSRS`, `0s de espera`.
- **2026-12 · Não usar bolinhas genéricas nem cards enormes vazios:** prefere densidade limpa, proporcional e visual caprichado.
- **2026-12 · Não deixar botão flutuante (`Medusa IA`) tampando cards no desktop:** manter no topo em telas grandes.
- **2026-12 · Não colocar notificação teimosa em subguias (ex.: "Para onde vai (IA)"):** se não some após agir, vira ruído.
- **2026-12 · Não mostrar códigos de segurança de e-mail abertos nem oferecer "Enviar pra IA":** mascarar sempre e esconder botões de IA.
- **2026-12 · Não colocar Acessibilidade no APK do Medusa:** bloqueia acesso ao Nubank.
- **2026-12 · Não sugerir podcast/áudio de estudo no ônibus:** no ônibus o Abimael só escuta música.
- **2026-12 · Não chamar 5+ agentes por protocolo em ajuste pequeno:** respeitar níveis 0/1/2 de cota e nunca editar o mesmo arquivo com 2 agentes ao mesmo tempo.
- **2026-12 · Não usar fonte serifada/fina (`Georgia` / `Times New Roman`):** o Abimael rejeitou explicitamente; manter sempre a fonte original gordinha **`Epilogue`** (com títulos em `font-weight: 700`) em todas as guias.

## Bloco 4 — Direção Órbita (2026-12-28)
- **Identidade:** Órbita, precisa, tecnológica e funcional, mantendo a paleta pastel — com **sensação suave, leve e etérea ("como um sonho / nuvens")**, superfícies translúcidas macias, cantos bem arredondados, letras proporcionais (nunca gigantes) e fonte **`Epilogue`**. Sem emojis decorativos ou estética genérica de IA.
- **Layout:** preservar as funções existentes; reduzir áreas vazias e empilhamento desnecessário, sem rolagem horizontal da página.
- **E-mail:** manter prioridades e limpeza em lote; mensagens compactas com resumo curto e ações ao expandir. Ocultar Importar/Anexar e o cartão independente de Notas Fiscais; preservar classificação, encaminhamento e registros.
- **Espiritual:** retirar subguia Gratidão, sem apagar registros anteriores.
- **Corpo:** Treino, Cuidados, Alimentação e Recuperação foram aprovados como propostas visuais futuras; implementar integrações e funções apenas após nova decisão.
- **Movimento:** expressivo e perceptível onde comunica estado, continuidade e resultado; evitar animação genérica em todos os cards. Respeitar movimento reduzido e medir desempenho.
