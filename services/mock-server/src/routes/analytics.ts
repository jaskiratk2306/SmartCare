import { Router, Request, Response } from "express";
import { store } from "../store";
import { ApiResponse, KPIData, TimeSeriesResponse, TimeSeriesMetric } from "@smartfarmer/contracts";

const router = Router();

router.get("/kpis", (req: Request, res: Response) => {
  const { centreId } = req.query as { centreId?: string };
  const centres = centreId ? store.centres.filter((c) => c.id === centreId) : store.centres;

  const kpis: KPIData[] = centres.map((centre) => {
    const centreTokens = store.tokens.filter((t) => t.centreId === centre.id);
    const active = centreTokens.filter((t) => !["accepted", "rejected"].includes(t.stage));
    const completed = centreTokens.filter(
      (t) => t.stage === "accepted" || t.stage === "rejected"
    );
    const queueLength = active.length;
    const avgWait =
      active.length > 0
        ? active.reduce((acc, t) => acc + (Date.now() - Date.parse(t.createdAt)) / 60000, 0) /
          active.length
        : 0;

    return {
      centreId: centre.id,
      centreName: centre.name,
      currentLoad: centre.currentLoad,
      capacity: centre.capacity,
      loadPercent: Math.round((centre.currentLoad / centre.capacity) * 100),
      throughputPerHour: Math.max(1, Math.round((completed.length / 4) * 10) / 10),
      avgWaitingTimeMinutes: Math.round(avgWait),
      queueLength,
      totalProcessedToday: completed.length,
    };
  });

  res.json({ success: true, data: kpis } as ApiResponse<KPIData[]>);
});

router.get("/timeseries", (req: Request, res: Response) => {
  const { centreId, metric } = req.query as { centreId?: string; metric?: string };
  if (!centreId || !metric) {
    const err: ApiResponse<never> = {
      success: false,
      error: "centreId and metric are required",
      code: "BAD_REQUEST",
    };
    return res.status(400).json(err);
  }

  const centre = store.centres.find((c) => c.id === centreId);
  if (!centre) {
    const err: ApiResponse<never> = { success: false, error: "Centre not found", code: "NOT_FOUND" };
    return res.status(404).json(err);
  }

  const hours = Array.from({ length: 10 }, (_, i) => `${String(8 + i).padStart(2, "0")}:00`);
  const seed = centreId.charCodeAt(centreId.length - 1);

  const points = hours.map((hour, i) => {
    const base = (seed % 5) + 4;
    switch (metric as TimeSeriesMetric) {
      case "arrivals":
        return {
          hour,
          value: base + Math.round(Math.sin(i * 0.8) * 4 + 7),
          capacity: centre.capacity,
        };
      case "waiting_time":
        return {
          hour,
          value: 12 + Math.round(Math.sin(i * 0.6 + 1) * 7 + 8),
        };
      case "throughput":
        return {
          hour,
          value: Math.max(2, base + Math.round(Math.cos(i * 0.7) * 3 + 5)),
        };
      default:
        return { hour, value: 0 };
    }
  });

  const resp: ApiResponse<TimeSeriesResponse> = {
    success: true,
    data: { centreId, metric: metric as TimeSeriesMetric, points },
  };
  return res.json(resp);
});

export default router;
