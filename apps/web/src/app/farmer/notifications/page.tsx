"use client";
import { useEffect, useState, useCallback } from "react";
import { Bell, Check, CheckCheck, MessageSquare, PhoneCall } from "lucide-react";
import { NotificationItem } from "@smartfarmer/contracts";
import { FarmerShell } from "@/components/layout/FarmerShell";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { notificationsApi, ApiError } from "@/lib/api";

export default function FarmerNotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filterType, setFilterType] = useState("ALL");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await notificationsApi.getAll({
        unreadOnly,
        type: filterType !== "ALL" ? filterType : undefined,
      });
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [filterType, unreadOnly]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function handleMarkRead(id: string) {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      await loadNotifications();
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <FarmerShell
      title="Notifications"
      subtitle="In-app alerts, SMS updates, and IVR voice notifications for your procurement activity."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {["ALL", "SMS", "IVR", "IN_APP"].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                filterType === t
                  ? "bg-forest-pine text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-navy-700 dark:bg-navy-800 dark:text-gray-300"
              }`}
            >
              {t === "ALL" ? "All Channels" : t}
            </button>
          ))}

          <label className="ml-2 flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold dark:border-navy-700 dark:bg-navy-800">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded text-forest-pine"
            />
            Unread only ({unreadCount})
          </label>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="btn-secondary py-2 text-xs"
          >
            <CheckCheck className="h-4 w-4 text-forest-pine dark:text-forest-mint" />
            {markingAll ? "Updating..." : "Mark All as Read"}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : notifications.length === 0 ? (
        <div className="card">
          <EmptyState message="You have no notifications matching the selected filter." />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                n.isRead
                  ? "opacity-85"
                  : "border-2 border-forest-sage/60 bg-forest-mint/15 dark:border-forest-sage/40 dark:bg-navy-800"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 rounded-xl p-2.5 ${
                    n.notificationType === "IVR"
                      ? "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300"
                      : n.notificationType === "SMS"
                        ? "bg-blue-100 text-blue-700 dark:bg-navy-700 dark:text-blue-300"
                        : "bg-forest-mint text-forest-pine"
                  }`}
                >
                  {n.notificationType === "IVR" ? (
                    <PhoneCall className="h-5 w-5" />
                  ) : n.notificationType === "SMS" ? (
                    <MessageSquare className="h-5 w-5" />
                  ) : (
                    <Bell className="h-5 w-5" />
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                      {n.title || "Notification"}
                    </h4>
                    {!n.isRead && (
                      <span className="badge bg-forest-crimson text-white">Unread</span>
                    )}
                    {(n.channels || [n.notificationType]).map((ch) => (
                      <span
                        key={ch}
                        className="badge bg-gray-100 text-gray-700 dark:bg-navy-700 dark:text-gray-300"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{n.message}</p>
                  <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                    {new Date(n.deliveryTime || n.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {!n.isRead && (
                <button
                  onClick={() => handleMarkRead(n._id)}
                  className="btn-secondary shrink-0 py-1.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" /> Mark as Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </FarmerShell>
  );
}
