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

router.post("/login", (req: Request, res: Response) => {
  const { username, password } = req.body as LoginRequest;
  const user = MOCK_USERS.find((u) => u.username === username && u.password === password);
  if (!user) {
    const err: ApiResponse<never> = {
      success: false,
      error: "Invalid username or password",
      code: "AUTH_FAILED",
    };
    return res.status(401).json(err);
  }
  const { password: _pw, ...userData } = user;
  const resp: ApiResponse<LoginResponse> = { success: true, data: userData };
  return res.json(resp);
});

export default router;
