"use client";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { KPIData, TimeSeriesPoint } from "@smartfarmer/contracts";
import { strings } from "@/lib/i18n";
import { EmptyState } from "@/components/ui/EmptyState";

interface AnalyticsChartsProps {
  arrivals: TimeSeriesPoint[];
  waitingTime: TimeSeriesPoint[];
  allCentreKpis: KPIData[];
}

export function AnalyticsCharts({
  arrivals,
  waitingTime,
  allCentreKpis,
}: AnalyticsChartsProps) {
  return (
    <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* 1. Arrivals vs Capacity by hour */}
      <div className="card p-5">
        <h3 className="mb-4 text-base font-bold text-gray-900">{strings.arrivalsVsCapacity}</h3>
        {arrivals.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={arrivals} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="value"
                  name={strings.arrivalsLabel}
                  fill="#16a34a"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="capacity"
                  name={strings.capacityLabel}
                  fill="#94a3b8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. Waiting Time Trend */}
      <div className="card p-5">
        <h3 className="mb-4 text-base font-bold text-gray-900">{strings.waitingTimeTrend}</h3>
        {waitingTime.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={waitingTime} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} unit="m" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="value"
                  name={strings.kpiAvgWait}
                  stroke="#d97706"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Throughput by Centre */}
      <div className="card p-5">
        <h3 className="mb-4 text-base font-bold text-gray-900">{strings.throughputByCentre}</h3>
        {allCentreKpis.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={allCentreKpis.map((k) => ({
                  name: k.centreName.replace("Mandi Centre ", ""),
                  throughput: k.throughputPerHour,
                }))}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="throughput"
                  name={strings.kpiThroughput}
                  fill="#1a56db"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
