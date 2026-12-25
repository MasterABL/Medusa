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
import java.io.File
import java.util.Locale

/**
 * Reprodutor do Modo Ônibus com VOZ NEURAL MASCULINA BRASILEIRA (pt-BR-AntonioNeural via /api/android/briefing?format=mp3).
 * Só cai pro TTS local offline se o celular estiver totalmente sem internet (ex.: túnel).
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
            val mp3File = File(context.cacheDir, "medusa_briefing_ptbr.mp3")
            val downloaded = withContext(Dispatchers.IO) {
                MedusaApiClient.downloadVoiceBriefingMp3(context, mp3File)
            }
            if (downloaded && mp3File.exists() && mp3File.length() > 500) {
                withContext(Dispatchers.Main) {
                    try {
                        val mp = MediaPlayer().apply {
                            setAudioAttributes(
                                AudioAttributes.Builder()
                                    .setUsage(AudioAttributes.USAGE_MEDIA)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                    .build(),
                            )
                            setDataSource(mp3File.absolutePath)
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
                        onState(true, "Falando seu resumo (voz natural PT-BR)...")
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
