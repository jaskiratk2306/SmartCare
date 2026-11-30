import request from "supertest";
import mongoose from "mongoose";
import { createApp } from "../src/app";
import { connectDB, disconnectDB } from "../src/config/db";
import { User } from "../src/models/User";
import { Farmer } from "../src/models/Farmer";
import { Notification } from "../src/models/Notification";

const app = createApp();

interface TestSummary {
  name: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestSummary[] = [];

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTestSuite() {
  console.log("==================================================================");
  console.log("🚀 STARTING AUTOMATED TEST SUITE: SMARTCARE BACKEND (10 SCENARIOS)");
  console.log("==================================================================\n");

  try {
    // 1. Initialize DB
    await connectDB();

    // Clean test database
    await User.deleteMany({});
    await Farmer.deleteMany({});
    await Notification.deleteMany({});

    let farmerToken = "";
    let farmerUserId = "";
    let farmerProfileId = "";

    const testFarmerPayload = {
      name: "Gurpreet Singh",
      email: "gurpreet.singh@example.com",
      phone: "9876543210",
      password: "securePassword123",
      address: "House 42, GT Road",
      state: "Punjab",
      district: "Ludhiana",
      village: "Sahnewal",
      landRecordNumber: "PB-LDH-2026-8812",
      cropDetails: [
        { cropType: "Wheat", acreage: 5.5, estimatedYield: 95, season: "Rabi 2026" },
      ],
      bankAccountDetails: {
        accountNumber: "50100234567890",
        ifscCode: "SBIN0001234",
        bankName: "State Bank of India",
        accountHolderName: "Gurpreet Singh",
      },
    };

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 1: Farmer registration
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 1] Testing Farmer Registration (POST /api/auth/register)...");
      const res = await request(app)
        .post("/api/auth/register")
        .send(testFarmerPayload);

      assert(res.status === 201, `Expected status 201, received ${res.status}`);
      assert(res.body.success === true, "Response success must be true");
      assert(Boolean(res.body.data.token), "JWT token must be returned");
      assert(res.body.data.user.email === "gurpreet.singh@example.com", "Email must match");
      assert(res.body.data.user.role === "FARMER", "Role must be FARMER");
      assert(res.body.data.user.password === undefined, "Password hash must not be exposed");
      assert(
        res.body.data.farmer.bankAccountDetails.accountNumber.startsWith("**********"),
        "Bank account number must be masked in response"
      );

      farmerToken = res.body.data.token;
      farmerUserId = res.body.data.user._id;
      farmerProfileId = res.body.data.farmer._id;

      results.push({ name: "1. Farmer Registration", passed: true });
      console.log("   ✅ PASSED: Farmer registered, User & Farmer profile created, password hashed.\n");
    } catch (e: any) {
      results.push({ name: "1. Farmer Registration", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 2: Duplicate registration prevention
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 2] Testing Duplicate Registration Prevention...");
      // Try registering with same email & phone
      const resDuplicate = await request(app)
        .post("/api/auth/register")
        .send(testFarmerPayload);

      assert(resDuplicate.status === 409, `Expected 409 Conflict, received ${resDuplicate.status}`);
      assert(resDuplicate.body.success === false, "Expected success to be false");
      assert(
        resDuplicate.body.message.includes("already registered"),
        "Expected duplicate error message"
      );

      results.push({ name: "2. Duplicate Registration Prevention", passed: true });
      console.log("   ✅ PASSED: Duplicate registration correctly rejected with HTTP 409.\n");
    } catch (e: any) {
      results.push({ name: "2. Duplicate Registration Prevention", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 3: Login with valid credentials
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 3] Testing Login with Valid Credentials (POST /api/auth/login)...");
      const resLogin = await request(app)
        .post("/api/auth/login")
        .send({
          email: "gurpreet.singh@example.com",
          password: "securePassword123",
        });

      assert(resLogin.status === 200, `Expected 200 OK, received ${resLogin.status}`);
      assert(resLogin.body.success === true, "Login must succeed");
      assert(Boolean(resLogin.body.data.token), "JWT token must be returned");
      assert(resLogin.body.data.role === "farmer", "Role must be farmer");

      results.push({ name: "3. Login with Valid Credentials", passed: true });
      console.log("   ✅ PASSED: Valid credentials authenticated, JWT token issued.\n");
    } catch (e: any) {
      results.push({ name: "3. Login with Valid Credentials", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 4: Login with invalid credentials
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 4] Testing Login with Invalid Credentials...");
      const resBadPass = await request(app)
        .post("/api/auth/login")
        .send({
          email: "gurpreet.singh@example.com",
          password: "wrongPassword999",
        });

      assert(resBadPass.status === 401, `Expected 401 Unauthorized, received ${resBadPass.status}`);
      assert(resBadPass.body.success === false, "Login must fail");

      results.push({ name: "4. Login with Invalid Credentials", passed: true });
      console.log("   ✅ PASSED: Invalid password rejected with HTTP 401.\n");
    } catch (e: any) {
      results.push({ name: "4. Login with Invalid Credentials", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 5: JWT-protected routes
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 5] Testing JWT Protected Route (GET /api/auth/me)...");
      // Call without token -> should fail
      const resNoToken = await request(app).get("/api/auth/me");
      assert(resNoToken.status === 401, `Expected 401 without token, received ${resNoToken.status}`);

      // Call with valid token -> should succeed
      const resWithToken = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${farmerToken}`);

      assert(resWithToken.status === 200, `Expected 200 with token, received ${resWithToken.status}`);
      assert(resWithToken.body.success === true, "Me endpoint must succeed");
      assert(resWithToken.body.data.user.email === "gurpreet.singh@example.com", "User email must match");

      results.push({ name: "5. JWT Protected Routes", passed: true });
      console.log("   ✅ PASSED: Unauthenticated requests blocked; authenticated requests allowed.\n");
    } catch (e: any) {
      results.push({ name: "5. JWT Protected Routes", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 6: Unauthorized access prevention (RBAC)
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 6] Testing Unauthorized Access Prevention (RBAC)...");
      // Call with an invalid / forged JWT token
      const resForged = await request(app)
        .get("/api/farmers/profile")
        .set("Authorization", "Bearer invalid-tampered-token-xyz");

      assert(resForged.status === 401, `Expected 401 for forged token, received ${resForged.status}`);

      // Call another farmer's ID with a non-matching ID
      const fakeObjectId = new mongoose.Types.ObjectId();
      const resForbidden = await request(app)
        .get(`/api/farmers/${fakeObjectId}`)
        .set("Authorization", `Bearer ${farmerToken}`);

      // Should return 404 (not found) or 403 (forbidden)
      assert(
        resForbidden.status === 404 || resForbidden.status === 403,
        `Expected 404 or 403, got ${resForbidden.status}`
      );

      results.push({ name: "6. Unauthorized Access Prevention", passed: true });
      console.log("   ✅ PASSED: Access control rules enforced; forged tokens and unauthorized reads blocked.\n");
    } catch (e: any) {
      results.push({ name: "6. Unauthorized Access Prevention", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 7: Farmer profile retrieval and updating
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 7] Testing Farmer Profile Retrieval & Update...");
      // 1. Get profile
      const resGet = await request(app)
        .get("/api/farmers/profile")
        .set("Authorization", `Bearer ${farmerToken}`);

      assert(resGet.status === 200, "Get profile must return 200");
      assert(resGet.body.data.farmerName === "Gurpreet Singh", "Farmer name must match");

      // 2. Update profile
      const resUpdate = await request(app)
        .put("/api/farmers/profile")
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          address: "Updated Farm House, Canal View Road",
          village: "Kaddon",
          cropDetails: [
            { cropType: "Wheat", acreage: 7.0, estimatedYield: 120, season: "Rabi 2026" },
            { cropType: "Mustard", acreage: 2.0, estimatedYield: 30, season: "Rabi 2026" },
          ],
        });

      assert(resUpdate.status === 200, "Update profile must return 200");
      assert(resUpdate.body.data.village === "Kaddon", "Village must be updated to Kaddon");
      assert(resUpdate.body.data.cropDetails.length === 2, "Crops must now have 2 items");

      results.push({ name: "7. Farmer Profile Retrieval & Updating", passed: true });
      console.log("   ✅ PASSED: Profile fetched and updated with multi-crop details successfully.\n");
    } catch (e: any) {
      results.push({ name: "7. Farmer Profile Retrieval & Updating", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 8: Mock land-record verification
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 8] Testing Mock Agency Land Record Verification...");
      // Valid land record
      const resValidLand = await request(app)
        .post("/api/integrations/agency/verify-land")
        .send({
          landRecordNumber: "PB-LDH-2026-8812",
          farmerName: "Gurpreet Singh",
          state: "Punjab",
          district: "Ludhiana",
          village: "Kaddon",
          farmerId: farmerProfileId,
        });

      assert(resValidLand.status === 200, "Land verification must return 200");
      assert(resValidLand.body.success === true, "Verification should be successful");
      assert(resValidLand.body.data.status === "VERIFIED", "Status must be VERIFIED");
      assert(Boolean(resValidLand.body.data.referenceId), "Reference ID must be generated");

      // Invalid land record simulation
      const resInvalidLand = await request(app)
        .post("/api/integrations/agency/verify-land")
        .send({
          landRecordNumber: "INVALID-999-NOT-FOUND",
          farmerName: "Gurpreet Singh",
          state: "Punjab",
          district: "Ludhiana",
          village: "Kaddon",
        });

      assert(resInvalidLand.body.success === false, "Invalid record must fail");
      assert(resInvalidLand.body.data.status === "RECORD_NOT_FOUND", "Status must be RECORD_NOT_FOUND");

      results.push({ name: "8. Mock Land-Record Verification", passed: true });
      console.log("   ✅ PASSED: Land verification verified valid records and rejected invalid records.\n");
    } catch (e: any) {
      results.push({ name: "8. Mock Land-Record Verification", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 9: Mock bank verification
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 9] Testing Mock Bank Account Verification & MSP Status...");
      // Valid bank account
      const resValidBank = await request(app)
        .post("/api/integrations/banking/verify-account")
        .send({
          accountNumber: "50100234567890",
          ifscCode: "SBIN0001234",
          bankName: "State Bank of India",
          accountHolderName: "Gurpreet Singh",
          farmerId: farmerProfileId,
        });

      assert(resValidBank.status === 200, "Bank verification must return 200");
      assert(resValidBank.body.success === true, "Bank verification should succeed");
      assert(resValidBank.body.data.pennyDropSuccess === true, "Penny drop simulation must succeed");

      // Invalid IFSC format
      const resInvalidIfsc = await request(app)
        .post("/api/integrations/banking/verify-account")
        .send({
          accountNumber: "50100234567890",
          ifscCode: "BADIFSC", // only 7 chars
          bankName: "State Bank of India",
          accountHolderName: "Gurpreet Singh",
        });

      assert(resInvalidIfsc.status === 400 || resInvalidIfsc.body.success === false, "Invalid IFSC must be rejected");

      // Query MSP Payment Status
      const resMsp = await request(app)
        .get("/api/integrations/banking/msp-status")
        .query({
          tokenNumber: "WHT-0042",
          farmerName: "Gurpreet Singh",
          quantityQuintals: 30,
          crop: "wheat",
        });

      assert(resMsp.status === 200, "MSP status query must return 200");
      assert(resMsp.body.data.paymentStatus === "PROCESSED", "Payment status must be PROCESSED");
      assert(resMsp.body.data.amount === 68250, "MSP amount must calculate 30 * 2275 = 68250");

      results.push({ name: "9. Mock Bank Verification & MSP Status", passed: true });
      console.log("   ✅ PASSED: Penny-drop verified, invalid IFSC rejected, MSP calculation accurate.\n");
    } catch (e: any) {
      results.push({ name: "9. Mock Bank Verification & MSP Status", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // TEST 10: SMS and IVR notification generation
    // ─────────────────────────────────────────────────────────────────────────────
    try {
      console.log("▶ [Test 10] Testing SMS and IVR Notification Generation...");
      // 1. Send SMS
      const resSms = await request(app)
        .post("/api/notifications/sms")
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          farmerId: farmerProfileId,
          mobileNumber: "9876543210",
          scenario: "BOOKING_CONFIRMATION",
          data: {
            farmerName: "Gurpreet Singh",
            tokenNumber: "WHT-0042",
            centreName: "Mandi Centre Ludhiana",
            slotTime: "10:00 AM - 11:00 AM",
          },
        });

      assert(resSms.status === 200, "SMS send must return 200");
      assert(resSms.body.success === true, "SMS send must succeed");
      assert(Boolean(resSms.body.data.notificationId), "Notification ID must be generated");

      // 2. Trigger IVR Call (in Punjabi)
      const resIvr = await request(app)
        .post("/api/notifications/ivr")
        .set("Authorization", `Bearer ${farmerToken}`)
        .send({
          farmerId: farmerProfileId,
          mobileNumber: "9876543210",
          language: "pa",
          type: "PROCUREMENT_STATUS",
          data: {
            farmerName: "Gurpreet Singh",
            tokenNumber: "WHT-0042",
            centreName: "Mandi Centre Ludhiana",
            stage: "Weighment",
            etaMinutes: 12,
          },
        });

      assert(resIvr.status === 200, "IVR trigger must return 200");
      assert(resIvr.body.data.languageUsed === "pa", "Language must be Punjabi (pa)");

      // 3. Retrieve notification history from MongoDB
      const resHistory = await request(app)
        .get(`/api/notifications/history/${farmerProfileId}`)
        .set("Authorization", `Bearer ${farmerToken}`);

      assert(resHistory.status === 200, "Notification history must return 200");
      assert(resHistory.body.data.notifications.length >= 2, "History must contain at least 2 notifications");

      results.push({ name: "10. SMS and IVR Notification Generation", passed: true });
      console.log("   ✅ PASSED: SMS and multilingual IVR calls generated and saved to MongoDB.\n");
    } catch (e: any) {
      results.push({ name: "10. SMS and IVR Notification Generation", passed: false, error: e.message });
      console.error("   ❌ FAILED:", e.message, "\n");
    }
  } catch (fatalErr: any) {
    console.error("Fatal test suite error:", fatalErr);
  } finally {
    await disconnectDB();
  }

  // ── Results Summary ───────────────────────────────────────────
  console.log("==================================================================");
  console.log("🏁 TEST RESULTS SUMMARY");
  console.log("==================================================================");
  let passedCount = 0;
  for (const r of results) {
    if (r.passed) {
      console.log(`✅ [PASS] ${r.name}`);
      passedCount++;
    } else {
      console.log(`❌ [FAIL] ${r.name} - Error: ${r.error}`);
    }
  }
  console.log("==================================================================");
  console.log(`Total: ${results.length} | Passed: ${passedCount} | Failed: ${results.length - passedCount}`);
  console.log("==================================================================\n");

  if (passedCount !== 10) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error("Unhandled error in test runner:", err);
  process.exit(1);
});
