import { describe, expect, it } from "vitest";
import { getPreviousWibDateString, getWibDateString } from "@/lib/time/wib";

describe("Asia/Jakarta (WIB) Date Helpers for Daily Streak", () => {
  it("mengonversi UTC 16:59 ke tanggal hari yang sama di WIB (23:59 WIB) dan UTC 17:00 ke hari berikutnya (00:00 WIB)", () => {
    const beforeMidnightWib = new Date("2026-12-18T16:59:59.000Z");
    const afterMidnightWib = new Date("2026-12-18T17:00:00.000Z");

    expect(getWibDateString(beforeMidnightWib)).toBe("2026-12-18");
    expect(getWibDateString(afterMidnightWib)).toBe("2026-12-19");
  });

  it("menghitung tanggal kemarin melintasi pergantian bulan dan tahun", () => {
    expect(getPreviousWibDateString("2027-01-01")).toBe("2026-12-31");
    expect(getPreviousWibDateString("2026-03-01")).toBe("2026-02-28");
  });
});
