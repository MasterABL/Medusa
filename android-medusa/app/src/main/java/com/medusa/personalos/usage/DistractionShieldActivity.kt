package com.medusa.personalos.usage

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.medusa.personalos.audio.MedusaSoundFx
import com.medusa.personalos.data.MedusaPrefs
import kotlinx.coroutines.delay
import java.time.LocalDate

/**
 * Tela Pastel de Pausa Respiratória (10 segundos) + Pedágio Consciente (v1.6):
 * - Quebra o reflexo automático sem gerar bronca nem sensação de prisão.
 * - Depois de 10s libera: [Voltar pro meu foco] (principal menta) ou [Liberar mais 5 min] (até 2x/dia fora do Modo Foco).
 */
class DistractionShieldActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val appKey = intent?.getStringExtra(EXTRA_APP_KEY).orEmpty().ifBlank { "tiktok" }
        val appLabel = intent?.getStringExtra(EXTRA_APP_LABEL).orEmpty().ifBlank { "Redes" }
        val minutesToday = intent?.getIntExtra(EXTRA_MINUTES_TODAY, 0) ?: 0
        val limitMinutes = intent?.getIntExtra(EXTRA_LIMIT_MINUTES, 60) ?: 60
        val focusActive = intent?.getBooleanExtra(EXTRA_FOCUS_ACTIVE, false) == true
        val todayStr = LocalDate.now().toString()
        val usedPasses = MedusaPrefs.getShieldPassesUsedToday(this, todayStr)

        setContent {
            ShieldOverlayScreen(
                appLabel = appLabel,
                minutesToday = minutesToday,
                limitMinutes = limitMinutes,
                focusActive = focusActive,
                usedPasses = usedPasses,
                maxPasses = 2,
                onBackToFocus = {
                    MedusaSoundFx.playConfirm(this)
                    val home = Intent(Intent.ACTION_MAIN).apply {
                        addCategory(Intent.CATEGORY_HOME)
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }
                    startActivity(home)
                    finish()
                },
                onGrantFiveMinutes = {
                    MedusaSoundFx.playTap(this)
                    MedusaPrefs.grantFiveMinutePass(this, appKey, todayStr)
                    finish()
                },
                onPauseShieldToday = {
                    MedusaPrefs.pauseShieldForToday(this, todayStr)
                    finish()
                },
            )
        }
    }

    companion object {
        const val EXTRA_APP_KEY = "app_key"
        const val EXTRA_APP_LABEL = "app_label"
        const val EXTRA_MINUTES_TODAY = "minutes_today"
        const val EXTRA_LIMIT_MINUTES = "limit_minutes"
        const val EXTRA_FOCUS_ACTIVE = "focus_active"
    }
}

@Composable
private fun ShieldOverlayScreen(
    appLabel: String,
    minutesToday: Int,
    limitMinutes: Int,
    focusActive: Boolean,
    usedPasses: Int,
    maxPasses: Int,
    onBackToFocus: () -> Unit,
    onGrantFiveMinutes: () -> Unit,
    onPauseShieldToday: () -> Unit,
) {
    var secondsLeft by remember { mutableIntStateOf(10) }
    LaunchedEffect(Unit) {
        while (secondsLeft > 0) {
            delay(1000L)
            secondsLeft -= 1
        }
    }

    val breathe = rememberInfiniteTransition(label = "breathe")
    val scale by breathe.animateFloat(
        initialValue = 0.88f,
        targetValue = 1.12f,
        animationSpec = infiniteRepeatable(tween(2400), RepeatMode.Reverse),
        label = "circleScale",
    )

    val bgBrush = Brush.verticalGradient(
        listOf(Color(0xFF0E1614), Color(0xFF151722), Color(0xFF1A1419)),
    )
    val mint = Color(0xFF94DFC8)
    val lavender = Color(0xFFC6B7F5)
    val blush = Color(0xFFF0A8B0)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bgBrush)
            .padding(28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Surface(
            color = lavender.copy(alpha = 0.14f),
            shape = CircleShape,
            border = BorderStroke(1.dp, lavender.copy(alpha = 0.35f)),
        ) {
            Text(
                text = if (focusActive) "Modo Foco ativo" else "Escudo Pastel · $appLabel",
                color = lavender,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
            )
        }

        Spacer(Modifier.height(28.dp))

        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .size(144.dp)
                .scale(scale)
                .clip(CircleShape)
                .background(
                    Brush.radialGradient(
                        listOf(lavender.copy(alpha = 0.42f), mint.copy(alpha = 0.14f)),
                    ),
                ),
        ) {
            Text(
                text = if (secondsLeft > 0) "${secondsLeft}s" else "✓",
                color = Color(0xFFF0F6F3),
                fontSize = 36.sp,
                fontWeight = FontWeight.Bold,
            )
        }

        Spacer(Modifier.height(28.dp))

        Text(
            text = if (secondsLeft > 0) "Respire fundo por 10 segundos" else "O que você veio buscar no $appLabel?",
            color = Color(0xFFF0F6F3),
            fontSize = 21.sp,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center,
        )

        Spacer(Modifier.height(10.dp))

        Text(
            text = if (focusActive) {
                "Seu Modo Foco está ligado agora. Volte pro seu objetivo e depois aproveite sem peso."
            } else {
                "Você já usou $minutesToday min de $appLabel hoje (sua meta é $limitMinutes min)."
            },
            color = Color(0xFFA7B7B0),
            fontSize = 13.5.sp,
            lineHeight = 20.sp,
            textAlign = TextAlign.Center,
        )

        Spacer(Modifier.height(34.dp))

        Button(
            onClick = onBackToFocus,
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = Color(0xFF101D19)),
            modifier = Modifier.fillMaxWidth().height(52.dp),
        ) {
            Text("Voltar pro meu foco", fontSize = 15.sp, fontWeight = FontWeight.Bold)
        }

        Spacer(Modifier.height(12.dp))

        if (secondsLeft == 0) {
            if (!focusActive && usedPasses < maxPasses) {
                TextButton(onClick = onGrantFiveMinutes) {
                    Text(
                        "Liberar mais 5 minutos (passe ${usedPasses + 1}/$maxPasses hoje)",
                        color = blush,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium,
                    )
                }
            }
            TextButton(onClick = onPauseShieldToday) {
                Text(
                    "Pausar escudo pelo resto de hoje",
                    color = Color(0xFF778A83),
                    fontSize = 11.5.sp,
                )
            }
        }
    }
}
