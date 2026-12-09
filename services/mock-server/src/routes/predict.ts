import { Router, Request, Response } from "express";
import { ETAPredictRequest, ETAPredictResponse, ApiResponse } from "@smartfarmer/contracts";

const router = Router();

router.post("/eta", (req: Request, res: Response) => {
  const { tokensAhead = 0 } = req.body as ETAPredictRequest;
  const etaMinutes = Math.max(3, tokensAhead * 5 + 3);
  const resp: ApiResponse<ETAPredictResponse> = { success: true, data: { etaMinutes } };
  res.json(resp);
});

export default router;
