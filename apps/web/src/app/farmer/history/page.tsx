"use client";
import { useEffect, useState, useCallback } from "react";
import { Search } from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { farmerQueueApi, ApiError } from "@/lib/api";

export default function ProcurementHistoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [cropFilter, setCropFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await farmerQueueApi.getHistory({
        status: statusFilter,
        cropType: cropFilter,
        search,
      });
      setItems(res);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load procurement history.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, cropFilter, search]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <FarmerShell
      title="Procurement History"
      subtitle="Completed procurements and cancelled bookings with final payment statuses."
    >
      {/* Filters */}
      <div className="card mb-6 grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
          <input
            className="input pl-10 text-sm"
            placeholder="Search by Booking ID, Token, Centre, or Crop..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div>
          <select
            className="input text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Final Statuses</option>
            <option value="COMPLETED">Completed Only</option>
            <option value="CANCELLED">Cancelled Only</option>
          </select>
        </div>
        <div>
          <select
            className="input text-sm"
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
          >
            <option value="ALL">All Crops</option>
            <option value="Wheat">Wheat</option>
            <option value="Paddy">Paddy</option>
            <option value="Mustard">Mustard</option>
            <option value="Maize">Maize</option>
            <option value="Gram">Gram</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadHistory} />
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState message="No completed or cancelled procurement history records found." />
        </div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-bold uppercase text-gray-600 dark:border-navy-700 dark:bg-navy-900 dark:text-gray-300">
              <tr>
                <th className="px-4 py-3.5">Booking / Token</th>
                <th className="px-4 py-3.5">Crop & Qty</th>
                <th className="px-4 py-3.5">Procurement Centre</th>
                <th className="px-4 py-3.5">Booking Date</th>
                <th className="px-4 py-3.5">Completion Date</th>
                <th className="px-4 py-3.5">Final Status</th>
                <th className="px-4 py-3.5">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-navy-700">
              {items.map((row) => (
                <tr key={row._id} className="hover:bg-gray-50/70 dark:hover:bg-navy-750/60">
                  <td className="px-4 py-3.5">
                    <div className="font-mono font-bold text-forest-pine dark:text-forest-mint">
                      {row.tokenNumber}
                    </div>
                    <div className="font-mono text-xs text-gray-500">{row.bookingId}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-semibold">{row.cropType}</span>
                    <span className="block text-xs text-gray-500">
                      {row.acceptedQuantity} quintals
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-medium">{row.centreName}</td>
                  <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">
                    {row.bookingDate}
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">
                    {new Date(row.completionDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`badge ${
                        row.finalStatus === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                      }`}
                    >
                      {row.finalStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`badge ${
                        row.paymentStatus === "RELEASED"
                          ? "bg-forest-mint text-forest-pine"
                          : row.paymentStatus === "NOT_APPLICABLE"
                            ? "bg-gray-100 text-gray-500 dark:bg-navy-700 dark:text-gray-400"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {row.paymentStatus.replace(/_/g, " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </FarmerShell>
  );
}
