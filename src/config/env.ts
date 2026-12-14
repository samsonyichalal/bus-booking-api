import "dotenv/config";
import * as z from "zod";

const envSchema = z.object({
    PORT: z.coerce.number().default(3000),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().regex(
        /^[A-Za-z0-9_-]{43}$/,
        "JWT_SECRET must be a 32-byte base64url secret"
    ),
});

const result = envSchema.safeParse(process.env);

if(!result.success) {
    console.error("Invalid environment variables:", result.error.issues);
    process.exit(1);
}

const env = {
    port: result.data.PORT,
    databaseUrl: result.data.DATABASE_URL,
    jwtSecret: Buffer.from(result.data.JWT_SECRET, "base64url"),
};

export { env };
