package com.medusa.personalos.commute

import android.content.Context
import android.speech.tts.TextToSpeech
import java.util.Locale

class VoiceBriefingSpeaker(context: Context) {
    private var tts: TextToSpeech? = null
    private var ready = false
    private var pendingText: String? = null

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                tts?.language = Locale("pt", "BR")
                tts?.setSpeechRate(1.05f)
                ready = true
                pendingText?.let {
                    tts?.speak(it, TextToSpeech.QUEUE_FLUSH, null, "medusa_briefing")
                    pendingText = null
                }
            }
        }
    }

    fun speak(text: String) {
        if (ready) {
            tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "medusa_briefing")
        } else {
            pendingText = text
        }
    }

    fun stop() {
        tts?.stop()
    }

    fun shutdown() {
        tts?.stop()
        tts?.shutdown()
        tts = null
    }
}
