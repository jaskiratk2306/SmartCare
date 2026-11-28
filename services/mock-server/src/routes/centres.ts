import { Router, Request, Response } from "express";
import { store } from "../store";
import { ApiResponse, Centre } from "@smartfarmer/contracts";

const router = Router();

router.get("/", (_req: Request, res: Response) => {
  const resp: ApiResponse<Centre[]> = { success: true, data: store.centres };
  res.json(resp);
});

export default router;
