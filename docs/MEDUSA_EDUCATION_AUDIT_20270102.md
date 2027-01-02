# Auditoria de Educação — 02/01/2027

Base `main` em `60ed3d54bfe2ac8b8ec7ad8a1a88c6529aa3d152`. Auditoria de leitura após a integração #89. Nenhum currículo, identificador, progresso ou cronograma foi alterado.

## Inventário e evidências

| Área | Evidência no código | Limite |
|---|---|---|
| Faculdade | `admRealLessons.ts` agrega Produção (6), Demanda (6), Financeiras (6), Psicologia (6) e Transversais (4). `faculdadeContentReview.test.ts` verifica os 28 IDs e a estrutura dos exercícios. | A presença de conteúdo não comprova aprovação individual de cada cena. OSM e Estatística dependem de ementa e material autorizado, conforme a matriz de cobertura. |
| ENEM | `enemRealLessons.ts` mantém sete aulas centrais. `enemExpansionLessons.ts` reúne unidades adicionais. `enemLabPolicy.ts` associa laboratórios a IDs específicos. | As unidades agregadas `enem-mod-4` e `enem-mod-5` seguem sem laboratório próprio. Contratualismo, Era Vargas e Urbanização receberam laboratórios específicos nesta branch. |
| Visual | `LessonWrittenContent.tsx` liga os laboratórios às aulas; Ecologia, Genética, Estatística e os demais modelos têm implementações distintas. | O estado `available` representa vínculo de laboratório. Não certifica aprovação visual. A política marca Geometria, Eletrodinâmica, Mecânica, Funções e Linguagens para revisão. |
| Continuidade | `EducationContainer.tsx` seleciona conteúdo e exercícios por módulo e fornece contexto ao tutor. `unifiedSchedule.ts` mantém os blocos de estudo. | Persistência autenticada, retomada entre dispositivos e aprovação humana exigem validação específica. Não foram acessados dados reais. |

## Critérios de aceitação pendentes

- Conferir a fidelidade de cada unidade aos materiais originais autorizados. Os testes estruturais não substituem revisão pedagógica.
- Conferir visualmente os estados inicial, intermediário e extremo, teclado, reset e tamanhos 1280/768/390, em temas claro e escuro e com movimento reduzido. Esta auditoria de código não constitui QA visual.
- Preservar as versões aprovadas de Ecologia C/D, Estatística V2 e Genética. Linguagens recebeu ressalvas. Não substituir aulas sem aprovação.
- Coordenar alterações em `LessonWrittenContent.tsx`, `EducationContainer.tsx`, catálogo, cronograma e infraestrutura com Anti antes de editar. A integração desta branch acrescenta somente o roteamento dos três laboratórios.

## Laboratórios de Humanas

- Contratualismo compara Hobbes, Locke e Rousseau com diagramas e perguntas explicadas.
- Era Vargas apresenta uma linha do tempo e questões sobre direitos trabalhistas e participação política. Referências consultadas [FGV CPDOC](https://jk.cpdoc.fgv.br/biografias/getulio-vargas) e [Decreto-Lei 5.452/1943](https://planalto.gov.br/ccivil_03/decreto-lei/del5452.htm).
- Urbanização permite variar distância, velocidade média, espera e conexões para estimar o tempo de viagem. O mapa é esquemático e os cenários são hipotéticos.
- Os IDs e os textos existentes permanecem intactos. A classificação de laboratório disponível registra o vínculo técnico e não constitui aprovação humana.

## Verificação visual local

Harness isolado em Chromium com os componentes reais, fora da aplicação autenticada. Nove combinações de três temas e larguras 1280/768/390 passaram sem overflow horizontal ou erros de página. Foram exercitados seleção de resposta e avanço de cenário. A integração visual dentro do shell autenticado permanece pendente.

## Testes

- Vitest de `src/components/education` e `src/lib/education` com 130 testes em 22 arquivos aprovados.
- TypeScript com `tsc --noEmit --incremental false` aprovado.
- Build local Next.js aprovado, com avisos de lint preexistentes.
- Os testes dos modelos cobrem respostas, isolamento por ID e cálculo de tempo de deslocamento.

## Referências

- [Matriz anterior](./MEDUSA_EDUCATION_COVERAGE.md)
- [Critérios visuais](./MEDUSA_LEARNING_VISUAL_ACCEPTANCE.md)
- [Consolidação #88](https://github.com/MasterABL/Medusa/pull/88)
- [Integração #89](https://github.com/MasterABL/Medusa/pull/89)
