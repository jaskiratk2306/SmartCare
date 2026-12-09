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
      <div className="card border-2 border-gray-200/90 dark:border-navy-700 p-5">
        <h3 className="mb-4 text-base font-bold text-gray-900 dark:text-gray-100">
          {strings.arrivalsVsCapacity}
        </h3>
        {arrivals.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={arrivals} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.3} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0A1325",
                    borderColor: "#1B305C",
                    borderRadius: "8px",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="value"
                  name={strings.arrivalsLabel}
                  fill="#73BA9B" // Palette: Sage Green (#73BA9B)
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="capacity"
                  name={strings.capacityLabel}
                  fill="#003E1F" // Palette: Deep Pine Green (#003E1F)
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. Waiting Time Trend */}
      <div className="card border-2 border-gray-200/90 dark:border-navy-700 p-5">
        <h3 className="mb-4 text-base font-bold text-gray-900 dark:text-gray-100">
          {strings.waitingTimeTrend}
        </h3>
        {waitingTime.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={waitingTime} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.3} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} unit="m" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0A1325",
                    borderColor: "#1B305C",
                    borderRadius: "8px",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  name={strings.kpiAvgWait}
                  stroke="#EF233C" // Palette: Crimson Red (#EF233C)
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#EF233C" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Throughput by Centre */}
      <div className="card border-2 border-gray-200/90 dark:border-navy-700 p-5">
        <h3 className="mb-4 text-base font-bold text-gray-900 dark:text-gray-100">
          {strings.throughputByCentre}
        </h3>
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
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0A1325",
                    borderColor: "#1B305C",
                    borderRadius: "8px",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="throughput"
                  name={strings.kpiThroughput}
                  fill="#003E1F" // Palette: Deep Pine Green (#003E1F)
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
