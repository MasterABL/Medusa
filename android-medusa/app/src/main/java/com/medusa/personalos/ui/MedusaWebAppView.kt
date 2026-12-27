package com.medusa.personalos.ui

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView

private val WebBgDeep = Color(0xFF0C1210)
private val WebCardSurface = Color(0xFF141D1A)
private val WebCardElevated = Color(0xFF1A2622)
private val WebPastelMint = Color(0xFF94DFC8)
private val WebPastelPeach = Color(0xFFF2CFA0)
private val WebPastelBlush = Color(0xFFF0A8B0)
private val WebTextMain = Color(0xFFF0F6F3)
private val WebTextMuted = Color(0xFF8EA199)
private val WebInkDark = Color(0xFF101D19)

/**
 * Tela principal do Medusa Android v1.8.0:
 * Abre o site completo do Medusa em tela cheia dentro de um WebView persistente,
 * com suporte a cookies de login, upload de arquivos (PDF/CSV/OFX/imagens),
 * microfone (Shadowing de Inglês), roteamento de links externos e fallback offline limpo.
 */
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MedusaWebAppView(
    baseUrl: String,
    onWebViewReady: (WebView) -> Unit,
    onWebViewDisposed: () -> Unit,
    onCanGoBackChanged: (Boolean) -> Unit,
    onFileChooserRequest: (ValueCallback<Array<Uri>>, WebChromeClient.FileChooserParams?) -> Boolean,
    onWebPermissionRequest: (PermissionRequest) -> Unit,
    onWebPermissionCanceled: (PermissionRequest) -> Unit,
    onOpenSensors: () -> Unit,
    sensorsBadgeCount: Int = 0,
    hasUpdateAvailable: Boolean = false,
) {
    val baseHost = remember(baseUrl) { Uri.parse(baseUrl).host.orEmpty().lowercase() }

    var loadProgress by remember { mutableIntStateOf(0) }
    var isOfflineError by remember { mutableStateOf(false) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }

    DisposableEffect(Unit) {
        onDispose {
            try {
                CookieManager.getInstance().flush()
            } catch (_: Exception) {
            }
            onWebViewDisposed()
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(WebBgDeep)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT,
                    )
                    setBackgroundColor(android.graphics.Color.parseColor("#0C1210"))
                    overScrollMode = WebView.OVER_SCROLL_NEVER

                    val cookieManager = CookieManager.getInstance()
                    cookieManager.setAcceptCookie(true)
                    cookieManager.setAcceptThirdPartyCookies(this, true)

                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        @Suppress("DEPRECATION")
                        databaseEnabled = true
                        mediaPlaybackRequiresUserGesture = false
                        allowFileAccess = true
                        loadWithOverviewMode = true
                        useWideViewPort = true
                        mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                        setSupportMultipleWindows(false)
                        javaScriptCanOpenWindowsAutomatically = true
                        cacheMode = WebSettings.LOAD_DEFAULT
                    }

                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(
                            view: WebView?,
                            request: WebResourceRequest?,
                        ): Boolean {
                            val targetUri = request?.url ?: return false
                            if (shouldOpenExternally(targetUri, baseHost)) {
                                openExternalUrl(ctx, targetUri.toString())
                                return true
                            }
                            return false
                        }

                        override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                            super.onPageStarted(view, url, favicon)
                            isOfflineError = false
                            onCanGoBackChanged(view?.canGoBack() == true)
                        }

                        override fun onPageFinished(view: WebView?, url: String?) {
                            super.onPageFinished(view, url)
                            loadProgress = 100
                            onCanGoBackChanged(view?.canGoBack() == true)
                            try {
                                CookieManager.getInstance().flush()
                            } catch (_: Exception) {
                            }
                        }

                        override fun doUpdateVisitedHistory(view: WebView?, url: String?, isReload: Boolean) {
                            super.doUpdateVisitedHistory(view, url, isReload)
                            onCanGoBackChanged(view?.canGoBack() == true)
                        }

                        override fun onReceivedError(
                            view: WebView?,
                            request: WebResourceRequest?,
                            error: WebResourceError?,
                        ) {
                            super.onReceivedError(view, request, error)
                            if (request?.isForMainFrame == true) {
                                isOfflineError = true
                                loadProgress = 100
                            }
                        }
                    }

                    webChromeClient = object : WebChromeClient() {
                        override fun onProgressChanged(view: WebView?, newProgress: Int) {
                            super.onProgressChanged(view, newProgress)
                            loadProgress = newProgress.coerceIn(0, 100)
                        }

                        override fun onShowFileChooser(
                            webView: WebView?,
                            filePathCallback: ValueCallback<Array<Uri>>?,
                            fileChooserParams: FileChooserParams?,
                        ): Boolean {
                            if (filePathCallback == null) return false
                            return onFileChooserRequest(filePathCallback, fileChooserParams)
                        }

                        override fun onPermissionRequest(request: PermissionRequest?) {
                            if (request == null) return
                            onWebPermissionRequest(request)
                        }

                        override fun onPermissionRequestCanceled(request: PermissionRequest?) {
                            if (request == null) return
                            onWebPermissionCanceled(request)
                        }
                    }

                    webViewRef = this
                    onWebViewReady(this)
                    loadUrl(baseUrl)
                }
            },
        )

        // Barra de carregamento sutil (2dp menta) no topo enquanto a página carrega
        AnimatedVisibility(
            visible = loadProgress in 1..99 && !isOfflineError,
            enter = fadeIn(tween(120)),
            exit = fadeOut(tween(240)),
            modifier = Modifier
                .align(Alignment.TopCenter)
                .fillMaxWidth(),
        ) {
            LinearProgressIndicator(
                progress = { loadProgress / 100f },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(2.dp),
                color = WebPastelMint,
                trackColor = Color.Transparent,
            )
        }

        // Fallback offline limpo em paleta pastel
        AnimatedVisibility(
            visible = isOfflineError,
            enter = fadeIn(tween(200)),
            exit = fadeOut(tween(180)),
            modifier = Modifier.fillMaxSize(),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(WebBgDeep)
                    .padding(24.dp),
                contentAlignment = Alignment.Center,
            ) {
                Surface(
                    color = WebCardSurface,
                    shape = RoundedCornerShape(24.dp),
                    border = BorderStroke(1.dp, WebPastelBlush.copy(alpha = 0.35f)),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Surface(
                            color = WebPastelBlush.copy(alpha = 0.14f),
                            shape = CircleShape,
                            modifier = Modifier.size(56.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.Rounded.CloudOff,
                                    contentDescription = null,
                                    tint = WebPastelBlush,
                                    modifier = Modifier.size(28.dp),
                                )
                            }
                        }

                        Text(
                            text = "Sem conexão com o Medusa agora",
                            color = WebTextMain,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            textAlign = TextAlign.Center,
                        )
                        Text(
                            text = "Verifique seu Wi-Fi ou dados móveis. Seus sensores do celular e relógio continuam funcionando normalmente.",
                            color = WebTextMuted,
                            fontSize = 13.sp,
                            lineHeight = 18.sp,
                            textAlign = TextAlign.Center,
                        )

                        Spacer(Modifier.height(4.dp))

                        Button(
                            onClick = {
                                isOfflineError = false
                                val wv = webViewRef
                                if (wv != null) {
                                    if (wv.url.isNullOrBlank() || wv.url == "about:blank") {
                                        wv.loadUrl(baseUrl)
                                    } else {
                                        wv.reload()
                                    }
                                }
                            },
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = WebPastelMint,
                                contentColor = WebInkDark,
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(46.dp),
                        ) {
                            Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(8.dp))
                            Text("Tentar novamente", fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
                        }

                        Button(
                            onClick = onOpenSensors,
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = WebCardElevated,
                                contentColor = WebPastelMint,
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(46.dp),
                        ) {
                            Icon(Icons.Rounded.Tune, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(8.dp))
                            Text("Abrir Sensores do Celular", fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
                        }
                    }
                }
            }
        }

        // Botão pill discreto e translúcido no canto inferior esquerdo (longe do FAB da Medusa IA à direita e sem tampar o header)
        if (!isOfflineError) {
            val showDot = hasUpdateAvailable || sensorsBadgeCount > 0
            Surface(
                color = Color(0xCC141D1A),
                shape = CircleShape,
                border = BorderStroke(
                    1.dp,
                    if (showDot) WebPastelPeach.copy(alpha = 0.45f) else WebPastelMint.copy(alpha = 0.28f),
                ),
                shadowElevation = 4.dp,
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 12.dp, bottom = 14.dp)
                    .clip(CircleShape)
                    .clickable { onOpenSensors() },
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Tune,
                        contentDescription = "Abrir Sensores & Xiaomi",
                        tint = WebPastelMint,
                        modifier = Modifier.size(15.dp),
                    )
                    Text(
                        text = "Sensores",
                        color = WebTextMain.copy(alpha = 0.90f),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium,
                    )
                    if (showDot) {
                        Box(
                            modifier = Modifier
                                .size(6.dp)
                                .clip(CircleShape)
                                .background(WebPastelPeach),
                        )
                    }
                }
            }
        }
    }
}

private fun shouldOpenExternally(uri: Uri, baseHost: String): Boolean {
    val scheme = uri.scheme?.lowercase().orEmpty()
    if (scheme.isBlank()) return false
    if (scheme != "http" && scheme != "https") {
        // mailto:, tel:, intent:, whatsapp:, sms:, geo:, etc.
        return true
    }

    val host = uri.host?.lowercase().orEmpty()
    val path = uri.path?.lowercase().orEmpty()

    if (
        host == "mail.google.com" ||
        host == "maps.google.com" ||
        host == "goo.gl" ||
        host == "maps.app.goo.gl" ||
        host == "wa.me" ||
        host == "api.whatsapp.com"
    ) {
        return true
    }

    if ((host == "www.google.com" || host == "google.com") && path.startsWith("/maps")) {
        return true
    }

    // Manter o Medusa e domínios de autenticação dentro do WebView
    if (
        host == baseHost ||
        host == "medusa-livid-iota.vercel.app" ||
        host.endsWith(".vercel.app") ||
        host.endsWith(".supabase.co") ||
        host == "accounts.google.com"
    ) {
        return false
    }

    return true
}

private fun openExternalUrl(context: Context, url: String) {
    try {
        if (url.startsWith("intent:", ignoreCase = true)) {
            val intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            try {
                context.startActivity(intent)
                return
            } catch (_: Exception) {
                val fallbackUrl = intent.getStringExtra("browser_fallback_url")
                if (!fallbackUrl.isNullOrBlank()) {
                    val fbIntent = Intent(Intent.ACTION_VIEW, Uri.parse(fallbackUrl)).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    context.startActivity(fbIntent)
                }
                return
            }
        }

        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    } catch (_: Exception) {
        // Nenhum app compatível instalado — ignora com segurança sem crashar
    }
}
