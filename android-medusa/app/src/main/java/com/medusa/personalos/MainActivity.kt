package com.medusa.personalos

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DoNotDisturbOn
import androidx.compose.material.icons.rounded.Fingerprint
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.HourglassTop
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material.icons.rounded.SystemUpdate
import androidx.compose.material.icons.rounded.Watch
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.medusa.personalos.audio.MedusaSoundFx
import com.medusa.personalos.capture.QuickCaptureActivity
import com.medusa.personalos.commute.VoiceBriefingSpeaker
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.finance.ExpenseActionReceiver
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.health.HealthConnectSyncWorker
import com.medusa.personalos.location.MedusaLocationHelper
import com.medusa.personalos.network.MedusaApiClient
import com.medusa.personalos.network.PendingExpenseUi
import com.medusa.personalos.ui.MedusaWebAppView
import com.medusa.personalos.update.AppUpdateInfo
import com.medusa.personalos.update.AppUpdateManager
import com.medusa.personalos.usage.ScreenTimeGuardian
import com.medusa.personalos.usage.TrackedAppUsage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.NumberFormat
import java.time.LocalTime
import java.util.Locale

// Paleta Pastel Oficial do Medusa (ABIMAEL_PREFERENCES.md)
private val BgDeep = Color(0xFF0C1210)
private val CardSurface = Color(0xFF141D1A)
private val CardElevated = Color(0xFF1A2622)
private val BorderSoft = Color(0xFF24342F)
private val PastelMint = Color(0xFF94DFC8)
private val PastelSky = Color(0xFF9ACBF5)
private val PastelLavender = Color(0xFFC6B7F5)
private val PastelPeach = Color(0xFFF2CFA0)
private val PastelBlush = Color(0xFFF0A8B0)
private val TextMain = Color(0xFFF0F6F3)
private val TextMuted = Color(0xFF8EA199)
private val InkDark = Color(0xFF101D19)

private enum class MedusaTab(val label: String, val icon: ImageVector) {
    HOME("Início", Icons.Rounded.Home),
    RADAR("Radar", Icons.Rounded.ReceiptLong),
    SETTINGS("Ajustes", Icons.Rounded.Settings),
}

class MainActivity : FragmentActivity() {
    private lateinit var speaker: VoiceBriefingSpeaker
    private var unlockedState = mutableStateOf(true)
    private var activeWebView: WebView? = null
    private var pendingFilePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermissionRequest: PermissionRequest? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        val callback = pendingFilePathCallback
        pendingFilePathCallback = null
        if (callback == null) return@registerForActivityResult

        val uris: Array<Uri>? = try {
            if (result.resultCode == Activity.RESULT_OK) {
                val data = result.data
                val clip = data?.clipData
                when {
                    clip != null && clip.itemCount > 0 -> {
                        Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
                    }
                    data?.data != null -> arrayOf(data.data!!)
                    else -> WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
                }
            } else {
                null
            }
        } catch (_: Exception) {
            null
        }
        try {
            callback.onReceiveValue(uris)
        } catch (_: Exception) {
        }
    }

    private val micPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        val request = pendingWebPermissionRequest
        pendingWebPermissionRequest = null
        if (request == null) return@registerForActivityResult
        try {
            if (granted) {
                request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
            } else {
                request.deny()
            }
        } catch (_: Exception) {
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        speaker = VoiceBriefingSpeaker(applicationContext)
        HealthConnectSyncWorker.schedulePeriodic(applicationContext)

        if (MedusaPrefs.isBiometricLockEnabled(this)) {
            window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
            unlockedState.value = false
            promptBiometricUnlock()
        }

        val autoSpeak = intent?.getBooleanExtra("auto_speak_briefing", false) == true
        val initialTab = if (intent?.getStringExtra("open_tab") == "radar") MedusaTab.RADAR else MedusaTab.HOME
        val enableFocusNow = intent?.getBooleanExtra("enable_focus_now", false) == true
        val startInSensors = autoSpeak || enableFocusNow || initialTab == MedusaTab.RADAR

        setContent {
            val isUnlocked by unlockedState
            if (!isUnlocked) {
                BiometricLockScreen(onRetry = { promptBiometricUnlock() })
            } else {
                MedusaAppShell(
                    speaker = speaker,
                    autoSpeakBriefing = autoSpeak,
                    initialTab = initialTab,
                    enableFocusNow = enableFocusNow,
                    startInSensors = startInSensors,
                    onWebViewReady = { webView -> activeWebView = webView },
                    onWebViewDisposed = { activeWebView = null },
                    onGoBackWebView = {
                        val wv = activeWebView
                        if (wv != null && wv.canGoBack()) {
                            wv.goBack()
                        }
                    },
                    onShowFileChooser = { callback, params ->
                        launchFileChooser(callback, params)
                    },
                    onPermissionRequest = { request ->
                        handleWebPermissionRequest(request)
                    },
                    onPermissionRequestCanceled = { request ->
                        if (pendingWebPermissionRequest === request) {
                            pendingWebPermissionRequest = null
                        }
                    },
                    onBiometricToggle = { enabled ->
                        MedusaPrefs.setBiometricLockEnabled(this, enabled)
                        if (enabled) {
                            window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
                        } else {
                            window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                        }
                    },
                    onOpenNotificationAccess = {
                        startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                    },
                    onOpenDndAccess = {
                        startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                    },
                    onOpenUsageAccess = {
                        startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
                    },
                    onOpenAccessibilityShield = {
                        // Abre o Bem-Estar Digital nativo do Android/Xiaomi (bloqueia TikTok/Insta sem usar Acessibilidade e sem conflitar com bancos!)
                        val wellbeing = packageManager.getLaunchIntentForPackage("com.google.android.apps.wellbeing")
                        if (wellbeing != null) {
                            startActivity(wellbeing)
                        } else {
                            startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
                        }
                    },
                    onOpenXiaomiAutostart = {
                        val xiaomiIntent = Intent().apply {
                            setClassName(
                                "com.miui.securitycenter",
                                "com.miui.permcenter.autostart.AutoStartManagementActivity",
                            )
                        }
                        try {
                            startActivity(xiaomiIntent)
                        } catch (_: Exception) {
                            startActivity(
                                Intent(
                                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                                    Uri.parse("package:$packageName"),
                                ),
                            )
                        }
                    },
                    onOpenBatterySettings = {
                        try {
                            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                        } catch (_: Exception) {
                            startActivity(
                                Intent(
                                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                                    Uri.parse("package:$packageName"),
                                ),
                            )
                        }
                    },
                )
            }
        }
    }

    private fun launchFileChooser(
        filePathCallback: ValueCallback<Array<Uri>>,
        fileChooserParams: WebChromeClient.FileChooserParams?,
    ): Boolean {
        // Sempre limpa qualquer callback anterior pendente para nunca travar uploads futuros
        try {
            pendingFilePathCallback?.onReceiveValue(null)
        } catch (_: Exception) {
        }
        pendingFilePathCallback = filePathCallback

        return try {
            val allowMultiple = fileChooserParams?.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE
            val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, allowMultiple)
            }
            fileChooserLauncher.launch(Intent.createChooser(intent, "Escolher arquivo para o Medusa"))
            true
        } catch (_: Exception) {
            pendingFilePathCallback?.onReceiveValue(null)
            pendingFilePathCallback = null
            false
        }
    }

    private fun handleWebPermissionRequest(request: PermissionRequest) {
        runOnUiThread {
            val wantsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
            if (!wantsAudio) {
                try {
                    request.deny()
                } catch (_: Exception) {
                }
                return@runOnUiThread
            }

            val hasMic = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.RECORD_AUDIO,
            ) == PackageManager.PERMISSION_GRANTED

            if (hasMic) {
                try {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } catch (_: Exception) {
                }
            } else {
                try {
                    pendingWebPermissionRequest?.deny()
                } catch (_: Exception) {
                }
                pendingWebPermissionRequest = request
                micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
            }
        }
    }

    override fun onResume() {
        super.onResume()
        activeWebView?.onResume()
    }

    override fun onPause() {
        try {
            CookieManager.getInstance().flush()
        } catch (_: Exception) {
        }
        activeWebView?.onPause()
        super.onPause()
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
            .setSubtitle("Confirme sua digital para acessar.")
            .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK or BiometricManager.Authenticators.DEVICE_CREDENTIAL)
            .build()
        prompt.authenticate(info)
    }

    override fun onDestroy() {
        try {
            pendingFilePathCallback?.onReceiveValue(null)
        } catch (_: Exception) {
        }
        pendingFilePathCallback = null
        try {
            pendingWebPermissionRequest?.deny()
        } catch (_: Exception) {
        }
        pendingWebPermissionRequest = null
        activeWebView?.destroy()
        activeWebView = null
        super.onDestroy()
        if (::speaker.isInitialized) speaker.shutdown()
    }
}

@Composable
private fun BiometricLockScreen(onRetry: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgDeep)
            .padding(32.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Surface(
            color = CardElevated,
            shape = CircleShape,
            border = BorderStroke(1.dp, PastelMint.copy(alpha = 0.35f)),
            modifier = Modifier.size(72.dp),
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(Icons.Rounded.Fingerprint, contentDescription = null, tint = PastelMint, modifier = Modifier.size(36.dp))
            }
        }
        Spacer(Modifier.height(20.dp))
        Text("Medusa OS", color = TextMain, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        Text(
            "Cofre protegido pela sua digital",
            color = TextMuted,
            fontSize = 13.sp,
            modifier = Modifier.padding(top = 6.dp, bottom = 24.dp),
        )
        Button(
            onClick = onRetry,
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(containerColor = PastelMint, contentColor = InkDark),
        ) {
            Text("Desbloquear agora", fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp))
        }
    }
}

@Composable
private fun MedusaAppShell(
    speaker: VoiceBriefingSpeaker,
    autoSpeakBriefing: Boolean,
    initialTab: MedusaTab,
    enableFocusNow: Boolean,
    startInSensors: Boolean,
    onWebViewReady: (WebView) -> Unit,
    onWebViewDisposed: () -> Unit,
    onGoBackWebView: () -> Unit,
    onShowFileChooser: (ValueCallback<Array<Uri>>, WebChromeClient.FileChooserParams?) -> Boolean,
    onPermissionRequest: (PermissionRequest) -> Unit,
    onPermissionRequestCanceled: (PermissionRequest) -> Unit,
    onBiometricToggle: (Boolean) -> Unit,
    onOpenNotificationAccess: () -> Unit,
    onOpenDndAccess: () -> Unit,
    onOpenUsageAccess: () -> Unit,
    onOpenAccessibilityShield: () -> Unit,
    onOpenXiaomiAutostart: () -> Unit,
    onOpenBatterySettings: () -> Unit,
) {
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()

    val baseUrl = remember { MedusaPrefs.getBaseUrl(context) }
    var showSensorsPanel by remember { mutableStateOf(startInSensors) }
    var webCanGoBack by remember { mutableStateOf(false) }

    BackHandler(enabled = showSensorsPanel || webCanGoBack) {
        if (showSensorsPanel) {
            showSensorsPanel = false
        } else if (webCanGoBack) {
            onGoBackWebView()
        }
    }

    var activeTab by remember { mutableStateOf(initialTab) }
    var tokenInput by remember { mutableStateOf(MedusaPrefs.getToken(context)) }
    var connectionOk by remember { mutableStateOf(false) }
    var connectionMessage by remember { mutableStateOf("Conectando...") }
    var savingKey by remember { mutableStateOf(false) }

    var postNotifAllowed by remember {
        mutableStateOf(
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED,
        )
    }
    var notifListenerAllowed by remember { mutableStateOf(false) }
    var dndAllowed by remember { mutableStateOf(false) }
    var dndActive by remember { mutableStateOf(false) }
    var gpsAllowed by remember { mutableStateOf(false) }
    var usageAccessAllowed by remember { mutableStateOf(false) }
    var shieldServiceEnabled by remember { mutableStateOf(false) }
    var healthGrantedCount by remember { mutableIntStateOf(0) }
    var healthFullReady by remember { mutableStateOf(false) }
    var socialLimitMin by remember { mutableIntStateOf(MedusaPrefs.getSocialLimitMinutes(context)) }
    var socialUsage by remember { mutableStateOf<List<TrackedAppUsage>>(emptyList()) }

    var biometricEnabled by remember { mutableStateOf(MedusaPrefs.isBiometricLockEnabled(context)) }
    var soundsEnabled by remember { mutableStateOf(MedusaPrefs.isSoundsEnabled(context)) }

    val initialCache = remember { MedusaPrefs.getDailyHealthCache(context) }
    var stepsCount by remember { mutableIntStateOf(initialCache.steps) }
    var kcalCount by remember { mutableIntStateOf(initialCache.kcal) }
    var sleepMinutes by remember { mutableIntStateOf(initialCache.sleepMinutes) }
    var restingHr by remember { mutableIntStateOf(initialCache.restingHeartRate ?: 0) }

    var activePlace by remember { mutableStateOf(MedusaPrefs.getActivePlace(context)) }
    var currentWifi by remember { mutableStateOf<String?>(null) }
    var isSpeaking by remember { mutableStateOf(false) }
    var statusBanner by remember { mutableStateOf<String?>(null) }

    var pendingExpenses by remember { mutableStateOf<List<PendingExpenseUi>>(emptyList()) }
    var availableUpdate by remember { mutableStateOf<AppUpdateInfo?>(null) }
    var downloadingUpdate by remember { mutableStateOf(false) }
    var downloadProgress by remember { mutableIntStateOf(0) }

    val installedVersion = remember { AppUpdateManager.getInstalledVersionName(context) }

    val postNotifLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        postNotifAllowed = granted
        statusBanner = if (granted) "Notificações na tela liberadas!" else "Sem permissão de notificação — alertas ficam só na aba Radar."
    }

    val healthPermissionLauncher = rememberLauncherForActivityResult(
        contract = PermissionController.createRequestPermissionResultContract(),
    ) { granted ->
        healthGrantedCount = granted.size
        val bgOk = granted.contains(HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND)
        healthFullReady = granted.containsAll(HealthConnectSyncWorker.BASE_HEALTH_PERMISSIONS) && bgOk
        if (granted.isNotEmpty()) {
            MedusaSoundFx.playConfirm(context)
            statusBanner = if (bgOk) {
                "Relógio conectado com sincronização em 2º plano ativa!"
            } else {
                "Relógio conectado (${granted.size} métricas)!"
            }
            scope.launch {
                withContext(Dispatchers.IO) { HealthConnectSyncWorker.syncHealthNow(context) }
                val c = MedusaPrefs.getDailyHealthCache(context)
                stepsCount = c.steps
                kcalCount = c.kcal
                sleepMinutes = c.sleepMinutes
                restingHr = c.restingHeartRate ?: 0
            }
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
                statusBanner = "Enviando GPS exato pro Maps..."
                statusBanner = withContext(Dispatchers.IO) {
                    MedusaLocationHelper.syncLocationAndWifiContext(context, forceActiveGps = true)
                }
                MedusaSoundFx.playConfirm(context)
            }
        }
    }

    suspend fun refreshAll() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            postNotifAllowed = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        }
        notifListenerAllowed = NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)
        dndAllowed = FocusDndController.hasPermission(context)
        dndActive = FocusDndController.isDoNotDisturbActive(context)
        gpsAllowed = MedusaLocationHelper.hasLocationPermission(context)
        usageAccessAllowed = ScreenTimeGuardian.hasUsageAccess(context)
        shieldServiceEnabled = usageAccessAllowed
        socialLimitMin = MedusaPrefs.getSocialLimitMinutes(context)
        socialUsage = withContext(Dispatchers.IO) { ScreenTimeGuardian.checkAndNotifyIfLimitReached(context) }
        currentWifi = MedusaLocationHelper.getCurrentWifiSsid(context)

        val hcCache = MedusaPrefs.getDailyHealthCache(context)
        stepsCount = hcCache.steps
        kcalCount = hcCache.kcal
        sleepMinutes = hcCache.sleepMinutes
        restingHr = hcCache.restingHeartRate ?: 0

        try {
            if (HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE) {
                val hcClient = HealthConnectClient.getOrCreate(context)
                val grantedSet = hcClient.permissionController.getGrantedPermissions()
                healthGrantedCount = grantedSet.size
                val bgSupported = HealthConnectSyncWorker.isBackgroundReadSupported(hcClient)
                val bgOk = !bgSupported || grantedSet.contains(HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND)
                val baseOk = grantedSet.containsAll(HealthConnectSyncWorker.BASE_HEALTH_PERMISSIONS)
                healthFullReady = baseOk && bgOk
            } else {
                healthGrantedCount = 0
                healthFullReady = false
            }
        } catch (_: Exception) {
            healthGrantedCount = 0
            healthFullReady = false
        }

        if (MedusaPrefs.getToken(context).isNotBlank()) {
            val (ok, msg) = withContext(Dispatchers.IO) { MedusaApiClient.pingConnection(context) }
            connectionOk = ok
            connectionMessage = msg
            if (ok) {
                withContext(Dispatchers.IO) { FocusDndController.pollAndApplyPendingCommands(context) }
                dndActive = FocusDndController.isDoNotDisturbActive(context)
                pendingExpenses = withContext(Dispatchers.IO) { MedusaApiClient.fetchPendingExpenses(context) }
            }
        } else {
            connectionOk = false
            connectionMessage = "Cole sua chave na aba Ajustes"
        }
    }

    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !postNotifAllowed) {
            postNotifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        refreshAll()
        availableUpdate = withContext(Dispatchers.IO) { AppUpdateManager.checkForUpdate(context) }
        if (enableFocusNow) {
            if (FocusDndController.setDoNotDisturb(context, true)) {
                dndActive = true
                MedusaSoundFx.playFocusToggle(context, true)
                statusBanner = "Modo Foco ativado pelo Guardião de Tela!"
            }
        }
        if (autoSpeakBriefing) {
            speaker.playNeuralBriefing(scope) { playing, msg ->
                isSpeaking = playing
                statusBanner = msg
            }
        }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                scope.launch { refreshAll() }
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val pendingCount = pendingExpenses.count { it.status == "pending" }

    Box(modifier = Modifier.fillMaxSize().background(BgDeep)) {
        // Tela Principal: Site Completo do Medusa em Tela Cheia (sempre vivo para não recarregar ao abrir Sensores)
        MedusaWebAppView(
            baseUrl = baseUrl,
            onWebViewReady = onWebViewReady,
            onWebViewDisposed = onWebViewDisposed,
            onCanGoBackChanged = { webCanGoBack = it },
            onFileChooserRequest = onShowFileChooser,
            onWebPermissionRequest = onPermissionRequest,
            onWebPermissionCanceled = onPermissionRequestCanceled,
            onOpenSensors = {
                MedusaSoundFx.playTap(context)
                showSensorsPanel = true
            },
            sensorsBadgeCount = pendingCount,
            hasUpdateAvailable = availableUpdate != null,
        )

        // Overlay alternável: Painel completo de Sensores & Xiaomi (100% dos recursos nativos preservados)
        AnimatedVisibility(
            visible = showSensorsPanel,
            enter = fadeIn(tween(180)) + slideInVertically(tween(220, easing = FastOutSlowInEasing)) { it / 16 },
            exit = fadeOut(tween(160)),
            modifier = Modifier.fillMaxSize(),
        ) {
            Scaffold(
                containerColor = BgDeep,
                bottomBar = {
                    MedusaBottomBar(
                        activeTab = activeTab,
                        pendingBadge = pendingCount,
                        onSelect = { tab ->
                            if (tab != activeTab) {
                                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                MedusaSoundFx.playTap(context)
                                activeTab = tab
                                if (tab == MedusaTab.RADAR) {
                                    scope.launch {
                                        pendingExpenses = withContext(Dispatchers.IO) { MedusaApiClient.fetchPendingExpenses(context) }
                                    }
                                }
                            }
                        },
                    )
                },
            ) { innerPadding ->
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(BgDeep)
                        .statusBarsPadding()
                        .padding(innerPadding),
                ) {
                    // Botão claro no topo para voltar direto ao site completo do Medusa
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 20.dp, end = 20.dp, top = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Surface(
                            color = PastelMint.copy(alpha = 0.14f),
                            shape = CircleShape,
                            border = BorderStroke(1.dp, PastelMint.copy(alpha = 0.35f)),
                            modifier = Modifier
                                .clip(CircleShape)
                                .clickable {
                                    MedusaSoundFx.playTap(context)
                                    showSensorsPanel = false
                                },
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                                    contentDescription = "Voltar para o Medusa",
                                    tint = PastelMint,
                                    modifier = Modifier.size(16.dp),
                                )
                                Text(
                                    text = "Voltar para o Medusa",
                                    color = PastelMint,
                                    fontSize = 12.5.sp,
                                    fontWeight = FontWeight.SemiBold,
                                )
                            }
                        }

                        Text(
                            text = "Sensores & Xiaomi",
                            color = TextMuted,
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.Medium,
                        )
                    }

                    // Cabeçalho vivo minimalista
                    MedusaTopHeader(
                        connectionOk = connectionOk,
                        dndActive = dndActive,
                        installedVersion = installedVersion,
                    )

            // Toast suave animado
            AnimatedVisibility(
                visible = !statusBanner.isNullOrBlank(),
                enter = fadeIn(tween(220)) + slideInVertically { -16 },
                exit = fadeOut(tween(180)),
            ) {
                Surface(
                    color = CardElevated,
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, PastelMint.copy(alpha = 0.30f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 4.dp)
                        .clickable { statusBanner = null },
                ) {
                    Text(
                        text = statusBanner.orEmpty(),
                        color = PastelMint,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                    )
                }
            }

            // Banner de atualização automática
            AnimatedVisibility(visible = availableUpdate != null) {
                availableUpdate?.let { upd ->
                    Surface(
                        color = Color(0xFF231F18),
                        shape = RoundedCornerShape(18.dp),
                        border = BorderStroke(1.dp, PastelPeach.copy(alpha = 0.45f)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp, vertical = 6.dp),
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Icon(Icons.Rounded.SystemUpdate, contentDescription = null, tint = PastelPeach, modifier = Modifier.size(18.dp))
                                Text("Atualização v${upd.versionName} pronta", color = PastelPeach, fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                            }
                            Text(upd.notes, color = Color(0xFFD9DFDC), fontSize = 12.sp, lineHeight = 16.sp)
                            if (downloadingUpdate) {
                                LinearProgressIndicator(
                                    progress = { downloadProgress / 100f },
                                    modifier = Modifier.fillMaxWidth().clip(CircleShape),
                                    color = PastelMint,
                                    trackColor = BorderSoft,
                                )
                                Text("Baixando... $downloadProgress%", color = PastelMint, fontSize = 11.5.sp)
                            } else {
                                Button(
                                    onClick = {
                                        MedusaSoundFx.playTap(context)
                                        downloadingUpdate = true
                                        downloadProgress = 0
                                        scope.launch {
                                            val res = withContext(Dispatchers.IO) {
                                                AppUpdateManager.downloadAndPromptInstall(context, upd.downloadUrl) { pct ->
                                                    downloadProgress = pct
                                                }
                                            }
                                            downloadingUpdate = false
                                            statusBanner = if (res.isSuccess) "Toque em Atualizar na tela do Android!" else "Erro: ${res.exceptionOrNull()?.message}"
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = PastelPeach, contentColor = InkDark),
                                    shape = RoundedCornerShape(12.dp),
                                ) {
                                    Text("Atualizar agora", fontWeight = FontWeight.SemiBold)
                                }
                            }
                        }
                    }
                }
            }

            // Conteúdo das 3 abas com transição suave
            AnimatedContent(
                targetState = activeTab,
                transitionSpec = {
                    (fadeIn(tween(220)) + slideInVertically(tween(240, easing = FastOutSlowInEasing)) { 24 })
                        .togetherWith(fadeOut(tween(150)))
                },
                label = "medusa_tabs",
                modifier = Modifier.weight(1f),
            ) { tab ->
                when (tab) {
                    MedusaTab.HOME -> HomeTabContent(
                        steps = stepsCount,
                        kcal = kcalCount,
                        sleepMin = sleepMinutes,
                        restingHr = restingHr,
                        isSpeaking = isSpeaking,
                        activePlace = activePlace,
                        currentWifi = currentWifi,
                        dndActive = dndActive,
                        gpsAllowed = gpsAllowed,
                        usageAccessAllowed = usageAccessAllowed,
                        shieldServiceEnabled = shieldServiceEnabled,
                        socialUsage = socialUsage,
                        socialLimitMin = socialLimitMin,
                        onOpenUsageAccess = onOpenUsageAccess,
                        onOpenAccessibilityShield = onOpenAccessibilityShield,
                        onChangeSocialLimit = { mins ->
                            socialLimitMin = mins
                            MedusaPrefs.setSocialLimitMinutes(context, mins)
                            MedusaSoundFx.playTap(context)
                            scope.launch {
                                socialUsage = withContext(Dispatchers.IO) { ScreenTimeGuardian.getTodaySocialUsage(context) }
                            }
                            statusBanner = "Limite diário ajustado para ${mins} min por app."
                        },
                        onOpenWeb = {
                            MedusaSoundFx.playTap(context)
                            showSensorsPanel = false
                        },
                        onQuickCapture = {
                            MedusaSoundFx.playTap(context)
                            context.startActivity(Intent(context, QuickCaptureActivity::class.java))
                        },
                        onToggleBriefing = {
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            if (isSpeaking) {
                                speaker.stop()
                                isSpeaking = false
                                statusBanner = "Áudio pausado."
                            } else {
                                MedusaSoundFx.playTap(context)
                                speaker.playNeuralBriefing(scope) { playing, msg ->
                                    isSpeaking = playing
                                    statusBanner = msg
                                }
                            }
                        },
                        onSelectPlace = { place ->
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            activePlace = place
                            MedusaPrefs.saveActivePlace(context, place)
                            currentWifi?.let { MedusaPrefs.bindWifiToPlace(context, it, place) }
                            // Regra do Abimael: TOPPAN nunca ativa Não Perturbe — apenas Faculdade!
                            val focusOn = place == "Faculdade"
                            if (FocusDndController.setDoNotDisturb(context, focusOn)) {
                                dndActive = focusOn
                            }
                            MedusaSoundFx.playFocusToggle(context, focusOn)
                            val dndNote = if (focusOn) " · Foco ligado" else " · Som liberado"
                            statusBanner = "Modo $place ativo$dndNote${if (!currentWifi.isNullOrBlank()) " · Wi-Fi salvo" else ""}"
                        },
                        onToggleDnd = {
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            val next = !dndActive
                            if (FocusDndController.setDoNotDisturb(context, next)) {
                                dndActive = next
                                MedusaSoundFx.playFocusToggle(context, next)
                                statusBanner = if (next) "Modo Foco ligado (Não Perturbe)." else "Celular liberado."
                            } else {
                                statusBanner = "Libere Não Perturbe na aba Ajustes."
                            }
                        },
                        onSendGps = {
                            MedusaSoundFx.playTap(context)
                            if (!gpsAllowed) {
                                locationPermissionLauncher.launch(
                                    arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
                                )
                            } else {
                                scope.launch {
                                    statusBanner = "Buscando GPS exato..."
                                    statusBanner = withContext(Dispatchers.IO) {
                                        MedusaLocationHelper.syncLocationAndWifiContext(context, forceActiveGps = true)
                                    }
                                    MedusaSoundFx.playConfirm(context)
                                }
                            }
                        },
                        onSyncHealth = {
                            MedusaSoundFx.playTap(context)
                            scope.launch {
                                statusBanner = "Lendo dados do relógio..."
                                val msg = withContext(Dispatchers.IO) { HealthConnectSyncWorker.syncHealthNow(context) }
                                val c = MedusaPrefs.getDailyHealthCache(context)
                                stepsCount = c.steps
                                kcalCount = c.kcal
                                sleepMinutes = c.sleepMinutes
                                restingHr = c.restingHeartRate ?: 0
                                statusBanner = msg
                                MedusaSoundFx.playConfirm(context)
                            }
                        },
                        onTestPurchase = {
                            MedusaSoundFx.playTap(context)
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !postNotifAllowed) {
                                postNotifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            }
                            scope.launch {
                                statusBanner = "Simulando compra no Quanto Me Sobra..."
                                val res = withContext(Dispatchers.IO) {
                                    MedusaApiClient.detectExpense(context, "Nubank", "Teste Café", 15.0, isTest = true)
                                }
                                if (res != null && res.pendingId.isNotBlank()) {
                                    ExpenseActionReceiver.showQuantoSobraNotification(
                                        context = context,
                                        pendingId = res.pendingId,
                                        title = res.title,
                                        body = res.body,
                                        autoRecorded = res.autoRecorded,
                                    )
                                    pendingExpenses = withContext(Dispatchers.IO) { MedusaApiClient.fetchPendingExpenses(context) }
                                    MedusaSoundFx.playConfirm(context)
                                    statusBanner = "Simulação enviada! Compras reais dos bancos já entram automaticamente com botão Desfazer."
                                } else {
                                    statusBanner = "Salve sua chave na aba Ajustes primeiro."
                                }
                            }
                        },
                    )

                    MedusaTab.RADAR -> RadarTabContent(
                        items = pendingExpenses,
                        onRefresh = {
                            MedusaSoundFx.playTap(context)
                            scope.launch {
                                pendingExpenses = withContext(Dispatchers.IO) { MedusaApiClient.fetchPendingExpenses(context) }
                                statusBanner = "Radar atualizado."
                            }
                        },
                        onResolve = { item, action ->
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            scope.launch {
                                val ok = withContext(Dispatchers.IO) {
                                    MedusaApiClient.confirmPendingExpense(context, item.id, action)
                                }
                                if (ok) {
                                    MedusaSoundFx.playConfirm(context)
                                    val nextStatus = when (action) {
                                        "confirm" -> "confirmed"
                                        "undo" -> "undone"
                                        else -> "ignored"
                                    }
                                    pendingExpenses = pendingExpenses.map {
                                        if (it.id == item.id) it.copy(status = nextStatus) else it
                                    }
                                    statusBanner = when (action) {
                                        "confirm" -> "Gasto confirmado em Finanças!"
                                        "undo" -> "Gasto desfeito e removido de Finanças."
                                        else -> "Compra ignorada."
                                    }
                                }
                            }
                        },
                    )

                    MedusaTab.SETTINGS -> SettingsTabContent(
                        tokenInput = tokenInput,
                        onTokenChange = { tokenInput = it },
                        connectionOk = connectionOk,
                        connectionMessage = connectionMessage,
                        savingKey = savingKey,
                        onSaveKey = {
                            savingKey = true
                            MedusaPrefs.saveToken(context, tokenInput)
                            scope.launch {
                                val (ok, msg) = withContext(Dispatchers.IO) { MedusaApiClient.pingConnection(context) }
                                connectionOk = ok
                                connectionMessage = msg
                                savingKey = false
                                if (ok) MedusaSoundFx.playConfirm(context)
                                statusBanner = msg
                            }
                        },
                        postNotifAllowed = postNotifAllowed,
                        notifListenerAllowed = notifListenerAllowed,
                        dndAllowed = dndAllowed,
                        gpsAllowed = gpsAllowed,
                        usageAccessAllowed = usageAccessAllowed,
                        shieldServiceEnabled = shieldServiceEnabled,
                        healthGrantedCount = healthGrantedCount,
                        healthFullReady = healthFullReady,
                        biometricEnabled = biometricEnabled,
                        soundsEnabled = soundsEnabled,
                        installedVersion = installedVersion,
                        onRequestPostNotif = {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                postNotifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            }
                        },
                        onOpenNotifListener = onOpenNotificationAccess,
                        onOpenDnd = onOpenDndAccess,
                        onRequestGps = {
                            locationPermissionLauncher.launch(
                                arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
                            )
                        },
                        onOpenUsageAccess = onOpenUsageAccess,
                        onOpenAccessibilityShield = onOpenAccessibilityShield,
                        onOpenXiaomiAutostart = onOpenXiaomiAutostart,
                        onOpenBatterySettings = onOpenBatterySettings,
                        onRequestHealth = {
                            healthPermissionLauncher.launch(HealthConnectSyncWorker.buildPermissionsToRequest(context))
                        },
                        onToggleBiometric = {
                            biometricEnabled = it
                            onBiometricToggle(it)
                            MedusaSoundFx.playTap(context)
                            statusBanner = if (it) "Cofre biométrico ativado!" else "Cofre biométrico desligado."
                        },
                        onToggleSounds = {
                            soundsEnabled = it
                            MedusaPrefs.setSoundsEnabled(context, it)
                            if (it) MedusaSoundFx.playConfirm(context)
                        },
                        onCheckUpdate = {
                            MedusaSoundFx.playTap(context)
                            scope.launch {
                                statusBanner = "Procurando versão nova..."
                                val found = withContext(Dispatchers.IO) { AppUpdateManager.checkForUpdate(context) }
                                availableUpdate = found
                                statusBanner = if (found != null) "Atualização v${found.versionName} disponível lá no topo!" else "Você já está na última versão (v$installedVersion)."
                            }
                        },
                    )
                }
            }
        }
        }
        }
    }
}

@Composable
private fun MedusaTopHeader(
    connectionOk: Boolean,
    dndActive: Boolean,
    installedVersion: String,
) {
    val hour = remember { LocalTime.now(MedusaPrefs.BRT_ZONE).hour }
    val greeting = when {
        hour < 12 -> "Bom dia, Abimael"
        hour < 18 -> "Boa tarde, Abimael"
        else -> "Boa noite, Abimael"
    }
    val pulse = rememberInfiniteTransition(label = "pulse")
    val dotAlpha by pulse.animateFloat(
        initialValue = 0.45f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1300), RepeatMode.Reverse),
        label = "dotAlpha",
    )

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Image(
                painter = painterResource(id = R.mipmap.ic_launcher),
                contentDescription = "Medusa",
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .border(1.dp, BorderSoft, RoundedCornerShape(12.dp)),
            )
            Column {
                Text(greeting, color = TextMain, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                Text("Medusa OS · v$installedVersion", color = TextMuted, fontSize = 11.5.sp)
            }
        }

        val pillColor = if (dndActive) PastelLavender else if (connectionOk) PastelMint else PastelBlush
        val pillLabel = if (dndActive) "Foco" else if (connectionOk) "Online" else "Offline"
        Surface(
            color = pillColor.copy(alpha = 0.14f),
            shape = CircleShape,
            border = BorderStroke(1.dp, pillColor.copy(alpha = 0.40f)),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .alpha(dotAlpha)
                        .clip(CircleShape)
                        .background(pillColor),
                )
                Text(pillLabel, color = pillColor, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun HomeTabContent(
    steps: Int,
    kcal: Int,
    sleepMin: Int,
    restingHr: Int,
    isSpeaking: Boolean,
    activePlace: String,
    currentWifi: String?,
    dndActive: Boolean,
    gpsAllowed: Boolean,
    usageAccessAllowed: Boolean,
    shieldServiceEnabled: Boolean,
    socialUsage: List<TrackedAppUsage>,
    socialLimitMin: Int,
    onOpenUsageAccess: () -> Unit,
    onOpenAccessibilityShield: () -> Unit,
    onChangeSocialLimit: (Int) -> Unit,
    onOpenWeb: () -> Unit,
    onQuickCapture: () -> Unit,
    onToggleBriefing: () -> Unit,
    onSelectPlace: (String) -> Unit,
    onToggleDnd: () -> Unit,
    onSendGps: () -> Unit,
    onSyncHealth: () -> Unit,
    onTestPurchase: () -> Unit,
) {
    val animSteps by animateIntAsState(targetValue = steps, animationSpec = tween(700), label = "steps")
    val animKcal by animateIntAsState(targetValue = kcal, animationSpec = tween(700), label = "kcal")

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Hero Card Bento Pastel (Relógio + Atalhos principais)
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(24.dp))
                .background(
                    Brush.linearGradient(
                        listOf(Color(0xFF152621), Color(0xFF152028)),
                    ),
                )
                .border(1.dp, PastelMint.copy(alpha = 0.28f), RoundedCornerShape(24.dp))
                .padding(18.dp),
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Icon(Icons.Rounded.Watch, contentDescription = null, tint = PastelMint, modifier = Modifier.size(16.dp))
                        Text("Relógio hoje", color = PastelMint, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                    Text(activePlace, color = TextMuted, fontSize = 11.5.sp)
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    MetricCol(value = NumberFormat.getIntegerInstance(Locale("pt", "BR")).format(animSteps), label = "passos", accent = PastelMint)
                    MetricCol(value = "$animKcal", label = "kcal", accent = PastelPeach)
                    MetricCol(
                        value = if (sleepMin > 0) "${sleepMin / 60}h${String.format("%02d", sleepMin % 60)}" else "—",
                        label = "sono",
                        accent = PastelLavender,
                    )
                    MetricCol(
                        value = if (restingHr > 0) "$restingHr" else "—",
                        label = "bpm rep.",
                        accent = PastelBlush,
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(
                        onClick = onOpenWeb,
                        modifier = Modifier.weight(1f).height(46.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = PastelMint, contentColor = InkDark),
                    ) {
                        Icon(Icons.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Abrir Medusa", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    }
                    Button(
                        onClick = onQuickCapture,
                        modifier = Modifier.weight(1f).height(46.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = PastelLavender, contentColor = InkDark),
                    ) {
                        Icon(Icons.Rounded.Mic, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Falar / Anotar", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    }
                }
            }
        }

        // Player Modo Ônibus (Voz Masculina Brasileira Neural)
        Surface(
            color = CardSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, if (isSpeaking) PastelSky.copy(alpha = 0.55f) else BorderSoft),
            modifier = Modifier
                .fillMaxWidth()
                .clickable { onToggleBriefing() },
        ) {
            Row(
                modifier = Modifier.padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Surface(
                    color = if (isSpeaking) PastelBlush else PastelSky,
                    shape = CircleShape,
                    modifier = Modifier.size(48.dp),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = if (isSpeaking) Icons.Rounded.Stop else Icons.Rounded.PlayArrow,
                            contentDescription = null,
                            tint = InkDark,
                            modifier = Modifier.size(26.dp),
                        )
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text("Resumo falado · Modo Ônibus", color = TextMain, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                    Text(
                        if (isSpeaking) "Tocando em voz brasileira natural..." else "Agenda, faturas e passos em 25s no fone",
                        color = if (isSpeaking) PastelSky else TextMuted,
                        fontSize = 12.sp,
                    )
                }
                AnimatedAudioBars(active = isSpeaking)
            }
        }

        // Chips de Lugar (Wi-Fi como contexto)
        Surface(
            color = CardSurface,
            shape = RoundedCornerShape(20.dp),
            border = BorderStroke(1.dp, BorderSoft),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = if (!currentWifi.isNullOrBlank()) "Contexto · Wi-Fi $currentWifi" else "Onde você está agora?",
                    color = TextMuted,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    listOf("Casa", "TOPPAN", "Faculdade").forEach { place ->
                        val selected = activePlace == place
                        val chipBg by animateColorAsState(if (selected) PastelMint else CardElevated, tween(220), label = "chipBg")
                        val chipFg by animateColorAsState(if (selected) InkDark else TextMain, tween(220), label = "chipFg")
                        Surface(
                            color = chipBg,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(40.dp)
                                .clickable { onSelectPlace(place) },
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(place, color = chipFg, fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }
        }

        // Grade 2x2 de Ações Rápidas
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
            QuickTileCard(
                title = if (dndActive) "Foco Ligado" else "Modo Foco",
                subtitle = if (dndActive) "Toque p/ liberar" else "Não Perturbe",
                icon = Icons.Rounded.DoNotDisturbOn,
                accent = if (dndActive) PastelBlush else PastelLavender,
                onClick = onToggleDnd,
                modifier = Modifier.weight(1f),
            )
            QuickTileCard(
                title = if (gpsAllowed) "Enviar GPS" else "Ativar GPS",
                subtitle = "Cruza com Maps",
                icon = Icons.Rounded.LocationOn,
                accent = PastelSky,
                onClick = onSendGps,
                modifier = Modifier.weight(1f),
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
            QuickTileCard(
                title = "Sync Relógio",
                subtitle = "Passos e sono",
                icon = Icons.Rounded.Refresh,
                accent = PastelMint,
                onClick = onSyncHealth,
                modifier = Modifier.weight(1f),
            )
            QuickTileCard(
                title = "Testar Compra",
                subtitle = "Quanto Me Sobra",
                icon = Icons.Rounded.Bolt,
                accent = PastelPeach,
                onClick = onTestPurchase,
                modifier = Modifier.weight(1f),
            )
        }

        // NOVO v1.5 (além do pedido!): Guardião de Tempo de Tela (TikTok · Instagram · YouTube)
        Surface(
            color = CardSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderSoft),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.HourglassTop, contentDescription = null, tint = PastelBlush, modifier = Modifier.size(18.dp))
                        Text("Guardião de Tela · Hoje", color = TextMain, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                    }
                    Text("Limite ${socialLimitMin}m", color = PastelPeach, fontSize = 11.5.sp, fontWeight = FontWeight.SemiBold)
                }

                if (!usageAccessAllowed) {
                    Text(
                        "Meça quantos minutos você passou hoje no TikTok, Instagram e YouTube e receba um aviso suave no celular e relógio ao bater sua meta.",
                        color = TextMuted,
                        fontSize = 12.sp,
                        lineHeight = 16.sp,
                    )
                    Button(
                        onClick = onOpenUsageAccess,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = PastelBlush, contentColor = InkDark),
                    ) {
                        Text("Liberar acesso ao tempo de tela", fontWeight = FontWeight.SemiBold, fontSize = 12.5.sp)
                    }
                } else {
                    socialUsage.forEach { app ->
                        val ratio = (app.minutesToday.toFloat() / app.limitMinutes.coerceAtLeast(1).toFloat()).coerceIn(0f, 1f)
                        val barColor = when {
                            app.minutesToday >= app.limitMinutes -> PastelBlush
                            ratio >= 0.75f -> PastelPeach
                            else -> PastelMint
                        }
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(app.label, color = TextMain, fontSize = 12.5.sp, fontWeight = FontWeight.Medium)
                                Text(
                                    "${app.minutesToday} min / ${app.limitMinutes} min",
                                    color = if (app.minutesToday >= app.limitMinutes) PastelBlush else TextMuted,
                                    fontSize = 11.5.sp,
                                    fontWeight = if (app.minutesToday >= app.limitMinutes) FontWeight.SemiBold else FontWeight.Normal,
                                )
                            }
                            LinearProgressIndicator(
                                progress = { ratio },
                                modifier = Modifier.fillMaxWidth().height(7.dp).clip(CircleShape),
                                color = barColor,
                                trackColor = CardElevated,
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        listOf(30, 45, 60, 90).forEach { mins ->
                            val selected = socialLimitMin == mins
                            Surface(
                                color = if (selected) PastelBlush else CardElevated,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(32.dp)
                                    .clickable { onChangeSocialLimit(mins) },
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Text(
                                        "${mins}m",
                                        color = if (selected) InkDark else TextMuted,
                                        fontSize = 11.5.sp,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                }
                            }
                        }
                    }

                    Surface(
                        color = if (shieldServiceEnabled) PastelMint.copy(alpha = 0.14f) else CardElevated,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, if (shieldServiceEnabled) PastelMint.copy(alpha = 0.4f) else BorderSoft),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onOpenAccessibilityShield() },
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    "Limitar apps no Bem-Estar Digital",
                                    color = TextMain,
                                    fontSize = 12.5.sp,
                                    fontWeight = FontWeight.SemiBold,
                                )
                                Text(
                                    "Usa o bloqueio nativo do Android (100% compatível com Nubank e bancos)",
                                    color = TextMuted,
                                    fontSize = 11.sp,
                                )
                            }
                            Text(
                                "Abrir",
                                color = PastelLavender,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(12.dp))
    }
}

@Composable
private fun MetricCol(value: String, label: String, accent: Color) {
    Column {
        Text(value, color = accent, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Text(label, color = TextMuted, fontSize = 11.5.sp)
    }
}

@Composable
private fun AnimatedAudioBars(active: Boolean) {
    if (!active) {
        Icon(Icons.Rounded.GraphicEq, contentDescription = null, tint = TextMuted.copy(alpha = 0.6f), modifier = Modifier.size(22.dp))
        return
    }
    val inf = rememberInfiniteTransition(label = "bars")
    val h1 by inf.animateFloat(6f, 22f, infiniteRepeatable(tween(420), RepeatMode.Reverse), label = "h1")
    val h2 by inf.animateFloat(18f, 6f, infiniteRepeatable(tween(340), RepeatMode.Reverse), label = "h2")
    val h3 by inf.animateFloat(8f, 20f, infiniteRepeatable(tween(500), RepeatMode.Reverse), label = "h3")

    Row(horizontalArrangement = Arrangement.spacedBy(3.dp), verticalAlignment = Alignment.CenterVertically) {
        listOf(h1, h2, h3).forEach { h ->
            Box(
                modifier = Modifier
                    .width(3.5.dp)
                    .height(h.dp)
                    .clip(CircleShape)
                    .background(PastelSky),
            )
        }
    }
}

@Composable
private fun QuickTileCard(
    title: String,
    subtitle: String,
    icon: ImageVector,
    accent: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        color = CardSurface,
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, BorderSoft),
        modifier = modifier.clickable { onClick() },
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Surface(color = accent.copy(alpha = 0.16f), shape = RoundedCornerShape(12.dp), modifier = Modifier.size(36.dp)) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(20.dp))
                }
            }
            Column {
                Text(title, color = TextMain, fontSize = 13.5.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(subtitle, color = TextMuted, fontSize = 11.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

@Composable
private fun RadarTabContent(
    items: List<PendingExpenseUi>,
    onRefresh: () -> Unit,
    onResolve: (PendingExpenseUi, String) -> Unit,
) {
    val brl = remember { NumberFormat.getCurrencyInstance(Locale("pt", "BR")) }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text("Radar · Quanto Me Sobra", color = TextMain, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                Text("Compras detectadas nos seus bancos", color = TextMuted, fontSize = 12.sp)
            }
            Surface(
                color = CardElevated,
                shape = CircleShape,
                modifier = Modifier.size(38.dp).clickable { onRefresh() },
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(Icons.Rounded.Refresh, contentDescription = "Atualizar", tint = PastelMint, modifier = Modifier.size(18.dp))
                }
            }
        }

        if (items.isEmpty()) {
            Surface(
                color = CardSurface,
                shape = RoundedCornerShape(20.dp),
                border = BorderStroke(1.dp, BorderSoft),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = PastelMint, modifier = Modifier.size(32.dp))
                    Spacer(Modifier.height(8.dp))
                    Text("Nenhuma compra pendente agora", color = TextMain, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                    Text("Quando você passar Inter, Nubank ou PicPay, ela aparece aqui na hora.", color = TextMuted, fontSize = 12.sp)
                }
            }
        } else {
            items.forEach { item ->
                val isPending = item.status == "pending"
                Surface(
                    color = CardSurface,
                    shape = RoundedCornerShape(18.dp),
                    border = BorderStroke(1.dp, if (isPending) PastelPeach.copy(alpha = 0.45f) else BorderSoft),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("${item.bankName} · ${item.merchant}", color = TextMain, fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
                                item.remainingFreeCash?.let { rem ->
                                    Text(
                                        if (rem >= 0) "Sobram ${brl.format(rem)} livres no mês" else "Passa ${brl.format(-rem)} do mês",
                                        color = if (rem >= 0) PastelMint else PastelBlush,
                                        fontSize = 11.5.sp,
                                    )
                                }
                            }
                            Text(brl.format(item.amount), color = PastelPeach, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                        }

                        if (isPending) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                Button(
                                    onClick = { onResolve(item, "confirm") },
                                    colors = ButtonDefaults.buttonColors(containerColor = PastelMint, contentColor = InkDark),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f),
                                ) {
                                    Text("Confirmar ✓", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                                }
                                Button(
                                    onClick = { onResolve(item, "ignore") },
                                    colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = TextMuted),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f),
                                ) {
                                    Text("Ignorar", fontSize = 12.sp)
                                }
                            }
                        } else if (item.status == "auto_recorded" || item.status == "confirmed") {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = "Registrado automaticamente ✓",
                                    color = PastelMint,
                                    fontSize = 11.5.sp,
                                    fontWeight = FontWeight.Medium,
                                )
                                Button(
                                    onClick = { onResolve(item, "undo") },
                                    colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = PastelBlush),
                                    shape = RoundedCornerShape(10.dp),
                                ) {
                                    Text("Desfazer", fontSize = 11.5.sp, fontWeight = FontWeight.SemiBold)
                                }
                            }
                        } else {
                            Text(
                                text = if (item.status == "undone") "Desfeito e removido" else "Ignorado",
                                color = TextMuted,
                                fontSize = 11.5.sp,
                            )
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(12.dp))
    }
}

@Composable
private fun SettingsTabContent(
    tokenInput: String,
    onTokenChange: (String) -> Unit,
    connectionOk: Boolean,
    connectionMessage: String,
    savingKey: Boolean,
    onSaveKey: () -> Unit,
    postNotifAllowed: Boolean,
    notifListenerAllowed: Boolean,
    dndAllowed: Boolean,
    gpsAllowed: Boolean,
    usageAccessAllowed: Boolean,
    shieldServiceEnabled: Boolean,
    healthGrantedCount: Int,
    healthFullReady: Boolean,
    biometricEnabled: Boolean,
    soundsEnabled: Boolean,
    installedVersion: String,
    onRequestPostNotif: () -> Unit,
    onOpenNotifListener: () -> Unit,
    onOpenDnd: () -> Unit,
    onRequestGps: () -> Unit,
    onOpenUsageAccess: () -> Unit,
    onOpenAccessibilityShield: () -> Unit,
    onOpenXiaomiAutostart: () -> Unit,
    onOpenBatterySettings: () -> Unit,
    onRequestHealth: () -> Unit,
    onToggleBiometric: (Boolean) -> Unit,
    onToggleSounds: (Boolean) -> Unit,
    onCheckUpdate: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Conexão
        Surface(color = CardSurface, shape = RoundedCornerShape(20.dp), border = BorderStroke(1.dp, BorderSoft), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Conexão com o Medusa", color = TextMain, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                OutlinedTextField(
                    value = tokenInput,
                    onValueChange = onTokenChange,
                    label = { Text("Chave medusa_and_...") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedTextColor = TextMain,
                        unfocusedTextColor = TextMain,
                        focusedBorderColor = PastelMint,
                        unfocusedBorderColor = BorderSoft,
                        focusedLabelColor = PastelMint,
                        unfocusedLabelColor = TextMuted,
                    ),
                    modifier = Modifier.fillMaxWidth(),
                )
                Text(connectionMessage, color = if (connectionOk) PastelMint else PastelBlush, fontSize = 12.sp)
                Button(
                    enabled = !savingKey,
                    onClick = onSaveKey,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = PastelMint, contentColor = InkDark),
                ) {
                    Text(if (savingKey) "Testando..." else "Salvar e testar conexão", fontWeight = FontWeight.SemiBold)
                }
            }
        }

        // Permissões
        Surface(color = CardSurface, shape = RoundedCornerShape(20.dp), border = BorderStroke(1.dp, BorderSoft), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Permissões do Celular", color = TextMain, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                PermissionRow("Notificações na tela", postNotifAllowed, onRequestPostNotif)
                PermissionRow("Leitor de compras (bancos)", notifListenerAllowed, onOpenNotifListener)
                PermissionRow("Não Perturbe (Modo Foco)", dndAllowed, onOpenDnd)
                PermissionRow("Localização exata (GPS)", gpsAllowed, onRequestGps)
                PermissionRow("Tempo de Tela (TikTok · Insta · YT)", usageAccessAllowed, onOpenUsageAccess)
                val healthLabel = when {
                    healthFullReady -> "Relógio / Saúde (2º plano ativo)"
                    healthGrantedCount > 0 -> "Relógio / Saúde (ativar 2º plano)"
                    else -> "Relógio / Saúde"
                }
                PermissionRow(healthLabel, healthFullReady, onRequestHealth)
            }
        }

        // Blindagem Xiaomi HyperOS (1 toque para abrir as telas certas)
        Surface(color = CardSurface, shape = RoundedCornerShape(20.dp), border = BorderStroke(1.dp, PastelLavender.copy(alpha = 0.35f)), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Blindar no Xiaomi (HyperOS)", color = TextMain, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                Text(
                    "Para o Xiaomi não fechar o Medusa em segundo plano: ative Início Automático, Bateria sem restrições e trave o Medusa com cadeado nos Recentes.",
                    color = TextMuted,
                    fontSize = 12.sp,
                    lineHeight = 16.sp,
                )
                PermissionRow("1. Abrir Início Automático (Xiaomi)", false, onOpenXiaomiAutostart)
                PermissionRow("2. Bateria sem restrições", false, onOpenBatterySettings)
            }
        }

        // Preferências
        Surface(color = CardSurface, shape = RoundedCornerShape(20.dp), border = BorderStroke(1.dp, BorderSoft), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Privacidade & Experiência", color = TextMain, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                ToggleRow("Cofre com Impressão Digital", "Pede sua digital ao abrir o app", biometricEnabled, onToggleBiometric)
                ToggleRow("Sons táteis suaves", "Micro-sons ao tocar e confirmar", soundsEnabled, onToggleSounds)
            }
        }

        // Atualização
        Button(
            onClick = onCheckUpdate,
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = PastelMint),
            modifier = Modifier.fillMaxWidth().height(46.dp),
        ) {
            Icon(Icons.Rounded.SystemUpdate, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text("Procurar atualização (v$installedVersion)", fontWeight = FontWeight.SemiBold)
        }

        Spacer(Modifier.height(12.dp))
    }
}

@Composable
private fun PermissionRow(label: String, granted: Boolean, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(CardElevated)
            .clickable { onClick() }
            .padding(horizontal = 12.dp, vertical = 11.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(label, color = TextMain, fontSize = 13.sp)
        Text(
            text = if (granted) "Ativo ✓" else "Liberar",
            color = if (granted) PastelMint else PastelPeach,
            fontSize = 12.sp,
            fontWeight = FontWeight.SemiBold,
        )
    }
}

@Composable
private fun ToggleRow(title: String, subtitle: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, color = TextMain, fontSize = 13.sp, fontWeight = FontWeight.Medium)
            Text(subtitle, color = TextMuted, fontSize = 11.5.sp)
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = InkDark,
                checkedTrackColor = PastelMint,
                uncheckedThumbColor = TextMuted,
                uncheckedTrackColor = CardElevated,
            ),
        )
    }
}

@Composable
private fun MedusaBottomBar(
    activeTab: MedusaTab,
    pendingBadge: Int,
    onSelect: (MedusaTab) -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 20.dp, vertical = 10.dp),
    ) {
        Surface(
            color = CardElevated.copy(alpha = 0.96f),
            shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.dp, BorderSoft),
            shadowElevation = 10.dp,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(6.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                MedusaTab.entries.forEach { tab ->
                    val selected = tab == activeTab
                    val bg by animateColorAsState(if (selected) PastelMint.copy(alpha = 0.18f) else Color.Transparent, tween(200), label = "navBg")
                    val fg by animateColorAsState(if (selected) PastelMint else TextMuted, tween(200), label = "navFg")
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier
                            .clip(RoundedCornerShape(18.dp))
                            .background(bg)
                            .clickable { onSelect(tab) }
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                    ) {
                        Icon(tab.icon, contentDescription = tab.label, tint = fg, modifier = Modifier.size(20.dp))
                        Text(tab.label, color = fg, fontSize = 12.5.sp, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium)
                        if (tab == MedusaTab.RADAR && pendingBadge > 0) {
                            Surface(color = PastelPeach, shape = CircleShape) {
                                Text(
                                    text = "$pendingBadge",
                                    color = InkDark,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 1.dp),
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
