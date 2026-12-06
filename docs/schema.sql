CREATE TYPE user_role AS ENUM (
    'customer',
    'admin'
);

CREATE TYPE trip_status AS ENUM (
    'scheduled',
    'cancelled'
);

CREATE TYPE booking_status AS ENUM(
    'pending_payment',
    'confirmed',
    'expired',
    'cancelled'
);

CREATE TYPE payment_status AS ENUM(
    'pending',
    'paid',
    'failed',
    'needs_review'
);


CREATE TABLE users (
    id uuid DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role  user_role NOT NULL DEFAULT 'customer',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (id),

    CONSTRAINT uq_users_email 
        UNIQUE (email),

    CONSTRAINT ck_users_email_lowercase 
        CHECK (email = lower(email))
);

CREATE TABLE stations (
    id uuid DEFAULT gen_random_uuid(),
    city VARCHAR(100) NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT uq_stations_city 
        UNIQUE (city)
);

CREATE TABLE buses (
    id uuid DEFAULT gen_random_uuid(),
    plate_number VARCHAR(100) NOT NULL,
    seat_capacity INT NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT uq_buses_plate 
        UNIQUE (plate_number),

    CONSTRAINT ck_bus_seat 
        CHECK (seat_capacity > 0)
);


CREATE TABLE seats (
    id uuid DEFAULT gen_random_uuid(),
    seat_number INT NOT NULL,
    bus_id uuid NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT uq_seat_id_bus
        UNIQUE (id, bus_id),

    CONSTRAINT uq_seats_seat_bus 
        UNIQUE (seat_number, bus_id),

    CONSTRAINT fk_seats_buses
        FOREIGN KEY (bus_id) 
        REFERENCES buses (id) 
        ON DELETE RESTRICT
);

CREATE TABLE trips (
    id uuid DEFAULT gen_random_uuid(),
    bus_id uuid NOT NULL,
    origin_station_id uuid NOT NULL,
    destination_station_id uuid NOT NULL,
    price NUMERIC(12,2) NOT NULL,
    departure_time TIMESTAMPTZ NOT NULL,
    status trip_status DEFAULT 'scheduled' NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT uq_trip_id_bus
        UNIQUE (id, bus_id),

    
    CONSTRAINT fk_trips_buses 
        FOREIGN KEY (bus_id) 
        REFERENCES buses (id) 
        ON DELETE RESTRICT,

    CONSTRAINT fk_trips_origin 
        FOREIGN KEY (origin_station_id) 
        REFERENCES stations (id) 
        ON DELETE RESTRICT,

    CONSTRAINT fk_trips_destination
        FOREIGN KEY (destination_station_id) 
        REFERENCES stations (id) 
        ON DELETE RESTRICT,

    CONSTRAINT ck_trip_origin_destination 
        CHECK (origin_station_id <> destination_station_id),

    CONSTRAINT ck_trip_price 
        CHECK (price > 0)
);

CREATE TABLE bookings (
    id uuid DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    bus_id uuid NOT NULL,
    seat_id uuid NOT NULL,
    trip_id uuid NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    status booking_status NOT NULL DEFAULT 'pending_payment',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT fk_bookings_user 
        FOREIGN KEY (user_id) 
        REFERENCES users(id) 
        ON DELETE RESTRICT,

    CONSTRAINT fk_seat_bus
        FOREIGN KEY (seat_id, bus_id) 
        REFERENCES seats(id, bus_id) 
        ON DELETE RESTRICT,

    CONSTRAINT fk_trip_bus
        FOREIGN KEY (trip_id, bus_id) 
        REFERENCES trips(id, bus_id) 
        ON DELETE RESTRICT,

    CONSTRAINT ck_booking_amount
        CHECK (amount > 0)
);

CREATE TABLE payments (
    id uuid DEFAULT gen_random_uuid(),
    booking_id uuid NOT NULL,
    tx_ref VARCHAR(100) NOT NULL,
    chapa_reference VARCHAR(100),
    amount NUMERIC(12,2) NOT NULL,
    status payment_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at TIMESTAMPTZ,

    PRIMARY KEY (id),

    CONSTRAINT uq_payment_txref
        UNIQUE (tx_ref),

    CONSTRAINT uq_payment_chapa 
        UNIQUE (chapa_reference),

    CONSTRAINT fk_payment_booking
        FOREIGN KEY (booking_id) 
        REFERENCES bookings(id) 
        ON DELETE RESTRICT,

    CONSTRAINT ck_payment_amount
        CHECK (amount > 0)
);


CREATE INDEX idx_trip_origin_destination_departure 
    ON trips (origin_station_id, destination_station_id, departure_time);

CREATE UNIQUE INDEX uq_booking_active_seat
    ON bookings (trip_id, seat_id)
    WHERE status IN ('pending_payment', 'confirmed');

CREATE INDEX idx_booking_user
    ON bookings (user_id, created_at DESC);

CREATE INDEX idx_booking_expires 
    ON bookings (expires_at)
    WHERE status = 'pending_payment';

CREATE UNIQUE INDEX uq_payments_one_paid 
        ON payments (booking_id)
        WHERE status = 'paid';

CREATE INDEX idx_payment_booking
    ON payments (booking_id);

CREATE UNIQUE INDEX uq_trip_bus_departure
    ON trips (bus_id, departure_time)
    WHERE status = 'scheduled';