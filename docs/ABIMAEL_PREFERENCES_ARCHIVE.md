# Arquivo Histórico de Preferências do Abimael

> Este arquivo guarda regras **substituídas ou arquivadas** da Memória Viva (`docs/ABIMAEL_PREFERENCES.md`).
> Ele **não** é carregado como regra ativa — serve apenas como trilha de histórico para nunca perder contexto de decisões antigas.

---

## Registro de Mudanças

### 2026-12-26 — Reestruturação para Memória Viva (Consultoria Claude + ChatGPT + Gemini)
- **O que mudou:** `docs/ABIMAEL_PREFERENCES.md` foi reorganizado de texto corrido em 7 seções para o formato estruturado de **3 blocos (Regras Inegociáveis · Preferências por Área · Nunca Mais Faça Isso)** com teto rígido de 150 linhas e 1 regra por assunto.
- **Regra substituída:** *"pré-carregar silenciosamente áudio TTS ao abrir a guia Hoje"* → substituída por *"nunca disparar áudio pago sem clique do usuário; usar cache após gerar"* (evita consumo silencioso de cota apontado pela auditoria das 5 IAs e reforçado pelo Gemini).
- **Regra substituída:** *"Escudo de bloqueio sobre apps via Acessibilidade no Android"* → substituída por *"proibido usar Serviço de Acessibilidade no APK (bloqueia Nubank); usar Bem-Estar Digital nativo"* (v1.6.2).
