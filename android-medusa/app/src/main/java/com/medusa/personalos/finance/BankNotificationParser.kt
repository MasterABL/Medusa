package com.medusa.personalos.finance

data class DetectedBankPurchase(
    val bankName: String,
    val amount: Double,
    val merchant: String,
)

/**
 * Parser 100% local v1.7.1 (Blindado para Mercado Pago, Mercado Livre, NBSP e multi-bancos):
 * - NUNCA registra: compra não aprovada/recusada/negada/cancelada, estorno/reembolso,
 *   fatura fechada/vencimento/pagamento de fatura, aumento de limite, Pix recebido, depósito ou códigos OTP.
 * - Aceita espaço inseparável (\u00A0 / \u202F) usado pelo NumberFormat PT-BR do Android.
 * - Limpa "no valor de R$..." e frases de cartão antes de extrair o estabelecimento real.
 */
object BankNotificationParser {
    private val bankMap = mapOf(
        "com.nu.production" to "Nubank",
        "br.com.intermedium" to "Inter",
        "com.picpay" to "PicPay",
        "com.mercadopago.wallet" to "Mercado Pago",
        "com.mercadolibre" to "Mercado Livre",
        "com.google.android.apps.walletnfcrel" to "Google Wallet",
        "com.itau" to "Itaú",
        "com.bradesco" to "Bradesco",
        "com.santander.app" to "Santander",
    )

    fun isBankPackage(packageName: String): Boolean = packageName in bankMap

    // Normaliza espaço inseparável (\u00A0) e estreito (\u202F) para espaço comum antes de casar frases
    private val nbspRegex = Regex("[\\u00A0\\u202F]+")

    // Sinais claros de gasto real efetuado (Mercado Pago, Mercado Livre, Inter, Nubank, PicPay e bancos)
    private val purchaseHints = Regex(
        pattern = "(compra\\s+(aprovada|realizada|confirmada|no\\s+cr[eé]dito|no\\s+d[eé]bito|de\\s+r\\$|no\\s+valor\\s+de)|pix\\s+enviado|voc[eê]\\s+fez\\s+um\\s+pix|voc[eê]\\s+enviou\\s+um\\s+pix|transfer[eê]ncia\\s+(enviada|realizada)|voc[eê]\\s+pagou|pagou\\s+com|pagou\\s+r\\$|voc[eê]\\s+gastou|pagamento\\s+(aprovado|confirmado|realizado|conclu[ií]do|via\\s+pix)|d[eé]bito\\s+de)",
        option = RegexOption.IGNORE_CASE,
    )

    // Bloqueio rígido de falsos positivos (sem palavras genéricas como "cashback", "oferta" ou "sua fatura" solta)
    private val ignoreHints = Regex(
        pattern = "(n[aã]o\\s+aprovad|recusad|negad|cancelad|estorn|reembols|fatura\\s+fechad|fatura\\s+do\\s+cart[aã]o|fatura\\s+vence|vence\\s+em|vencimento|pagamento\\s+da\\s+fatura|pagamento\\s+de\\s+fatura|parcelar\\s+sua\\s+fatura|limite\\s+aprovad|limite\\s+aumentad|novo\\s+limite|recebeu\\s+um\\s+pix|pix\\s+recebido|voc[eê]\\s+recebeu|dep[oó]sito|c[oó]digo|token|\\botp\\b|senha)",
        option = RegexOption.IGNORE_CASE,
    )

    // Suporta espaço normal, NBSP (\u00A0) e narrow NBSP (\u202F) do NumberFormat PT-BR do Android
    private val brlRegex = Regex("R\\$[\\s\\u00A0\\u202F]*(\\d{1,3}(?:\\.\\d{3})*,\\d{2}|\\d+,\\d{2})")

    // Remove "no valor de R$..." e valores soltos antes de extrair a loja para nunca capturar "no valor de R"
    private val amountPhraseCleanup = Regex(
        pattern = "(?:\\bno\\s+valor\\s+de\\s+|\\bvalor\\s+de\\s+|\\bde\\s+)?R\\$[\\s\\u00A0\\u202F]*(?:\\d{1,3}(?:\\.\\d{3})*,\\d{2}|\\d+,\\d{2})",
        option = RegexOption.IGNORE_CASE,
    )

    // Remove frases intermediárias do cartão/meio de pagamento antes de extrair o nome da loja
    private val cardPhraseCleanup = Regex(
        pattern = "(no\\s+cart[aã]o(\\s+(de\\s+(cr[eé]dito|d[eé]bito)|final\\s+\\d{4}))?|com\\s+(seu\\s+)?cart[aã]o(\\s+(de\\s+(cr[eé]dito|d[eé]bito)|final\\s+\\d{4}))?|na\\s+fun[çc][aã]o\\s+(cr[eé]dito|d[eé]bito)|no\\s+(cr[eé]dito|d[eé]bito)|via\\s+pix|com\\s+saldo(\\s+em\\s+conta)?|pelo\\s+app|no\\s+app)",
        option = RegexOption.IGNORE_CASE,
    )

    private val merchantRegex = Regex(
        pattern = "(?:\\bem\\b|\\bpara\\b|\\bno\\b|\\bna\\b)\\s+([A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ\\s&.\\-*]{1,36})",
        option = RegexOption.IGNORE_CASE,
    )

    private val invalidMerchantRegex = Regex(
        pattern = "^((?:no\\s+)?valor(\\s+de)?(?:\\s+r\\$?)?|r\\$?|real|reais)$",
        option = RegexOption.IGNORE_CASE,
    )

    private fun extractMerchant(source: String): String? {
        if (source.isBlank()) return null
        val textBeforeLimit = source.split(Regex("limite\\s+dispon[ií]vel", RegexOption.IGNORE_CASE)).firstOrNull() ?: source
        val withoutAmount = amountPhraseCleanup.replace(textBeforeLimit, " ")
        val cleaned = cardPhraseCleanup.replace(withoutAmount, " ")
            .replace(Regex("\\s+"), " ")
            .trim()
        val matched = merchantRegex.find(cleaned)?.groupValues?.getOrNull(1)?.trim() ?: return null
        // Corta frases adicionais após ponto final (preservando abreviações curtas como "Dr. ")
        val firstSentence = matched.split(Regex("\\.\\s+")).let { parts ->
            if (parts.size > 1 && parts[0].length >= 4) parts[0] else matched
        }
        val normalized = firstSentence
            .trimEnd('.', ',', ';', '-', ' ')
            .replace(Regex("\\s+"), " ")
            .trim()
        if (normalized.isBlank() || invalidMerchantRegex.matches(normalized)) return null
        return normalized.take(48)
    }

    fun parse(packageName: String, title: String, text: String): DetectedBankPurchase? {
        val bank = bankMap[packageName] ?: return null
        val normTitle = nbspRegex.replace(title, " ").trim()
        val normText = nbspRegex.replace(text, " ").trim()
        val full = "$normTitle $normText".trim()
        if (full.isBlank()) return null

        if (ignoreHints.containsMatchIn(full)) return null
        if (!purchaseHints.containsMatchIn(full)) return null

        val match = brlRegex.find("$title $text") ?: brlRegex.find(full) ?: return null
        val rawNum = match.groupValues[1].replace(".", "").replace(",", ".")
        val amount = rawNum.toDoubleOrNull() ?: return null
        if (amount <= 0.0 || amount > 100000.0) return null

        val merchant = extractMerchant(normText)
            ?: extractMerchant(normTitle)
            ?: normTitle.take(36).ifBlank { "Compra $bank" }

        return DetectedBankPurchase(bankName = bank, amount = amount, merchant = merchant)
    }
}
