package com.medusa.personalos.capture

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.speech.RecognizerIntent
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.medusa.personalos.network.MedusaApiClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Locale

/**
 * Tela relâmpago (3 segundos) de Captura por Voz, Texto ou Compartilhamento (Share Sheet).
 * Quando o Abimael compartilha um comprovante Pix/fatura/PDF ou aperta "Falar / Anotar",
 * envia direto para /api/android/capture no Medusa.
 */
class QuickCaptureActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val sharedText = if (intent?.action == Intent.ACTION_SEND) {
            listOfNotNull(
                intent.getStringExtra(Intent.EXTRA_SUBJECT),
                intent.getStringExtra(Intent.EXTRA_TEXT),
            ).joinToString("\n").trim()
        } else {
            ""
        }
        val initialSource = if (intent?.action == Intent.ACTION_SEND) "share_sheet" else "quick_text"

        setContent {
            val scope = rememberCoroutineScope()
            var text by remember { mutableStateOf(sharedText) }
            var sourceType by remember { mutableStateOf(initialSource) }
            var busy by remember { mutableStateOf(false) }
            var feedback by remember {
                mutableStateOf(
                    if (sharedText.isNotBlank()) "Conteúdo compartilhado pronto para enviar ao Medusa."
                    else "Fale no microfone ou digite um gasto, tarefa ou lembrete.",
                )
            }

            val voiceLauncher = rememberLauncherForActivityResult(
                contract = ActivityResultContracts.StartActivityForResult(),
            ) { result ->
                if (result.resultCode == Activity.RESULT_OK) {
                    val spoken = result.data
                        ?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
                        ?.firstOrNull()
                        .orEmpty()
                    if (spoken.isNotBlank()) {
                        text = spoken
                        sourceType = "voice"
                        feedback = "Voz reconhecida! Toque em Enviar pro Medusa."
                    }
                }
            }

            val bg = Color(0xFF0F1412)
            val mint = Color(0xFF94DFC8)
            val lavender = Color(0xFFC6B7F5)
            val ink = Color(0xFF14221E)

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .background(bg)
                    .statusBarsPadding()
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text(
                    text = "Captura Rápida · Medusa",
                    color = mint,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = "Ex.: \"Gastei 15 reais no almoço\" ou \"Lembrar da prova sexta\"",
                    color = Color(0xFF9FB0A8),
                    fontSize = 12.sp,
                )

                OutlinedTextField(
                    value = text,
                    onValueChange = { text = it },
                    label = { Text("O que você quer guardar?") },
                    minLines = 4,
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

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(
                        onClick = {
                            val voiceIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                                putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale("pt", "BR").toLanguageTag())
                                putExtra(RecognizerIntent.EXTRA_PROMPT, "Fale agora para o Medusa...")
                            }
                            try {
                                voiceLauncher.launch(voiceIntent)
                            } catch (_: Exception) {
                                feedback = "Reconhecimento de voz não disponível neste aparelho."
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = lavender, contentColor = ink),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Falar agora", fontWeight = FontWeight.SemiBold)
                    }

                    Button(
                        enabled = !busy && text.isNotBlank(),
                        onClick = {
                            busy = true
                            feedback = "Enviando pro Medusa..."
                            scope.launch {
                                val (ok, msg) = withContext(Dispatchers.IO) {
                                    MedusaApiClient.postQuickCapture(
                                        context = this@QuickCaptureActivity,
                                        text = text,
                                        sourceType = sourceType,
                                    )
                                }
                                busy = false
                                feedback = msg
                                if (ok) {
                                    text = ""
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(if (busy) "Enviando..." else "Enviar", fontWeight = FontWeight.SemiBold)
                    }
                }

                Surface(color = Color(0xFF17201C), shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                    Text(text = feedback, color = mint, fontSize = 13.sp, modifier = Modifier.padding(12.dp))
                }

                Button(
                    onClick = { finish() },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF24302B), contentColor = Color.White),
                ) {
                    Text("Fechar")
                }
            }
        }
    }
}
