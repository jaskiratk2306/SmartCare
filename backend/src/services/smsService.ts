import { Notification, INotification, NotificationCategory } from "../models/Notification";
import mongoose from "mongoose";

export type SmsScenario =
  | "REGISTRATION_SUCCESS"
  | "ACCOUNT_VERIFIED"
  | "BOOKING_CONFIRMATION"
  | "SLOT_RESCHEDULED"
  | "BOOKING_CANCELLED"
  | "CENTRE_REMINDER"
  | "FARMER_ARRIVED"
  | "GATE_IN_CONFIRMATION"
  | "WEIGHMENT_COMPLETED"
  | "QUALITY_CHECK_COMPLETED"
  | "PROCUREMENT_ACCEPTED"
  | "PAYMENT_PROCESSING"
  | "PAYMENT_RELEASED";

export interface SendSmsParams {
  farmerId: string | mongoose.Types.ObjectId;
  bookingId?: string | mongoose.Types.ObjectId;
  mobileNumber: string;
  scenario: SmsScenario;
  data?: Record<string, any>;
  customMessage?: string;
  customTitle?: string;
}

export interface SmsProviderResult {
  success: boolean;
  messageId: string;
  provider: string;
  timestamp: string;
  content: string;
}

const SCENARIO_META: Record<SmsScenario, { title: string; category: NotificationCategory }> = {
  REGISTRATION_SUCCESS: { title: "Welcome to SmartCare!", category: "REGISTRATION" },
  ACCOUNT_VERIFIED: { title: "Account & Land Verified", category: "VERIFICATION" },
  BOOKING_CONFIRMATION: { title: "Procurement Slot Confirmed", category: "BOOKING_CONFIRMED" },
  SLOT_RESCHEDULED: { title: "Procurement Slot Rescheduled", category: "BOOKING_RESCHEDULED" },
  BOOKING_CANCELLED: { title: "Procurement Booking Cancelled", category: "BOOKING_CANCELLED" },
  CENTRE_REMINDER: { title: "Procurement Centre Reminder", category: "REMINDER" },
  FARMER_ARRIVED: { title: "Arrival Recorded at Mandi", category: "STAGE_UPDATE" },
  GATE_IN_CONFIRMATION: { title: "Gate-In Completed", category: "GATE_IN" },
  WEIGHMENT_COMPLETED: { title: "Weighment Completed", category: "WEIGHMENT" },
  QUALITY_CHECK_COMPLETED: { title: "Quality Inspection Updated", category: "QUALITY_CHECK" },
  PROCUREMENT_ACCEPTED: { title: "Produce Accepted for MSP", category: "ACCEPTED" },
  PAYMENT_PROCESSING: { title: "MSP Payment Processing", category: "STAGE_UPDATE" },
  PAYMENT_RELEASED: { title: "MSP Payment Released", category: "PAYMENT_RELEASED" },
};

export class SmsService {
  /**
   * Generates localized SMS template text for a given scenario
   */
  public static generateMessage(scenario: SmsScenario, data: Record<string, any> = {}): string {
    const farmerName = data.farmerName || "Kisan";
    const token = data.tokenNumber || "TOKEN";
    const centre = data.centreName || "Procurement Mandi";
    const date = data.bookingDate || data.date || "";
    const slot = data.slotTime || data.timeSlot || "your scheduled slot";
    const when = date ? `${date} (${slot})` : slot;

    switch (scenario) {
      case "REGISTRATION_SUCCESS":
        return `Namaste ${farmerName}, welcome to SmartCare! Your farmer registration (${data.registrationId || "Verified Account"}) is successful. You can now book slots for crop procurement.`;
      case "ACCOUNT_VERIFIED":
        return `Namaste ${farmerName}, your land records and bank details have been verified by the procurement agency.`;
      case "BOOKING_CONFIRMATION":
        return `Slot Confirmed! Booking ${data.bookingId || ""} | Token: ${token} at ${centre} on ${when}. Bring original Aadhaar & land record copy.`;
      case "SLOT_RESCHEDULED":
        return `Notice: Your procurement slot for Token ${token} has been rescheduled to ${when} at ${centre}.`;
      case "BOOKING_CANCELLED":
        return `Booking Cancelled: Your procurement slot for Token ${token} at ${centre} has been cancelled.`;
      case "CENTRE_REMINDER":
        return `Reminder: Your procurement slot is scheduled at ${centre} on ${when}. Token: ${token}.`;
      case "FARMER_ARRIVED":
        return `Arrival Logged: ${farmerName}, your arrival for Token ${token} at ${centre} is registered. Proceed to Gate-In.`;
      case "GATE_IN_CONFIRMATION":
        return `Gate-In Confirmed: Token ${token} has entered ${centre}. Please proceed to Weighment Station 1.`;
      case "WEIGHMENT_COMPLETED":
        return `Weighment Complete for Token ${token}: Recorded net weight is ${data.weight || "0"} kg (${data.quantity || "0"} qtl). Proceed to Quality Assay.`;
      case "QUALITY_CHECK_COMPLETED":
        return `Quality Inspection Update for Token ${token}: Result is ${data.grade || "Passed"} (Grade ${data.qualityGrade || "A"}).`;
      case "PROCUREMENT_ACCEPTED":
        return `Produce Accepted! Token ${token} (${data.acceptedQuantity || data.quantity || "0"} quintals ${data.cropType || ""}) has been accepted at ${centre}. MSP payment is being initiated.`;
      case "PAYMENT_PROCESSING":
        return `Payment Processing: MSP payout of Rs. ${data.amount || "0"} for Token ${token} is being processed via PFMS DBT.`;
      case "PAYMENT_RELEASED":
        return `Payment Released: MSP disbursement of Rs. ${data.amount || "0"} for Token ${token} has been credited to your bank via PFMS (UTR: ${data.utr || "DBT-CONFIRMED"}).`;
      default:
        return `SmartCare Notification: Update regarding your procurement token ${token}.`;
    }
  }

  /**
   * Dispatch SMS via mock SMS provider gateway (without DB write)
   */
  public static dispatchMockSms(mobileNumber: string, content: string): SmsProviderResult {
    const providerResult: SmsProviderResult = {
      success: true,
      messageId: `SMS-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      provider: "MockSmsGateway (Govt SMS Services)",
      timestamp: new Date().toISOString(),
      content,
    };
    console.log(`[SMS-GATEWAY] [To: ${mobileNumber}] -> "${content}"`);
    return providerResult;
  }

  /**
   * Send an SMS + In-App notification, log to mock SMS provider, and persist in MongoDB
   */
  public static async sendSms(params: SendSmsParams): Promise<{
    notification: INotification;
    providerResult: SmsProviderResult;
  }> {
    const { farmerId, bookingId, mobileNumber, scenario, data = {}, customMessage, customTitle } = params;
    const content = customMessage || this.generateMessage(scenario, data);
    const meta = SCENARIO_META[scenario] || { title: "SmartCare Notification", category: "GENERAL" };

    const providerResult = this.dispatchMockSms(mobileNumber, content);

    const notification = await Notification.create({
      farmerId: new mongoose.Types.ObjectId(farmerId.toString()),
      ...(bookingId ? { bookingId: new mongoose.Types.ObjectId(bookingId.toString()) } : {}),
      title: customTitle || meta.title,
      notificationType: "SMS",
      channels: ["IN_APP", "SMS"],
      category: meta.category,
      message: content,
      status: "SENT",
      isRead: false,
      recipientPhone: mobileNumber,
      deliveryTime: new Date(),
      metadata: {
        scenario,
        providerResult,
        ...data,
      },
    });

    return { notification, providerResult };
  }
}
