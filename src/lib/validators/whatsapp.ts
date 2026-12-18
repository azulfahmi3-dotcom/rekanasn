/**
 * Validasi dan normalisasi nomor WhatsApp Indonesia ke format E.164 (+628xxxxxxxxxx).
 * Menerima input umum pengguna Indonesia:
 * - 0812-3456-7890
 * - 62812 3456 7890
 * - +62 812 3456 7890
 * - 81234567890
 */
const INDONESIAN_WA_E164_REGEX = /^\+628[1-9][0-9]{7,11}$/;

export function normalizeIndonesianWhatsApp(rawInput: string): string | null {
  const cleaned = rawInput.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  let normalized = cleaned;
  if (normalized.startsWith("+62")) {
    // sudah +62
  } else if (normalized.startsWith("62")) {
    normalized = `+${normalized}`;
  } else if (normalized.startsWith("08")) {
    normalized = `+62${normalized.slice(1)}`;
  } else if (normalized.startsWith("8")) {
    normalized = `+62${normalized}`;
  } else {
    return null;
  }

  // Tangani typo umum seperti +620812...
  if (normalized.startsWith("+6208")) {
    normalized = `+62${normalized.slice(4)}`;
  }

  return INDONESIAN_WA_E164_REGEX.test(normalized) ? normalized : null;
}

export function isValidIndonesianWhatsApp(rawInput: string): boolean {
  return normalizeIndonesianWhatsApp(rawInput) !== null;
}
