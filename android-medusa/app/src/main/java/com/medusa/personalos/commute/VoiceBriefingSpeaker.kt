package com.medusa.personalos.commute

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.speech.tts.TextToSpeech
import com.medusa.personalos.network.MedusaApiClient
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Locale

/**
 * Reprodutor do Modo Ônibus com VOZ MASCULINA BRASILEIRA ULTRA-NATURAL (Gemini TTS via /api/android/briefing?format=audio).
 * Suporta WAV (Gemini TTS) e MP3 (contingência), só caindo pro TTS offline do celular se estiver sem internet.
 */
class VoiceBriefingSpeaker(private val context: Context) {
    private var mediaPlayer: MediaPlayer? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                tts?.language = Locale("pt", "BR")
                tts?.setSpeechRate(1.02f)
                ttsReady = true
            }
        }
    }

    fun playNeuralBriefing(
        scope: CoroutineScope,
        onState: (playing: Boolean, statusMessage: String) -> Unit,
    ) {
        stop()
        onState(true, "Preparando voz brasileira natural...")
        scope.launch {
            val result = withContext(Dispatchers.IO) {
                MedusaApiClient.downloadVoiceBriefingAudio(context, context.cacheDir)
            }
            val audioFile = result?.first
            val engine = result?.second.orEmpty()
            if (audioFile != null && audioFile.exists() && audioFile.length() > 500) {
                withContext(Dispatchers.Main) {
                    try {
                        val mp = MediaPlayer().apply {
                            setAudioAttributes(
                                AudioAttributes.Builder()
                                    .setUsage(AudioAttributes.USAGE_MEDIA)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                    .build(),
                            )
                            setDataSource(audioFile.absolutePath)
                            setOnCompletionListener {
                                onState(false, "Resumo concluído.")
                            }
                            setOnErrorListener { _, _, _ ->
                                onState(false, "Erro ao reproduzir áudio.")
                                true
                            }
                            prepare()
                            start()
                        }
                        mediaPlayer = mp
                        val label = if (engine.startsWith("gemini")) "Falando com voz Gemini PT-BR..." else "Falando seu resumo (PT-BR)..."
                        onState(true, label)
                    } catch (_: Exception) {
                        fallbackOfflineSpeak(scope, onState)
                    }
                }
            } else {
                fallbackOfflineSpeak(scope, onState)
            }
        }
    }

    private fun fallbackOfflineSpeak(
        scope: CoroutineScope,
        onState: (playing: Boolean, statusMessage: String) -> Unit,
    ) {
        scope.launch {
            val text = withContext(Dispatchers.IO) { MedusaApiClient.fetchVoiceBriefing(context) }
            if (!text.isNullOrBlank() && ttsReady) {
                tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "medusa_offline_briefing")
                onState(true, "Reproduzindo em modo offline...")
            } else {
                onState(false, "Conecte sua chave para ouvir o resumo do dia.")
            }
        }
    }

    fun stop() {
        try {
            mediaPlayer?.stop()
            mediaPlayer?.release()
        } catch (_: Exception) {
        }
        mediaPlayer = null
        try {
            tts?.stop()
        } catch (_: Exception) {
        }
    }

    fun shutdown() {
        stop()
        try {
            tts?.shutdown()
        } catch (_: Exception) {
        }
        tts = null
    }
}
