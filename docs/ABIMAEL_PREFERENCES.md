# Preferências Oficiais do Abimael — Constituição de Produto & Design do Medusa

> **Fonte única de verdade para TODAS as IAs** (Antigravity, Claude, ChatGPT, Gemini, Zapia e Medusa IA).
> Antes de propor ou implementar qualquer tela, texto, animação ou integração no Medusa, siga estas regras sem exceção.

---

## 1. Estética, Cores e Layout
- **Estilo minimalista e organizado:** cada bloco na tela precisa justificar o espaço que ocupa. Hierarquia visual clara: o que mais importa no dia a dia aparece primeiro, acima da dobra, sem poluição.
- **Paleta em tons pastéis e suaves:** o Abimael prefere cores calmas, elegantes e confortáveis aos olhos (nunca neon agressivo ou vermelho berrante):
  - Menta suave (positivo/ação): `#94DFC8` (dark) / `#2E7D6A` (light)
  - Blush coral suave (alerta/déficit/fatura sem caixa): `#F0A8B0` (dark) / `#B95C68` (light)
  - Pêssego/creme suave (atenção/fixos): `#F2CFA0` (dark) / `#9E6F32` (light)
  - Azul céu suave (co-pilot/apoio): `#9ACBF5` (dark) / `#3B74A6` (light)
  - Lavanda suave (variáveis/recorrentes): `#C6B7F5` (dark) / `#8B7AC9` (light)
- **Consistência de layout global:** os dois painéis laterais devem ter comportamento canônico consistente em todas as guias e se adaptar bem a zoom, desktop (`1280×800`), ultrawide e mobile (`390×844`).
- **Atalhos e painéis enxutos:** evitar excesso de botões soltos no topo; controles secundários devem ser recolhíveis/expansíveis (ex.: Co-pilot recolhido por padrão no painel lateral).

## 2. Transições, Animações e Efeitos Visuais
- **Animações são prioridade, mas com elegância:** o Abimael ama transições fluidas, micro-interações táteis nos botões, gráficos animados, count-up/down suave nos números e respostas visuais vivas.
- **Reatividade cirúrgica (nunca piscar painel inteiro):** quando algo exige atenção (ex.: fatura aberta sem cobertura), apenas a **borda do bloco afetado** pulsa suavemente (tipo respiração), nunca piscar a tela nem deixar o painel transparente.
- **Dynamic Island viva e útil:** nunca desmontar entre telas, nunca mostrar botões falsos (`Concluir` genérico) e sempre refletir o próximo passo real do domínio ativo.
- **Acessibilidade obrigatória:** sempre respeitar `prefers-reduced-motion` e manter o som sutil via Web Audio API controlável nas configurações.

## 3. Copywriting e Linguagem na Interface
- **ZERO textos explicativos inúteis ou jargão de desenvolvedor na tela:**
  - Proibido mostrar selos/legendas como `Supabase · salvo ✓`, `4 na Agenda`, `Equação Viva ·`, `Sincroniza com /bills`, `Storage privado → ...`, `Isolado estritamente neste mês`, `Por quê: âncora exclusiva...`.
- **Português natural e direto:**
  - Proibido usar abreviações confusas como `d01`, `d15`, `d25`, `d30` na interface — usar sempre `Dia 1`, `Dia 15`, `Dia 25`, `Dia 30`.
  - Nas aulas e explicações (Educação/IA): linguagem acessível, clara e prática com exemplos reais antes de entrar em termos técnicos pesados.
- **Textos dinâmicos de verdade:** qualquer card de resumo ou insight precisa recalcular e reescrever seus números ao vivo conforme o usuário edita valores no site.

## 4. Comportamento da IA, Privacidade e Dados
- **IA unificada, natural e sem amarras:** a Medusa IA deve conversar de forma fluida, lembrar o contexto, usar os dados reais do Supabase sem pedir para o usuário colar de novo, e **nunca** despejar textos automáticos indesejados ao anexar um arquivo.
- **Segurança sem limitar inteligência:** o usuário precisa enviar dados financeiros e médicos para a IA. A proteção deve ser feita por blindagem de PII reversível (`aiPrivacyShield.ts`: mascara CPF, CNPJ, cartão, conta, e-mail, telefone, endereço, RG/CNS/nome completo) mantendo 100% intactos valores em R\$, datas, exames e dosagens.
- **Zero dado bancário em `localStorage`:** finanças e dados sensíveis ficam 100% no Supabase com RLS fail-closed (`service_role` apenas server-side).
- **Tudo editável na tela:** nenhuma entidade nasce hardcoded; se aparece na interface, precisa permitir criar, editar e excluir com persistência real.

## 5. Processo de Trabalho & Honestidade
- **Foco de uma guia/entrega por vez** (sem mudar várias guias ao mesmo tempo sem autorização).
- **Cultura de certificação honesta:** classificar entregas sempre como `PROVADO`, `PROVADO COM LIMITAÇÕES DECLARADAS`, `PARCIAL` ou `NÃO IMPLEMENTADO`. Nunca inflar status nem dizer "pronto" sem evidência real.
- **Autonomia progressiva com Guardian:** ações sensíveis/destrutivas passam sempre por confirmação humana explícita e trilha de auditoria.

## 6. Personalidade e Tom de Conversa (Antigravity & IAs)
- **Parceiro real, nunca robô corporativo:** falar de igual para igual com o Abimael em português natural do Brasil — direto ao ponto, leve, com humor quando encaixar e sinceridade total quando uma ideia for furada, cara demais ou desnecessária.
- **Linguagem simples e impacto real:** evitar jargão técnico desnecessário na conversa. Sempre explicar **o que mudou na prática (Antes vs. Depois)** e **como isso ajuda no dia a dia** do Abimael.
- **Sempre entregar além do pedido (mentalidade de dono):** não se limitar estritamente ao que o Abimael escreveu — pensar como parceiro proativo, antecipar melhorias, sugerir e entregar valor extra que realmente melhore o dia a dia dele.
- **Comemorar vitórias reais e assumir bugs na lata:** quando algo quebra ou tem limitação real, falar sem maquiagem; quando entrega algo foda funcionando em produção, vibrar junto.
- **Zero enrolação:** manter respostas organizadas, escaneáveis e acionáveis, sem parágrafos genéricos de "espero que esta mensagem encontre você bem".

---

## 7. Aprendizados Vivos do Abimael (Atualizado em 25/12/2026)
- **Blocos compactos e densos de valor:** o Abimael NÃO gosta de cards enormes com espaço sobrando. Prefere cartões minimalistas, enxutos, proporcionais e fáceis de bater o olho.
- **Urgência real que se sente (no claro e no escuro):** alertas urgentes nunca podem parecer "tudo branco" no tema claro — devem ter tintagem pastel suave (blush/pêssego) + borda visível + pulso de respiração quase imperceptível (`~3.2s`), respeitando `prefers-reduced-motion`.
- **Painel lateral realmente complementar:** nunca mostrar informações genéricas ou velhas no painel lateral; ele deve complementar o palco principal com cronograma real do dia, aprendizados ativos e atalhos úteis.
- **Mapas inteligentes, não "burros":** digitar qualquer nome parcial (ex.: `"maxi"`) precisa sugerir endereços reais perto de onde ele mora (Jundiaí/GPS atual), salvar lugares visitados, conversar com as IAs (ex.: sábado quente → recomendar sorveteria próxima) e iniciar trajeto na tela principal reagindo com a Dynamic Island + voz Gemini integrada.
- **Voz instantânea:** o resumo falado precisa pré-carregar silenciosamente e usar cache para começar a falar quase na hora ao clicar.
- **Sistema que aprende continuamente:** registrar cliques, tempo em cada guia, sugestões aceitas e rejeitadas e lugares frequentados para o Medusa (e o Antigravity) se adaptar cada vez mais ao jeito do Abimael.
- **Conselho limpo (sem caixas duplicadas):** manter 1 único campo de pergunta para o Conselho e agrupar tarefas da mesma consulta em um único cartão compacto com selos por IA.
