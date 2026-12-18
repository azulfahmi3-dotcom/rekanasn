import { NextResponse } from "next/server";
import {
  PaymentServiceError,
  processPaymentWebhook,
} from "@/server/payments/payment.service";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const result = await processPaymentWebhook(payload);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof PaymentServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/payments/webhook/midtrans]", error);
    return NextResponse.json(
      { error: "Webhook gagal diproses." },
      { status: 500 }
    );
  }
}
