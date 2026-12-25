package com.medusa.personalos.finance

data class DetectedBankPurchase(
    val bankName: String,
    val amount: Double,
    val merchant: String,
)

/**
 * Parser 100% local (roda no celular antes de qualquer envio) para compras/Pix
 * no Inter, Nubank e PicPay. Nunca extrai OTP/senhas e só dispara em compras reais.
 */
object BankNotificationParser {
    private val bankMap = mapOf(
        "com.nu.production" to "Nubank",
        "br.com.intermedium" to "Inter",
        "com.picpay" to "PicPay",
    )

    private val purchaseHints = Regex(
        pattern = "(compra|aprovada|cr[eé]dito|d[eé]bito|pix enviado|pagamento realizado|voc[eê] pagou|gastou|fatura|transfer[eê]ncia enviada)",
        option = RegexOption.IGNORE_CASE,
    )

    private val ignoreHints = Regex(
        pattern = "(recebeu um pix|pix recebido|dep[oó]sito|cashback|c[oó]digo|token|otp|senha|promo[çc][ãa]o|oferta|limite dispon[ií]vel)",
        option = RegexOption.IGNORE_CASE,
    )

    private val brlRegex = Regex("R\\$\\s*(\\d{1,3}(?:\\.\\d{3})*,\\d{2}|\\d+,\\d{2})")
    private val merchantRegex = Regex(
        pattern = "(?:em|para|no|na)\\s+([A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ\\s&.\\-]{1,36})",
        option = RegexOption.IGNORE_CASE,
    )

    fun parse(packageName: String, title: String, text: String): DetectedBankPurchase? {
        val bank = bankMap[packageName] ?: return null
        val full = "$title $text"
        if (ignoreHints.containsMatchIn(full)) return null
        if (!purchaseHints.containsMatchIn(full)) return null

        val match = brlRegex.find(full) ?: return null
        val rawNum = match.groupValues[1].replace(".", "").replace(",", ".")
        val amount = rawNum.toDoubleOrNull() ?: return null
        if (amount <= 0.0 || amount > 100000.0) return null

        val rawMerchant = merchantRegex.find(text)?.groupValues?.getOrNull(1)?.trim()
            ?: title.take(36).ifBlank { "Compra $bank" }
        val merchant = rawMerchant.replace(Regex("\\s+"), " ").trim().take(48)

        return DetectedBankPurchase(bankName = bank, amount = amount, merchant = merchant)
    }
}
