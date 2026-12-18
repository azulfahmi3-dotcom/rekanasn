import { NextResponse } from "next/server";
import { getCurrentActor } from "@/server/auth/guards";
import {
  createPremiumCheckout,
  PaymentServiceError,
} from "@/server/payments/payment.service";

export async function POST() {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const checkout = await createPremiumCheckout(actor);
    return NextResponse.json(checkout);
  } catch (error) {
    if (error instanceof PaymentServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/payments/checkout]", error);
    return NextResponse.json(
      { error: "Gagal membuat tautan pembayaran. Pastikan Midtrans sudah dikonfigurasi." },
      { status: 500 }
    );
  }
}
