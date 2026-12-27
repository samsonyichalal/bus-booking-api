export const getSeatBlockingBookingsWhere = (now: Date) => ({
    OR: [
        {status: "confirmed" as const},
        {
            status: "pending_payment" as const,
            expiresAt: { gt: now},
        },
    ]
});