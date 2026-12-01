# SmartCare Platform — Complete Farmer Portal & Backend REST API Documentation

**PS-26032 | Smart Procurement Scheduling & Queue Management Platform for Farmers**  
**Department of Consumer Affairs**

Base URL: `http://localhost:5000` (or proxied via `http://localhost:4000`)

---

## 1. Response Envelope & Status Codes

### Success Response
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "message": "Human-readable error description",
  "errors": [{ "field": "phone", "message": "Validation error detail" }]
}
```

| Status | Meaning |
|---|---|
| `200` | OK — Request succeeded |
| `201` | Created — Resource created |
| `400` | Bad Request — Validation or business rule error |
| `401` | Unauthorized — Missing, invalid, or expired JWT |
| `403` | Forbidden — Role or ownership violation |
| `404` | Not Found — Resource does not exist |
| `409` | Conflict — Duplicate record or slot capacity full |
| `429` | Too Many Requests — Rate limit exceeded |

---

## 2. Authentication APIs (`/api/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register farmer (`User` + `Farmer`), hash password, send welcome SMS |
| `POST` | `/api/auth/login` | Public | Login with email/phone/username & password (`rememberMe` optional) |
| `POST` | `/api/auth/verify` | Public | Verify mobile/email OTP when `REQUIRE_VERIFICATION=true` |
| `POST` | `/api/auth/forgot-password` | Public | Request password reset OTP via mock SMS |
| `POST` | `/api/auth/reset-password` | Public | Reset password using OTP |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated user & farmer profile |
| `POST` | `/api/auth/logout` | Public | Acknowledge session logout |

### `POST /api/auth/register` Request Body
```json
{
  "name": "Gurpreet Singh",
  "email": "gurpreet.singh@example.com",
  "phone": "9876543210",
  "password": "securePassword123",
  "confirmPassword": "securePassword123",
  "dateOfBirth": "1985-04-12",
  "gender": "Male",
  "state": "Punjab",
  "district": "Ludhiana",
  "village": "Sahnewal",
  "address": "House 42, GT Road",
  "pinCode": "141120",
  "landRecordNumber": "PB-LDH-2026-8812",
  "totalLandArea": 5.5,
  "cropType": "Wheat",
  "expectedQuantity": 30,
  "bankAccountDetails": {
    "bankName": "State Bank of India",
    "accountHolderName": "Gurpreet Singh",
    "accountNumber": "50100234567890",
    "ifscCode": "SBIN0001234"
  }
}
```
*Note: Passwords are never returned and `bankAccountDetails.accountNumber` is always masked (e.g. `**********7890`).*

---

## 3. Farmer APIs (`/api/farmers`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/farmers/profile` | JWT (`FARMER`) | Get logged-in farmer's editable profile |
| `PUT` | `/api/farmers/profile` | JWT (`FARMER`) | Update personal, address, agricultural & bank details |
| `GET` | `/api/farmers/details` | JWT (`FARMER`) | Get registration ID, land & bank verification statuses |
| `GET` | `/api/farmers/dashboard` | JWT (`FARMER`) | Aggregated dashboard KPIs, upcoming booking, notifications, payments |
| `GET` | `/api/farmers/:id` | JWT (`FARMER` owner / `OPERATOR` / `ADMIN`) | Retrieve authorized farmer details |

---

## 4. Centres, Slots & Bookings (`/api/centres`, `/api/slots`, `/api/bookings`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/centres` | Public | List procurement centres (`?state=&district=&crop=`) |
| `GET` | `/api/slots/available` | Public | List slots & remaining capacity (`?centreId=...&date=YYYY-MM-DD`) |
| `POST` | `/api/bookings` | JWT (`FARMER`) | Book a slot; atomically prevents overbooking & duplicates; generates `bookingId`, `tokenNumber`, `qrCodeData` |
| `GET` | `/api/bookings/my-bookings` | JWT (`FARMER`) | List logged-in farmer's bookings (`?status=ALL\|CONFIRMED\|RESCHEDULED\|COMPLETED\|CANCELLED`) |
| `GET` | `/api/bookings/:id` | JWT (Owner / Staff) | Get booking by Mongo `_id`, `bookingId`, or `tokenNumber` |
| `PUT` | `/api/bookings/:id/reschedule` | JWT (`FARMER`) | Reschedule booking date/slot (`bookingDate`, `timeSlot`, `slotId`) |
| `PATCH` | `/api/bookings/:id/cancel` | JWT (`FARMER`) | Cancel booking and restore slot capacity |

### `POST /api/bookings` Request Body
```json
{
  "centreId": "<centre-mongo-id-or-code>",
  "cropType": "Wheat",
  "quantity": 25,
  "bookingDate": "2026-12-05",
  "timeSlot": "10:00 AM - 12:00 PM"
}
```

---

## 5. Notifications (`/api/notifications`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | JWT | Get notifications & `unreadCount` (`?unreadOnly=true&type=SMS\|IVR\|IN_APP`) |
| `PATCH` | `/api/notifications/:id/read` | JWT | Mark single notification as read |
| `PATCH` | `/api/notifications/read-all` | JWT | Mark all notifications as read |
| `POST` | `/api/notifications/sms` | Public / Internal | Send mock SMS notification & persist to MongoDB |
| `POST` | `/api/notifications/ivr` | Public / Internal | Trigger multilingual mock IVR voice call (`en`, `hi`, `pa`) |
| `GET` | `/api/notifications/history/:farmerId?` | JWT | Query notification history |

---

## 6. Queue, Procurement Status & History (`/api/queue`, `/api/procurement`)

### Procurement Stages (8-Stage Workflow)
1. `BOOKING_CONFIRMED` — Booking Confirmed
2. `FARMER_ARRIVED` — Farmer Arrived
3. `GATE_IN_COMPLETED` — Gate-In Completed
4. `WEIGHMENT_IN_PROGRESS` — Weighment in Progress
5. `QUALITY_INSPECTION` — Quality Inspection
6. `PRODUCE_ACCEPTED` — Produce Accepted
7. `PAYMENT_PROCESSING` — Payment Processing
8. `PAYMENT_RELEASED` — Payment Released

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/queue/:bookingId` | JWT | Live queue position, ETA minutes, centre, and stage progress |
| `GET` | `/api/procurement/:bookingId/status` | JWT | Full 8-stage progression + timestamped `ProcurementEvent` timeline |
| `PATCH` | `/api/procurement/:bookingId/stage` | JWT (`OPERATOR` / `ADMIN`) | Advance stage, log timestamp, auto-create/update `Payment`, send notification |
| `GET` | `/api/procurement/history` | JWT (`FARMER` / Staff) | Completed & cancelled bookings (`?status=&cropType=&search=`) |

---

## 7. Payments (`/api/payments`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/payments` | JWT | Farmer MSP payout summary, configured MSP rates, and payment records |
| `GET` | `/api/payments/:id` | JWT | Single payment detail by `_id`, `paymentReferenceId`, or `bookingId` |

---

## 8. Mock Agency & Banking Integrations (`/api/integrations`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/integrations/agency/verify-land` | Public | Mock state land-record registry verification (updates `Farmer` verification status) |
| `POST` | `/api/integrations/banking/verify-account` | Public | Mock PFMS penny-drop & IFSC validation |
| `GET` | `/api/integrations/banking/msp-status` | Public | Simulated MSP calculation & UTR status |
