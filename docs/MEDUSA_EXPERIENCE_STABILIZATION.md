# Medusa — Experience Stabilization

Base: PR #50, commit 4f3f23605f8d56250fe071af1ba6f391e21d4da2. Branch renascimento/experience-stabilization.

## Alterações

- Agenda e Educação usam o mesmo estado inicial no SSR e no primeiro render do navegador; preferências persistidas são aplicadas depois da montagem. A Agenda só sincroniza/escreve após carregar o armazenamento.
- Datas correntes da Agenda usam BRT; a semana que cruza ano mostra os dois anos e “hoje” segue a data de São Paulo.
- Educação rejeita módulo ativo que não pertença à trilha e disciplina selecionadas. A restauração da última aula e o modo QA passam a ocorrer depois da montagem.
- Hoje e Corpo distinguem carregamento, leitura ausente e zero real. Barras e cards reservam altura enquanto os dados chegam.
- Finanças apresenta o valor formatado no primeiro frame; a mudança mantém apenas um assentamento visual decorativo.
- +N mais expande e recolhe os itens do dia. O mês tem controles de botão com foco por teclado. O painel de detalhes da Agenda rola e recebe foco em telas móveis.
- A Agenda filtrada descreve ausência no filtro, sem afirmar que o dia inteiro está livre. EventBlock mantém título acessível sem hover e diferencia seleção de conclusão.
- A troca de vídeo educacional tem transição curta que respeita movimento reduzido; as barras de domínio têm contraste, espessura e semântica de progresso reforçados.
- Prévia de e-mail tem estado de carregamento explícito; snippets decodificam entidades HTML sem interpretar markup.
- Guardian mapeia estados conhecidos explicitamente e não trata estado desconhecido como aprovado. Aliases de domínios PT/EN usados pelo contrato estão normalizados.
- Foco solicitado, confirmado, cancelado e indisponível tem rótulos distintos.

## Regressões adicionadas

- src/lib/__tests__/experienceStabilization.test.ts cobre moeda, zero versus desconhecido, virada de ano, entidades, Guardian, foco e seleção de módulo.
- scripts/medusa-stabilization-qa.mts cobre reload com preferências persistidas, erros React #425/#418/#423, overflow, navegação rápida, teclado, foco/scroll mobile e movimento reduzido. Grava WebM e capturas por viewport.
- O workflow de integração executa typecheck, suite existente, build e Playwright desktop/mobile; instala Playwright em pasta temporária e publica as evidências como artefato.

## Estado de validação

- PROVADO — arquivos e testes de regressão adicionados; o patch passou git diff --check.
- PROVADO — preview Vercel foi construído com sucesso em https://medusa-lk1yffyeg-abimaelbalbino12-6079s-projects.vercel.app; Next.js compilou e concluiu lint/typecheck e geração das páginas.
- PARCIAL — suíte Vitest e Playwright ainda não foram executadas: este worktree não possui node_modules e o lançador local de comandos Windows está bloqueado. O workflow foi configurado para PR e push e deve gerar gravações/métricas no CI.
- BLOQUEADO — retorno de contrato do Antigravity não chegou ao IA-Hub nesta etapa. A mensagem permanece no tópico MEDUSA-EXPERIENCE-STABILIZATION-20261228; não alterei a lógica/persistência do Anti.
- NÃO IMPLEMENTADO — nenhuma mudança em Figma; o arquivo existente foi preservado. Sem merge, push na main ou alteração de produção.

## Handoff

O Antigravity deve revisar a precedência de trilha/módulo e os rótulos Guardian contra o contrato canônico, integrar no fluxo de persistência e executar o artefato medusa-experience-stabilization do GitHub Actions. Não promover a produção a partir desta branch.