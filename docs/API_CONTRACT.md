# API Contract — PS-26032 Smart Procurement Platform

> Base URL: `http://localhost:4000` (mock server) | configurable via `NEXT_PUBLIC_API_BASE_URL`

All endpoints return `ApiResponse<T>` (see `/packages/contracts/src/index.ts`).  
Authentication: `Authorization: Bearer <token>` header on all protected routes.

---

## Authentication

### POST /auth/login
Login for operators and officers.

**Request body**
```json
{ "username": "op1", "password": "password" }
```

**Response** `LoginResponse`
```json
{
  "token": "mock-jwt-...",
  "role": "operator",
  "username": "op1",
  "centreId": "centre-1",
  "centreName": "Mandi Centre Ludhiana"
}
```

Mock credentials:
| Username | Password | Role | Centre |
|----------|----------|------|--------|
| op1 | password | operator | centre-1 |
| op2 | password | operator | centre-2 |
| op3 | password | operator | centre-3 |
| officer1 | password | officer | (all) |
| officer2 | password | officer | (all) |

---

## Centres

### GET /centres
Returns all procurement centres.

**Response** `Centre[]`

---

## Tokens

### GET /tokens/:id
Get a single token by ID or token number.

**Response** `Token`

### PATCH /tokens/:id/stage
Advance a token through processing stages.

**Request body** `StageUpdateRequest`
```json
{ "stage": "weighment", "weight": 150 }
```

**Response** `StageUpdateResponse`

---

## Queue

### GET /queue?centreId=&page=&pageSize=
Get the live queue for a centre.

**Query params**
- `centreId` (required)
- `page` (default 1)
- `pageSize` (default 20)

**Response** `PaginatedResponse<QueueEntry>`

---

## Audit Logs

### GET /audit-logs?centreId=&page=&pageSize=&action=&from=&to=
Get audit logs with optional filters.

**Query params**
- `centreId` (required)
- `page`, `pageSize`
- `action` — filter by action string substring
- `from`, `to` — ISO date strings

**Response** `PaginatedResponse<AuditLog>`

---

## Analytics

### GET /analytics/kpis?centreId=
Get KPI data for a centre (or all centres if omitted).

**Response** `KPIData[]`

### GET /analytics/timeseries?centreId=&metric=
Get time-series data.

**Query params**
- `centreId` (required)
- `metric`: `arrivals` | `waiting_time` | `throughput`

**Response** `TimeSeriesResponse`

---

## ETA Prediction

### POST /predict/eta
Predict estimated wait time.

**Request body** `ETAPredictRequest`
```json
{ "centreId": "centre-1", "tokensAhead": 5 }
```

**Response** `ETAPredictResponse`
```json
{ "etaMinutes": 23 }
```

---

## Socket Events

Connect to `NEXT_PUBLIC_SOCKET_URL` with socket.io-client.

| Event | Direction | Payload |
|-------|-----------|---------|
| `queue:update` | Server → Client | `QueueUpdatePayload` |
| `token:stage_changed` | Server → Client | `TokenStageChangedPayload` |
| `alert:congestion` | Server → Client | `CongestionAlertPayload` |

Subscribe to a centre's room: `socket.emit("join:centre", { centreId: "centre-1" })`.
