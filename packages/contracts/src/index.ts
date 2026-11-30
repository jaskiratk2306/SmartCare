// ============================================================
// PS-26032 Smart Procurement Platform — Shared Contracts
// ============================================================

// ── Enums ────────────────────────────────────────────────────

export type UserRole = "operator" | "officer";

export type CropType = "wheat" | "paddy" | "mustard";

export type TokenStage =
  | "queued"
  | "gate_in"
  | "weighment"
  | "quality_assay"
  | "accepted"
  | "rejected";

export type QualityGrade = "A" | "B" | "C" | "rejected";

// ── Core Entities ────────────────────────────────────────────

export interface Centre {
  id: string;
  name: string;
  district: string;
  state: string;
  capacity: number;        // tokens per hour
  currentLoad: number;     // active tokens right now
}

export interface Farmer {
  id: string;
  name: string;
  mobileNumber: string;
  aadhaarLast4: string;
  centreId: string;
}

export interface Token {
  id: string;
  tokenNumber: string;     // e.g. "WHT-0042"
  farmerId: string;
  farmerName: string;
  centreId: string;
  crop: CropType;
  quantity: number;        // in quintals
  slotTime: string;        // ISO 8601
  stage: TokenStage;
  weight?: number;         // kg, set at weighment
  qualityGrade?: QualityGrade;
  qualityNotes?: string;
  createdAt: string;
  updatedAt: string;
  etaMinutes?: number;     // estimated minutes to acceptance
}

export interface QueueEntry {
  position: number;
  tokenId: string;
  tokenNumber: string;
  farmerName: string;
  crop: CropType;
  stage: TokenStage;
  etaMinutes: number;
}

export interface AuditLog {
  id: string;
  tokenId: string;
  tokenNumber: string;
  centreId: string;
  action: string;          // e.g. "stage_changed:gate_in->weighment"
  performedBy: string;     // operator username
  details?: Record<string, unknown>;
  timestamp: string;
}

// ── Auth ──────────────────────────────────────────────────────

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  role: UserRole;
  username: string;
  centreId?: string;       // set for operators
  centreName?: string;
}

// ── API Request / Response shapes ────────────────────────────

export interface StageUpdateRequest {
  stage: TokenStage;
  weight?: number;
  qualityGrade?: QualityGrade;
  qualityNotes?: string;
}

export interface StageUpdateResponse {
  token: Token;
  auditLog: AuditLog;
}

export interface ETAPredictRequest {
  centreId: string;
  tokensAhead: number;
}

export interface ETAPredictResponse {
  etaMinutes: number;
}

// ── Analytics ────────────────────────────────────────────────

export interface KPIData {
  centreId: string;
  centreName: string;
  currentLoad: number;
  capacity: number;
  loadPercent: number;
  throughputPerHour: number;
  avgWaitingTimeMinutes: number;
  queueLength: number;
  totalProcessedToday: number;
}

export type TimeSeriesMetric = "arrivals" | "waiting_time" | "throughput";

export interface TimeSeriesPoint {
  hour: string;            // "08:00", "09:00" …
  value: number;
  capacity?: number;       // only for arrivals metric
}

export interface TimeSeriesResponse {
  centreId: string;
  metric: TimeSeriesMetric;
  points: TimeSeriesPoint[];
}

// ── Socket Events ────────────────────────────────────────────

export interface QueueUpdatePayload {
  centreId: string;
  queue: QueueEntry[];
}

export interface TokenStageChangedPayload {
  centreId: string;
  token: Token;
  previousStage: TokenStage;
}

export interface CongestionAlertPayload {
  centreId: string;
  centreName: string;
  loadPercent: number;
  message: string;
}

export type SocketEvents = {
  "queue:update": QueueUpdatePayload;
  "token:stage_changed": TokenStageChangedPayload;
  "alert:congestion": CongestionAlertPayload;
};

// ── API Response Wrapper ──────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ── Pagination ───────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ── Farmer & Registration Contracts ──────────────────────────

export interface CropItem {
  cropType: string;
  acreage?: number;
  estimatedYield?: number;
  season?: string;
}

export interface BankAccountInfo {
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  accountHolderName: string;
  isVerified?: boolean;
}

export interface FarmerRegistrationRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  address: string;
  state: string;
  district: string;
  village: string;
  landRecordNumber: string;
  cropDetails?: CropItem[];
  bankAccountDetails: BankAccountInfo;
}

export interface FarmerProfile {
  _id: string;
  userId: string | { _id: string; name: string; email: string; phone: string; role: string; isVerified: boolean };
  farmerName: string;
  mobileNumber: string;
  address: string;
  state: string;
  district: string;
  village: string;
  landRecordNumber: string;
  cropDetails: CropItem[];
  bankAccountDetails: BankAccountInfo;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
}

export interface LandVerificationPayload {
  landRecordNumber: string;
  farmerName: string;
  state: string;
  district: string;
  village: string;
  farmerId?: string;
}

export interface BankVerificationPayload {
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  accountHolderName: string;
  farmerId?: string;
}

