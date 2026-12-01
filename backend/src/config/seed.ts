import { ProcurementCentre } from "../models/ProcurementCentre";
import { User } from "../models/User";

export const DEFAULT_TIME_SLOTS = [
  { timeSlot: "08:00 AM - 10:00 AM", maxCapacity: 10 },
  { timeSlot: "10:00 AM - 12:00 PM", maxCapacity: 12 },
  { timeSlot: "12:00 PM - 02:00 PM", maxCapacity: 10 },
  { timeSlot: "02:00 PM - 04:00 PM", maxCapacity: 10 },
  { timeSlot: "04:00 PM - 06:00 PM", maxCapacity: 8 },
];

export const SEED_CENTRES = [
  {
    code: "centre-1",
    centreName: "Mandi Centre Ludhiana",
    location: "Gill Road Grain Market, Ludhiana",
    district: "Ludhiana",
    state: "Punjab",
    capacity: 50,
    availableSlots: 50,
    supportedCrops: ["Wheat", "Paddy", "Mustard", "Maize"],
    operatingHours: "08:00 AM - 06:00 PM",
    contactPhone: "0161-2401551",
  },
  {
    code: "centre-2",
    centreName: "Mandi Centre Amritsar",
    location: "Bhagtanwala Anaj Mandi, Amritsar",
    district: "Amritsar",
    state: "Punjab",
    capacity: 45,
    availableSlots: 45,
    supportedCrops: ["Wheat", "Paddy", "Mustard"],
    operatingHours: "08:00 AM - 06:00 PM",
    contactPhone: "0183-2501551",
  },
  {
    code: "centre-3",
    centreName: "Mandi Centre Patiala",
    location: "Sirhind Road New Grain Market, Patiala",
    district: "Patiala",
    state: "Punjab",
    capacity: 40,
    availableSlots: 40,
    supportedCrops: ["Wheat", "Paddy", "Gram"],
    operatingHours: "08:00 AM - 06:00 PM",
    contactPhone: "0175-2301551",
  },
  {
    code: "centre-4",
    centreName: "Mandi Centre Jalandhar",
    location: "Jalandhar Cantt Procurement Hub",
    district: "Jalandhar",
    state: "Punjab",
    capacity: 35,
    availableSlots: 35,
    supportedCrops: ["Wheat", "Paddy", "Maize", "Barley"],
    operatingHours: "08:00 AM - 06:00 PM",
    contactPhone: "0181-2201551",
  },
  {
    code: "centre-5",
    centreName: "Mandi Centre Karnal",
    location: "Sector 12 New Grain Market, Karnal",
    district: "Karnal",
    state: "Haryana",
    capacity: 50,
    availableSlots: 50,
    supportedCrops: ["Wheat", "Paddy", "Mustard"],
    operatingHours: "08:00 AM - 06:00 PM",
    contactPhone: "0184-2251551",
  },
];

export const SEED_STAFF_USERS = [
  {
    name: "op1",
    email: "op1@smartcare.gov.in",
    phone: "9000000001",
    password: "password",
    role: "OPERATOR" as const,
    isVerified: true,
  },
  {
    name: "op2",
    email: "op2@smartcare.gov.in",
    phone: "9000000002",
    password: "password",
    role: "OPERATOR" as const,
    isVerified: true,
  },
  {
    name: "officer1",
    email: "officer1@smartcare.gov.in",
    phone: "9000000003",
    password: "password",
    role: "ADMIN" as const,
    isVerified: true,
  },
];

export async function seedInitialData(): Promise<void> {
  // Seed procurement centres if empty
  const existingCount = await ProcurementCentre.countDocuments();
  if (existingCount === 0) {
    await ProcurementCentre.insertMany(SEED_CENTRES);
    console.log(`[Seed] Seeded ${SEED_CENTRES.length} procurement centres.`);
  }

  // Ensure staff users exist for operator/admin operations
  for (const staff of SEED_STAFF_USERS) {
    const exists = await User.findOne({ email: staff.email });
    if (!exists) {
      await User.create(staff);
    }
  }
}
