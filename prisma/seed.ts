import "dotenv/config";
import * as z from "zod";
import { prisma } from "../src/db/prisma.js";
import { hashPassword } from "../src/modules/auth/password.js";

const adminSeedEnvSchema = z.object({
    ADMIN_EMAIL: z.string().trim().toLowerCase().max(255).pipe(z.email()),
    ADMIN_PASSWORD: z.string().min(15).max(128),
});

async function main(): Promise<void> {
    const result = adminSeedEnvSchema.safeParse(process.env);

    if(!result.success) {
        throw new Error(
            `Invalid admin seed environment variables: ${result.error.message}`
        );
    }

    const { ADMIN_EMAIL, ADMIN_PASSWORD} = result.data;

    const existingUser = await prisma.user.findUnique({
        where: {
            email: ADMIN_EMAIL,
        },
        select: {
            role: true,
        }
    });

    if(existingUser) {
        if(existingUser.role !== 'admin') {
            throw new Error(
                "The configured admin email already belongs to a non-admin user."
            );
        }

        console.log("Admin account already exists. No changes made.");
        return;
    }

    const passwordHash = await hashPassword(ADMIN_PASSWORD);

    await prisma.user.create({
        data: {
            email: ADMIN_EMAIL,
            passwordHash,
            role: 'admin',
        },
    });

    console.log("Admin account created successfully.");
}

main()
    .catch((error:unknown) => {
        console.error("Admin seeding failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });