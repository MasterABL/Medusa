package com.medusa.personalos

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

class PrivacyRationaleActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0xFF0F1412))
                    .padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Text(
                    text = "Medusa OS · Privacidade Health Connect",
                    color = Color(0xFF94DFC8),
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = "O Medusa lê apenas seus dados de passos, sono, batimentos cardíacos (média e em repouso), calorias ativas e treinos — inclusive em segundo plano quando autorizado — exclusivamente para atualizar sua guia Corpo e o Painel Agora. Nenhum dado é vendido ou compartilhado com terceiros.",
                    color = Color(0xFFE6EFEA),
                    fontSize = 14.sp,
                )
                Button(onClick = { finish() }) {
                    Text("Entendi")
                }
            }
        }
    }
}
