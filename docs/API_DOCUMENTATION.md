# SmartCare Platform — Backend REST API Specification & Shared Contracts

**PS-26032 | Smart Procurement Scheduling & Queue Management Platform for Farmers**  
**Department of Consumer Affairs**

This document provides the canonical API contracts for the SmartCare backend service. All endpoints strictly adhere to standard HTTP status codes and return a uniform JSON envelope format suitable for web frontends, mobile applications, and future ML prediction models.

---

## 1. Global Response Envelope Architecture

### Success Response Envelope
```json
{
  "success": true,
  "message": "Human-readable confirmation message",
  "data": {}
}
```

### Error Response Envelope
```json
{
  "success": false,
  "message": "Human-readable error description",
  "errors": [
    {
      "field": "phone",
      "message": "Phone must be a valid 10-digit mobile number"
    }
  ]
}
```

### Common HTTP Status Codes
| HTTP Status | Description |
|---|---|
| `200 OK` | The request succeeded and payload is returned in `data`. |
| `201 Created` | The resource (e.g. Farmer User) was created successfully. |
| `400 Bad Request` | Input validation failed or malformed JSON payload. |
| `401 Unauthorized` | Missing, expired, or invalid JWT Bearer token. |
| `403 Forbidden` | Authenticated user lacks sufficient permissions (RBAC). |
| `404 Not Found` | The requested resource (farmer, booking, etc.) does not exist. |
| `409 Conflict` | Duplicate record detected (email, mobile number, land record). |
| `429 Too Many Requests` | Rate limit threshold exceeded. |
| `500 Internal Error` | Unexpected server error handled by centralized middleware. |

---

## 2. Authentication & Registration APIs (`/api/auth`)

### 2.1 Farmer Registration
Registers a new farmer, hashes the password with `bcrypt`, creates the linked `User` and `Farmer` records, and triggers an automated welcome SMS notification.

- **Endpoint:** `POST /api/auth/register`
- **Authentication:** None (Public, Rate-limited)
- **Request Headers:** `Content-Type: application/json`

#### Request Body
```json
{
  "name": "Gurpreet Singh",
  "email": "gurpreet.singh@example.com",
  "phone": "9876543210",
  "password": "securePassword123",
  "address": "House 42, GT Road",
  "state": "Punjab",
  "district": "Ludhiana",
  "village": "Sahnewal",
  "landRecordNumber": "PB-LDH-2026-8812",
  "cropDetails": [
    {
      "cropType": "Wheat",
      "acreage": 5.5,
      "estimatedYield": 95,
      "season": "Rabi 2026"
    }
  ],
  "bankAccountDetails": {
    "accountNumber": "50100234567890",
    "ifscCode": "SBIN0001234",
    "bankName": "State Bank of India",
    "accountHolderName": "Gurpreet Singh"
  }
}
```

#### Success Response (`201 Created`)
```json
{
  "success": true,
  "message": "Farmer registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "674ba01f8d4889c09930f12a",
      "name": "Gurpreet Singh",
      "email": "gurpreet.singh@example.com",
      "phone": "9876543210",
      "role": "FARMER",
      "isVerified": false,
      "createdAt": "2026-11-30T17:50:00.000Z",
      "updatedAt": "2026-11-30T17:50:00.000Z"
    },
    "farmer": {
      "_id": "674ba01f8d4889c09930f12b",
      "userId": "674ba01f8d4889c09930f12a",
      "farmerName": "Gurpreet Singh",
      "mobileNumber": "9876543210",
      "address": "House 42, GT Road",
      "state": "Punjab",
      "district": "Ludhiana",
      "village": "Sahnewal",
      "landRecordNumber": "PB-LDH-2026-8812",
      "cropDetails": [
        {
          "cropType": "Wheat",
          "acreage": 5.5,
          "estimatedYield": 95,
          "season": "Rabi 2026"
        }
      ],
      "bankAccountDetails": {
        "accountNumber": "**********7890",
        "ifscCode": "SBIN0001234",
        "bankName": "State Bank of India",
        "accountHolderName": "Gurpreet Singh",
        "isVerified": false
      },
      "verificationStatus": "PENDING"
    }
  }
}
```

#### Error Response (`409 Conflict`)
```json
{
  "success": false,
  "message": "Email is already registered. Please login or use a different email."
}
```

---

### 2.2 User Login
Authenticates farmers, operators, or officers using email, mobile number, or username with password.

- **Endpoint:** `POST /api/auth/login` (also available at `/auth/login` for frontend compatibility)
- **Authentication:** None (Public, Rate-limited)

#### Request Body
```json
{
  "email": "gurpreet.singh@example.com",
  "password": "securePassword123"
}
```
*(Alternative for Operator Console: `{"username": "op1", "password": "password"}`)*

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "role": "farmer",
    "username": "Gurpreet Singh",
    "user": {
      "_id": "674ba01f8d4889c09930f12a",
      "name": "Gurpreet Singh",
      "email": "gurpreet.singh@example.com",
      "phone": "9876543210",
      "role": "FARMER",
      "isVerified": false
    }
  }
}
```

#### Error Response (`401 Unauthorized`)
```json
{
  "success": false,
  "message": "Invalid credentials. Password does not match."
}
```

---

### 2.3 Current Authenticated User (`/me`)
Retrieves the profile of the currently authenticated token bearer.

- **Endpoint:** `GET /api/auth/me`
- **Authentication:** Bearer JWT Required (`Authorization: Bearer <token>`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Current user profile retrieved",
  "data": {
    "user": {
      "_id": "674ba01f8d4889c09930f12a",
      "name": "Gurpreet Singh",
      "email": "gurpreet.singh@example.com",
      "phone": "9876543210",
      "role": "FARMER",
      "isVerified": false
    },
    "farmer": {
      "_id": "674ba01f8d4889c09930f12b",
      "farmerName": "Gurpreet Singh",
      "mobileNumber": "9876543210",
      "state": "Punjab",
      "district": "Ludhiana",
      "village": "Sahnewal",
      "verificationStatus": "PENDING"
    }
  }
}
```

---

### 2.4 User Logout
Terminates session or acknowledges client-side token discard.

- **Endpoint:** `POST /api/auth/logout`
- **Authentication:** None

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## 3. Farmer Profile APIs (`/api/farmers`)

### 3.1 Get Logged-in Farmer Profile
- **Endpoint:** `GET /api/farmers/profile`
- **Authentication:** Bearer JWT Required (Role: `FARMER`)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Farmer profile retrieved successfully",
  "data": {
    "_id": "674ba01f8d4889c09930f12b",
    "userId": {
      "_id": "674ba01f8d4889c09930f12a",
      "name": "Gurpreet Singh",
      "email": "gurpreet.singh@example.com",
      "phone": "9876543210",
      "role": "FARMER",
      "isVerified": true
    },
    "farmerName": "Gurpreet Singh",
    "mobileNumber": "9876543210",
    "address": "House 42, GT Road",
    "state": "Punjab",
    "district": "Ludhiana",
    "village": "Sahnewal",
    "landRecordNumber": "PB-LDH-2026-8812",
    "cropDetails": [
      { "cropType": "Wheat", "acreage": 5.5, "season": "Rabi 2026" }
    ],
    "bankAccountDetails": {
      "accountNumber": "**********7890",
      "ifscCode": "SBIN0001234",
      "bankName": "State Bank of India",
      "accountHolderName": "Gurpreet Singh",
      "isVerified": true
    },
    "verificationStatus": "VERIFIED"
  }
}
```

---

### 3.2 Update Farmer Profile
- **Endpoint:** `PUT /api/farmers/profile`
- **Authentication:** Bearer JWT Required (Role: `FARMER`)

#### Request Body (All fields optional)
```json
{
  "address": "Canal View Enclave, GT Road",
  "village": "Kaddon",
  "cropDetails": [
    { "cropType": "Wheat", "acreage": 7.0, "season": "Rabi 2026" },
    { "cropType": "Mustard", "acreage": 2.0, "season": "Rabi 2026" }
  ]
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Farmer profile updated successfully",
  "data": {
    "_id": "674ba01f8d4889c09930f12b",
    "village": "Kaddon",
    "address": "Canal View Enclave, GT Road",
    "cropDetails": [
      { "cropType": "Wheat", "acreage": 7.0, "season": "Rabi 2026" },
      { "cropType": "Mustard", "acreage": 2.0, "season": "Rabi 2026" }
    ]
  }
}
```

---

### 3.3 Get Farmer by ID
- **Endpoint:** `GET /api/farmers/:id`
- **Authentication:** Bearer JWT Required
- **Authorization:** `OPERATOR`, `ADMIN`, or the specific `FARMER` whose `_id` or `userId` is requested.

---

## 4. Mock Agency & Banking Integrations (`/api/integrations`)

### 4.1 Mock Land-Record Verification
Simulates verification against state revenue registries (e.g., Bhulekh, Jamabandi, Dharani).

- **Endpoint:** `POST /api/integrations/agency/verify-land`
- **Authentication:** Optional

#### Request Body
```json
{
  "landRecordNumber": "PB-LDH-2026-8812",
  "farmerName": "Gurpreet Singh",
  "state": "Punjab",
  "district": "Ludhiana",
  "village": "Sahnewal",
  "farmerId": "674ba01f8d4889c09930f12b"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Land ownership verified successfully with state registry for Sahnewal, Ludhiana, Punjab.",
  "data": {
    "verified": true,
    "status": "VERIFIED",
    "referenceId": "LR-VERIF-A1B2C3D4",
    "verifiedAt": "2026-11-30T17:50:00.000Z",
    "landDetails": {
      "khasraNumber": "PB-LDH-2026-8812-KH1",
      "khatauniNumber": "78/1",
      "registeredOwner": "Gurpreet Singh",
      "totalAreaAcres": 5.2,
      "cultivableAreaAcres": 4.8,
      "cropClassification": "Agricultural - Multi-crop irrigated",
      "soilType": "Loam / Alluvial"
    }
  }
}
```

---

### 4.2 Mock Bank Account Verification
Simulates PFMS penny-drop validation and IFSC validation.

- **Endpoint:** `POST /api/integrations/banking/verify-account`
- **Authentication:** Optional

#### Request Body
```json
{
  "accountNumber": "50100234567890",
  "ifscCode": "SBIN0001234",
  "bankName": "State Bank of India",
  "accountHolderName": "Gurpreet Singh"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Bank account and IFSC verified successfully via PFMS simulated penny-drop.",
  "data": {
    "verified": true,
    "status": "ACTIVE",
    "transactionReference": "PFMS-TXN-9F8E7D6C",
    "pennyDropSuccess": true,
    "verifiedAt": "2026-11-30T17:50:00.000Z",
    "maskedAccount": "**********7890"
  }
}
```

---

### 4.3 Mock MSP Payment Status Query
Returns simulated direct benefit transfer (DBT) payment status with MSP calculations.

- **Endpoint:** `GET /api/integrations/banking/msp-status`
- **Query Parameters:** `tokenNumber`, `farmerName`, `quantityQuintals`, `crop`

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "MSP payment status retrieved",
  "data": {
    "bookingId": "BKG-SAMPLE-001",
    "tokenNumber": "WHT-0042",
    "paymentStatus": "PROCESSED",
    "amount": 68250,
    "currency": "INR",
    "utrNumber": "UTR175000004512",
    "bankName": "State Bank of India",
    "accountNumberMasked": "******4321",
    "beneficiaryName": "Gurpreet Singh",
    "processedAt": "2026-11-30T17:50:00.000Z",
    "disbursementMode": "PFMS_DBT"
  }
}
```

---

## 5. SMS & IVR Notification Infrastructure (`/api/notifications`)

### 5.1 Trigger SMS Notification
Dispatches a notification event, formats localized message templates, prints to mock SMS gateway, and persists history into the MongoDB `notifications` collection.

- **Endpoint:** `POST /api/notifications/sms`
- **Supported Scenarios:**
  - `REGISTRATION_SUCCESS`
  - `ACCOUNT_VERIFIED`
  - `BOOKING_CONFIRMATION`
  - `SLOT_RESCHEDULED`
  - `CENTRE_REMINDER`
  - `GATE_IN_CONFIRMATION`
  - `WEIGHMENT_COMPLETED`
  - `QUALITY_CHECK_COMPLETED`
  - `PAYMENT_RELEASED`

#### Request Body
```json
{
  "farmerId": "674ba01f8d4889c09930f12b",
  "mobileNumber": "9876543210",
  "scenario": "BOOKING_CONFIRMATION",
  "data": {
    "farmerName": "Gurpreet Singh",
    "tokenNumber": "WHT-0042",
    "centreName": "Mandi Centre Ludhiana",
    "slotTime": "10:00 AM - 11:00 AM"
  }
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "SMS notification sent successfully",
  "data": {
    "notificationId": "674ba01f8d4889c09930f130",
    "recipient": "9876543210",
    "message": "Slot Confirmed! Token: WHT-0042 at Mandi Centre Ludhiana on 10:00 AM - 11:00 AM. Please bring original Aadhaar & land record copy.",
    "providerResult": {
      "success": true,
      "messageId": "SMS-1733000000000-4821",
      "provider": "MockSmsGateway (Govt SMS Services)"
    }
  }
}
```

---

### 5.2 Trigger Multilingual IVR Voice Call
Simulates voice call transmission with support for Hindi (`hi`), Punjabi (`pa`), and English (`en`).

- **Endpoint:** `POST /api/notifications/ivr`
- **Supported Types:** `BOOKING_STATUS`, `PROCUREMENT_STATUS`, `CUSTOM_ALERT`

#### Request Body
```json
{
  "farmerId": "674ba01f8d4889c09930f12b",
  "mobileNumber": "9876543210",
  "language": "pa",
  "type": "PROCUREMENT_STATUS",
  "data": {
    "farmerName": "Gurpreet Singh",
    "tokenNumber": "WHT-0042",
    "centreName": "Mandi Centre Ludhiana",
    "stage": "Weighment",
    "etaMinutes": 12
  }
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "IVR voice notification completed successfully",
  "data": {
    "notificationId": "674ba01f8d4889c09930f135",
    "recipient": "9876543210",
    "languageUsed": "pa",
    "providerResult": {
      "callSid": "CA-1733000000000-8812",
      "status": "COMPLETED",
      "durationSeconds": 28,
      "voiceScript": "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ Gurpreet Singh ਜੀ। ਟੋਕਨ WHT-0042 ਦੀ ਜਾਣਕਾਰੀ: ਤੁਹਾਡੀ ਫਸਲ Mandi Centre Ludhiana ਵਿਖੇ Weighment ਪੜਾਅ 'ਤੇ ਹੈ। ਲਗਭਗ 12 ਮਿੰਟ ਲੱਗਣਗੇ।"
    }
  }
}
```

---

### 5.3 Notification History Query
- **Endpoint:** `GET /api/notifications/history/:farmerId?`
- **Authentication:** Bearer JWT Required

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Notification history retrieved",
  "data": {
    "total": 3,
    "notifications": [
      {
        "_id": "674ba01f8d4889c09930f135",
        "notificationType": "IVR",
        "status": "DELIVERED",
        "recipientPhone": "9876543210",
        "deliveryTime": "2026-11-30T17:50:00.000Z"
      },
      {
        "_id": "674ba01f8d4889c09930f130",
        "notificationType": "SMS",
        "status": "SENT",
        "recipientPhone": "9876543210",
        "deliveryTime": "2026-11-30T17:49:00.000Z"
      }
    ]
  }
}
```
