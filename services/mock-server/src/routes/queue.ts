import { Router, Request, Response } from "express";
import { getCentreQueue } from "../store";
import { ApiResponse, PaginatedResponse, QueueEntry } from "@smartfarmer/contracts";

const router = Router();

router.get("/", (req: Request, res: Response) => {
  const { centreId, page = "1", pageSize = "20" } = req.query as Record<string, string>;
  if (!centreId) {
    const err: ApiResponse<never> = {
      success: false,
      error: "centreId is required",
      code: "BAD_REQUEST",
    };
    return res.status(400).json(err);
  }

  const entries = getCentreQueue(centreId);
  const p = Math.max(1, parseInt(page, 10) || 1);
  const ps = Math.max(1, parseInt(pageSize, 10) || 20);
  const start = (p - 1) * ps;
  const paged = entries.slice(start, start + ps);

  const resp: ApiResponse<PaginatedResponse<QueueEntry>> = {
    success: true,
    data: { items: paged, total: entries.length, page: p, pageSize: ps },
  };
  return res.json(resp);
});

export default router;
