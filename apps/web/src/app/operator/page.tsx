"use client";
import { useState, useEffect, useCallback } from "react";
import { Token, QueueEntry, StageUpdateRequest } from "@smartfarmer/contracts";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { AppShell } from "@/components/layout/AppShell";
import { QrScannerPanel } from "@/components/operator/QrScannerPanel";
import { TokenDetailsCard } from "@/components/operator/TokenDetailsCard";
import { LiveQueuePanel } from "@/components/operator/LiveQueuePanel";
import { ErrorState } from "@/components/ui/ErrorState";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { queueApi, tokensApi, ApiError } from "@/lib/api";
import { strings } from "@/lib/i18n";

export default function OperatorPage() {
  const { auth } = useAuth();
  const centreId = auth?.centreId;
  const { subscribe } = useSocket(centreId);

  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState("");

  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const loadQueue = useCallback(async () => {
    if (!centreId) return;
    setQueueLoading(true);
    setQueueError("");
    try {
      const res = await queueApi.get(centreId, 1, 50);
      setQueue(res.items);
    } catch (err) {
      setQueueError(err instanceof ApiError ? err.message : strings.error);
    } finally {
      setQueueLoading(false);
    }
  }, [centreId]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    if (!centreId) return;

    const unsubQueue = subscribe("queue:update", (payload) => {
      if (payload.centreId === centreId) {
        setQueue(payload.queue);
        setQueueLoading(false);
      }
    });

    const unsubStage = subscribe("token:stage_changed", (payload) => {
      if (payload.centreId === centreId) {
        setSelectedToken((prev) => (prev?.id === payload.token.id ? payload.token : prev));
      }
    });

    return () => {
      unsubQueue();
      unsubStage();
    };
  }, [centreId, subscribe]);

  const handleLookupToken = useCallback(async (idOrNumber: string) => {
    setTokenLoading(true);
    setFeedback(null);
    try {
      const token = await tokensApi.getById(idOrNumber);
      setSelectedToken(token);
    } catch (err) {
      setSelectedToken(null);
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : strings.noTokenFound,
      });
    } finally {
      setTokenLoading(false);
    }
  }, []);

  const handleAdvanceStage = useCallback(
    async (tokenId: string, payload: StageUpdateRequest) => {
      setUpdating(true);
      setFeedback(null);
      try {
        const res = await tokensApi.updateStage(tokenId, payload);
        setSelectedToken(res.token);
        setFeedback({ type: "success", text: strings.stageUpdated });
      } catch (err) {
        setFeedback({
          type: "error",
          text: err instanceof ApiError ? err.message : strings.error,
        });
      } finally {
        setUpdating(false);
      }
    },
    []
  );

  return (
    <RoleGuard role="operator">
      <AppShell title={strings.operatorConsole}>
        {feedback && (
          <div
            role="status"
            className={
              feedback.type === "success"
                ? "mb-4 rounded-xl border border-green-300 bg-green-50 p-4 text-sm font-semibold text-green-900"
                : "mb-4 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-900"
            }
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <QrScannerPanel onLookup={handleLookupToken} loading={tokenLoading} />
            <TokenDetailsCard
              token={selectedToken}
              updating={updating}
              onAdvanceStage={handleAdvanceStage}
            />
          </div>

          <div className="lg:col-span-5">
            {queueError ? (
              <div className="card">
                <ErrorState message={queueError} onRetry={loadQueue} />
              </div>
            ) : (
              <LiveQueuePanel
                queue={queue}
                loading={queueLoading}
                selectedTokenId={selectedToken?.id}
                onSelectToken={handleLookupToken}
              />
            )}
          </div>
        </div>
      </AppShell>
    </RoleGuard>
  );
}
