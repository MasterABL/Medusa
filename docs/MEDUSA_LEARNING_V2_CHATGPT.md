# Learning OS — ENEM, Inglês e política pedagógica (29/12/2026)

Base: PR #63 aprovado/publicado. Este PR não modifica a produção, não grava agenda Google e não substitui histórico real.

## Entrega
- 8 aulas autorais, 40 blocos escritos, 24 questões com gabarito explicado: mecânica, eletrodinâmica, geometria plana, funções, genética, ecologia, estequiometria e orgânica. Os 7 módulos anteriores e IDs permanecem.
- O mapa por matéria vincula tópicos a aulas pertinentes. Tópicos indisponíveis não abrem uma matéria diferente e não são agendados pelo botão do mapa.
- A prática prioriza erros e seleciona questões ainda não respondidas durante a sessão. Não altera o nível ou progresso já gravado.
- Inglês tem triagem progressiva e 16 itens objetivos A1–B2 (4 por etapa) em gramática, vocabulário, leitura e escuta, com áudio do navegador. Fala/escrita têm tarefas contextuais, sem avaliação automatizada ou certificação. Não iniciar antes de 21/01/2027. Resultado e respostas são da sessão, não persistidos.
- Política pedagógica pura: domínio só com evidências repetidas e recuperação em dias diferentes; seleção por dificuldade e desempenho; percentuais de distribuição; relatório sem inventar tempo; movimento de sessão perdida somente para janelas informadas, domingo e 01/01 livres, inglês após 20/01, limites de duração e retorno de tempo restante.

## Referências de escopo (questões autorais)
- Matriz de Referência Enem, Inep: https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/matrizes-de-referencia-enem/
- CEFR, Council of Europe: https://www.coe.int/en/web/common-european-framework-reference-languages
Não atribuir notas oficiais, frequências históricas ou níveis certificados a esta triagem informal.

## Cobertura ainda pendente (não equivale à matriz integral)
- Matemática: geometria espacial, trigonometria, sequências, sistemas, logaritmos/exponenciais, demais conteúdos.
- Física: termologia, óptica, hidrostática, magnetismo e demais tópicos.
- Química: soluções, pH, termoquímica, eletroquímica, ligações/interações, misturas e demais tópicos.
- Biologia: fisiologia, citologia, imunologia, evolução, botânica e demais tópicos.
- Humanas: abrir unidades próprias de história, geografia, filosofia e sociologia, inclusive mundo antigo, Brasil colonial, escravidão, regimes políticos e globalização.
- Linguagens: literatura, artes, gêneros e língua estrangeira; redação: trilha própria de argumento, projeto de texto e feedback de produções.
- Não considerar este mapa uma lista exaustiva de habilidades oficiais.

## Contrato para o Anti (nenhuma mutação nestes módulos)
src/lib/education/learningV2.ts:
- Evidence: id estável de tentativa, moduleId, track, topic, correct, difficulty (1..3), dateIso BRT, kind practice/recall. Persistir/aplicar idempotência no lado compartilhado. Não usar um único resultado para declarar domínio. Não registrar texto de fala/escrita como acerto objetivo.
- assessTopic(events,topic,moduleId?) retorna attempts, accuracy nula sem evidência, mastery, difficulty e dias com recuperação correta. Agrupar por trilha/módulo para não contaminar outra matéria.
- selectPractice(bank,history,count,excludedIds) recebe itens únicos com id, moduleId opcional, topic, difficulty. Não repete IDs excluídos.
- targetMix(dateIso) retorna 70/30/0 ou 50/30/20.
- summarizeLearning(sessions,from,to): actualMinutes nulo se não medido.
- proposeMissedSession(track,minutes,windows,startDate): janelas livres verificadas pelo chamador, com totais já planejados de dia. Retorna proposta e minutos restantes; não grava evento, não presume calendário livre. Para sessões de 60 min, fragmento deve ser remarcado somente dentro das preferências. Política de aprovação da Agenda continua externa.
- Reutilizar módulo existente fsrsEngine para calcular revisões com ratings reais; não inventar revisão concluída. Integrar armazenamento, Testar Memória, relatório semanal, sessão e cronograma compartilhado no trabalho do Anti.
- A política de seleção aplicada à prática ENEM atual usa perguntas de dificuldade inicial; é adaptação por lacunas da sessão, não um simulado completo/TRI.

## Testes
TypeScript, Vitest, compilação; ver logs reais e CI do PR. QA autenticado Chromium e persistência ainda requerem execução consolidada com Anti. Não declarar 100%.
