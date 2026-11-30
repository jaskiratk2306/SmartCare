import { Notification, INotification } from "../models/Notification";
import mongoose from "mongoose";

export type SmsScenario =
  | "REGISTRATION_SUCCESS"
  | "ACCOUNT_VERIFIED"
  | "BOOKING_CONFIRMATION"
  | "SLOT_RESCHEDULED"
  | "CENTRE_REMINDER"
  | "GATE_IN_CONFIRMATION"
  | "WEIGHMENT_COMPLETED"
  | "QUALITY_CHECK_COMPLETED"
  | "PAYMENT_RELEASED";

export interface SendSmsParams {
  farmerId: string | mongoose.Types.ObjectId;
  mobileNumber: string;
  scenario: SmsScenario;
  data?: Record<string, any>;
  customMessage?: string;
}

export interface SmsProviderResult {
  success: boolean;
  messageId: string;
  provider: string;
  timestamp: string;
  content: string;
}

export class SmsService {
  /**
   * Generates localized SMS template text for a given scenario
   */
  public static generateMessage(scenario: SmsScenario, data: Record<string, any> = {}): string {
    const farmerName = data.farmerName || "Kisan";
    const token = data.tokenNumber || "TOKEN";
    const centre = data.centreName || "Procurement Mandi";
    const date = data.slotTime || data.date || "your scheduled slot";

    switch (scenario) {
      case "REGISTRATION_SUCCESS":
        return `Namaste ${farmerName}, welcome to SmartCare! Your farmer registration is successful. You can now book slots for crop procurement.`;
      case "ACCOUNT_VERIFIED":
        return `Namaste ${farmerName}, your land records and bank details have been verified by the procurement agency.`;
      case "BOOKING_CONFIRMATION":
        return `Slot Confirmed! Token: ${token} at ${centre} on ${date}. Please bring original Aadhaar & land record copy.`;
      case "SLOT_RESCHEDULED":
        return `Notice: Your procurement slot for Token ${token} has been rescheduled to ${date} at ${centre}.`;
      case "CENTRE_REMINDER":
        return `Reminder: Your procurement slot is scheduled tomorrow at ${centre}. Slot: ${date}. Token: ${token}.`;
      case "GATE_IN_CONFIRMATION":
        return `Gate In Confirmed: Token ${token} has arrived at ${centre}. Please proceed to Weighment Station 1.`;
      case "WEIGHMENT_COMPLETED":
        return `Weighment Complete for Token ${token}: Recorded net weight is ${data.weight || "0"} kg. Proceed to Quality Assay.`;
      case "QUALITY_CHECK_COMPLETED":
        return `Quality Check Complete for Token ${token}: Result is ${data.grade || "Accepted"} (Grade ${data.qualityGrade || "A"}).`;
      case "PAYMENT_RELEASED":
        return `Payment Update: MSP disbursement of Rs. ${data.amount || "0"} for Token ${token} has been initiated to your bank via PFMS (UTR: ${data.utr || "DBT-INITIATED"}).`;
      default:
        return `SmartCare Notification: Update regarding your procurement token ${token}.`;
    }
  }

  /**
   * Send an SMS notification, log to mock SMS provider, and persist in MongoDB
   */
  public static async sendSms(params: SendSmsParams): Promise<{
    notification: INotification;
    providerResult: SmsProviderResult;
  }> {
    const { farmerId, mobileNumber, scenario, data = {}, customMessage } = params;
    const content = customMessage || this.generateMessage(scenario, data);

    // Mock SMS Gateway Transmission (Twilio / Gupshup / CDAC simulation)
    const providerResult: SmsProviderResult = {
      success: true,
      messageId: `SMS-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      provider: "MockSmsGateway (Govt SMS Services)",
      timestamp: new Date().toISOString(),
      content,
    };

    console.log(`[SMS-GATEWAY] [To: ${mobileNumber}] -> "${content}"`);

    // Persist notification record to MongoDB
    const notification = await Notification.create({
      farmerId: new mongoose.Types.ObjectId(farmerId.toString()),
      notificationType: "SMS",
      message: content,
      status: "SENT",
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
