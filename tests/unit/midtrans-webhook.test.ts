import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  mapMidtransStatus,
  verifyMidtransSignature,
} from "@/server/payments/midtrans.provider";

describe("Midtrans Snap Webhook Security & Status Mapping", () => {
  const serverKey = "SB-Mid-server-test-secret-key";

  it("memverifikasi signature SHA-512 Midtrans yang valid dan menolak signature palsu", () => {
    const orderId = "RKN-ORDER-123";
    const statusCode = "200";
    const grossAmount = "20000.00";
    const validSig = crypto
      .createHash("sha512")
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest("hex");

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: validSig,
        serverKey,
      })
    ).toBe(true);

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount: "10000.00", // Tampered gross amount
        signatureKey: validSig,
        serverKey,
      })
    ).toBe(false);

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: "0".repeat(128),
        serverKey,
      })
    ).toBe(false);
  });

  it("memetakan status transaksi Midtrans dengan akurat", () => {
    expect(mapMidtransStatus("settlement")).toBe("SETTLEMENT");
    expect(mapMidtransStatus("capture", "accept")).toBe("SETTLEMENT");
    expect(mapMidtransStatus("capture", "challenge")).toBe("PENDING");
    expect(mapMidtransStatus("expire")).toBe("EXPIRE");
    expect(mapMidtransStatus("deny")).toBe("DENY");
  });
});
