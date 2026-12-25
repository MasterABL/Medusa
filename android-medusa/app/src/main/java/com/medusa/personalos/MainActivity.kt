package com.medusa.personalos

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.NotificationManagerCompat
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.medusa.personalos.capture.QuickCaptureActivity
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.health.HealthConnectSyncWorker
import com.medusa.personalos.network.MedusaApiClient
import com.medusa.personalos.update.AppUpdateInfo
import com.medusa.personalos.update.AppUpdateManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        HealthConnectSyncWorker.schedulePeriodic(applicationContext)

        setContent {
            MedusaAndroidHome(
                onOpenMedusaWeb = {
                    val customTabs = CustomTabsIntent.Builder().setShowTitle(false).build()
                    customTabs.launchUrl(this, Uri.parse(MedusaPrefs.getBaseUrl(this)))
                },
                onOpenNotificationAccess = {
                    startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                },
                onOpenDndAccess = {
                    startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                },
                onToggleDnd = { enabled -> FocusDndController.setDoNotDisturb(this, enabled) },
            )
        }
    }
}

@Composable
private fun StatusPill(active: Boolean, activeLabel: String = "Ativo", pendingLabel: String = "Pendente") {
    val bg = if (active) Color(0xFF1F3B33) else Color(0xFF33262A)
    val fg = if (active) Color(0xFF94DFC8) else Color(0xFFF0A8B0)
    Surface(color = bg, shape = RoundedCornerShape(999.dp)) {
        Text(
            text = if (active) "$activeLabel ✓" else pendingLabel,
            color = fg,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

@Composable
private fun MedusaAndroidHome(
    onOpenMedusaWeb: () -> Unit,
    onOpenNotificationAccess: () -> Unit,
    onOpenDndAccess: () -> Unit,
    onToggleDnd: (Boolean) -> Boolean,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()

    var tokenInput by remember { mutableStateOf(MedusaPrefs.getToken(context)) }
    var connectionOk by remember { mutableStateOf(false) }
    var connectionMessage by remember { mutableStateOf("Verificando conexão...") }
    var savingKey by remember { mutableStateOf(false) }

    var notifAllowed by remember { mutableStateOf(false) }
    var dndAllowed by remember { mutableStateOf(false) }
    var healthGrantedCount by remember { mutableIntStateOf(0) }

    var statusText by remember { mutableStateOf("Tudo pronto.") }
    var activePlace by remember { mutableStateOf(MedusaPrefs.getActivePlace(context)) }
    var availableUpdate by remember { mutableStateOf<AppUpdateInfo?>(null) }
    var downloadingUpdate by remember { mutableStateOf(false) }
    var downloadProgress by remember { mutableIntStateOf(0) }

    val installedVersion = remember { AppUpdateManager.getInstalledVersionName(context) }

    suspend fun refreshStatuses() {
        val enabledListeners = NotificationManagerCompat.getEnabledListenerPackages(context)
        notifAllowed = enabledListeners.contains(context.packageName)
        dndAllowed = FocusDndController.hasPermission(context)

        healthGrantedCount = try {
            if (HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE) {
                HealthConnectClient.getOrCreate(context).permissionController.getGrantedPermissions().size
            } else {
                0
            }
        } catch (_: Exception) {
            0
        }

        if (MedusaPrefs.getToken(context).isNotBlank()) {
            val (ok, msg) = withContext(Dispatchers.IO) { MedusaApiClient.pingConnection(context) }
            connectionOk = ok
            connectionMessage = msg
        } else {
            connectionOk = false
            connectionMessage = "Cole sua chave do Medusa Web abaixo."
        }
    }

    LaunchedEffect(Unit) {
        refreshStatuses()
        val found = withContext(Dispatchers.IO) { AppUpdateManager.checkForUpdate(context) }
        availableUpdate = found
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                scope.launch { refreshStatuses() }
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val healthPermissionLauncher = rememberLauncherForActivityResult(
        contract = PermissionController.createRequestPermissionResultContract(),
    ) { granted ->
        healthGrantedCount = granted.size
        statusText = if (granted.isNotEmpty()) {
            "Health Connect autorizado (${granted.size} dados liberados)!"
        } else {
            "Permissões do Health Connect não concedidas."
        }
    }

    val bg = Color(0xFF0F1412)
    val card = Color(0xFF17201C)
    val mint = Color(0xFF94DFC8)
    val sky = Color(0xFF9ACBF5)
    val lavender = Color(0xFFC6B7F5)
    val peach = Color(0xFFF2CFA0)
    val ink = Color(0xFF14221E)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bg)
            .statusBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text(
                    text = "Medusa OS",
                    color = mint,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = "Versão $installedVersion · Celular & Relógio",
                    color = Color(0xFF9FB0A8),
                    fontSize = 12.sp,
                )
            }
            StatusPill(active = connectionOk, activeLabel = "Conectado", pendingLabel = "Desconectado")
        }

        // Banner de atualização automática dentro do app
        availableUpdate?.let { upd ->
            Surface(color = Color(0xFF212C27), shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Nova atualização disponível: v${upd.versionName}",
                        color = peach,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                    )
                    Text(text = upd.notes, color = Color(0xFFD5E0DA), fontSize = 12.sp)
                    if (downloadingUpdate) {
                        LinearProgressIndicator(
                            progress = { downloadProgress / 100f },
                            modifier = Modifier.fillMaxWidth(),
                            color = mint,
                        )
                        Text("Baixando atualização... $downloadProgress%", color = mint, fontSize = 12.sp)
                    } else {
                        Button(
                            onClick = {
                                downloadingUpdate = true
                                downloadProgress = 0
                                scope.launch {
                                    val res = withContext(Dispatchers.IO) {
                                        AppUpdateManager.downloadAndPromptInstall(context, upd.downloadUrl) { pct ->
                                            downloadProgress = pct
                                        }
                                    }
                                    downloadingUpdate = false
                                    statusText = if (res.isSuccess) {
                                        "Instalador aberto — toque em Atualizar!"
                                    } else {
                                        "Erro ao baixar: ${res.exceptionOrNull()?.message}"
                                    }
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = peach, contentColor = ink),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Atualizar agora", fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = onOpenMedusaWeb,
                modifier = Modifier.weight(1f),
                colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
                shape = RoundedCornerShape(14.dp),
            ) {
                Text("Abrir Medusa", fontWeight = FontWeight.SemiBold)
            }
            Button(
                onClick = { context.startActivity(Intent(context, QuickCaptureActivity::class.java)) },
                modifier = Modifier.weight(1f),
                colors = ButtonDefaults.buttonColors(containerColor = lavender, contentColor = ink),
                shape = RoundedCornerShape(14.dp),
            ) {
                Text("Falar / Anotar", fontWeight = FontWeight.SemiBold)
            }
        }

        // Modo de Lugar (Casa · TOPPAN · Faculdade)
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Onde você está agora? ($activePlace)", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    listOf("Casa", "TOPPAN", "Faculdade").forEach { place ->
                        val selected = activePlace == place
                        Button(
                            onClick = {
                                activePlace = place
                                MedusaPrefs.saveActivePlace(context, place)
                                val enableFocus = place == "TOPPAN" || place == "Faculdade"
                                onToggleDnd(enableFocus)
                                statusText = if (enableFocus) {
                                    "Modo $place ativado · Não Perturbe ligado!"
                                } else {
                                    "Modo Casa ativado · Notificações liberadas."
                                }
                            },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (selected) mint else Color(0xFF24302B),
                                contentColor = if (selected) ink else Color(0xFFD5E0DA),
                            ),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(place, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
        }

        // 1. Pareamento com confirmação real do servidor
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("1. Conexão com o Medusa", color = Color.White, fontWeight = FontWeight.SemiBold)
                    StatusPill(active = connectionOk, activeLabel = "OK", pendingLabel = "Falta chave")
                }
                OutlinedTextField(
                    value = tokenInput,
                    onValueChange = { tokenInput = it },
                    label = { Text("Cole a chave medusa_and_...") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color(0xFFE0EAE5),
                        focusedBorderColor = mint,
                        unfocusedBorderColor = Color(0xFF33423C),
                        focusedLabelColor = mint,
                        unfocusedLabelColor = Color(0xFF8EA198),
                    ),
                    modifier = Modifier.fillMaxWidth(),
                )
                Text(
                    text = connectionMessage,
                    color = if (connectionOk) mint else Color(0xFFF0A8B0),
                    fontSize = 12.sp,
                )
                Button(
                    enabled = !savingKey,
                    onClick = {
                        savingKey = true
                        MedusaPrefs.saveToken(context, tokenInput)
                        scope.launch {
                            val (ok, msg) = withContext(Dispatchers.IO) { MedusaApiClient.pingConnection(context) }
                            connectionOk = ok
                            connectionMessage = msg
                            statusText = if (ok) "Chave validada e conectada com sucesso!" else msg
                            savingKey = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = lavender, contentColor = ink),
                ) {
                    Text(if (savingKey) "Testando..." else "Salvar e testar conexão")
                }
            }
        }

        // 2. Permissões com status ao vivo
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("2. Permissões do Celular", color = Color.White, fontWeight = FontWeight.SemiBold)

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Ler notificações seletivas", color = Color(0xFFDDE7E2), fontSize = 13.sp)
                    StatusPill(active = notifAllowed)
                }
                Button(
                    onClick = onOpenNotificationAccess,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = sky, contentColor = ink),
                ) {
                    Text(if (notifAllowed) "Gerenciar acesso a notificações" else "Liberar acesso a notificações")
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Não Perturbe (Modo Foco)", color = Color(0xFFDDE7E2), fontSize = 13.sp)
                    StatusPill(active = dndAllowed)
                }
                Button(
                    onClick = onOpenDndAccess,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = sky, contentColor = ink),
                ) {
                    Text(if (dndAllowed) "Não Perturbe já liberado" else "Liberar Não Perturbe")
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Relógio / Saúde (Health Connect)", color = Color(0xFFDDE7E2), fontSize = 13.sp)
                    StatusPill(active = healthGrantedCount > 0, activeLabel = "$healthGrantedCount dados")
                }
                Button(
                    onClick = { healthPermissionLauncher.launch(HealthConnectSyncWorker.REQUIRED_PERMISSIONS) },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
                ) {
                    Text(if (healthGrantedCount > 0) "Gerenciar Health Connect" else "Autorizar Health Connect")
                }
            }
        }

        // 3. Ações rápidas
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("3. Ações Rápidas", color = Color.White, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = {
                            scope.launch {
                                statusText = "Lendo passos, sono e calorias..."
                                statusText = withContext(Dispatchers.IO) { HealthConnectSyncWorker.syncHealthNow(context) }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
                    ) {
                        Text("Sync Saúde")
                    }
                    Button(
                        onClick = {
                            scope.launch {
                                statusText = "Checando comandos do PC..."
                                val applied = withContext(Dispatchers.IO) { FocusDndController.pollAndApplyPendingCommands(context) }
                                statusText = if (applied > 0) {
                                    "Pronto! $applied comando(s) do PC aplicado(s)!"
                                } else {
                                    "Nenhum comando pendente do PC agora."
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = lavender, contentColor = ink),
                    ) {
                        Text("Checar Foco")
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = {
                        statusText = if (onToggleDnd(true)) "Não Perturbe ligado!" else "Permissão de Não Perturbe pendente."
                    }) {
                        Text("Ligar Foco")
                    }
                    Button(onClick = {
                        statusText = if (onToggleDnd(false)) "Não Perturbe desligado!" else "Permissão de Não Perturbe pendente."
                    }) {
                        Text("Desligar Foco")
                    }
                }
                Button(
                    onClick = {
                        scope.launch {
                            statusText = "Procurando atualizações..."
                            val found = withContext(Dispatchers.IO) { AppUpdateManager.checkForUpdate(context) }
                            availableUpdate = found
                            statusText = if (found != null) {
                                "Atualização v${found.versionName} encontrada lá no topo!"
                            } else {
                                "Você já está na última versão (v$installedVersion)."
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF26332D), contentColor = mint),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Procurar atualização do app")
                }
            }
        }

        Surface(color = Color(0xFF13221D), shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
            Text(
                text = statusText,
                color = mint,
                fontSize = 13.sp,
                modifier = Modifier.padding(12.dp),
            )
        }
    }
}
