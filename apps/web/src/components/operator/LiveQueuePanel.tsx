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
    <aside className="card border-2 border-gray-200/90 dark:border-navy-700 flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between border-b border-gray-100 dark:border-navy-700 pb-3">
        <h2 className="text-lg font-black text-gray-900 dark:text-gray-100">
          {strings.liveQueue} ({queue.length})
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-crop/15 border border-agri-crop/30 px-3 py-1 text-xs font-bold text-agri-crop dark:bg-navy-900 dark:border-agri-gold/40 dark:text-agri-gold">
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
        <div className="max-h-[620px] space-y-2 overflow-y-auto pr-1">
          {queue.map((entry) => {
            const isSelected = entry.tokenId === selectedTokenId;
            return (
              <button
                key={entry.tokenId}
                type="button"
                onClick={() => onSelectToken(entry.tokenId)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition",
                  isSelected
                    ? "border-2 border-agri-crop bg-[#F7FAEE] dark:border-agri-gold dark:bg-navy-750 shadow-sm"
                    : "border-gray-200 bg-white hover:bg-stone-50 dark:border-navy-700 dark:bg-navy-850 dark:hover:bg-navy-700"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-950 dark:bg-navy-900 border border-gray-700 dark:border-navy-600 text-sm font-extrabold text-agri-gold">
                    #{entry.position}
                  </span>
                  <div>
                    <p className="text-base font-extrabold text-gray-900 dark:text-gray-100">
                      {entry.tokenNumber}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {entry.farmerName} • {formatCrop(entry.crop)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className={cn("badge", stageColor(entry.stage))}>
                    {formatStage(entry.stage)}
                  </span>
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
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
