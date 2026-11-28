import {
  tokens as seedTokens,
  centres as seedCentres,
  farmers as seedFarmers,
  auditLogs as seedAuditLogs,
} from "./seed";
import { Token, Centre, Farmer, AuditLog, QueueEntry } from "@smartfarmer/contracts";

export const store = {
  tokens: [...seedTokens] as Token[],
  centres: [...seedCentres] as Centre[],
  farmers: [...seedFarmers] as Farmer[],
  auditLogs: [...seedAuditLogs] as AuditLog[],
};

export function getToken(idOrNumber: string): Token | undefined {
  const normalized = idOrNumber.trim().toUpperCase();
  return store.tokens.find(
    (t) => t.id === idOrNumber.trim() || t.tokenNumber.toUpperCase() === normalized
  );
}

export function recalcCentreLoad(centreId: string): Centre | undefined {
  const centre = store.centres.find((c) => c.id === centreId);
  if (centre) {
    centre.currentLoad = store.tokens.filter(
      (t) => t.centreId === centreId && !["accepted", "rejected"].includes(t.stage)
    ).length;
  }
  return centre;
}

export function updateToken(id: string, patch: Partial<Token>): Token | undefined {
  const idx = store.tokens.findIndex((t) => t.id === id);
  if (idx === -1) return undefined;
  store.tokens[idx] = {
    ...store.tokens[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  recalcCentreLoad(store.tokens[idx].centreId);
  return store.tokens[idx];
}

export function addAuditLog(log: AuditLog): void {
  store.auditLogs.unshift(log);
}

export function getCentreQueue(centreId: string): QueueEntry[] {
  const active = store.tokens
    .filter((t) => t.centreId === centreId && !["accepted", "rejected"].includes(t.stage))
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  return active.map((t, idx) => ({
    position: idx + 1,
    tokenId: t.id,
    tokenNumber: t.tokenNumber,
    farmerName: t.farmerName,
    crop: t.crop,
    stage: t.stage,
    etaMinutes: Math.max(3, (idx + 1) * 5),
  }));
}
