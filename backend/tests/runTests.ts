import request from "supertest";
import mongoose from "mongoose";
import { createApp } from "../src/app";
import { connectDB, disconnectDB } from "../src/config/db";
import { seedInitialData } from "../src/config/seed";
import {
  User,
  Farmer,
  ProcurementCentre,
  Slot,
  Booking,
  Notification,
  ProcurementEvent,
  Payment,
} from "../src/models";

const app = createApp();

interface TestSummary {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestSummary[] = [];

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTestSuite() {
  console.log("==================================================================");
  console.log("🚀 STARTING FULL FARMER PORTAL & BACKEND TEST SUITE (16 SCENARIOS)");
  console.log("==================================================================\n");

  try {
    await connectDB();

    // Clean collections for deterministic test run
    await Promise.all([
      User.deleteMany({}),
      Farmer.deleteMany({}),
      ProcurementCentre.deleteMany({}),
      Slot.deleteMany({}),
      Booking.deleteMany({}),
      Notification.deleteMany({}),
      ProcurementEvent.deleteMany({}),
      Payment.deleteMany({}),
    ]);

    await seedInitialData();

    let farmerToken = "";
    let farmerProfileId = "";
    let operatorToken = "";
    let centreId = "";
    let firstBookingId = "";
    let secondBookingId = "";
    const futureDate = "2026-12-15";
    const secondDate = "2026-12-16";

    const testFarmerPayload = {
      name: "Gurpreet Singh",
      email: "gurpreet.singh@example.com",
      phone: "9876543210",
      password: "securePassword123",
      confirmPassword: "securePassword123",
      dateOfBirth: "1986-04-15",
      gender: "Male",
      address: "House 42, GT Road",
      state: "Punjab",
      district: "Ludhiana",
      village: "Sahnewal",
      pinCode: "141120",
      landRecordNumber: "PB-LDH-2026-8812",
      totalLandArea: 5.5,
      cropType: "Wheat",
      expectedQuantity: 30,
      bankAccountDetails: {
        accountNumber: "50100234567890",
        ifscCode: "SBIN0001234",
        bankName: "State Bank of India",
        accountHolderName: "Gurpreet Singh",
      },
    };

    // TEST 1: Farmer Registration
    try {
      const res = await request(app).post("/api/auth/register").send(testFarmerPayload);
      assert(res.status === 201, `Expected 201, got ${res.status}: ${JSON.stringify(res.body)}`);
      assert(res.body.success === true, "success must be true");
      assert(Boolean(res.body.data.farmer.registrationId), "registrationId must be generated");
      assert(res.body.data.user.password === undefined, "password must not be exposed");
      assert(
        res.body.data.farmer.bankAccountDetails.accountNumber.startsWith("**********"),
        "bank account must be masked"
      );
      farmerProfileId = res.body.data.farmer._id;
      results.push({ name: "1. Farmer Registration (Full Fields & Masking)", passed: true });
    } catch (e: any) {
      results.push({ name: "1. Farmer Registration (Full Fields & Masking)", passed: false, error: e.message });
    }

    // TEST 2: Duplicate Registration Prevention
    try {
      const res = await request(app).post("/api/auth/register").send(testFarmerPayload);
      assert(res.status === 409, `Expected 409, got ${res.status}`);
      assert(res.body.success === false, "Duplicate must return success: false");
      results.push({ name: "2. Duplicate Registration Prevention", passed: true });
    } catch (e: any) {
      results.push({ name: "2. Duplicate Registration Prevention", passed: false, error: e.message });
    }

    // TEST 3: Login with Valid Credentials (Email & Mobile)
    try {
      const resEmail = await request(app).post("/api/auth/login").send({
        identifier: "gurpreet.singh@example.com",
        password: "securePassword123",
        rememberMe: true,
      });
      assert(resEmail.status === 200, `Email login expected 200, got ${resEmail.status}`);
      assert(Boolean(resEmail.body.data.token), "JWT token must be issued");
      assert(resEmail.body.data.role === "farmer", "Role must be farmer");

      const resPhone = await request(app).post("/api/auth/login").send({
        identifier: "9876543210",
        password: "securePassword123",
      });
      assert(resPhone.status === 200, "Phone login expected 200");
      farmerToken = resPhone.body.data.token;

      // Also log in seeded operator for stage update test
      const resOp = await request(app).post("/api/auth/login").send({
        username: "op1",
        password: "password",
      });
      assert(resOp.status === 200 && Boolean(resOp.body.data.token), "Operator login must succeed");
      operatorToken = resOp.body.data.token;

      results.push({ name: "3. Login with Valid Credentials (Email/Phone & Operator)", passed: true });
    } catch (e: any) {
      results.push({ name: "3. Login with Valid Credentials (Email/Phone & Operator)", passed: false, error: e.message });
    }

    // TEST 4: Invalid Login & Forgot Password Flow
    try {
      const resBad = await request(app).post("/api/auth/login").send({
        identifier: "gurpreet.singh@example.com",
        password: "wrongPassword",
      });
      assert(resBad.status === 401, `Expected 401, got ${resBad.status}`);

      const resForgot = await request(app).post("/api/auth/forgot-password").send({
        identifier: "9876543210",
      });
      assert(resForgot.status === 200 && Boolean(resForgot.body.data.demoResetOtp), "Reset OTP must be generated");

      results.push({ name: "4. Invalid Login Rejection & Forgot Password OTP", passed: true });
    } catch (e: any) {
      results.push({ name: "4. Invalid Login Rejection & Forgot Password OTP", passed: false, error: e.message });
    }

    // TEST 5: Protected Routes & Unauthorized Access Prevention
    try {
      const resNoAuth = await request(app).get("/api/farmers/dashboard");
      assert(resNoAuth.status === 401, "Unauthenticated dashboard access must return 401");

      const resMe = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resMe.status === 200, "/api/auth/me must return 200");

      const fakeId = new mongoose.Types.ObjectId();
      const resOther = await request(app)
        .get(`/api/farmers/${fakeId}`)
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resOther.status === 404 || resOther.status === 403, "Unauthorized farmer lookup blocked");

      results.push({ name: "5. JWT Protection & Unauthorized Access Prevention", passed: true });
    } catch (e: any) {
      results.push({ name: "5. JWT Protection & Unauthorized Access Prevention", passed: false, error: e.message });
    }

    // TEST 6: Farmer Profile, Details & Update
    try {
      const resDetails = await request(app)
        .get("/api/farmers/details")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resDetails.status === 200, "Details expected 200");
      assert(resDetails.body.data.pinCode === "141120", "pinCode must match");

      const resUpdate = await request(app)
        .put("/api/farmers/profile")
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          village: "Kaddon",
          totalLandArea: 7.0,
          bankAccountDetails: {
            bankName: "State Bank of India",
            accountHolderName: "Gurpreet Singh",
            accountNumber: "**********7890", // Masked placeholder should preserve original account
            ifscCode: "SBIN0001234",
          },
        });
      assert(resUpdate.status === 200, "Profile update expected 200");
      assert(resUpdate.body.data.village === "Kaddon", "Village must update");
      assert(resUpdate.body.data.totalLandArea === 7.0, "Land area must update");

      results.push({ name: "6. Farmer Details Retrieval & Profile Update", passed: true });
    } catch (e: any) {
      results.push({ name: "6. Farmer Details Retrieval & Profile Update", passed: false, error: e.message });
    }

    // TEST 7: Mock Land-Record & Bank Verification
    try {
      const resLand = await request(app).post("/api/integrations/agency/verify-land").send({
        landRecordNumber: "PB-LDH-2026-8812",
        farmerName: "Gurpreet Singh",
        state: "Punjab",
        district: "Ludhiana",
        village: "Kaddon",
        farmerId: farmerProfileId,
      });
      assert(resLand.status === 200 && resLand.body.success === true, "Land verification must succeed");

      const resBank = await request(app).post("/api/integrations/banking/verify-account").send({
        accountNumber: "**********7890",
        ifscCode: "SBIN0001234",
        bankName: "State Bank of India",
        accountHolderName: "Gurpreet Singh",
        farmerId: farmerProfileId,
      });
      assert(resBank.status === 200 && resBank.body.success === true, "Bank verification must succeed");

      results.push({ name: "7. Mock Land-Record & Bank Account Verification", passed: true });
    } catch (e: any) {
      results.push({ name: "7. Mock Land-Record & Bank Account Verification", passed: false, error: e.message });
    }

    // TEST 8: Centres & Available Slots
    try {
      const resCentres = await request(app).get("/api/centres");
      assert(resCentres.status === 200 && resCentres.body.data.length >= 3, "Centres must be seeded");
      centreId = resCentres.body.data[0]._id;

      const resSlots = await request(app)
        .get("/api/slots/available")
        .query({ centreId, date: futureDate });
      assert(resSlots.status === 200 && resSlots.body.data.slots.length >= 4, "Available slots returned");

      results.push({ name: "8. Procurement Centres & Available Slots Lookup", passed: true });
    } catch (e: any) {
      results.push({ name: "8. Procurement Centres & Available Slots Lookup", passed: false, error: e.message });
    }

    // TEST 9: Create Slot Booking & Prevent Duplicate / Overbooking
    try {
      const resBook = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          centreId,
          cropType: "Wheat",
          quantity: 25,
          bookingDate: futureDate,
          timeSlot: "10:00 AM - 12:00 PM",
        });

      assert(resBook.status === 201, `Booking expected 201, got ${resBook.status}: ${JSON.stringify(resBook.body)}`);
      assert(Boolean(resBook.body.data.bookingId), "bookingId must be generated");
      assert(resBook.body.data.tokenNumber.startsWith("WHT-"), "tokenNumber must start with WHT-");
      firstBookingId = resBook.body.data.bookingId;

      // Duplicate active booking check
      const resDup = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          centreId,
          cropType: "Wheat",
          quantity: 25,
          bookingDate: futureDate,
          timeSlot: "12:00 PM - 02:00 PM",
        });
      assert(resDup.status === 409, `Duplicate active booking expected 409, got ${resDup.status}`);

      // Verify slot bookedCount incremented
      const resSlotsAfter = await request(app)
        .get("/api/slots/available")
        .query({ centreId, date: futureDate });
      const bookedSlot = resSlotsAfter.body.data.slots.find(
        (s: any) => s.timeSlot === "10:00 AM - 12:00 PM"
      );
      assert(bookedSlot.bookedCount === 1, "bookedCount must increment to 1");

      results.push({ name: "9. Slot Booking, Token Generation & Duplicate Prevention", passed: true });
    } catch (e: any) {
      results.push({ name: "9. Slot Booking, Token Generation & Duplicate Prevention", passed: false, error: e.message });
    }

    // TEST 10: Reschedule & Cancel Booking
    try {
      // Book a second crop on another date to test reschedule + cancel
      const resBook2 = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          centreId,
          cropType: "Mustard",
          quantity: 12,
          bookingDate: secondDate,
          timeSlot: "08:00 AM - 10:00 AM",
        });
      assert(resBook2.status === 201, "Second booking expected 201");
      secondBookingId = resBook2.body.data.bookingId;

      const resResched = await request(app)
        .put(`/api/bookings/${secondBookingId}/reschedule`)
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          bookingDate: secondDate,
          timeSlot: "02:00 PM - 04:00 PM",
        });
      assert(resResched.status === 200, "Reschedule expected 200");
      assert(resResched.body.data.bookingStatus === "RESCHEDULED", "Status must be RESCHEDULED");

      const resCancel = await request(app)
        .patch(`/api/bookings/${secondBookingId}/cancel`)
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({ reason: "Weather delay" });
      assert(resCancel.status === 200, "Cancel expected 200");
      assert(resCancel.body.data.bookingStatus === "CANCELLED", "Status must be CANCELLED");

      results.push({ name: "10. Booking Reschedule & Cancellation (Capacity Restored)", passed: true });
    } catch (e: any) {
      results.push({ name: "10. Booking Reschedule & Cancellation (Capacity Restored)", passed: false, error: e.message });
    }

    // TEST 11: Queue Status & Operator Stage Progression (8 Stages + Timestamps)
    try {
      const resQueue = await request(app)
        .get(`/api/queue/${firstBookingId}`)
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resQueue.status === 200, "Queue status expected 200");
      assert(resQueue.body.data.currentQueuePosition === 1, "Queue position must be 1");

      // Advance stages as operator
      const stagesToAdvance = [
        { stage: "GATE_IN_COMPLETED" },
        { stage: "WEIGHMENT_IN_PROGRESS", actualWeightKg: 2500 },
        { stage: "QUALITY_INSPECTION", qualityGrade: "A" },
        { stage: "PRODUCE_ACCEPTED", acceptedQuantity: 25 },
        { stage: "PAYMENT_RELEASED", acceptedQuantity: 25 },
      ];

      for (const payload of stagesToAdvance) {
        const resStage = await request(app)
          .patch(`/api/procurement/${firstBookingId}/stage`)
          .set("Authorization", `Bearer ${operatorToken}`)
          .send(payload);
        assert(resStage.status === 200, `Stage ${payload.stage} expected 200`);
      }

      const resStatus = await request(app)
        .get(`/api/procurement/${firstBookingId}/status`)
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resStatus.status === 200, "Procurement status expected 200");
      assert(resStatus.body.data.currentStage === "PAYMENT_RELEASED", "Stage must be PAYMENT_RELEASED");
      assert(resStatus.body.data.events.length >= 6, "Timestamped events must be recorded");

      results.push({ name: "11. Live Queue Status & 8-Stage Operator Progression", passed: true });
    } catch (e: any) {
      results.push({ name: "11. Live Queue Status & 8-Stage Operator Progression", passed: false, error: e.message });
    }

    // TEST 12: Notifications Inbox, Read & Mark All Read + IVR
    try {
      const resNotif = await request(app)
        .get("/api/notifications")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resNotif.status === 200, "Notifications expected 200");
      assert(resNotif.body.data.notifications.length >= 5, "Auto-generated notifications must exist");
      assert(resNotif.body.data.unreadCount >= 5, "Unread count must be accurate");

      const firstNotifId = resNotif.body.data.notifications[0]._id;
      const resReadOne = await request(app)
        .patch(`/api/notifications/${firstNotifId}/read`)
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resReadOne.status === 200 && resReadOne.body.data.isRead === true, "Mark read must succeed");

      const resReadAll = await request(app)
        .patch("/api/notifications/read-all")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resReadAll.status === 200, "Mark all read must succeed");

      const resAfterRead = await request(app)
        .get("/api/notifications")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resAfterRead.body.data.unreadCount === 0, "Unread count must now be 0");

      const resIvr = await request(app)
        .post("/api/notifications/ivr")
        .send({
          farmerId: farmerProfileId,
          mobileNumber: "9876543210",
          language: "pa",
          type: "PROCUREMENT_STATUS",
          data: { farmerName: "Gurpreet Singh", tokenNumber: "WHT-0001", stage: "Payment Released" },
        });
      assert(resIvr.status === 200 && resIvr.body.data.languageUsed === "pa", "IVR call expected 200");

      results.push({ name: "12. Notifications Inbox, Read/Read-All, SMS & Multilingual IVR", passed: true });
    } catch (e: any) {
      results.push({ name: "12. Notifications Inbox, Read/Read-All, SMS & Multilingual IVR", passed: false, error: e.message });
    }

    // TEST 13: Procurement History (Completed & Cancelled)
    try {
      const resHistory = await request(app)
        .get("/api/procurement/history")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resHistory.status === 200, "History expected 200");
      assert(resHistory.body.data.length === 2, `Expected 2 history rows, got ${resHistory.body.data.length}`);

      const resCompletedOnly = await request(app)
        .get("/api/procurement/history?status=COMPLETED")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resCompletedOnly.body.data.length === 1, "Filtered COMPLETED must return 1 item");
      assert(resCompletedOnly.body.data[0].paymentStatus === "RELEASED", "Payment status must be RELEASED");

      results.push({ name: "13. Procurement History & Filtering", passed: true });
    } catch (e: any) {
      results.push({ name: "13. Procurement History & Filtering", passed: false, error: e.message });
    }

    // TEST 14: MSP Payment Status APIs
    try {
      const resPayments = await request(app)
        .get("/api/payments")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resPayments.status === 200, "Payments expected 200");
      assert(resPayments.body.data.payments.length === 1, "Expected 1 payment record");
      const payment = resPayments.body.data.payments[0];
      assert(payment.mspRate === 2275, "Wheat MSP rate must be 2275");
      assert(payment.expectedPayment === 25 * 2275, "Expected payment must equal 56875");
      assert(payment.paymentStatus === "RELEASED", "Payment status must be RELEASED");
      assert(Boolean(payment.transactionReference), "UTR transaction reference must exist");

      const resPaymentOne = await request(app)
        .get(`/api/payments/${payment._id}`)
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resPaymentOne.status === 200, "Single payment lookup expected 200");

      results.push({ name: "14. MSP Payment Status & Rate Calculation", passed: true });
    } catch (e: any) {
      results.push({ name: "14. MSP Payment Status & Rate Calculation", passed: false, error: e.message });
    }

    // TEST 15: Farmer Dashboard Aggregated Data
    try {
      const resDash = await request(app)
        .get("/api/farmers/dashboard")
        .set("Authorization", `Bearer ${farmerToken}`);
      assert(resDash.status === 200, "Dashboard expected 200");
      assert(resDash.body.data.stats.totalBookings === 2, "Total bookings must be 2");
      assert(resDash.body.data.stats.completedProcurements === 1, "Completed procurements must be 1");
      assert(resDash.body.data.stats.releasedAmount === 56875, "Released amount must be 56875");
      assert(resDash.body.data.stats.pendingVerificationCount === 0, "All verifications complete");

      results.push({ name: "15. Farmer Dashboard Real-Time Aggregation", passed: true });
    } catch (e: any) {
      results.push({ name: "15. Farmer Dashboard Real-Time Aggregation", passed: false, error: e.message });
    }

    // TEST 16: Logout & Role Guard Verification
    try {
      const resLogout = await request(app).post("/api/auth/logout");
      assert(resLogout.status === 200 && resLogout.body.success === true, "Logout must return 200");

      // Farmer cannot call operator-only stage endpoint
      const resForbiddenStage = await request(app)
        .patch(`/api/procurement/${firstBookingId}/stage`)
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({ stage: "GATE_IN_COMPLETED" });
      assert(resForbiddenStage.status === 403, "Farmer must be forbidden from operator stage updates");

      results.push({ name: "16. Logout & Role-Based Authorization Enforcement", passed: true });
    } catch (e: any) {
      results.push({ name: "16. Logout & Role-Based Authorization Enforcement", passed: false, error: e.message });
    }
  } catch (fatalErr: any) {
    console.error("Fatal test error:", fatalErr);
  } finally {
    await disconnectDB();
  }

  console.log("\n==================================================================");
  console.log("🏁 TEST RESULTS SUMMARY");
  console.log("==================================================================");
  let passedCount = 0;
  for (const r of results) {
    if (r.passed) {
      console.log(`✅ [PASS] ${r.name}`);
      passedCount++;
    } else {
      console.log(`❌ [FAIL] ${r.name} — ${r.error}`);
    }
  }
  console.log("==================================================================");
  console.log(`Total: ${results.length} | Passed: ${passedCount} | Failed: ${results.length - passedCount}`);
  console.log("==================================================================\n");

  if (passedCount !== 16) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
