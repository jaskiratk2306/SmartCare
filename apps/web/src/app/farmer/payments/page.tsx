"use client";
import { useEffect, useState, useCallback } from "react";
import { IndianRupee, Landmark, CheckCircle2, Clock } from "lucide-react";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { paymentsApi, ApiError } from "@/lib/api";

export default function FarmerPaymentsPage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof paymentsApi.getAll>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await paymentsApi.getAll();
      setData(res);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load payment records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  return (
    <FarmerShell
      title="MSP Payment Status"
      subtitle="Track expected and released Minimum Support Price (MSP) Direct Benefit Transfers."
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadPayments} />
      ) : data ? (
        <div className="flex flex-col gap-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  Total MSP Released
                </p>
                <p className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-300">
                  ₹{data.summary.totalReleased.toLocaleString("en-IN")}
                </p>
              </div>
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            </div>

            <div className="card flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  Pending / Processing
                </p>
                <p className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-300">
                  ₹{data.summary.totalPending.toLocaleString("en-IN")}
                </p>
              </div>
              <Clock className="h-7 w-7 text-amber-500" />
            </div>

            <div className="card flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  Total Payout Records
                </p>
                <p className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
                  {data.summary.totalPayments}
                </p>
              </div>
              <IndianRupee className="h-7 w-7 text-forest-pine dark:text-forest-mint" />
            </div>
          </div>

          {/* Payment Records */}
          <div className="card">
            <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
              <Landmark className="h-5 w-5 text-forest-pine dark:text-forest-mint" />
              Procurement Payouts (PFMS Mock DBT)
            </h3>
            {data.payments.length === 0 ? (
              <EmptyState message="No MSP payments generated yet. Payments appear once your produce is accepted at the mandi." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50 text-xs font-bold uppercase text-gray-600 dark:border-navy-700 dark:bg-navy-900 dark:text-gray-300">
                    <tr>
                      <th className="px-4 py-3">Procurement Ref ID</th>
                      <th className="px-4 py-3">Crop</th>
                      <th className="px-4 py-3">Accepted Qty</th>
                      <th className="px-4 py-3">MSP Rate</th>
                      <th className="px-4 py-3">Expected Payment</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Transaction Ref (UTR)</th>
                      <th className="px-4 py-3">Payment Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-navy-700">
                    {data.payments.map((p) => (
                      <tr key={p._id}>
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-forest-pine dark:text-forest-mint">
                            {p.procurementReferenceId}
                          </span>
                          <span className="block font-mono text-xs text-gray-500">
                            {p.paymentReferenceId}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold">{p.cropType}</td>
                        <td className="px-4 py-3">{p.acceptedQuantity} quintals</td>
                        <td className="px-4 py-3">₹{p.mspRate.toLocaleString("en-IN")} / qtl</td>
                        <td className="px-4 py-3 font-black text-gray-900 dark:text-white">
                          ₹{p.expectedPayment.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`badge ${
                              p.paymentStatus === "RELEASED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : p.paymentStatus === "PROCESSING"
                                  ? "bg-blue-100 text-blue-800 dark:bg-navy-700 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {p.paymentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {p.transactionReference || "Pending Generation"}
                          <span className="block text-[11px] text-gray-400">
                            {p.bankName} ({p.accountNumberMasked})
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                          {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Official MSP Reference Table */}
          <div className="card">
            <h3 className="mb-3 text-base font-bold">Configured Official MSP Rates</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {data.mspRates.map((rate) => (
                <div
                  key={rate.cropType}
                  className="rounded-lg border border-gray-200 p-3 text-center dark:border-navy-700"
                >
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400">
                    {rate.cropType}
                  </p>
                  <p className="mt-1 text-base font-black text-forest-pine dark:text-forest-mint">
                    ₹{rate.ratePerQuintal.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    per quintal ({rate.season})
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </FarmerShell>
  );
}
