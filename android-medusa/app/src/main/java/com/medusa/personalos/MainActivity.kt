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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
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
import androidx.health.connect.client.PermissionController
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.health.HealthConnectSyncWorker
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        HealthConnectSyncWorker.schedulePeriodic(applicationContext)

        setContent {
            MedusaAndroidHome(
                initialToken = MedusaPrefs.getToken(this),
                onSaveToken = { token -> MedusaPrefs.saveToken(this, token) },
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
                onSyncNow = { HealthConnectSyncWorker.syncHealthNow(this) },
                onPollFocus = { FocusDndController.pollAndApplyPendingCommands(this) },
            )
        }
    }
}

@Composable
private fun MedusaAndroidHome(
    initialToken: String,
    onSaveToken: (String) -> Unit,
    onOpenMedusaWeb: () -> Unit,
    onOpenNotificationAccess: () -> Unit,
    onOpenDndAccess: () -> Unit,
    onToggleDnd: (Boolean) -> Boolean,
    onSyncNow: suspend () -> String,
    onPollFocus: () -> Int,
) {
    val scope = rememberCoroutineScope()
    var tokenInput by remember { mutableStateOf(initialToken) }
    var statusText by remember { mutableStateOf("Pronto para parear e sincronizar com o Medusa.") }

    val healthPermissionLauncher = rememberLauncherForActivityResult(
        contract = PermissionController.createRequestPermissionResultContract(),
    ) { granted ->
        statusText = if (granted.isNotEmpty()) {
            "Health Connect autorizado (${granted.size} permissões)!"
        } else {
            "Permissões do Health Connect não concedidas."
        }
    }

    val bg = Color(0xFF0F1412)
    val card = Color(0xFF17201C)
    val mint = Color(0xFF94DFC8)
    val sky = Color(0xFF9ACBF5)
    val lavender = Color(0xFFC6B7F5)
    val ink = Color(0xFF14221E)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bg)
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text(
            text = "Medusa OS · Android Nativo",
            color = mint,
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
        )

        Button(
            onClick = onOpenMedusaWeb,
            modifier = Modifier.fillMaxWidth(),
            colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
            shape = RoundedCornerShape(14.dp),
        ) {
            Text("Abrir Medusa (Interface Principal)", fontWeight = FontWeight.SemiBold)
        }

        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("1. Pareamento com o servidor Medusa", color = Color.White, fontWeight = FontWeight.SemiBold)
                OutlinedTextField(
                    value = tokenInput,
                    onValueChange = { tokenInput = it },
                    label = { Text("Cole a chave medusa_and_...") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Button(
                    onClick = {
                        onSaveToken(tokenInput)
                        statusText = "Chave salva neste aparelho!"
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = lavender, contentColor = ink),
                ) {
                    Text("Salvar chave")
                }
            }
        }

        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("2. Permissões Nativas (HyperOS / Android)", color = Color.White, fontWeight = FontWeight.SemiBold)
                Button(
                    onClick = onOpenNotificationAccess,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = sky, contentColor = ink),
                ) {
                    Text("Liberar leitura seletiva de notificações")
                }
                Button(
                    onClick = onOpenDndAccess,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = sky, contentColor = ink),
                ) {
                    Text("Liberar controle de Não Perturbe (Foco)")
                }
                Button(
                    onClick = { healthPermissionLauncher.launch(HealthConnectSyncWorker.REQUIRED_PERMISSIONS) },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
                ) {
                    Text("Autorizar Health Connect (Relógio / Sono / Passos)")
                }
            }
        }

        Surface(color = card, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("3. Ações & Testes imediatos", color = Color.White, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = {
                            scope.launch {
                                statusText = "Sincronizando Health Connect..."
                                statusText = withContext(Dispatchers.IO) { onSyncNow() }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = mint, contentColor = ink),
                    ) {
                        Text("Sync Saúde")
                    }
                    Button(
                        onClick = {
                            scope.launch {
                                val applied = withContext(Dispatchers.IO) { onPollFocus() }
                                statusText = "Comandos de foco aplicados: $applied"
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = lavender, contentColor = ink),
                    ) {
                        Text("Checar Foco")
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = {
                        statusText = if (onToggleDnd(true)) "Não Perturbe ativado." else "Libere a permissão de Não Perturbe acima."
                    }) {
                        Text("Testar DND ON")
                    }
                    Button(onClick = {
                        statusText = if (onToggleDnd(false)) "Não Perturbe desativado." else "Libere a permissão de Não Perturbe acima."
                    }) {
                        Text("DND OFF")
                    }
                }
            }
        }

        Text(text = statusText, color = mint, fontSize = 13.sp)
    }
}
