import { v4 as uuidv4 } from "uuid";
import {
  Centre,
  Farmer,
  Token,
  AuditLog,
  CropType,
  TokenStage,
} from "@smartfarmer/contracts";

export const centres: Centre[] = [
  {
    id: "centre-1",
    name: "Mandi Centre Ludhiana",
    district: "Ludhiana",
    state: "Punjab",
    capacity: 20,
    currentLoad: 12,
  },
  {
    id: "centre-2",
    name: "Mandi Centre Amritsar",
    district: "Amritsar",
    state: "Punjab",
    capacity: 15,
    currentLoad: 13,
  },
  {
    id: "centre-3",
    name: "Mandi Centre Patiala",
    district: "Patiala",
    state: "Punjab",
    capacity: 18,
    currentLoad: 8,
  },
];

const crops: CropType[] = ["wheat", "paddy", "mustard"];
const cropPrefixes: Record<CropType, string> = {
  wheat: "WHT",
  paddy: "PDY",
  mustard: "MST",
};

const farmerNames = [
  "Gurpreet Singh", "Harjinder Kaur", "Baldev Kumar", "Manjit Singh",
  "Sukhwinder Kaur", "Ranjit Singh", "Amarjit Kaur", "Kulwant Singh",
  "Paramjit Kaur", "Harbhajan Singh", "Daljit Kaur", "Lakhwinder Singh",
  "Gurmail Kaur", "Satnam Singh", "Jaswant Kaur", "Avtar Singh",
  "Surinder Kaur", "Pritam Singh", "Nirmal Kaur", "Jagtar Singh",
  "Resham Kaur", "Bhupinder Singh", "Kamaljit Kaur", "Rachhpal Singh",
  "Gurdev Kaur", "Mohinder Singh", "Parminder Kaur", "Sukhdev Singh",
  "Rajwinder Kaur", "Gurbaksh Singh", "Manjinder Kaur", "Tarlochan Singh",
  "Harpreet Kaur", "Jagjit Singh", "Baljinder Kaur", "Charanjit Singh",
  "Harpinder Kaur", "Kuldeep Singh", "Navneet Kaur", "Darshan Singh",
];

// Distribute 40 farmers across 3 centres, weighting centre-2 slightly so it starts near/above 85% load
const centreAssignments = [
  ...Array(14).fill("centre-1"),
  ...Array(15).fill("centre-2"),
  ...Array(11).fill("centre-3"),
] as string[];

export const farmers: Farmer[] = farmerNames.map((name, i) => ({
  id: `farmer-${i + 1}`,
  name,
  mobileNumber: `98${String(10000000 + i * 137).slice(0, 8)}`,
  aadhaarLast4: String(1000 + i * 7).slice(-4),
  centreId: centreAssignments[i] ?? centres[i % 3].id,
}));

const stages: TokenStage[] = ["queued", "gate_in", "weighment", "quality_assay", "accepted"];

function makeSlotTime(index: number): string {
  const now = new Date();
  now.setHours(8 + (index % 8), (index % 4) * 15, 0, 0);
  return now.toISOString();
}

const tokenCounters: Record<CropType, number> = { wheat: 0, paddy: 0, mustard: 0 };

function makeTokenNumber(crop: CropType): string {
  tokenCounters[crop] += 1;
  return `${cropPrefixes[crop]}-${String(tokenCounters[crop]).padStart(4, "0")}`;
}

export const tokens: Token[] = farmers.map((farmer, i) => {
  const crop = crops[i % 3];
  // Keep more active tokens in centre-2 so it starts >= 85% capacity
  const stage: TokenStage =
    farmer.centreId === "centre-2" && i % 5 === 4
      ? "queued"
      : stages[i % stages.length];

  const now = new Date();
  const created = new Date(now.getTime() - (40 - i) * 3 * 60 * 1000);
  return {
    id: `token-${i + 1}`,
    tokenNumber: makeTokenNumber(crop),
    farmerId: farmer.id,
    farmerName: farmer.name,
    centreId: farmer.centreId,
    crop,
    quantity: 10 + ((i * 7) % 85),
    slotTime: makeSlotTime(i),
    stage,
    weight:
      stage === "weighment" || stage === "quality_assay" || stage === "accepted"
        ? 100 + ((i * 37) % 400)
        : undefined,
    qualityGrade:
      stage === "quality_assay" || stage === "accepted"
        ? (["A", "B", "C"] as const)[i % 3]
        : undefined,
    createdAt: created.toISOString(),
    updatedAt: new Date(created.getTime() + 5 * 60 * 1000).toISOString(),
    etaMinutes: stage === "queued" ? 5 + (i % 5) * 6 : undefined,
  };
});

// Sync initial currentLoad from active tokens
for (const centre of centres) {
  centre.currentLoad = tokens.filter(
    (t) => t.centreId === centre.id && !["accepted", "rejected"].includes(t.stage)
  ).length;
}

export const auditLogs: AuditLog[] = tokens.flatMap((token) => {
  const logs: AuditLog[] = [];
  const stageOrder: TokenStage[] = ["queued", "gate_in", "weighment", "quality_assay", "accepted"];
  const idx = stageOrder.indexOf(token.stage);
  const opIndex = Math.max(1, centres.findIndex((c) => c.id === token.centreId) + 1);

  for (let s = 0; s < idx; s += 1) {
    logs.push({
      id: uuidv4(),
      tokenId: token.id,
      tokenNumber: token.tokenNumber,
      centreId: token.centreId,
      action: `stage_changed:${stageOrder[s]}->${stageOrder[s + 1]}`,
      performedBy: `op${opIndex}`,
      details: { previousStage: stageOrder[s], newStage: stageOrder[s + 1] },
      timestamp: new Date(Date.parse(token.createdAt) + (s + 1) * 10 * 60 * 1000).toISOString(),
    });
  }
  return logs;
});
