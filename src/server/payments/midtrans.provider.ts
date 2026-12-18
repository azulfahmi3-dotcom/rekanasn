import crypto from "crypto";
import type { TransactionStatus } from "@prisma/client";
import type {
  CreateCheckoutParams,
  CreateCheckoutResult,
  ParsedWebhookEvent,
  PaymentProvider,
} from "./types";

const ENABLED_PAYMENT_METHODS = [
  "other_qris",
  "gopay",
  "shopeepay",
  "bca_va",
  "bni_va",
  "bri_va",
  "permata_va",
  "echannel",
];

/**
 * Pure helper untuk verifikasi signature Midtrans (SHA-512 + timingSafeEqual).
 * Dapat diuji secara terisolasi lewat Vitest.
 */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
  serverKey: string;
}): boolean {
  if (
    !params.orderId ||
    !params.statusCode ||
    !params.grossAmount ||
    !params.signatureKey ||
    !params.serverKey
  ) {
    return false;
  }

  const expected = crypto
    .createHash("sha512")
    .update(
      `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`
    )
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(params.signatureKey.toLowerCase(), "utf8");
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): TransactionStatus {
  const txStatus = transactionStatus.toLowerCase();
  const fraud = (fraudStatus ?? "").toLowerCase();

  if (txStatus === "capture") {
    return fraud === "challenge" ? "PENDING" : "SETTLEMENT";
  }
  if (txStatus === "settlement") return "SETTLEMENT";
  if (txStatus === "pending") return "PENDING";
  if (txStatus === "deny") return "DENY";
  if (txStatus === "expire") return "EXPIRE";
  if (txStatus === "cancel") return "CANCEL";
  if (txStatus === "refund" || txStatus === "partial_refund") return "REFUND";
  return "PENDING";
}

export class MidtransSnapProvider implements PaymentProvider {
  readonly providerType = "MIDTRANS" as const;

  private getServerKey(): string {
    const key = process.env.MIDTRANS_SERVER_KEY;
    if (!key) {
      throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi pada server.");
    }
    return key;
  }

  private getSnapApiUrl(): string {
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
    return isProd
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  }

  async createCheckout(
    params: CreateCheckoutParams
  ): Promise<CreateCheckoutResult> {
    const serverKey = this.getServerKey();
    const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

    const response = await fetch(this.getSnapApiUrl(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: params.orderId,
          gross_amount: params.amountIdr,
        },
        item_details: [
          {
            id: "REKANASN-PREMIUM-LIFETIME",
            price: params.amountIdr,
            quantity: 1,
            name: params.itemName,
          },
        ],
        customer_details: {
          first_name: params.customer.name,
          email: params.customer.email,
          phone: params.customer.phone,
        },
        enabled_payments: ENABLED_PAYMENT_METHODS,
        callbacks: {
          finish: params.finishRedirectUrl,
        },
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Midtrans Snap gagal (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as {
      token?: string;
      redirect_url?: string;
    };
    if (!data.token || !data.redirect_url) {
      throw new Error("Respons Midtrans Snap tidak mengembalikan token.");
    }

    return {
      provider: "MIDTRANS",
      snapToken: data.token,
      redirectUrl: data.redirect_url,
    };
  }

  verifyWebhookSignature(payload: Record<string, unknown>): boolean {
    const serverKey = process.env.MIDTRANS_SERVER_KEY ?? "";
    return verifyMidtransSignature({
      orderId: String(payload.order_id ?? ""),
      statusCode: String(payload.status_code ?? ""),
      grossAmount: String(payload.gross_amount ?? ""),
      signatureKey: String(payload.signature_key ?? ""),
      serverKey,
    });
  }

  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent {
    const grossRaw = Number(payload.gross_amount ?? 0);
    return {
      providerOrderId: String(payload.order_id ?? ""),
      providerTransactionId: String(
        payload.transaction_id ?? payload.order_id ?? ""
      ),
      status: mapMidtransStatus(
        String(payload.transaction_status ?? "pending"),
        typeof payload.fraud_status === "string"
          ? payload.fraud_status
          : undefined
      ),
      paymentMethod:
        typeof payload.payment_type === "string" ? payload.payment_type : null,
      grossAmountIdr: Number.isFinite(grossRaw) ? Math.round(grossRaw) : 0,
      rawPayload: payload,
    };
  }
}

export function getActivePaymentProvider(): PaymentProvider {
  // Ekstensibel: bisa switch case process.env.PAYMENT_PROVIDER ("XENDIT" / "TRIPAY")
  return new MidtransSnapProvider();
}
