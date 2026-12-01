// ============================================================
// PS-26032 — Central API Client
// All fetch calls go through here. No fetch in components.
// ============================================================
import {
  LoginRequest,
  LoginResponse,
  Token,
  Centre,
  QueueEntry,
  AuditLog,
  KPIData,
  TimeSeriesResponse,
  TimeSeriesMetric,
  StageUpdateRequest,
  StageUpdateResponse,
  ETAPredictRequest,
  ETAPredictResponse,
  PaginatedResponse,
  FarmerRegistrationRequest,
  FarmerProfile,
  LandVerificationPayload,
  BankVerificationPayload,
  ProcurementCentreItem,
  SlotItem,
  BookingItem,
  NotificationItem,
  PaymentItem,
} from "@smartfarmer/contracts";
import { getAuthToken, getAuthUsername, clearAuth } from "./auth";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = getAuthToken();
  const username = getAuthUsername();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (username) headers["x-username"] = username;
  return headers;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...(options.headers ?? {}),
    },
  });

  const text = await res.text();
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ApiError(
      "SERVER_ERROR",
      `Backend service returned non-JSON response (${res.status} ${res.statusText || "Error"}). Please ensure the backend server is running.`,
      res.status
    );
  }

  if (!json.success) {
    if (res.status === 401 && typeof window !== "undefined") {
      // Clear stale token only if calling protected /api/ routes
      if (path.startsWith("/api/") && !path.startsWith("/api/auth/login")) {
        clearAuth();
      }
    }
    const errorMsg =
      (Array.isArray(json.errors) && json.errors[0]?.message) ||
      json.error ||
      json.message ||
      "An error occurred during the request.";
    throw new ApiError(json.code ?? "API_ERROR", errorMsg, res.status);
  }

  return json.data;
}

export const authApi = {
  login: (body: LoginRequest): Promise<LoginResponse> =>
    request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  farmerLogin: (body: LoginRequest): Promise<LoginResponse> =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  registerFarmer: (
    body: FarmerRegistrationRequest
  ): Promise<{ token: string; requiresVerification?: boolean; user: any; farmer: FarmerProfile }> =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  verifyOtp: (body: { identifier: string; otp: string }) =>
    request<any>("/api/auth/verify", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  forgotPassword: (body: { identifier: string }) =>
    request<{ maskedPhone: string; demoResetOtp?: string }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  resetPassword: (body: { identifier: string; otp: string; newPassword: string }) =>
    request<any>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  me: (): Promise<{ user: any; farmer?: FarmerProfile }> =>
    request<{ user: any; farmer?: FarmerProfile }>("/api/auth/me"),

  logout: (): Promise<{ success: boolean; message: string }> =>
    request<{ success: boolean; message: string }>("/api/auth/logout", {
      method: "POST",
    }),
};

export const farmersApi = {
  getProfile: (): Promise<FarmerProfile> => request<FarmerProfile>("/api/farmers/profile"),

  getDetails: (): Promise<FarmerProfile> => request<FarmerProfile>("/api/farmers/details"),

  getDashboard: (): Promise<{
    farmer: FarmerProfile;
    user: any;
    stats: {
      totalBookings: number;
      completedProcurements: number;
      pendingVerificationCount: number;
      pendingVerificationItems: string[];
      verificationStatus: string;
      landVerificationStatus: string;
      bankVerified: boolean;
      paymentStatus: string;
      releasedAmount: number;
      pendingAmount: number;
      unreadNotificationCount: number;
    };
    upcomingBooking: BookingItem | null;
    latestPayment: PaymentItem | null;
    recentNotifications: NotificationItem[];
  }> => request("/api/farmers/dashboard"),

  updateProfile: (body: Partial<FarmerProfile> & { name?: string }): Promise<FarmerProfile> =>
    request<FarmerProfile>("/api/farmers/profile", {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  getById: (id: string): Promise<FarmerProfile> =>
    request<FarmerProfile>(`/api/farmers/${encodeURIComponent(id)}`),
};

export const bookingCentresApi = {
  getAll: (params?: { state?: string; district?: string; crop?: string }): Promise<ProcurementCentreItem[]> => {
    const q = new URLSearchParams();
    if (params?.state) q.set("state", params.state);
    if (params?.district) q.set("district", params.district);
    if (params?.crop) q.set("crop", params.crop);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return request<ProcurementCentreItem[]>(`/api/centres${qs}`);
  },

  getAvailableSlots: (
    centreId: string,
    date: string
  ): Promise<{ centre: ProcurementCentreItem; date: string; slots: SlotItem[] }> =>
    request(
      `/api/slots/available?centreId=${encodeURIComponent(centreId)}&date=${encodeURIComponent(date)}`
    ),
};

export const bookingsApi = {
  create: (body: {
    centreId: string;
    cropType: string;
    quantity: number;
    bookingDate: string;
    timeSlot: string;
    slotId?: string;
  }): Promise<BookingItem> =>
    request<BookingItem>("/api/bookings", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getMyBookings: (status?: string): Promise<BookingItem[]> => {
    const q = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
    return request<BookingItem[]>(`/api/bookings/my-bookings${q}`);
  },

  getById: (id: string): Promise<BookingItem> =>
    request<BookingItem>(`/api/bookings/${encodeURIComponent(id)}`),

  reschedule: (
    id: string,
    body: { bookingDate: string; timeSlot: string; slotId?: string }
  ): Promise<BookingItem> =>
    request<BookingItem>(`/api/bookings/${encodeURIComponent(id)}/reschedule`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  cancel: (id: string, reason?: string): Promise<BookingItem> =>
    request<BookingItem>(`/api/bookings/${encodeURIComponent(id)}/cancel`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    }),
};

export const farmerQueueApi = {
  getQueueStatus: (bookingId: string): Promise<any> =>
    request(`/api/queue/${encodeURIComponent(bookingId)}`),

  getProcurementStatus: (bookingId: string): Promise<any> =>
    request(`/api/procurement/${encodeURIComponent(bookingId)}/status`),

  getHistory: (params?: { status?: string; cropType?: string; search?: string }): Promise<any[]> => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.cropType) q.set("cropType", params.cropType);
    if (params?.search) q.set("search", params.search);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return request<any[]>(`/api/procurement/history${qs}`);
  },
};

export const notificationsApi = {
  getAll: (params?: {
    unreadOnly?: boolean;
    type?: string;
  }): Promise<{ total: number; unreadCount: number; notifications: NotificationItem[] }> => {
    const q = new URLSearchParams();
    if (params?.unreadOnly) q.set("unreadOnly", "true");
    if (params?.type) q.set("type", params.type);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return request(`/api/notifications${qs}`);
  },

  markRead: (id: string): Promise<NotificationItem> =>
    request<NotificationItem>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
    }),

  markAllRead: (): Promise<{ modifiedCount: number }> =>
    request<{ modifiedCount: number }>("/api/notifications/read-all", {
      method: "PATCH",
    }),

  triggerIvr: (body: {
    farmerId: string;
    mobileNumber: string;
    language?: "en" | "hi" | "pa";
    type: "BOOKING_STATUS" | "PROCUREMENT_STATUS" | "CUSTOM_ALERT";
    data?: Record<string, any>;
  }) =>
    request<any>("/api/notifications/ivr", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const paymentsApi = {
  getAll: (): Promise<{
    summary: { totalPayments: number; totalReleased: number; totalPending: number };
    mspRates: Array<{ cropType: string; ratePerQuintal: number; season: string; marketingYear: string }>;
    payments: PaymentItem[];
  }> => request("/api/payments"),

  getById: (id: string): Promise<PaymentItem> =>
    request<PaymentItem>(`/api/payments/${encodeURIComponent(id)}`),
};

export const integrationsApi = {
  verifyLand: (body: LandVerificationPayload) =>
    request<any>("/api/integrations/agency/verify-land", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  verifyBank: (body: BankVerificationPayload) =>
    request<any>("/api/integrations/banking/verify-account", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getMspStatus: (params: {
    tokenNumber?: string;
    farmerName?: string;
    quantityQuintals?: number;
    crop?: string;
  }) => {
    const q = new URLSearchParams();
    if (params.tokenNumber) q.set("tokenNumber", params.tokenNumber);
    if (params.farmerName) q.set("farmerName", params.farmerName);
    if (params.quantityQuintals) q.set("quantityQuintals", String(params.quantityQuintals));
    if (params.crop) q.set("crop", params.crop);
    return request<any>(`/api/integrations/banking/msp-status?${q.toString()}`);
  },
};

export const centresApi = {
  getAll: (): Promise<Centre[]> => request<Centre[]>("/centres"),
};

export const tokensApi = {
  getById: (idOrNumber: string): Promise<Token> =>
    request<Token>(`/tokens/${encodeURIComponent(idOrNumber)}`),

  updateStage: (id: string, body: StageUpdateRequest): Promise<StageUpdateResponse> =>
    request<StageUpdateResponse>(`/tokens/${encodeURIComponent(id)}/stage`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

export const queueApi = {
  get: (centreId: string, page = 1, pageSize = 20): Promise<PaginatedResponse<QueueEntry>> =>
    request<PaginatedResponse<QueueEntry>>(
      `/queue?centreId=${encodeURIComponent(centreId)}&page=${page}&pageSize=${pageSize}`
    ),
};

export const auditLogsApi = {
  get: (params: {
    centreId: string;
    page?: number;
    pageSize?: number;
    action?: string;
    from?: string;
    to?: string;
  }): Promise<PaginatedResponse<AuditLog>> => {
    const q = new URLSearchParams({ centreId: params.centreId });
    if (params.page) q.set("page", String(params.page));
    if (params.pageSize) q.set("pageSize", String(params.pageSize));
    if (params.action) q.set("action", params.action);
    if (params.from) q.set("from", params.from);
    if (params.to) q.set("to", params.to);
    return request<PaginatedResponse<AuditLog>>(`/audit-logs?${q.toString()}`);
  },
};

export const analyticsApi = {
  getKPIs: (centreId?: string): Promise<KPIData[]> => {
    const q = centreId ? `?centreId=${encodeURIComponent(centreId)}` : "";
    return request<KPIData[]>(`/analytics/kpis${q}`);
  },

  getTimeSeries: (centreId: string, metric: TimeSeriesMetric): Promise<TimeSeriesResponse> =>
    request<TimeSeriesResponse>(
      `/analytics/timeseries?centreId=${encodeURIComponent(centreId)}&metric=${encodeURIComponent(metric)}`
    ),
};

export const predictApi = {
  eta: (body: ETAPredictRequest): Promise<ETAPredictResponse> =>
    request<ETAPredictResponse>("/predict/eta", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
