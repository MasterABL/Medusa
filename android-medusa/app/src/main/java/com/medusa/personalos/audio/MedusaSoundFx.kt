package com.medusa.personalos.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import com.medusa.personalos.data.MedusaPrefs
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.sin

/**
 * Micro-sons suaves sintetizados em PCM (sem arquivos pesados).
 * Estética minimalista pastel: blips calmos e agradáveis, respeitando toggle de som.
 */
object MedusaSoundFx {
    private val scope = CoroutineScope(Dispatchers.Default)

    fun playTap(context: Context) {
        if (!MedusaPrefs.isSoundsEnabled(context)) return
        playToneSequence(listOf(520.0 to 32))
    }

    fun playConfirm(context: Context) {
        if (!MedusaPrefs.isSoundsEnabled(context)) return
        playToneSequence(listOf(587.33 to 65, 880.0 to 95))
    }

    fun playFocusToggle(context: Context, enabled: Boolean) {
        if (!MedusaPrefs.isSoundsEnabled(context)) return
        if (enabled) {
            playToneSequence(listOf(660.0 to 55, 493.88 to 85))
        } else {
            playToneSequence(listOf(493.88 to 55, 660.0 to 85))
        }
    }

    private fun playToneSequence(notes: List<Pair<Double, Int>>) {
        scope.launch {
            try {
                val sampleRate = 24000
                val totalSamples = notes.sumOf { (sampleRate * it.second) / 1000 }
                val pcm = ShortArray(totalSamples)
                var offset = 0
                for ((freq, durationMs) in notes) {
                    val count = (sampleRate * durationMs) / 1000
                    for (i in 0 until count) {
                        val env = when {
                            i < count * 0.15 -> i / (count * 0.15)
                            i > count * 0.70 -> (count - i) / (count * 0.30)
                            else -> 1.0
                        }.coerceIn(0.0, 1.0)
                        val sample = sin(2.0 * PI * freq * i / sampleRate) * env * 0.18
                        pcm[offset + i] = (sample * Short.MAX_VALUE).toInt().toShort()
                    }
                    offset += count
                }

                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build(),
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build(),
                    )
                    .setBufferSizeInBytes(pcm.size * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()

                track.write(pcm, 0, pcm.size)
                track.play()
                Thread.sleep((notes.sumOf { it.second } + 60).toLong())
                track.stop()
                track.release()
            } catch (_: Exception) {
                // Silencioso caso o dispositivo bloqueie áudio em modo mudo
            }
        }
    }
}
