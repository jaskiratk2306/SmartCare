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
  ApiResponse,
  FarmerRegistrationRequest,
  FarmerProfile,
  LandVerificationPayload,
  BankVerificationPayload,
} from "@smartfarmer/contracts";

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
  const token = localStorage.getItem("auth_token");
  const username = localStorage.getItem("auth_username");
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
    const errorMsg = json.error || json.message || "An error occurred during the request.";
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

  registerFarmer: (body: FarmerRegistrationRequest): Promise<{ token: string; user: any; farmer: FarmerProfile }> =>
    request<{ token: string; user: any; farmer: FarmerProfile }>("/api/auth/register", {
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
  getProfile: (): Promise<FarmerProfile> =>
    request<FarmerProfile>("/api/farmers/profile"),

  updateProfile: (body: Partial<FarmerProfile>): Promise<FarmerProfile> =>
    request<FarmerProfile>("/api/farmers/profile", {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  getById: (id: string): Promise<FarmerProfile> =>
    request<FarmerProfile>(`/api/farmers/${encodeURIComponent(id)}`),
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

  getMspStatus: (params: { tokenNumber?: string; farmerName?: string; quantityQuintals?: number; crop?: string }) => {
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
  get: (
    centreId: string,
    page = 1,
    pageSize = 20
  ): Promise<PaginatedResponse<QueueEntry>> =>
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
