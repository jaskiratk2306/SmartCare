import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { getToken, updateToken, addAuditLog } from "../store";
import { emitStageChange } from "../events";
import {
  ApiResponse,
  StageUpdateRequest,
  StageUpdateResponse,
  Token,
  TokenStage,
} from "@smartfarmer/contracts";

const router = Router();

const VALID_STAGES: TokenStage[] = [
  "queued",
  "gate_in",
  "weighment",
  "quality_assay",
  "accepted",
  "rejected",
];

router.get("/:id", (req: Request, res: Response) => {
  const token = getToken(req.params.id);
  if (!token) {
    const err: ApiResponse<never> = { success: false, error: "Token not found", code: "NOT_FOUND" };
    return res.status(404).json(err);
  }
  const resp: ApiResponse<Token> = { success: true, data: token };
  return res.json(resp);
});

router.patch("/:id/stage", (req: Request, res: Response) => {
  const body = req.body as StageUpdateRequest;
  if (!body.stage || !VALID_STAGES.includes(body.stage)) {
    const err: ApiResponse<never> = {
      success: false,
      error: "Invalid stage value",
      code: "BAD_REQUEST",
    };
    return res.status(400).json(err);
  }

  const existing = getToken(req.params.id);
  if (!existing) {
    const err: ApiResponse<never> = { success: false, error: "Token not found", code: "NOT_FOUND" };
    return res.status(404).json(err);
  }

  const previousStage = existing.stage;
  const updated = updateToken(existing.id, {
    stage: body.stage,
    weight: body.weight ?? existing.weight,
    qualityGrade: body.qualityGrade ?? existing.qualityGrade,
    qualityNotes: body.qualityNotes ?? existing.qualityNotes,
  });

  if (!updated) {
    const err: ApiResponse<never> = { success: false, error: "Update failed" };
    return res.status(500).json(err);
  }

  const auditEntry = {
    id: uuidv4(),
    tokenId: updated.id,
    tokenNumber: updated.tokenNumber,
    centreId: updated.centreId,
    action: `stage_changed:${previousStage}->${body.stage}`,
    performedBy: (req.headers["x-username"] as string) || "op1",
    details: {
      previousStage,
      newStage: body.stage,
      weight: body.weight,
      qualityGrade: body.qualityGrade,
    },
    timestamp: new Date().toISOString(),
  };
  addAuditLog(auditEntry);
  emitStageChange(updated, previousStage);

  const resp: ApiResponse<StageUpdateResponse> = {
    success: true,
    data: { token: updated, auditLog: auditEntry },
  };
  return res.json(resp);
});

export default router;
