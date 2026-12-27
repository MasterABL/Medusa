# Notificações nativas no Android

O app Android conectado usa sua chave de pareamento para consultar `/api/android/notification-feed` no ciclo existente do WorkManager. A resposta inclui jobs vencidos desde o último cursor salvo, com título e corpo mascarados para a tela bloqueada. O aparelho mostra cada ID uma vez em um canal de notificações do app. O feed é paginado em lotes de 100, ordenados por horário e ID. O cursor preserva a precisão do horário do banco e avança após cada lote processado. Ao terminar, a consulta relê a última hora para captar jobs registrados tardiamente, enquanto os IDs vistos impedem novo aviso no app. Se houver mais de 2.000 avisos pendentes, o restante continua na próxima execução.

Para funcionar, o APK precisa ser atualizado, estar pareado ao Medusa e ter permissão de notificações do Android. O agendamento do WorkManager é periódico, com intervalo mínimo configurado de 15 minutos. O HyperOS pode atrasar a execução em segundo plano. Esta solução não garante chegada instantânea.

Se o Chrome no mesmo Xiaomi continuar inscrito para Web Push, o usuário pode receber dois avisos do mesmo evento, um do Chrome e outro do app. Desativar a inscrição do navegador evita a duplicação. O notebook pode continuar inscrito.

A entrega nativa real, a tela bloqueada e o comportamento de bateria precisam ser verificados no Xiaomi com o APK atualizado. O código e os testes locais não provam esse resultado.
