// ============================================================
// PS-26032 Smart Procurement Platform — Shared Contracts
// ============================================================

// ── Enums ────────────────────────────────────────────────────

export type UserRole = "operator" | "officer" | "farmer" | "admin";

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
  username?: string;
  identifier?: string;
  email?: string;
  phone?: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  token: string;
  role: UserRole;
  username: string;
  centreId?: string;       // set for operators
  centreName?: string;
  user?: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    isVerified: boolean;
  };
  farmer?: FarmerProfile;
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
  confirmPassword?: string;
  dateOfBirth?: string;
  gender?: "Male" | "Female" | "Other" | "";
  address: string;
  state: string;
  district: string;
  village: string;
  pinCode?: string;
  landRecordNumber: string;
  totalLandArea?: number;
  cropType?: string;
  expectedQuantity?: number;
  cropDetails?: CropItem[];
  bankAccountDetails: BankAccountInfo;
}

export interface FarmerProfile {
  _id: string;
  registrationId?: string;
  userId: string | { _id: string; name: string; email: string; phone: string; role: string; isVerified: boolean; createdAt?: string };
  farmerName: string;
  mobileNumber: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  address: string;
  state: string;
  district: string;
  village: string;
  pinCode?: string;
  landRecordNumber: string;
  totalLandArea?: number;
  cropDetails: CropItem[];
  bankAccountDetails: BankAccountInfo;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  landVerificationStatus?: "PENDING" | "VERIFIED" | "REJECTED";
  landVerificationRef?: string;
  bankVerificationStatus?: string;
  isAccountVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProcurementCentreItem {
  _id: string;
  code: string;
  centreName: string;
  location: string;
  district: string;
  state: string;
  capacity: number;
  availableSlots: number;
  supportedCrops: string[];
  operatingHours: string;
  contactPhone: string;
}

export interface SlotItem {
  _id: string;
  centreId: string;
  date: string;
  timeSlot: string;
  maxCapacity: number;
  bookedCount: number;
  remainingCapacity: number;
  isActive: boolean;
}

export type BookingStatusType = "PENDING" | "CONFIRMED" | "RESCHEDULED" | "CANCELLED" | "COMPLETED";

export type ProcurementStageKey =
  | "BOOKING_CONFIRMED"
  | "FARMER_ARRIVED"
  | "GATE_IN_COMPLETED"
  | "WEIGHMENT_IN_PROGRESS"
  | "QUALITY_INSPECTION"
  | "PRODUCE_ACCEPTED"
  | "PAYMENT_PROCESSING"
  | "PAYMENT_RELEASED";

export interface BookingItem {
  _id: string;
  bookingId: string;
  farmerId: string | FarmerProfile;
  centreId: string | ProcurementCentreItem;
  slotId?: string;
  cropType: string;
  quantity: number;
  bookingDate: string;
  timeSlot: string;
  bookingStatus: BookingStatusType;
  currentStage: ProcurementStageKey;
  tokenNumber: string;
  qrCodeData: string;
  actualWeightKg?: number;
  acceptedQuantity?: number;
  qualityGrade?: string;
  qualityNotes?: string;
  completedAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  _id: string;
  farmerId: string;
  bookingId?: string;
  title: string;
  notificationType: "IN_APP" | "SMS" | "IVR";
  channels: Array<"IN_APP" | "SMS" | "IVR">;
  category: string;
  message: string;
  status: string;
  isRead: boolean;
  readAt?: string;
  deliveryTime: string;
  recipientPhone?: string;
  createdAt: string;
}

export interface PaymentItem {
  _id: string;
  paymentReferenceId: string;
  procurementReferenceId: string;
  farmerId: string;
  bookingId: string | BookingItem;
  cropType: string;
  acceptedQuantity: number;
  mspRate: number;
  expectedPayment: number;
  paymentStatus: "PENDING" | "PROCESSING" | "RELEASED" | "FAILED";
  transactionReference?: string;
  bankName: string;
  accountNumberMasked: string;
  paymentDate?: string;
  createdAt: string;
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

