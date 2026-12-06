# Bus Ticketing: Domain Rules

## 1. Scope

One trip is one bus going from one station to another at one time. One booking is one seat on one trip. Payment is online only, through Chapa (ETB). No transfers, no multi-leg routes, no cash sales, no refunds, no recurring schedules in version 1.

## 2. Actors

**Customer:**

- Registers and logs in.
- Searches trips by origin, destination and date.
- Books one seat on a trip, then pays for it.
- Views their own bookings and tickets.
- Cancels a booking only while it is still pending payment.

**Admin:**

- A management role. It does not need customer features.
- Creates and edits stations and buses.
- Creates trips (one at a time) and sets their price and departure time.
- Cancels a trip only if it has no confirmed bookings.
- Views all bookings and all payments, including payments that need review.
- Admin accounts are created by seeding the database. There is no public admin sign-up.

## 3. Entities

- **User:** email, password hash, role (customer or admin).
- **Station:** a city or terminal. Used as both origin and destination of trips.
- **Bus:** plate number and seat capacity.
- **Seat:** belongs to one bus, identified by a seat number. Created automatically when the bus is created (one row per seat, up to capacity).
- **Trip:** one bus, one origin station, one destination station, a departure time, a price in ETB, and a status (scheduled or cancelled).
- **Booking:** a customer's claim on one seat of one trip. It stores a copy of the trip's bus (`bus_id`) and a copy of the trip's price (`amount`) from the moment of booking, plus a status and an expiry time.
- **Payment:** one attempt to pay for a booking. It holds `tx_ref` (made up by our server before calling Chapa), `chapa_reference` (given by Chapa after verification), the amount, and a status.

Seat availability belongs to the trip, not the bus. Seat 12 on Monday's trip and seat 12 on Tuesday's trip are separate sales, so uniqueness is on (trip, seat).

Several buses on the same route and time means several trips. A trip never has more than one bus.

## 4. Booking states and transitions

| From | To | Cause |
|---|---|---|
| (new) | pending_payment | Customer selects a free seat; the seat is held |
| pending_payment | confirmed | Server verified the payment with Chapa |
| pending_payment | expired | Hold time ran out without verified payment |
| pending_payment | cancelled | Customer cancels before paying |

- confirmed, expired and cancelled are final. Nothing leaves them.
- There is no "used" or "refunded" state in version 1.

## 5. Decisions

- **Hold time = 15 minutes.** A pending booking expires 15 minutes after creation.
- **One seat per booking.** To buy two seats, the customer makes two bookings.
- **Trips are created one at a time by an admin.** No recurring schedules.
- **Late payment:** if a payment is verified as successful but the booking is no longer pending_payment (for example it expired and the seat was resold), the payment is stored with status needs_review, the booking is NOT confirmed, and the admin handles it manually (for example refunding through Chapa outside the system). "No refunds" means customers cannot cancel a confirmed ticket for money back. It does not stop the admin from resolving a system failure.
- **Trip cancellation:** an admin cannot cancel a trip that has confirmed bookings. A trip with only pending bookings can be cancelled, and those bookings become cancelled.
- **Currency:** all prices and payments are in ETB.
- **Trip statuses:** scheduled and cancelled. A "finished" status is not in version 1.

## 6. Invariants

"Enforced by" says who is responsible for the rule holding. DB means the database itself rejects violations. Code means application logic checks it. DB + Code means the code checks first for a friendly error and the database is the last line of defense.

| # | Rule | Enforced by |
|---|---|---|
| 1 | A seat has at most one active booking (pending_payment or confirmed) per trip | DB (partial unique index on trip + seat for active statuses) |
| 2 | A booking becomes confirmed only after the server verified the payment with Chapa; the redirect URL is never trusted | Code |
| 3 | One `tx_ref`(transaction reference) belongs to at most one payment; a repeated webhook for the same `tx_ref` changes nothing | DB (unique on tx_ref) + Code (idempotent handler) |
| 4 | The verified amount must equal the booking's `amount` (copied from the trip price when the booking was created), in ETB | Code (compare verified amount and currency) |
| 5 | A pending booking not paid within 15 minutes becomes expired and its seat is free again | Code (scheduled job) + DB (the active-status index frees the seat when status changes) |
| 6 | A confirmed booking never changes state | Code (transition check) |
| 7 | The seat on a booking belongs to the bus assigned to the booking's trip | DB (composite foreign keys on seat + bus and trip + bus) + Code (checked first for a friendly error) |
| 8 | A trip cannot be booked at or after its departure time | Code |
| 9 | A trip's origin and destination stations are different | DB (check constraint) |
| 10 | A customer can read only their own bookings; admin can read all | Code (every query filtered by the logged-in user) |
| 11 | Two users cannot share an email; emails are stored lowercase | DB (unique + check) + Code (lowercase and trim before saving and before login) |
| 12 | A bus cannot have two seats with the same number | DB (unique on bus + seat number) |
| 13 | A booking and its payment are marked confirmed and paid together, in one database transaction | Code (transaction) + DB (atomicity) |
| 14 | A trip with confirmed bookings cannot be cancelled | Code |
| 15 | A booking is allowed only if the trip is scheduled and its departure time is in the future | Code |
| 16 | When an admin cancels a trip, its pending bookings become cancelled, and cancelling is refused if any booking is confirmed | Code |
| 17 | A bus cannot have two scheduled trips with the same departure time | DB (partial unique index on bus + departure time for scheduled trips) |
| 18 | A booking has at most one paid payment | DB (partial unique index on booking for paid payments) |
| 19 | Prices and amounts are greater than zero; bus capacity is greater than zero | DB (check constraints) + Code (input validation) |

## 7. Known limits (version 1)

- Trip conflicts are detected only for the same bus at the exact same departure time, not for overlapping trips, because arrival times are not stored.
- Nothing marks a trip as finished. Search hides past trips by departure time.

## 8. Out of scope (version 1)

Cash sales and an in-person agent role, refunds, transfers and multi-leg trips, recurring schedules, multiple seats per booking, seat classes and dynamic pricing, a "used" ticket state.