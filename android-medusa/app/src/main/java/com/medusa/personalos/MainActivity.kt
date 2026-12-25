package com.medusa.personalos

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.WindowManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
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
import androidx.compose.material3.Switch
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
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.medusa.personalos.capture.QuickCaptureActivity
import com.medusa.personalos.commute.VoiceBriefingSpeaker
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.finance.ExpenseActionReceiver
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.health.HealthConnectSyncWorker
import com.medusa.personalos.location.MedusaLocationHelper
import com.medusa.personalos.network.MedusaApiClient
import com.medusa.personalos.update.AppUpdateInfo
import com.medusa.personalos.update.AppUpdateManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : FragmentActivity() {
    private lateinit var speaker: VoiceBriefingSpeaker
    private var unlockedState = mutableStateOf(true)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        speaker = VoiceBriefingSpeaker(applicationContext)
        HealthConnectSyncWorker.schedulePeriodic(applicationContext)

        val biometricEnabled = MedusaPrefs.isBiometricLockEnabled(this)
        if (biometricEnabled) {
            window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
            unlockedState.value = false
            promptBiometricUnlock()
        }

        val autoSpeak = intent?.getBooleanExtra("auto_speak_briefing", false) == true

        setContent {
            val isUnlocked by unlockedState
            if (!isUnlocked) {
                BiometricLockScreen(onRetry = { promptBiometricUnlock() })
            } else {
                MedusaAndroidHome(
                    autoSpeakBriefing = autoSpeak,
                    onSpeakText = { text -> speaker.speak(text) },
                    onStopSpeech = { speaker.stop() },
                    onBiometricToggle = { enabled ->
                        MedusaPrefs.setBiometricLockEnabled(this, enabled)
                        if (enabled) {
                            window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
                        } else {
                            window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                        }
                    },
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

    private fun promptBiometricUnlock() {
        val canAuth = BiometricManager.from(this)
            .canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK or BiometricManager.Authenticators.DEVICE_CREDENTIAL)
        if (canAuth != BiometricManager.BIOMETRIC_SUCCESS) {
            unlockedState.value = true
            return
        }
        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(
            this,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    unlockedState.value = true
                }
            },
        )
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Medusa OS · Cofre Pessoal")
            .setSubtitle("Confirme sua digital para acessar seus dados.")
            .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK or BiometricManager.Authenticators.DEVICE_CREDENTIAL)
            .build()
        prompt.authenticate(info)
    }

    override fun onDestroy() {
        super.onDestroy()
        if (::speaker.isInitialized) speaker.shutdown()
    }
}

@Composable
private fun BiometricLockScreen(onRetry: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0F1412))
            .padding(28.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("Medusa OS · Cofre Bloqueado", color = Color(0xFF94DFC8), fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Text(
            "Use sua digital para proteger seus dados financeiros e pessoais.",
            color = Color(0xFFA7B8B0),
            fontSize = 13.sp,
            modifier = Modifier.padding(vertical = 12.dp),
        )
        Button(
            onClick = onRetry,
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF94DFC8), contentColor = Color(0xFF14221E)),
        ) {
            Text("Desbloquear com digital", fontWeight = FontWeight.SemiBold)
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
    autoSpeakBriefing: Boolean,
    onSpeakText: (String) -> Unit,
    onStopSpeech: () -> Unit,
    onBiometricToggle: (Boolean) -> Unit,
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
    var gpsAllowed by remember { mutableStateOf(false) }
    var healthGrantedCount by remember { mutableIntStateOf(0) }
    var biometricEnabled by remember { mutableStateOf(MedusaPrefs.isBiometricLockEnabled(context)) }

    var statusText by remember { mutableStateOf("Tudo pronto.") }
    var activePlace by remember { mutableStateOf(MedusaPrefs.getActivePlace(context)) }
    var currentWifi by remember { mutableStateOf<String?>(null) }
    var availableUpdate by remember { mutableStateOf<AppUpdateInfo?>(null) }
    var downloadingUpdate by remember { mutableStateOf(false) }
    var downloadProgress by remember { mutableIntStateOf(0) }

    val installedVersion = remember { AppUpdateManager.getInstalledVersionName(context) }

    suspend fun refreshStatuses() {
        val enabledListeners = NotificationManagerCompat.getEnabledListenerPackages(context)
        notifAllowed = enabledListeners.contains(context.packageName)
        dndAllowed = FocusDndController.hasPermission(context)
        gpsAllowed = MedusaLocationHelper.hasLocationPermission(context)
        currentWifi = MedusaLocationHelper.getCurrentWifiSsid(context)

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
        availableUpdate = withContext(Dispatchers.IO) { AppUpdateManager.checkForUpdate(context) }
        if (autoSpeakBriefing) {
            val text = withContext(Dispatchers.IO) { MedusaApiClient.fetchVoiceBriefing(context) }
            if (!text.isNullOrBlank()) {
                statusText = "Falando seu resumo do dia no fone..."
                onSpeakText(text)
            }
        }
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

    val locationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions(),
    ) { perms ->
        val ok = perms[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            perms[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        gpsAllowed = ok
        if (ok) {
            scope.launch {
                statusText = withContext(Dispatchers.IO) { MedusaLocationHelper.syncLocationAndWifiContext(context) }
            }
        } else {
            statusText = "Permissão de GPS recusada."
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
                Text("Medusa OS", color = mint, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                Text("Versão $installedVersion · Celular & Relógio", color = Color(0xFF9FB0A8), fontSize = 12.sp)
            }
            StatusPill(active = connectionOk, activeLabel = "Conectado", pendingLabel = "Desconectado")
        }

        // Banner de atualização automática dentro do app
        availableUpdate?.let { upd ->
            Surface(color = Color(0xFF212C27), shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Nova atualização: v${upd.versionName}", color = peach, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    Text(text = upd.notes, color = Color(0xFFD5E0DA), fontSize = 12.sp)
                    if (downloadingUpdate) {
                        LinearProgressIndicator(progress = { downloadProgress / 100f }, modifier = Modifier.fillMaxWidth(), color = mint)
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
                                    statusText = if (res.isSuccess) "Instalador aberto — toque em Atualizar!" else "Erro: ${res.exceptionOrNull()?.message}"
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

        // Atalhos principais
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

        // Modo Ônibus (Resumo Falado) + GPS para Google Maps
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Modo Ônibus & Localização (Maps)", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(
                        onClick = {
                            scope.launch {
                                statusText = "Buscando resumo do seu dia..."
                                val text = withContext(Dispatchers.IO) { MedusaApiClient.fetchVoiceBriefing(context) }
                                if (!text.isNullOrBlank()) {
                                    statusText = "Falando resumo no fone/áudio..."
                                    onSpeakText(text)
                                } else {
                                    statusText = "Conecte sua chave para ouvir o resumo."
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = sky, contentColor = ink),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Ouvir dia", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                    Button(
                        onClick = {
                            if (!gpsAllowed) {
                                locationPermissionLauncher.launch(
                                    arrayOf(
                                        Manifest.permission.ACCESS_FINE_LOCATION,
                                        Manifest.permission.ACCESS_COARSE_LOCATION,
                                    ),
                                )
                            } else {
                                scope.launch {
                                    statusText = "Enviando GPS pro Maps..."
                                    statusText = withContext(Dispatchers.IO) {
                                        MedusaLocationHelper.syncLocationAndWifiContext(context)
                                    }
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(if (gpsAllowed) "Enviar GPS" else "Liberar GPS", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
                Button(
                    onClick = { onStopSpeech(); statusText = "Áudio pausado." },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF24302B), contentColor = Color(0xFFD5E0DA)),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("Parar áudio", fontSize = 11.sp)
                }
            }
        }

        // Onde você está + Wi-Fi como contexto
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "Onde você está? ($activePlace${if (!currentWifi.isNullOrBlank()) " · Wi-Fi: $currentWifi" else ""})",
                    color = Color.White,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 13.sp,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    listOf("Casa", "TOPPAN", "Faculdade").forEach { place ->
                        val selected = activePlace == place
                        Button(
                            onClick = {
                                activePlace = place
                                MedusaPrefs.saveActivePlace(context, place)
                                currentWifi?.let { MedusaPrefs.bindWifiToPlace(context, it, place) }
                                val enableFocus = place == "TOPPAN" || place == "Faculdade"
                                onToggleDnd(enableFocus)
                                statusText = "Modo $place ativo${if (!currentWifi.isNullOrBlank()) " (salvo no Wi-Fi $currentWifi)" else ""}."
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

        // Cofre com Impressão Digital
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Cofre com Impressão Digital", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    Text("Pede sua digital ao abrir e esconde a prévia do app.", color = Color(0xFF9FB0A8), fontSize = 11.sp)
                }
                Switch(
                    checked = biometricEnabled,
                    onCheckedChange = {
                        biometricEnabled = it
                        onBiometricToggle(it)
                        statusText = if (it) "Cofre biométrico ativado!" else "Cofre biométrico desligado."
                    },
                )
            }
        }

        // 1. Conexão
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
                Text(text = connectionMessage, color = if (connectionOk) mint else Color(0xFFF0A8B0), fontSize = 12.sp)
                Button(
                    enabled = !savingKey,
                    onClick = {
                        savingKey = true
                        MedusaPrefs.saveToken(context, tokenInput)
                        scope.launch {
                            val (ok, msg) = withContext(Dispatchers.IO) { MedusaApiClient.pingConnection(context) }
                            connectionOk = ok
                            connectionMessage = msg
                            statusText = if (ok) "Chave validada e conectada!" else msg
                            savingKey = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = lavender, contentColor = ink),
                ) {
                    Text(if (savingKey) "Testando..." else "Salvar e testar conexão")
                }
            }
        }

        // 2. Permissões
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("2. Permissões do Celular", color = Color.White, fontWeight = FontWeight.SemiBold)

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Notificações (Quanto Me Sobra)", color = Color(0xFFDDE7E2), fontSize = 13.sp)
                    StatusPill(active = notifAllowed)
                }
                Button(onClick = onOpenNotificationAccess, modifier = Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = sky, contentColor = ink)) {
                    Text(if (notifAllowed) "Gerenciar notificações" else "Liberar acesso a notificações")
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Não Perturbe (Modo Foco)", color = Color(0xFFDDE7E2), fontSize = 13.sp)
                    StatusPill(active = dndAllowed)
                }
                Button(onClick = onOpenDndAccess, modifier = Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = sky, contentColor = ink)) {
                    Text(if (dndAllowed) "Não Perturbe já liberado" else "Liberar Não Perturbe")
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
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

        // 3. Ações & Testes
        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("3. Ações & Testes", color = Color.White, fontWeight = FontWeight.SemiBold)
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
                                statusText = "Simulando compra de R$ 15,00 (Nubank)..."
                                val res = withContext(Dispatchers.IO) {
                                    MedusaApiClient.detectExpense(context, "Nubank", "Teste Almoço", 15.0)
                                }
                                if (res != null && res.first.isNotBlank()) {
                                    ExpenseActionReceiver.showQuantoSobraNotification(context, res.first, res.second, res.third)
                                    statusText = "Notificação 'Quanto Me Sobra' disparada (olhe no celular e no relógio)!"
                                } else {
                                    statusText = "Não foi possível simular agora. Verifique sua chave."
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = peach, contentColor = ink),
                    ) {
                        Text("Testar Compra")
                    }
                }
                Button(
                    onClick = {
                        scope.launch {
                            statusText = "Procurando atualizações..."
                            val found = withContext(Dispatchers.IO) { AppUpdateManager.checkForUpdate(context) }
                            availableUpdate = found
                            statusText = if (found != null) "Atualização v${found.versionName} pronta lá no topo!" else "Você já está na última versão (v$installedVersion)."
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
            Text(text = statusText, color = mint, fontSize = 13.sp, modifier = Modifier.padding(12.dp))
        }
    }
}
