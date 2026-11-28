"use client";
import { Radio } from "lucide-react";
import { QueueEntry } from "@smartfarmer/contracts";
import { strings } from "@/lib/i18n";
import { cn, formatCrop, formatMinutes, formatStage, stageColor } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";

interface LiveQueuePanelProps {
  queue: QueueEntry[];
  loading: boolean;
  selectedTokenId?: string;
  onSelectToken: (tokenId: string) => void;
}

export function LiveQueuePanel({
  queue,
  loading,
  selectedTokenId,
  onSelectToken,
}: LiveQueuePanelProps) {
  return (
    <aside className="card flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">
          {strings.liveQueue} ({queue.length})
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
          <Radio className="h-3.5 w-3.5 animate-pulse" />
          {strings.liveConnected}
        </span>
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-12">
          <Spinner size="md" />
        </div>
      ) : queue.length === 0 ? (
        <EmptyState message={strings.noData} />
      ) : (
        <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
          {queue.map((entry) => {
            const isSelected = entry.tokenId === selectedTokenId;
            return (
              <button
                key={entry.tokenId}
                type="button"
                onClick={() => onSelectToken(entry.tokenId)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition hover:bg-gray-50",
                  isSelected
                    ? "border-2 border-brand-600 bg-brand-50/50"
                    : "border-gray-200 bg-white"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-sm font-bold text-white">
                    #{entry.position}
                  </span>
                  <div>
                    <p className="text-base font-bold text-gray-900">{entry.tokenNumber}</p>
                    <p className="text-xs text-gray-600">
                      {entry.farmerName} • {formatCrop(entry.crop)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className={cn("badge", stageColor(entry.stage))}>
                    {formatStage(entry.stage)}
                  </span>
                  <span className="text-xs font-semibold text-gray-500">
                    {strings.eta}: {formatMinutes(entry.etaMinutes)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
