import { Router, Request, Response } from "express";
import { LoginRequest, LoginResponse, ApiResponse } from "@smartfarmer/contracts";

const router = Router();

const MOCK_USERS: Array<LoginResponse & { password: string }> = [
  {
    token: "mock-jwt-op1",
    role: "operator",
    username: "op1",
    centreId: "centre-1",
    centreName: "Mandi Centre Ludhiana",
    password: "password",
  },
  {
    token: "mock-jwt-op2",
    role: "operator",
    username: "op2",
    centreId: "centre-2",
    centreName: "Mandi Centre Amritsar",
    password: "password",
  },
  {
    token: "mock-jwt-op3",
    role: "operator",
    username: "op3",
    centreId: "centre-3",
    centreName: "Mandi Centre Patiala",
    password: "password",
  },
  {
    token: "mock-jwt-officer1",
    role: "officer",
    username: "officer1",
    password: "password",
  },
  {
    token: "mock-jwt-officer2",
    role: "officer",
    username: "officer2",
    password: "password",
  },
];

router.post("/login", async (req: Request, res: Response) => {
  const { username, password } = req.body as LoginRequest;
  const user = MOCK_USERS.find((u) => u.username === username && u.password === password);
  if (user) {
    const { password: _pw, ...userData } = user;
    const resp: ApiResponse<LoginResponse> = { success: true, data: userData };
    return res.json(resp);
  }

  // Forward farmer or DB user login attempts to backend service (port 5000)
  try {
    const response = await fetch("http://127.0.0.1:5000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch {
    const err: ApiResponse<never> = {
      success: false,
      error: "Invalid username or password",
      code: "AUTH_FAILED",
    };
    return res.status(401).json(err);
  }
});

export default router;
