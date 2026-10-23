package com.expensemate.app

import java.security.MessageDigest
import java.util.Locale
import java.util.regex.Pattern

/**
 * On-device notification parser for Automatic Expense Detection.
 *
 * This is a native port of the server's reference parser
 * (server/src/services/notificationParser.ts) and MUST stay behaviourally in
 * sync with it. It extracts ONLY structured fields from a payment notification;
 * the raw notification text is never persisted or transmitted.
 *
 * Output is a [SanitizedDetection] containing the minimum data required to
 * stage a pending expense for the user to review.
 */
object DetectionParser {

    /** Apps we trust to emit payment notifications. */
    private val KNOWN_PAYMENT_PACKAGES = setOf(
        "com.phonepe.app",
        "net.one97.paytm",
        "com.google.android.apps.nbu.paisa.user", // Google Pay
        "in.org.npci.upiapp",                      // BHIM
        "com.amazon.mShop.android.shopping",
        "com.microsoft.teams",                     // generic fallback apps
        "com.dbs.in.digitalbank",
        "com.sbi.SBIFreedomPlus",
        "com.csam.icici.bank.imobile",
        "com.hdfcbank.android.now",
        "com.google.android.apps.messaging",       // Google Messages (Bank SMS)
        "com.samsung.android.messaging",           // Samsung Messages (Bank SMS)
        "com.android.mms"                          // Default Messaging (Bank SMS)
    )

    private val AMOUNT_PATTERN = Pattern.compile(
        "(?:₹|rs\\.?|inr|\\$|€|£|¥)\\s?([0-9][0-9,]*\\.?[0-9]{0,2})",
        Pattern.CASE_INSENSITIVE
    )
    private val DECIMAL_AMOUNT_PATTERN = Pattern.compile("\\b([0-9][0-9,]*\\.[0-9]{2})\\b")

    private val OUTGOING = Pattern.compile(
        "\\b(paid|sent|debited|spent|transferred|purchase[d]?|payment of|payment to)\\b",
        Pattern.CASE_INSENSITIVE
    )
    private val INCOMING = Pattern.compile(
        "\\b(received|credited|refund|cashback received|money received)\\b",
        Pattern.CASE_INSENSITIVE
    )
    private val FAILED = Pattern.compile(
        "\\b(failed|declined|cancelled|could not|unsuccessful|not completed)\\b",
        Pattern.CASE_INSENSITIVE
    )
    private val REQUEST = Pattern.compile(
        "\\b(request(ed)?|collect request|has requested|asking for)\\b",
        Pattern.CASE_INSENSITIVE
    )
    private val PROMO = Pattern.compile(
        "\\b(offer|cashback offer|discount|flat \\d+% off|coupon|win|sale|deal)\\b",
        Pattern.CASE_INSENSITIVE
    )
    private val BALANCE = Pattern.compile(
        "\\b(balance|available balance|a/c balance|account balance)\\b",
        Pattern.CASE_INSENSITIVE
    )
    private val REFUND = Pattern.compile("\\brefund\\b", Pattern.CASE_INSENSITIVE)

    private val MERCHANT_PATTERNS = listOf(
        Pattern.compile("paid\\s+to\\s+([A-Za-z0-9&.,'\\- ]{2,40})", Pattern.CASE_INSENSITIVE),
        Pattern.compile("payment\\s+to\\s+([A-Za-z0-9&.,'\\- ]{2,40})", Pattern.CASE_INSENSITIVE),
        Pattern.compile("sent\\s+to\\s+([A-Za-z0-9&.,'\\- ]{2,40})", Pattern.CASE_INSENSITIVE),
        Pattern.compile("at\\s+([A-Za-z0-9&.,'\\- ]{2,40})\\s+via", Pattern.CASE_INSENSITIVE),
        Pattern.compile("to\\s+([A-Za-z0-9&.,'\\- ]{2,40})", Pattern.CASE_INSENSITIVE)
    )

    data class SanitizedDetection(
        val amount: Double?,
        val currency: String,
        val merchant: String?,
        val transactionDate: String?,
        val suggestedCategoryName: String?,
        val paymentMethod: String?,
        val sourceApp: String,
        val sourceAppLabel: String,
        val confidence: String,
        val dedupeKey: String,
        val contentHash: String?,
        val parserId: String
    )

    fun isKnownPaymentApp(packageName: String): Boolean =
        KNOWN_PAYMENT_PACKAGES.contains(packageName)

    /**
     * Parse a single notification. Returns null when it is not a confident
     * outgoing expense candidate.
     */
    fun parse(
        packageName: String,
        appLabel: String,
        title: String,
        text: String,
        postTimeMillis: Long,
        notificationKey: String
    ): SanitizedDetection? {
        val haystack = "$title $text"

        val classification = classify(haystack)
        if (classification != "payment_sent") return null

        val amount = extractAmount(text) ?: extractAmount(title) ?: return null
        val merchant = extractMerchant(haystack)
        val category = suggestCategory(merchant, haystack)
        val paymentMethod = detectPaymentMethod(haystack)

        val confidence = when {
            merchant != null && amount > 0 -> "high"
            amount > 0 -> "medium"
            else -> "low"
        }

        return SanitizedDetection(
            amount = amount,
            currency = extractCurrency(text) ?: "₹",
            merchant = merchant,
            transactionDate = isoDate(postTimeMillis),
            suggestedCategoryName = category,
            paymentMethod = paymentMethod,
            sourceApp = packageName,
            sourceAppLabel = appLabel,
            confidence = confidence,
            dedupeKey = dedupeKey(packageName, notificationKey),
            contentHash = contentHash(packageName, classification, amount, merchant, postTimeMillis),
            parserId = "android-notification-v1"
        )
    }

    fun classify(text: String): String = when {
        REFUND.matcher(text).find() -> "refund"
        REQUEST.matcher(text).find() -> "request"
        FAILED.matcher(text).find() -> "failed"
        BALANCE.matcher(text).find() && !OUTGOING.matcher(text).find() -> "balance"
        PROMO.matcher(text).find() && !OUTGOING.matcher(text).find() -> "promo"
        INCOMING.matcher(text).find() && !OUTGOING.matcher(text).find() -> "payment_received"
        OUTGOING.matcher(text).find() -> "payment_sent"
        else -> "unknown"
    }

    fun extractAmount(text: String): Double? {
        val m = AMOUNT_PATTERN.matcher(text)
        if (m.find()) {
            val value = m.group(1)?.replace(",", "")?.toDoubleOrNull()
            if (value != null && value > 0) return round2(value)
        }
        val d = DECIMAL_AMOUNT_PATTERN.matcher(text)
        if (d.find()) {
            val value = d.group(1)?.replace(",", "")?.toDoubleOrNull()
            if (value != null && value > 0) return round2(value)
        }
        return null
    }

    private fun extractCurrency(text: String): String? = when {
        text.contains("₹") -> "₹"
        text.contains("$") -> "$"
        text.contains("€") -> "€"
        text.contains("£") -> "£"
        text.contains("¥") -> "¥"
        else -> null
    }

    fun extractMerchant(text: String): String? {
        for (pattern in MERCHANT_PATTERNS) {
            val m = pattern.matcher(text)
            if (m.find()) {
                val raw = m.group(1)?.trim() ?: continue
                val cleaned = raw
                    .replace(Regex("\\s+via.*$", RegexOption.IGNORE_CASE), "")
                    .replace(Regex("\\s+using.*$", RegexOption.IGNORE_CASE), "")
                    .trim()
                    .trimEnd('.', ',', ' ')
                if (cleaned.length >= 2) return cleaned.take(80)
            }
        }
        return null
    }

    fun suggestCategory(merchant: String?, text: String): String? {
        val hay = "${merchant ?: ""} $text".lowercase(Locale.ROOT)
        return when {
            Regex("zomato|swiggy|cafe|coffee|restaurant|pizza|food|dining|dominos|kfc|mcdonald").containsMatchIn(hay) ->
                "Food & Dining"
            Regex("uber|ola|rapido|metro|fuel|petrol|diesel|train|flight|bus|taxi").containsMatchIn(hay) ->
                "Transportation"
            Regex("amazon|flipkart|myntra|ajio|store|mart|shop|electronics|croma").containsMatchIn(hay) ->
                "Shopping & Electronics"
            Regex("electric|water|gas|bill|recharge|broadband|utility|dth|postpaid").containsMatchIn(hay) ->
                "Utilities"
            Regex("hospital|pharmacy|clinic|medical|apollo|medicine|health").containsMatchIn(hay) ->
                "Healthcare"
            Regex("netflix|spotify|prime|movie|pvr|game|entertain").containsMatchIn(hay) ->
                "Entertainment"
            else -> "Other Expenses"
        }
    }

    private fun detectPaymentMethod(text: String): String? = when {
        Regex("\\bupi\\b", RegexOption.IGNORE_CASE).containsMatchIn(text) -> "UPI"
        Regex("credit card|debit card|\\bcard\\b", RegexOption.IGNORE_CASE).containsMatchIn(text) -> "Card"
        Regex("wallet", RegexOption.IGNORE_CASE).containsMatchIn(text) -> "Wallet"
        Regex("net ?banking|imps|neft", RegexOption.IGNORE_CASE).containsMatchIn(text) -> "Netbanking"
        else -> null
    }

    private fun dedupeKey(packageName: String, notificationKey: String): String =
        sha1("$packageName|$notificationKey")

    private fun contentHash(
        packageName: String,
        classification: String,
        amount: Double?,
        merchant: String?,
        postTimeMillis: Long
    ): String {
        val minute = postTimeMillis / 60000
        return sha1("$packageName|$classification|$amount|${merchant ?: ""}|$minute")
    }

    private fun round2(value: Double): Double = Math.round(value * 100.0) / 100.0

    private fun isoDate(millis: Long): String {
        val fmt = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US)
        fmt.timeZone = java.util.TimeZone.getDefault()
        return fmt.format(java.util.Date(millis))
    }

    private fun sha1(input: String): String {
        val bytes = MessageDigest.getInstance("SHA-1").digest(input.toByteArray(Charsets.UTF_8))
        return bytes.joinToString("") { "%02x".format(it) }
    }
}
