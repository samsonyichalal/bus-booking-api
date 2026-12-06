-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('customer', 'admin');

-- CreateEnum
CREATE TYPE "trip_status" AS ENUM ('scheduled', 'cancelled');

-- CreateEnum
CREATE TYPE "booking_status" AS ENUM ('pending_payment', 'confirmed', 'expired', 'cancelled');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('pending', 'paid', 'failed', 'needs_review');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "user_role" NOT NULL DEFAULT 'customer',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "city" VARCHAR(100) NOT NULL,

    CONSTRAINT "stations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "plate_number" VARCHAR(100) NOT NULL,
    "seat_capacity" INTEGER NOT NULL,

    CONSTRAINT "buses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seats" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "seat_number" INTEGER NOT NULL,
    "bus_id" UUID NOT NULL,

    CONSTRAINT "seats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trips" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bus_id" UUID NOT NULL,
    "origin_station_id" UUID NOT NULL,
    "destination_station_id" UUID NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "departure_time" TIMESTAMPTZ(6) NOT NULL,
    "status" "trip_status" NOT NULL DEFAULT 'scheduled',

    CONSTRAINT "trips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "bus_id" UUID NOT NULL,
    "seat_id" UUID NOT NULL,
    "trip_id" UUID NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "booking_status" NOT NULL DEFAULT 'pending_payment',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "tx_ref" VARCHAR(100) NOT NULL,
    "chapa_reference" VARCHAR(100),
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "payment_status" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMPTZ(6),

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "stations_city_key" ON "stations"("city");

-- CreateIndex
CREATE UNIQUE INDEX "buses_plate_number_key" ON "buses"("plate_number");

-- CreateIndex
CREATE UNIQUE INDEX "seats_id_bus_id_key" ON "seats"("id", "bus_id");

-- CreateIndex
CREATE UNIQUE INDEX "seats_seat_number_bus_id_key" ON "seats"("seat_number", "bus_id");

-- CreateIndex
CREATE INDEX "trips_origin_station_id_destination_station_id_departure_ti_idx" ON "trips"("origin_station_id", "destination_station_id", "departure_time");

-- CreateIndex
CREATE UNIQUE INDEX "trips_id_bus_id_key" ON "trips"("id", "bus_id");

-- CreateIndex
CREATE INDEX "bookings_user_id_created_at_idx" ON "bookings"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "payments_tx_ref_key" ON "payments"("tx_ref");

-- CreateIndex
CREATE UNIQUE INDEX "payments_chapa_reference_key" ON "payments"("chapa_reference");

-- CreateIndex
CREATE INDEX "payments_booking_id_idx" ON "payments"("booking_id");

-- AddForeignKey
ALTER TABLE "seats" ADD CONSTRAINT "seats_bus_id_fkey" FOREIGN KEY ("bus_id") REFERENCES "buses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trips" ADD CONSTRAINT "trips_bus_id_fkey" FOREIGN KEY ("bus_id") REFERENCES "buses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trips" ADD CONSTRAINT "trips_origin_station_id_fkey" FOREIGN KEY ("origin_station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trips" ADD CONSTRAINT "trips_destination_station_id_fkey" FOREIGN KEY ("destination_station_id") REFERENCES "stations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_trip_id_bus_id_fkey" FOREIGN KEY ("trip_id", "bus_id") REFERENCES "trips"("id", "bus_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_seat_id_bus_id_fkey" FOREIGN KEY ("seat_id", "bus_id") REFERENCES "seats"("id", "bus_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK constraints (Prisma cannot express these)
ALTER TABLE "users" ADD CONSTRAINT "ck_users_email_lowercase" CHECK (email = lower(email));
ALTER TABLE "buses" ADD CONSTRAINT "ck_buses_capacity" CHECK (seat_capacity > 0);
ALTER TABLE "trips" ADD CONSTRAINT "ck_trips_stations_differ" CHECK (origin_station_id <> destination_station_id);
ALTER TABLE "trips" ADD CONSTRAINT "ck_trips_price" CHECK (price > 0);
ALTER TABLE "bookings" ADD CONSTRAINT "ck_bookings_amount" CHECK (amount > 0);
ALTER TABLE "payments" ADD CONSTRAINT "ck_payments_amount" CHECK (amount > 0);

-- Partial indexes (Prisma cannot express these)
CREATE UNIQUE INDEX "uq_bookings_active_seat"
    ON "bookings" ("trip_id", "seat_id")
    WHERE status IN ('pending_payment', 'confirmed');

CREATE INDEX "idx_bookings_expires"
    ON "bookings" ("expires_at")
    WHERE status = 'pending_payment';

CREATE UNIQUE INDEX "uq_payments_one_paid"
    ON "payments" ("booking_id")
    WHERE status = 'paid';

CREATE UNIQUE INDEX "uq_trips_bus_departure"
    ON "trips" ("bus_id", "departure_time")
    WHERE status = 'scheduled';