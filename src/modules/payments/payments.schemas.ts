import * as z from "zod";

// ---- Our API schemas ----

export const createPaymentSchema = z.object({
  bookingId: z.uuid(),
});

export const paymentTxRefParamsSchema = z.object({
  txRef: z.string().trim().min(1).max(100),
});

export const paymentStatusSchema = z.enum([
  "pending",
  "paid",
  "failed",
  "needs_review",
]);

export const getPaymentsQuerySchema = z.object({
  bookingId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const getAdminPaymentsQuerySchema = getPaymentsQuerySchema.extend({
  status: paymentStatusSchema.optional(),
});

// ---- Chapa v2 provider schemas ----

const httpsUrlSchema = z.url({ protocol: /^https$/ });

// Input sent to chapa.client.ts when starting a Chapa v2 hosted payment.
// Chapa v2 expects integer minor units (e.g. 35000 = 350.00 ETB, min 100)
// and merchant_reference max 20 chars.
export const chapaInitializeInputSchema = z.object({
  idempotencyKey: z.string().min(1).max(100),
  amountMinor: z.number().int().min(100),
  currency: z.literal("ETB"),
  email: z.email(),
  merchantReference: z.string().min(1).max(20),
  returnUrl: httpsUrlSchema.optional(),
});

// Chapa's docs show checkout_url both inside "data" and at the top level.
export const chapaInitializeResponseSchema = z.union([
  z
    .object({ data: z.object({ checkout_url: httpsUrlSchema }) })
    .transform((body) => body.data.checkout_url),
  z
    .object({ checkout_url: httpsUrlSchema })
    .transform((body) => body.checkout_url),
]);

// Parse status first so incomplete non-SUCCESS payloads do not fail validation.
export const chapaVerifyStatusSchema = z.object({
  data: z.object({ status: z.string() }),
});

// These fields are only needed, and only required, once a payment succeeded.
export const chapaVerifySuccessSchema = z.object({
  data: z.object({
    merchant_reference: z.string().min(1),
    chapa_reference: z.string().min(1),
    currency: z.string().min(1),
    amount: z.number().int(),
    service_fee: z.union([z.number(), z.string()]).nullish().catch(null),
  }),
});

// A webhook only tells us which payment to look at. Its status and amount are
// never used: those always come from Chapa's verify endpoint.
const optionalText = z.string().min(1).max(100).optional().catch(undefined);

export const chapaWebhookBodySchema = z
  .object({
    webhook_type: optionalText,
    event: optionalText,
    mode: optionalText,
    merchant_reference: optionalText,
    tx_ref: optionalText,
    data: z
      .object({
        merchant_reference: optionalText,
        tx_ref: optionalText,
      })
      .optional()
      .catch(undefined),
  })
  .transform((payload) => ({
    webhookType: payload.webhook_type,
    event: payload.event,
    mode: payload.mode,
    txRef:
      payload.merchant_reference ??
      payload.tx_ref ??
      payload.data?.merchant_reference ??
      payload.data?.tx_ref,
  }));

export type CreatePaymentBody = z.infer<typeof createPaymentSchema>;
export type PaymentTxRefParams = z.infer<typeof paymentTxRefParamsSchema>;
export type GetPaymentsQuery = z.infer<typeof getPaymentsQuerySchema>;
export type GetAdminPaymentsQuery = z.infer<typeof getAdminPaymentsQuerySchema>;

export type ChapaInitializeInput = z.infer<typeof chapaInitializeInputSchema>;
export type ChapaWebhookEvent = z.output<typeof chapaWebhookBodySchema>;
