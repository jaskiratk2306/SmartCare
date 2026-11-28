"use client";
import { useState, FormEvent } from "react";
import { AuditLog } from "@smartfarmer/contracts";
import { strings } from "@/lib/i18n";
import { formatDateTime } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";

interface AuditLogTableProps {
  logs: AuditLog[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  onFilterChange: (filters: { action?: string; from?: string; to?: string; page: number }) => void;
}

export function AuditLogTable({
  logs,
  total,
  page,
  pageSize,
  loading,
  onFilterChange,
}: AuditLogTableProps) {
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function handleApply(e: FormEvent) {
    e.preventDefault();
    onFilterChange({
      action: action.trim() || undefined,
      from: from ? new Date(from).toISOString() : undefined,
      to: to ? new Date(to).toISOString() : undefined,
      page: 1,
    });
  }

  function handleClear() {
    setAction("");
    setFrom("");
    setTo("");
    onFilterChange({ page: 1 });
  }

  return (
    <section className="card border-2 border-gray-200/90 dark:border-navy-700">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
          {strings.auditLog} ({total})
        </h2>
      </div>

      <form onSubmit={handleApply} className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <input
          type="text"
          className="input py-2 text-sm"
          placeholder={strings.filterByAction}
          value={action}
          onChange={(e) => setAction(e.target.value)}
          aria-label={strings.filterByAction}
        />
        <input
          type="datetime-local"
          className="input py-2 text-sm"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          aria-label={strings.filterFrom}
        />
        <input
          type="datetime-local"
          className="input py-2 text-sm"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          aria-label={strings.filterTo}
        />
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1 py-2 text-sm">
            {strings.applyFilters}
          </button>
          <button type="button" onClick={handleClear} className="btn-secondary py-2 text-sm">
            {strings.clearFilters}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner size="md" />
        </div>
      ) : logs.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-semibold uppercase text-gray-500 dark:border-navy-700 dark:text-gray-400">
                  <th className="py-3 pr-4">{strings.tokenNumber}</th>
                  <th className="py-3 pr-4">{strings.auditAction}</th>
                  <th className="py-3 pr-4">{strings.auditPerformedBy}</th>
                  <th className="py-3">{strings.auditTimestamp}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-navy-700">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-navy-750 transition-colors">
                    <td className="py-3 pr-4 font-bold text-forest-pine dark:text-forest-mint">{log.tokenNumber}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-gray-700 dark:text-gray-300">{log.action}</td>
                    <td className="py-3 pr-4 text-gray-600 dark:text-gray-400">{log.performedBy}</td>
                    <td className="py-3 text-gray-500 dark:text-gray-400">{formatDateTime(log.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-gray-100 dark:border-navy-700 pt-4 text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  onFilterChange({
                    action: action.trim() || undefined,
                    from: from ? new Date(from).toISOString() : undefined,
                    to: to ? new Date(to).toISOString() : undefined,
                    page: page - 1,
                  })
                }
                className="btn-secondary py-1.5 text-xs"
              >
                {strings.previousPage}
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() =>
                  onFilterChange({
                    action: action.trim() || undefined,
                    from: from ? new Date(from).toISOString() : undefined,
                    to: to ? new Date(to).toISOString() : undefined,
                    page: page + 1,
                  })
                }
                className="btn-secondary py-1.5 text-xs"
              >
                {strings.nextPage}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
