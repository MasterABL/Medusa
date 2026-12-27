package com.medusa.personalos.finance

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class BankNotificationParserTest {

    @Test
    fun parsesMercadoPagoWithNbspAndNoValorDe() {
        val parsed = BankNotificationParser.parse(
            packageName = "com.mercadopago.wallet",
            title = "Pagamento confirmado",
            text = "Compra no valor de R$\u00A089,90 em Mercado Livre com saldo em conta.",
        )
        assertNotNull(parsed)
        assertEquals("Mercado Pago", parsed!!.bankName)
        assertEquals(89.90, parsed.amount, 0.001)
        assertEquals("Mercado Livre", parsed.merchant)
    }

    @Test
    fun parsesMercadoLivreWithNarrowNbsp() {
        val parsed = BankNotificationParser.parse(
            packageName = "com.mercadolibre",
            title = "Compra confirmada",
            text = "Você pagou R$\u202F1.249,90 em Loja Oficial Xiaomi.",
        )
        assertNotNull(parsed)
        assertEquals("Mercado Livre", parsed!!.bankName)
        assertEquals(1249.90, parsed.amount, 0.001)
        assertEquals("Loja Oficial Xiaomi", parsed.merchant)
    }

    @Test
    fun parsesPixAndDebitFormatsAcrossBanks() {
        val pix = BankNotificationParser.parse(
            packageName = "com.mercadopago.wallet",
            title = "Você fez um Pix",
            text = "Transferência realizada no valor de R$\u00A045,00 para Padaria Central",
        )
        assertNotNull(pix)
        assertEquals(45.0, pix!!.amount, 0.001)
        assertEquals("Padaria Central", pix.merchant)

        val inter = BankNotificationParser.parse(
            packageName = "br.com.intermedium",
            title = "Compra aprovada",
            text = "Débito de R$ 28,50 em DROGASIL 1234. Você ganhou cashback! Limite disponível: R$ 1.500,00",
        )
        assertNotNull(inter)
        assertEquals("Inter", inter!!.bankName)
        assertEquals(28.50, inter.amount, 0.001)
        assertEquals("DROGASIL 1234", inter.merchant)

        val itau = BankNotificationParser.parse(
            packageName = "com.itau",
            title = "Compra aprovada",
            text = "Compra aprovada no cartão final 4321 no valor de R$ 19,90 em UBER *TRIP. Veja na sua fatura.",
        )
        assertNotNull(itau)
        assertEquals("Itaú", itau!!.bankName)
        assertEquals(19.90, itau.amount, 0.001)
        assertEquals("UBER *TRIP", itau.merchant)
    }

    @Test
    fun neverCapturesNoValorDeRAsMerchant() {
        val parsed = BankNotificationParser.parse(
            packageName = "com.mercadopago.wallet",
            title = "Mercado Pago",
            text = "Pagamento realizado no valor de R$\u00A064,00",
        )
        assertNotNull(parsed)
        assertEquals(64.0, parsed!!.amount, 0.001)
        assertEquals("Mercado Pago", parsed.merchant)
    }

    @Test
    fun blocksFalsePositivesStrictly() {
        val blockedSamples = listOf(
            Triple("com.nu.production", "Compra não aprovada", "Compra de R$ 120,00 em Loja X não aprovada"),
            Triple("com.nu.production", "Compra recusada", "Sua compra de R$ 50,00 foi recusada"),
            Triple("com.mercadopago.wallet", "Compra cancelada", "Pagamento de R$ 89,90 cancelado"),
            Triple("com.mercadopago.wallet", "Estorno confirmado", "Reembolso de R$ 89,90 na sua conta"),
            Triple("com.nu.production", "Fatura fechada", "Sua fatura fechada de R$ 980,00 vence em 10/05"),
            Triple("br.com.intermedium", "Pagamento da fatura", "Pagamento da fatura de R$ 500,00 confirmado"),
            Triple("com.itau", "Parcelar sua fatura", "Você pagou R$ 200,00? Pode parcelar sua fatura"),
            Triple("com.mercadopago.wallet", "Pix recebido", "Você recebeu um Pix de R$ 300,00 de João"),
            Triple("com.picpay", "Depósito confirmado", "Depósito de R$ 150,00 na conta"),
            Triple("com.nu.production", "Código de verificação", "Seu código OTP para aprovar compra de R$ 99,00 é 482910"),
        )
        for ((pkg, title, text) in blockedSamples) {
            assertNull("Should block: $title / $text", BankNotificationParser.parse(pkg, title, text))
        }
    }
}
