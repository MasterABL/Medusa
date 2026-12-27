package com.medusa.personalos.finance

data class DetectedBankPurchase(
    val bankName: String,
    val amount: Double,
    val merchant: String,
)

/**
 * Parser 100% local v1.6.1 (Onda 1 — blindado contra falsos positivos e falsos negativos):
 * - NUNCA registra: compra não aprovada/recusada/negada/cancelada, estorno/reembolso,
 *   fatura fechada/vencimento/pagamento de fatura, aumento de limite, Pix recebido ou códigos OTP.
 * - NUNCA descarta compra aprovada só porque a notificação informa "limite disponível" no final.
 * - Limpa "no cartão de crédito/débito" antes de extrair o estabelecimento real.
 */
object BankNotificationParser {
    private val bankMap = mapOf(
        "com.nu.production" to "Nubank",
        "br.com.intermedium" to "Inter",
        "com.picpay" to "PicPay",
    )

    fun isBankPackage(packageName: String): Boolean = packageName in bankMap

    // Sinais claros de gasto real efetuado (sem "fatura"!)
    private val purchaseHints = Regex(
        pattern = "(compra\\s+(aprovada|realizada|no\\s+cr[eé]dito|no\\s+d[eé]bito|de\\s+r\\$)|pix\\s+enviado|transfer[eê]ncia\\s+enviada|voc[eê]\\s+pagou|voc[eê]\\s+gastou|pagamento\\s+aprovado|pagamento\\s+via\\s+pix)",
        option = RegexOption.IGNORE_CASE,
    )

    // Bloqueio rígido de falsos positivos (sem bloquear "limite disponível" de compras aprovadas!)
    private val ignoreHints = Regex(
        pattern = "(n[aã]o\\s+aprovad|recusad|negad|cancelad|estorn|reembols|fatura\\s+fechad|sua\\s+fatura|fatura\\s+do\\s+cart[aã]o|fatura\\s+vence|vence\\s+em|vencimento|pagamento\\s+da\\s+fatura|pagamento\\s+de\\s+fatura|limite\\s+aprovad|limite\\s+aumentad|novo\\s+limite|recebeu\\s+um\\s+pix|pix\\s+recebido|voc[eê]\\s+recebeu|dep[oó]sito|cashback|c[oó]digo|token|\\botp\\b|senha|promo[çc][ãa]o|oferta|parcelar\\s+sua\\s+fatura)",
        option = RegexOption.IGNORE_CASE,
    )

    private val brlRegex = Regex("R\\$\\s*(\\d{1,3}(?:\\.\\d{3})*,\\d{2}|\\d+,\\d{2})")

    // Remove frases intermediárias do cartão antes de extrair o nome da loja
    private val cardPhraseCleanup = Regex(
        pattern = "(no\\s+cart[aã]o(\\s+de\\s+(cr[eé]dito|d[eé]bito))?|na\\s+fun[çc][aã]o\\s+(cr[eé]dito|d[eé]bito)|no\\s+(cr[eé]dito|d[eé]bito)|via\\s+pix|com\\s+seu\\s+cart[aã]o)",
        option = RegexOption.IGNORE_CASE,
    )

    private val merchantRegex = Regex(
        pattern = "(?:\\bem\\b|\\bpara\\b|\\bno\\b|\\bna\\b)\\s+([A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ\\s&.\\-*]{1,36})",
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

        // Corta trecho pós-"limite disponível" e frases do cartão para achar o estabelecimento real
        val textBeforeLimit = text.split(Regex("limite\\s+dispon[ií]vel", RegexOption.IGNORE_CASE)).firstOrNull() ?: text
        val cleaned = cardPhraseCleanup.replace(textBeforeLimit, " ")
        val rawMerchant = merchantRegex.find(cleaned)?.groupValues?.getOrNull(1)?.trim()
            ?.trimEnd('.', ',', ';', '-', ' ')
            ?: title.take(36).ifBlank { "Compra $bank" }
        val merchant = rawMerchant.replace(Regex("\\s+"), " ").trim().take(48)

        return DetectedBankPurchase(bankName = bank, amount = amount, merchant = merchant)
    }
}
