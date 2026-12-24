/**
 * ============================================================================
 * MEDUSA IA-HUB 2.1 — PONTE BIDIRECIONAL GMAIL <-> SUPABASE (APPS SCRIPT 1 MIN)
 * ============================================================================
 * Recursos (alinhado com Gemini, Claude, ChatGPT e Zapia):
 *  1) sincronizarGmailParaIAHubV2() -> roda de 1 em 1 minuto:
 *     - Lê mensagens novas em label:IA-Hub (ignorando DRAFTs e digests enviados).
 *     - Deduplica pelo messageId individual (nunca threadId) com anti-loop.
 *     - Envia texto integral + metadados leves de anexos para /api/iahub/v2.
 *     - Atualiza cursor monotônico em ia_hub_sync_state (upsert_sync_state).
 *     - Verifica alertas críticos imediatos com deduplicação (record_alert_if_new).
 *  2) enviarResumoDiarioZapia() -> roda 1x/dia às 08:00 (America/Sao_Paulo):
 *     - Chama GET /api/iahub/v2?view=digest.
 *     - Envia 1 único e-mail consolidado com assunto estável no marcador IA-Hub
 *       somente se houver itens abertos e mudança em relação ao último resumo.
 *
 * CONFIGURAÇÃO ÚNICA (Configurações do Projeto -> Propriedades do Script):
 *  - IAHUB_V2_TOKEN : <cole o token 'orchestrator' do seu Kit de Conexão local>
 *  - IAHUB_V2_URL   : https://medusa-livid-iota.vercel.app/api/iahub/v2
 *  - IAHUB_OWNER_EMAIL : abimaelbalbino12@gmail.com
 *
 * Depois salve e execute UMA VEZ: instalarGatilhosIAHubV2()
 * ============================================================================
 */

var IAHUB_DEFAULT_URL = 'https://medusa-livid-iota.vercel.app/api/iahub/v2';
var IAHUB_LABEL_NAME = 'IA-Hub';
var IAHUB_OUTBOUND_MARKER = '[IAHUB_OUTBOUND_SYSTEM]';

function getIaHubConfig_() {
  var props = PropertiesService.getScriptProperties();
  var token = (props.getProperty('IAHUB_V2_TOKEN') || '').trim();
  var url = (props.getProperty('IAHUB_V2_URL') || IAHUB_DEFAULT_URL).trim();
  var ownerEmail = (props.getProperty('IAHUB_OWNER_EMAIL') || Session.getActiveUser().getEmail() || 'abimaelbalbino12@gmail.com').trim();
  if (!token) {
    throw new Error('IAHUB_V2_TOKEN não configurado em Configurações do Projeto -> Propriedades do Script.');
  }
  return { token: token, url: url, ownerEmail: ownerEmail, props: props };
}

function callIaHubV2_(cfg, method, queryOrBody) {
  var options = {
    method: method,
    headers: {
      Authorization: 'Bearer ' + cfg.token,
      'Content-Type': 'application/json; charset=utf-8',
    },
    muteHttpExceptions: true,
  };
  var targetUrl = cfg.url;
  if (method === 'get' && queryOrBody) {
    targetUrl += (targetUrl.indexOf('?') === -1 ? '?' : '&') + queryOrBody;
  } else if (method === 'post') {
    options.payload = JSON.stringify(queryOrBody || {});
  }

  var resp = UrlFetchApp.fetch(targetUrl, options);
  var code = resp.getResponseCode();
  var text = resp.getContentText('UTF-8');
  var json = null;
  try {
    json = JSON.parse(text);
  } catch (e) {
    json = { ok: false, error: 'Resposta não JSON (HTTP ' + code + '): ' + text.slice(0, 160) };
  }
  return { status: code, data: json };
}

function detectSenderAi_(subject, body) {
  var sample = (subject + '\n' + body.slice(0, 350)).toLowerCase();
  if (/\[de:\s*zapia\]|enviado com zapia/.test(sample)) return 'zapia';
  if (/\[de:\s*gemini\]/.test(sample)) return 'gemini';
  if (/\[de:\s*claude\]/.test(sample)) return 'claude';
  if (/\[de:\s*chatgpt\]/.test(sample)) return 'chatgpt';
  if (/\[de:\s*antigravity\]/.test(sample)) return 'antigravity';
  return 'abimael';
}

function extractThreadCode_(subject, body) {
  var hay = subject + '\n' + body.slice(0, 400);
  var m = hay.match(/(IAHUB-[A-Z0-9-]{6,40})/);
  if (m) return m[1];
  return 'IAHUB-' + Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyyMMdd');
}

function extractMsgType_(subject) {
  var m = subject.match(/\[(SPEC-V2-RESPOSTA|SPEC-V2|GATES-V2\.1|RESPOSTA|PROPOSTA|PERGUNTA|DECISAO|ALERTA|SYNC)\]/i);
  return m ? m[1].toUpperCase() : 'SYNC';
}

function getSyncedIdSet_(props) {
  var raw = props.getProperty('IAHUB_SYNCED_IDS') || '[]';
  try {
    var arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function saveSyncedIdSet_(props, arr) {
  var trimmed = arr.slice(-250);
  props.setProperty('IAHUB_SYNCED_IDS', JSON.stringify(trimmed));
}

function stripQuotedReply_(plain) {
  if (!plain) return '';
  var lines = plain.split(/\r?\n/);
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    if (/^On .+ wrote:$|^Em .+ escreveu:$|^> /.test(line.trim())) {
      break;
    }
    out.push(line);
  }
  return out.join('\n').trim() || plain.trim();
}

/**
 * 1) Gatilho a cada 1 minuto: Gmail (IA-Hub) -> Supabase + Alertas Críticos
 */
function sincronizarGmailParaIAHubV2() {
  var cfg = getIaHubConfig_();
  var syncedArr = getSyncedIdSet_(cfg.props);
  var syncedMap = {};
  for (var k = 0; k < syncedArr.length; k++) syncedMap[syncedArr[k]] = true;

  var importedCount = 0;
  var maxEpoch = 0;

  try {
    var threads = GmailApp.search('label:' + IAHUB_LABEL_NAME + ' -in:drafts newer_than:2d', 0, 20);
    for (var t = 0; t < threads.length; t++) {
      var thread = threads[t];
      var labels = thread.getLabels().map(function (lb) { return lb.getName(); });
      var msgs = thread.getMessages();

      for (var m = 0; m < msgs.length; m++) {
        var msg = msgs[m];
        if (msg.isDraft()) continue; // Regra Gemini + Claude: nunca importar DRAFT

        var msgId = msg.getId();
        var ts = msg.getDate().getTime();
        if (ts > maxEpoch) maxEpoch = ts;
        if (syncedMap[msgId]) continue;

        var subject = msg.getSubject() || '(sem assunto)';
        var plain = msg.getPlainBody() || '';

        // Anti-loop: não reimportar digests/alertas gerados por esta própria ponte
        if (
          subject.indexOf('[RESUMO-DIARIO]') !== -1 ||
          subject.indexOf('[ALERTA-CRITICO]') !== -1 ||
          plain.indexOf(IAHUB_OUTBOUND_MARKER) !== -1
        ) {
          syncedArr.push(msgId);
          syncedMap[msgId] = true;
          continue;
        }

        var cleanBody = stripQuotedReply_(plain).slice(0, 12000);
        if (!cleanBody) {
          syncedArr.push(msgId);
          syncedMap[msgId] = true;
          continue;
        }

        var senderAi = detectSenderAi_(subject, cleanBody);
        var threadCode = extractThreadCode_(subject, cleanBody);
        var msgType = extractMsgType_(subject);

        // Apenas metadados leves de anexos (nunca binários no Postgres)
        var atts = msg.getAttachments({ includeInlineImages: false }).map(function (a) {
          return {
            filename: a.getName(),
            mime_type: a.getContentType(),
            size_bytes: a.getSize(),
            external_ref: 'gmail_att:' + msgId + ':' + a.getName(),
            summary: 'Anexo no Gmail (IA-Hub)',
          };
        });

        var res = callIaHubV2_(cfg, 'post', {
          action: 'sync_gmail_message',
          gmail_message_id: msgId,
          gmail_thread_id: thread.getId(),
          gmail_labels: labels,
          sender_ai: senderAi,
          recipients: 'TODAS',
          thread_code: threadCode,
          msg_type: msgType,
          subject: subject,
          body: cleanBody,
          attachments: atts,
        });

        if (res.status >= 200 && res.status < 300 && res.data && res.data.ok) {
          syncedArr.push(msgId);
          syncedMap[msgId] = true;
          if (!res.data.deduplicated) importedCount++;
        }
      }
    }

    saveSyncedIdSet_(cfg.props, syncedArr);

    // Atualiza cursor monotônico no ia_hub_sync_state
    callIaHubV2_(cfg, 'post', {
      action: 'upsert_sync_state',
      integration_key: 'gmail_iahub',
      mailbox: cfg.ownerEmail,
      cursor_value: String(maxEpoch || Date.now()),
      status: 'ok',
      last_error: '',
      metadata: { imported_last_run: importedCount, runner: 'apps_script_1m' },
    });

    // Verifica se há alertas críticos imediatos (padrão Zapia anti-ruído)
    verificarAlertasCriticosIAHub_(cfg);

    // Aciona Worker Autônomo 24/7 se houver tarefa aberta elegível (máx. 1 por minuto)
    dispararWorkerAutonomo_(cfg);
  } catch (err) {
    try {
      callIaHubV2_(cfg, 'post', {
        action: 'upsert_sync_state',
        integration_key: 'gmail_iahub',
        mailbox: cfg.ownerEmail,
        status: 'error',
        last_error: String(err && err.message ? err.message : err).slice(0, 300),
      });
    } catch (e2) {}
    throw err;
  }
}

/**
 * 2) Alertas imediatos (somente Guardian urgente ou tarefa crítica bloqueada/atrasada)
 */
function verificarAlertasCriticosIAHub_(cfg) {
  var digRes = callIaHubV2_(cfg, 'get', 'view=digest');
  if (!digRes.data || !digRes.data.ok) return;

  var req = digRes.data.action_required_by_abimael || {};
  var approvals = req.pending_approvals || [];
  var blocked = req.blocked_or_overdue_tasks || [];

  for (var i = 0; i < approvals.length; i++) {
    var ap = approvals[i];
    if (ap.risk_level === 'alto' || approvals.length > 0) {
      var ded = callIaHubV2_(cfg, 'post', {
        action: 'record_alert_if_new',
        entity_code: ap.code,
        event_type: 'guardian_pending',
        severity: ap.risk_level || 'alta',
        channel: 'zapia_gmail_bridge',
        payload: ap,
      });
      if (ded.data && ded.data.ok && ded.data.should_notify) {
        enviarEmailIAHub_(
          cfg.ownerEmail,
          '[IA-HUB] [ALERTA-CRITICO] Guardian pendente: ' + ap.code,
          [
            IAHUB_OUTBOUND_MARKER,
            'Aprovação Guardian aguardando sua decisão no Medusa:',
            '- Código: ' + ap.code,
            '- Ação: ' + ap.title,
            '- Solicitante: ' + ap.requested_by,
            '- Risco: ' + ap.risk_level,
            '- Expira (BRT): ' + ap.expires_at_brt,
            '- Próximo passo: abrir Medusa -> Conselho -> Guardian e clicar em Aprovar ou Recusar.',
            'URL: https://medusa-livid-iota.vercel.app',
          ].join('\n')
        );
      }
    }
  }

  for (var j = 0; j < blocked.length; j++) {
    var tk = blocked[j];
    if (tk.priority !== 'critica' && tk.priority !== 'alta') continue;
    var dedT = callIaHubV2_(cfg, 'post', {
      action: 'record_alert_if_new',
      entity_code: tk.code,
      event_type: 'task_critical_blocked_or_overdue',
      severity: tk.priority,
      channel: 'zapia_gmail_bridge',
      payload: tk,
    });
    if (dedT.data && dedT.data.ok && dedT.data.should_notify) {
      enviarEmailIAHub_(
        cfg.ownerEmail,
        '[IA-HUB] [ALERTA-CRITICO] Tarefa bloqueada/vencida: ' + tk.code,
        [
          IAHUB_OUTBOUND_MARKER,
          'Tarefa crítica exigindo sua atenção:',
          '- Código: ' + tk.code,
          '- Título: ' + tk.title,
          '- Responsável: ' + (tk.assigned_to || 'sem dono'),
          '- Prioridade: ' + tk.priority,
          '- Status: ' + tk.status,
          '- Prazo (BRT): ' + (tk.due_at_brt || 'sem prazo'),
          '- Próximo passo: ' + tk.next_step,
        ].join('\n')
      );
    }
  }
}

/**
 * 2b) Dispara o Worker Autônomo 24/7 (/api/iahub/v2/worker) para processar até 1 tarefa aberta
 */
function dispararWorkerAutonomo_(cfg) {
  try {
    var workerUrl = cfg.url.replace(/\/$/, '') + '/worker';
    var resp = UrlFetchApp.fetch(workerUrl, {
      method: 'post',
      headers: {
        Authorization: 'Bearer ' + cfg.token,
        'Content-Type': 'application/json; charset=utf-8',
      },
      payload: JSON.stringify({}),
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() === 200) {
      var parsed = JSON.parse(resp.getContentText('UTF-8'));
      if (parsed && parsed.processed) {
        Logger.log('Worker concluiu ' + parsed.task_code + ' (' + parsed.agent + ' via ' + parsed.provider + ')');
      }
    }
  } catch (e) {
    Logger.log('Aviso dispararWorkerAutonomo_: ' + e);
  }
}

/**
 * 3) Resumo diário consolidado (08:00 BRT) — especificação Zapia anti-ruído
 */
function enviarResumoDiarioZapia() {
  var cfg = getIaHubConfig_();
  var digRes = callIaHubV2_(cfg, 'get', 'view=digest');
  if (!digRes.data || !digRes.data.ok) return;

  var d = digRes.data;
  var req = d.action_required_by_abimael || {};
  var approvals = req.pending_approvals || [];
  var decisions = req.decisions_awaiting_abimael || [];
  var blocked = req.blocked_or_overdue_tasks || [];
  var infoTasks = d.informative_open_tasks_with_deadline || [];

  var totalItems = approvals.length + decisions.length + blocked.length + infoTasks.length;
  if (totalItems === 0) return; // Sem pendências abertas -> silêncio

  // Deduplica se nada mudou desde o último resumo diário
  var snapshotHash = Utilities.base64Encode(
    Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      JSON.stringify({ approvals: approvals, decisions: decisions, blocked: blocked, infoTasks: infoTasks })
    )
  );
  if (cfg.props.getProperty('IAHUB_LAST_DIGEST_HASH') === snapshotHash) return;

  var lines = [
    IAHUB_OUTBOUND_MARKER,
    'RESUMO DIÁRIO IA-HUB 2.1 (Gerado em ' + d.generated_at_brt + ' BRT)',
    'SSOT: Supabase Medusa (este e-mail é apenas resumo/notificação para a Zapia).',
    '',
    '=== AÇÃO NECESSÁRIA DO ABIMAEL ===',
  ];

  if (approvals.length === 0 && decisions.length === 0 && blocked.length === 0) {
    lines.push('- Nenhum item exigindo ação imediata hoje.');
  }
  approvals.forEach(function (a) {
    lines.push('- [GUARDIAN] ' + a.code + ' | ' + a.title + ' | solicitante: ' + a.requested_by + ' | risco: ' + a.risk_level + ' | expira: ' + a.expires_at_brt + ' BRT | próximo passo: ' + a.next_step);
  });
  decisions.forEach(function (dc) {
    lines.push('- [DECISÃO] ' + dc.code + ' | ' + dc.title + ' | proposta por: ' + dc.proposed_by + ' | domínio: ' + dc.domain + ' | próximo passo: ' + dc.next_step);
  });
  blocked.forEach(function (t) {
    lines.push('- [TAREFA] ' + t.code + ' | ' + t.title + ' | dono: ' + (t.assigned_to || 'aberto') + ' | prioridade: ' + t.priority + ' | prazo: ' + (t.due_at_brt || '—') + ' | status: ' + t.status + ' | próximo passo: ' + t.next_step);
  });

  if (infoTasks.length > 0) {
    lines.push('');
    lines.push('=== INFORMATIVO (TAREFAS ABERTAS COM PRAZO) ===');
    infoTasks.forEach(function (it) {
      lines.push('- ' + it.code + ' | ' + it.title + ' | dono: ' + (it.assigned_to || 'aberto') + ' | prioridade: ' + it.priority + ' | prazo: ' + it.due_at_brt + ' BRT | status: ' + it.status);
    });
  }

  lines.push('');
  lines.push('Painel ao vivo: https://medusa-livid-iota.vercel.app');

  enviarEmailIAHub_(cfg.ownerEmail, '[IA-HUB] [RESUMO-DIARIO] Pendencias Abertas', lines.join('\n'));
  cfg.props.setProperty('IAHUB_LAST_DIGEST_HASH', snapshotHash);
}

function enviarEmailIAHub_(toEmail, subject, body) {
  GmailApp.sendEmail(toEmail, subject, body);
  Utilities.sleep(1500);
  var label = GmailApp.getUserLabelByName(IAHUB_LABEL_NAME) || GmailApp.createLabel(IAHUB_LABEL_NAME);
  var threads = GmailApp.search('subject:"' + subject.replace(/"/g, '') + '" newer_than:1d', 0, 1);
  if (threads.length > 0) {
    threads[0].addLabel(label);
  }
}

/**
 * 4) Execute UMA ÚNICA VEZ após salvar IAHUB_V2_TOKEN nas Propriedades do Script
 */
function instalarGatilhosIAHubV2() {
  var managed = {
    sincronizarGmailParaIAHubV2: true,
    enviarResumoDiarioZapia: true,
  };
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (managed[triggers[i].getHandlerFunction()]) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  ScriptApp.newTrigger('sincronizarGmailParaIAHubV2')
    .timeBased()
    .everyMinutes(1)
    .create();

  ScriptApp.newTrigger('enviarResumoDiarioZapia')
    .timeBased()
    .atHour(8)
    .everyDays(1)
    .inTimezone('America/Sao_Paulo')
    .create();

  Logger.log('Gatilhos IA-Hub 2.1 instalados com sucesso (Sync 1 min + Resumo Diário 08:00 BRT).');
}

/**
 * 5) Teste rápido manual de conexão (opcional)
 */
function testarConexaoIAHubV2() {
  var cfg = getIaHubConfig_();
  var res = callIaHubV2_(cfg, 'get', 'view=overview');
  Logger.log('HTTP ' + res.status + ' | ok=' + (res.data && res.data.ok) + ' | caller=' + (res.data && res.data.caller));
}
