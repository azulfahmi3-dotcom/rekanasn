import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import type { AuthenticatedActor } from "@/server/auth/guards";
import { isPremiumTier } from "@/server/auth/policies";
import { getActivePaymentProvider } from "./midtrans.provider";

export const PREMIUM_LIFETIME_PRICE_IDR = 20_000;

export class PaymentServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "PaymentServiceError";
  }
}

export async function createPremiumCheckout(actor: AuthenticatedActor) {
  if (isPremiumTier(actor.tier)) {
    throw new PaymentServiceError(
      "Akun kamu sudah berstatus Premium 1 Tahun, Rekan.",
      400
    );
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: actor.id },
    select: { fullName: true, whatsappNormalized: true },
  });

  // Reuse pending checkout yang baru dibuat (< 20 menit) jika sudah punya snapToken
  const recentPending = await prisma.transaction.findFirst({
    where: {
      userId: actor.id,
      status: "PENDING",
      snapToken: { not: null },
      createdAt: { gte: new Date(Date.now() - 20 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recentPending?.snapToken && recentPending.snapRedirectUrl) {
    return {
      orderId: recentPending.providerOrderId,
      snapToken: recentPending.snapToken,
      redirectUrl: recentPending.snapRedirectUrl,
      amountIdr: recentPending.amountIdr,
    };
  }

  const shortRandom = crypto.randomBytes(4).toString("hex").toUpperCase();
  const orderId = `RKN-${Date.now().toString(36).toUpperCase()}-${shortRandom}`;
  const provider = getActivePaymentProvider();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const checkout = await provider.createCheckout({
    orderId,
    amountIdr: PREMIUM_LIFETIME_PRICE_IDR,
    itemName: "RekanASN Premium 1 Tahun",
    customer: {
      name: profile?.fullName ?? actor.name ?? "Pejuang CPNS",
      email: actor.email,
      phone: profile?.whatsappNormalized,
    },
    finishRedirectUrl: `${appUrl}/upgrade?status=finish&order_id=${orderId}`,
  });

  await prisma.transaction.create({
    data: {
      userId: actor.id,
      provider: checkout.provider,
      providerOrderId: orderId,
      amountIdr: PREMIUM_LIFETIME_PRICE_IDR,
      status: "PENDING",
      snapToken: checkout.snapToken,
      snapRedirectUrl: checkout.redirectUrl,
    },
  });

  return {
    orderId,
    snapToken: checkout.snapToken,
    redirectUrl: checkout.redirectUrl,
    amountIdr: PREMIUM_LIFETIME_PRICE_IDR,
  };
}

/**
 * Memproses webhook pembayaran secara:
 * 1. Terverifikasi signature-nya (SHA-512 timingSafeEqual)
 * 2. Idempoten (retry webhook pada SETTLEMENT tidak mengulang efek)
 * 3. Atomik ($transaction: update Transaction + aktivasi User.tier = PREMIUM_LIFETIME)
 */
export async function processPaymentWebhook(
  payload: Record<string, unknown>
): Promise<{ status: "processed" | "idempotent_skip"; orderId: string }> {
  const provider = getActivePaymentProvider();
  const validSignature = provider.verifyWebhookSignature(payload);

  if (!validSignature) {
    throw new PaymentServiceError("Signature webhook tidak valid.", 401);
  }

  const event = provider.parseWebhookEvent(payload);
  if (!event.providerOrderId) {
    throw new PaymentServiceError("order_id tidak ditemukan di payload.", 400);
  }

  const existingTx = await prisma.transaction.findUnique({
    where: { providerOrderId: event.providerOrderId },
    select: { id: true, userId: true, status: true, amountIdr: true },
  });

  if (!existingTx) {
    throw new PaymentServiceError("Transaksi tidak ditemukan.", 404);
  }

  // Validasi nominal agar tidak terjadi manipulasi harga
  if (event.grossAmountIdr > 0 && event.grossAmountIdr !== existingTx.amountIdr) {
    throw new PaymentServiceError("Nominal pembayaran tidak sesuai.", 400);
  }

  // Idempotency guard: jika sudah SETTLEMENT, abaikan retry tanpa error
  if (existingTx.status === "SETTLEMENT" && event.status === "SETTLEMENT") {
    return { status: "idempotent_skip", orderId: event.providerOrderId };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.transaction.update({
      where: { id: existingTx.id },
      data: {
        providerTransactionId: event.providerTransactionId || undefined,
        status: event.status,
        paymentMethod: event.paymentMethod,
        rawWebhookPayload: event.rawPayload as Prisma.InputJsonValue,
        paidAt: event.status === "SETTLEMENT" ? now : undefined,
      },
    });

    if (event.status === "SETTLEMENT") {
      await tx.user.update({
        where: { id: existingTx.userId },
        data: {
          tier: "PREMIUM_LIFETIME",
          premiumActivatedAt: now,
        },
      });
    }
  });

  return { status: "processed", orderId: event.providerOrderId };
}

/**
 * Aktivasi Premium manual oleh ADMIN beserta AuditLog atomik.
 */
export async function activatePremiumManuallyByAdmin(params: {
  adminActor: AuthenticatedActor;
  targetUserId: string;
  adminNote: string;
  ipAddress?: string;
}) {
  const now = new Date();
  const manualOrderId = `MANUAL-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  await prisma.$transaction([
    prisma.transaction.create({
      data: {
        userId: params.targetUserId,
        provider: "MANUAL_ADMIN",
        providerOrderId: manualOrderId,
        amountIdr: PREMIUM_LIFETIME_PRICE_IDR,
        status: "SETTLEMENT",
        paymentMethod: "manual_admin",
        paidAt: now,
        activatedByAdminId: params.adminActor.id,
        adminNote: params.adminNote,
      },
    }),
    prisma.user.update({
      where: { id: params.targetUserId },
      data: {
        tier: "PREMIUM_LIFETIME",
        premiumActivatedAt: now,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: params.adminActor.id,
        action: "MANUAL_PREMIUM_ACTIVATE",
        targetType: "User",
        targetId: params.targetUserId,
        metadata: {
          orderId: manualOrderId,
          note: params.adminNote,
        },
        ipAddress: params.ipAddress,
      },
    }),
  ]);

  return { orderId: manualOrderId };
}
