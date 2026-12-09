import { Router, Request, Response } from "express";
import { store } from "../store";
import { ApiResponse, PaginatedResponse, AuditLog } from "@smartfarmer/contracts";

const router = Router();

router.get("/", (req: Request, res: Response) => {
  const {
    centreId,
    page = "1",
    pageSize = "20",
    action,
    from,
    to,
  } = req.query as Record<string, string>;

  if (!centreId) {
    const err: ApiResponse<never> = {
      success: false,
      error: "centreId is required",
      code: "BAD_REQUEST",
    };
    return res.status(400).json(err);
  }

  let logs = store.auditLogs.filter((l) => l.centreId === centreId);
  if (action) {
    const q = action.toLowerCase();
    logs = logs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.tokenNumber.toLowerCase().includes(q) ||
        l.performedBy.toLowerCase().includes(q)
    );
  }
  if (from) logs = logs.filter((l) => l.timestamp >= from);
  if (to) logs = logs.filter((l) => l.timestamp <= to);

  logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const p = Math.max(1, parseInt(page, 10) || 1);
  const ps = Math.max(1, parseInt(pageSize, 10) || 20);
  const start = (p - 1) * ps;

  const resp: ApiResponse<PaginatedResponse<AuditLog>> = {
    success: true,
    data: { items: logs.slice(start, start + ps), total: logs.length, page: p, pageSize: ps },
  };
  return res.json(resp);
});

export default router;
