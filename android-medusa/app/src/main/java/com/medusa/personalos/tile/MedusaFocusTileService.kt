package com.medusa.personalos.tile

import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.medusa.personalos.focus.FocusDndController

/**
 * Botão rápido na cortina de notificações do Xiaomi (junto com Wi-Fi e Lanterna).
 * 1 toque liga ou desliga o Modo Foco (Não Perturbe) sem precisar abrir o app!
 */
class MedusaFocusTileService : TileService() {

    override fun onStartListening() {
        super.onStartListening()
        refreshTile()
    }

    override fun onClick() {
        super.onClick()
        val currentlyActive = qsTile?.state == Tile.STATE_ACTIVE
        val toggled = FocusDndController.setDoNotDisturb(applicationContext, !currentlyActive)
        if (toggled) {
            qsTile?.state = if (!currentlyActive) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
            qsTile?.label = if (!currentlyActive) "Foco ON" else "Foco Medusa"
            qsTile?.updateTile()
        }
    }

    private fun refreshTile() {
        val tile = qsTile ?: return
        tile.label = "Foco Medusa"
        if (!FocusDndController.hasPermission(applicationContext)) {
            tile.state = Tile.STATE_UNAVAILABLE
        } else {
            tile.state = if (FocusDndController.isDoNotDisturbActive(applicationContext)) {
                Tile.STATE_ACTIVE
            } else {
                Tile.STATE_INACTIVE
            }
        }
        tile.updateTile()
    }
}
