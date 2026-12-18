import type { PaymentProviderType, TransactionStatus } from "@prisma/client";

export interface CreateCheckoutParams {
  orderId: string;
  amountIdr: number;
  itemName: string;
  customer: {
    name: string;
    email: string;
    phone?: string;
  };
  finishRedirectUrl: string;
}

export interface CreateCheckoutResult {
  provider: PaymentProviderType;
  snapToken: string;
  redirectUrl: string;
}

export interface ParsedWebhookEvent {
  providerOrderId: string;
  providerTransactionId: string;
  status: TransactionStatus;
  paymentMethod: string | null;
  grossAmountIdr: number;
  rawPayload: Record<string, unknown>;
}

/**
 * Abstraksi PaymentProvider agar gateway default Midtrans Snap mudah diganti
 * ke Xendit atau Tripay tanpa mengubah service/route bisnis.
 */
export interface PaymentProvider {
  readonly providerType: PaymentProviderType;
  createCheckout(params: CreateCheckoutParams): Promise<CreateCheckoutResult>;
  verifyWebhookSignature(payload: Record<string, unknown>): boolean;
  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent;
}
