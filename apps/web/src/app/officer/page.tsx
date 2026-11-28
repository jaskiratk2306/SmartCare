"use client";
import { useState, useEffect, useCallback } from "react";
import {
  Centre,
  KPIData,
  TimeSeriesPoint,
  AuditLog,
  CongestionAlertPayload,
} from "@smartfarmer/contracts";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { AppShell } from "@/components/layout/AppShell";
import { CongestionBanner } from "@/components/officer/CongestionBanner";
import { KpiCards } from "@/components/officer/KpiCards";
import { AnalyticsCharts } from "@/components/officer/AnalyticsCharts";
import { AuditLogTable } from "@/components/officer/AuditLogTable";
import { ErrorState } from "@/components/ui/ErrorState";
import { Spinner } from "@/components/ui/Spinner";
import { useSocket } from "@/hooks/useSocket";
import { analyticsApi, auditLogsApi, centresApi, ApiError } from "@/lib/api";
import { strings } from "@/lib/i18n";

const PAGE_SIZE = 10;

export default function OfficerPage() {
  const [centres, setCentres] = useState<Centre[]>([]);
  const [selectedCentreId, setSelectedCentreId] = useState<string>("all");

  const [allKpis, setAllKpis] = useState<KPIData[]>([]);
  const [arrivals, setArrivals] = useState<TimeSeriesPoint[]>([]);
  const [waitingTime, setWaitingTime] = useState<TimeSeriesPoint[]>([]);
  const [liveAlerts, setLiveAlerts] = useState<CongestionAlertPayload[]>([]);

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logFilters, setLogFilters] = useState<{
    action?: string;
    from?: string;
    to?: string;
    page: number;
  }>({ page: 1 });

  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [error, setError] = useState("");

  const activeCentreForSeries =
    selectedCentreId === "all" ? centres[0]?.id : selectedCentreId;

  const { subscribe } = useSocket(activeCentreForSeries);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [centreList, kpiList] = await Promise.all([
        centresApi.getAll(),
        analyticsApi.getKPIs(),
      ]);
      setCentres(centreList);
      setAllKpis(kpiList);

      const targetCentreId =
        selectedCentreId === "all" ? centreList[0]?.id : selectedCentreId;
      if (targetCentreId) {
        const [arrRes, waitRes] = await Promise.all([
          analyticsApi.getTimeSeries(targetCentreId, "arrivals"),
          analyticsApi.getTimeSeries(targetCentreId, "waiting_time"),
        ]);
        setArrivals(arrRes.points);
        setWaitingTime(waitRes.points);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : strings.error);
    } finally {
      setLoading(false);
    }
  }, [selectedCentreId]);

  const loadAuditLogs = useCallback(async () => {
    const targetCentreId =
      selectedCentreId === "all" ? centres[0]?.id : selectedCentreId;
    if (!targetCentreId) return;

    setLogsLoading(true);
    try {
      const res = await auditLogsApi.get({
        centreId: targetCentreId,
        page: logFilters.page,
        pageSize: PAGE_SIZE,
        action: logFilters.action,
        from: logFilters.from,
        to: logFilters.to,
      });
      setLogs(res.items);
      setLogsTotal(res.total);
    } catch {
      // Keep existing logs on transient error
    } finally {
      setLogsLoading(false);
    }
  }, [selectedCentreId, centres, logFilters]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    void loadAuditLogs();
  }, [loadAuditLogs]);

  useEffect(() => {
    const unsubAlert = subscribe("alert:congestion", (payload) => {
      setLiveAlerts((prev) => {
        const rest = prev.filter((a) => a.centreId !== payload.centreId);
        return [payload, ...rest];
      });
    });

    const unsubStage = subscribe("token:stage_changed", () => {
      void analyticsApi.getKPIs().then(setAllKpis).catch(() => {});
      void loadAuditLogs();
    });

    return () => {
      unsubAlert();
      unsubStage();
    };
  }, [subscribe, loadAuditLogs]);

  const filteredKpis =
    selectedCentreId === "all"
      ? allKpis
      : allKpis.filter((k) => k.centreId === selectedCentreId);

  return (
    <RoleGuard role="officer">
      <AppShell title={strings.officerDashboard}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">{strings.officerDashboard}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Real-time procurement load, throughput, and compliance audit trail
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="centre-selector" className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {strings.selectCentre}:
            </label>
            <select
              id="centre-selector"
              value={selectedCentreId}
              onChange={(e) => {
                setSelectedCentreId(e.target.value);
                setLogFilters((prev) => ({ ...prev, page: 1 }));
              }}
              className="input w-auto py-2 text-sm font-bold"
            >
              <option value="all">{strings.allCentres}</option>
              {centres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : error ? (
          <div className="card">
            <ErrorState message={error} onRetry={loadDashboard} />
          </div>
        ) : (
          <>
            <CongestionBanner kpis={filteredKpis} liveAlerts={liveAlerts} />
            <KpiCards kpis={filteredKpis} />
            <AnalyticsCharts
              arrivals={arrivals}
              waitingTime={waitingTime}
              allCentreKpis={allKpis}
            />
            <AuditLogTable
              logs={logs}
              total={logsTotal}
              page={logFilters.page}
              pageSize={PAGE_SIZE}
              loading={logsLoading}
              onFilterChange={setLogFilters}
            />
          </>
        )}
      </AppShell>
    </RoleGuard>
  );
}
