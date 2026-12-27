# Revisão do fluxo Medusa Vivo

Status — PROVADO COM LIMITAÇÕES DECLARADAS.

O workflow medusa-living-pulse chama GET /api/personal-os/jobs/run?mode=live a cada 15 minutos no período configurado. A rota enfileira eventos e chama o processamento dos jobs. O processamento reserva jobs pelo RPC claim_personal_os_jobs, envia pelo notificationRouter e registra conclusão, nova tentativa ou dead_letter.

Antes, ausência de dispositivos ativos retornava sucesso e encerrava jobs como done. O agendamento imediato da IA também podia informar deliveredImmediately sem envio.

Depois, ausência de dispositivos retorna ok=false com no_active_devices. O agendamento imediato mantém o job queued. O executor usa o backoff existente e, ao atingir max_attempts, registra dead_letter. Isso evita afirmar entrega inexistente. Não há recuperação automática de dead_letter quando um dispositivo é cadastrado posteriormente.

A validação local simula banco, autenticação, IA Hub e transporte Web Push. Cobre ausência de dispositivos, agendamento imediato, nova tentativa e esgotamento das tentativas. Nenhuma notificação real foi enviada.

Limitações da investigação
- GitHub Actions a cada 15 minutos não garante entrega em tempo real e pode atrasar.
- Entrega efetiva em Android/navegador e configuração de produção não foram verificadas.
- Entrega parcial entre dispositivos e concorrência da deduplicação exigem investigação adicional.
- O limite diário da IA ignora erro de consulta e a gravação após envio imediato ignora erro de persistência. Esses caminhos ainda podem comprometer controle de repetição e rastreabilidade.
