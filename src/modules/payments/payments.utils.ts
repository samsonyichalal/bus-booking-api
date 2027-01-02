import crypto from "node:crypto";
import type { Prisma } from "../../generated/prisma/client.js";

// Chapa v2 minimum charge is 1.00 ETB (100 minor units / cents).
export const MIN_CHARGE_CENTS = 100;

/**
 * Generates a unique, URL-safe merchant reference (19 chars).
 * Fits within Chapa v2's 20-character merchant_reference limit
 * and the database's VARCHAR(100) tx_ref column.
 */
export const generateTxRef = (): string => {
  return `bk_${crypto.randomBytes(8).toString("hex")}`;
};

/**
 * Converts a Prisma.Decimal amount into exact integer cents (minor units).
 * Rejects fractional cents instead of rounding.
 */
export const toCents = (amount: Prisma.Decimal): number => {
  const cents = amount.times(100);

  if (!cents.isInteger()) {
    throw new Error(`Amount ${amount.toString()} is not a whole number of cents`);
  }

  const value = cents.toNumber();
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`Invalid monetary amount value: "${amount.toString()}"`);
  }

  return value;
};

/**
 * Converts a positive decimal currency string (e.g. "350", "350.5", "350.00")
 * into exact integer minor units (e.g. 35000, 35050, 35000) without floating-point drift.
 */
export const toMinorUnits = (decimalAmount: string): number => {
  const normalized = decimalAmount.trim();
  const match = normalized.match(/^(\d+)(?:\.(\d{1,2}))?$/);

  if (!match) {
    throw new Error(`Invalid monetary amount format: "${decimalAmount}"`);
  }

  const wholePart = match[1];
  const fractionalPart = (match[2] ?? "").padEnd(2, "0");

  const minorUnits = Number(`${wholePart}${fractionalPart}`);
  if (!Number.isSafeInteger(minorUnits) || minorUnits <= 0) {
    throw new Error(`Invalid monetary amount value: "${decimalAmount}"`);
  }

  return minorUnits;
};

/**
 * Verifies Chapa's HMAC-SHA256 webhook signature (x-chapa-signature) against
 * the exact raw request body using a timing-safe comparison.
 *
 * The legacy "chapa-signature" header is an HMAC of the secret itself and
 * proves nothing about the request body, so callers must never pass it here.
 */
export const verifyChapaSignature = (
  rawBody: Buffer,
  signatureHeader: string | undefined,
  secret: string,
): boolean => {
  if (!signatureHeader || !secret) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const receivedHex = signatureHeader.trim().toLowerCase();

  if (expectedHex.length !== receivedHex.length) {
    return false;
  }

  if (!/^[0-9a-f]+$/.test(receivedHex)) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(expectedHex, "hex"),
    Buffer.from(receivedHex, "hex"),
  );
};
