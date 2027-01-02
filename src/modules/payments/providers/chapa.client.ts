import * as z from "zod";
import { env } from "../../../config/env.js";
import { logger } from "../../../config/logger.js";
import { AppError } from "../../../errors/app-error.js";
import {
  chapaInitializeInputSchema,
  chapaInitializeResponseSchema,
  chapaVerifyStatusSchema,
  chapaVerifySuccessSchema,
  type ChapaInitializeInput,
} from "../payments.schemas.js";

// Everything specific to the Chapa v2 HTTP API lives in this file.
// Chapa's "merchant_reference" is our txRef. All amounts are integer cents.

const REQUEST_TIMEOUT_MS = 10_000;

export type ChapaVerification =
  | { outcome: "pending" }
  | { outcome: "failed" }
  | {
      outcome: "success";
      txRef: string;
      chapaReference: string;
      currency: string;
      amountCents: number;
      serviceFee: string | number | null;
    };

export interface ChapaClient {
  initializePayment(input: ChapaInitializeInput): Promise<{ checkoutUrl: string }>;
  verifyPayment(txRef: string): Promise<ChapaVerification>;
}

type ChapaResponse = { ok: boolean; status: number; body: unknown };

const providerError = (): AppError =>
  new AppError(502, "Payment provider is unavailable, please try again");

const callChapa = async (
  path: string,
  init: RequestInit,
): Promise<ChapaResponse> => {
  try {
    const response = await fetch(`${env.chapaApiBaseUrl}${path}`, {
      ...init,
      headers: {
        ...init.headers,
        Authorization: `Bearer ${env.chapaSecretKey}`,
      },
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    // A body that is not JSON becomes null so the HTTP status is still logged.
    const body: unknown = await response.json().catch(() => null);

    return { ok: response.ok, status: response.status, body };
  } catch (error) {
    // Network failure, timeout, or redirect.
    logger.error({ err: error, path }, "Chapa request failed");
    throw providerError();
  }
};

// Response bodies can hold customer data and are never logged. Only a value
// that looks like an error code is.
const getErrorCode = (body: unknown): string | undefined => {
  const code = z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/);

  const result = z
    .union([
      z.object({ code }).transform((value) => value.code),
      z.object({ error_code: code }).transform((value) => value.error_code),
      z
        .object({ error: z.object({ code }) })
        .transform((value) => value.error.code),
    ])
    .safeParse(body);

  return result.data;
};

const failUnexpected = (
  message: string,
  txRef: string,
  response: ChapaResponse,
): never => {
  logger.error(
    { txRef, status: response.status, errorCode: getErrorCode(response.body) },
    message,
  );
  throw providerError();
};

// Start a payment and get the hosted checkout page the customer must open.
const initializeChapaPayment = async (
  rawInput: ChapaInitializeInput,
): Promise<{ checkoutUrl: string }> => {
  const input = chapaInitializeInputSchema.parse(rawInput);

  const response = await callChapa("/payments/hosted", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": input.idempotencyKey,
    },
    body: JSON.stringify({
      amount: input.amountMinor,
      currency: input.currency,
      merchant_reference: input.merchantReference,
      customer: { email: input.email },
      ...(input.returnUrl ? { return_url: input.returnUrl } : {}),
    }),
  });

  if (!response.ok) {
    return failUnexpected(
      "Chapa refused to initialize a payment",
      input.merchantReference,
      response,
    );
  }

  const checkoutUrl = chapaInitializeResponseSchema.safeParse(response.body);

  if (!checkoutUrl.success) {
    return failUnexpected(
      "Chapa initialize response has no https checkout_url",
      input.merchantReference,
      response,
    );
  }

  logger.info(
    { txRef: input.merchantReference, amountCents: input.amountMinor },
    "Chapa payment initialized",
  );

  return { checkoutUrl: checkoutUrl.data };
};

// Ask Chapa what really happened to a payment.
const verifyChapaPayment = async (
  txRef: string,
): Promise<ChapaVerification> => {
  const response = await callChapa(
    `/payments/${encodeURIComponent(txRef)}/verify`,
    { method: "GET" },
  );

  // Chapa has no payment for this reference yet. This is not proof of failure.
  if (response.status === 404) {
    return { outcome: "pending" };
  }

  if (!response.ok) {
    return failUnexpected("Chapa refused to verify a payment", txRef, response);
  }

  const result = chapaVerifyStatusSchema.safeParse(response.body);

  if (!result.success) {
    return failUnexpected("Chapa verify response has no status", txRef, response);
  }

  switch (result.data.data.status.toUpperCase()) {
    case "SUCCESS": {
      const success = chapaVerifySuccessSchema.safeParse(response.body);

      if (!success.success) {
        // Names of the invalid fields only, never their values.
        logger.error(
          { txRef, fields: success.error.issues.map((i) => i.path.join(".")) },
          "Chapa verify response for a successful payment is incomplete",
        );
        throw providerError();
      }

      const { data } = success.data;

      return {
        outcome: "success",
        txRef: data.merchant_reference,
        chapaReference: data.chapa_reference,
        currency: data.currency,
        amountCents: data.amount,
        serviceFee: data.service_fee ?? null,
      };
    }

    case "FAILED":
    case "CANCELLED":
    case "BLOCKED":
      return { outcome: "failed" };

    // PENDING, INCOMPLETE, and anything unrecognized.
    default:
      return { outcome: "pending" };
  }
};

export const chapaClient: ChapaClient = {
  initializePayment: initializeChapaPayment,
  verifyPayment: verifyChapaPayment,
};
