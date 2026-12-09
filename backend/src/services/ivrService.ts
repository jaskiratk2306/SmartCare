import { Notification, INotification } from "../models/Notification";
import mongoose from "mongoose";

export type IvrLanguage = "en" | "hi" | "pa"; // English, Hindi, Punjabi

export interface IvrCallParams {
  farmerId: string | mongoose.Types.ObjectId;
  bookingId?: string | mongoose.Types.ObjectId;
  mobileNumber: string;
  language?: IvrLanguage;
  type: "BOOKING_STATUS" | "PROCUREMENT_STATUS" | "CUSTOM_ALERT";
  data?: Record<string, any>;
}

export interface IvrProviderResult {
  callSid: string;
  status: "COMPLETED" | "RINGING" | "IN_PROGRESS" | "FAILED";
  provider: string;
  durationSeconds: number;
  languageUsed: IvrLanguage;
  voiceScript: string;
  timestamp: string;
}

export class IvrService {
  /**
   * Generates multilingual voice script audio transcript based on selected language
   */
  public static generateScript(
    type: "BOOKING_STATUS" | "PROCUREMENT_STATUS" | "CUSTOM_ALERT",
    language: IvrLanguage = "hi",
    data: Record<string, any> = {}
  ): string {
    const token = data.tokenNumber || "WHT-0001";
    const status = data.stage || data.status || "Queued";
    const centre = data.centreName || "Procurement Mandi";
    const farmer = data.farmerName || "Farmer";

    const scripts: Record<string, Record<IvrLanguage, string>> = {
      BOOKING_STATUS: {
        en: `Hello ${farmer}. This is SmartCare automated voice system. Your token number is ${token}. Your booking at ${centre} is confirmed. Current status is: ${status}. Press 1 to repeat, press 2 to speak with support.`,
        hi: `नमस्ते ${farmer} जी। यह स्मार्टकेयर स्वचालित वॉइस सेवा है। आपका टोकन नंबर ${token} है। ${centre} में आपकी स्लॉट बुकिंग सुनिश्चित हो चुकी है। वर्तमान स्थिति है: ${status}। दोहराने के लिए 1 दबाएं।`,
        pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${farmer} ਜੀ। ਇਹ ਸਮਾਰਟਕੇਅਰ ਵਾਇਸ ਸੇਵਾ ਹੈ। ਤੁਹਾਡਾ ਟੋਕਨ ਨੰਬਰ ${token} ਹੈ। ${centre} ਵਿਚ ਤੁਹਾਡੀ ਬੁਕਿੰਗ ਦੀ ਮੌਜੂਦਾ ਸਥਿਤੀ ਹੈ: ${status}। ਦੁਬਾਰਾ ਸੁਣਨ ਲਈ 1 ਦਬਾਓ।`,
      },
      PROCUREMENT_STATUS: {
        en: `Hello ${farmer}. Update for Token ${token}: Your produce at ${centre} is now at stage ${status}. Estimated waiting time is approximately ${data.etaMinutes || "15"} minutes.`,
        hi: `नमस्ते ${farmer} जी। टोकन ${token} की ताजा जानकारी: ${centre} पर आपकी फसल वर्तमान में ${status} चरण पर है। अनुमानित समय लगभग ${data.etaMinutes || "15"} मिनट है।`,
        pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${farmer} ਜੀ। ਟੋਕਨ ${token} ਦੀ ਜਾਣਕਾਰੀ: ਤੁਹਾਡੀ ਫਸਲ ${centre} ਵਿਖੇ ${status} ਪੜਾਅ 'ਤੇ ਹੈ। ਲਗਭਗ ${data.etaMinutes || "15"} ਮਿੰਟ ਲੱਗਣਗੇ।`,
      },
      CUSTOM_ALERT: {
        en: `SmartCare Alert for ${farmer}: ${data.alertMessage || "Important update regarding your mandi procurement."}`,
        hi: `स्मार्टकेयर सूचना ${farmer} जी के लिए: ${data.alertMessage || "आपकी मंडी खरीद से संबंधित महत्वपूर्ण सूचना।" }`,
        pa: `ਸਮਾਰਟਕੇਅਰ ਸੂਚਨਾ ${farmer} ਜੀ ਲਈ: ${data.alertMessage || "ਤੁਹਾਡੀ ਮੰਡੀ ਖਰੀਦ ਬਾਰੇ ਮਹੱਤਵਪੂਰਨ ਸੂਚਨਾ।" }`,
      },
    };

    return scripts[type]?.[language] || scripts.BOOKING_STATUS[language];
  }

  /**
   * Initiate mock IVR call simulation, record transcript and persist to MongoDB
   */
  public static async makeIvrCall(params: IvrCallParams): Promise<{
    notification: INotification;
    providerResult: IvrProviderResult;
  }> {
    const { farmerId, bookingId, mobileNumber, language = "hi", type, data = {} } = params;
    const script = this.generateScript(type, language, data);

    // Mock Voice Provider Response (Twilio Voice / Exotel simulation)
    const providerResult: IvrProviderResult = {
      callSid: `CA-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      status: "COMPLETED",
      provider: "MockIvrVoiceGateway (Exotel/Twilio Compatible)",
      durationSeconds: 28,
      languageUsed: language,
      voiceScript: script,
      timestamp: new Date().toISOString(),
    };

    console.log(`[IVR-GATEWAY] [Call To: ${mobileNumber}] [Lang: ${language}] -> "${script}"`);

    const titleMap: Record<string, string> = {
      BOOKING_STATUS: "IVR Voice Call: Booking Status",
      PROCUREMENT_STATUS: "IVR Voice Call: Procurement Status",
      CUSTOM_ALERT: "IVR Voice Alert",
    };

    // Persist to MongoDB Notification Collection
    const notification = await Notification.create({
      farmerId: new mongoose.Types.ObjectId(farmerId.toString()),
      ...(bookingId ? { bookingId: new mongoose.Types.ObjectId(bookingId.toString()) } : {}),
      title: titleMap[type] || "IVR Voice Notification",
      notificationType: "IVR",
      channels: ["IN_APP", "IVR"],
      category: "STAGE_UPDATE",
      message: `[Voice Call ${type}] ${script}`,
      status: "DELIVERED",
      isRead: false,
      recipientPhone: mobileNumber,
      deliveryTime: new Date(),
      metadata: {
        ivrType: type,
        language,
        providerResult,
        ...data,
      },
    });

    return { notification, providerResult };
  }
}
